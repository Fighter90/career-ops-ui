/**
 * CAR-395 — the HelpTeaser block sits at the very bottom of the landing
 * page, as the last block before the footer.
 *
 * CI-isolated: reads repo source files only; no network, no build required.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const SITE = resolve(ROOT, 'site');
const read = (...p) => readFileSync(resolve(SITE, ...p), 'utf8');

test('Landing renders HelpTeaser last inside <main>, immediately before the Footer', () => {
  const landing = read('src', 'components', 'Landing.astro');
  const main = landing.slice(landing.indexOf('<main'), landing.indexOf('</main>'));
  const order = [...main.matchAll(/<([A-Z][A-Za-z]+)\s+locale=/g)].map((m) => m[1]);
  assert.equal(order.filter((c) => c === 'HelpTeaser').length, 1, 'HelpTeaser must render exactly once');
  assert.equal(order.at(-1), 'HelpTeaser', `HelpTeaser must be the last block (got ${order.join(', ')})`);
  const afterMain = landing.slice(landing.indexOf('</main>'));
  assert.match(afterMain, /<Footer\s+locale=/, 'Footer follows <main> directly');
});
