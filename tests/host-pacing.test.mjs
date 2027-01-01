// CAR-337 (parent-sync #7464) — host-family pacing (server/lib/host-pacing.mjs)
// and the deferred retry of rate-limited boards
// (server/lib/deferred-board-retry.mjs).
//
// Parent case (2026-11-19/20): two full scans each had 83-84 of 91 Workday
// boards answer `429 cf-mitigated: challenge` within ~30 s, because ten
// Workday tenants on ten different hostnames shared one Cloudflare edge and
// per-hostname limits never saw the sum. Every board that was challenged was
// then dropped for the run. These tests pin the two structural fixes, offline.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  configureHostPacing, createPacer, hostFamily, pacerForHost, paceHost, resetHostPacing, hostPacingStats,
} from '../server/lib/host-pacing.mjs';
import { fetchJson, isCloudflareChallenge } from '../server/lib/http-json.mjs';
import {
  isRateLimitedError, rateLimitedItem, resolveRateLimitRetry, retryRateLimitedBoards,
  RATE_LIMIT_RETRY_DEFAULTS,
} from '../server/lib/deferred-board-retry.mjs';
import { makeTimeoutFetch } from '../server/lib/fetch-timeout.mjs';

function fakeClock() {
  let t = 1_000_000;
  const slept = [];
  return {
    now: () => t,
    sleep: async (ms) => { slept.push(ms); t += ms; },
    advance: (ms) => { t += ms; },
    slept,
  };
}

function challengeError(retryAfter = null) {
  const err = new Error('HTTP 429 (Cloudflare challenge, cf-mitigated: challenge)');
  err.status = 429;
  err.cfMitigated = 'challenge';
  err.retryAfter = retryAfter;
  return err;
}

test('every Workday tenant host maps to one family; other hosts are not paced', () => {
  assert.equal(hostFamily('visa.wd5.myworkdayjobs.com'), 'workday');
  assert.equal(hostFamily('ms.wd5.myworkdayjobs.com'), 'workday');
  assert.equal(hostFamily('wd3.myworkdaysite.com'), 'workday');
  assert.equal(hostFamily('boards-api.greenhouse.io'), null);
  assert.equal(hostFamily('myworkdayjobs.com.evil.example'), null);
});

test('pacing is off until configured', () => {
  resetHostPacing();
  assert.equal(pacerForHost('visa.wd5.myworkdayjobs.com'), null);
});

test('the pacing interval is honored ACROSS two Workday hosts (one shared budget)', async () => {
  // Time stands still while the reservations are taken, as it does when
  // concurrent requests arrive in one tick.
  const t0 = 1_000_000;
  configureHostPacing({ workday: { requests_per_minute: 600 } }, { now: () => t0, sleep: async () => {} }); // 100 ms
  try {
    const a = pacerForHost('visa.wd5.myworkdayjobs.com');
    const b = pacerForHost('adobe.wd5.myworkdayjobs.com');
    assert.equal(a, b, 'two tenants share one pacer');
    assert.equal(pacerForHost('boards-api.greenhouse.io'), null);
    // Three concurrent reservations from two hosts queue 100 ms apart.
    const waits = await Promise.all([a.acquire(), b.acquire(), a.acquire()]);
    assert.deepEqual(waits, [0, 100, 200]);
    assert.equal(hostPacingStats().workday.requests, 3);
  } finally {
    resetHostPacing();
  }
});

test('requests to two Workday hosts are spaced by the family interval (the scan transport)', async () => {
  // The web-ui pacing hook lives in makeTimeoutFetch — the one chokepoint
  // every source's fetchImpl passes through (the parent hooks
  // providers/_http.mjs fetchWithTimeout, its only transport).
  // The clock advances only in the pacer's sleep: on a real clock an
  // event-loop stall longer than the 40 ms interval let a later request
  // arrive on an already-open slot, making "how many had to wait" a property
  // of the load rather than the pacing (flaked under the full suite).
  const clock = fakeClock();
  configureHostPacing({ workday: { requests_per_minute: 1500 } }, clock); // 40 ms
  const starts = [];
  const stub = async (url) => {
    starts.push(new URL(String(url)).hostname);
    return new Response('{"total":0,"jobPostings":[]}', {
      status: 200, headers: { 'content-type': 'application/json' },
    });
  };
  const f = makeTimeoutFetch(stub);
  try {
    await Promise.all([
      fetchJson(f, 'https://visa.wd5.myworkdayjobs.com/wday/cxs/visa/Visa/jobs'),
      fetchJson(f, 'https://adobe.wd5.myworkdayjobs.com/wday/cxs/adobe/ext/jobs'),
      fetchJson(f, 'https://visa.wd5.myworkdayjobs.com/wday/cxs/visa/Visa/jobs'),
      fetchJson(f, 'https://adobe.wd5.myworkdayjobs.com/wday/cxs/adobe/ext/jobs'),
    ]);
    assert.equal(starts.length, 4);
    assert.equal(new Set(starts).size, 2, 'two tenants, one shared budget');
    const st = hostPacingStats().workday;
    assert.equal(st.requests, 4, 'every request took a slot');
    assert.equal(st.delayed, 3, 'three of the four had to wait for a slot');
    assert.deepEqual(clock.slept, [40, 40, 40], 'one 40 ms interval per delayed request');
    assert.equal(st.waitedMs, 120, 'the shared budget spaced them 40 ms apart');
  } finally {
    resetHostPacing();
  }
});

