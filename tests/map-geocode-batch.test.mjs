/**
 * CAR-381 — #/map uses the batched geocode contract, not one GET per place.
 *
 * Source-static guard: the client must call POST /api/geocode/batch with all
 * distinct groups in one round, retry deferred items via their retryAfter
 * instead of dropping them, and keep the single GET only as a server-side
 * compatibility route.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MAX_BATCH_ITEMS } from '../server/lib/routes/geocode.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MAP = readFileSync(resolve(ROOT, 'public/js/views/map.js'), 'utf8');
const GEOCODE_ROUTE = readFileSync(resolve(ROOT, 'server/lib/routes/geocode.mjs'), 'utf8');

test('client: map posts one batch instead of per-place GET /api/geocode requests', () => {
  assert.match(MAP, /API\.post\('\/api\/geocode\/batch', \{ items \}\)/, 'map.js calls the batch endpoint');
  assert.doesNotMatch(MAP, /API\.get\('\/api\/geocode\?/, 'the old per-place GET loop is gone');
  assert.match(MAP, /const BATCH_MAX = 500;/, 'client chunks at the server batch ceiling');
  assert.equal(MAX_BATCH_ITEMS, 500);
});

test('client: deferred batch items are retried on their own retryAfter timer', () => {
  assert.match(MAP, /pos && pos\.pending/, 'pending entries are handled explicitly');
  assert.match(MAP, /Math\.max\(1, retryAfter\) \* 1000/, 'pending entries schedule a retry after retryAfter seconds');
  assert.match(MAP, /err\.data && Array\.isArray\(err\.data\.results\)/, 'a 503 batch with per-item results still schedules retries');
  assert.match(MAP, /setTimeout\(\(\) => \{ retryTimer = null; tick\(\)\.catch/, 'only still-pending groups are re-sent');
  assert.match(MAP, /err\.status === 429/, 'a 429 from the route rate limiter is retried after Retry-After');
  assert.match(MAP, /if \(myGen !== gen\) return;/, 'a stale view generation stops retries');
});

test('server: batch route is rate-limited and the single GET stays compatible', () => {
  assert.match(GEOCODE_ROUTE, /app\.get\('\/api\/geocode', async \(req, res\) => \{/);
  assert.match(GEOCODE_ROUTE, /app\.post\('\/api\/geocode\/batch', writeRateLimit\(\), async \(req, res\) => \{/);
  assert.match(GEOCODE_ROUTE, /export async function geocodeBatch\(items, deps = \{\}\)/);
  assert.match(GEOCODE_ROUTE, /function peekGeocode\(q, company = ''\)/);
});
