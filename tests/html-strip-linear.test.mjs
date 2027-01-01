/**
 * CAR-285 (parent #7384, #7385, #7289, #7386) — the shared linear HTML-strip
 * helpers, and the quadratic strip that two user-URL fetch routes still ran
 * inside the Express process. CAR-352 closes the third route the wave missed,
 * POST /api/cv-studio/add-entry (512 KB body budget) — its own section at the
 * end of this file.
 *
 * A generic strip such as `/<[^>]+>/g` is quadratic on text with many `<` and
 * no closing `>`: every opener scans the rest of the input and fails. The
 * routes read a page from a URL the user supplied under a 256 KB / 32 KB body
 * budget, so a page of `<` (well inside that budget) blocked the event loop for
 * seconds to a minute — measured at 62 s for 200 000 `<` through the old chain
 * (server/lib/routes/auto-pipeline.mjs:206-208 and routes/pipeline.mjs:186-188).
 *
 * The helpers are the parent provider module's (`providers/_html-to-text.mjs`):
 * names and signatures match so the next source wave can import them, and the
 * parity cases below are the parent's own (tests/providers/linear-tag-strip).
 * CI-isolated: mkdtemp CAREER_OPS_ROOT, DNS + transport stubbed, 127.0.0.1 only.
 */
import test, { before, after, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { promises as dns } from 'node:dns';
import { _setTransport } from '../server/lib/safe-fetch.mjs';
import { stripHtmlComments, replaceScriptStyleBlocks, stripTags, visibleText } from '../server/lib/html-to-text.mjs';
import { sanitizeJobDescription } from '../server/lib/security.mjs';
import {
  twoShapeAnswers, scoringFixture, renderBodyFixture, isScoringCall, promptFromOpenAiBody,
} from './helpers/eval-two-step-stub.mjs';

// ───────────────────────── helpers: behaviour ─────────────────────────

test('stripHtmlComments: one linear pass removes a complete comment, `<` in its body included', () => {
  assert.equal(
    stripHtmlComments('<p>Salary is 100k</p><!-- note: salary < 100000 here --><p>Apply now</p>'),
    '<p>Salary is 100k</p> <p>Apply now</p>',
  );
  // An unterminated `<!--` is left for the tag matcher / opener cleanup.
  assert.equal(stripHtmlComments('a<!-- b'), 'a<!-- b');
  assert.equal(stripHtmlComments('a<!-- b -->c<!-- d -->e'), 'a c e');
  assert.equal(stripHtmlComments('no comments'), 'no comments');
});

/**
 * Every string of up to `maxLen` characters over an alphabet with the
 * characters a tag is made of: 6 + 6² + … + 6^maxLen strings.
 */
function shortStrings(maxLen = 6) {
  const alphabet = ['<', '>', 'a', ' ', '"', '/'];
  let strings = [''];
  const all = [];
  for (let len = 1; len <= maxLen; len++) {
    strings = strings.flatMap((s) => alphabet.map((c) => s + c));
    for (const s of strings) all.push(s);
  }
  // The count is the proof the sweep ran: an empty generator would make every
  // "on every string" check below pass without checking anything.
  assert.equal(all.length, Array.from({ length: maxLen }, (_, i) => 6 ** (i + 1)).reduce((a, b) => a + b, 0));
  return all;
}

/**
 * A deterministic string generator: `count` strings of 1..maxTokens tokens
 * picked by an LCG seeded with `seed` — the same strings on every run.
 */
function tokenStrings(tokens, count, maxTokens, seed) {
  let state = seed;
  const rnd = (n) => { state = (state * 1103515245 + 12345) & 0x7fffffff; return state % n; };
  const out = [];
  for (let i = 0; i < count; i++) {
    let s = '';
    const len = 1 + rnd(maxTokens);
    for (let j = 0; j < len; j++) s += tokens[rnd(tokens.length)];
    out.push(s);
  }
  return out;
}

test('stripTags: the linear form replaces exactly what <[^>]+> replaced', () => {
  for (const s of shortStrings()) {
    assert.equal(stripTags(s), s.replace(/<[^>]+>/g, ' '), `differs on ${JSON.stringify(s)}`);
  }
  assert.equal(stripTags('<p>Hello <b>world</b></p>'), ' Hello  world  ');
  assert.equal(stripTags('an unclosed <a'), 'an unclosed <a');
});

test('the `*` form replaces exactly what <[^>]*> replaced, inside a strip-until-stable loop too', () => {
  // The other form of the parent's case (tests/providers/linear-tag-strip).
  // It is not a shared export: cv-voice's linesOf() strips with it inline,
  // to a fixed point, and keeps it there because `<>` is one space under the
  // `*` form and would stay `<>` under stripTags() (the `+` form).
  const OLD = /<[^>]*>/g;
  const LINEAR = /<[^>]*(>?)/g;
  const keepUnclosed = (tag, close) => (close ? ' ' : tag);
  const fixedPoint = (s, strip) => {
    let out = s;
    let prev;
    let passes = 0;
    do { prev = out; out = strip(out); } while (out !== prev && ++passes < 8);
    return [out, passes];
  };
  for (const s of shortStrings()) {
    assert.equal(s.replace(LINEAR, keepUnclosed), s.replace(OLD, ' '), `differs on ${JSON.stringify(s)}`);
    assert.deepEqual(
      fixedPoint(s, (x) => x.replace(LINEAR, keepUnclosed)),
      fixedPoint(s, (x) => x.replace(OLD, ' ')),
      `the fixed point differs on ${JSON.stringify(s)}`,
    );
  }
  assert.equal('<>'.replace(LINEAR, keepUnclosed), ' ');
});

test('replaceScriptStyleBlocks: linear form matches the lazy regex it replaces', () => {
  const tokens = ['<script', '<script>', '<SCRIPT', '<style', '<style>', '<Style a="x>y">', '</script>', '</SCRIPT>',
    '</style>', '</Style>', '</script >', '<scripts>', '<styles', 'İ', 'ſ', 'a', ' ', '>', '<', '/', '"', '\n'];
  for (const wordBoundary of [false, true]) {
    const re = new RegExp(`<(script|style)${wordBoundary ? '\\b' : ''}[^>]*>[\\s\\S]*?<\\/\\1>`, 'gi');
    for (const s of tokenStrings(tokens, 20_000, 12, wordBoundary ? 7 : 8)) {
      const got = replaceScriptStyleBlocks(s, ' ', { wordBoundary });
      if (got !== s.replace(re, ' ')) assert.fail(`wordBoundary=${wordBoundary} differs on ${JSON.stringify(s)}`);
    }
  }
});

test('visibleText: parent cases — comments first, unclosed `<` kept, entities decoded', () => {
  assert.equal(visibleText('<span class="t">Senior <b>Data</b> Engineer</span><!-- x -->'), 'Senior Data Engineer');
  // A `<` in an attribute value is inside the tag, as it was for <[^>]+>.
  assert.equal(visibleText('<a title="x<y">text</a>'), 'text');
  assert.equal(visibleText('Acme &amp; Co'), 'Acme & Co');
});

test('the helpers stay linear on unclosed openers', () => {
  const best = (fn) => {
    let fastest = Infinity;
    // Up to three runs, but only while no run has come in under the bound: a
    // quadratic strip is slow on every run, while a loaded runner stalls one
    // run at random, and it is the fastest run the bound is checked against.
    for (let i = 0; i < 3 && fastest >= 500; i++) {
      const started = performance.now();
      fn();
      fastest = Math.min(fastest, performance.now() - started);
    }
    return fastest;
  };
  const commentMs = best(() => stripHtmlComments('<!--'.repeat(20_000)));
  assert.ok(commentMs < 500, `stripHtmlComments on 20 000 unterminated "<!--" took ${Math.round(commentMs)} ms`);
  const mediaMs = best(() => replaceScriptStyleBlocks('<script>'.repeat(40_000), ' '));
  assert.ok(mediaMs < 500, `replaceScriptStyleBlocks on 40 000 "<script>" took ${Math.round(mediaMs)} ms`);
  const tagMs = best(() => stripTags('<'.repeat(200_000)));
  assert.ok(tagMs < 500, `stripTags on 200 000 "<" took ${Math.round(tagMs)} ms`);
});

// ───────────────────────── Telegram embed branch ─────────────────────────

let extractTelegramPostText;
let htmlToSourceText;

test('extractTelegramPostText stays linear on an unclosed "<" run (auto-pipeline.mjs:145)', () => {
  const started = performance.now();
  extractTelegramPostText(`<div class="tgme_widget_message_text">${'<'.repeat(200_000)}</div>`);
  const ms = performance.now() - started;
  assert.ok(ms < 2000, `the Telegram embed strip took ${Math.round(ms)} ms`);
});

test('extractTelegramPostText stays linear on a "<div" run (the widget opener regex)', () => {
  // `/<div[^>]*class="…"[^>]*>/i` is the same `[^>]*`-then-require-a-`>` shape:
  // on a page of `<div` openers with no `>` it rescanned the rest of the page
  // from every opener. 20 000 openers (80 KB, inside the 256 KB body budget)
  // took 6.6 s; this bound is the linear form's.
  const page = '<div'.repeat(20_000);
  const started = performance.now();
  extractTelegramPostText(page);
  const ms = performance.now() - started;
  assert.ok(ms < 500, `the widget opener search took ${Math.round(ms)} ms`);
});

test('extractTelegramPostText stays linear on a "<meta" run (the og:description regex)', () => {
  // `/<meta[^>]+property="…"[^>]+content="…"/i` stalls the same way: 20 000
  // openers (100 KB) took 8.5 s before the linear read.
  const page = '<meta'.repeat(20_000);
  const started = performance.now();
  extractTelegramPostText(page);
  const ms = performance.now() - started;
  assert.ok(ms < 500, `the og:description search took ${Math.round(ms)} ms`);
});

test('extractTelegramPostText picks the same widget tag / og:description the old regexes picked', () => {
  // `legacyTelegramPostText` (below) is the function as it shipped, both opener
  // regexes in place: the same tag and the same `content` value must come out.
  const fixtures = [
    '<div class="tgme_widget_message_text">PostText</div>',
    '<divclass="tgme_widget_message_text">PostText</div>',
    '<DIV CLASS="TGME_WIDGET_MESSAGE_TEXT">PostText</DIV>',
    '<div data-a="1" class="wrap tgme_widget_message_text tail">PostText<br>line</div>',
    '<div class="tgme_widget_message_text"><div>inner</div>PostText</div>',
    '<div class="tgme_widget_message_text">before</div><div class="tgme_widget_message_text">PostText</div>',
    // A `>` inside a quoted attribute ends the tag for the regex too.
    '<div title="a > b" class="tgme_widget_message_text">PostText</div>',
    // ... except inside the class value itself: `[^"]*` read across it.
    '<div class="a > b tgme_widget_message_text">PostText</div>',
    '<div class="tgme_widget_message_text a > b">PostText</div>',
    '<div class="s > t" class="tgme_widget_message_text">PostText</div>',
    // Single quotes do not name the widget.
    "<div class='tgme_widget_message_text'>PostText</div>",
    '<div myclass="tgme_widget_message_text">PostText</div><div class="tgme_widget_message_text">PostText</div>',
    '<div class="tgme_widget_message_text">unclosed body',
    '<meta property="og:description" content="Fallback text">',
    // `[^>]+` needs one character before `property` and one before `content`.
    '<metaproperty="og:description" content="no"><meta property="og:description" content="yes">',
    '<meta property="og:description"content="no"><meta property="og:description" content="yes">',
    '<meta property="og:description" content="unterminated',
    '<META PROPERTY="OG:DESCRIPTION" CONTENT="Fallback text">',
    '<meta name="x" content="first" property="og:description" content="second">',
    '<meta property="og:description" content="no close>',
    // The value's `[^"]*` crossed a `>` too, and the regex needed no `>` after it.
    '<meta property="og:description" content="a > b">',
    '<meta property="og:description" content="a > b"',
    '<meta data-a="a > b" property="og:description" content="x">',
    '<meta content="before" property="og:description">',
    '<meta property="og:description" content="">',
    '<meta data-a="1" property="og:description" data-b="2" content="Fallback &amp; more">',
    '<meta><meta property="og:description" content="second tag">',
    '<meta property="og:description" content="x"><meta property="og:description" content="y">',
    'İ<meta property="og:description" content="non-ASCII lead">',
  ];
  for (const html of fixtures) {
    assert.equal(extractTelegramPostText(html), legacyTelegramPostText(html), `differs on ${JSON.stringify(html)}`);
  }

  // Deterministic token soup: the two shapes, their attribute names, quotes,
  // `>`/`<`, nested openers and non-ASCII characters, in random order.
  const tokens = ['<div', '<DIV', '</div>', 'class="', 'tgme_widget_message_text', '<meta', 'property="og:description"',
    'content="', '"', '>', '<', ' ', 'x', 'İ', '&amp;', '<br>', 'data-a="1"', 'a > b', 'TXT'];
  let state = 2026;
  const rnd = (n) => { state = (state * 1103515245 + 12345) & 0x7fffffff; return state % n; };
  for (let i = 0; i < 5000; i++) {
    let s = '';
    const len = 1 + rnd(16);
    for (let j = 0; j < len; j++) s += tokens[rnd(tokens.length)];
    const got = extractTelegramPostText(s);
    if (got !== legacyTelegramPostText(s)) assert.fail(`differs on ${JSON.stringify(s)}`);
  }
});

// ───────────────────────── the two routes ─────────────────────────

const KEYS = ['ANTHROPIC_API_KEY', 'GEMINI_API_KEY', 'OPENAI_API_KEY', 'QWEN_API_KEY',
  'OPENROUTER_API_KEY', 'GITHUB_MODELS_API_KEY', 'GITHUB_MODELS_TOKEN', 'LLM_PROVIDER', 'HUGGINGFACE_API_KEY'];
const SAMPLE = 'https://jobs.example.com/posting/abc-123';
let PAGE = ''; // the page the stubbed upstream serves for one test
const savedEnv = {};
const realLookup = dns.lookup;
let server; let baseUrl; let ROOT; let restoreTransport = null;

before(async () => {
  ROOT = mkdtempSync(resolve(tmpdir(), 'html-strip-linear-'));
  for (const d of ['config', 'data', 'modes', 'reports', 'output']) mkdirSync(resolve(ROOT, d), { recursive: true });
  writeFileSync(resolve(ROOT, 'cv.md'), '# CV\n\nSenior engineer.\n');
  writeFileSync(resolve(ROOT, 'config', 'profile.yml'), 'candidate:\n  full_name: T\n');
  writeFileSync(resolve(ROOT, 'portals.yml'), 'tracked_companies: []\n');
  writeFileSync(resolve(ROOT, 'data', 'applications.md'), '# Applications Tracker\n');
  writeFileSync(resolve(ROOT, 'data', 'pipeline.md'), '# Pipeline\n');
  writeFileSync(resolve(ROOT, 'modes', 'oferta.md'), '# Oferta\n');
  writeFileSync(resolve(ROOT, 'modes', '_shared.md'), '# Shared\n');
  for (const k of [...KEYS]) { savedEnv[k] = process.env[k]; delete process.env[k]; }
  savedEnv.LLM_RATE_LIMIT = process.env.LLM_RATE_LIMIT;
  process.env.LLM_RATE_LIMIT = '1000/60s';
  process.env.CAREER_OPS_ROOT = ROOT;
  ({ extractTelegramPostText } = await import('../server/lib/routes/auto-pipeline.mjs'));
  ({ htmlToSourceText } = await import('../server/lib/routes/cv-studio.mjs'));
  const { createApp } = await import('../server/index.mjs');
  const app = createApp();
  await new Promise((r) => { server = app.listen(0, '127.0.0.1', () => { baseUrl = `http://127.0.0.1:${server.address().port}`; r(); }); });
});

after(async () => {
  dns.lookup = realLookup;
  if (restoreTransport) restoreTransport();
  for (const k of [...KEYS, 'LLM_RATE_LIMIT']) {
    if (savedEnv[k] === undefined) delete process.env[k]; else process.env[k] = savedEnv[k];
  }
  delete process.env.CAREER_OPS_ROOT;
  await new Promise((r) => server.close(r));
  try { rmSync(ROOT, { recursive: true, force: true }); } catch {}
});

beforeEach(() => {
  dns.lookup = async () => ({ address: '93.184.216.34', family: 4 }); // a public-looking IPv4
  restoreTransport = _setTransport(async () => ({ status: 200, headers: { 'content-type': 'text/html' }, body: Buffer.from(PAGE) }));
});

afterEach(() => {
  if (restoreTransport) { restoreTransport(); restoreTransport = null; }
  dns.lookup = realLookup;
});



test('GET /api/pipeline/preview is not quadratic on a page of unclosed "<"', async () => {
  // The route's own raw budget is PREVIEW_MAX_BODY_BYTES * 4 = 32 KB.
  PAGE = '<'.repeat(32_000);
  // CPU time, not wall clock: the server runs in this process, so the route's
  // work is this process's CPU time even when a loaded runner delays it.
  const started = process.cpuUsage();
  const r = await fetch(baseUrl + '/api/pipeline/preview?url=' + encodeURIComponent(SAMPLE));
  const body = await r.json();
  const delta = process.cpuUsage(started);
  const ms = (delta.user + delta.system) / 1000;
  assert.equal(r.status, 200);
  assert.equal(body.status, 200);
  assert.ok(body.text.length <= 8000);
  assert.ok(ms < 1500, `the preview route took ${Math.round(ms)} ms on 32 000 "<"`);
});

test('POST /api/auto-pipeline is not quadratic on a 200 000-"<" page', async () => {
  // The route's own raw budget is FETCH_MAX_BODY_BYTES * 4 = 256 KB, so this
  // page fits — no `>` follows the run, which is the quadratic case.
  PAGE = '<'.repeat(200_000);
  const started = performance.now();
  const r = await fetch(baseUrl + '/api/auto-pipeline', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: SAMPLE }),
  });
  await r.text();
  const ms = performance.now() - started;
  assert.equal(r.status, 200);
  // The strip is the whole point: the request must return long before a
  // quadratic chain has finished with this page (~130 s when it was; the
  // post-strip LLM stage with no provider keys accounts for most of the
  // remaining second).
  assert.ok(ms < 5000, `the auto-pipeline fetch stage took ${Math.round(ms)} ms on 200 000 "<"`);
});