test('a challenge anywhere in the family slows the whole family and holds it for Retry-After', async () => {
  const clock = fakeClock();
  const pacer = createPacer({ requestsPerMinute: 60, ...clock }); // 1000 ms base
  await pacer.acquire();
  pacer.onRateLimited(45_000);
  assert.equal(pacer.intervalMs, 2000, 'interval doubled');
  const waited = await pacer.acquire();
  assert.ok(waited >= 45_000, `held for Retry-After, waited ${waited}`);
  pacer.onRateLimited(null);
  assert.equal(pacer.intervalMs, 4000);
  pacer.onRateLimited(null); // lands inside the hold: ignored, no stacking
  assert.equal(pacer.intervalMs, 4000, 'a signal inside an active hold does not stack');
  clock.advance(31_000);
  pacer.onRateLimited(null);
  clock.advance(31_000);
  pacer.onRateLimited(null);
  assert.equal(pacer.intervalMs, 8000, 'backoff is bounded at 8x base');
  for (let i = 0; i < 20; i++) pacer.onSuccess();
  assert.equal(pacer.intervalMs, 4000, 'a run of successes halves it back');
});

test('a request queued before a challenge waits out the hold that lands while it sleeps', async () => {
  const clock = fakeClock();
  let pacer;
  let fired = false;
  const sleep = async (ms) => {
    // Request A's 429 arrives halfway through request B's wait.
    if (!fired) {
      fired = true;
      clock.advance(500);
      pacer.onRateLimited(30_000);
      clock.advance(ms - 500);
      return;
    }
    clock.advance(ms);
  };
  pacer = createPacer({ requestsPerMinute: 60, now: clock.now, sleep }); // 1000 ms base
  const start = clock.now();
  await pacer.acquire(); // A: slot 0
  await pacer.acquire(); // B: slot 1000, hold set at 500 for 30 s
  assert.ok(clock.now() >= start + 500 + 30_000, `B started at +${clock.now() - start} ms, inside the hold`);
});

test('an aborted signal ends a queued wait instead of re-queueing past the hold', async () => {
  const clock = fakeClock();
  const controller = new AbortController();
  let pacer;
  const sleep = async (ms) => {
    pacer.onRateLimited(30_000);
    controller.abort();
    clock.advance(ms);
  };
  pacer = createPacer({ requestsPerMinute: 60, now: clock.now, sleep });
  await pacer.acquire();
  const waited = await pacer.acquire(controller.signal);
  assert.equal(waited, 1000, 'one wait, then the abort ends it');
});

test('the transport feeds a Cloudflare challenge back into the family pacer', async () => {
  configureHostPacing({ workday: { requests_per_minute: 6000 } }); // 10 ms
  const stub = async () => new Response('<html>challenge</html>', {
    status: 429, headers: { 'cf-mitigated': 'challenge', 'retry-after': '0' },
  });
  const f = makeTimeoutFetch(stub);
  try {
    await assert.rejects(fetchJson(f, 'https://visa.wd5.myworkdayjobs.com/wday/cxs/visa/Visa/jobs'), (err) => isRateLimitedError(err));
    const st = hostPacingStats().workday;
    assert.equal(st.rateLimited, 1);
    assert.equal(st.intervalMs, 20, 'interval doubled from 10 ms');
  } finally {
    resetHostPacing();
  }
});

