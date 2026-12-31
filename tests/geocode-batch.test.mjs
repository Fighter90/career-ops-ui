/**
 * CAR-381 — #/map geocoding batch route.
 *
 * The map used to fire one GET /api/geocode per distinct place+employer
 * (229+ requests on a real board open). POST /api/geocode/batch resolves all
 * items in one request through the same normalized-location cache, serialized
 * Nominatim queue and budget/backoff rules as the single GET (which stays for
 * compatibility).
 *
 * CI-isolated: temp CAREER_OPS_ROOT + cache file; NOMINATIM_URL points at a
 * refused loopback port and every search path injects fetchImpl / uses cached
 * entries, so no external host is reached.
 */
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';

let server; let baseUrl; let root; let cacheFile;
let geocode; let geocodeBatch; let normalizeLocation; let _resetGeocode; let MAX_BATCH_ITEMS;

const hit = (lat, lon, extra = {}) => ({
  ok: true, status: 200,
  headers: { get: () => null },
  json: async () => [{ lat: String(lat), lon: String(lon), place_rank: 16, addresstype: 'city', ...extra }],
});
const counting = (impl) => { const fn = (...a) => { fn.calls++; return impl(...a); }; fn.calls = 0; return fn; };

before(async () => {
  root = mkdtempSync(resolve(tmpdir(), 'geocode-batch-'));
  mkdirSync(resolve(root, 'data'), { recursive: true });
  writeFileSync(resolve(root, 'cv.md'), '# CV\n');
  cacheFile = resolve(root, 'cache', 'geocode.json');
  process.env.CAREER_OPS_ROOT = root;
  process.env.NOMINATIM_URL = 'http://127.0.0.1:1';
  process.env.NOMINATIM_GAP_MS = '20';
  ({
    geocode, geocodeBatch, normalizeLocation, _resetGeocode, MAX_BATCH_ITEMS,
  } = await import('../server/lib/routes/geocode.mjs'));
  const { createApp } = await import('../server/index.mjs');
  const app = createApp();
  await new Promise((r) => { server = app.listen(0, '127.0.0.1', () => { baseUrl = `http://127.0.0.1:${server.address().port}`; r(); }); });
});

beforeEach(() => {
  for (const k of ['GEOCODE_BUDGET', 'GEOCODE_BUDGET_WINDOW_MS', 'GEOCODE_BATCH_WAIT_MS', 'GEOCODE_CACHE_MAX']) delete process.env[k];
  rmSync(cacheFile, { force: true });
  _resetGeocode(null, cacheFile);
});

after(() => {
  delete process.env.CAREER_OPS_ROOT;
  delete process.env.NOMINATIM_URL;
  delete process.env.NOMINATIM_GAP_MS;
  return new Promise((r) => server.close(r));
});

const postBatch = async (body) => fetch(`${baseUrl}/api/geocode/batch`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
});

test('batch validation: shape, item types, query length, max size; empty list is 200', async () => {
  assert.equal((await postBatch({})).status, 400);
  assert.deepEqual(await (await postBatch({})).json(), { error: 'items must be an array' });
  assert.equal((await postBatch({ items: 'nope' })).status, 400);
  assert.equal((await postBatch({ items: [{ q: 42 }] })).status, 400);
  assert.equal((await postBatch({ items: [null] })).status, 400);
  assert.equal((await postBatch({ items: [[]] })).status, 400);
  const longQ = await postBatch({ items: [{ q: 'x'.repeat(2001) }] });
  assert.equal(longQ.status, 400);
  assert.deepEqual(await longQ.json(), { error: 'q too long' });
  const badCompany = await postBatch({ items: [{ q: 'Berlin', company: 7 }] });
  assert.equal(badCompany.status, 400);
  assert.deepEqual(await badCompany.json(), { error: 'company must be a string' });
  const tooMany = await postBatch({ items: Array.from({ length: MAX_BATCH_ITEMS + 1 }, () => ({ q: 'Berlin' })) });
  assert.equal(tooMany.status, 400);
  assert.deepEqual(await tooMany.json(), { error: 'too many items', max: MAX_BATCH_ITEMS });
  const empty = await postBatch({ items: [] });
  assert.equal(empty.status, 200);
  assert.deepEqual(await empty.json(), { results: [] });
});