// A page of bare "<" only ever reaches the tag strip: the two lazy block
// regexes that ran before it look for a `<script` / `<style` opener, so the
// DoS in those two is a page of such openers with no `>` and no closer — each
// one rescanned the rest of the page for its closer and failed.

test('POST /api/auto-pipeline is not quadratic on a page of unclosed "<title" openers', async () => {
  // The Cloudflare-title refusal reads the RAW page (jd-parse pageTitle) before
  // any strip runs, and its opener was `/<title\b[^>]*>/i` — the same
  // `[^>]*`-then-require-`>` shape the route strips were fixed for. 43 000
  // openers are 258 KB, inside this route's 256 KB budget; the raw-page read
  // alone took 33 s on a page with no `>` anywhere.
  PAGE = '<title'.repeat(43_000);
  const started = performance.now();
  const r = await fetch(baseUrl + '/api/auto-pipeline', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: SAMPLE }),
  });
  await r.text();
  const ms = performance.now() - started;
  assert.equal(r.status, 200);
  assert.ok(ms < 5000, `the auto-pipeline fetch stage took ${Math.round(ms)} ms on 43 000 unclosed "<title" openers`);
});

test('GET /api/pipeline/preview is not quadratic on a page of unclosed "<script" and "<style" openers', async () => {
  // 4 900 openers fill this route's 32 KB raw budget. The bound is tight on
  // purpose: at that small budget the old chain took about 0.7–1 s, so the
  // 1.5 s bound of the test above would let this page through.
  PAGE = '<script'.repeat(2450) + '<style'.repeat(2450);
  let fastest = Infinity;
  for (let i = 0; i < 3 && fastest >= 300; i++) {
    const started = performance.now();
    const r = await fetch(baseUrl + '/api/pipeline/preview?url=' + encodeURIComponent(SAMPLE));
    const body = await r.json();
    fastest = Math.min(fastest, performance.now() - started);
    assert.equal(r.status, 200);
    assert.equal(body.status, 200);
    // The strip ran: the unclosed run is handed back as it was, then cut to
    // the 8 KB the preview pane shows.
    assert.equal(body.text, PAGE.slice(0, 8000));
  }
  assert.ok(fastest < 300, `the preview route took ${Math.round(fastest)} ms on 4 900 unclosed block openers`);
});

