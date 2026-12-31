/**
 * CAR-394 — the cvstart.org footer is a real sitemap, not a pile of mixed
 * widgets: four semantic columns (Product, Help, Community, Company with the
 * founder), languages collapsed into one switcher, and at most one compact
 * Product Hunt badge.
 *
 * CI-isolated: reads the footer component and site dictionaries from disk.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const SITE = resolve(ROOT, 'site');
const FOOTER_PATH = resolve(SITE, 'src', 'components', 'Footer.astro');
const footer = () => readFileSync(FOOTER_PATH, 'utf8');

test('footer has four semantic columns: Product, Help, Community, Company', () => {
  const src = footer();
  for (const key of ['footer.product', 'nav.help', 'footer.community', 'footer.company']) {
    assert.ok(src.includes(key), `Footer.astro missing ${key} column heading`);
  }
  for (const id of ['product', 'help', 'community', 'company']) {
    assert.ok(src.includes(`id: '${id}'`), `Footer.astro missing the ${id} column entry`);
  }
  assert.doesNotMatch(src, /footer\.resources/, 'the old catch-all Resources column should be gone');
});

test('footer languages collapse into one switcher instead of 19 flags', () => {
  const src = footer();
  assert.match(src, /import LangSwitcher from '\.\/LangSwitcher\.astro'/, 'Footer must reuse the LangSwitcher component');
  assert.match(src, /<LangSwitcher\b/, 'Footer must render the single language switcher');
  assert.doesNotMatch(src, /LOCALES\.map\(/, 'Footer must not render the full LOCALES flag list');
  assert.doesNotMatch(src, /footer\.languages/, 'Footer must not render a Languages wall of links');
});

test('footer keeps one compact Product Hunt badge and no post-embed card', () => {
  const src = footer();
  assert.doesNotMatch(src, /phCard/, 'the Product Hunt embed card must be removed');
  assert.doesNotMatch(src, /set:html/, 'no injected Product Hunt card HTML');
  assert.doesNotMatch(src, /Check it out on Product Hunt/, 'the embedded promo card copy must be gone');
  const phAnchors = src.match(/<a[^>]*href="https:\/\/www\.producthunt\.com\/products\/career-ops-ui[^"]*"/g) || [];
  assert.equal(phAnchors.length, 1, 'expected exactly one Product Hunt promo anchor');
  assert.match(src, /api\.producthunt\.com\/widgets\/embed-image\/v1\/featured\.svg/, 'the compact Product Hunt badge image must remain');
});

test('Company column carries the founder', () => {
  const src = footer();
  assert.ok(src.includes('https://sergey-cv.com/'), 'founder link missing');
  assert.ok(src.includes('footer.createdBy'), 'founder label must be localized');
  assert.ok(src.includes('LinkedIn'), 'founder LinkedIn link missing');
});

test('every site locale dictionary carries footer.company', () => {
  const i18nDir = resolve(SITE, 'src', 'i18n');
  const localesTs = readFileSync(resolve(i18nDir, 'locales.ts'), 'utf8');
  const codes = [...localesTs.matchAll(/\bcode:\s*'([^']+)'/g)].map((m) => m[1]);
  assert.ok(codes.length > 0, 'no locale codes found in locales.ts');
  const files = readdirSync(i18nDir).filter((f) => f.endsWith('.json')).map((f) => f.replace('.json', ''));
  assert.deepEqual([...files].sort(), [...codes].sort(), 'locale dictionaries must match the LOCALES registry');
  for (const code of codes) {
    const dict = JSON.parse(readFileSync(resolve(i18nDir, `${code}.json`), 'utf8'));
    assert.equal(typeof dict['footer.company'], 'string', `${code}.json missing footer.company`);
    assert.ok(dict['footer.company'].trim().length > 0, `${code}.json empty footer.company`);
  }
});

test('footer bottom row wraps on narrow screens so the 250px badge cannot overflow the viewport', () => {
  const src = footer();
  const rowMatch = src.match(/<div class="([^"]*)">\s*<LangSwitcher/);
  assert.ok(rowMatch, 'language switcher and Product Hunt badge should share a bottom-row wrapper');
  assert.match(
    rowMatch[1],
    /\bflex-wrap\b|\bflex-col\b/,
    'bottom-row wrapper must wrap or stack instead of forcing one non-wrapping row',
  );
  const badge = src.match(/<img\s+[^>]*api\.producthunt\.com[^>]*>/s);
  assert.ok(badge, 'Product Hunt badge image missing');
  assert.match(badge[0], /\bmax-w-full\b/, 'Product Hunt badge must be constrained to the container width');
  assert.match(badge[0], /\bh-auto\b/, 'Product Hunt badge height must scale with its width');
});

test('footer language switcher opens upward so the menu stays in view', () => {
  const footerSrc = footer();
  assert.match(footerSrc, /<LangSwitcher[^>]*placement="top"/, 'footer switcher must use placement="top"');
  const switcher = readFileSync(resolve(SITE, 'src', 'components', 'LangSwitcher.astro'), 'utf8');
  assert.match(switcher, /placement === 'top'/, 'LangSwitcher must support placement="top"');
});