test('batch: cached entries answer in one request by normalized location and company key', async () => {
  _resetGeocode({
    berlin: { lat: 52.52, lon: 13.4, rank: 16, at: 'city' },
    'co:zeiss|berlin': { lat: 52.53, lon: 13.42 },
    nowhere: { lat: null, lon: null, rank: 0, at: '' },
  }, cacheFile);
  const res = await postBatch({
    items: [
      { q: 'Berlin' },
      { q: 'Berlin (Remote)' },
      { q: 'Berlin Office', company: 'ZEISS Group' },
      { q: 'Nowhere' },
      { q: 'Remote' },
    ],
  });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), {
    results: [
      { lat: 52.52, lon: 13.4, exact: false },
      { lat: 52.52, lon: 13.4, exact: false },
      { lat: 52.53, lon: 13.42, exact: true },
      { lat: null, lon: null, exact: false },
      { lat: null, lon: null, exact: false },
    ],
  });
  // The single GET route keeps working against the same cache.
  const single = await fetch(`${baseUrl}/api/geocode?q=${encodeURIComponent('Berlin')}`);
  assert.deepEqual(await single.json(), { lat: 52.52, lon: 13.4, exact: false });
});

test('batch: 229 distinct cached places resolve in one POST (no per-place GETs)', async () => {
  const seed = {};
  const items = [];
  for (let i = 0; i < 229; i++) {
    seed[`city-${i}`] = { lat: 50 + i / 100, lon: 10 + i / 100, rank: 16, at: 'city' };
    items.push({ q: `City-${i}` });
  }
  _resetGeocode(seed, cacheFile);
  const res = await postBatch({ items });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.results.length, 229);
  assert.deepEqual(body.results[0], { lat: 50, lon: 10, exact: false });
  assert.deepEqual(body.results[228], { lat: 52.28, lon: 12.28, exact: false });
});

test('geocodeBatch: normalized duplicates fetch once and reuse the cache; provider failure is per item', async () => {
  _resetGeocode({}, cacheFile);
  const f = counting(() => hit(53.8, -1.55));
  const out = await geocodeBatch([{ q: 'Leeds' }, { q: 'Leeds Office' }, { q: 'Leeds' }], { fetch: f, waitMs: 5000 });
  assert.equal(f.calls, 1, 'all three normalize to the same cache key');
  assert.deepEqual(out.results, [
    { lat: 53.8, lon: -1.55, exact: false },
    { lat: 53.8, lon: -1.55, exact: false },
    { lat: 53.8, lon: -1.55, exact: false },
  ]);
  assert.equal(out.retryAfter, undefined);

  const failing = counting(() => { throw new Error('upstream down'); });
  const down = await geocodeBatch([{ q: 'Downplace' }], { fetch: failing, waitMs: 5000 });
  assert.deepEqual(down.results, [
    { lat: null, lon: null, exact: false, error: 'geocoder unavailable' },
  ]);
});

test('geocodeBatch: deadline bounds uncached work and peek answers cached later items', async () => {
  _resetGeocode({}, cacheFile);
  const f = counting(() => hit(53.8, -1.55));
  // waitMs 0: item 0 runs (and caches leeds), item 1 (Leeds Office → same key)
  // answers from peek, item 2 (Paris) stays pending with retryAfter 1.
  const first = await geocodeBatch([{ q: 'Leeds' }, { q: 'Leeds Office' }, { q: 'Paris' }], { fetch: f, waitMs: 0 });
  assert.equal(f.calls, 1);
  assert.deepEqual(first.results[0], { lat: 53.8, lon: -1.55, exact: false });
  assert.deepEqual(first.results[1], { lat: 53.8, lon: -1.55, exact: false }, 'peek resolves cached hits after the deadline');
  assert.deepEqual(first.results[2], {
    lat: null, lon: null, exact: false, pending: true, retryAfter: 1,
  });
  assert.equal(first.retryAfter, 1);

  const second = await geocodeBatch([{ q: 'Paris' }], { fetch: counting(() => hit(48.85, 2.35)), waitMs: 5000 });
  assert.deepEqual(second.results, [{ lat: 48.85, lon: 2.35, exact: false }]);
  assert.equal(second.retryAfter, undefined);
});

test('geocodeBatch: post-deadline peek handles cached misses, non-places and stale entries', async () => {
  _resetGeocode({
    leeds: { lat: 53.8, lon: -1.55, rank: 16, at: 'city' },
    nowhere: { lat: null, lon: null, rank: 0, at: '' },
    oldplace: { lat: 1.5, lon: 2.5 },                       // pre-rank → stale
    'co:closed|leeds': { lat: null, lon: null },
  }, cacheFile);
  const f = counting(() => { throw new Error('network used'); });
  // item 0 runs (cached leeds); the rest hit peek after the zero deadline.
  const out = await geocodeBatch([
    { q: 'Leeds' },
    { q: 'Nowhere' },
    { q: 'Remote' },
    { q: 'Oldplace' },
    { q: 'Leeds', company: 'Closed Co' },
  ], { fetch: f, waitMs: 0 });
  assert.equal(f.calls, 0);
  assert.deepEqual(out.results[0], { lat: 53.8, lon: -1.55, exact: false });
  assert.deepEqual(out.results[1], { lat: null, lon: null, exact: false }, 'cached miss is final');
  assert.deepEqual(out.results[2], { lat: null, lon: null, exact: false }, 'non-place needs no provider');
  assert.equal(out.results[3].pending, true, 'stale cache entries are not treated as answers');
  assert.deepEqual(out.results[4], { lat: 53.8, lon: -1.55, exact: false },
    'a cached company miss still answers with the place');

  // A cached exact company hit takes the peek firm-hit branch.
  _resetGeocode({
    leeds: { lat: 53.8, lon: -1.55, rank: 16, at: 'city' },
    'co:acme|leeds': { lat: 53.81, lon: -1.54 },
  }, cacheFile);
  const exact = await geocodeBatch([
    { q: 'Leeds' },
    { q: 'Leeds Office', company: 'Acme GmbH' },
  ], { fetch: f, waitMs: 0 });
  assert.deepEqual(exact.results[1], { lat: 53.81, lon: -1.54, exact: true });
});