test('POST /api/auto-pipeline is not quadratic on a page of unclosed "<script" and "<style" openers', async () => {
  // 30 000 openers (210 KB, inside the 256 KB budget), none closed.
  PAGE = '<script'.repeat(15_000) + '<style'.repeat(15_000);
  const started = performance.now();
  const r = await fetch(baseUrl + '/api/auto-pipeline', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: SAMPLE }),
  });
  const stream = await r.text();
  const ms = performance.now() - started;
  assert.equal(r.status, 200);
  // The fetch stage was reached and finished; the entry then stops at a gate
  // before any evaluation (no provider key is set in this process).
  assert.ok(stream.includes('"key":"fetch"'), 'the SSE stream carries the fetch step');
  assert.ok(ms < 5000, `the auto-pipeline fetch stage took ${Math.round(ms)} ms on 30 000 unclosed block openers`);
});

// ───────────────────── the second hostile body: openers with no closer ─────────────────────
// A lazy block regex scans the rest of the page from every opener whose closer
// never comes, the way the tag strip rescans it from every "<". Both fetch
// paths owe a budget for that body too.

test('GET /api/pipeline/preview is not quadratic on openers with no closer', async () => {
  // The stub hands the body through whole, so the body is sized to make a
  // quadratic strip unmistakable rather than to the route's own 32 KB budget:
  // at 32 768 "<script>" the old chain took about 2.5 s — only just over the
  // bound on a loaded machine, and under it on a fast one.
  PAGE = '<script>'.repeat(65_536);
  const started = performance.now();
  const r = await fetch(baseUrl + '/api/pipeline/preview?url=' + encodeURIComponent(SAMPLE));
  const body = await r.json();
  const ms = performance.now() - started;
  assert.equal(r.status, 200);
  assert.equal(body.status, 200);
  assert.equal(body.text, '', '65 536 "<script>" leave no text');
  assert.ok(ms < 2000, `the preview route took ${Math.round(ms)} ms on 65 536 "<script>"`);
});

