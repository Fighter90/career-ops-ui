/**
 * Linear tag strip, wave 1 (a–h) — CAR-324, parent #7384 (a4c62eb4). Web-ui
 * port of the parent's `tests/providers/linear-tag-strip.test.mjs`. No
 * network, no parent checkout.
 *
 * A generic tag strip such as `/<[^>]*>/g` or `/<[^>]+>/g` is quadratic on
 * text with many `<` and no closing `>`: each opener scans to the end of the
 * input before it fails, then the next opener does the same. 40,000 unclosed
 * `<` took about 4 s per call (measured here), on text a posting supplies,
 * with the Express event loop blocked for all of it.
 *
 * The sources now match `/<[^>]*(>?)/g` (or `/<([^>]*)(>?)/g` for the `+`
 * form) and replace a match only when it closed. A run that never closes is
 * consumed once and handed back unchanged, so the later `<` in it are never
 * tried again; every other match is the one the old pattern made. The output
 * is the same on every input; only the time changes. Keeping `<` out of the
 * tag body (`[^<>]`) is linear too, but it changes what a tag is when an
 * attribute value holds a `<`.
 *
 * This file keeps the quadratic shape out of the wave-1 sources, checks the
 * two forms against the patterns they replace on every short string, and
 * checks and times the shared helpers (`stripHtmlComments`,
 * `replaceScriptStyleBlocks`, `visibleText`) and the Hacker News passes on
 * the inputs that are quadratic for the shapes they replace. Each source's
 * own 40,000-`<` timing lives in its `tests/sources-<slug>.test.mjs`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stripHtmlComments, replaceScriptStyleBlocks, visibleText } from '../server/lib/html-to-text.mjs';
import { stripHtml as agenticStripHtml } from '../server/lib/sources/agenticjobs.mjs';
import { extractPost, replaceAnchorsWithHref } from '../server/lib/sources/hackernews.mjs';

const SOURCES = join(dirname(dirname(fileURLToPath(import.meta.url))), 'server', 'lib', 'sources');

// Wave 1 (a–h). Waves 2–3 and the repo-wide guard over the whole directory
// are CAR-325 / CAR-326: until they land the other sources still carry the
// old shape, so this scan names the files of this wave only.
const WAVE_1 = [
  'agenticjobs', 'applitrack', 'beesite', 'builtin', 'careerviet', 'csod',
  'dassault', 'deutschebahn', 'factorial', 'gem', 'hackernews',
];

/** Source with block and line comments blanked, so prose about the pattern is not flagged. */
function code(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .split('\n')
    .map((line) => (line.trimStart().startsWith('//') ? '' : line))
    .join('\n');
}

test('no wave-1 source strips tags with the quadratic <[^>]*> or <[^>]+> shape', () => {
  const offenders = [];
  for (const name of WAVE_1) {
    const file = `${name}.mjs`;
    const lines = code(readFileSync(join(SOURCES, file), 'utf8')).split('\n');
    lines.forEach((line, i) => {
      if (/<\[\^>\][*+]>/.test(line)) offenders.push(`server/lib/sources/${file}:${i + 1}: ${line.trim().slice(0, 120)}`);
    });
  }
  assert.deepEqual(offenders, [],
    `replace /<[^>]*(>?)/g with (tag, close) => (close ? r : tag), so an unclosed "<" cannot make the strip quadratic:\n${offenders.join('\n')}`);
});

test('the linear forms replace exactly what <[^>]*> and <[^>]+> replaced, on every string up to 6 characters', () => {
  const alphabet = ['<', '>', 'a', ' ', '"', '/'];
  let strings = [''];
  const all = [];
  for (let len = 1; len <= 6; len++) {
    strings = strings.flatMap((s) => alphabet.map((c) => s + c));
    all.push(...strings);
  }
  for (const r of [' ', '']) {
    for (const s of all) {
      const star = s.replace(/<[^>]*(>?)/g, (tag, close) => (close ? r : tag));
      if (star !== s.replace(/<[^>]*>/g, r)) assert.fail(`<[^>]*> form differs on ${JSON.stringify(s)}`);
      const plus = s.replace(/<([^>]*)(>?)/g, (tag, body, close) => (close && body ? r : tag));
      if (plus !== s.replace(/<[^>]+>/g, r)) assert.fail(`<[^>]+> form differs on ${JSON.stringify(s)}`);
    }
  }
});

