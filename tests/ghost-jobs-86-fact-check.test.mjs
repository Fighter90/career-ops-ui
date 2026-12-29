/**
 * CAR-428 — fact-check guard for the "86% ghost jobs" figure.
 *
 * The figure can only be used with the primary source and the measured
 * wording (self-reported suspicion among recent U.S. job seekers), never as a
 * verified share of ghost vacancies. This test pins:
 *   1. the fact-check record carries the primary-source URL, date, sample and
 *      the verbatim finding, and disambiguates it from Resume Genius;
 *   2. no user-facing surface (site landing, SPA, help, README, CHANGELOG)
 *      states the figure without the suspicion qualifier and ResumeBuilder
 *      attribution in the same sentence; soft-wrapped markdown sentences are
 *      joined before checking.
 *
 * CI-isolated: reads repo source files only; no server / network / browser.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { resolve, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const DOC = resolve(ROOT, 'docs', 'research', 'ghost-jobs-86-fact-check.md');

// Ghost-posting terms across the 18 UI locales. Bare "ghost" is bounded so
// CSS/DOM class names like `btn-ghost` never trip the guard.
const GHOST = new RegExp(
  [
    '(?<![-\\w])ghost(?:s|ing)?(?![\\w-])',
    'ghost[\\s-]?(?:job|posting|listing|vacanc|role)s?',
    'fake listings?',
    'призрак\\w*|фейков\\S*\\s+ваканс\\S*',
    'Geister(?:job|stelle|anzeige|inserat)\\w*',
    '(?:empleo|vacante|trabajo|oferta)s? fantasma',
    '(?:emploi|offre|annonce|poste)s? fant[oô]me',
    '(?:vaga|emprego|posto)s? fantasma',
    '(?:lavoro|offerta)s? fantasma',
    'hayalet (?:iş|ilan)\\w*',
    'praca[\\s-]?widmo|ofert\\w* widmo|ogłoszeni\\w* widmo',
    'spøgelsesjob\\w*',
    '幽灵|幽靈|鬼魂|ゴースト|유령|भूतिया|ஆவி|việc làm ma|công việc ma',
    'وظ[يا]\\S*\\s*(?:شبح|وهمي)',
  ].join('|'),
  'i',
);
const SUSPICION = /suspect|suspic|подозр|sospech|suspeit|sospett|verdacht|vermut|şüphe|podejrz|nghi ngờ|怀疑|懷疑|疑い|의심|संदेह|சந்தேக|يشتبه|اشتبه/i;
const ATTRIBUTION = /ResumeBuilder/i;

/** Split a source into sentence/line units with their 1-based line number.
 *  Markdown soft-wrapped paragraphs are joined and split into sentences so a
 *  qualifier on the next wrapped line still counts, while code/JSON is
 *  checked line by line so unrelated rules never share a unit. */
