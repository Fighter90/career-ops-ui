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
 *   - the file exists, and AGENTS.md points at it in exactly one line;
 *   - at least 20 term rows, one row per name, each with a definition and a
 *     canonical source — rows are found by their table header, and the terms the
 *     issue names by hand must each have a row;
 *   - every path the page quotes is grounded — a backticked path or a relative
 *     link. A quoted one exists in the repo, or it is a parent-layer path web-ui
 *     itself names in server/lib/paths.mjs (`data/pipeline.md` lives outside
 *     this repo, so existence cannot vouch for it — PATHS can), or its file
 *     name is written in a repo file the same row cites (`data/last-scan.json`
 *     is derived, not listed in PATHS); a link must resolve from docs/;
 *   - the live counts it states equal the live registry — the rows are located by
 *     their name, never by the number, so a wrong number cannot hide the row.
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

const EN_COUNT = SOURCES.filter((s) => s.region === 'en').length;
const RU_COUNT = SOURCES.filter((s) => s.region === 'ru').length;
const LOCALE_FILES = readdirSync(resolve(ROOT, 'public/js/lib/locales'))
  .filter((f) => f.startsWith('i18n-dict.') && f.endsWith('.js') && f !== 'i18n-dict.aliases.js');
const ROUTE_FILES = readdirSync(resolve(ROOT, 'server/lib/routes')).filter((f) => f.endsWith('.mjs'));
const LIVE_COUNTS = {
  sources: {
    fragments: [`**${SOURCES.length}**`, `${EN_COUNT} EN + ${RU_COUNT} RU`],
    actual: `${SOURCES.length} sources (${EN_COUNT} EN + ${RU_COUNT} RU)`,
  },
  adapters: { fragments: [`**${ALL_ADAPTERS.length}**`], actual: `${ALL_ADAPTERS.length} adapters` },
  'UI locales': { fragments: [`**${LOCALE_FILES.length}**`], actual: `${LOCALE_FILES.length} UI locales` },
  'route modules': { fragments: [`**${ROUTE_FILES.length}**`], actual: `${ROUTE_FILES.length} route modules` },
};

const read = (rel) => readFileSync(resolve(ROOT, rel), 'utf8');
const exists = (rel) => existsSync(resolve(ROOT, rel));
const isFile = (rel) => {
  try {
    return statSync(resolve(ROOT, rel)).isFile();
  } catch {
    return false;
  }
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

const fileText = new Map();
function textOf(rel) {
  if (!fileText.has(rel)) fileText.set(rel, read(rel));
  return fileText.get(rel);
}

const ungroundedLinks = (text) => [...text.matchAll(/\]\(([^)\s]+)\)/g)]
  .map((m) => m[1])
  .filter((target) => !/^(https?:|mailto:|#)/i.test(target))
  .filter((target) => !exists(normalize(join('docs', target.split('#')[0]))))
  .map((target) => `a link to ${target}`);

function ungrounded(text, cited) {
  const out = [];
  for (const token of tokens(text)) {
    if (!isPathLike(token)) continue;
    const path = cleanPath(token);
    if (exists(path)) continue;
    if (PARENT_PATHS.has(path) || [...PARENT_PATHS].some((p) => p.startsWith(`${path}/`))) continue;
    const name = path.split('/').pop();
    if (cited.some((body) => body.includes(name))) continue;
    out.push(token);
  }
  return [...out, ...ungroundedLinks(text)];
}

function readDoc() {
  assert.ok(exists(DOC), `${DOC} is present`);
  return read(DOC);
}

function termTables(doc) {
  return tables(doc).filter((t) => sameHeader(t.header, TERM_HEADER)).flatMap((t) => t.rows);
}

test('docs/DOMAIN.md exists and AGENTS.md points at it in exactly one line', () => {
  assert.ok(exists(DOC), `${DOC} is present`);
  const pointers = read('AGENTS.md').split('\n').filter((line) => line.includes(DOC));
  assert.equal(pointers.length, 1, `AGENTS.md carries exactly one line that points at ${DOC}`);
  assert.match(pointers[0], /[Tt]erms|термины/, 'the pointer line says the terms live there');
});

test('at least 20 terms, one row per name, each defined with a canonical source', () => {
  const rows = termTables(readDoc());
  assert.ok(rows.length >= MIN_TERMS, `${DOC} defines ${rows.length} terms, fewer than ${MIN_TERMS}`);

  const names = new Set();
  for (const { line, cells: row } of rows) {
    const at = `${DOC}:${line + 1}`;
    assert.equal(row.length, TERM_HEADER.length,
      `${at}: a term row is Term, Definition, Canonical source, Avoid (write — when there is nothing to avoid)`);
    const [term, definition, source] = row;
    assert.ok(term, `${at}: empty term`);
    assert.ok(!names.has(fold(term)), `${at}: "${term}" is defined twice — one name per concept`);
    term.replace(/[`*]/g, '').split(/[(),]/).map(fold).filter(Boolean).forEach((n) => names.add(n));
    assert.ok(definition.split(/\s+/).length >= 3, `${at} "${term}": the definition is missing`);
    assert.ok(tokens(source).some(isPathLike), `${at} "${term}": the canonical source names no file`);
  }
  for (const wanted of NAMED_BY_THE_ISSUE) {
    assert.ok(names.has(wanted), `${DOC} has no term for "${wanted}", which the issue names`);
  }
});

test('every path the dictionary quotes is grounded in the tree', () => {
  const lines = readDoc().split('\n');
  const rows = termTables(lines.join('\n'));
  const termLines = new Set(rows.map((r) => r.line));

  const loose = ungrounded(lines.filter((_, i) => !termLines.has(i)).join('\n'), []);
  for (const { line, text, cells: row } of rows) {
    const cited = tokens(row[2] || '').filter(isPathLike).map(cleanPath).filter(isFile).map(textOf);
    for (const token of ungrounded(text, cited)) {
      loose.push(`${DOC}:${line + 1}: \`${token}\``);
    }
  }
  assert.deepEqual(loose, [],
    `${DOC} quotes or links a path the tree does not know (a renamed file, or one that was never committed):`);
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