// A host that names no company: the identity gate then stops a hostile page
// before the model, so a timing below is the fetch stage alone.
const JUNK_URL = 'https://example.com/jobs/1';
const realFetch = globalThis.fetch;

/** POST /api/auto-pipeline for `url`, with PAGE served for it; the model is answered by `answer(prompt)`. */
async function runAutoPipeline(url, answer) {
  let providerCalls = 0;
  const prompts = [];
  globalThis.fetch = async (u, o = {}) => {
    const host = (() => { try { return new URL(String(u)).hostname; } catch { return ''; } })();
    if (host !== 'api.openai.com') return realFetch(u, o);
    providerCalls += 1;
    const prompt = promptFromOpenAiBody(o?.body);
    prompts.push(prompt);
    const content = answer(prompt);
    return new Response(JSON.stringify({ choices: [{ message: { content }, finish_reason: 'stop' }] }),
      { status: 200, headers: { 'content-type': 'application/json' } });
  };
  process.env.OPENAI_API_KEY = 'sk-fakeopenai0123456789abcdefghijklmn';
  try {
    const r = await fetch(baseUrl + '/api/auto-pipeline', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    });
    const text = await r.text();
    const events = text.split('\n\n').filter(Boolean).map((b) => ({
      event: (b.match(/^event: (.+)$/m) || [])[1],
      data: JSON.parse((b.match(/^data: (.+)$/m) || [, 'null'])[1]),
    }));
    return { status: r.status, events, providerCalls, prompts };
  } finally {
    globalThis.fetch = realFetch;
    delete process.env.OPENAI_API_KEY;
  }
}