function assertFast(label, fn, budget = 200) {
  // The quadratic shapes take seconds on every run; the linear ones take
  // under a few milliseconds, which a loaded runner can still stall. The
  // fastest of three runs is what the bound is checked against.
  let best = Infinity;
  for (let i = 0; i < 3 && best >= budget; i++) {
    const started = performance.now();
    fn();
    best = Math.min(best, performance.now() - started);
  }
  assert.ok(best < budget, `${label} took ${Math.round(best)} ms`);
}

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

test('stripHtmlComments removes exactly what the lazy /<!--[\\s\\S]*?-->/g removed, on every string up to 8 characters', () => {
  // `<!--a-->` and `<!-- -->>` are 8 characters; shorter alphabets miss the
  // shapes where the closer is one or two characters long.
  const lazy = /<!--[\s\S]*?-->/g;
  const alphabet = ['<', '!', '-', '>', 'a'];
  let strings = [''];
  for (let len = 1; len <= 8; len++) {
    strings = strings.flatMap((s) => alphabet.map((c) => s + c));
    for (const s of strings) {
      if (stripHtmlComments(s) !== s.replace(lazy, ' ')) assert.fail(`differs on ${JSON.stringify(s)}`);
    }
  }
  // A complete comment goes, an unclosed one stays, no comment is a no-op.
  assert.equal(stripHtmlComments('a<!-- x -->b'), 'a b');
  assert.equal(stripHtmlComments('a<!-- x -->b<!-- y'), 'a b<!-- y');
  assert.equal(stripHtmlComments('plain'), 'plain');
});

test('stripHtmlComments is linear on unclosed "<!--"', () => {
  assertFast('stripHtmlComments on 100,000 unclosed "<!--"', () => stripHtmlComments('<!--'.repeat(100_000)));
});

test('the script/style block strip matches the regex it replaces', () => {
  // The pass agentic-jobs uses next to its generic strip: each opener used
  // to rescan the rest of the text for a closer it never found.
  const tokens = ['<script', '<script>', '<SCRIPT', '<style', '<style>', '<Style a="x>y">', '</script>', '</SCRIPT>',
    '</style>', '</Style>', '</script >', '<scripts>', '<styles', 'İ', 'ſ', 'a', ' ', '>', '<', '/', '"', '\n'];
  for (const wordBoundary of [false, true]) {
    const re = new RegExp(`<(script|style)${wordBoundary ? '\\b' : ''}[^>]*>[\\s\\S]*?<\\/\\1>`, 'gi');
    for (const s of tokenStrings(tokens, 20_000, 12, wordBoundary ? 7 : 8)) {
      const got = replaceScriptStyleBlocks(s, ' ', { wordBoundary });
      if (got !== s.replace(re, ' ')) assert.fail(`wordBoundary=${wordBoundary} differs on ${JSON.stringify(s)}`);
    }
  }
  assert.equal(replaceScriptStyleBlocks('a<script>x</script>b', ''), 'ab');
  assert.equal(replaceScriptStyleBlocks('plain', ' '), 'plain');
});

