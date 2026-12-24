/**
 * tests/linear-tag-strip.test.mjs — the repo-wide guard against the quadratic
 * HTML-strip shapes the parent retired in #7384 / #7289 / #7386, plus the
 * wave-3 (r–z) timings and equivalence cases (CAR-326). Mirror of the parent's
 * tests/providers/linear-tag-strip.test.mjs.
 *
 * WHY. A generic tag strip such as `/<[^>]*>/g` or `/<[^>]+>/g` is quadratic on
 * text with many `<` and no closing `>`: each opener scans to the end of the
 * input before it fails, then the next opener does the same. 20,000 of them
 * take about a second, and a 200 KB page of `<` blocked this server's event
 * loop for a minute — this is a long-lived Express process, so one hostile
 * posting or user-supplied page stalls everything else with it. The lazy
 * `<!--[\s\S]*?-->` and `<script[\s\S]*?<\/script>` forms are quadratic the
 * same way on openers that never close.
 *
 * Every strip under server/lib now either matches `/<[^>]*(>?)/g` (or
 * `/<([^>]*)(>?)/g` for the `+` form) and replaces a match only when it
 * closed — a run that never closes is consumed once and handed back unchanged,
 * so the later `<` in it are never tried again — or finds its closers with
 * indexOf (stripHtmlComments / replaceScriptStyleBlocks in html-to-text.mjs).
 * The output is the same on every input; only the time changes.
 *
 * WHAT IS FLAGGED. The retired spellings, matched on the code with its comments
 * blanked (prose about a pattern is not a hit) and with string, template and
 * regex literals read as such, so a comment opener inside a string literal (an
 * HTTP `accept` header carries one) cannot blank the code after it. This file
 * is not under server/lib,
 * and the linear helpers spell none of the retired shapes, so neither needs an
 * exclusion list — the first test pins both facts.
 *
 * This file holds the retired spellings on purpose, as oracles: the old
 * patterns are correct, only slow, and on a string of a few dozen characters
 * they are instant.
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(dirname(fileURLToPath(import.meta.url))));
const LIB = join(ROOT, 'server', 'lib');

// routes/cv-studio.mjs resolves the project root when it is imported, so it
// gets an empty temp root: nothing here may read a real checkout, and nothing
// touches the network.
let tmpRoot;
let decodeEntities;
let stripHtmlComments;
let replaceScriptStyleBlocks;
let sharedVisibleText;
let remotli; let rheinmetall; let rss; let senjob; let successfactors; let telegram; let rexx; let tkms; let cvStudio; let hackernews;
before(async () => {
  tmpRoot = mkdtempSync(join(tmpdir(), 'linear-tag-strip-'));
  process.env.CAREER_OPS_ROOT = tmpRoot;
  ({ decodeEntities } = await import('../server/lib/html-entities.mjs'));
  ({ stripHtmlComments, replaceScriptStyleBlocks, visibleText: sharedVisibleText } = await import('../server/lib/html-to-text.mjs'));
  remotli = await import('../server/lib/sources/remotli.mjs');
  rheinmetall = await import('../server/lib/sources/rheinmetall.mjs');
  rss = await import('../server/lib/sources/rss.mjs');
  senjob = await import('../server/lib/sources/senjob.mjs');
  successfactors = await import('../server/lib/sources/successfactors.mjs');
  telegram = await import('../server/lib/sources/telegram.mjs');
  rexx = await import('../server/lib/sources/rexx.mjs');
  tkms = await import('../server/lib/sources/tkms.mjs');
  cvStudio = await import('../server/lib/routes/cv-studio.mjs');
  hackernews = await import('../server/lib/sources/hackernews.mjs');
});
after(() => {
  delete process.env.CAREER_OPS_ROOT;
  if (tmpRoot) rmSync(tmpRoot, { recursive: true, force: true });
});

// ── the guard ──────────────────────────────────────────────────────────────

const REGEX_AFTER_KEYWORDS = new Set(['return', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete', 'void', 'case', 'do', 'else', 'yield', 'await', 'throw']);

/** Index just past the quoted literal that starts at `src[i]`. A newline ends a
 *  string that never closed (a template may span lines). */
function stringEnd(src, i, quote) {
  let j = i + 1;
  while (j < src.length) {
    const c = src[j];
    if (c === '\\') { j += 2; continue; }
    if (c === quote) return j + 1;
    if (c === '\n' && quote !== '`') return j;
    j += 1;
  }
  return j;
}

