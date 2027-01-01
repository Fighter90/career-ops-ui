/**
 * CAR-378 — localized help bundles must name UI controls the way the app
 * names them in that locale.
 *
 * The localized help bundles carried bold English button/section names
 * (`**Start interview**`, `**Save two-pager**`, `**Deal-breakers**`, …) even
 * though the UI renders those controls through the per-locale i18n dict.
 * A reader told to click "Start interview" in the Russian UI cannot find
 * «Начать собеседование».
 *
 * Gates:
 *   1. Every help bundle keeps the 33 H2 / 132 H3 structural skeleton.
 *   2. No non-EN bundle carries a bold English UI label when that locale's
 *      dictionary provides a different (localized) label — placeholders are
 *      resolved first, and a small allowlist covers legitimate proper
 *      nouns/terms that intentionally stay in English.
 *   3. The specific labels named in CAR-378 are localized wherever the
 *      locale's dictionary differs from English.
 *
 * CI-isolated: reads docs/help/*.md and the assembled i18n dictionary in a
 * vm; no server, no network, no LLM.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { loadAssembledDict } from './helpers/i18n-vm.mjs';
import { substituteHelpPlaceholders } from '../server/lib/help-markdown.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const HELP_DIR = resolve(ROOT, 'docs', 'help');
const HELP_FILES = readdirSync(HELP_DIR).filter((f) => f.endsWith('.md')).sort();

const DICT = loadAssembledDict();

// File stem → dict locale code (the one filename/code mismatch is ko-KR ↔ ko).
const dictLangOf = (file) => (file === 'ko-KR.md' ? 'ko' : file.replace(/\.md$/, ''));

// Legitimate proper nouns / technical terms that may stay in English even
// though an unrelated dict row happens to carry the same English string.
const ENGLISH_TERM_ALLOWLIST = new Set([
  'API', 'ATS', 'CSV', 'DOCX', 'Markdown', 'STAR', 'STAR+R', 'Playwright',
  'Greenhouse', 'Lever', 'Workday', 'Ashby',
]);

const LEAD_SYMBOL_RE = /^([^\p{L}\p{N}]+)(.*)$/u;

// EN dict value → keys (UI labels are short dict strings; skip long prose).
const EN_LABELS = new Map();
for (const [key, row] of Object.entries(DICT)) {
  if (!row || typeof row.en !== 'string') continue;
  const value = row.en.trim();
  if (!value || value.length > 80) continue;
  if (!EN_LABELS.has(value)) EN_LABELS.set(value, []);
  EN_LABELS.get(value).push(key);
}

function readHelp(file) {
  return readFileSync(resolve(HELP_DIR, file), 'utf8');
}

function resolveFor(lang, markdown) {
  return substituteHelpPlaceholders(markdown, (key) => {
    const row = DICT[key];
    const value = row && row[lang];
    return typeof value === 'string' && value.trim() ? value : null;
  });
}

/** Bold spans outside fenced code blocks, with `**` delimiters stripped. */
function boldSpans(markdown) {
  const spans = [];
  let inFence = false;
  for (const line of markdown.split('\n')) {
    if (/^\s*```/.test(line)) { inFence = !inFence; continue; }
    if (inFence) continue;
    for (const m of line.matchAll(/\*\*([^*\n]+)\*\*/g)) spans.push(m[1].trim());
  }
  return spans;
}

/** Split `💾 Save` into a leading glyph prefix + label when the whole span
 *  is not itself a dict value. Returns null when the span is not an English
 *  UI label. */
function englishLabelMatch(span) {
  if (EN_LABELS.has(span)) return { label: span, prefix: '' };
  const m = span.match(LEAD_SYMBOL_RE);
  if (!m) return null;
  const label = m[2].trim();
  if (!label || !EN_LABELS.has(label)) return null;
  return { label, prefix: m[1] };
}

function localeMatchesSpan(span, prefix, label, lang) {
  const keys = EN_LABELS.get(label) || [];
  for (const key of keys) {
    const row = DICT[key];
    const value = row && row[lang];
    if (typeof value !== 'string' || !value.trim()) continue;
    const locale = value.trim();
    // Same spelling in this locale (e.g. French "CV Studio") is fine.
    if (locale === label) return true;
    if (!prefix && span === locale) return true;
    if (prefix && span === `${prefix}${locale}`) return true;
    if (prefix && locale.startsWith(prefix.trim()) && span === locale) return true;
  }
  return false;
}

test('CAR-378: every help bundle keeps the 33 H2 / 132 H3 structure', () => {
  assert.equal(HELP_FILES.length, 18, `expected 18 help bundles, found ${HELP_FILES.length}`);
  for (const file of HELP_FILES) {
    const text = readHelp(file);
    assert.equal((text.match(/^## /gm) || []).length, 33, `${file}: expected 33 H2 headings`);
    assert.equal((text.match(/^### /gm) || []).length, 132, `${file}: expected 132 H3 headings`);
  }
});

test('CAR-378: localized help bundles never keep an untranslated English UI label', () => {
  const failures = [];
  for (const file of HELP_FILES) {
    if (file === 'en.md') continue;
    const lang = dictLangOf(file);
    const markdown = resolveFor(lang, readHelp(file));
    for (const span of boldSpans(markdown)) {
      if (ENGLISH_TERM_ALLOWLIST.has(span)) continue;
      const match = englishLabelMatch(span);
      if (!match) continue;
      // Does this locale have a different (localized) label for this key?
      const hasLocalized = (EN_LABELS.get(match.label) || []).some((key) => {
        const value = DICT[key] && DICT[key][lang];
        return typeof value === 'string' && value.trim() && value.trim() !== match.label;
      });
      if (!hasLocalized) continue; // locale intentionally uses the same word
      if (!localeMatchesSpan(span, match.prefix, match.label, lang)) {
        failures.push(`${file}: bold **${span}** still uses the English label; use the ${lang} dict value`);
      }
    }
  }
  assert.equal(failures.length, 0, `English UI labels left in localized help bundles:\n${failures.slice(0, 25).join('\n')}${failures.length > 25 ? `\n… +${failures.length - 25} more` : ''}`);
});

test('CAR-378: the cited button/section names are localized in every locale', () => {
  // The ten labels named in the issue (Save plan covers the networking and
  // career-plan buttons — both keys are checked).
  const TARGET_KEYS = [
    'mock.start', 'mock.send', 'twoPager.save', 'twoPager.dealBreakers',
    'net.build', 'plan.save', 'net.save', 'config.groupRegional',
    'scan.maxPerSource', 'funded.title', 'batch.title',
  ];
  const failures = [];
  for (const file of HELP_FILES) {
    if (file === 'en.md') continue;
    const lang = dictLangOf(file);
    const raw = readHelp(file);
    const resolved = resolveFor(lang, raw);
    for (const key of TARGET_KEYS) {
      const row = DICT[key];
      const en = row && row.en && row.en.trim();
      const localized = row && row[lang] && row[lang].trim();
      if (!en || !localized || localized === en) continue; // EN is already the locale label
      const englishBold = `**${en}**`;
      if (raw.includes(englishBold) || resolved.includes(englishBold)) {
        failures.push(`${file}: **${en}** (${key}) should be **${localized}**`);
      }
    }
  }
  assert.equal(failures.length, 0, `CAR-378 cited labels still in English:\n${failures.join('\n')}`);
});
