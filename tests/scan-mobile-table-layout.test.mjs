/**
 * Mobile scan results table width guard.
 *
 * At ≤900px the seniority/salary columns are hidden, but `table-layout: fixed`
 * still counted the windowed spacer rows (`colspan=4`) as four tracks, leaving
 * the posting column ~97px wide and collapsing its title to 0px ("S…").
 * The mobile media query must switch the table to auto layout so the star +
 * posting columns take the full row width; desktop keeps fixed layout.
 *
 * The browser geometry assertion lives in tests/scan-redesign-layout.test.mjs
 * (AC1 zero-width title check); this source guard runs in CI without a browser.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CSS = readFileSync(resolve(ROOT, 'public/css/components.css'), 'utf8');

test('mobile scan results table uses auto layout below 900px', () => {
  const start = CSS.indexOf('@media (max-width: 900px) {\n  #scan-results .scan-col-aux');
  assert.ok(start >= 0, 'the ≤900px scan-results media query must exist');
  const end = CSS.indexOf('\n}', start);
  const block = CSS.slice(start, end + 2);
  assert.match(block, /#scan-results table\.scan-tbl\s*\{\s*table-layout:\s*auto;/);
  // Desktop keeps the bounded fixed layout.
  assert.match(CSS, /table\.scan-tbl\s*\{\s*table-layout:\s*fixed;\s*\}/);
});