test('POST /api/auto-pipeline is not quadratic on openers with no closer, and a hostile page spends no tokens', async () => {
  // The second body goes through the stub whole as well (see the preview test).
  for (const [label, page, stoppedWith] of [
    ['200 000 "<"', '<'.repeat(200_000), /no company\/role hints/],
    ['65 536 "<script>" with no closer', '<script>'.repeat(65_536), /fetch failed/],
  ]) {
    PAGE = page;
    const started = performance.now();
    const out = await runAutoPipeline(JUNK_URL, () => '{}');
    const ms = performance.now() - started;
    assert.ok(ms < 2000, `${label}: ${Math.round(ms)} ms through the route`);
    assert.equal(out.providerCalls, 0, `${label}: a hostile page must not reach the model`);
    const err = out.events.find((e) => e.event === 'error');
    assert.equal(err?.data?.step, 'fetch', `${label}: the page is answered at the fetch stage — got ${JSON.stringify(out.events.map((e) => e.event))}`);
    assert.match(err.data.message, stoppedWith, label);
  }
});

// ───────────────────── ordinary HTML: the text must not change ─────────────────────
// The routes strip a different way since CAR-285. What they hand on must be
// what they handed on before. The `legacy*` functions are the chains the
// routes shipped with (lazy and quadratic on purpose): small ordinary
// fixtures only.

// The two block drops re-express what the routes shipped with —
// `.replace(/<script[\s\S]*?<\/script>/gi, '')` and the `<style>` twin — as slices:
// the same left-to-right, non-overlapping, first-close, case-insensitive semantics.
// As regexes in this file they read as an HTML sanitizer, and CodeQL flags them (a bad
// end-tag regexp, incomplete multi-character sanitization) — this is a test oracle for
// the old behaviour, not a sanitizer.
function indexOfIgnoreCase(hay, needle, from) {
  outer: for (let i = Math.max(0, from); i + needle.length <= hay.length; i++) {
    for (let j = 0; j < needle.length; j++) {
      if (hay[i + j].toLowerCase() !== needle[j]) continue outer;
    }
    return i;
  }
  return -1;
}
function legacyDropBlocks(html, open, close) {
  let out = '';
  let from = 0;
  for (;;) {
    const start = indexOfIgnoreCase(html, open, from);
    if (start === -1) break;
    const end = indexOfIgnoreCase(html, close, start);
    if (end === -1) break;
    out += html.slice(from, start);
    from = end + close.length;
  }
  return out + html.slice(from);
}

/** What both fetch paths shipped before CAR-285 (line breaks of the page kept). */
function legacyPageText(html, cap) {
  return legacyDropBlocks(legacyDropBlocks(html, '<script', '</script>'), '<style', '</style>')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z]+;/gi, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n\n')
    .trim()
    .slice(0, cap);
}

/** extractTelegramPostText() as it was before CAR-285. */
function legacyTelegramPostText(html) {
  const raw = String(html || '');
  const open = raw.match(/<div[^>]*class="[^"]*tgme_widget_message_text[^"]*"[^>]*>/i);
  if (open) {
    const start = raw.indexOf(open[0]) + open[0].length;
    let depth = 1;
    let i = start;
    const re = /<\/?div\b/gi;
    re.lastIndex = start;
    let m;
    while ((m = re.exec(raw))) {
      depth += m[0][1] === '/' ? -1 : 1;
      if (depth === 0) { i = m.index; break; }
    }
    if (depth === 0) {
      const t = raw.slice(start, i)
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/blockquote>/gi, '\n')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&#x([0-9a-f]+);/gi, (_, h) => { const n = parseInt(h, 16); return Number.isFinite(n) && n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : ' '; })
        .replace(/&#(\d+);/g, (_, d) => { const n = parseInt(d, 10); return Number.isFinite(n) && n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : ' '; })
        .replace(/&[a-z]+;/gi, ' ')
        .replace(/[ \t]+/g, ' ')
        .replace(/\s*\n\s*/g, '\n')
        .trim();
      if (t) return t;
    }
  }
  const og = raw.match(/<meta[^>]+property="og:description"[^>]+content="([^"]*)"/i);
  if (og && og[1].trim()) return og[1].trim().replace(/&[a-z]+;/gi, ' ');
  return '';
}

const JD_LINES = [
  '<h2>About the role</h2>',
  '<p>We are looking for a <strong>Senior Platform Engineer</strong> to own our Kubernetes platform.</p>',
  '<ul>',
  '  <li>Design CI/CD pipelines &amp; observability</li>',
  '  <li>Run AWS infrastructure with <a href="https://acme.example/docs" title="read more &amp; apply">Terraform</a></li>',
  '  <li>Partner with product teams&nbsp;&mdash; reliability first</li>',
  '</ul>',
  '<p>Benefits: 25 days off, &euro;70&ndash;90k, learning budget &amp; remote-first.</p>',
].join('\n');

