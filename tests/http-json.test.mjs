/**
 * Tests for the shared JSON-over-fetch helper + abort-aware delay
 * (v1.75.1 robustness polish on the v1.75.0 config-driven sources).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  fetchJson, fetchText, fetchJsonWithRetry, fetchTextWithRetry, delay, BROWSER_LIKE_USER_AGENT,
  parseRetryAfterMs, computeRetryDelayMs, JITTER_MS, isCloudflareChallenge, cfMitigatedChallenge,
  labeledHttpError, fetchTextFollowSameHost,
} from '../server/lib/http-json.mjs';

test('BROWSER_LIKE_USER_AGENT is a current Chrome build (parent-parity, v1.178.0)', () => {
  // WAF/bot gates challenge a stale Chrome version; keep it near the parent's
  // user-agent.mjs (bumped 131 → 151). Guards against silent drift back down.
  const m = BROWSER_LIKE_USER_AGENT.match(/Chrome\/(\d+)\./);
  assert.ok(m, 'UA must carry a Chrome/<major> token');
  assert.ok(Number(m[1]) >= 151, `Chrome major must be >= 151 (was ${m[1]})`);
});

test('fetchJson: returns parsed JSON on 2xx', async () => {
  const fake = async () => ({ ok: true, json: async () => ({ a: 1 }) });
  assert.deepEqual(await fetchJson(fake, 'https://x/api'), { a: 1 });
});

test('fetchJson: throws with .status on non-ok', async () => {
  const fake = async () => ({ ok: false, status: 503 });
  await assert.rejects(() => fetchJson(fake, 'https://x/api'), (e) => e.status === 503 && /503/.test(e.message));
});

test('fetchJson: non-JSON 2xx surfaces a descriptive error, not a bare SyntaxError', async () => {
  const fake = async () => ({ ok: true, json: async () => { throw new SyntaxError('Unexpected token <'); } });
  await assert.rejects(
    () => fetchJson(fake, 'https://x/api'),
    (e) => /non-JSON 2xx response from https:\/\/x\/api/.test(e.message),
  );
});

test('fetchJson: forwards method/body/headers/redirect to fetchImpl', async () => {
  let seen;
  const fake = async (url, opts) => { seen = { url, opts }; return { ok: true, json: async () => ({}) }; };
  await fetchJson(fake, 'https://x/api', { method: 'POST', body: '{}', headers: { a: 'b' } });
  assert.equal(seen.opts.method, 'POST');
  assert.equal(seen.opts.body, '{}');
  assert.equal(seen.opts.redirect, 'error');
  assert.equal(seen.opts.headers.a, 'b');
});

test('delay: resolves after the timeout when not aborted', async () => {
  const t0 = process.hrtime.bigint();
  await delay(20);
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  assert.ok(ms >= 15, `expected ≥~20ms, got ${ms}`);
});

test('delay: resolves immediately when the signal is already aborted', async () => {
  const ctrl = new AbortController();
  ctrl.abort();
  const t0 = process.hrtime.bigint();
  await delay(5000, ctrl.signal); // would hang the test if it actually waited
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  assert.ok(ms < 100, `expected immediate, got ${ms}`);
});

test('delay: resolves promptly when aborted mid-wait', async () => {
  const ctrl = new AbortController();
  const t0 = process.hrtime.bigint();
  const p = delay(5000, ctrl.signal);
  setTimeout(() => ctrl.abort(), 10);
  await p;
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  assert.ok(ms < 500, `expected to unblock on abort, got ${ms}`);
});

test('delay: zero/negative ms is a no-op', async () => {
  await delay(0);
  await delay(-5);
});

// --- fetchJsonWithRetry (parent #2506 — transient-failure retry) ------------

test('fetchJsonWithRetry: returns immediately on first success (no retries used)', async () => {
  let calls = 0;
  const fake = async () => { calls += 1; return { ok: true, json: async () => ({ a: 1 }) }; };
  assert.deepEqual(await fetchJsonWithRetry(fake, 'https://x/api', { retryDelayMs: 0 }), { a: 1 });
  assert.equal(calls, 1);
});

test('fetchJsonWithRetry: retries a transient 503 then succeeds', async () => {
  let calls = 0;
  const fake = async () => {
    calls += 1;
    return calls === 1 ? { ok: false, status: 503 } : { ok: true, json: async () => ({ ok: 1 }) };
  };
  assert.deepEqual(await fetchJsonWithRetry(fake, 'https://x/api', { retries: 2, retryDelayMs: 0 }), { ok: 1 });
  assert.equal(calls, 2);
});

test('fetchJsonWithRetry: retries a network error (no .status) then succeeds', async () => {
  let calls = 0;
  const fake = async () => {
    calls += 1;
    if (calls === 1) throw new Error('ECONNRESET'); // transient, no HTTP status
    return { ok: true, json: async () => ({ ok: 1 }) };
  };
  assert.deepEqual(await fetchJsonWithRetry(fake, 'https://x/api', { retries: 2, retryDelayMs: 0 }), { ok: 1 });
  assert.equal(calls, 2);
});

test('fetchJsonWithRetry: does NOT retry a permanent 404 — throws on the first attempt', async () => {
  let calls = 0;
  const fake = async () => { calls += 1; return { ok: false, status: 404 }; };
  await assert.rejects(() => fetchJsonWithRetry(fake, 'https://x/api', { retries: 3, retryDelayMs: 0 }), /HTTP 404/);
  assert.equal(calls, 1);
});

test('fetchJsonWithRetry: does NOT retry a refused redirect (deterministic, #2657)', async () => {
  let calls = 0;
  const fake = async () => {
    calls += 1;
    // shape undici throws for `fetch(url, { redirect: 'error' })` meeting a 3xx
    const err = new TypeError('fetch failed');
    err.cause = new Error('unexpected redirect');
    throw err;
  };
  await assert.rejects(() => fetchJsonWithRetry(fake, 'https://x/api', { retries: 3, retryDelayMs: 0 }), TypeError);
  assert.equal(calls, 1); // refused redirect is non-retryable — one attempt only
});

test('fetchJsonWithRetry: a plain network TypeError (no redirect cause) is still retried', async () => {
  let calls = 0;
  const fake = async () => {
    calls += 1;
    if (calls === 1) throw new TypeError('network error'); // no .cause → transient
    return { ok: true, json: async () => ({ ok: 1 }) };
  };
  assert.deepEqual(await fetchJsonWithRetry(fake, 'https://x/api', { retries: 2, retryDelayMs: 0 }), { ok: 1 });
  assert.equal(calls, 2);
});

test('fetchJsonWithRetry: propagates the last error after exhausting retries', async () => {
  let calls = 0;
  const fake = async () => { calls += 1; return { ok: false, status: 502 }; };
  await assert.rejects(() => fetchJsonWithRetry(fake, 'https://x/api', { retries: 2, retryDelayMs: 0 }), /HTTP 502/);
  assert.equal(calls, 3); // initial + 2 retries
});

test('fetchJsonWithRetry: stops retrying once the signal is aborted', async () => {
  const ctrl = new AbortController();
  let calls = 0;
  const fake = async () => { calls += 1; ctrl.abort(); return { ok: false, status: 500 }; };
  await assert.rejects(() => fetchJsonWithRetry(fake, 'https://x/api', { retries: 3, retryDelayMs: 0, signal: ctrl.signal }), /HTTP 500/);
  assert.equal(calls, 1); // aborted after the first attempt — no further tries
});

// --- Retry-After honouring + exponential backoff + jitter (v1.198.0) ---------

test('fetchJson: attaches .retryAfter from the header on a non-ok response', async () => {
  const fake = async () => ({ ok: false, status: 429, headers: { get: (h) => (h === 'retry-after' ? '3' : null) } });
  await assert.rejects(() => fetchJson(fake, 'https://x/api'), (e) => e.status === 429 && e.retryAfter === '3');
});

test('fetchJson: .retryAfter is null when the header (or the headers stub) is absent', async () => {
  const fake = async () => ({ ok: false, status: 500 });
  await assert.rejects(() => fetchJson(fake, 'https://x/api'), (e) => e.retryAfter === null);
});

test('parseRetryAfterMs: delta-seconds → ms, HTTP-date → ms, junk/empty/negative → null', () => {
  assert.equal(parseRetryAfterMs('3'), 3000);
  assert.equal(parseRetryAfterMs('0'), 0);
  assert.equal(parseRetryAfterMs(''), null);
  assert.equal(parseRetryAfterMs(null), null);
  assert.equal(parseRetryAfterMs('not-a-date'), null);
  const future = new Date(Date.now() + 10_000).toUTCString();
  const ms = parseRetryAfterMs(future);
  assert.ok(ms >= 8000 && ms <= 11000, `HTTP-date ~10s ahead should be ~10000ms, got ${ms}`);
});

test('computeRetryDelayMs: exponential backoff grows per attempt (rand pinned to 0)', () => {
  const p = { baseDelayMs: 500, maxDelayMs: 8000 };
  assert.equal(computeRetryDelayMs({ ...p, attempt: 0 }, () => 0), 500);
  assert.equal(computeRetryDelayMs({ ...p, attempt: 1 }, () => 0), 1000);
  assert.equal(computeRetryDelayMs({ ...p, attempt: 2 }, () => 0), 2000);
  assert.equal(computeRetryDelayMs({ ...p, attempt: 3 }, () => 0), 4000);
});

test('computeRetryDelayMs: backoff caps at maxDelayMs (minus jitter, + jitter at rand=1)', () => {
  assert.equal(computeRetryDelayMs({ attempt: 6, baseDelayMs: 500, maxDelayMs: 8000 }, () => 0), 7750);
  assert.equal(computeRetryDelayMs({ attempt: 6, baseDelayMs: 500, maxDelayMs: 8000 }, () => 1), 8000);
});

test('computeRetryDelayMs: jitter adds 0..JITTER_MS on top of the backoff', () => {
  assert.equal(computeRetryDelayMs({ attempt: 0, baseDelayMs: 500, maxDelayMs: 8000 }, () => 0), 500);
  assert.equal(computeRetryDelayMs({ attempt: 0, baseDelayMs: 500, maxDelayMs: 8000 }, () => 1), 500 + JITTER_MS);
});

test('computeRetryDelayMs: a 0 base stays exactly 0 — no jitter (instant-retry / test mode)', () => {
  assert.equal(computeRetryDelayMs({ attempt: 0, baseDelayMs: 0, maxDelayMs: 8000 }, () => 1), 0);
  assert.equal(computeRetryDelayMs({ attempt: 3, baseDelayMs: 0, maxDelayMs: 0 }, () => 1), 0);
});

test('computeRetryDelayMs: a Retry-After wins but is CLAMPED to maxDelayMs*4', () => {
  assert.equal(computeRetryDelayMs({ attempt: 0, baseDelayMs: 500, maxDelayMs: 8000, retryAfter: '2' }, () => 0), 2000);
  assert.equal(computeRetryDelayMs({ attempt: 0, baseDelayMs: 500, maxDelayMs: 8000, retryAfter: '86400' }, () => 0), 32000);
});

test('fetchJsonWithRetry: a 429 with Retry-After still retries then succeeds (delay clamped by maxDelayMs=0)', async () => {
  let calls = 0;
  const fake = async () => {
    calls += 1;
    return calls === 1
      ? { ok: false, status: 429, headers: { get: (h) => (h === 'retry-after' ? '0' : null) } }
      : { ok: true, json: async () => ({ ok: 1 }) };
  };
  // maxDelayMs:0 keeps the test instant; retryAfter '0' → 0ms anyway.
  assert.deepEqual(await fetchJsonWithRetry(fake, 'https://x/api', { retries: 2, retryDelayMs: 0, maxDelayMs: 0 }), { ok: 1 });
  assert.equal(calls, 2);
});

// ── a request that already spent its timeout is not retried (upstream #6132) ─
// The scanners inject makeTimeoutFetch as their fetchImpl: every request gets
// a hard deadline that aborts with a TimeoutError. The retry helpers used to
// classify that abort as "transient, no status" and re-run it — spending the
// same budget again on a board that is still hung (upstream measured ~94s for
// one Ashby board at 30s × 3). A fast transport error (reset, DNS) never trips
// the timer and still retries; a status the server actually sent still wins.

const timedOutFetch = () => {
  const state = { calls: 0 };
  state.impl = async () => {
    state.calls += 1;
    throw new DOMException('scan fetch timed out after 200ms', 'TimeoutError');
  };
  return state;
};

test('fetchJsonWithRetry: does NOT retry a request that already spent its timeout', async () => {
  const t = timedOutFetch();
  await assert.rejects(
    () => fetchJsonWithRetry(t.impl, 'https://x/jobs', { retries: 2, retryDelayMs: 1, maxDelayMs: 2 }),
    (e) => e?.name === 'TimeoutError',
  );
  assert.equal(t.calls, 1, 'one attempt — a retry would spend the same budget again');
});

test('fetchJsonWithRetry: still retries a fast transport error that did not spend the timeout', async () => {
  let calls = 0;
  const fake = async () => { calls += 1; throw new Error('socket reset'); };
  await assert.rejects(() => fetchJsonWithRetry(fake, 'https://x/jobs', { retries: 2, retryDelayMs: 0, maxDelayMs: 0 }), /socket reset/);
  assert.equal(calls, 3, 'fast transport errors keep the retry budget');
});

test('fetchTextWithRetry: does NOT retry a spent timeout either', async () => {
  const t = timedOutFetch();
  await assert.rejects(
    () => fetchTextWithRetry(t.impl, 'https://x/page', { retries: 2, retryDelayMs: 1, maxDelayMs: 2 }),
    (e) => e?.name === 'TimeoutError',
  );
  assert.equal(t.calls, 1);
});

test('fetchTextWithRetry: a fast transport error is still retried', async () => {
  let calls = 0;
  const fake = async () => { calls += 1; throw new Error('ECONNRESET'); };
  await assert.rejects(() => fetchTextWithRetry(fake, 'https://x/page', { retries: 2, retryDelayMs: 0, maxDelayMs: 0 }), /ECONNRESET/);
  assert.equal(calls, 3);
});

test('fetchJsonWithRetry: an upstream watchdog abort (not our timer) still stops via signal.aborted, not via the timeout rule', async () => {
  // An upstream abort arrives as a plain AbortError on an aborted caller
  // signal — the `signal?.aborted` branch must keep throwing immediately, and
  // the timeout rule must not change its error shape.
  const ac = new AbortController();
  ac.abort(new DOMException('client gone', 'AbortError'));
  let calls = 0;
  const fake = async () => { calls += 1; throw new DOMException('This operation was aborted', 'AbortError'); };
  await assert.rejects(
    () => fetchJsonWithRetry(fake, 'https://x/jobs', { retries: 3, retryDelayMs: 0, maxDelayMs: 0, signal: ac.signal }),
    (e) => e?.name === 'AbortError',
  );
  assert.equal(calls, 1);
});

test('fetchJsonWithRetry: the rethrown error carries the real attempt count (#6465)', async () => {
  let calls = 0;
  const transient = async () => { calls += 1; const e = new Error('boom'); e.status = 503; throw e; };
  await assert.rejects(
    fetchJsonWithRetry(transient, 'https://retry.example/r', { retries: 2, sleep: async () => {} }),
    (e) => e.attempts === 3,
  );
  assert.equal(calls, 3, '1 + 2 retries');
  let calls2 = 0;
  const permanent = async () => { calls2 += 1; const e = new Error('nope'); e.status = 400; throw e; };
  await assert.rejects(
    fetchJsonWithRetry(permanent, 'https://retry.example/r', { sleep: async () => {} }),
    (e) => e.attempts === 1,
  );
  assert.equal(calls2, 1, 'a permanent 4xx is not retried');
});

// CAR-337 (parent parity, #7464) — the transport keeps the `cf-mitigated`
// header on its non-ok errors (the parent's fetchInContext does), so a
// Cloudflare challenge is classifiable downstream (deferred-board-retry's
// isRateLimitedError) instead of reading as a broken board.
test('fetchJson: keeps cf-mitigated on the non-ok error (CAR-337)', async () => {
  const challenge = async () => new Response('<html>challenge</html>', {
    status: 429, headers: { 'cf-mitigated': 'challenge', 'retry-after': '30' },
  });
  const err = await awaitRejects(fetchJson(challenge, 'https://x/jobs'));
  assert.equal(err.status, 429);
  assert.equal(err.cfMitigated, 'challenge');
  assert.equal(err.retryAfter, '30');
  assert.ok(isCloudflareChallenge(err), 'the challenge is classifiable');
  assert.ok(cfMitigatedChallenge('challenge'));
  assert.ok(!cfMitigatedChallenge('managed'));
  assert.ok(!cfMitigatedChallenge(null));
});

test('fetchText: keeps cf-mitigated on the non-ok error (CAR-337)', async () => {
  const challenge = async () => new Response('<html>challenge</html>', {
    status: 503, headers: { 'cf-mitigated': 'challenge' },
  });
  const err = await awaitRejects(fetchText(challenge, 'https://x/feed'));
  assert.equal(err.cfMitigated, 'challenge');
  assert.ok(isCloudflareChallenge(err));
});

test('labeledHttpError preserves cf-mitigated through a source relabel (CAR-337)', () => {
  const cause = new Error('HTTP 429 (https://x/jobs)');
  cause.status = 429;
  cause.cfMitigated = 'challenge';
  const relabelled = labeledHttpError(cause, 'Workday');
  assert.equal(relabelled.cfMitigated, 'challenge');
  assert.ok(isCloudflareChallenge(relabelled));
});

test('fetchTextFollowSameHost: keeps cf-mitigated on the non-ok error (CAR-337)', async () => {
  const challenge = async () => new Response('<html>challenge</html>', {
    status: 429, headers: { 'cf-mitigated': 'challenge' },
  });
  const err = await awaitRejects(fetchTextFollowSameHost(challenge, 'https://x/page'));
  assert.equal(err.cfMitigated, 'challenge');
});

async function awaitRejects(promise) {
  let caught;
  try { await promise; } catch (e) { caught = e; }
  assert.ok(caught, 'the fetch rejected');
  return caught;
}
