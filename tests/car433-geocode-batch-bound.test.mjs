/**
 * CAR-433 — POST /api/geocode/batch must bound the time it spends waiting on
 * geocode work by waitMs, including the FIRST item and the shared serialized
 * queue. Before this, item 0 always awaited geocode() (up to the 10 s fetch
 * timeout, plus any queued backlog), so a slow first item held the whole
 * batch response past the budget.
 *
 * CI-isolated: temp cache file, injected fetchImpl, no network.
 */
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

let geocode;
let geocodeBatch;
let _resetGeocode;
let file;
let cacheDir;
const prevNominatimUrl = process.env.NOMINATIM_URL;
const prevNominatimGap = process.env.NOMINATIM_GAP_MS;

const hit = (lat, lon) => ({
  ok: true,
  status: 200,
  headers: { get: () => null },
  json: async () => [{ lat: String(lat), lon: String(lon), place_rank: 16, addresstype: 'city' }],
});

before(async () => {
  cacheDir = mkdtempSync(join(tmpdir(), 'geocode-bound-'));
  file = join(cacheDir, 'geocode.json');
  process.env.NOMINATIM_URL = 'http://127.0.0.1:1';
  process.env.NOMINATIM_GAP_MS = '0';
  ({ geocode, geocodeBatch, _resetGeocode } = await import('../server/lib/routes/geocode.mjs'));
});

after(() => {
  if (typeof _resetGeocode === 'function') _resetGeocode(null, file);
  if (cacheDir) { try { rmSync(cacheDir, { recursive: true, force: true }); } catch { /* already gone */ } }
  if (prevNominatimUrl === undefined) delete process.env.NOMINATIM_URL;
  else process.env.NOMINATIM_URL = prevNominatimUrl;
  if (prevNominatimGap === undefined) delete process.env.NOMINATIM_GAP_MS;
  else process.env.NOMINATIM_GAP_MS = prevNominatimGap;
});

beforeEach(() => {
  for (const k of ['GEOCODE_BUDGET', 'GEOCODE_BUDGET_WINDOW_MS', 'GEOCODE_BATCH_WAIT_MS', 'GEOCODE_CACHE_MAX']) {
    delete process.env[k];
  }
  _resetGeocode(null, file);
});

test('CAR-433: a slow first item returns pending instead of holding the response past waitMs', async () => {
  let release;
  const slow = () => new Promise((resolve) => { release = () => resolve(hit(53.8, -1.55)); });
  const started = Date.now();
  const out = await geocodeBatch([{ q: 'Leeds' }], { fetch: slow, waitMs: 40 });
  const elapsed = Date.now() - started;
  assert.ok(elapsed < 500, `batch returned after ${elapsed}ms — first item must be bounded by waitMs`);
  assert.ok(elapsed >= 30, `batch returned in ${elapsed}ms — waitMs race should wait for the budget`);
  assert.deepEqual(out.results, [{ lat: null, lon: null, exact: false, pending: true, retryAfter: 1 }]);
  assert.equal(out.retryAfter, 1);
  // Let the background lookup finish so it cannot bleed into another test.
  release();
  await new Promise((r) => setTimeout(r, 20));
});

test('CAR-433: waiting in the shared geocode queue is bounded by waitMs too', async () => {
  let releaseBacklog;
  const slowBacklog = () => new Promise((resolve) => {
    releaseBacklog = () => resolve(hit(50, 8));
  });
  // Occupy the module-level serialized queue with a slow lookup.
  const backlog = geocode('Backlogplace', { fetch: slowBacklog });
  await new Promise((r) => setTimeout(r, 10));

  const started = Date.now();
  const out = await geocodeBatch([{ q: 'Berlin' }], {
    fetch: async () => hit(52.52, 13.4),
    waitMs: 40,
  });
  const elapsed = Date.now() - started;
  assert.ok(elapsed < 500, `queued batch returned after ${elapsed}ms — queue wait must be bounded by waitMs`);
  assert.deepEqual(out.results, [{ lat: null, lon: null, exact: false, pending: true, retryAfter: 1 }]);
  releaseBacklog();
  await backlog.catch(() => {});
  await new Promise((r) => setTimeout(r, 20));
});