const PAGES = {
  'a job posting with head scripts, styles, a nav and entities': [
    '<!doctype html><html lang="en"><head><meta charset="utf-8">',
    '<title>Senior Platform Engineer at Acme</title>',
    '<script>window.dataLayer = [{"a": 1}]};</script>',
    '<script type="application/ld+json">{"@type":"JobPosting","title":"Senior Platform Engineer"}</script>',
    '<style>body { color: #111 } .nav > a:hover { text-decoration: underline }</style>',
    '</head><body>',
    '<nav class="main"><a href="/">Home</a> <a href="/jobs">Jobs</a></nav>',
    '<!-- main content -->',
    '<main><h1>Senior Platform Engineer</h1>',
    JD_LINES,
    '</main>',
    '<script defer src="https://analytics.example/t.js"></script>',
    '<script>document.addEventListener("DOMContentLoaded", function () { if (1 < 2 && 3 > 2) { init(); } });</script>',
    '</body></html>',
  ].join('\n'),
  'inline tags, br and uppercase blocks': '<DIV CLASS="jd"><P>Role: <B>Site Reliability Engineer</B><BR>Location: Berlin&nbsp;(hybrid)<BR/>Pay: &pound;65k &ndash; &pound;80k</P><SCRIPT TYPE="text/javascript">var cfg = {"debug": false};</SCRIPT><STYLE>a { color: red }</STYLE><P>Apply now &raquo;</P></DIV>',
  'attribute values holding ">" and prose comparisons': '<p class="a > b" data-note=\'x > y\'>Requires 5 &amp;gt;3 years of Go</p><p>Latency &lt; 50 ms and uptime &gt; 99.9%.</p><p title="say &quot;hello > world&quot;">Teams of &lt;10 engineers.</p>',
  'a script whose attributes hold ">"': '<script data-x="a > b">var t = 1;</script><noscript>Enable JavaScript</noscript><p>Body text of the posting, long enough to read.</p>',
  'CRLF line ends and tabs': '<html>\r\n<head><title>X</title></head>\r\n<body>\r\n\t<p>One</p>\r\n\t\t<p>Two</p>\r\n</body>\r\n</html>',
  'a long page past both body caps': `<article><p>${'We build reliable software and value clear communication. '.repeat(1600)}</p></article>`,
  'escaped markup stays text': '<p>Send &lt;div&gt; in your answer &amp; mention &lt;script&gt; safety. A paragraph of ordinary prose so the page clears the JD floor.</p>',
  'comments, an unclosed comment and a stray closer': '<p>Before the note</p><!-- a plain note --><!-- <b>a tagged note</b> --><p>After the note</p><!-- never closed<p>Tail</p>',
};

test('GET /api/pipeline/preview hands on the same text as before on ordinary HTML', async () => {
  for (const [label, html] of Object.entries(PAGES)) {
    PAGE = html;
    const r = await fetch(baseUrl + '/api/pipeline/preview?url=' + encodeURIComponent(SAMPLE));
    const body = await r.json();
    assert.equal(r.status, 200, label);
    assert.equal(body.status, 200, label);
    // PREVIEW_MAX_BODY_BYTES
    assert.equal(body.text, legacyPageText(html, 8000), label);
  }
});

const RU_TITLES = { A: 'Контекст', B: 'Соответствие', C: 'Риски', D: 'Зарплата', E: 'Вопросы работодателю', F: 'Легитимность', G: 'Рекомендация' };

/** The JD the scoring step was handed (it rides the prompt verbatim, inside its fence). */
function jdOfScoringCall(prompts) {
  const prompt = prompts.find((p) => isScoringCall(p)) || '';
  return /<untrustedJd-[0-9a-f]{10}>\n([\s\S]*)\n<\/untrustedJd>\n/.exec(prompt)?.[1] ?? null;
}

test('POST /api/auto-pipeline hands the model the same JD text as before on ordinary HTML', async () => {
  for (const [label, html] of Object.entries(PAGES)) {
    // FETCH_MAX_BODY_BYTES
    const expected = sanitizeJobDescription(legacyPageText(html, 65536));
    PAGE = html;
    const out = await runAutoPipeline(SAMPLE, twoShapeAnswers({
      scoring: scoringFixture({ company: 'Robert Half', role: 'Senior Platform Engineer', score: 4, archetype: 'platform' }),
      body: renderBodyFixture({ titles: RU_TITLES, line: 'Текст анализа блока: опыт кандидата соответствует требованиям позиции.' }),
    }));
    const err = out.events.find((e) => e.event === 'error');
    if (expected.length >= 200) {
      assert.ok(!err, `${label}: the run reaches the model — got ${err ? `${err.data.step}: ${err.data.message}` : '(none)'}`);
      assert.equal(jdOfScoringCall(out.prompts), expected, `${label}: the JD in the scoring prompt`);
    } else {
      // Under the JD floor the page never reaches the model; the length the
      // floor saw is the length of the text that was handed on.
      assert.equal(err?.data?.step, 'fetch', `${label}: a page under the JD floor stops at the fetch stage`);
      const failed = out.events.find((e) => e.event === 'step' && e.data.key === 'fetch' && e.data.status === 'failed');
      assert.equal(failed?.data?.detail, `JD too short after sanitization (${expected.length} < 200 chars)`, `${label}`);
      assert.equal(out.providerCalls, 0, `${label}: a page under the floor spends no tokens`);
    }
  }
});

const widget = (inner) => '<!doctype html><html><body><script src="/js/telegram-widget.js?22"></script>'
  + '<div class="tgme_widget_message text_not_supported_peer js-tgme_widget_message" data-post="acme_jobs/128" data-view="tme_page">'
  + '<div class="tgme_widget_message_bubble">'
  + `<div class="tgme_widget_message_text js-message_text" dir="auto">${inner}</div>`
  + '<div class="tgme_widget_message_footer">128 views</div>'
  + '</div></div></body></html>';