test('the transport feeds only the parent\'s buckets: a 5xx feeds nothing, a 2xx is a success (parent _http.mjs fetchWithTimeout)', async () => {
  // The parent's single feed site resolves ONLY on a 2xx (onSuccess) and
  // feeds onRateLimited only for a 429 or a challenge on a FAILED request;
  // every other non-ok response throws past the feed. The transport must
  // keep those buckets: a family slowed by 429s must not recover its
  // interval on 500s, and a stray cf-mitigated header on a 200 is a success.
  configureHostPacing({ workday: { requests_per_minute: 6000 } }); // 10 ms base
  const url = 'https://visa.wd5.myworkdayjobs.com/wday/cxs/visa/Visa/jobs';
  const refused = makeTimeoutFetch(async () => new Response('no', { status: 429, headers: { 'retry-after': '0' } }));
  const broken = makeTimeoutFetch(async () => new Response('boom', { status: 500 }));
  const okStray = makeTimeoutFetch(async () => new Response('{"total":0,"jobPostings":[]}', {
    status: 200, headers: { 'content-type': 'application/json', 'cf-mitigated': 'challenge' },
  }));
  try {
    await assert.rejects(fetchJson(refused, url));
    assert.equal(hostPacingStats().workday.intervalMs, 20, 'the 429 doubled the interval');
    for (let i = 0; i < 20; i++) await assert.rejects(fetchJson(broken, url));
    assert.equal(hostPacingStats().workday.intervalMs, 20, 'twenty 500s never halved it back — a 5xx feeds nothing');
    for (let i = 0; i < 20; i++) await fetchJson(okStray, url);
    const st = hostPacingStats().workday;
    assert.equal(st.rateLimited, 1, 'a 2xx with a stray cf-mitigated header is not a rate limit');
    assert.equal(st.intervalMs, 10, 'twenty 2xx successes halved the interval back — a 2xx feeds onSuccess');
    // A 304 is "the answer to If-None-Match, not a failed board" (parent
    // fetchInContext): counted as a success, like the parent.
    const re429 = makeTimeoutFetch(async () => new Response('no', { status: 429, headers: { 'retry-after': '0' } }));
    await assert.rejects(fetchJson(re429, url));
    assert.equal(hostPacingStats().workday.intervalMs, 20, 'the second 429 doubled it again');
    const notModified = makeTimeoutFetch(async () => new Response(null, { status: 304 }));
    for (let i = 0; i < 20; i++) {
      const r = await notModified(url);
      assert.equal(r.status, 304);
    }
    assert.equal(hostPacingStats().workday.intervalMs, 10, 'a 304 counts as a success, like the parent');
  } finally {
    resetHostPacing();
  }
});

test('pacing is opt-in per family; a bad rate warns and leaves the family unpaced', () => {
  const warnings = [];
  assert.deepEqual(configureHostPacing({}, { warn: (m) => warnings.push(m) }), {});
  assert.equal(pacerForHost('visa.wd5.myworkdayjobs.com'), null);
  const rates = configureHostPacing({ workday: { requests_per_minute: 0 } }, { warn: (m) => warnings.push(m) });
  assert.deepEqual(rates, {});
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /NOT paced/);
  resetHostPacing();
});

test('unset pacing config, empty rates, paceHost no-op and default sleep paths', async () => {
  assert.deepEqual(configureHostPacing(undefined), {});
  assert.deepEqual(configureHostPacing({ workday: { requests_per_minute: '' } }), {});
  assert.equal(await paceHost('boards-api.greenhouse.io'), null);
  assert.equal(hostFamily(''), null);
  // Default sleep really waits once, and an already-aborted signal unblocks it.
  // One request per minute makes an unhonoured abort hang for 60 s, so the
  // fast return below proves the abort path instead of a short interval.
  configureHostPacing({ workday: { requests_per_minute: 1 } });
  try {
    const pacer = await paceHost('visa.wd5.myworkdayjobs.com');
    assert.ok(pacer, 'a paced host returns its family pacer');
    const ctrl = new AbortController();
    ctrl.abort();
    const started = Date.now();
    await pacer.acquire(ctrl.signal);
    assert.ok(Date.now() - started < 500, 'the aborted acquire did not wait the interval');
  } finally {
    resetHostPacing();
  }
});

test('resolveRateLimitRetry rejects non-mapping / null input with a warning', async () => {
  const warnings = [];
  assert.deepEqual(resolveRateLimitRetry(null, () => {}), RATE_LIMIT_RETRY_DEFAULTS);
  assert.deepEqual(resolveRateLimitRetry('rounds: 2', (m) => warnings.push(m)), RATE_LIMIT_RETRY_DEFAULTS);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /must be a mapping/);
  // A negative Retry-After falls back to the default cooldown (30 s), not a
  // hold of 0: the next acquire is held for the cooldown.
  const clock = fakeClock();
  const pacer = createPacer({ requestsPerMinute: 60, ...clock });
  pacer.onRateLimited(-5);
  assert.equal(pacer.intervalMs, 2000);
  await pacer.acquire();
  assert.deepEqual(clock.slept, [30_000]);
});

