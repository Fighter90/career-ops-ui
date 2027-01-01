/**
 * Parent parity (#9470 / #10072, #10027) — Timeout and Offline terminal
 * states and their multilingual aliases.
 *
 * web-ui mirrors the parent's templates/states.yml vocabulary in the
 * built-in fallback (server/lib/states.mjs), folds aliases through it, and
 * surfaces the new states consistently on the tracker badges, dashboard
 * funnel, stats views and CSV import.
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveStage } from '../server/lib/tracker-import.mjs';

const __dir = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dir, '..');
const read = (...p) => readFileSync(resolve(ROOT, ...p), 'utf8');

let tempRoot;
let states;

before(async () => {
  tempRoot = mkdtempSync(join(tmpdir(), 'timeout-offline-states-'));
  writeFileSync(join(tempRoot, 'portals.yml'), 'tracked_companies: []\n');
  process.env.CAREER_OPS_ROOT = tempRoot;
  states = await import('../server/lib/states.mjs');
  states._resetStatesCache();
});

after(() => {
  delete process.env.CAREER_OPS_ROOT;
  if (tempRoot) rmSync(tempRoot, { recursive: true, force: true });
});

test('FALLBACK declares Timeout and Offline between Rejected and Discarded', () => {
  const labels = states.canonicalLabels();
  assert.deepEqual(labels, [
    'Evaluated', 'Applied', 'Responded', 'Assessment', 'Interview', 'Offer',
    'Rejected', 'Timeout', 'Offline', 'Discarded', 'SKIP', 'Hired',
  ]);
  const timeout = labels.indexOf('Timeout');
  assert.equal(labels.indexOf('Offline'), timeout + 1);
  assert.ok(labels.indexOf('Rejected') < timeout);
  assert.ok(timeout < labels.indexOf('Discarded'));
});

test('canonicalizeStatus folds Timeout/Offline labels and ids (aliases pinned in states.test.mjs)', () => {
  for (const [raw, expected] of [
    ['Timeout', 'Timeout'], ['timeout', 'Timeout'], ['**Timeout**', 'Timeout'],
    ['Offline', 'Offline'], ['offline', 'Offline'], ['**Offline**', 'Offline'],
  ]) {
    assert.equal(states.canonicalizeStatus(raw), expected, raw);
  }
});

test('CSV import maps no-response and ghosted stages to Timeout consistently', () => {
  const canonical = states.readCanonicalStates();
  for (const raw of ['No Response', 'no_response', 'no reply', 'ghosted', 'Ghosted']) {
    assert.equal(resolveStage(raw, canonical), 'Timeout', raw);
  }
});

test('StatusClass paints Timeout and Offline as terminal-negative badges', () => {
  const w = {};
  new Function('window', read('public', 'js', 'lib', 'status-class.js'))(w); // eslint-disable-line no-new-func
  assert.equal(w.StatusClass.of('Timeout'), 'badge-bad');
  assert.equal(w.StatusClass.of('timeout'), 'badge-bad');
  assert.equal(w.StatusClass.of('Offline'), 'badge-bad');
  assert.equal(w.StatusClass.of('offline'), 'badge-bad');
});

test('dashboard funnel branches Timeout and Offline off the forward path as terminal', () => {
  const dash = read('public', 'js', 'views', 'dashboard.js');
  assert.match(dash, /DASH_TERMINAL_STAGES = new Set\(\['Rejected', 'Timeout', 'Offline', 'Discarded', 'SKIP'\]\)/);
});

test('stats funnel order and applied denominator include Timeout and Offline', () => {
  const stats = read('public', 'js', 'views', 'stats.js');
  const order = /'Evaluated', 'Applied', 'Responded', 'Interview', 'Offer', 'Hired', 'Rejected', 'Timeout', 'Offline', 'Discarded', 'SKIP'/g;
  assert.equal((stats.match(order) || []).length, 3, 'all three status-funnel order lists list Timeout and Offline');
  assert.match(stats, /const applied = advanced\('Applied', 'Timeout', 'Offline', 'Responded', 'Interview', 'Offer', 'Hired'\);/);
});
