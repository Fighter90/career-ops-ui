/**
 * CAR-433 (map part) — the #/map view must render/fit its initial state even
 * when there are no geocode groups (every point fixed via commute lat/lon, or
 * no places at all), must not refit later geocode ticks after the initial fit
 * or after the user interacted (zoom control, keyboard, pinch), and must fold
 * tracker status aliases through GET /api/tracker/stages (CAR-434, map part).
 *
 * map.js is a classic script whose route handler needs a real DOM + Leaflet,
 * so the route invariants are pinned at source level (the established pattern
 * for map view tests) while the alias lookup itself runs in a small vm.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MAP = readFileSync(resolve(ROOT, 'public/js/views/map.js'), 'utf8');
const TS_SRC = readFileSync(resolve(ROOT, 'public/js/lib/tracker-stages.js'), 'utf8');

test('CAR-433: initial render/update runs before geocode groups and fit runs when none pending', () => {
  const beforeGroups = MAP.slice(
    MAP.indexOf('sheetObs.observe(sheet)'),
    MAP.indexOf('const groups = [...byKey.values()];'),
  );
  assert.match(beforeGroups, /render\(\);/, 'initial render() runs before the geocode loop');
  assert.match(beforeGroups, /update\(\);/, 'initial update() runs before the geocode loop');

  const afterTick = MAP.slice(MAP.indexOf('await tick();'));
  assert.ok(afterTick.length > 0, 'the initial tick await exists');
  assert.match(afterTick, /if \(!pending\.length\) fit\(\);/,
    'an empty geocode queue still fits the fixed/no-place map after the initial tick');
});

test('CAR-433: fit() auto-fits once and respects user interaction; zoom controls/keyboard/pinch count', () => {
  assert.match(MAP, /let fitted = false;/, 'tracks whether the initial auto-fit happened');
  assert.match(MAP, /if \(fitted && !force\) return;/, 'auto-fit does not run again after the initial fit');
  assert.match(MAP, /let autoFitting = false;/, 'programmatic fitBounds is distinguished from user zoom');
  assert.match(MAP, /map\.on\('zoomstart', markUserMoved\);|map\.on\('zoomstart', \(\) => \{/,
    'zoom start (controls, keyboard, pinch, double-click) marks user interaction');
  assert.match(MAP, /mapEl\.addEventListener\('wheel', markUserMoved|mapEl\.addEventListener\('wheel', \(\) => \{/,
    'wheel zoom stays a user interaction');
  assert.match(MAP, /fitted = true;[\s\S]{0,160}autoFitting = true;[\s\S]{0,160}map\.fitBounds\(/,
    'fit() marks fitted and suppresses its own zoomstart before fitBounds');
  assert.match(MAP, /fitBtn\.addEventListener\('click', \(\) => \{ fit\(true\);/,
    'the explicit Fit results button still forces a refit');
});

test('CAR-434 (map): statusLabel folds server aliases loaded fail-soft in parallel', () => {
  assert.match(MAP, /let stageAliases = \{\};/);
  assert.match(MAP, /API\.get\('\/api\/tracker\/stages'\)\.catch\(\(\) => null\)/,
    'stages are loaded fail-soft alongside the other initial requests');
  assert.match(MAP, /stageAliases = \(stages && stages\.aliases\) \|\| \{\};/,
    'the server alias map is captured for the status label lookup');
  assert.match(MAP, /window\.TrackerStages\.statusLabel\(s, t, stageAliases\)/,
    'map statusLabel passes aliases to TrackerStages.statusLabel');
  assert.match(MAP, /statusLabel\(r\.status\)/,
    'tracker tooltip lines go through the shared label helper');

  // Behaviour check of the helper the map delegates to: an alias like
  // 'aplicado' folds to Applied and renders the localized label.
  const ctx = vm.createContext({ window: {} });
  vm.runInContext(TS_SRC, ctx);
  const TS = ctx.window.TrackerStages;
  const t = (key, fallback) => (key === 'track.status.applied' ? 'Отправлена' : fallback);
  assert.equal(TS.statusLabel('aplicado', t, { aplicado: 'Applied' }), 'Отправлена');
});