function claimUnits(src, ext) {
  const lines = src.replace(/\r\n/g, '\n').split('\n');
  if (ext !== '.md') return lines.map((text, i) => ({ text, line: i + 1 }));
  const units = [];
  let block = [];
  let blockStart = 1;
  const flush = () => {
    if (block.length === 0) return;
    const joined = block.join(' ');
    let pos = 0;
    for (const sentence of joined.split(/(?<=[.!?])\s+/)) {
      const at = pos;
      pos += sentence.length + 1;
      // Map the sentence start offset back to its source line.
      let consumed = 0;
      let line = blockStart;
      for (let i = 0; i < block.length; i += 1) {
        if (consumed + block[i].length >= at) { line = blockStart + i; break; }
        consumed += block[i].length + 1;
      }
      units.push({ text: sentence, line });
    }
    block = [];
  };
  for (let i = 0; i < lines.length; i += 1) {
    if (/^\s*$/.test(lines[i]) || /^\s*(?:[-*#>|]|```)/.test(lines[i])) {
      flush();
      if (!/^\s*$/.test(lines[i])) units.push({ text: lines[i], line: i + 1 });
      continue;
    }
    if (block.length === 0) blockStart = i + 1;
    block.push(lines[i].trim());
  }
  flush();
  return units;
}

/** Return 1-based line numbers of 86% mentions that state a ghost claim
 *  without the measured suspicion wording and ResumeBuilder attribution. */
function unqualifiedLines(src, ext = '.md') {
  const bad = [];
  for (const unit of claimUnits(src, ext)) {
    if (!/86\s*%/.test(unit.text) || !GHOST.test(unit.text)) continue;
    if (SUSPICION.test(unit.text) && ATTRIBUTION.test(unit.text)) continue;
    bad.push(unit.line);
  }
  return bad;
}

test('CAR-428: the guard catches bare claims across locales and accepts qualified wording', () => {
  assert.deepEqual(unqualifiedLines('86% of job seekers have encountered a ghost job.'), [1]);
  assert.deepEqual(unqualifiedLines('86% der Bewerber trafen auf Geisterjobs.'), [1]);
  assert.deepEqual(unqualifiedLines('86% соискателей сталкивались с вакансией-призраком.'), [1]);
  assert.deepEqual(unqualifiedLines('86% соискателей встречали фейковые вакансии.'), [1]);
  assert.deepEqual(unqualifiedLines('86% من الباحثين عن عمل واجهوا وظيفة وهمية.'), [1]);
  assert.deepEqual(unqualifiedLines('86% 的求职者遇到过幽灵职位。'), [1]);
  assert.deepEqual(unqualifiedLines('86% of people hit fake listings'), [1]);
  assert.deepEqual(unqualifiedLines('86% of job seekers hit ghost roles.'), [1]);
  assert.deepEqual(
    unqualifiedLines("86% say they've encountered a job posting they\nsuspected wasn't tied to an active hiring need (ResumeBuilder, 2026)."),
    [],
  );
  assert.deepEqual(unqualifiedLines('.btn-ghost { width: 86%; }', '.css'), []);
  assert.deepEqual(unqualifiedLines('.ghost {\n  width: 86%;\n}', '.css'), []);
  assert.deepEqual(unqualifiedLines('intro\n\n86% hit a ghost job\n\nqualified\n', '.md'), [3]);
});

test('CAR-428: fact-check record pins the primary source, author, date and sample', () => {
  assert.ok(existsSync(DOC), 'docs/research/ghost-jobs-86-fact-check.md must exist');
  const text = readFileSync(DOC, 'utf8');
  assert.match(text, /https:\/\/www\.resumebuilder\.com\/ghost-jobs\//, 'primary source URL missing');
  assert.match(text, /https:\/\/www\.prnewswire\.com\/news-releases\/ghost-jobs-are-reshaping-the-job-search-86-of-recent-job-seekers-say-theyve-encountered-one-302941238\.html/, 'press-release URL missing');
  assert.match(text, /ResumeBuilder/, 'author organisation missing');
  assert.match(text, /Stacie Haller/, 'report author missing');
  assert.match(text, /October 13, 2026/, 'publication/update date missing');
  assert.match(text, /November 17, 2026/, 'press-release date missing');
  assert.match(text, /August 27, 2026/, 'survey field date missing');
  assert.match(text, /1,011\s+U\.S\.\s+adults/, 'sample size/audience missing');
  assert.match(text, /past 24 months/, 'screening window missing');
  assert.match(text, /86%\s+say\s+they['’]ve encountered a job posting they suspected wasn['’]t tied to an active hiring need/, 'verbatim measured finding missing');
  assert.match(text, /Resume Genius/, 'competitor disambiguation missing');
});

test('CAR-428: no surface states the 86% figure as an unqualified ghost-jobs fact', () => {
  const surfaces = [];
  function collect(dir, exts) {
    if (!existsSync(dir)) return;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = resolve(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === 'node_modules' || entry.name === 'dist') continue;
        collect(full, exts);
      } else if (exts.some((ext) => entry.name.endsWith(ext))) {
        surfaces.push(full);
      }
    }
  }
  collect(resolve(ROOT, 'site', 'src'), ['.astro', '.json', '.md', '.ts', '.js']);
  collect(resolve(ROOT, 'public'), ['.js', '.html']);
  collect(resolve(ROOT, 'docs', 'help'), ['.md']);
  for (const f of readdirSync(ROOT)) {
    if (/^README(\..+)?\.md$/.test(f) || /^CHANGELOG(\..+)?\.md$/.test(f)) surfaces.push(resolve(ROOT, f));
  }

  const findings = [];
  for (const file of surfaces) {
    const src = readFileSync(file, 'utf8');
    for (const line of unqualifiedLines(src, extname(file))) {
      findings.push(`${file.slice(ROOT.length + 1)}:${line}`);
    }
  }
  assert.deepEqual(
    findings,
    [],
    'The 86% ghost-jobs figure needs the measured wording (suspected) and ResumeBuilder attribution ' +
      '(see docs/research/ghost-jobs-86-fact-check.md): ' + findings.join(', '),
  );
});
