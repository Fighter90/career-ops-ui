/**
 * CAR-385 — the comparison table sits right after the hero (second block)
 * and is compressed to one screen: six seeker-critical rows visible plus a
 * "Show full comparison" disclosure for the rest.
 *
 * CI-isolated: reads repo source files only; no network, no build required.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const SITE = resolve(ROOT, 'site');
const read = (...p) => readFileSync(resolve(SITE, ...p), 'utf8');

test('Landing renders Compare as the second block, immediately after Hero', () => {
  const landing = read('src', 'components', 'Landing.astro');
  const main = landing.slice(landing.indexOf('<main'), landing.indexOf('</main>'));
  const order = [...main.matchAll(/<([A-Z][A-Za-z]+)\s+locale=/g)].map((m) => m[1]);
  assert.equal(order[0], 'Hero', 'Hero must stay the first block');
  assert.equal(order[1], 'Compare', `Compare must be the second block (got ${order.slice(0, 3).join(', ')})`);
  assert.equal(order.filter((c) => c === 'Compare').length, 1, 'Compare must render exactly once');
});

test('Compare keeps 6 primary rows and hides the rest behind a disclosure', () => {
  const lib = read('src', 'lib', 'compare.ts');
  const primaryMatch = lib.match(/PRIMARY_ROW_KEYS\s*=\s*\[([^\]]+)\]/);
  assert.ok(primaryMatch, 'compare.ts must declare PRIMARY_ROW_KEYS');
  const primary = [...primaryMatch[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  assert.equal(primary.length, 6, 'exactly six seeker-critical rows stay visible');
  for (const k of [
    'compare.row.price',
    'compare.row.limits',
    'compare.row.scan',
    'compare.row.score',
    'compare.row.tailor',
    'compare.row.data',
  ]) {
    assert.ok(primary.includes(k), `primary rows must include ${k}`);
  }

  const cmp = read('src', 'components', 'Compare.astro');
  assert.match(cmp, /PRIMARY_ROW_KEYS/, 'Compare must use PRIMARY_ROW_KEYS');
  assert.match(cmp, /compare-toggle/, 'a toggle button must carry data-compare-toggle');
  assert.match(cmp, /aria-expanded="false"/, 'toggle starts collapsed and announces state');
  assert.match(cmp, /compare\.showAll/, 'collapsed label key compare.showAll');
  assert.match(cmp, /compare\.showLess/, 'expanded label key compare.showLess');
  assert.match(cmp, /data-compare-extra=\{extra/, 'extra rows must be flagged for the disclosure');
  assert.doesNotMatch(cmp, /\bhidden=/, 'no-JS readers must still see every row');
  // No internal vertical scroll: only horizontal scroll for narrow screens.
  const css = read('src', 'styles', 'global.css');
  const start = css.indexOf('.compare-scroll {');
  assert.ok(start >= 0, '.compare-scroll rule missing');
  const block = css.slice(start);
  const rule = block.slice(0, block.indexOf('}') + 1);
  assert.doesNotMatch(rule, /max-height|overflow-y/, 'compare block must not scroll vertically');
  assert.match(css, /html\.js \[data-compare-extra\]\s*\{\s*display:\s*none;/, 'extra rows hidden only with JS');
  assert.match(css, /\.compare-expanded \[data-compare-extra\]\s*\{\s*display:\s*table-row;/, 'expanded table restores extra rows');
});

test('toggle script and i18n keys exist across all 18 site dictionaries', () => {
  const js = read('src', 'scripts', 'site.js');
  assert.match(js, /compare-toggle/, 'site.js must wire the comparison disclosure');
  assert.match(js, /classList\.toggle\('compare-expanded'/, 'site.js must toggle compare-expanded');
  const i18nDir = resolve(SITE, 'src', 'i18n');
  const files = readdirSync(i18nDir).filter((f) => f.endsWith('.json'));
  assert.ok(files.length >= 18, 'expected 18 site dictionaries');
  for (const f of files) {
    const dict = JSON.parse(readFileSync(resolve(i18nDir, f), 'utf8'));
    for (const k of ['compare.showAll', 'compare.showLess']) {
      assert.equal(typeof dict[k], 'string', `${f} missing ${k}`);
      assert.ok(dict[k].trim().length > 0, `${f} has empty ${k}`);
    }
  }
});