test('geocodeBatch: peek stays pending for a cached place whose company key is not cached yet', async () => {
  _resetGeocode({
    leeds: { lat: 53.8, lon: -1.55, rank: 16, at: 'city' },
    berlin: { lat: 52.52, lon: 13.4, rank: 16, at: 'city' },
  }, cacheFile);
  const f = counting(() => hit(52.53, 13.42, { category: 'office', type: 'yes' }));
  const out = await geocodeBatch([
    { q: 'Leeds' },
    { q: 'Berlin Office', company: 'ZEISS Group' },
  ], { fetch: f, waitMs: 0 });
  assert.equal(f.calls, 0);
  assert.deepEqual(out.results[0], { lat: 53.8, lon: -1.55, exact: false });
  assert.deepEqual(out.results[1], { lat: null, lon: null, exact: false, pending: true, retryAfter: 1 },
    'deadline peek refuses a partial company answer');

  const retry = await geocodeBatch([{ q: 'Berlin Office', company: 'ZEISS Group' }], { fetch: f, waitMs: 5000 });
  assert.equal(f.calls, 1, 'place cached → only the employer lookup hit the provider');
  assert.deepEqual(retry.results[0], { lat: 52.53, lon: 13.42, exact: true });
});

test('batch budget: all-blocked answers 503 + Retry-After; partly cached answers 200 with pending item', async () => {
  process.env.GEOCODE_BUDGET = '1';
  process.env.GEOCODE_BUDGET_WINDOW_MS = '3600000';
  _resetGeocode({ berlin: { lat: 52.52, lon: 13.4, rank: 16, at: 'city' } }, cacheFile);
  await assert.rejects(
    geocode('Eats', { fetch: async () => ({ ok: false, status: 500, headers: { get: () => null } }) }),
    /nominatim 500/,
  );

  const partial = await postBatch({ items: [{ q: 'Berlin' }, { q: 'Munich' }] });
  assert.equal(partial.status, 200, 'a cached answer keeps the batch a 200');
  const pbody = await partial.json();
  assert.deepEqual(pbody.results[0], { lat: 52.52, lon: 13.4, exact: false });
  assert.equal(pbody.results[1].pending, true);
  assert.equal(pbody.results[1].error, 'geocode budget exhausted');
  assert.ok(Number.isInteger(pbody.results[1].retryAfter) && pbody.results[1].retryAfter >= 1);
  assert.equal(pbody.retryAfter, pbody.results[1].retryAfter);

  const allBlocked = await postBatch({ items: [{ q: 'Munich' }] });
  assert.equal(allBlocked.status, 503);
  const retryHeader = Number(allBlocked.headers.get('retry-after'));
  const body = await allBlocked.json();
  assert.equal(body.error, 'geocode budget exhausted');
  assert.equal(body.retryAfter, retryHeader);
  assert.ok(Number.isInteger(retryHeader) && retryHeader >= 1);
  assert.equal(body.results[0].pending, true);
});

test('batch backoff: a Nominatim 429 arms the same 503 Retry-After as the single GET', async () => {
  _resetGeocode({}, cacheFile);
  await assert.rejects(
    geocode('Limited', { fetch: async () => ({ ok: false, status: 429, headers: { get: () => null } }) }),
    /nominatim 429/,
  );
  const res = await postBatch({ items: [{ q: 'Berlin' }] });
  assert.equal(res.status, 503);
  const body = await res.json();
  assert.equal(body.error, 'nominatim backoff');
  assert.equal(body.results[0].error, 'nominatim backoff');
  assert.equal(body.results[0].pending, true);
  assert.ok(Number(res.headers.get('retry-after')) >= 1);
  assert.equal(body.retryAfter, Number(res.headers.get('retry-after')));
});

test('normalizeLocation sanity: the batch cache key is the normalized location', () => {
  assert.equal(normalizeLocation('Berlin, Germany (Remote)'), 'berlin, germany');
  assert.equal(normalizeLocation('Berlin Office'), 'berlin');
});