/** Index just past the regex literal that starts at `src[i]`, or 0 when none
 *  closes on this line (the `/` was a division). */
function regexEnd(src, i) {
  let j = i + 1;
  while (j < src.length) {
    const c = src[j];
    if (c === '\\') { j += 2; continue; }
    if (c === '\n') return 0;
    if (c === '[') {
      j += 1;
      while (j < src.length && src[j] !== '\n' && src[j] !== ']') j += src[j] === '\\' ? 2 : 1;
      if (src[j] !== ']') return 0;
      j += 1;
      continue;
    }
    if (c === '/') {
      j += 1;
      while (/[a-z]/i.test(src[j] ?? '')) j += 1;
      return j;
    }
    j += 1;
  }
  return 0;
}

/** Whether the `/` at hand starts a regex literal. `prev` is the last
 *  significant character before it (')' also stands for "a literal just
 *  ended"), `word` the identifier that character ends, if any. */
function regexStartsHere(prev, word) {
  if (prev === '') return true; // start of the file
  if (prev === ')' || prev === ']') return false; // after an operand
  if (/[\w$]/.test(prev)) return word === '' || REGEX_AFTER_KEYWORDS.has(word);
  return true; // after an operator, a bracket or `}`
}

/** `src` with its comments blanked (newlines kept, so line numbers hold) and
 *  its string, template and regex literals copied through untouched. */
