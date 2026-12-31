/**
 * CAR-403 — the GitHub star action must be obvious on cvstart.org.
 *
 * The header only carried the word "GitHub" next to the star count, so a
 * visitor asked how to actually star the repo. The header CTA now names the
 * action in every locale, and the landing page keeps a single star CTA (the
 * Open source block no longer repeats it).
 *
 * CI-isolated: reads repo source files only; no server / network / browser.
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

const readDict = (code) =>
  JSON.parse(readFileSync(resolve(SITE, 'src', 'i18n', `${code}.json`), 'utf8'));

test('the header GitHub button carries a star-action label, not just "GitHub"', () => {
  const header = readFileSync(resolve(SITE, 'src', 'components', 'Header.astro'), 'utf8');
  const calls = header.match(/<GitHubButton[\s\S]*?\/>/g) ?? [];
  assert.equal(calls.length, 2, 'Header.astro must render GitHubButton twice (desktop + mobile)');
  for (const tag of calls) {
    assert.match(
      tag,
      /label=\{t\(locale, 'header\.star'\)\}/,
      'header star CTA must use the header.star label',
    );
  }
});

test('header.star exists in all 18 site locales and names the GitHub star action', () => {
  for (const code of SITE_LOCALES) {
    const dict = readDict(code);
    const label = dict['header.star'];
    assert.equal(typeof label, 'string', `${code}.json missing header.star`);
    assert.ok(label.trim().length > 0, `${code}.json empty header.star`);
    assert.match(label, /GitHub/i, `${code}.json header.star must name GitHub`);
    assert.notEqual(label.trim(), 'GitHub', `${code}.json header.star is still the bare "GitHub"`);
    assert.equal(dict['header.github'], undefined, `${code}.json still carries the old header.github key`);
  }
  assert.match(readDict('en')['header.star'], /\bstar\b/i, 'EN star label must say star');
  assert.match(readDict('ru')['header.star'], /звезд/i, 'RU star label must say звезда');
});

test('the star CTA is not duplicated in the Open source block', () => {
  const openSource = readFileSync(resolve(SITE, 'src', 'components', 'OpenSource.astro'), 'utf8');
  assert.doesNotMatch(openSource, /open\.star/, 'OpenSource.astro must not repeat the star CTA');
  for (const code of SITE_LOCALES) {
    assert.equal(readDict(code)['open.star'], undefined, `${code}.json still carries the duplicate open.star key`);
  }
});