test('extractTelegramPostText reads a widget body the same way as before on ordinary posts', () => {
  for (const inner of [
    'Компания: Acme<br><b>Senior Platform Engineer</b><br>Удалённо · 100&ndash;150k &euro;<br/><a href="https://acme.example/jobs/1">откликнуться</a>',
    '<blockquote>quote &quot;with quotes&quot;</blockquote>after<br><!-- a comment <b>inside</b> -->tail',
    'plain text &amp; entities &#128640; &#x1F680; &copy; &AMP; &#39;',
    '<tg-emoji emoji-id="5368324170671200231"><i class="emoji" style="background-image:url(&quot;//telegram.org/img/emoji/40/F09F9880.png&quot;)"><b>🚀</b></i></tg-emoji> ship it',
    // exotic whitespace around a line break: non-breaking and em spaces
    'Line one\u00a0\u00a0 \u2003\n\r\n\tLine two\u202f\u3000 <b>bold</b> \n\n third',
    '<i>italic</i>',
  ]) {
    const html = widget(inner);
    assert.equal(extractTelegramPostText(html), legacyTelegramPostText(html), inner);
  }
  // No widget and no og:description: nothing to read.
  assert.equal(extractTelegramPostText('<html><body>Channel header</body></html>'), '');
  assert.equal(extractTelegramPostText(null), '');
});

// ───────────────────── the third route: CV Studio "add to CV" (CAR-352) ─────────────────────
// CAR-285 linearised the two fetch paths above and missed this one:
// POST /api/cv-studio/add-entry (routes/cv-studio.mjs) fetched a user-supplied
// URL under a 512 KB budget and stripped it with the same lazy block regexes
// and the same 8-pass `/<[^>]*>/g` loop. Through the route on Node 22 before
// the fix, each page of HOSTILE_PAGES took 63–97 s; the linear strip answers
// in tens of milliseconds. Every page is sized inside the route's own budget —
// the stubbed transport hands the body through whole, so the budget is
// honoured here by construction.

const ADD_ENTRY_MAX_BODY = 512 * 1024; // routes/cv-studio.mjs — the safeGet maxBytes
const MAX_JD = 24 * 1024;              // routes/cv-studio.mjs — the SOURCE cap

// A real paragraph after the hostile run: what the route must still hand on.
const PORTFOLIO = 'Kestrel is an open-source Rust job scheduler for batch GPU workloads: '
  + 'it queues thousands of short-lived training jobs across a cluster, retries them with '
  + 'exponential backoff, and reports per-job GPU utilisation to Prometheus. Three research '
  + 'labs run it in production.';

/**
 * The add-entry strip as it shipped — lazy and quadratic on purpose, so small
 * fixtures and token strings only. Index arithmetic, not the regexes
 * themselves: in a test file those read as an HTML sanitizer and CodeQL flags
 * them (see legacyDropBlocks above). ASCII only — the oracle folds case with
 * toLowerCase, the old `/i` regexes fold a few non-ASCII letters as well.
 * @param {string} html
 * @returns {string}
 */
function legacySourceText(html) {
  // `text.replace(/<NAME\b[\s\S]*?<\/NAME[^>]*>/gi, ' ')`: from each opener to
  // the first closer after it that has a `>`, whatever precedes that `>`. An
  // opener with no such closer has none later either, so the scan stops.
  const dropBlocks = (text, name) => {
    const open = `<${name}`;
    const close = `</${name}`;
    let out = '';
    let from = 0;   // the text not yet copied out
    let search = 0; // where the next opener is looked for
    for (let start = indexOfIgnoreCase(text, open, search); start !== -1; start = indexOfIgnoreCase(text, open, search)) {
      // `\b`: a word character continues the name (`<scripts>` opens nothing).
      if (/\w/.test(text[start + open.length] || '')) { search = start + 1; continue; }
      const c = indexOfIgnoreCase(text, close, start + open.length);
      const gt = c === -1 ? -1 : text.indexOf('>', c + close.length);
      if (gt === -1) break;
      out += `${text.slice(from, start)} `;
      from = gt + 1;
      search = from;
    }
    return out + text.slice(from);
  };
  // One `/<[^>]*>/g` → ' ' pass: a `<` is replaced through the first `>` after
  // it; a `<` with none — and so every `<` after it — stays.
  const stripPass = (text) => {
    let out = '';
    let from = 0;
    for (let i = text.indexOf('<'); i !== -1; i = text.indexOf('<', from)) {
      const gt = text.indexOf('>', i + 1);
      if (gt === -1) break;
      out += `${text.slice(from, i)} `;
      from = gt + 1;
    }
    return out + text.slice(from);
  };
  let text = dropBlocks(dropBlocks(String(html || ''), 'script'), 'style');
  let prev;
  let passes = 0;
  do { prev = text; text = stripPass(text); } while (text !== prev && ++passes < 8);
  return text.replace(/[<>]/g, ' ').replace(/\s+/g, ' ').slice(0, MAX_JD).trim();
}

/** POST `url` as an add-entry source: the status, the SOURCE the route quoted (null when it refused the page) and the ms. */
async function addEntry(url) {
  const started = performance.now();
  const r = await fetch(baseUrl + '/api/cv-studio/add-entry', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url }),
  });
  const body = await r.json();
  const quoted = /SOURCE \([^\n]*\):\n"""\n([^\n]*)\n"""/.exec(body.prompt || '');
  return { status: r.status, body, source: quoted ? quoted[1] : null, ms: performance.now() - started };
}

