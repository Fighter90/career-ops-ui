/**
 * CAR-391 — the landing's founder block replaces the contributors avatar strip.
 *
 * The OpenSource section must introduce a real person: portrait, name, a phrase
 * on why the project exists, and a direct contact button ("Write to me").
 * Contributors remain reachable as one "Everyone who helped the project" link
 * to the GitHub contributors graph. Every locale dictionary carries the copy.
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

const FOUNDER_KEYS = [
  'open.founder',
  'open.founderAlt',
  'open.founderWhy',
  'open.founderContact',
  'open.founderContributors',
];

const FOUNDER_COMPONENT = readFileSync(resolve(COMPONENTS, 'Founder.astro'), 'utf8');

test('Founder block is wired into OpenSource and the avatar strip is gone', () => {
  assert.ok(existsSync(resolve(COMPONENTS, 'Founder.astro')), 'Founder.astro missing');
  assert.ok(!existsSync(resolve(COMPONENTS, 'Contributors.astro')), 'Contributors.astro should be replaced');
  const openSource = readFileSync(resolve(COMPONENTS, 'OpenSource.astro'), 'utf8');
  assert.match(openSource, /import Founder from '\.\/Founder\.astro'/, 'OpenSource must import Founder');
  assert.match(openSource, /<Founder locale=\{locale\} \/>/, 'OpenSource must render <Founder>');
  assert.doesNotMatch(openSource, /Contributors/, 'OpenSource must not render the contributors strip');
});

test('Founder block shows a real portrait, name, why, contact button and contributors link', () => {
  assert.match(FOUNDER_COMPONENT, /src="\/assets\/founder\.jpg"/, 'portrait asset missing');
  assert.match(FOUNDER_COMPONENT, /alt=\{t\(locale, 'open\.founderAlt'\)\}/, 'portrait needs localized alt');
  assert.match(FOUNDER_COMPONENT, /Sergei Emelianov/, 'founder name missing');
  for (const key of ['open.founder', 'open.founderWhy', 'open.founderContact', 'open.founderContributors']) {
    assert.ok(FOUNDER_COMPONENT.includes(`t(locale, '${key}')`), `Founder missing t(locale, '${key}')`);
  }
  assert.match(FOUNDER_COMPONENT, /https:\/\/www\.linkedin\.com\/in\/sergey-emelyanov-in-job\//, 'contact link must be the public LinkedIn profile');
  assert.match(FOUNDER_COMPONENT, /graphs\/contributors/, 'contributors graph link must survive');
  assert.doesNotMatch(FOUNDER_COMPONENT, /contributors\.map|avatar_url/, 'no build-time avatar strip in the founder block');
});

test('the founder portrait is a real local JPEG image', () => {
  const img = resolve(SITE, 'public', 'assets', 'founder.jpg');
  assert.ok(existsSync(img), 'site/public/assets/founder.jpg missing');
  const buf = readFileSync(img);
  assert.ok(buf.length > 2000, 'portrait asset looks empty');
  // JPEG SOI marker
  assert.equal(buf[0], 0xff);
  assert.equal(buf[1], 0xd8);
});

test('every site locale carries the founder keys, non-empty', () => {
  assert.equal(SITE_LOCALES.length, 18, 'expected 18 site locales');
  for (const code of SITE_LOCALES) {
    const dict = JSON.parse(readFileSync(resolve(SITE, 'src', 'i18n', `${code}.json`), 'utf8'));
    for (const key of FOUNDER_KEYS) {
      assert.equal(typeof dict[key], 'string', `${code}.json missing ${key}`);
      assert.ok(dict[key].trim().length > 0, `${code}.json empty ${key}`);
    }
  }
});

test('Russian copy matches the issue wording', () => {
  const ru = JSON.parse(readFileSync(resolve(SITE, 'src', 'i18n', 'ru.json'), 'utf8'));
  assert.equal(ru['open.founder'], 'Основатель');
  assert.equal(ru['open.founderContact'], 'Написать мне');
  assert.match(ru['open.founderContributors'], /Все, кто помогал проекту/);
});
