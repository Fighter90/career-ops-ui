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
 *      attribution in the same sentence; soft-wrapped markdown paragraphs,
 *      quotes and list items are joined before checking, a unit is checked
 *      when its paragraph/line names a job/ghost topic, and code/JSON is
 *      checked line by line with CSS declarations ignored.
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

const SUSPICION = /suspect|suspic|soupçonn|подозр|sospech|suspeit|sospett|verdacht|verdächt|vermut|mistæn|mistank|şüphe|podejrz|nghi ngờ|怀疑|懷疑|疑い|의심|संदेह|சந்தேக|يشتبه|اشتبه/i;
// Case-sensitive on purpose: the lowercase phrase "resume builder" is ordinary prose.
const ATTRIBUTION = /ResumeBuilder(?:\.com)?|Resume Builder/;
// The figure is a claim about job seeking / ghost postings. Matching this
// context keeps CSS percentages, coverage numbers and progress values out.
const CLAIM_CONTEXT = new RegExp(
  [
    '(?<![-\\w])ghost(?:s|ing)?(?![\\w-])',
    'ghost[\\s-]?(?:job|posting|listing|vacanc|role)s?',
    'fake (?:listings?|jobs?|postings?|vacanc\\w*)',
    'job\\s*seek\\w*|applicant\\w*|candidate\\w*|respondent\\w*|job\\s*posting\\w*|vacanc\\w*|hiring|recruit\\w*|\\bpoll(?:s)?\\b|survey\\w*',
    '\\bjobs?\\b|\\bposting\\w*|\\bposition\\w*|\\bemploy\\w*|\\bworker\\w*|\\bcareer\\w*|\\blisting\\w*',
    'призрак\\w*|фейков\\S*\\s+ваканс\\S*',
    'соискат\\w*|ваканс\\w*|кандидат\\w*|найм\\w*|опрос\\w*|работ\\w*|должност\\w*',
    'Geister(?:job|stelle|anzeige|inserat)\\w*',
    'Bewerb\\w*|Stellenangebot\\w*|Umfrage\\w*|Beschäftig\\w*|Stelle\\w*|Arbeit\\w*|\\bJob\\w*',
    '(?:empleo|vacante|trabajo|oferta)s? fantasma',
    'empleo\\w*|vacante\\w*|trabajo\\w*|puesto\\w*|candidat\\w*|encuesta\\w*|solicitante\\w*',
    '(?:emploi|offre|annonce|poste)s? fant[oô]me',
    'emploi\\w*|offre\\w*|annonce\\w*|poste\\w*|candidat\\w*|enquête\\w*|chercheur\\w*',
    '(?:vaga|emprego|posto)s? fantasma',
    'vaga\\w*|emprego\\w*|posto\\w*|candidat\\w*|pesquisa\\w*',
    '(?:lavoro|offerta)s? fantasma',
    'lavoro\\w*|offerta\\w*|posizione\\w*|candidat\\w*|sondaggio\\w*',
    'hayalet (?:iş|ilan)\\w*',
    'ilan\\w*|aday\\w*|anket\\w*|çalışan\\w*',
    'praca[\\s-]?widmo|ofert\\w* widmo|ogłoszeni\\w* widmo',
    'praca\\w*|ofert\\w*|stanowisk\\w*|kandydat\\w*|ankiet\\w*',
    'spøgelsesjob\\w*',
    'stilling\\w*|ansøger\\w*|undersøgelse\\w*',
    '幽灵|幽靈|鬼魂|ゴースト|유령|भूतिया|ஆவி|việc làm ma|công việc ma',
    '求职|求職|调查|調查|求人|応募|仕事|調査|候補者|구직|일자리|조사|지원자|नौकरी|रोजगार|सर्वे|उम्मीदवार|வேலை|கணக்கெடுப்பு|விண்ணப்பதாரர்|việc làm|người tìm việc|khảo sát|ứng viên|工作|职位|職位',
    'وظ[يا]\\S*\\s*(?:شبح|وهمي)',
    'وظيف\\w*|وظائف|باحث\\w*|استطلاع\\w*|مرشح\\w*',
  ].join('|'),
  'i',
);
// Strong claim words override a technical-looking paragraph ("ghost", "fake",
// "seekers", etc.); a coverage/test stat in any locale does not.
const STRONG_CLAIM = /ghost|fake|seek|applicant|candidate|respondent|poll|survey|призрак|фейков|соискат|ваканс|опрос|Geister|Bewerb|Umfrage|fantasma|fant[oô]me|candidat|encuesta|pesquisa|sondaggio|hayalet|anket|widmo|kandydat|spøgels|ansøger|幽灵|幽靈|求职|职位|職位|求人|応募|구직|नौकरी|வேலை|وظيف|مرشح/i;
// Technical (non-claim) 86% mentions allowed in prose surfaces, across locales.
const TECHNICAL = /\bcoverage\b|\bbranch\w*\b|\blines?\b|\btests?\b|\bpages?\b|\bscore\b|\bbudget\b|\bviewport\b|\bwidth\b|\bheight\b|\bopacity\b|\bgrade\b|покрыт|ветв|строк|тест|страниц|оценк|бюджет|cobertura|ramas?|páginas?|сouvert|branche|copertura|abdeckung|zweig|seiten|kapsam|sayfa|pokrycie|stron|dækning|sider|تغطية|فروع|صفحات|覆盖率|覆蓋率|分支|页面|頁面|カバレッジ|ブランチ|ページ|커버리지|브랜치|페이지|कवरेज|शाखा|पृष्ठ|கவரேஜ்|கிளை|độ phủ|nhánh|trang/i;
// A CSS-style declaration (e.g. `width: 86%`) is not a claim.
const STYLE_DECL = /(?:^|[;{\s"'(])(?:width|height|min-width|max-width|inline-size|block-size|top|left|right|bottom|opacity|flex-basis|fill|stroke|stop-color|background(?:-size|-position)?|font-size|border-radius)\s*(?::|=)\s*["']?[^;}"']*\b86\s*%/i;

// The figure can be spelled with a percent word in any UI locale (e.g.
// German "86 Prozent", Turkish "yüzde 86"); symbols (%/％/٪) need no word
// boundary, words must end at a word boundary so "86 percentage points" and
// "86 percentual" don't match. A decimal comma ("0,86%") is not the figure.
const PERCENT_SYMBOL = '[%％٪]';
const PERCENT_WORD = [
  'percent',
  'per\\s+cent',
  'pct\\.?',
  'prozent',
  'pour\\s*cent',
  'pourcent',
  'por\\s+ciento',
  'por\\s+cento',
  'per\\s+cento',
  'procent\\p{L}*',
  'proc\\.',
  'процент\\p{L}*',
  'проц\\.',
  'प्रतिशत',
  'சதவீதம்',
  'phần\\s+trăm',
  'بالمئة',
  'بالمائة',
  'في\\s+المائة',
  'في\\s+المئة',
].join('|');
// CJK scripts do not separate words with spaces, so particles attach directly.
const PERCENT_WORD_CJK = 'パーセント|퍼센트|百分比';
const FIGURE_86 = new RegExp(
  `(?<![\\d.,])(?:86\\s*(?:${PERCENT_SYMBOL}|(?:${PERCENT_WORD})(?![\\p{L}\\p{M}])|(?:${PERCENT_WORD_CJK}))|(?:yüzde|百分之)\\s*86(?![\\d.,]))`,
  'iu',
);

// Abbreviation dots must not end a sentence ("86% of U.S. job seekers").
const ABBREVIATIONS = /\b(U\.S\.|U\.K\.|E\.U\.|e\.g\.|E\.g\.|i\.e\.|I\.e\.|vs\.|Mr\.|Mrs\.|Ms\.|Dr\.)/g;

function splitSentences(text) {
  const masked = text
    .replace(ABBREVIATIONS, (m) => m.replace(/\./g, '\u0000'))
    .replace(/(\d)\.(\d)/g, '$1\u0000$2');
  return masked.split(/(?<=[.!?])\s+/).map((s) => s.replace(/\u0000/g, '.'));
}

/** Split a source into sentence/line units with their 1-based line number.
 *  Markdown soft-wrapped paragraphs, blockquotes and list items are joined and
 *  split into sentences so a qualifier on the next wrapped line still counts,
 *  while code/JSON is checked line by line so unrelated rules never share a
 *  unit. */
function claimUnits(src, ext) {
  const lines = src.replace(/\r\n/g, '\n').split('\n');
  if (ext !== '.md') return lines.map((text, i) => ({ text, line: i + 1 }));
  const units = [];
  let block = [];
  let blockStart = 1;
  let blockKind = null;
  let inFence = false;
  const flush = () => {
    if (block.length === 0) return;
    const joined = block.join(' ');
    let cursor = 0;
    for (const sentence of splitSentences(joined)) {
      const at = joined.indexOf(sentence, cursor);
      const start = at >= 0 ? at : cursor;
      cursor = start + sentence.length;
      let consumed = 0;
      let line = blockStart;
      for (let i = 0; i < block.length; i += 1) {
        if (start <= consumed + block[i].length) { line = blockStart + i; break; }
        consumed += block[i].length + 1;
      }
      units.push({ text: sentence, line, context: joined, prose: true });
    }
    block = [];
    blockKind = null;
  };
  for (let i = 0; i < lines.length; i += 1) {
    const raw = lines[i];
    const line = raw.trim();
    if (/^\s*```/.test(raw)) { flush(); inFence = !inFence; continue; }
    if (inFence) {
      if (line) units.push({ text: line, line: i + 1, context: line, prose: false });
      continue;
    }
    if (!line) { flush(); continue; }
    if (/^\s*\|/.test(raw) || /^\s*#{1,6}\s/.test(raw)) {
      flush();
      units.push({ text: line, line: i + 1, context: line, prose: true });
      continue;
    }
    const quote = /^>\s?(.*)$/.exec(line);
    if (quote) {
      const body = quote[1].trim();
      if (!body) { flush(); continue; }
      if (blockKind && blockKind !== 'quote') flush();
      if (block.length === 0) blockStart = i + 1;
      blockKind = 'quote';
      block.push(body);
      continue;
    }
    const listItem = /^(?:[-*+]|\d{1,2}[.)])\s+(.*)$/.exec(line);
    if (listItem) {
      flush();
      blockStart = i + 1;
      blockKind = 'list';
      block.push(listItem[1].trim());
      continue;
    }
    if (blockKind === 'quote') flush();
    if (block.length === 0) blockStart = i + 1;
    blockKind = 'prose';
    block.push(line);
  }
  flush();
  return units;
}

/** Return 1-based line numbers of 86% statements that lack the measured
 *  suspicion wording or the ResumeBuilder attribution in the same sentence.
 *  Markdown prose units use their joined block as topic context; code, JSON
 *  and fenced snippets use the line and ignore CSS declarations. */
function unqualifiedLines(src, ext = '.md') {
  const bad = [];
  for (const unit of claimUnits(src, ext)) {
    if (!unit.text.includes('86') || !FIGURE_86.test(unit.text)) continue;
    const prose = unit.prose === true;
    if (!prose && STYLE_DECL.test(unit.text)) continue;
    if (SUSPICION.test(unit.text) && ATTRIBUTION.test(unit.text)) continue;
    const context = unit.context ?? unit.text;
    if (TECHNICAL.test(context) && !STRONG_CLAIM.test(context)) continue;
    if (!prose && !CLAIM_CONTEXT.test(context)) continue;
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
  // The contract does not depend on a ghost keyword: any statement of the
  // figure needs the suspicion qualifier and ResumeBuilder attribution.
  assert.deepEqual(unqualifiedLines('86% of job seekers hit a fake job posting.'), [1]);
  assert.deepEqual(unqualifiedLines('86% of applicants said they saw it.'), [1]);
  assert.deepEqual(unqualifiedLines('86% hit one, per a 2025 poll.'), [1]);
  assert.deepEqual(unqualifiedLines('86% of jobs are fake.'), [1]);
  assert.deepEqual(unqualifiedLines('86% of job listings aren\'t real.'), [1]);
  assert.deepEqual(unqualifiedLines('86% der Stellen sind Fake.'), [1]);
  assert.deepEqual(unqualifiedLines('86%的职位是假的。'), [1]);
  assert.deepEqual(unqualifiedLines('86% of people agree.'), [1]);
  assert.deepEqual(unqualifiedLines('86% of people agree.', '.js'), []);
  // The figure written with a spelled-out percent word, across locales.
  assert.deepEqual(unqualifiedLines('86 percent of job seekers hit ghost jobs.'), [1]);
  assert.deepEqual(unqualifiedLines('86 per cent of job seekers hit ghost jobs.'), [1]);
  assert.deepEqual(unqualifiedLines('86 Prozent der Bewerber trafen auf Geisterjobs.'), [1]);
  assert.deepEqual(unqualifiedLines('86 pour cent des candidats ont vu une offre fantôme.'), [1]);
  assert.deepEqual(unqualifiedLines('86 por ciento de los candidatos vieron una oferta fantasma.'), [1]);
  assert.deepEqual(unqualifiedLines('86 por cento dos candidatos viram uma vaga fantasma.'), [1]);
  assert.deepEqual(unqualifiedLines('86 per cento dei candidati ha visto un annuncio fantasma.'), [1]);
  assert.deepEqual(unqualifiedLines('86 procent kandydatów spotkało ofertę widmo.'), [1]);
  assert.deepEqual(unqualifiedLines('86 procent ansøgere så et spøgelsesjob.'), [1]);
  assert.deepEqual(unqualifiedLines('86 процентов соискателей сталкивались с вакансией-призраком.'), [1]);
  assert.deepEqual(unqualifiedLines('86 パーセントの求職者が幽霊の求人を見ました。'), [1]);
  assert.deepEqual(unqualifiedLines('86퍼센트의 구직자가 유령 일자리를 보았습니다.'), [1]);
  assert.deepEqual(unqualifiedLines('百分之86的求职者遇到过幽灵职位。'), [1]);
  assert.deepEqual(unqualifiedLines('86 百分比の求職者が幽霊の求人を見ました。'), [1]);
  assert.deepEqual(unqualifiedLines('yüzde 86 aday hayalet ilanla karşılaştı.'), [1]);
  assert.deepEqual(unqualifiedLines('86 بالمئة من الباحثين عن عمل واجهوا وظيفة وهمية.'), [1]);
  assert.deepEqual(unqualifiedLines('86٪ من الباحثين عن عمل واجهوا وظيفة وهمية.'), [1]);
  assert.deepEqual(unqualifiedLines('86 प्रतिशत नौकरी चाहने वालों ने भूतिया विज्ञापन देखा।'), [1]);
  assert.deepEqual(unqualifiedLines('86 சதவீதம் வேலை தேடுபவர்கள் ஆவி வேலைப்பாடுகளைப் பார்த்தனர்.'), [1]);
  assert.deepEqual(unqualifiedLines('86 phần trăm người tìm việc gặp tin tuyển dụng ma.'), [1]);
  // Spelled-out wording with the measured qualifier and attribution is fine.
  assert.deepEqual(
    unqualifiedLines('86 Prozent der Bewerber gaben an, eine Stelle vermutet zu haben, die nicht auf einem aktiven Einstellungsbedarf beruhte (ResumeBuilder.com).'),
    [],
  );
  assert.deepEqual(
    unqualifiedLines('86 percent of recent U.S. job seekers say they suspected a posting was not tied to an active hiring need (ResumeBuilder.com).'),
    [],
  );
  // Decimal-comma values are not the 86% figure.
  assert.deepEqual(unqualifiedLines('The share rose to 0,86% last quarter.'), []);
  assert.deepEqual(unqualifiedLines('Der Anteil stieg auf 0,86 % der Fälle.'), []);
  assert.deepEqual(unqualifiedLines('Доля выросла до 0,86 % случаев.'), []);
  // Topic context is taken from the whole block, not one sentence.
  assert.deepEqual(unqualifiedLines('Ghost jobs are everywhere. 86% of people agree.'), [1]);
  assert.deepEqual(unqualifiedLines('At the top: 86% of job seekers hit ghost jobs.'), [1]);
  // Abbreviations like U.S. must not split one sentence into two.
  assert.deepEqual(unqualifiedLines('86% of U.S. job seekers have hit ghost jobs.'), [1]);
  assert.deepEqual(unqualifiedLines('ResumeBuilder Inc. 86% say they suspected a ghost job.'), [1]);
  // A sentence-ending "No." is not an abbreviation to hide behind.
  assert.deepEqual(unqualifiedLines('Verified? No. 86% of job seekers hit ghost jobs.'), [1]);
  // Wrapped list items and wrapped paragraphs are one sentence too.
  assert.deepEqual(unqualifiedLines('- 86% of job seekers\n  have hit ghost jobs.'), [1]);
  assert.deepEqual(unqualifiedLines('Survey published in\n2026. 86% of job seekers hit ghost jobs.'), [2]);
  // A blockquote is its own block, never qualified by the previous paragraph.
  assert.deepEqual(
    unqualifiedLines('86% of job seekers suspected a posting was fake (ResumeBuilder).\n> 86% hit ghost jobs.'),
    [2],
  );
  // Both halves of the requirement are required in the same sentence.
  assert.deepEqual(unqualifiedLines('86% of job seekers suspected a posting was fake.'), [1]);
  assert.deepEqual(unqualifiedLines('86% of job seekers hit ghost jobs (ResumeBuilder).'), [1]);
  assert.deepEqual(unqualifiedLines('86% of job seekers suspected a posting was fake (resume builder).'), [1]);
  assert.deepEqual(
    unqualifiedLines("86% say they've encountered a job posting they\nsuspected wasn't tied to an active hiring need (ResumeBuilder, 2026)."),
    [],
  );
  assert.deepEqual(
    unqualifiedLines('86% of recent U.S. job seekers say they have encountered a job posting they suspected was not tied to an active hiring need (ResumeBuilder.com survey of 1,011 U.S. adults who searched in the past 24 months, August 27, 2026).'),
    [],
  );
  assert.deepEqual(
    unqualifiedLines('86% недавних соискателей в США говорят, что встречали вакансию, которую подозревали в отсутствии реальной потребности в найме (опрос ResumeBuilder.com, 1 011 взрослых в США, искавших работу за последние 24 месяца, 27 августа 2026).'),
    [],
  );
  assert.deepEqual(unqualifiedLines('.btn-ghost { width: 86%; }', '.css'), []);
  assert.deepEqual(unqualifiedLines('.ghost {\n  width: 86%;\n}', '.css'), []);
  assert.deepEqual(unqualifiedLines('branch coverage was 86% this run'), []);
  assert.deepEqual(unqualifiedLines('86% hit a ghost job\n\nwith 0.86% elsewhere'), [1]);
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

test('CAR-428: no user-facing surface states the 86% figure without the measured wording', () => {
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
    'The 86% figure needs the measured suspicion wording and ResumeBuilder attribution in the same sentence ' +
      '(see docs/research/ghost-jobs-86-fact-check.md): ' + findings.join(', '),
  );
});