test('isCloudflareChallenge reads the cf-mitigated header the transport keeps on the error', () => {
  assert.ok(isCloudflareChallenge(challengeError()));
  assert.ok(!isCloudflareChallenge({ status: 429 }));
  assert.ok(!isCloudflareChallenge({ cfMitigated: 'managed' }));
  assert.ok(!isCloudflareChallenge(null));
});

test('isRateLimitedError: 429 and challenges yes, 403/404/5xx no', () => {
  assert.ok(isRateLimitedError(challengeError()));
  assert.ok(isRateLimitedError({ status: 429 }));
  assert.ok(isRateLimitedError({ status: 403, cfMitigated: 'challenge' }));
  assert.ok(!isRateLimitedError({ status: 403 }));
  assert.ok(!isRateLimitedError({ status: 404 }));
  assert.ok(!isRateLimitedError({ status: 503 }));
});

test('resolveRateLimitRetry validates per key', () => {
  const warnings = [];
  const p = resolveRateLimitRetry({ rounds: 2, base_delay_s: -1, concurrency: 1.5 }, (m) => warnings.push(m));
  assert.deepEqual(p, { rounds: 2, base_delay_s: 60, max_delay_s: 300, concurrency: 2 });
  assert.equal(warnings.length, 2);
  assert.equal(resolveRateLimitRetry({ rounds: 0 }).rounds, 0);
});

test('rateLimitedItem reads the error Retry-After the transport captured', () => {
  const t = 1_700_000_000_000;
  assert.deepEqual(rateLimitedItem({ name: 'A' }, challengeError('120'), t), {
    company: { name: 'A' }, failedAt: t, retryAfterMs: 120_000,
  });
  assert.equal(rateLimitedItem({ name: 'A' }, { status: 429 }, t).retryAfterMs, null);
});

// A tiny stand-in for the scanner's fetch + recordError: a board that fails on
// a rate signal pushes itself back onto the queue, exactly as the scanner's
// fetchCompany catch does.
function harness(behaviour, clock) {
  const queue = [];
  const failed = new Map();
  const recovered = new Set();
  const attempts = new Map();
  const runBoard = async (company) => {
    const n = (attempts.get(company.name) || 0) + 1;
    attempts.set(company.name, n);
    const outcome = behaviour[company.name](n);
    if (outcome === 'ok') return;
    failed.set(company.name, outcome.message);
    queue.push(rateLimitedItem(company, outcome, clock.now()));
  };
  return { queue, failed, recovered, attempts, runBoard };
}

test('a challenged board is re-queued, retried after the backoff, and recovered', async () => {
  const clock = fakeClock();
  const h = harness({
    Visa: (n) => (n === 1 ? challengeError() : 'ok'),
    Adobe: () => 'ok',
  }, clock);
  // The sweep.
  await h.runBoard({ name: 'Visa' });
  await h.runBoard({ name: 'Adobe' });
  assert.equal(h.queue.length, 1);
  clock.advance(20_000); // the rest of the sweep took 20 s
  const { rounds, retried } = await retryRateLimitedBoards({
    queue: h.queue,
    runBoard: async (company) => {
      await h.runBoard(company);
      if (!h.failed.has(company.name)) h.recovered.add(company.name);
    },
    beforeRetry: ({ company }) => h.failed.delete(company.name),
    now: clock.now,
    sleep: clock.sleep,
  });
  assert.equal(rounds, 1);
  assert.deepEqual([...retried].map((c) => c.name), ['Visa']);
  assert.deepEqual(clock.slept, [40_000], 'waited the 60 s backoff measured from the failure, minus the 20 s already spent');
  assert.deepEqual([...h.recovered], ['Visa']);
  assert.equal(h.failed.size, 0);
  assert.equal(h.queue.length, 0);
});

test('a permanently challenged board lands in the failed list after the retry budget', async () => {
  const clock = fakeClock();
  const h = harness({ Sunrun: () => challengeError('120') }, clock);
  await h.runBoard({ name: 'Sunrun' });
  const lines = [];
  const { rounds } = await retryRateLimitedBoards({
    queue: h.queue,
    runBoard: (company) => h.runBoard(company),
    beforeRetry: ({ company }) => h.failed.delete(company.name),
    now: clock.now,
    sleep: clock.sleep,
    log: (l) => lines.push(l),
  });
  assert.equal(rounds, 1, 'a round that reads nothing ends the retries');
  assert.equal(h.attempts.get('Sunrun'), 2, 'one sweep attempt + one retry round');
  assert.ok(h.failed.has('Sunrun'), 'still failed, so the caller reports it');
  assert.equal(h.queue.length, 1, 'left on the queue after the last round');
  // Retry-After 120 s wins over the 60 s first backoff.
  assert.deepEqual(clock.slept, [120_000]);
  assert.match(lines[0], /retry round 1 of 3.*Sunrun/);
  assert.match(lines[1], /read none of 1 .*stopping/);
});

