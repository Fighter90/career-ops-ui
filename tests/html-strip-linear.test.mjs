/**
 * CAR-285 (parent #7384, #7385, #7289, #7386) — the shared linear HTML-strip
 * helpers, and the quadratic strip that two user-URL fetch routes still ran
 * inside the Express process.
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

test('stripTags: the linear form replaces exactly what <[^>]+> replaced', () => {
  const alphabet = ['<', '>', 'a', ' ', '"', '/'];
  let strings = [''];
  const all = [];
  for (let len = 1; len <= 6; len++) {
    strings = strings.flatMap((s) => alphabet.map((c) => s + c));
    all.push(...strings);
  }
  for (const s of all) {
    assert.equal(stripTags(s), s.replace(/<[^>]+>/g, ' '), `differs on ${JSON.stringify(s)}`);
  }
  assert.equal(stripTags('<p>Hello <b>world</b></p>'), ' Hello  world  ');
  assert.equal(stripTags('an unclosed <a'), 'an unclosed <a');
});

test('replaceScriptStyleBlocks: linear form matches the lazy regex it replaces', () => {
  // A deterministic string generator: the same strings on every run.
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
    for (let i = 0; i < 3 && fastest >= 1500; i++) {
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

test('extractTelegramPostText stays linear on an unclosed "<" run (auto-pipeline.mjs:145)', () => {
  const started = performance.now();
  extractTelegramPostText(`<div class="tgme_widget_message_text">${'<'.repeat(200_000)}</div>`);
  const ms = performance.now() - started;
  assert.ok(ms < 2000, `the Telegram embed strip took ${Math.round(ms)} ms`);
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
  for (const d of ['config', 'data', 'modes', 'reports']) mkdirSync(resolve(ROOT, d), { recursive: true });
  writeFileSync(resolve(ROOT, 'cv.md'), '# CV\n\nSenior engineer.\n');
  writeFileSync(resolve(ROOT, 'config', 'profile.yml'), 'candidate:\n  full_name: T\n');
  writeFileSync(resolve(ROOT, 'portals.yml'), 'tracked_companies: []\n');
  writeFileSync(resolve(ROOT, 'data', 'applications.md'), '# Applications Tracker\n');
  writeFileSync(resolve(ROOT, 'data', 'pipeline.md'), '# Pipeline\n');
  writeFileSync(resolve(ROOT, 'modes', 'oferta.md'), '# Oferta\n');
  for (const k of [...KEYS]) { savedEnv[k] = process.env[k]; delete process.env[k]; }
  savedEnv.LLM_RATE_LIMIT = process.env.LLM_RATE_LIMIT;
  process.env.LLM_RATE_LIMIT = '1000/60s';
  process.env.CAREER_OPS_ROOT = ROOT;
  ({ extractTelegramPostText } = await import('../server/lib/routes/auto-pipeline.mjs'));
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
  const started = performance.now();
  const r = await fetch(baseUrl + '/api/pipeline/preview?url=' + encodeURIComponent(SAMPLE));
  const body = await r.json();
  const ms = performance.now() - started;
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
