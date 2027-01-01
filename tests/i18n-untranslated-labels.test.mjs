/**
 * CAR-379 — untranslated UI labels across the locale dictionaries.
 *
 * The prod regression sweep compared every locale value with the English one.
 * The explicit defects from the runbook are pinned in PAIRS; the closed sweep
 * below re-runs the detector (en-identical value carrying a Latin word of 3+
 * letters) and only tolerates the curated borrowing allowlist — proper nouns,
 * tech loanwords and native homographs that legitimately read like English.
 *
 * Detector exclusions match the issue notes: *Ph/*Key/*Model/*BaseUrl keys,
 * config.pf*, footer.*, placeholders, URLs/file paths, command names, ETAs,
 * pure acronyms.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { I18N_LANGS, loadAssembledDict } from './helpers/i18n-vm.mjs';

const DICT = loadAssembledDict();
const NON_EN = I18N_LANGS.filter((l) => l !== 'en');
const CYRILLIC = /[\u0400-\u04FF]/;

// ─── 1. Explicit gaps from CAR-379 ───
const PAIRS = [
  // dashboard quick actions
  ...['ru', 'it', 'pl', 'pt-BR'].map((l) => [l, 'dash.quick.followupCta']),
  ...['ru', 'da', 'pl'].map((l) => [l, 'dash.quick.contactoCta']),
  // Score labels
  ...['ru', 'ja', 'ko', 'zh-CN', 'zh-TW', 'da', 'de', 'es', 'pt-BR'].flatMap((l) => [
    [l, 'rep.score'], [l, 'auto.score'],
  ]),
  // Offer labels
  ...['vi', 'zh-CN', 'zh-TW'].flatMap((l) => [[l, 'track.status.offer'], [l, 'stats.convOffer']]),
  // Modes tab
  ...['hi', 'ta', 'vi', 'da', 'de'].map((l) => [l, 'config.tabModes']),
  // health badges
  ...['ta', 'fr', 'de'].map((l) => [l, 'health.badgeOptional']),
  ...['ta', 'fr'].map((l) => [l, 'health.badgeFail']),
  // CV diagnostics section titles
  ...['diag.section.summary', 'diag.section.experience', 'diag.section.education', 'diag.section.skills']
    .map((k) => ['ta', k]),
  ['ta', 'eval.jdLbl'],
  // seniority chips
  ...['ta', 'vi', 'da', 'de', 'es', 'fr', 'it', 'pl', 'pt-BR', 'tr'].flatMap((l) =>
    ['scan.sen.junior', 'scan.sen.mid', 'scan.sen.senior', 'scan.sen.lead', 'scan.sen.staff', 'scan.sen.intern']
      .map((k) => [l, k])),
  ['vi', 'eval.exit'],
  // da action labels
  ...['mock.start', 'scan.btnRun', 'scan.stop', 'cv.upload', 'cv.downloadPdf', 'mode.download',
    'deep.download', 'export.downloadMd', 'scan.v2.log'].map((k) => ['da', k]),
  // ru leftovers beyond the table (sweep counts)
  ['ru', 'set.rawYaml'],
  ['ru', 'set.email'],
  // nav labels left English next to their translated CTA siblings
  ['da', 'nav.contacto'],
  ['it', 'nav.followup'],
  ['pl', 'nav.followup'],
  ['pl', 'nav.contacto'],
];

test('CAR-379: every listed (locale, key) label carries a localized value', () => {
  const failures = [];
  for (const [lang, key] of PAIRS) {
    assert.ok(I18N_LANGS.includes(lang), `unknown locale ${lang}`);
    assert.ok(DICT[key], `unknown key ${key}`);
    const en = DICT[key].en;
    const v = DICT[key][lang];
    assert.ok(v, `${key} missing for ${lang}`);
    if (v === en) failures.push(`${lang}.${key} = "${v}" (byte-identical to en)`);
    if (lang === 'ru' && !CYRILLIC.test(v)) failures.push(`${lang}.${key} = "${v}" (no Cyrillic)`);
  }
  assert.deepEqual(failures, [], 'untranslated labels:\n  ' + failures.join('\n  '));
});

// ─── 2. Closed detector sweep with borrowing allowlist ───
const LATIN_LOCALES = ['da', 'de', 'es', 'fr', 'it', 'pl', 'pt-BR', 'tr'];

const isExcludedKey = (k) =>
  /Ph$|Key$|Model$|BaseUrl$/.test(k) || k.startsWith('config.pf') || k.startsWith('footer.');

const isTechnicalValue = (v) =>
  /\{[^}]*\}/.test(v) ||
  /^https?:\/\//.test(v) ||
  /^[A-Za-z0-9._-]+\/[A-Za-z0-9._/-]+$/.test(v) ||
  /^sync-check$/.test(v) ||
  /^~?\d/.test(v) ||
  /^[A-Z0-9_]+$/.test(v) ||
  !/[A-Za-z]{3,}/.test(v);

// Legitimate borrowings / native homographs (value-identical in these locales).
const ALLOW_VALUES = [
  { value: 'LinkedIn', why: 'proper noun' },
  { value: 'Markdown', why: 'format name' },
  { value: 'CV Studio', why: 'product feature name' },
  { value: 'Email', locales: ['es', 'it', 'pt-BR', 'vi'], why: 'loanword used as the email label' },
  { value: 'Status', locales: LATIN_LOCALES, why: 'loanword/native word (issue-sanctioned loan)' },
  { value: 'Kanban', locales: [...LATIN_LOCALES, 'vi'], why: 'method name, issue-sanctioned loan' },
  { value: 'Backlog', locales: [...LATIN_LOCALES, 'vi'], why: 'method name, issue-sanctioned loan' },
  { value: 'Tracker', locales: ['da', 'de', 'es', 'it', 'pl', 'pt-BR'], why: 'feature loanword' },
  { value: 'Remote', locales: ['da', 'de'], why: 'remote-work loanword' },
  { value: 'Batch', locales: ['da', 'de', 'it'], why: 'batch-processing loanword' },
  { value: 'Networking', locales: LATIN_LOCALES, why: 'career-networking loanword' },
  { value: 'Sourcing', locales: ['da', 'fr'], why: 'recruiting loanword' },
  { value: 'Stack', locales: LATIN_LOCALES, why: 'tech-stack loanword' },
  { value: 'Two-pager', locales: LATIN_LOCALES, why: 'feature name kept in Latin locales' },
  { value: 'Deal-breakers', locales: LATIN_LOCALES, why: 'feature name kept in Latin locales' },
  { value: 'Script', locales: ['da', 'de', 'es', 'fr', 'it', 'pt-BR'], why: 'technical loanword' },
  { value: 'Scripts', locales: ['da', 'de', 'es', 'fr', 'pt-BR'], why: 'technical loanword' },
  { value: 'Stream', locales: ['da', 'de'], why: 'technical loanword' },
  { value: 'Streams', locales: ['da', 'de'], why: 'technical loanword' },
  { value: 'Runtime', locales: ['da', 'es', 'it', 'pt-BR'], why: 'technical loanword' },
  { value: 'Input', locales: ['da', 'it'], why: 'UI loanword' },
  // Native words kept in their locale (identical spelling to English).
  { value: 'Dashboard', locales: ['de', 'it'], why: 'native/loanword used in nav.dashboard' },
  { value: 'Scan', locales: ['de'], why: 'German noun "Scan"' },
  { value: 'Error', locales: ['es'], why: 'Spanish word "error"' },
  { value: 'Details', locales: ['de'], why: 'German plural "Details"' },
  { value: 'System', locales: ['da', 'de', 'pl'], why: 'native word "System"' },
  { value: 'manual', locales: ['es', 'pt-BR'], why: 'native word "manual"' },
  { value: 'Parallel', locales: ['de'], why: 'German word "Parallel"' },
  { value: 'parallel', locales: ['de'], why: 'German word "parallel"' },
  { value: 'Model', locales: ['da', 'pl', 'tr'], why: 'native word "Model"' },
  { value: 'hybrid', locales: ['da', 'de'], why: 'native word "hybrid"' },
  { value: 'Source', locales: ['fr'], why: 'French word "source"' },
  { value: 'Name', locales: ['de'], why: 'German word "Name"' },
  { value: 'Total', locales: ['es', 'fr', 'pt-BR'], why: 'native word "Total"' },
  { value: 'Interview', locales: ['da', 'de'], why: 'native word "Interview"' },
  { value: 'Interviewer', locales: ['da', 'de'], why: 'native word "Interviewer"' },
  { value: 'Report', locales: ['it'], why: 'Italian loanword "report"' },
  { value: 'Min', locales: LATIN_LOCALES, why: 'column abbreviation' },
  { value: 'Max', locales: LATIN_LOCALES, why: 'column abbreviation' },
  { value: 'Median', locales: LATIN_LOCALES, why: 'statistics term' },
  { value: 'Dimension', locales: ['da', 'de', 'fr'], why: 'native word "Dimension"' },
  { value: 'Platform', locales: ['da', 'tr'], why: 'native word "Platform"' },
  { value: 'Horizon', locales: ['fr'], why: 'French word "horizon"' },
  { value: 'urgent', locales: ['fr'], why: 'French word "urgent"' },
  { value: 'sessions', locales: ['fr'], why: 'French plural "sessions"' },
  { value: 'Date', locales: ['fr'], why: 'French word "date"' },
  { value: 'Description', locales: ['fr'], why: 'French word "description"' },
  { value: 'Notes', locales: ['fr'], why: 'French plural "notes"' },
  { value: 'Normal', locales: ['da', 'de', 'es', 'pt-BR', 'tr'], why: 'native word "Normal"' },
  { value: 'normal', locales: ['da', 'de', 'es', 'pt-BR', 'tr'], why: 'native word "normal"' },
];

// Key-scoped allowlist entries (value would otherwise look like prose).
const ALLOW_KEYS = [
  { key: 'deep.roleExample', locales: ['de'], why: 'example job title kept per locale convention (cover.rolePh)' },
  { key: 'nav.logoHome', locales: ['de', 'it'], why: 'career-ops-ui — Dashboard (Dashboard is the de/it nav label)' },
];

function allowedValue(loc, key, value) {
  return ALLOW_VALUES.some((a) => a.value === value && (!a.locales || a.locales.includes(loc)))
    || ALLOW_KEYS.some((a) => a.key === key && a.locales.includes(loc));
}

test('CAR-379: no en-identical Latin label outside the borrowing allowlist', () => {
  const leaks = [];
  for (const [key, row] of Object.entries(DICT)) {
    if (row['@alias'] || isExcludedKey(key)) continue;
    const en = row.en;
    if (typeof en !== 'string' || isTechnicalValue(en)) continue;
    for (const loc of NON_EN) {
      if (row[loc] !== en) continue;
      if (allowedValue(loc, key, en)) continue;
      leaks.push(`${loc}.${key} = ${JSON.stringify(en)}`);
    }
  }
  assert.deepEqual(leaks, [],
    'en-identical labels found (translate them or add a reasoned allowlist row):\n  ' + leaks.join('\n  '));
});
