/**
 * CAR-398 — landing dashboard screenshots: clean demo captures without
 * error/warning banners, shown as 1–2 large screens with a caption instead
 * of five tabbed screens.
 *
 * CI-isolated: reads repo source files only.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

const SITE_LOCALES = [
  'en', 'es', 'fr', 'pt-BR', 'ko', 'ja', 'ru', 'zh-CN', 'zh-TW',
  'pl', 'da', 'ar', 'de', 'it', 'tr', 'hi', 'ta', 'vi',
];

test('showcase renders two large screens with visible captions and no tabs', () => {
  const src = readFileSync(resolve(ROOT, 'site/src/components/ScreenshotShowcase.astro'), 'utf8');
  assert.doesNotMatch(src, /role="tablist"|role="tab"|role="tabpanel"|data-install/);
  assert.equal((src.match(/<figure\b/g) || []).length, 2);
  assert.equal((src.match(/<figcaption\b/g) || []).length, 2);
  assert.match(src, /screenshotFor\(locale\.file\)/);
  assert.match(src, /showcase\.alt\.dashboard/);
  assert.match(src, /showcase\.alt\.scan/);
});

test('showcase has a fenced Astro frontmatter block', () => {
  const src = readFileSync(resolve(ROOT, 'site/src/components/ScreenshotShowcase.astro'), 'utf8');
  const lines = src.split(/\r?\n/);
  assert.equal(lines[0], '---', 'file must open with a --- frontmatter fence');
  const close = lines.indexOf('---', 1);
  assert.ok(close > 0, 'frontmatter must close with a --- fence');
  assert.match(lines.slice(1, close).join('\n'), /import \{ Picture \} from 'astro:assets'/, 'imports belong inside frontmatter');
});

test('dashboard capture script seeds clean demo data and a usable provider key', () => {
  const src = readFileSync(resolve(ROOT, 'scripts/capture-dashboard-screenshots.mjs'), 'utf8');
  assert.match(src, /GEMINI_API_KEY=/, 'seeded fixture .env must configure a provider so no no-key banner shows');
  assert.match(src, /writeFileSync\([\s\S]{0,80}path\.join\(dir, '\.env'\)/, 'fixture must write .env');
  assert.match(src, /createApp/, 'script must boot its own server when no external URL is given');
  assert.match(src, /'applications\.md'/);
  assert.match(src, /'pipeline\.md'/);
});

test('data-view capture script seeds a provider key so landing captures carry no warning banner', () => {
  const src = readFileSync(resolve(ROOT, 'scripts/capture-car140-screenshots.mjs'), 'utf8');
  assert.match(src, /GEMINI_API_KEY=/, 'fixture .env must configure a provider');
  assert.match(src, /writeFileSync\([\s\S]{0,80}path\.join\(dir, '\.env'\)/);
});

test('the dashboard caption key exists in every site locale', () => {
  for (const code of SITE_LOCALES) {
    const dict = JSON.parse(readFileSync(resolve(ROOT, `site/src/i18n/${code}.json`), 'utf8'));
    assert.equal(typeof dict['showcase.capDashboard'], 'string', `${code}.json missing showcase.capDashboard`);
    assert.ok(dict['showcase.capDashboard'].trim().length > 0, `${code}.json has empty showcase.capDashboard`);
  }
});