// [label, page, the page as collapsed text]. The SOURCE the route must quote
// is worked out from the shipped chain, not by running either strip: in no
// page does a block drop remove anything (no closer has a `>` after it), no
// `<` is ever closed so the tag loop replaces nothing, the sweep turns every
// `<` into a blank, and the collapse leaves the run's words in place ahead of
// the paragraph. The route then cuts at MAX_JD and trims. The two opener runs
// are the lazy block regexes' worst case (the tag loop rescans them as well),
// the bare `<` run is the tag loop's own, and the closer run guards the closer
// search that took the regexes' place.
const HOSTILE_PAGES = [
  ['60 000 unclosed "<script " openers', '<script '.repeat(60_000) + PORTFOLIO,
    ` ${'script '.repeat(60_000)}${PORTFOLIO}`],
  ['60 000 unclosed "<style " openers', '<style '.repeat(60_000) + PORTFOLIO,
    ` ${'style '.repeat(60_000)}${PORTFOLIO}`],
  ['200 000 "<"', '<'.repeat(200_000) + PORTFOLIO, ` ${PORTFOLIO}`],
  ['55 000 "</script " closers with no ">"', '</script '.repeat(55_000) + PORTFOLIO,
    ` ${'/script '.repeat(55_000)}${PORTFOLIO}`],
];

for (const [label, page, collapsed] of HOSTILE_PAGES) {
  test(`POST /api/cv-studio/add-entry is not quadratic on ${label}`, async () => {
    assert.ok(Buffer.byteLength(page) <= ADD_ENTRY_MAX_BODY, 'the page must fit the route\'s own body budget');
    PAGE = page;
    const out = await addEntry(SAMPLE);
    assert.ok(out.ms < 2000, `add-entry took ${Math.round(out.ms)} ms`);
    assert.equal(out.status, 200, JSON.stringify(out.body));
    // The run's words fill the SOURCE: the paragraph is cut off in the long
    // pages and survives whole in the short one.
    assert.equal(out.source, collapsed.slice(0, MAX_JD).trim());
    // The same text as the linear strip the route runs.
    assert.equal(out.source, htmlToSourceText(page));
  });
}

// ───────────────────── ordinary HTML: the SOURCE must not change ─────────────────────

// This route's block rule is looser than the shared helper's: the opener needs
// no `>` of its own and the closer may carry attributes — `<script>a</script >`
// is a closed block here, so its CONTENT must not survive as prompt text.
const CV_STUDIO_PAGES = {
  'a portfolio page with head scripts, a style sheet and a nav': [
    '<!doctype html><html><head><meta charset="utf-8"><title>Kestrel</title>',
    '<script>window.dataLayer = [{"a": 1}]};</script>',
    '<script type="application/ld+json">{"@type":"SoftwareSourceCode","name":"kestrel"}</script>',
    '<style>body { color: #111 } .nav > a:hover { text-decoration: underline }</style>',
    '</head><body><nav><a href="/">Home</a></nav><main>',
    `<h1>Kestrel</h1><p>${PORTFOLIO}</p>`,
    '</main><script defer src="https://analytics.example/t.js"></script></body></html>',
  ].join('\n'),
  'closers with attributes after their name': `<script>var tracker = 1;</script ><style>a{}</style id="x"><p>${PORTFOLIO}</p>`,
  'uppercase blocks': `<SCRIPT>x = 1;</SCRIPT><STYLE>a{}</STYLE><p>${PORTFOLIO}</p>`,
  'an opener with no `>` of its own': `<script foo</script><p>${PORTFOLIO}</p>`,
  'an opener whose closer lies inside an earlier closer span': `<p>Lead</p></script x<script y</script z><p>${PORTFOLIO}</p>`,
  'a script that is never closed': `<script>never closed <p>${PORTFOLIO}</p>`,
  'a script whose attributes hold ">"': `<script data-x="a > b">var t = 1;</script><noscript>Enable JavaScript</noscript><p>${PORTFOLIO}</p>`,
};

test('POST /api/cv-studio/add-entry hands the model the same SOURCE as before on ordinary HTML', async () => {
  for (const [label, html] of Object.entries({ ...PAGES, ...CV_STUDIO_PAGES })) {
    // legacySourceText is the chain the route shipped with.
    const expected = legacySourceText(html);
    assert.equal(htmlToSourceText(html), expected, `${label}: the linear strip is not the old chain`);
    PAGE = html;
    const out = await addEntry(SAMPLE);
    if (expected.length >= 80) {
      assert.equal(out.status, 200, `${label}: ${JSON.stringify(out.body)}`);
      assert.equal(out.source, expected, `${label}: the SOURCE in the prompt`);
    } else {
      // Under the route's source floor the page never reaches a prompt; the
      // 400 is decided on the length of the text that was handed on.
      assert.equal(out.status, 400, `${label}: a thin source`);
      assert.equal(out.source, null, label);
    }
  }
});

test('htmlToSourceText leaves no angle bracket on the pathological inputs, as the old chain did', () => {
  // The reviewer's cases from tests/parity-hardening-v1171.test.mjs, now
  // against the route's own function.
  for (const c of [
    '<scr<script>ipt>alert(1)</scr</script>ipt>',
    '<a <b>>',
    '<<>>',
    'unbalanced < angle and a <style x>body{}</style y> tail',
    '<script>steal()</script>ok',
    '<'.repeat(50) + 'deep' + '>'.repeat(50),
  ]) {
    const got = htmlToSourceText(c);
    assert.ok(!/[<>]/.test(got), `angle bracket survived for ${JSON.stringify(c)}: ${JSON.stringify(got)}`);
    assert.equal(got, legacySourceText(c));
  }
  assert.equal(htmlToSourceText('plain 3 less-than 5 prose'), 'plain 3 less-than 5 prose');
});

test('htmlToSourceText is the old chain on token strings', () => {
  // Both names, openers with and without `>`, closers with and without
  // attributes, quotes and prose around them.
  const tokens = ['<script', '<style', '<SCRIPT', '<Style', '<scripts>', '<stylesheet', '</script>', '</SCRIPT >',
    '</script foo>', '</style x="y">', '<>', '<', '>', '/', '"', '=', ' ', 'a', 'txt', '\n'];
  for (const s of tokenStrings(tokens, 30_000, 14, 352)) {
    assert.equal(htmlToSourceText(s), legacySourceText(s), `differs on ${JSON.stringify(s)}`);
  }
  assert.equal(htmlToSourceText(null), '');
  assert.equal(htmlToSourceText(0), '');
});
