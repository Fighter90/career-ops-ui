/**
 * Greenhouse board-list rate limits (parent #8340).
 *
 * boards-api.greenhouse.io serves every board from one host and answers both
 * 429 and (under load) 403. Board-list calls retry those refusals through the
 * shared retry helper with a board-list-only policy that treats a non-challenge
 * 403 as retryable; every other 403 stays permanent. Exhausted refusals carry
 * `rateLimited` for the sweep summary. CI-isolated: injected fetchImpl + sleep.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fetchGreenhouse } from '../server/lib/sources/greenhouse.mjs';

const API = 'https://boards-api.greenhouse.io/v1/boards/acme/jobs';
const BOARD = {
  jobs: [{ id: 1, title: 'Platform Engineer', absolute_url: 'https://job-boards.greenhouse.io/acme/jobs/1', location: { name: 'Berlin' } }],
};

const okRes = (body) => new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
const httpError = (status, extra = {}) => Object.assign(new Error(`HTTP ${status}`), { status, ...extra });

function fetchReturning(steps) {
  const remaining = [...steps];
  const calls = [];
  const sleeps = [];
  const fetchImpl = async (url) => {
    calls.push(String(url));
    if (remaining.length === 0) throw new Error('unexpected extra fetch');
    const next = remaining.shift();
    if (next instanceof Error) throw next;
    return next;
  };
  return { fetchImpl, calls, sleeps, sleep: async (ms) => { sleeps.push(ms); } };
}

test('fetchGreenhouse: retries a board-list 429, honours Retry-After, and reaches the board', async () => {
  const { fetchImpl, calls, sleeps, sleep } = fetchReturning([
    httpError(429, { retryAfter: '1' }),
    okRes(BOARD),
  ]);

  const rows = await fetchGreenhouse(API, { fetchImpl, sleep });

  assert.equal(calls.length, 2);
  assert.deepEqual(sleeps, [1000]);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].title, 'Platform Engineer');
});

test('fetchGreenhouse: retries a rate-limit 403 on the content=true board list', async () => {
  const { fetchImpl, calls, sleep } = fetchReturning([
    httpError(403),
    okRes(BOARD),
  ]);

  const rows = await fetchGreenhouse(API, { fetchImpl, sleep });

  assert.equal(calls.length, 2);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].title, 'Platform Engineer');
});

test('fetchGreenhouse: oversized-board fallback retries a 429 on the plain board list', async () => {
  const tooLarge = Object.assign(new Error('HTTP body exceeded maxBytes'), { code: 'response_too_large' });
  const { fetchImpl, calls, sleep } = fetchReturning([
    tooLarge,
    httpError(429, { retryAfter: '1' }),
    okRes(BOARD),
  ]);

  const rows = await fetchGreenhouse(API, { fetchImpl, sleep });

  assert.equal(calls.length, 3);
  assert.equal(new URL(calls[0]).searchParams.get('content'), 'true');
  assert.equal(new URL(calls[1]).searchParams.get('content'), null);
  assert.equal(new URL(calls[2]).searchParams.get('content'), null);
  assert.equal(rows.length, 1);
});

test('fetchGreenhouse: an exhausted rate-limit refusal is marked rateLimited with its attempt count', async () => {
  const { fetchImpl, calls, sleep } = fetchReturning([
    httpError(403),
    httpError(403),
    httpError(403),
  ]);

  await assert.rejects(
    () => fetchGreenhouse(API, { fetchImpl, sleep }),
    (err) => err.status === 403 && err.rateLimited === true && err.attempts === 3 && /Greenhouse/.test(err.message),
  );
  assert.equal(calls.length, 3);
});

test('fetchGreenhouse: a Cloudflare-challenge 403 is neither retried nor marked rateLimited', async () => {
  const { fetchImpl, calls, sleep } = fetchReturning([
    new Response('{}', { status: 403, headers: { 'cf-mitigated': 'challenge' } }),
  ]);

  await assert.rejects(
    () => fetchGreenhouse(API, { fetchImpl, sleep }),
    (err) => err.status === 403 && err.cfMitigated === 'challenge' && !err.rateLimited,
  );
  assert.equal(calls.length, 1, 'a challenge is deterministic — one attempt only');
});

test('fetchGreenhouse: a permanent board-list 404 fails on the first attempt and is not marked rateLimited', async () => {
  const { fetchImpl, calls, sleep } = fetchReturning([httpError(404)]);

  await assert.rejects(
    () => fetchGreenhouse(API, { fetchImpl, sleep }),
    (err) => err.status === 404 && !err.rateLimited && err.attempts === 1,
  );
  assert.equal(calls.length, 1);
});

test('fetchGreenhouse: a 403 on a detail fetch stays permanent — the board-list policy does not leak', async () => {
  const tooLarge = Object.assign(new Error('HTTP body exceeded maxBytes'), { code: 'response_too_large' });
  const calls = [];
  const fetchImpl = async (url) => {
    const u = new URL(String(url));
    calls.push(u.href);
    if (u.searchParams.get('content') === 'true') throw tooLarge;
    if (/\/jobs\/\d+$/.test(u.pathname)) return new Response('{}', { status: 403 });
    return okRes(BOARD);
  };
  const oe = console.error;
  const ow = console.warn;
  console.error = () => {};
  console.warn = () => {};
  try {
    const rows = await fetchGreenhouse(API, {
      fetchImpl,
      sleep: async () => {},
      company: { name: 'Acme', greenhouse: { fetchDetails: true } },
      titleWanted: () => true,
    });
    assert.equal(rows.length, 1);
    assert.equal(rows[0].description, '', 'detail enrichment stays best-effort after the permanent 403');
  } finally {
    console.error = oe;
    console.warn = ow;
  }
  const bareListCalls = calls.filter((c) => {
    const u = new URL(c);
    return !u.searchParams.has('content') && !/\/jobs\/\d+$/.test(u.pathname);
  });
  assert.equal(bareListCalls.length, 1, 'the bare board list is fetched before details');
  const detailCalls = calls.filter((c) => /\/jobs\/\d+$/.test(new URL(c).pathname));
  assert.equal(detailCalls.length, 1, 'a 403 detail is attempted once, never retried');
});