test('visibleText: well-formed markup as before, linear on unclosed "<" and "<!--"', () => {
  assert.equal(visibleText('<span class="t">Senior <b>Data</b> Engineer</span><!-- x -->'), 'Senior Data Engineer');
  // A `<` in an attribute value is inside the tag, as it was for <[^>]+>.
  assert.equal(visibleText('<a title="x<y">text</a>'), 'text');
  // A complete comment is removed and an unclosed one kept, as the lazy regex did.
  assert.equal(visibleText('a<!-- c -->b'), 'a b');
  assert.equal(visibleText('a<!-- c'), 'a<!-- c');
  assert.equal(visibleText(undefined), '');
  assertFast('visibleText on 100,000 unclosed "<"', () => visibleText('<'.repeat(100_000)));
  assertFast('visibleText on 100,000 unclosed "<!--"', () => visibleText('<!--'.repeat(100_000)));
});

test('the Hacker News anchor pass matches the regex it replaces', () => {
  const re = /<a\s[^>]*href="([^"]+)"[^>]*>.*?<\/a>/gi;
  const tokens = ['<a ', '<A\t', '<a\n', '<a\u00a0', 'href="', 'HREF="', 'x', 'y', '"', '>', '</a>', '</A>', '\n', '\r',
    '\u2028', ' ', '<a href="u">', '<', 'a', '/', '='];
  for (const s of tokenStrings(tokens, 20_000, 14, 11)) {
    if (replaceAnchorsWithHref(s) !== s.replace(re, (_, href) => href)) assert.fail(`differs on ${JSON.stringify(s)}`);
  }
});

test('the Hacker News block-tag pass matches the regex it replaces', () => {
  const tokens = ['<p', '<P ', '</p', '<br', '<pre', '<div', '</li', '<h2', '<h7', '<hr', '>', 'x', ' ', '/', '<'];
  for (const s of tokenStrings(tokens, 20_000, 10, 13)) {
    const got = s.replace(/<\/?(?:p|br|div|li|h[1-6])\b[^>]*(>?)/gi, (tag, close) => (close ? '\n' : tag));
    if (got !== s.replace(/<\/?(?:p|br|div|li|h[1-6])\b[^>]*>/gi, '\n')) assert.fail(`differs on ${JSON.stringify(s)}`);
  }
});

test('well-formed markup strips as before', () => {
  const post = extractPost({
    text: '<p>Acme | Platform Engineer | Remote | <a href="https://acme.example/jobs/1">apply</a></p><p>We build <b>reliable</b> software &amp; tools.</p>',
  });
  assert.equal(post.title, 'Acme | Platform Engineer | Remote |');
  assert.equal(post.url, 'https://acme.example/jobs/1');
  assert.match(post.rawText, /^We build\s+reliable\s+software & tools\.$/m);
  assert.equal(agenticStripHtml('<script>var x = 1;</script><style>.a{}</style><p>Ship &amp; iterate</p>'), 'Ship & iterate');
});

// The passes next to the generic strips: Hacker News' anchor and block-tag
// passes and agentic-jobs' script/style removal. 20,000 repeats is the size
// the parent measured the old shapes at (0.8 to 1.8 s each on main); the
// linear ones take well under 100 ms, also under the coverage instrumentation
// of the coverage gate.
const OPENERS = 20_000;

test('those passes stay linear on unclosed openers', () => {
  // The anchor pass: `<a ` openers with no `>` at all, and anchors with no closer.
  // The second walks five position lists of 20,000, so it gets a wider bound.
  assertFast('extractPost on 20,000 "<a " with no ">"', () => extractPost({ text: '<a '.repeat(OPENERS) }));
  assertFast('extractPost on 20,000 "<a href" with no "</a>"', () => extractPost({ text: '<a href="x">'.repeat(OPENERS) }), 400);
  // The block-tag pass: `<p ` openers with no `>`.
  assertFast('extractPost on 20,000 "<p " with no ">"', () => extractPost({ text: `x\n${'<p '.repeat(OPENERS)}` }));
  // The script/style pass: openers with no `>`, and blocks with no closer.
  assertFast('stripHtml on 20,000 "<script" with no ">"', () => agenticStripHtml('<script'.repeat(OPENERS)));
  assertFast('stripHtml on 20,000 "<script>" with no closer', () => agenticStripHtml('<script>'.repeat(OPENERS)));
});