test('a round that recovers some boards leads to another round; the rest end failed', async () => {
  const clock = fakeClock();
  const h = harness({
    A: (n) => (n < 2 ? challengeError() : 'ok'), // recovers in round 1
    B: () => challengeError(),                   // never
  }, clock);
  await h.runBoard({ name: 'A' });
  await h.runBoard({ name: 'B' });
  const recovered = new Set();
  const { rounds } = await retryRateLimitedBoards({
    queue: h.queue,
    runBoard: async (c) => { await h.runBoard(c); if (!h.failed.has(c.name)) recovered.add(c.name); },
    beforeRetry: ({ company }) => h.failed.delete(company.name),
    now: clock.now,
    sleep: clock.sleep,
  });
  assert.equal(rounds, 2, 'round 1 read A, so round 2 ran; round 2 read nothing, so it stopped');
  assert.deepEqual([...recovered], ['A']);
  assert.deepEqual([...h.failed.keys()], ['B']);
  assert.equal(h.attempts.get('B'), 3, 'one sweep attempt + 2 retry rounds');
  assert.deepEqual(clock.slept, [60_000, 120_000], 'backoff doubles per round');
});

test('rounds: 0 never retries', async () => {
  const clock = fakeClock();
  const h = harness({ Visa: () => challengeError() }, clock);
  await h.runBoard({ name: 'Visa' });
  const { rounds } = await retryRateLimitedBoards({
    queue: h.queue, runBoard: h.runBoard, policy: resolveRateLimitRetry({ rounds: 0 }), now: clock.now, sleep: clock.sleep,
  });
  assert.equal(rounds, 0);
  assert.equal(h.attempts.get('Visa'), 1);
});

test('an aborted signal stops the retry rounds without forgetting the queued board', async () => {
  const clock = fakeClock();
  const h = harness({ Visa: () => challengeError() }, clock);
  await h.runBoard({ name: 'Visa' });
  const ctrl = new AbortController();
  let sleeps = 0;
  const { rounds, retried } = await retryRateLimitedBoards({
    queue: h.queue,
    runBoard: (company) => h.runBoard(company),
    beforeRetry: ({ company }) => h.failed.delete(company.name),
    signal: ctrl.signal,
    now: clock.now,
    sleep: async (ms) => { sleeps++; clock.advance(ms); ctrl.abort(); },
  });
  assert.equal(rounds, 0, 'no round was started');
  assert.equal(sleeps, 1);
  assert.equal(h.attempts.get('Visa'), 1, 'only the sweep ran');
  assert.ok(h.failed.has('Visa'), 'the failure was not forgotten');
  assert.equal(h.queue.length, 1, 'the unretried board stays on the queue');
  assert.equal(retried.size, 0);
});

test('an abort mid-round skips the boards not yet started and keeps their failures', async () => {
  const clock = fakeClock();
  const h = harness({
    A: (n) => (n === 1 ? challengeError() : 'ok'),
    B: () => challengeError(),
  }, clock);
  await h.runBoard({ name: 'A' });
  await h.runBoard({ name: 'B' });
  const ctrl = new AbortController();
  const started = [];
  const { rounds } = await retryRateLimitedBoards({
    queue: h.queue,
    runBoard: async (company) => {
      started.push(company.name);
      await h.runBoard(company);
      ctrl.abort(); // client goes away while the first retry is in flight
    },
    beforeRetry: ({ company }) => h.failed.delete(company.name),
    signal: ctrl.signal,
    now: clock.now,
    sleep: clock.sleep,
    policy: { ...RATE_LIMIT_RETRY_DEFAULTS, rounds: 3, base_delay_s: 0, max_delay_s: 1, concurrency: 1 },
  });
  assert.equal(rounds, 1);
  assert.deepEqual(started, ['A'], 'the queued second board was never requested');
  assert.ok(h.queue.some((item) => item.company.name === 'B'), 'B is still queued/failed');
  assert.ok(h.failed.has('B'), 'the skipped board\'s failure is kept');
});
