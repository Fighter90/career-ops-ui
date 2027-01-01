/**
 * CAR-384 — the landing "before / after" story block.
 *
 * The issue asks for a short, honest seeker-story block instead of a feature
 * list: 3–4 lines with one illustration, in the first three screens of the
 * landing. There is no recorded, consent-cleared user story in the tree, so
 * the block is an EXPLICIT example scenario: a visible "Example" badge and
 * footnote in every locale, and no invented digits (offers, applications,
 * weeks) anywhere in the copy.
 *
 * CI-isolated: reads repo source files only; no server / network / browser.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const SITE = resolve(ROOT, 'site');
const COMPONENTS = resolve(SITE, 'src', 'components');

const SITE_LOCALES = [
  'en', 'es', 'fr', 'pt-BR', 'ko', 'ja', 'ru', 'zh-CN', 'zh-TW',
  'pl', 'da', 'ar', 'de', 'it', 'tr', 'hi', 'ta', 'vi',
];

const STORY_KEYS = [
  'story.badge',
  'story.heading',
  'story.before.title',
  'story.before.1',
  'story.before.2',
  'story.before.3',
  'story.after.title',
  'story.after.1',
  'story.after.2',
  'story.after.3',
  'story.note',
  'story.artAlt',
];

// Localized word for "Example" on each site locale — the badge must be a
// visible, translated example marker, never silently dropped or left raw.
const BADGE = {
  en: /example/i,
  es: /ejemplo/i,
  fr: /exemple/i,
  'pt-BR': /exemplo/i,
  ko: /예시|예/,
  ja: /例/,
  ru: /пример/i,
  'zh-CN': /示例|例子/,
  'zh-TW': /範例|示例/,
  pl: /przykład/i,
  da: /eksempel/i,
  ar: /مثال/,
  de: /beispiel/i,
  it: /esempio/i,
  tr: /örnek/i,
  hi: /उदाहरण/,
  ta: /எடுத்துக்காட்டு|உதாரணம்/,
  vi: /ví dụ/i,
};

test('StoryBeforeAfter sits in the first screens, right after the facts band', () => {
  const landing = readFileSync(resolve(COMPONENTS, 'Landing.astro'), 'utf8');
  assert.match(landing, /import StoryBeforeAfter from '\.\/StoryBeforeAfter\.astro'/,
    'Landing must import StoryBeforeAfter');
  assert.match(landing, /<StoryBeforeAfter locale=\{locale\} \/>/,
    'Landing must render <StoryBeforeAfter>');
  const hero = landing.indexOf('<Hero');
  const stats = landing.indexOf('<StatsBar');
  const story = landing.indexOf('<StoryBeforeAfter');
  const video = landing.indexOf('<VideoShowcase');
  assert.ok(hero >= 0 && stats >= 0 && video >= 0, 'expected Hero, StatsBar and VideoShowcase on the landing');
  assert.ok(hero < stats, 'Hero must precede StatsBar');
  assert.ok(stats < story, 'the story block must follow the facts band');
  assert.ok(story < video, 'the story block must sit before VideoShowcase to stay in the first three screens');
});

test('StoryBeforeAfter is a short before/after block with badge, illustration and footnote', () => {
  const file = resolve(COMPONENTS, 'StoryBeforeAfter.astro');
  assert.ok(existsSync(file), 'StoryBeforeAfter.astro missing');
  const src = readFileSync(file, 'utf8');
  assert.match(src, /<section\b/, 'must be a section');
  for (const key of STORY_KEYS) {
    assert.ok(src.includes(`t(locale, '${key}')`), `component missing t(locale, '${key}')`);
  }
  // 3 items before + 3 after, never more: the block reads in 10 seconds.
  const beforeItems = src.match(/t\(locale, 'story\.before\.\d'\)/g) || [];
  const afterItems = src.match(/t\(locale, 'story\.after\.\d'\)/g) || [];
  assert.equal(beforeItems.length, 3, 'exactly 3 "before" lines');
  assert.equal(afterItems.length, 3, 'exactly 3 "after" lines');
  // One small illustration, accessible by localized label.
  assert.match(src, /role="img"/, 'illustration needs role="img"');
  assert.match(src, /aria-label=\{t\(locale, 'story\.artAlt'\)\}/, 'illustration needs localized aria-label');
  assert.match(src, /<svg\b/, 'illustration should be an inline vector schematic');
});

test('every site locale carries the story keys, non-empty and digit-free', () => {
  for (const code of SITE_LOCALES) {
    const dict = JSON.parse(readFileSync(resolve(SITE, 'src', 'i18n', `${code}.json`), 'utf8'));
    for (const key of STORY_KEYS) {
      const value = dict[key];
      assert.equal(typeof value, 'string', `${code}.json missing ${key}`);
      assert.ok(value.trim().length > 0, `${code}.json empty ${key}`);
      assert.doesNotMatch(value, /\d/, `${code}.json ${key} must not invent digits: ${value}`);
    }
    assert.match(dict['story.badge'], BADGE[code],
      `${code}.story.badge must visibly mark the scenario as an example — got: ${dict['story.badge']}`);
    assert.match(dict['story.note'], BADGE[code],
      `${code}.story.note must state it is an example, not a testimonial — got: ${dict['story.note']}`);
  }
});

test('story copy avoids absolute promises and carries no stray story keys', () => {
  const ABSOLUTE = /guarant|гарант|garanti|gwarant|garant|保証|保障|保证|保證|보장|ضمان|गारंटी|உத்தரவாதம்|đảm bảo/i;
  for (const code of SITE_LOCALES) {
    const dict = JSON.parse(readFileSync(resolve(SITE, 'src', 'i18n', `${code}.json`), 'utf8'));
    for (const key of STORY_KEYS) {
      assert.doesNotMatch(dict[key], ABSOLUTE, `${code}.${key} must not promise a guaranteed outcome`);
    }
    const extra = Object.keys(dict).filter((k) => k.startsWith('story.') && !STORY_KEYS.includes(k));
    assert.deepEqual(extra, [], `${code}.json carries stray story keys`);
  }
});
