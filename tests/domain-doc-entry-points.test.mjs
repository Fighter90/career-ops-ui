/**
 * Where the vocabulary lives — the entry-point half of the docs/DOMAIN.md gate
 * (CAR-365). The page itself — its rows, its paths, its counts — is held by
 * tests/domain-doc.test.mjs.
 *
 * docs/DOMAIN.md is the vocabulary an executor and a reviewer share: one accepted
 * name per concept, the synonyms to avoid, and for every term a 1–2 line
 * definition plus the file that defines it. CONTEXT.md holds the two registries
 * and the notes behind some terms, not the vocabulary. This source-static gate
 * holds every file that can say where a new term goes to one answer:
 *
 *   - the page exists, AGENTS.md points at it in exactly one line — the only
 *     line of AGENTS.md that says where the vocabulary lives — CONTEXT.md
 *     points back, and no other entry point (the files opencode.json loads,
 *     CLAUDE.md, every packaged skill, the SDD index) calls CONTEXT.md the
 *     vocabulary, so where a new term goes is said once, from every file that
 *     says it.
 *
 * Not checked, and not claimed: among the entry points only the naming is read —
 * a paragraph that names CONTEXT.md and the page together is not judged for which
 * of the two it calls the vocabulary; the ADRs are not in the set.
 *
 * CI-isolated: reads only files inside this repo, no parent-project dependency,
 * no network, no server boot.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DOC = 'docs/DOMAIN.md';

const read = (rel) => readFileSync(resolve(ROOT, rel), 'utf8');
const exists = (rel) => existsSync(resolve(ROOT, rel));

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
