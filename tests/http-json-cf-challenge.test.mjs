// CAR-286 / parent career-ops #7195 + #7368 — the transport tells a
// Cloudflare challenge from a rate limit, and never retries a verdict.
//
// Before the port, a non-2xx with `cf-mitigated: challenge` looked like any
// other error and went into the retry loop as a 429/503 would — but the client
// is being challenged, not throttled, and the same request is challenged again
// (seen live on Workday). And a blocked-address refusal (no HTTP status) fell
// through to the "network error" case and cost three attempts + ~1.7 s of
// backoff per blocked host per sweep.
//
// CI-isolated: every fetch goes through an injected fetchImpl — no network.
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  fetchJson,
  fetchText,
  fetchJsonWithRetry,
  fetchTextWithRetry,
  isCloudflareChallenge,
} from '../server/lib/http-json.mjs';

const challengePage = '<!DOCTYPE html><html><head><title>Just a moment...</title></head><body></body></html>';

function challengeResponse(status = 429) {
  return new Response(challengePage, {
    status,
    headers: { server: 'cloudflare', 'cf-mitigated': 'challenge', 'content-type': 'text/html' },
  });
}

// ───────────────────────── the flag on the error ─────────────────────────

test('fetchJson: a challenged 429 carries the header, names the challenge and stays an HTTP error', async () => {
  const fake = async () => challengeResponse(429);
  let err;
  try { await fetchJson(fake, 'https://x/api'); } catch (e) { err = e; }
  assert.ok(err, 'the challenge must still be an error');
  assert.equal(err.status, 429, 'existing .status preserved');
  assert.equal(err.retryAfter, null, 'existing .retryAfter preserved');
  assert.equal(err.cfMitigated, 'challenge', 'the header rides the error');
  assert.equal(isCloudflareChallenge(err), true);
  assert.match(err.message, /Cloudflare challenge, cf-mitigated: challenge/);
});

test('fetchText: a challenged 503 keeps .location/.retryAfter and gains .cfMitigated', async () => {
  const fake = async () => new Response('nope', {
    status: 503,
    headers: { 'cf-mitigated': 'challenge', 'retry-after': '5' },
  });
  let err;
  try { await fetchText(fake, 'https://x/feed'); } catch (e) { err = e; }
  assert.equal(err.status, 503);
  assert.equal(err.cfMitigated, 'challenge');
  assert.equal(err.retryAfter, '5');
  assert.equal(err.location, null);
});

test('a plain non-2xx without the header carries cfMitigated: null and an unchanged message', async () => {
  const fake = async () => new Response('slow down', { status: 429 });
  let err;
  try { await fetchJson(fake, 'https://x/api'); } catch (e) { err = e; }
  assert.equal(err.status, 429);
  assert.equal(err.cfMitigated, null);
  assert.equal(isCloudflareChallenge(err), false);
  assert.doesNotMatch(err.message, /Cloudflare/);
});

test('isCloudflareChallenge: the parent classification, ported verbatim', () => {
  assert.equal(isCloudflareChallenge({ cfMitigated: 'challenge' }), true);
  assert.equal(isCloudflareChallenge({ cfMitigated: 'CHALLENGE' }), true);
  assert.equal(isCloudflareChallenge({ status: 503, cfMitigated: 'challenge' }), true);
  assert.equal(isCloudflareChallenge({ cfMitigated: 'verified' }), false);
  assert.equal(isCloudflareChallenge({ cfMitigated: null }), false);
  assert.equal(isCloudflareChallenge({}), false);
  assert.equal(isCloudflareChallenge(null), false);
});

// ───────────────────────── the retry verdict (#7195) ─────────────────────

test('fetchJsonWithRetry: a challenged 429 is NOT retried', async () => {
  let calls = 0;
  const fake = async () => { calls += 1; return challengeResponse(429); };
  await assert.rejects(
    () => fetchJsonWithRetry(fake, 'https://x/api', { retries: 3, retryDelayMs: 0 }),
    (e) => isCloudflareChallenge(e),
  );
  assert.equal(calls, 1, `a challenge was retried (${calls} requests) — the same request is challenged again`);
});

test('fetchTextWithRetry: a challenged 503 is NOT retried either', async () => {
  let calls = 0;
  const fake = async () => { calls += 1; return challengeResponse(503); };
  await assert.rejects(
    () => fetchTextWithRetry(fake, 'https://x/feed', { retries: 2, retryDelayMs: 0 }),
    (e) => isCloudflareChallenge(e),
  );
  assert.equal(calls, 1);
});

test('a plain 429 with no cf-mitigated header is still retried (the control)', async () => {
  let calls = 0;
  const fake = async () => { calls += 1; return new Response('slow down', { status: 429 }); };
  await assert.rejects(() => fetchJsonWithRetry(fake, 'https://x/api', { retries: 2, retryDelayMs: 0 }), /HTTP 429/);
  assert.equal(calls, 3, 'a genuine rate limit keeps the retry budget');
});

// ───────────────────── the blocked-address verdict (#7368) ───────────────

test('fetchJsonWithRetry: a blocked-address verdict on the error itself is NOT retried', async () => {
  let calls = 0;
  const fake = async () => {
    calls += 1;
    throw Object.assign(new Error('Refusing to fetch x: resolves to non-public address 127.0.0.1'), {
      code: 'ECAREEROPS_BLOCKED_ADDRESS',
      ssrfRefused: true,
    });
  };
  await assert.rejects(() => fetchJsonWithRetry(fake, 'https://x/api', { retries: 2, retryDelayMs: 0 }));
  assert.equal(calls, 1, `the verdict was retried (${calls} attempts)`);
});

test('fetchJsonWithRetry: a blocked-address verdict wrapped as err.cause is NOT retried either', async () => {
  // The common shape when a guarded resolver's refusal is what the request
  // failed on: fetch rejects with its own error whose `cause` is the verdict.
  let calls = 0;
  const fake = async () => {
    calls += 1;
    throw Object.assign(new TypeError('fetch failed'), {
      cause: Object.assign(new Error('Refusing to fetch x: resolves to non-public address 169.254.169.254'), {
        code: 'ECAREEROPS_BLOCKED_ADDRESS',
      }),
    });
  };
  await assert.rejects(() => fetchJsonWithRetry(fake, 'https://x/api', { retries: 2, retryDelayMs: 0 }), TypeError);
  assert.equal(calls, 1, `the wrapped verdict was retried (${calls} attempts)`);
});

test('fetchTextWithRetry: a wrapped blocked-address verdict is NOT retried either', async () => {
  let calls = 0;
  const fake = async () => {
    calls += 1;
    throw Object.assign(new TypeError('fetch failed'), { cause: { code: 'ECAREEROPS_BLOCKED_ADDRESS' } });
  };
  await assert.rejects(() => fetchTextWithRetry(fake, 'https://x/feed', { retries: 2, retryDelayMs: 0 }), TypeError);
  assert.equal(calls, 1);
});

test('a genuine network error without the verdict is still retried (the control)', async () => {
  let calls = 0;
  const fake = async () => {
    calls += 1;
    if (calls === 1) throw Object.assign(new Error('socket hang up'), { code: 'ECONNRESET' });
    return { ok: true, json: async () => ({ ok: 1 }) };
  };
  assert.deepEqual(await fetchJsonWithRetry(fake, 'https://x/api', { retries: 2, retryDelayMs: 0 }), { ok: 1 });
  assert.equal(calls, 2);
});
