/**
 * CAR-393 — landing FAQ: centered heading, short answers.
 *
 * Acceptance criteria from the issue:
 *   - the FAQ heading and the FAQ block share one centered axis;
 *   - no answer is longer than 60 words (2-3 sentences).
 *
 * CI-isolated: reads repo files only; no server / network.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const SITE = resolve(ROOT, 'site');

const SITE_LOCALES = [
  'en', 'es', 'fr', 'pt-BR', 'ko', 'ja', 'ru', 'zh-CN', 'zh-TW',
  'pl', 'da', 'ar', 'de', 'it', 'tr', 'hi', 'ta', 'vi',
];

const dict = (loc) => JSON.parse(readFileSync(resolve(SITE, 'src', 'i18n', `${loc}.json`), 'utf8'));

test('CAR-393 — the FAQ heading is centered inside the same centered column as the questions', () => {
  const src = readFileSync(resolve(SITE, 'src', 'components', 'Faq.astro'), 'utf8');
  const h2 = src.match(/<h2[^>]*>/);
  assert.ok(h2, 'Faq.astro must render an <h2>');
  assert.match(h2[0], /\btext-center\b/, 'FAQ heading must be centered');
  assert.match(src, /class="container-site max-w-3xl/, 'heading and questions share the centered column');
  const containerIndex = src.indexOf('class="container-site max-w-3xl');
  const h2Index = src.indexOf(h2[0]);
  const itemsIndex = src.indexOf('items.map');
  assert.ok(containerIndex > 0 && h2Index > containerIndex, 'heading lives inside the centered column');
  assert.ok(itemsIndex > h2Index, 'questions render in the same column below the heading');
});

test('CAR-393 — no FAQ answer is longer than 60 words in any site locale', () => {
  for (const loc of SITE_LOCALES) {
    const d = dict(loc);
    // Intl.Segmenter handles CJK/Thai etc. without spaces; whitespace split
    // alone would let ja / zh-CN / zh-TW pass with a handful of "words".
    const seg = new Intl.Segmenter(loc, { granularity: 'word' });
    for (let i = 1; i <= 10; i++) {
      const answer = d[`faq.a${i}`];
      assert.equal(typeof answer, 'string', `${loc}.faq.a${i} missing`);
      const words = [...seg.segment(answer)].filter((s) => s.isWordLike);
      assert.ok(words.length <= 60,
        `${loc}.faq.a${i} has ${words.length} words (limit 60): ${answer}`);
      // Second guard for space-delimited locales: literal tokens (not just
      // isWordLike segments) also stay under the limit.
      assert.ok(answer.trim().split(/\s+/).filter(Boolean).length <= 60,
        `${loc}.faq.a${i} exceeds 60 whitespace tokens: ${answer}`);
    }
  }
});

test('CAR-393 — the install answer keeps git as a prerequisite (bin/setup.sh requires it)', () => {
  const setup = readFileSync(resolve(ROOT, 'bin', 'setup.sh'), 'utf8');
  assert.match(setup, /^need git\b/m, 'setup.sh still requires git');
  for (const loc of SITE_LOCALES) {
    const answer = dict(loc)['faq.a5'];
    assert.match(answer, /\bgit\b/i, `${loc}.faq.a5 must name git as a prerequisite: ${answer}`);
  }
});
