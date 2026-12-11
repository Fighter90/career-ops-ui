/**
 * docs/DOMAIN.md gate (CAR-365) — the agent vocabulary stays grounded in the tree.
 *
 * docs/DOMAIN.md is the vocabulary an executor and a reviewer share: one accepted
 * name per concept, the synonyms to avoid, and for every term a 1–2 line
 * definition plus the file that defines it. A dictionary is only worth reading
 * while its paths resolve and its numbers are the tree's, and both rot silently
 * (a renamed module, the next source) — CONTEXT.md and the help bundles each
 * drifted that way before a gate existed. This source-static gate holds the page
 * to what the issue asked for:
 *
 *   - the file exists, AGENTS.md points at it in exactly one line — the only
 *     line of AGENTS.md that says where the vocabulary lives — CONTEXT.md
 *     points back, and no other entry point (the files opencode.json loads,
 *     CLAUDE.md, every packaged skill, the SDD index) calls CONTEXT.md the
 *     vocabulary, so where a new term goes is said once, from every file that
 *     says it;
 *   - at least 20 term rows, one row per name, each with a definition and a
 *     canonical source — rows are found by their table header; a compound term
 *     cell (an alias, a "vs" contrast, two tiers round a slash) is checked name
 *     by name; and the terms the issue names by hand must each have a row;
 *   - the telegram row states the contract its source keeps — a post with no text
 *     body is no row, title_filter separates the postings — and cites the test that
 *     pins it: "every post becomes a row" is what the strict reader's header says
 *     of this reader, and it is not true;
 *   - every path the page quotes is grounded — a backticked path or a relative
 *     link. A quoted one exists in the repo; or it is a parent-layer path web-ui
 *     itself names in server/lib/paths.mjs (`data/pipeline.md` lives outside this
 *     repo, so existence cannot vouch for it — PATHS can); or it lies outside this
 *     repo's tree — under a root paths.mjs names or .gitignore keeps out
 *     (`.swarm/`), or a bare name (a parent script web-ui runs) — and a file the
 *     same row cites writes its full path (`data/last-scan.json` is derived, not
 *     listed in PATHS). A path of this repo is never grounded by a mention: a
 *     renamed module fails while the row still cites a file that names it. A link
 *     must resolve from docs/;
 *   - the live counts it states equal the live registry — the rows are located by
 *     their name, never by the number, so a wrong number cannot hide the row.
 *
 * Not checked, and not claimed: the export a `path::symbol` token names (the path
 * is — the symbol is dropped first, so a renamed export passes), a directory named
 * alone (`tests/`, `reports/` — no second segment, so not shaped like a path), a
 * token with a placeholder (`qa/QA-REGRESSION-PROMPT-v<version>.md`), and a bare
 * name that does not exist — it is taken on a mention alone, because a parent
 * script has no directory to tell it by, so a renamed root file that a cited file
 * still names passes too; and two names joined inside a term cell by any other
 * word than parentheses, a slash or "vs" (`**scan — one run**`) are read as one
 * name, so that row is not caught. The telegram row is read for three things it
 * must and must not say, not for its meaning; and among the entry points only the
 * naming is read — a paragraph that names CONTEXT.md and the page together is not
 * judged for which of the two it calls the vocabulary.
 *
 * CI-isolated: reads only files inside this repo, no parent-project dependency,
 * no network, no server boot. The registries are imported the same way
 * tests/help-source-counts.test.mjs does it.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, resolve } from 'node:path';
import { SOURCES } from '../server/lib/sources/registry.mjs';
import { ALL_ADAPTERS } from '../server/lib/portals/registry.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DOC = 'docs/DOMAIN.md';
const MIN_TERMS = 20;
const TERM_HEADER = ['Term', 'Definition', 'Canonical source', 'Avoid'];
// The concepts CAR-365 names by hand, folded the way a term cell is folded.
const NAMED_BY_THE_ISSUE = [
  'posting', 'jobboard', 'source', 'mirror', 'livenesscheck', 'urlkey',
  'salarytext', 'profile', 'scan', 'prescore', 'assessmentlog', 'autopipeline',
];

const read = (rel) => readFileSync(resolve(ROOT, rel), 'utf8');
const exists = (rel) => existsSync(resolve(ROOT, rel));
const isFile = (rel) => {
  try {
    return statSync(resolve(ROOT, rel)).isFile();
  } catch {
    return false;
  }
};

const EN_COUNT = SOURCES.filter((s) => s.region === 'en').length;
const RU_COUNT = SOURCES.filter((s) => s.region === 'ru').length;
const LOCALE_FILES = readdirSync(resolve(ROOT, 'public/js/lib/locales'))
  .filter((f) => f.startsWith('i18n-dict.') && f.endsWith('.js') && f !== 'i18n-dict.aliases.js');
// wiredRouteCount — route modules as the page reads them: one `register<Topic>Routes(app)`
// line each in server/index.mjs. A file under server/lib/routes/ that is not wired is not
// a module, and an import that names the function is not a wiring.
const wiredRouteCount = (index) => index.split('\n')
  .filter((line) => /^\s*register[A-Za-z]+Routes\(app\s*[,)]/.test(line)).length;
const WIRED_ROUTES = wiredRouteCount(read('server/index.mjs'));
const LIVE_COUNTS = {
  sources: {
    fragments: [`**${SOURCES.length}**`, `${EN_COUNT} EN + ${RU_COUNT} RU`],
    actual: `${SOURCES.length} sources (${EN_COUNT} EN + ${RU_COUNT} RU)`,
  },
  adapters: { fragments: [`**${ALL_ADAPTERS.length}**`], actual: `${ALL_ADAPTERS.length} adapters` },
  'UI locales': { fragments: [`**${LOCALE_FILES.length}**`], actual: `${LOCALE_FILES.length} UI locales` },
  'route modules': { fragments: [`**${WIRED_ROUTES}**`], actual: `${WIRED_ROUTES} route modules` },
};

const fold = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
const tokens = (text) => [...String(text).matchAll(/`([^`]+)`/g)].map((m) => m[1]);

const isRow = (line) => /^\|.*\|\s*$/.test(line.trim());
const isSeparator = (line) => /^\|\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|$/.test(line.trim());
const cells = (line) => line.trim().replace(/^\|/, '').replace(/\|$/, '')
  .split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|'));

function tables(text) {
  const lines = text.split('\n');
  const out = [];
  for (let i = 0; i + 1 < lines.length; i += 1) {
    if (!isRow(lines[i]) || !isSeparator(lines[i + 1])) continue;
    const rows = [];
    let j = i + 2;
    while (j < lines.length && isRow(lines[j])) {
      rows.push({ line: j, text: lines[j], cells: cells(lines[j]) });
      j += 1;
    }
    out.push({ header: cells(lines[i]), rows });
    i = j - 1;
  }
  return out;
}

const sameHeader = (header, wanted) => header.length === wanted.length
  && header.every((cell, i) => cell === wanted[i]);

function cleanPath(token) {
  return token.replace(/::.*$/, '').replace(/\/+$/, '');
}

// A backticked token is read as a path when it is shaped like one; a `::symbol`
// suffix names an export and is dropped first. `job.description`, `#/scan`,
// `server/lib/sources/<slug>.mjs` and `GET /api/scan` are not paths.
function isPathLike(token) {
  if (!/^[A-Za-z0-9_.\-/]+(::[A-Za-z0-9_.\-]+)?$/.test(token)) return false;
  const path = cleanPath(token);
  if (path.includes('/')) return /\.[A-Za-z0-9]{1,5}$/.test(path) || token.endsWith('/');
  return /\.(md|mjs|js|json|yml|yaml|html|css|tsv|txt|sh)$/.test(path);
}

// Every parent-layer path web-ui names: the literals of the `path(...)` calls in
// server/lib/paths.mjs, joined the way PATHS joins them.
const PARENT_PATHS = new Set(
  [...read('server/lib/paths.mjs').matchAll(/\bpath\(([^)]*)\)/g)]
    .map((m) => (m[1].match(/'[^']*'/g) || []).map((s) => s.slice(1, -1)).join('/'))
    .filter(Boolean),
);

// outsideRepo — where a path that does not exist may still be real: outside this repo's
// tree. The parent layer is every root paths.mjs names (`data`, `config`, `reports`); the
// scratch is every root .gitignore keeps out of the tree (`.swarm`); a bare name is a
// parent script web-ui runs by its name (`assessment-log.mjs`). Everything else is a path
// of this repo and must exist.
const ROOT_OF = (path) => path.split('/')[0];
const PARENT_ROOTS = new Set([...PARENT_PATHS].map(ROOT_OF));
const IGNORED_ROOTS = new Set(read('.gitignore').split('\n')
  .map((line) => line.trim())
  .filter((line) => /^\/?[A-Za-z0-9_.-]+\/?$/.test(line))
  .map((line) => line.replace(/^\//, '').replace(/\/$/, '')));
const outsideRepo = (path) => !path.includes('/') || PARENT_ROOTS.has(ROOT_OF(path)) || IGNORED_ROOTS.has(ROOT_OF(path));

const fileText = new Map();
function textOf(rel) {
  if (!fileText.has(rel)) fileText.set(rel, read(rel));
  return fileText.get(rel);
}

// fileExists is injectable so a test can report one path gone and watch the gate
// notice: a renamed module is the one thing this gate exists for, and it cannot be
// produced by renaming a file in the tree.
const ungroundedLinks = (text, fileExists = exists) => [...text.matchAll(/\]\(([^)\s]+)\)/g)]
  .map((m) => m[1])
  .filter((target) => !/^(https?:|mailto:|#)/i.test(target))
  .filter((target) => !fileExists(normalize(join('docs', target.split('#')[0]))))
  .map((target) => `a link to ${target}`);

// citedBodies — the text of the repo files a term row's Canonical source names.
const citedBodies = (cellsOfRow) => tokens(cellsOfRow[2] || '')
  .filter(isPathLike).map(cleanPath).filter(isFile).map(textOf);

function ungrounded(text, cited, fileExists = exists) {
  const out = [];
  for (const token of tokens(text)) {
    if (!isPathLike(token)) continue;
    const path = cleanPath(token);
    if (fileExists(path)) continue;
    if (PARENT_PATHS.has(path) || [...PARENT_PATHS].some((p) => p.startsWith(`${path}/`))) continue;
    // A file the row cites vouches only for what lies outside this repo, and only by
    // the full path: a basename is what an import or a stale doc writes next to a
    // module that is gone.
    if (outsideRepo(path) && cited.some((body) => body.includes(path))) continue;
    out.push(token);
  }
  return [...out, ...ungroundedLinks(text, fileExists)];
}

function readDoc() {
  assert.ok(exists(DOC), `${DOC} is present`);
  return read(DOC);
}

function termTables(doc) {
  return tables(doc).filter((t) => sameHeader(t.header, TERM_HEADER)).flatMap((t) => t.rows);
}

// namesOf — the names a term cell claims. A compound cell claims every part: an
// alias in parentheses (`dedup key (url-key)`), a contrast joined by "vs", two
// tiers round a slash — the three shapes the page says a row with two names takes.
const namesOf = (cell) => cell.replace(/[`*]/g, '').split(/[(),/]/)
  .flatMap((part) => part.split(/\s+vs\s+/i))
  .map((part) => part.trim()).filter(Boolean);

// duplicateNames — for each term row in order, the names it claims that a row
// above it claimed already. Every part is compared before any is registered, so
// a compound cell cannot take a name that has a row: the whole cell is not what
// is compared, only its names.
function duplicateNames(rows) {
  const names = new Set();
  const again = [];
  for (const { line, cells: row } of rows) {
    const term = row[0] || '';
    const parts = namesOf(term);
    for (const part of parts) {
      if (names.has(fold(part))) {
        again.push(`${DOC}:${line + 1}: "${term}" defines "${part}" a second time — one name per concept`);
      }
    }
    parts.forEach((n) => names.add(fold(n)));
  }
  return again;
}

// ENTRY_POINTS — every file an agent can be told in where the vocabulary lives: the
// files opencode.json loads as instructions, the file Claude Code loads, each packaged
// skill, and the SDD folder's own index. Read from the config and the tree, so a new one
// is covered without a line here. CONTEXT.md is left out: it is the file that points
// back, which the first test reads.
const SKILL_FILES = readdirSync(resolve(ROOT, '.claude/skills'))
  .map((name) => `.claude/skills/${name}/SKILL.md`).filter(exists);
const ENTRY_POINTS = [...new Set([
  ...JSON.parse(read('opencode.json')).instructions, 'CLAUDE.md', 'docs/sdd/README.md', ...SKILL_FILES,
])].filter((file) => file !== 'CONTEXT.md');

// units — a table row is read alone; other prose, a paragraph at a time, so a sentence
// wrapped over lines is judged whole.
function units(text) {
  const out = [];
  let paragraph = [];
  const flush = () => {
    if (paragraph.length) out.push(paragraph);
    paragraph = [];
  };
  text.split('\n').forEach((line, i) => {
    const part = { line, at: i + 1 };
    if (/^\s*\|/.test(line)) {
      flush();
      out.push([part]);
    } else if (line.trim()) paragraph.push(part);
    else flush();
  });
  flush();
  return out;
}

// callsContextTheDictionary — the units of an entry point that name CONTEXT.md beside
// the vocabulary, a term or a concept and never name the page. Where the vocabulary
// lives is said once (AGENTS.md): a text that sends a reader to CONTEXT.md for it — or
// for where a new term goes — hands him a second rule. Returns the line numbers of the
// CONTEXT.md mentions.
const TALKS_TERMS = /\bvocabular|\bdictionar|\bglossar|(?<![A-Za-z-])terms?(?![A-Za-z-])|(?<![A-Za-z-])concepts?(?![A-Za-z-])|словар|термин/i;
const NAMES_CONTEXT = /(?<![A-Za-z-])CONTEXT\.md/;
function callsContextTheDictionary(text) {
  return units(text)
    .filter((unit) => unit.some((p) => NAMES_CONTEXT.test(p.line))
      && unit.some((p) => TALKS_TERMS.test(p.line))
      && !unit.some((p) => p.line.includes('DOMAIN.md')))
    .flatMap((unit) => unit.filter((p) => NAMES_CONTEXT.test(p.line)).map((p) => p.at));
}

test('docs/DOMAIN.md exists; AGENTS.md points at it in exactly one line, CONTEXT.md points back', () => {
  assert.ok(exists(DOC), `${DOC} is present`);
  const pointers = read('AGENTS.md').split('\n').filter((line) => line.includes(DOC));
  assert.equal(pointers.length, 1, `AGENTS.md carries exactly one line that points at ${DOC}`);
  assert.match(pointers[0], /[Tt]erms|термины/, 'the pointer line says the terms live there');
  // Where the vocabulary lives is said once: a second line that sends the reader to another
  // file hands an executor two rules for where a new term goes.
  const saysWhere = read('AGENTS.md').split('\n').filter((line) => /\bvocabular/i.test(line));
  assert.deepEqual(saysWhere, pointers,
    'only the pointer line of AGENTS.md says where the vocabulary lives');
  assert.ok(read('CONTEXT.md').includes(DOC),
    `CONTEXT.md points back at ${DOC} — where a new term goes is stated from both sides`);
});

test('no other entry point calls CONTEXT.md the vocabulary', () => {
  const stale = ENTRY_POINTS.flatMap((file) => callsContextTheDictionary(read(file))
    .map((at) => `${file}:${at}`));
  assert.deepEqual(stale, [],
    'a text that names CONTEXT.md beside the vocabulary or a term must name docs/DOMAIN.md — CONTEXT.md holds the two registries and the notes behind the terms, not the vocabulary');
  // What the check reads, on a hand-written text: the stale row; a row that names
  // CONTEXT.md for what it still holds; a sentence wrapped so that the word and the file
  // sit on different lines; where a new term is sent; and the same sentence repointed.
  const written = [
    '| Vocabulary | `CONTEXT.md` |',
    '| Two registries | `CONTEXT.md` |',
    'Read CONTEXT.md for the notes behind the',
    'terms of a row.',
    '',
    'Add a term to `CONTEXT.md` in the same commit.',
    '',
    'The vocabulary is in `docs/DOMAIN.md`;',
    'its registries in `CONTEXT.md`.',
  ].join('\n');
  assert.deepEqual(callsContextTheDictionary(written), [1, 3, 6]);
});

test('at least 20 terms, one row per name, each defined with a canonical source', () => {
  const rows = termTables(readDoc());
  assert.ok(rows.length >= MIN_TERMS, `${DOC} defines ${rows.length} terms, fewer than ${MIN_TERMS}`);

  assert.deepEqual(duplicateNames(rows), [], `${DOC} defines a name in two rows — one row per name`);

  for (const { line, cells: row } of rows) {
    const at = `${DOC}:${line + 1}`;
    assert.equal(row.length, TERM_HEADER.length,
      `${at}: a term row is Term, Definition, Canonical source, Avoid (write — when there is nothing to avoid)`);
    const [term, definition, source] = row;
    assert.ok(term, `${at}: empty term`);
    assert.ok(definition.split(/\s+/).length >= 3, `${at} "${term}": the definition is missing`);
    assert.ok(tokens(source).some(isPathLike), `${at} "${term}": the canonical source names no file`);
  }
  const names = new Set(rows.flatMap((r) => namesOf(r.cells[0] || '').map(fold)));
  for (const wanted of NAMED_BY_THE_ISSUE) {
    assert.ok(names.has(wanted), `${DOC} has no term for "${wanted}", which the issue names`);
  }
});

test('a compound term row cannot take a name a row above it already claims', () => {
  const header = '| Term | Definition | Canonical source | Avoid |\n|---|---|---|---|';
  const pageOf = (...termCells) => [
    header,
    ...termCells.map((cell) => `| ${cell} | a definition of it | \`CONTEXT.md\` | — |`),
  ].join('\n');
  const wording = (finding) => finding.slice(finding.indexOf(': ') + 2);
  // Each pair is the exploit: the row the page has, then a compound row built from its
  // names, and every name that row takes a second time. The whole shadow cell is new, so
  // a check that reads only the whole cell lets it through.
  for (const [row, shadow, taken] of [
    ['**scan**', '**scan (one run)**', ['scan']],
    ['**dedup key (`url-key`)**', '**url-key (dedup key)**', ['url-key', 'dedup key']],
    ['**hard expired / soft expired**', '**soft expired**', ['soft expired']],
    ['**telegram** vs **telegram-channel**', '**telegram-channel**', ['telegram-channel']],
  ]) {
    assert.deepEqual(duplicateNames(termTables(pageOf(row))), [], `"${row}" alone claims each name once`);
    assert.deepEqual(duplicateNames(termTables(pageOf(row, shadow))).map(wording),
      taken.map((name) => `"${shadow}" defines "${name}" a second time — one name per concept`),
      `"${shadow}" below "${row}" takes a name that row already claims`);
  }
  // The same row slipped under the page's own scan row is caught at its line.
  const page = readDoc();
  const scanRow = '| **scan** |';
  assert.ok(page.includes(scanRow), `${DOC} has the scan row`);
  const scanLine = page.slice(0, page.indexOf(scanRow)).split('\n').length;
  const shadow = '| **scan (one run)** | a second row for scan | `CONTEXT.md` | — |';
  assert.deepEqual(duplicateNames(termTables(page.replace(scanRow, `${scanRow}\n${shadow}`))),
    [`${DOC}:${scanLine + 1}: "**scan (one run)**" defines "scan" a second time — one name per concept`]);
});

test('the telegram row states the contract its source keeps', () => {
  const row = termTables(readDoc()).find((r) => namesOf(r.cells[0]).includes('telegram-channel'));
  assert.ok(row, `${DOC} has no telegram vs telegram-channel row`);
  const at = `${DOC}:${row.line + 1}`;
  const [, definition, source] = row.cells;
  // tests/sources-telegram.test.mjs pins it: a post with no text body is no row, and
  // the source leaves the separating of postings from noise to title_filter.
  assert.doesNotMatch(definition, /every post/i,
    `${at}: the telegram source skips a text-less post — the row must not say every post becomes a row`);
  assert.match(definition, /title_filter/, `${at}: the row does not say what separates postings from noise`);
  assert.ok(tokens(source).includes('tests/sources-telegram.test.mjs'),
    `${at}: the row does not cite the test that pins its contract`);
});

test('every path the dictionary quotes is grounded in the tree', () => {
  const lines = readDoc().split('\n');
  const rows = termTables(lines.join('\n'));
  const termLines = new Set(rows.map((r) => r.line));

  const loose = ungrounded(lines.filter((_, i) => !termLines.has(i)).join('\n'), []);
  for (const { line, text, cells: row } of rows) {
    for (const token of ungrounded(text, citedBodies(row))) {
      loose.push(`${DOC}:${line + 1}: \`${token}\``);
    }
  }
  assert.deepEqual(loose, [],
    `${DOC} quotes or links a path the tree does not know (a renamed file, or one that was never committed):`);
});

test('a path of this repo that does not exist is loose, whatever a file the row cites says', () => {
  const rowOf = (term) => {
    const row = termTables(readDoc()).find((r) => fold(r.cells[0]) === fold(term));
    assert.ok(row, `${DOC} has no row for "${term}"`);
    return row;
  };
  const loose = (row, text, fileExists = exists) => ungrounded(text, citedBodies(row.cells), fileExists).map(cleanPath);
  const stood = [];

  // A renamed module stays quoted, and a file its row still cites keeps naming it — by
  // its basename (an import) or by its full path (a doc). Neither says the file is there.
  for (const [term, gone, namesIt] of [
    ['repost', 'server/lib/role-matcher.mjs', 'server/lib/detect-reposts.mjs'],
    ['evaluate', 'server/lib/eval-two-step.mjs', 'server/lib/routes/llm.mjs'],
    ['quarantine', 'server/lib/scan-quarantine.mjs', 'CONTEXT.md'],
  ]) {
    const row = rowOf(term);
    assert.ok(row.cells[2].includes(`\`${namesIt}\``), `${DOC}:${row.line + 1}: the row cites ${namesIt}`);
    assert.ok(textOf(namesIt).includes(gone.split('/').pop()), `${namesIt} names ${gone}`);
    const absent = (rel) => rel !== gone && exists(rel);
    if (!loose(row, row.text, absent).includes(gone)) stood.push(`${DOC}:${row.line + 1}: ${gone}`);
  }
  // An invented path beside a file the row cites: the cited file names itself.
  const score = rowOf('score');
  const cited = 'server/lib/eval-scoring.mjs';
  assert.ok(score.cells[2].includes(`\`${cited}::`), `${DOC}:${score.line + 1}: the row cites ${cited}`);
  assert.ok(textOf(cited).includes(cited.split('/').pop()), `${cited} names itself`);
  const invented = 'server/lib/no-such-dir/eval-scoring.mjs';
  if (!loose(score, `${score.text} (\`${invented}\`)`).includes(invented)) stood.push(invented);

  assert.deepEqual(stood, [], 'gone from the tree, and still the page quotes it as a file that is there');
});

test('only a path outside this repo is grounded by the file that names it', () => {
  const never = () => false;
  // The parent layer and the ignored scratch: the full path, written in a file the row cites.
  assert.deepEqual(ungrounded('`data/last-scan.json`', ['"data/last-scan.json"'], never), []);
  assert.deepEqual(ungrounded('`.swarm/progress.md`', ['.swarm/progress.md'], never), []);
  assert.deepEqual(ungrounded('`assessment-log.mjs`', ['assessment-log.mjs'], never), []);
  assert.deepEqual(ungrounded('`data/scan-quarantine.json`', ['scan-quarantine.json'], never),
    ['data/scan-quarantine.json'], 'a basename is not a mention');
  assert.deepEqual(ungrounded('`data/no-such.json`', ['"data/last-scan.json"'], never),
    ['data/no-such.json'], 'and a file the row does not name is not grounded at all');
  // This repo's own paths must exist: a mention vouches for none of them, in code or in a doc.
  for (const own of [
    'server/lib/no-such.mjs', 'public/js/no-such.js', 'tests/no-such.test.mjs', 'scripts/no-such.mjs',
    'docs/no-such.md', '.claude/skills/no-such/SKILL.md', 'qa/no-such.md',
  ]) {
    assert.deepEqual(ungrounded(`\`${own}\``, [own, own.split('/').pop()], never), [own], own);
  }
});

test('route modules are counted where they are wired, not where they are filed', () => {
  const index = [
    'import { registerScanRoutes } from "./lib/routes/scan.mjs";', // an import names it; it does not wire it
    'export function createApp() {',
    '  registerScanRoutes(app);',
    '  registerLlmRoutes(app, opts);',
    '  // registerOldRoutes(app);', // commented out
    '}',
  ].join('\n');
  assert.equal(wiredRouteCount(index), 2);
});

test('the live counts the dictionary states equal the live registry', () => {
  const countTable = tables(readDoc()).find((t) => t.header[0] === 'Count');
  assert.ok(countTable, `${DOC} has no live-counts table (header "Count")`);
  for (const [name, { fragments, actual }] of Object.entries(LIVE_COUNTS)) {
    const row = countTable.rows.find((r) => r.cells[0] === name);
    assert.ok(row, `the live-counts table has no "${name}" row`);
    for (const fragment of fragments) {
      assert.ok(row.cells[1].includes(fragment),
        `${DOC} counts ${name} as "${row.cells[1]}"; the tree has ${actual}`);
    }
  }
});
