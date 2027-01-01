/**
 * CAR-256 (parent-sync #6675) — retry-after-sweep.
 *
 * A board whose fetch failed on a TRANSIENT error (network reset / timeout /
 * HTTP 5xx) is retried ONCE after the main concurrent sweep, one at a time:
 * the provider's own retries run inside the same burst that caused the
 * failure, so re-running the failed boards sequentially afterwards removes
 * the contention instead of repeating into it. A 4xx (403/404) is never
 * retried — it will not change in seconds.
 *
 * On a successful retry the sweep's error is removed, the company leaves the
 * failed set (R-12's snapshot guard) and its rows count normally. On a second
 * failure the error is re-recorded.
 *
 * CI-isolated: CAREER_OPS_ROOT is a temp dir; the only transport is the
 * injected fetchImpl; no network. The inter-attempt gap is shrunk through
 * CAREER_OPS_TRANSIENT_RETRY_GAP_MS so tests stay fast.
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';

let runEnScan;
let ALL_ADAPTERS;

const writePortals = (lines) => writeFileSync(resolve(dir, 'portals.yml'), lines.join('\n'));

let dir;
const adapters = [];

before(async () => {
  dir = mkdtempSync(resolve(tmpdir(), 'car256-retry-'));
  mkdirSync(resolve(dir, 'config'), { recursive: true });
  mkdirSync(resolve(dir, 'data'), { recursive: true });
  writeFileSync(resolve(dir, 'cv.md'), '# placeholder\n');
  writeFileSync(resolve(dir, 'config', 'profile.yml'), 'candidate:\n  full_name: Test\n');
  writeFileSync(resolve(dir, 'data', 'applications.md'), '');
  writeFileSync(resolve(dir, 'data', 'pipeline.md'), '# pipeline\n');
  writePortals(['tracked_companies: []']);
  process.env.CAREER_OPS_ROOT = dir;
  process.env.CAREER_OPS_TRANSIENT_RETRY_GAP_MS = '5';
  ({ runEnScan } = await import('../server/lib/en-scanner.mjs'));
  ({ ALL_ADAPTERS } = await import('../server/lib/portals/registry.mjs'));
});

after(() => {
  delete process.env.CAREER_OPS_ROOT;
  delete process.env.CAREER_OPS_TRANSIENT_RETRY_GAP_MS;
});

const makeAdapter = (id, behavior) => ({
  id,
  label: id,
  matches: (c) => c.provider === id,
  buildEndpoint: () => `https://example.com/${id}`,
  fetch: behavior,
});

test('a transient-failing board is retried once after the sweep and recovers', async () => {
  const calls = [];
  const flaky = makeAdapter('zz-car256-flaky', async () => {
    calls.push('flaky');
    if (calls.filter((c) => c === 'flaky').length === 1) {
      throw new Error('fetch failed'); // transient: ECONNRESET-class message
    }
    return [{ title: 'Senior Platform Engineer', url: 'https://example.com/flaky/1' }];
  });
  const healthy = makeAdapter('zz-car256-steady', async () => {
    calls.push('steady');
    return [{ title: 'Senior Go Engineer', url: 'https://example.com/steady/1' }];
  });
  adapters.push(flaky, healthy);
  ALL_ADAPTERS.unshift(flaky, healthy);
  try {
    writePortals([
      'tracked_companies:',
      '  - name: Flaky Co',
      '    provider: zz-car256-flaky',
      '  - name: Steady Co',
      '    provider: zz-car256-steady',
    ]);
    const logs = [];
    const result = await runEnScan({ writeFiles: false, onLog: (s, l) => logs.push(`${s}:${l}`) });
    // The retry runs AFTER the whole sweep: both boards were attempted once
    // before Flaky Co's second attempt.
    assert.equal(calls.filter((c) => c === 'flaky').length, 2, 'exactly one retry attempt');
    assert.ok(calls.indexOf('steady') < calls.lastIndexOf('flaky'),
      'the healthy board was swept before the retry pass');
    assert.equal(result.errors.filter((e) => e.startsWith('Flaky Co:')).length, 0,
      `the recovered board's sweep error is gone: ${JSON.stringify(result.errors)}`);
    assert.ok(result.fresh.some((j) => String(j.url).includes('/flaky/1')),
      'the retried board contributes its rows');
    assert.ok(logs.some((l) => /retrying 1 board\(s\) that failed on a transient error/.test(l) && l.includes('Flaky Co')),
      `a stderr notice names the retried boards: ${JSON.stringify(logs)}`);
  } finally {
    for (const a of adapters) ALL_ADAPTERS.splice(ALL_ADAPTERS.indexOf(a), 1);
    adapters.length = 0;
  }
});

test('a board failing on HTTP 5xx is transient too', async () => {
  let attempts = 0;
  const flaky5xx = makeAdapter('zz-car256-5xx', async () => {
    attempts++;
    if (attempts === 1) {
      const err = new Error('HTTP 502');
      err.status = 502;
      throw err;
    }
    return [{ title: 'Senior Rust Engineer', url: 'https://example.com/5xx/1' }];
  });
  ALL_ADAPTERS.unshift(flaky5xx);
  try {
    writePortals([
      'tracked_companies:',
      '  - name: Server 5xx Co',
      '    provider: zz-car256-5xx',
    ]);
    const result = await runEnScan({ writeFiles: false, onLog: () => {} });
    assert.equal(attempts, 2, 'retried once');
    assert.equal(result.errors.length, 0);
    assert.equal(result.fresh.length, 1);
  } finally {
    ALL_ADAPTERS.splice(ALL_ADAPTERS.indexOf(flaky5xx), 1);
  }
});

test('a 4xx (auth) failure is NOT retried', async () => {
  let attempts = 0;
  const forbidden = makeAdapter('zz-car256-403', async () => {
    attempts++;
    const err = new Error('HTTP 403');
    err.status = 403;
    throw err;
  });
  ALL_ADAPTERS.unshift(forbidden);
  try {
    writePortals([
      'tracked_companies:',
      '  - name: Forbidden Co',
      '    provider: zz-car256-403',
    ]);
    const logs = [];
    const result = await runEnScan({ writeFiles: false, onLog: (s, l) => logs.push(`${s}:${l}`) });
    assert.equal(attempts, 1, 'no retry for a 4xx');
    assert.ok(result.errors.some((e) => e.startsWith('Forbidden Co:')));
    assert.ok(!logs.some((l) => /retrying .* board\(s\)/.test(l)), 'no retry notice');
  } finally {
    ALL_ADAPTERS.splice(ALL_ADAPTERS.indexOf(forbidden), 1);
  }
});

test('a retry that fails again re-records the error (and is not retried a second time)', async () => {
  let attempts = 0;
  const always = makeAdapter('zz-car256-dead', async () => {
    attempts++;
    throw new Error('fetch failed');
  });
  ALL_ADAPTERS.unshift(always);
  try {
    writePortals([
      'tracked_companies:',
      '  - name: Dead Co',
      '    provider: zz-car256-dead',
    ]);
    const result = await runEnScan({ writeFiles: false, onLog: () => {} });
    assert.equal(attempts, 2, 'sweep + one retry, then it gives up');
    assert.equal(result.errors.filter((e) => e.startsWith('Dead Co:')).length, 1,
      'exactly one error stands at the end');
  } finally {
    ALL_ADAPTERS.splice(ALL_ADAPTERS.indexOf(always), 1);
  }
});

// CAR-337 (parent parity, #7464) — boards the edge rate-limited or challenged
// (429, `cf-mitigated: challenge`) are retried in ROUNDS after the sweep, at
// reduced concurrency, with the Retry-After or a bounded backoff — the
// request-level transient pass deliberately does not repeat a challenge into
// the burst that caused it, so before this such a board was dropped for the
// whole run. A board still refused after the rounds is reported loudly as NOT
// read (never as an empty board); a board read on a retry is reported as
// recovered.
const rateLimitPolicy = (rounds) => [
  'rate_limit_retry:',
  `  rounds: ${rounds}`,
  '  base_delay_s: 0',
  '  max_delay_s: 1',
  '  concurrency: 1',
];

test('a 429 board is retried in rounds after the sweep and recovers', async () => {
  let attempts = 0;
  const challenged = makeAdapter('zz-car337-429', async () => {
    attempts++;
    if (attempts === 1) {
      const err = new Error('HTTP 429');
      err.status = 429; // status-only: no cf-mitigated stamp on this one
      throw err;
    }
    return [{ title: 'Senior Node Engineer', url: 'https://example.com/429/1' }];
  });
  const steady = makeAdapter('zz-car337-steady', async () => (
    [{ title: 'Senior Go Engineer', url: 'https://example.com/steady/1' }]
  ));
  adapters.push(challenged, steady);
  ALL_ADAPTERS.unshift(challenged, steady);
  try {
    writePortals([
      ...rateLimitPolicy(1),
      'tracked_companies:',
      '  - name: Challenged Co',
      '    provider: zz-car337-429',
      '  - name: Steady Co',
      '    provider: zz-car337-steady',
    ]);
    const logs = [];
    const result = await runEnScan({ writeFiles: false, onLog: (s, l) => logs.push(`${s}:${l}`) });
    assert.equal(attempts, 2, 'one sweep attempt + one retry round');
    assert.ok(callsAfterSweep(logs), 'the retry round ran after the sweep');
    assert.equal(result.errors.filter((e) => e.startsWith('Challenged Co:')).length, 0,
      `the recovered board's error is gone: ${JSON.stringify(result.errors)}`);
    assert.ok(result.fresh.some((j) => String(j.url).includes('/429/1')),
      'the recovered board contributes its rows');
    assert.deepEqual(result.failedBoards, [], 'nothing ended unread');
    assert.deepEqual(result.recoveredBoards, ['Challenged Co']);
    assert.ok(logs.some((l) => /retry round 1 of 1/.test(l) && l.includes('Challenged Co')),
      `the round notice names the board: ${JSON.stringify(logs)}`);
    assert.ok(logs.some((l) => /failed in the sweep and were read on retry/.test(l) && l.includes('Challenged Co')),
      `the recovered line names the board: ${JSON.stringify(logs)}`);
  } finally {
    for (const a of adapters) ALL_ADAPTERS.splice(ALL_ADAPTERS.indexOf(a), 1);
    adapters.length = 0;
  }
});

test('a board still refused after the rounds is reported loudly as NOT read', async () => {
  let attempts = 0;
  const stubborn = makeAdapter('zz-car337-stubborn', async () => {
    attempts++;
    const err = new Error('HTTP 429 (Cloudflare challenge, cf-mitigated: challenge)');
    err.status = 429;
    err.cfMitigated = 'challenge'; // challenge classification path
    throw err;
  });
  ALL_ADAPTERS.unshift(stubborn);
  try {
    writePortals([
      ...rateLimitPolicy(2),
      'tracked_companies:',
      '  - name: Stubborn Co',
      '    provider: zz-car337-stubborn',
    ]);
    const logs = [];
    const result = await runEnScan({ writeFiles: false, onLog: (s, l) => logs.push(`${s}:${l}`) });
    // The round that read nothing stops the retries (the refusal is not
    // time-based): sweep + 1 round, not sweep + 2.
    assert.equal(attempts, 2);
    assert.deepEqual(result.failedBoards, [
      { company: 'Stubborn Co', reason: 'HTTP 429 (Cloudflare challenge, cf-mitigated: challenge)', kind: 'rate_limited' },
    ], `the unread board is in the result with its kind: ${JSON.stringify(result.failedBoards)}`);
    assert.deepEqual(result.recoveredBoards, []);
    assert.ok(logs.some((l) => /board\(s\) NOT read this run/.test(l)),
      `the run summary has a NOT-read block: ${JSON.stringify(logs)}`);
    assert.ok(logs.some((l) => l.includes('✗ Stubborn Co:') && /still refused after 1 retry round/.test(l)),
      `the rate_limited board names its retry budget: ${JSON.stringify(logs)}`);
    assert.ok(logs.some((l) => /Boards failed:\s+1/.test(l)), `the totals block counts it: ${JSON.stringify(logs)}`);
  } finally {
    ALL_ADAPTERS.splice(ALL_ADAPTERS.indexOf(stubborn), 1);
  }
});

test('a board recovering in a LATER round proves the multi-round budget', async () => {
  // A recovers on round 2, B on round 1: round 1 read B, so round 2 runs.
  const calls = { A: 0, B: 0 };
  const a = makeAdapter('zz-car337-a', async () => {
    calls.A++;
    if (calls.A < 3) { const e = new Error('HTTP 429'); e.status = 429; throw e; }
    return [{ title: 'Senior A Engineer', url: 'https://example.com/a/1' }];
  });
  const b = makeAdapter('zz-car337-b', async () => {
    calls.B++;
    if (calls.B < 2) { const e = new Error('HTTP 429'); e.status = 429; throw e; }
    return [{ title: 'Senior B Engineer', url: 'https://example.com/b/1' }];
  });
  ALL_ADAPTERS.unshift(a, b);
  try {
    writePortals([
      ...rateLimitPolicy(2),
      'tracked_companies:',
      '  - name: Slow Co',
      '    provider: zz-car337-a',
      '  - name: Quick Co',
      '    provider: zz-car337-b',
    ]);
    const result = await runEnScan({ writeFiles: false, onLog: () => {} });
    assert.equal(calls.A, 3, 'sweep + round 1 + round 2');
    assert.equal(calls.B, 2, 'sweep + round 1');
    assert.ok(result.fresh.some((j) => j.url === 'https://example.com/b/1'),
      'the board recovered in round 1 contributes its rows');
    assert.ok(result.fresh.some((j) => j.url === 'https://example.com/a/1'),
      'the board recovered in round 2 keeps its sweep slot and contributes its rows');
    assert.deepEqual(result.failedBoards, []);
    assert.deepEqual([...result.recoveredBoards].sort(), ['Quick Co', 'Slow Co']);
  } finally {
    ALL_ADAPTERS.splice(ALL_ADAPTERS.indexOf(a), 1);
    ALL_ADAPTERS.splice(ALL_ADAPTERS.indexOf(b), 1);
  }
});

test('rate_limit_retry rounds: 0 turns the pass off — a 429 board is not retried at all', async () => {
  let attempts = 0;
  const off = makeAdapter('zz-car337-off', async () => {
    attempts++;
    const err = new Error('HTTP 429');
    err.status = 429;
    throw err;
  });
  ALL_ADAPTERS.unshift(off);
  try {
    writePortals([
      ...rateLimitPolicy(0),
      'tracked_companies:',
      '  - name: Off Co',
      '    provider: zz-car337-off',
    ]);
    const logs = [];
    const result = await runEnScan({ writeFiles: false, onLog: (s, l) => logs.push(`${s}:${l}`) });
    assert.equal(attempts, 1, 'the deferred pass is off, and a 429 is never a transient retry');
    assert.deepEqual(result.failedBoards, [
      { company: 'Off Co', reason: 'HTTP 429', kind: 'rate_limited' },
    ]);
    assert.ok(!logs.some((l) => /retry round/.test(l)), 'no round notice');
  } finally {
    ALL_ADAPTERS.splice(ALL_ADAPTERS.indexOf(off), 1);
  }
});

test('a bad rate_limit_retry value warns and falls back per key', async () => {
  let attempts = 0;
  const co = makeAdapter('zz-car337-warn', async () => {
    attempts++;
    if (attempts === 1) { const e = new Error('HTTP 429'); e.status = 429; throw e; }
    return [{ title: 'Senior F# Engineer', url: 'https://example.com/warn/1' }];
  });
  ALL_ADAPTERS.unshift(co);
  try {
    writePortals([
      'rate_limit_retry:',
      '  rounds: 1',
      '  base_delay_s: 0',
      '  max_delay_s: 1',
      '  concurrency: 1.5',
      'tracked_companies:',
      '  - name: Warn Co',
      '    provider: zz-car337-warn',
    ]);
    const logs = [];
    const result = await runEnScan({ writeFiles: false, onLog: (s, l) => logs.push(`${s}:${l}`) });
    assert.ok(logs.some((l) => /rate_limit_retry\.concurrency/.test(l)),
      `the named warning: ${JSON.stringify(logs)}`);
    assert.equal(attempts, 2, 'the valid keys still apply (rounds: 1 ran)');
    assert.deepEqual(result.recoveredBoards, ['Warn Co']);
  } finally {
    ALL_ADAPTERS.splice(ALL_ADAPTERS.indexOf(co), 1);
  }
});

test('CAREER_OPS_HOST_PACING=0 turns host pacing off even after a paced run', async () => {
  // The scanner configures pacing from portals.yml at the start of every run
  // (an unset key resets it). The kill switch must turn pacing OFF — a
  // long-lived server keeps module state, so skipping configure alone would
  // leave an earlier run's pacer holding requests.
  const { configureHostPacing, pacerForHost, resetHostPacing } = await import('../server/lib/host-pacing.mjs');
  writePortals(['tracked_companies: []']);
  configureHostPacing({ workday: { requests_per_minute: 60 } });
  try {
    process.env.CAREER_OPS_HOST_PACING = '0';
    await runEnScan({ writeFiles: false, onLog: () => {} });
    assert.equal(pacerForHost('visa.wd5.myworkdayjobs.com'), null,
      'the kill switch clears the previous run’s pacer');
    delete process.env.CAREER_OPS_HOST_PACING;
    await runEnScan({ writeFiles: false, onLog: () => {} });
    assert.equal(pacerForHost('visa.wd5.myworkdayjobs.com'), null,
      'a normal run reconfigures pacing from portals.yml (unset → off)');
  } finally {
    delete process.env.CAREER_OPS_HOST_PACING;
    resetHostPacing();
  }
});

function callsAfterSweep(logs) {
  // The sweep log of Steady Co (a "✓" line) must precede the retry-round
  // notice: the deferred pass runs after the WHOLE sweep, transient pass
  // included.
  const steadyDone = logs.findIndex((l) => l.includes('Steady Co') && l.includes('✓'));
  const roundNotice = logs.findIndex((l) => /retry round 1 of 1/.test(l));
  return steadyDone !== -1 && roundNotice !== -1 && steadyDone < roundNotice;
}

// CAR-256 (parent parity, upstream #6636) — a board cut short is CALLed OUT in
// the run summary (the parent's "only PARTLY read" block) and lands in the
// scan result's partialSources with the reason + counts, so a partial read is
// never silently presented as the whole board.
test('a partly-read board gets the run-summary call-out and lands in partialSources', async () => {
  const jobs = [{ title: 'Senior Kotlin Engineer', url: 'https://example.com/cap/1' }];
  jobs.truncated = { reason: 'page-cap', fetched: 1, total: 340 };
  const capped = makeAdapter('zz-car256-cap', async () => jobs);
  ALL_ADAPTERS.unshift(capped);
  try {
    writePortals([
      'tracked_companies:',
      '  - name: Capped Co',
      '    provider: zz-car256-cap',
    ]);
    const logs = [];
    const result = await runEnScan({ writeFiles: false, onLog: (s, l) => logs.push(`${s}:${l}`) });
    assert.deepEqual(result.partialSources, [
      { company: 'Capped Co', reason: 'page-cap', fetched: 1, total: 340, source: 'truncated' },
    ]);
    assert.ok(result.truncatedSources.includes('Capped Co'), 'the bare-name snapshot shape is kept');
    assert.ok(
      logs.some((l) => /board\(s\) only PARTLY read/.test(l)),
      `the run summary flags the partly-read boards: ${JSON.stringify(logs)}`,
    );
    assert.ok(
      logs.some((l) => /•\s+Capped Co \(page-cap, 1 of 340\)/.test(l)),
      `the run summary names the board with its reason + counts: ${JSON.stringify(logs)}`,
    );
    assert.equal(result.errors.length, 0, 'a partial read is not a failure');
  } finally {
    ALL_ADAPTERS.splice(ALL_ADAPTERS.indexOf(capped), 1);
  }
});

// CAR-337 (parent #7464) — an aborted scan must not forge a recovery: a board
// that was never re-requested keeps its failure and its error line, and is
// never listed among the recovered boards. Guards both retry passes.
test('a scan aborted before a deferred retry round keeps its rate-limited board failed (never recovered)', async () => {
  let attempts = 0;
  const refused = makeAdapter('zz-car337-abort', async () => {
    attempts++;
    const err = new Error('HTTP 429');
    err.status = 429;
    throw err;
  });
  ALL_ADAPTERS.unshift(refused);
  try {
    writePortals([
      'rate_limit_retry:',
      '  rounds: 3',
      '  base_delay_s: 5',
      '  max_delay_s: 5',
      '  concurrency: 1',
      'tracked_companies:',
      '  - name: Aborted Co',
      '    provider: zz-car337-abort',
    ]);
    const ctrl = new AbortController();
    const logs = [];
    const result = await runEnScan({
      writeFiles: false,
      signal: ctrl.signal,
      onLog: (s, l) => {
        logs.push(`${s}:${l}`);
        if (/retry round 1 of 3/.test(l)) ctrl.abort();
      },
    });
    assert.equal(attempts, 1, 'aborted before the retry request');
    assert.deepEqual(result.failedBoards, [
      { company: 'Aborted Co', reason: 'HTTP 429', kind: 'rate_limited' },
    ]);
    assert.deepEqual(result.recoveredBoards, []);
    assert.ok(result.errors.some((e) => e.startsWith('Aborted Co:')),
      `the sweep error is kept: ${JSON.stringify(result.errors)}`);
    assert.ok(!logs.some((l) => /failed in the sweep and were read on retry/.test(l)),
      `no false recovered line: ${JSON.stringify(logs)}`);
    assert.ok(!logs.some((l) => /still refused after/.test(l)),
      'an aborted scan claims no retry round it did not run');
  } finally {
    ALL_ADAPTERS.splice(ALL_ADAPTERS.indexOf(refused), 1);
  }
});

test('a scan aborted during the transient retry gap keeps the board failed (never recovered)', async () => {
  let attempts = 0;
  const flaky = makeAdapter('zz-car337-gap-abort', async () => {
    attempts++;
    throw new Error('fetch failed');
  });
  ALL_ADAPTERS.unshift(flaky);
  const prevGap = process.env.CAREER_OPS_TRANSIENT_RETRY_GAP_MS;
  process.env.CAREER_OPS_TRANSIENT_RETRY_GAP_MS = '100';
  try {
    writePortals([
      'tracked_companies:',
      '  - name: Gap Abort Co',
      '    provider: zz-car337-gap-abort',
    ]);
    const ctrl = new AbortController();
    const result = await runEnScan({
      writeFiles: false,
      signal: ctrl.signal,
      onLog: (_s, l) => {
        if (/retrying 1 board\(s\) that failed on a transient error/.test(l)) {
          setTimeout(() => ctrl.abort(), 10);
        }
      },
    });
    assert.equal(attempts, 1, 'aborted before the retry request');
    assert.equal(result.failedBoards.length, 1);
    assert.equal(result.failedBoards[0].company, 'Gap Abort Co');
    assert.deepEqual(result.recoveredBoards, []);
    assert.ok(result.errors.some((e) => e.startsWith('Gap Abort Co:')),
      `the sweep error is kept: ${JSON.stringify(result.errors)}`);
  } finally {
    if (prevGap === undefined) delete process.env.CAREER_OPS_TRANSIENT_RETRY_GAP_MS;
    else process.env.CAREER_OPS_TRANSIENT_RETRY_GAP_MS = prevGap;
    ALL_ADAPTERS.splice(ALL_ADAPTERS.indexOf(flaky), 1);
  }
});

test('a recovered board never drops a same-named still-failed board from the snapshot carry-over', async () => {
  let recoveredAttempts = 0;
  let failingAttempts = 0;
  const recovering = makeAdapter('zz-car337-twin-recover', async () => {
    recoveredAttempts++;
    if (recoveredAttempts === 1) { const e = new Error('HTTP 429'); e.status = 429; throw e; }
    return [{ title: 'Senior Recovered Engineer', url: 'https://example.com/twin/recovered' }];
  });
  const failing = makeAdapter('zz-car337-twin-fail', async () => {
    failingAttempts++;
    const e = new Error('HTTP 403'); e.status = 403; throw e;
  });
  ALL_ADAPTERS.unshift(recovering, failing);
  const oldRow = { company: 'Twin Co', title: 'Senior Old Engineer', url: 'https://example.com/twin/old' };
  writeFileSync(resolve(dir, 'data', 'last-scan.json'), JSON.stringify({
    en: { kind: 'en', when: '2026-01-01T00:00:00Z', fresh: [], filtered: [oldRow], errors: [] },
  }));
  try {
    writePortals([
      ...rateLimitPolicy(1),
      'tracked_companies:',
      '  - name: Twin Co',
      '    provider: zz-car337-twin-recover',
      '  - name: Twin Co',
      '    provider: zz-car337-twin-fail',
    ]);
    const result = await runEnScan({ writeFiles: true, onLog: () => {} });
    assert.equal(recoveredAttempts, 2, 'one of the two same-named boards recovered on retry');
    assert.equal(failingAttempts, 1, 'the other same-named board failed permanently (not retried)');
    assert.equal(result.failedBoards.filter((b) => b.company === 'Twin Co').length, 1);
    const snap = JSON.parse(readFileSync(resolve(dir, 'data', 'last-scan.json'), 'utf8')).en;
    const urls = snap.filtered.map((j) => j.url).sort();
    assert.ok(urls.includes('https://example.com/twin/recovered'), `recovered row saved: ${JSON.stringify(urls)}`);
    assert.ok(urls.includes('https://example.com/twin/old'), `still-failed same-named board keeps its previous rows: ${JSON.stringify(urls)}`);
  } finally {
    ALL_ADAPTERS.splice(ALL_ADAPTERS.indexOf(recovering), 1);
    ALL_ADAPTERS.splice(ALL_ADAPTERS.indexOf(failing), 1);
  }
});

test('a 503 challenge is rate_limited even with the deferred pass off — never transient-retried', async () => {
  let attempts = 0;
  const challenged503 = makeAdapter('zz-car337-503-challenge', async () => {
    attempts++;
    const err = new Error('HTTP 503 (Cloudflare challenge, cf-mitigated: challenge)');
    err.status = 503;
    err.cfMitigated = 'challenge';
    throw err;
  });
  ALL_ADAPTERS.unshift(challenged503);
  try {
    writePortals([
      ...rateLimitPolicy(0),
      'tracked_companies:',
      '  - name: Challenge 503 Co',
      '    provider: zz-car337-503-challenge',
    ]);
    const result = await runEnScan({ writeFiles: false, onLog: () => {} });
    assert.equal(attempts, 1, 'a challenge is not a transient retry, even with rounds: 0');
    assert.deepEqual(result.failedBoards, [
      { company: 'Challenge 503 Co', reason: 'HTTP 503 (Cloudflare challenge, cf-mitigated: challenge)', kind: 'rate_limited' },
    ]);
  } finally {
    ALL_ADAPTERS.splice(ALL_ADAPTERS.indexOf(challenged503), 1);
  }
});