function code(src) {
  const out = [];
  const special = /["'`\/]/g;
  let i = 0;
  let prev = '';
  let word = '';
  const plain = (run) => {
    const t = run.trimEnd();
    if (!t) return;
    prev = t.slice(-1);
    word = /[\w$]/.test(prev) ? /[\w$]+$/.exec(t)[0] : '';
  };
  while (i < src.length) {
    const c = src[i];
    if (c === '/' && src[i + 1] === '/') {
      let j = i;
      while (j < src.length && src[j] !== '\n') j += 1;
      out.push(' '.repeat(j - i));
      i = j;
    } else if (c === '/' && src[i + 1] === '*') {
      const end = src.indexOf('*/', i + 2);
      const stop = end < 0 ? src.length : end + 2;
      out.push(src.slice(i, stop).replace(/[^\n]/g, ' '));
      i = stop;
    } else if (c === '"' || c === "'" || c === '`') {
      const end = stringEnd(src, i, c);
      out.push(src.slice(i, end));
      prev = ')'; word = '';
      i = end;
    } else if (c === '/' && regexStartsHere(prev, word)) {
      const end = regexEnd(src, i);
      if (end) {
        out.push(src.slice(i, end));
        prev = ')'; word = '';
        i = end;
      } else {
        out.push(c);
        prev = c; word = '';
        i += 1;
      }
    } else if (c === '/') { // a division: an ordinary character
      out.push(c);
      prev = c; word = '';
      i += 1;
    } else {
      special.lastIndex = i;
      const hit = special.exec(src);
      const stop = hit ? hit.index : src.length;
      const run = src.slice(i, stop);
      out.push(run);
      plain(run);
      i = stop;
    }
  }
  return out.join('');
}

// The retired shapes, as they are spelled in source. LAZY is the lazy run that
// rescans the rest of the input from every opener that has no closer. The
// patterns are built from String.raw templates: every backslash in them is one
// a regex literal in the scanned source carries (`\b`, `\/`) or an escape.
const LAZY = String.raw`(?:\[\\s\\S\]|\.)\*\?`;
const RETIRED = [
  ['/<[^>]*>/ or /<[^>]+>/', /<\[\^>\][*+]>/],
  ['a lazy /<!--[\\s\\S]*?-->/', new RegExp(String.raw`<!--${LAZY}-->`)],
  ['a lazy /<script[\\s\\S]*?<\\/script>/ (or its <style> twin)', new RegExp(String.raw`<(?:script|style)(?:\\b)?${LAZY}<\\/(?:script|style)`, 'i')],
  ['a lazy /<(script|style)[^>]*>[\\s\\S]*?<\\/\\1>/', new RegExp(String.raw`<\(script\|style\)(?:\\b)?\[\^>\]\*>${LAZY}<\\/\\1`)],
  ['a quadratic tag strip with a tag-name class or alternation (e.g. /<\\/?[a-zA-Z][^>]*>/ or /<\\/?(?:p|br|div|li|h[1-6])\\b[^>]*>/)',
    new RegExp(String.raw`\.replace\(\s*\/<\\?\/?\??(?:\[[^\]]+\]|\(\?:[^)]*\))[^/\n]*?\[\^>\][*+]>`)],
  ['a .replace tag strip with a lazy `.*?<\\/tag>` run (e.g. an anchor-to-href rewrite)',
    /\.replace\(\s*\/<(?!(?:script|style)(?:\\b)?)[^\n]*\.\*\?<\\\/[^\n]*?>/],
];

/** Every retired shape in `src`, with the line it sits on. */
function hits(src) {
  const found = [];
  const original = src.split('\n');
  code(src).split('\n').forEach((line, i) => {
    for (const [shape, re] of RETIRED) {
      if (re.test(line)) found.push({ line: i + 1, shape, text: original[i].trim().slice(0, 120) });
    }
  });
  return found;
}

function* mjsFiles(dir) {
  for (const name of readdirSync(dir).sort()) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* mjsFiles(p);
    else if (name.endsWith('.mjs')) yield p;
  }
}

const read = (rel) => readFileSync(join(LIB, rel), 'utf8');
const report = (file, found) => found.map((h) => `${relative(LIB, file)}:${h.line}: ${h.shape} — ${h.text}`);
const HOW_TO_FIX = 'a tag strip is /<[^>]*(>?)/g — /<([^>]*)(>?)/g for the `+` form — with a replacer that returns the '
  + 'match when it did not close; comments and script/style blocks go through stripHtmlComments() / '
  + 'replaceScriptStyleBlocks() in html-to-text.mjs';

test('the guard flags each retired spelling — and nothing else', () => {
  // String.raw: the backslashes are the ones a source file carries.
  const Q = '`';
  const flagged = [
    String.raw`s.replace(/<[^>]*>/g, ' ')`,
    String.raw`s.replace(/<[^>]+>/g, ' ')`,
    String.raw`s.replace(/<!--[\s\S]*?-->/g, ' ')`,
    String.raw`s.replace(/<script[\s\S]*?<\/script>/gi, '')`,
    String.raw`s.replace(/<style\b[\s\S]*?<\/style[^>]*>/gi, ' ')`, // the cv-studio spelling
    String.raw`html.replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, ' ')`,
    String.raw`html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')`,
    String.raw`str.replace(/<!\[CDATA\[[\s\S]*?\]\]>|<!--[\s\S]*?-->/g, '#')`, // a branch of an alternation
    "const re = new RegExp('<[^>]*>', 'g')", // built at runtime is still the shape
    String.raw`text.replace(/<script.*?<\/script>/gis, '')`, // a dot run under the s flag
    String.raw`s.replace(/<\/?[a-zA-Z][^>]*>/g, '')`, // the telegram spelling
    String.raw`s.replace(/<\/?(?:p|br|div|li|h[1-6])\b[^>]*>/gi, '\n')`, // the hackernews spelling
    String.raw`s.replace(/<\/?[a-z][^>]+>/g, ' ')`, // the same shape with the `+` quantifier
    String.raw`s.replace(/<a\s[^>]*href="([^"]+)"[^>]*>.*?<\/a>/gi, (_, href) => href)`, // the hackernews anchor fastener
  ];
  for (const src of flagged) assert.equal(hits(src).length, 1, `not flagged:\n${src}`);

  const clean = [
    "s.replace(/<([^>]*)(>?)/g, (tag, body, close) => (close && body ? ' ' : tag))",
    "s.replace(/<[^>]*(>?)/g, (tag, close) => (close ? ' ' : tag))",
    'stripHtmlComments(s)',
    "out = out.replace(/[<>]/g, ' ')",
    "// used to be s.replace(/<[^>]*>/g, ' ')", // a line comment
    '/**\n * prose: `/<[^>]+>/g` and `<!--[\\s\\S]*?-->` are quadratic\n */\ns.trim();',
    "const parts = p.split(/[^/]+/); const slashes = s.replace(/[/*]/g, '');", // a slash inside a class
    String.raw`const q = s.replace(/["']/g, ''); const r = x.match(/\d+\/\d+/);`, // quotes inside a regex literal
    'const a = n / 2; const b = a / 3;', // division
    `const kind = ${Q}script${Q}; const open = new RegExp(${Q}<\${kind}\\\\b${Q}, 'gi');`, // the linear opener
  ];
  for (const src of clean) assert.deepEqual(hits(src), [], `flagged:\n${src}`);

  // A comment opener inside a string must not blank the rest of the line.
  const hidden = hits("accept: 'text/plain,*/*',\ns.replace(/<[^>]*>/g, ' '); /* later */");
  assert.deepEqual(hidden.map((h) => h.line), [2]);

  // The linear helpers spell none of the retired shapes; their prose sits in comments.
  assert.deepEqual(hits(read('html-to-text.mjs')), []);
});

// The slice this issue (CAR-326) owns. The repo-wide guard below it is the
// deliverable's point: every module under server/lib is on a linear strip, so
// a wave that lands later cannot reintroduce the quadratic shape anywhere.
const WAVE3 = [
  'sources/remotli.mjs', 'sources/rheinmetall.mjs', 'sources/rss.mjs', 'sources/senjob.mjs',
  'sources/successfactors.mjs', 'sources/telegram.mjs', 'sources/rexx.mjs', 'sources/tkms.mjs',
  'routes/cv-studio.mjs',
];

test('wave 3 (remotli … routes/cv-studio) carries none of the retired shapes', () => {
  const offenders = WAVE3.flatMap((rel) => report(join(LIB, rel), hits(read(rel))));
  assert.deepEqual(offenders, [], `${HOW_TO_FIX}\n${offenders.join('\n')}`);
});

test('no module under server/lib strips tags, comments or script/style blocks in quadratic time', () => {
  const offenders = [];
  for (const file of mjsFiles(LIB)) offenders.push(...report(file, hits(readFileSync(file, 'utf8'))));
  assert.deepEqual(offenders, [], `${HOW_TO_FIX}\n${offenders.join('\n')}`);
});

// ── the linear forms replace exactly what the retired ones replaced ─────────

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

test('stripHtmlComments replaces exactly what the lazy comment regex replaced, on every string up to 7 characters', () => {
  // Seven characters is the shortest complete comment, `<!--x-->`.
  const alphabet = ['<', '!', '-', '>', 'a'];
  let strings = [''];
  const all = [];
  for (let len = 1; len <= 7; len++) {
    strings = strings.flatMap((s) => alphabet.map((c) => s + c));
    all.push(...strings);
  }
  for (const s of all) {
    const got = stripHtmlComments(s);
    if (got !== s.replace(/<!--[\s\S]*?-->/g, ' ')) assert.fail(`differs on ${JSON.stringify(s)}`);
  }
});

// The pass the parent's agentic-jobs and jd-years strips use, and web-ui's
// routes once they drop their lazy block regexes: each opener up to its first
// `>`, then up to the first exact closer of the same kind. Checked against the
// regex it stands for on token strings, as the parent's test does.
test('replaceScriptStyleBlocks replaces exactly the block regexes it stands for', () => {
  const tokens = ['<script', '<script>', '<SCRIPT', '<style', '<style>', '<Style a="x>y">', '</script>', '</SCRIPT>',
    '</style>', '</Style>', '</script >', '<scripts>', '<styles', 'İ', 'ſ', 'a', ' ', '>', '<', '/', '"', '\n'];
  for (const wordBoundary of [false, true]) {
    const re = new RegExp(`<(script|style)${wordBoundary ? '\\b' : ''}[^>]*>[\\s\\S]*?<\\/\\1>`, 'gi');
    for (const s of tokenStrings(tokens, 5000, 12, wordBoundary ? 7 : 8)) {
      const got = replaceScriptStyleBlocks(s, ' ', { wordBoundary });
      if (got !== s.replace(re, ' ')) assert.fail(`wordBoundary=${wordBoundary} differs on ${JSON.stringify(s)}`);
    }
  }
});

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

// ── the wave-3 modules ─────────────────────────────────────────────────────
//
// For each module, `run` pushes a fragment through the module's own strip — its
// public function, or the parser that owns a private one — and `old` is the
// chain the module had before, retired regexes included. The two must agree on
// every input: only the time was allowed to change. `slow` lists the inputs
// that were quadratic.

const N = 40_000;
const unclosed = (opener) => opener.repeat(N);

// remotli, rheinmetall, successfactors and tkms shared this chain.
const oldClean = (s) => decodeEntities(s.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
const oldRss = (s) => decodeEntities(s).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
const oldSenjob = (s) => decodeEntities(String(s ?? '').replace(/<!--[\s\S]*?-->/g, ' ').replace(/<[^>]+>/g, ' '))
  .replace(/\s+/g, ' ').trim();
const oldTelegram = (fragment) => {
  const finish = (s) => decodeEntities(s).replace(/[ \t\u00a0]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  let s = String(fragment || '')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div)>/gi, '\n');
  for (let i = 0; i < 8; i++) {
    const next = s.replace(/<\/?[a-zA-Z][^>]*>/g, '');
    if (next === s) return finish(s);
    s = next;
  }
  return finish(s.replace(/[<>]/g, ''));
};
const oldRexx = (fragment) => {
  let s = String(fragment ?? '').replace(/<!--[\s\S]*?-->/g, ' ');
  let prev;
  do {
    prev = s;
    s = s.replace(/<[^>]*>/g, ' ');
  } while (s !== prev);
  return decodeEntities(s).replace(/\s+/g, ' ').trim();
};
const oldHackernews = (child) => {
  if (!child || child.deleted || child.dead) return null;
  const raw = typeof child.text === 'string' ? child.text : '';
  if (!raw.trim()) return null;
  const plain = decodeEntities(raw
    .replace(/<a\s[^>]*href="([^"]+)"[^>]*>.*?<\/a>/gi, (_, href) => href)
    .replace(/<\/?(?:p|br|div|li|h[1-6])\b[^>]*>/gi, '\n')
    .replace(/<([^>]*)(>?)/g, (tag, body, close) => (close && body ? ' ' : tag)))
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n');
  const lines = plain.split('\n').map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) return null;
  const rawTitle = lines[0]
    .replace(/https?:\/\/[^\s]+/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .slice(0, 200);
  if (!rawTitle) return null;
  const urlMatch = plain.match(/https?:\/\/[^\s<>"')]+/);
  if (!urlMatch) return null;
  const url = urlMatch[0].replace(/[.,;!?)]+$/, '');
  return { title: rawTitle, url, rawText: plain };
};
const HN_CHILD = (body) => ({ text: `${body}\nhttps://jobs.example.test/4711` });

const MAX_JD = 24 * 1024; // routes/cv-studio.mjs
const oldCvStudio = (html) => {
  let text = String(html || '')
    .replace(/<script\b[\s\S]*?<\/script[^>]*>/gi, ' ')
    .replace(/<style\b[\s\S]*?<\/style[^>]*>/gi, ' ');
  let prev;
  let passes = 0;
  do { prev = text; text = text.replace(/<[^>]*>/g, ' '); } while (text !== prev && ++passes < 8);
  return text.replace(/[<>]/g, ' ').replace(/\s+/g, ' ').slice(0, MAX_JD).trim();
};

const RHEINMETALL_ORIGIN = 'https://www.rheinmetall.com';
const RHEINMETALL_PAGE = (title) => '<div class="flex gap-0.5 group"><a href="/en/job/data-engineer/4711">Data Engineer</a>'
  + `<div class="text-sm font-bold md:text-xl mb-2">${title}</div><div class="flex flex-wrap mr-6">Rheinmetall AG | Düsseldorf</div></div>`;
const SF_CTX = { jobBase: 'https://jobs.example.com', fallbackCompany: 'Example' };
const SF_TILE = (title) => '<li class="job-tile job-id-4711" data-url="/job/Berlin-Data-Engineer/4711/">'
  + `<a class="jobTitle-link" href="/job/Berlin-Data-Engineer/4711/">${title}</a><div id="4711-section-city-value">Berlin</div></li>`;
const RSS_DOC = (title) => '<rss version="2.0"><channel><title>Feed</title><item>'
  + `<title>${title}</title><link>https://jobs.example.test/j/4711</link><description><![CDATA[Senior role]]></description></item></channel></rss>`;
const SENJOB_ROW = (body) => `<tr><td><a href="https://senjob.com/jobseekers/developpeur-fullstack_e_163401.html">${body}</a></td></tr>`;
const TELEGRAM_POST = (body) => '<div class="tgme_widget_message" data-post="chan/4711">'
  + `<div class="tgme_widget_message_text js_message_text">${body}</div><time datetime="2026-07-31T16:00:14+00:00">Jul 31</time></div>`;
const REXX_BASE = 'https://jobs.example.com/stellenangebote.html';
const REXX_HOST = 'jobs.example.com';
const REXX_CARD = (title) => '<div id="joboffers"><article class="joboffer_container" data-id="4711">'
  + `<div class="joboffer_title_text joboffer_box"><a href="https://jobs.example.com/data-engineer-de-j4711.html">${title}</a></div>`
  + '<span class="job_standort">Berlin</span></article></div>';
const TKMS_CFG = { origin: 'https://jobs.tkmsgroup.com', locale: 'en' };
const TKMS_JSON = (title) => ({ jobs: [{ data: { id: 4711, title } }], totalHits: 1, nextPage: null });
const REMOTLI_ROW = (description) => ({ jobs: { title: 'Engineer', status: 'active', slug: 'engineer', description }, companies: {} });

const MODULES = [
  {
    label: 'sources/remotli.mjs',
    run: (f) => remotli.htmlToText(f),
    old: oldClean,
    tokens: true,
    slow: [
      ['htmlToText on 40,000 unclosed "<"', () => remotli.htmlToText(unclosed('<'))],
      ['normalizeRemotliJob on a description of 40,000 "<"', () => remotli.normalizeRemotliJob(REMOTLI_ROW(unclosed('<')))],
    ],
  },
  {
    label: 'sources/rheinmetall.mjs',
    run: (f) => rheinmetall.parseVacancies(RHEINMETALL_PAGE(f), RHEINMETALL_ORIGIN)[0]?.title ?? '',
    old: oldClean,
    slow: [['parseVacancies on a title of 40,000 "<"', () => rheinmetall.parseVacancies(RHEINMETALL_PAGE(unclosed('<')), RHEINMETALL_ORIGIN)]],
  },
  {
    label: 'sources/rss.mjs',
    run: (f) => rss.parseRss(RSS_DOC(f), 'jobs.example.test')[0]?.title ?? '',
    old: oldRss,
    slow: [['parseRss on a title of 40,000 "<"', () => rss.parseRss(RSS_DOC(unclosed('<')), 'jobs.example.test')]],
  },
  {
    label: 'sources/senjob.mjs',
    run: (f) => senjob.visibleText(f),
    old: oldSenjob,
    tokens: true,
    slow: [
      ['visibleText on 40,000 unclosed "<"', () => senjob.visibleText(unclosed('<'))],
      ['visibleText on 40,000 unclosed "<!--"', () => senjob.visibleText(unclosed('<!--'))],
      ['parseListingPage on an anchor body of 40,000 "<!--"', () => senjob.parseListingPage(SENJOB_ROW(unclosed('<!--')))],
    ],
  },
  {
    label: 'sources/successfactors.mjs',
    run: (f) => successfactors.parseSuccessfactors(SF_TILE(f), SF_CTX)[0]?.title ?? '',
    old: oldClean,
    slow: [['parseSuccessfactors on a title of 40,000 "<"', () => successfactors.parseSuccessfactors(SF_TILE(unclosed('<')), SF_CTX)]],
  },
  {
    label: 'sources/telegram.mjs',
    run: (f) => telegram.visibleText(f),
    old: oldTelegram,
    tokens: true,
    slow: [
      ['visibleText on 40,000 unclosed "<"', () => telegram.visibleText(unclosed('<'))],
      ['visibleText on 40,000 unclosed "<!--"', () => telegram.visibleText(unclosed('<!--'))],
      ['parseChannelPage on a post body of 40,000 "<!--"', () => telegram.parseChannelPage(TELEGRAM_POST(unclosed('<!--')), 'chan')],
      ['visibleText on 40,000 unclosed "<a"', () => telegram.visibleText(unclosed('<a'))],
      ['parseChannelPage on a post body of 40,000 "<a"', () => telegram.parseChannelPage(TELEGRAM_POST(unclosed('<a')), 'chan')],
    ],
  },
  {
    label: 'sources/hackernews.mjs',
    run: (f) => JSON.stringify(hackernews.extractPost(HN_CHILD(f))),
    old: (f) => JSON.stringify(oldHackernews(HN_CHILD(f))),
    tokens: true,
    slow: [
      ['extractPost on a post body of 40,000 "<p"', () => hackernews.extractPost(HN_CHILD(unclosed('<p')))],
      ['extractPost on a post body of 40,000 "<br"', () => hackernews.extractPost(HN_CHILD(unclosed('<br')))],
      ['extractPost on a post body of 40,000 "<a "', () => hackernews.extractPost(HN_CHILD(unclosed('<a ')))],
      ['extractPost on 40,000 "<a href=\\"x\\">" with no closer', () => hackernews.extractPost(HN_CHILD(unclosed('<a href="x">')))],
    ],
  },
  {
    label: 'sources/rexx.mjs',
    run: (f) => rexx.parseListPage(REXX_CARD(f), REXX_BASE, REXX_HOST).rows[0]?.title ?? '',
    old: oldRexx,
    slow: [
      ['parseListPage on a title of 40,000 "<"', () => rexx.parseListPage(REXX_CARD(unclosed('<')), REXX_BASE, REXX_HOST)],
      ['parseListPage on a title of 40,000 "<!--"', () => rexx.parseListPage(REXX_CARD(unclosed('<!--')), REXX_BASE, REXX_HOST)],
    ],
  },
  {
    label: 'sources/tkms.mjs',
    run: (f) => tkms.parseQuery(TKMS_JSON(f), TKMS_CFG).rows[0]?.title ?? '',
    old: oldClean,
    slow: [['parseQuery on a title of 40,000 "<"', () => tkms.parseQuery(TKMS_JSON(unclosed('<')), TKMS_CFG)]],
  },
  {
    label: 'routes/cv-studio.mjs',
    run: (f) => cvStudio.htmlToSourceText(f),
    old: oldCvStudio,
    tokens: true,
    slow: [
      ['htmlToSourceText on 40,000 unclosed "<"', () => cvStudio.htmlToSourceText(unclosed('<'))],
      ['htmlToSourceText on 40,000 "<script>" with no closer', () => cvStudio.htmlToSourceText(unclosed('<script>'))],
      ['htmlToSourceText on 40,000 "<style>" with no closer', () => cvStudio.htmlToSourceText(unclosed('<style>'))],
    ],
  },
];

// Fragments that can sit in every slot above: they do not close the enclosing
// element or leave its attribute.
const FRAGMENTS = [
  'Senior <b>Data</b> Engineer',
  'R&amp;D Engineer &amp; Team Lead',
  '<span class="t">Lead</span><!-- note --> Dev',
  '<a title="x<y">text</a>',
  'a<b', '<>', '<<', '<<<', '<a href="x',
  '<!-- c -->', '<!-- c', 'x<!--', '<!-- a --><!-- b -->rest',
  '5 < 10 > 3',
];
const TOKENS = ['<', '>', 'a', ' ', '"', '/', '\n', '<!--', '-->', '<!-', '<b>', '</b>', '<script>', '</script>', '<script',
  '<style>', '</style>', '</script >', '</STYLE >', '<style ', '</', '<!', '&amp;', '&lt;', '-'];

test('every wave-3 module strips exactly as it did (well-formed markup, and what the old strip made of anything else)', () => {
  for (const m of MODULES) {
    for (const f of FRAGMENTS) assert.equal(m.run(f), m.old(f), `${m.label} on ${JSON.stringify(f)}`);
    if (!m.tokens) continue;
    for (const s of tokenStrings(TOKENS, 5000, 10, 7)) {
      assert.equal(m.run(s), m.old(s), `${m.label} on ${JSON.stringify(s)}`);
    }
  }
});

test('hackernews anchor-to-href rewrite matches the retired regex on anchors and hostile runs', () => {
  const anchors = [
    '<a href="https://x.test/a">Senior Dev</a>',
    '<a class="x" href="https://x.test/b">Role</a> tail',
    '<a href="x">unclosed anchor',
    '<a href="x">line\n</a>',
    '<A HREF="x">Upper</A>',
    '<a href="a>b">gt</a>',
    '<a href="x"><a href="y">nested</a>',
    '<a  href="x" class="y">spaced</a>',
  ];
  const anchorTokens = ['<a ', '<A ', '<a', 'href="', 'HREF="', 'href=', '"', '>', '</a>', '</A>', '</a >', '\n', '\r', 'x', '<', ' ', '/', 'a', ' =', 'h', 'r', 'e', 'f', 'a>', '">', '/a>'];
  for (const f of anchors) {
    assert.equal(
      JSON.stringify(hackernews.extractPost(HN_CHILD(f))),
      JSON.stringify(oldHackernews(HN_CHILD(f))),
      `anchor fragment ${JSON.stringify(f)}`,
    );
  }
  for (const s of tokenStrings(anchorTokens, 5000, 12, 11)) {
    assert.equal(
      JSON.stringify(hackernews.extractPost(HN_CHILD(s))),
      JSON.stringify(oldHackernews(HN_CHILD(s))),
      `anchor tokens ${JSON.stringify(s)}`,
    );
  }
});

test('well-formed markup strips as before; a run that never closes is kept, not eaten', () => {
  // The parent's cases (tests/providers/linear-tag-strip.test.mjs and the
  // senjob / careerviet / itviec ones its visibleText came from).
  assert.equal(sharedVisibleText('<span class="t">Senior <b>Data</b> Engineer</span><!-- x -->'), 'Senior Data Engineer');
  // A `<` in an attribute value is inside the tag, as it was for <[^>]+>.
  assert.equal(sharedVisibleText('<a title="x<y">text</a>'), 'text');
  assert.equal(sharedVisibleText('Senior Dev <!-- ad --> <img src="x.gif">'), 'Senior Dev');
  // A complete comment is removed and an unclosed one kept, as the lazy regex did.
  assert.equal(sharedVisibleText('Senior <!-- ad --> Dev'), 'Senior Dev');
  assert.equal(sharedVisibleText('Senior <!-- ad Dev'), 'Senior <!-- ad Dev');

  assert.equal(remotli.htmlToText('<p>We build <b>reliable</b> software &amp; tools.</p>'), 'We build reliable software & tools.');
  assert.equal(rheinmetall.parseVacancies(RHEINMETALL_PAGE('Data <b>Engineer</b> (m/w/d)'), RHEINMETALL_ORIGIN)[0].title, 'Data Engineer (m/w/d)');
  assert.equal(rss.parseRss(RSS_DOC('Senior <b>Dev</b>'), 'jobs.example.test')[0].title, 'Senior Dev');
  assert.equal(senjob.visibleText('Developpeur Fullstack <!-- d ico postulez --> <img src="x.gif">'), 'Developpeur Fullstack');
  assert.equal(senjob.visibleText('&amp;quot;'), '&quot;'); // decoded once
  assert.equal(successfactors.parseSuccessfactors(SF_TILE('Data <b>Engineer</b>'), SF_CTX)[0].title, 'Data Engineer');
  assert.equal(telegram.visibleText('Role <b>Dev</b><br/>Next'), 'Role Dev\nNext');
  assert.equal(telegram.visibleText('<<b>script>alert(1)<<b>/script>'), 'alert(1)'); // the fixed point is kept
  assert.equal(rexx.parseListPage(REXX_CARD('Data <b>Engineer</b> <!-- x --> (m/w/d)'), REXX_BASE, REXX_HOST).rows[0].title, 'Data Engineer (m/w/d)');
  assert.equal(tkms.parseQuery(TKMS_JSON('R&amp;D <b>Engineer</b>'), TKMS_CFG).rows[0].title, 'R&D Engineer');
  assert.equal(cvStudio.htmlToSourceText('<html><body><h1>Portfolio</h1><script>var x = 1;</script><p>Built <b>X</b>.</p></body></html>'), 'Portfolio Built X .');
  // The cv-studio closer allowed `</script >`: a later exact closer must not swallow the text between.
  assert.equal(cvStudio.htmlToSourceText('<script>a</script ><p>Hello</p><script>b</script>'), 'Hello');

  // Hostile input comes out exactly as it did from the old strips.
  assert.equal(remotli.htmlToText(unclosed('<')), unclosed('<'));
  assert.equal(senjob.visibleText(unclosed('<!--')), unclosed('<!--'));
  assert.equal(telegram.visibleText(unclosed('<!--')), unclosed('<!--'));
  assert.equal(rexx.parseListPage(REXX_CARD(unclosed('<')), REXX_BASE, REXX_HOST).rows[0].title, unclosed('<'));
  assert.equal(tkms.parseQuery(TKMS_JSON(unclosed('<')), TKMS_CFG).rows[0].title, unclosed('<'));
  assert.equal(cvStudio.htmlToSourceText(unclosed('<')), '');
  assert.equal(cvStudio.htmlToSourceText(unclosed('<script>')), '');
});

// Quadratic, each input below took from four to seven seconds on a laptop;
// linear, about a millisecond. A quadratic strip is slow on every run, while a
// loaded runner stalls one run at random, so the fastest of three runs is what
// the bound is checked against.
const BUDGET_MS = 500;
function assertFast(label, fn) {
  let best = Infinity;
  for (let i = 0; i < 3 && best >= BUDGET_MS; i += 1) {
    const started = performance.now();
    fn();
    best = Math.min(best, performance.now() - started);
  }
  assert.ok(best < BUDGET_MS, `${label} took ${Math.round(best)} ms`);
}

test('every wave-3 module strips a run of unclosed "<", "<!--" or "<script>" in linear time', () => {
  for (const m of MODULES) {
    for (const [label, fn] of m.slow) assertFast(`${m.label}: ${label}`, fn);
  }
});
