// sitemap-crawl-delay.test.mjs — a robots.txt Crawl-delay is a pace the host
// asked for, and the sitemap source honours it as stated (parent #7369 port).
//
// `robotsAllows()` (server/lib/robots-check.mjs) returns `crawlDelay` (seconds,
// or null) for our product token, and the sitemap source paced every host at a
// fixed 250 ms regardless. Two rules follow from taking the statement seriously:
//
//   - the stated delay is never shortened. Pacing faster than the host asked is
//     how a user agent gets blocked, so a value too long to honour refuses the
//     board rather than being trimmed to something the host never agreed to.
//   - the gap is between individual requests, not between groups of them. A
//     parallel batch starts its members together, so the host sees three
//     requests with no gap and then a pause.
//
// The robots-check cases mirror the parent's tests/robots-check.test.mjs
// (Crawl-delay section) and tests/robots-check-crawl-delay-groups.test.mjs:
// `crawlDelaySeconds` picks the own group's value, else the `*` group's, and a
// Crawl-delay line closes its User-agent record so a later group's rules cannot
// leak into it.
//
// Run:  node --test tests/sitemap-crawl-delay.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  detailPaceMs,
  crawlDelayRefusal,
  paceRequests,
  MAX_CRAWL_DELAY_S,
  fetchSitemap,
} from '../server/lib/sources/sitemap.mjs';
import {
  robotsAllows,
  isPathAllowed,
  crawlDelaySeconds,
  ROBOTS_PRODUCT_TOKEN,
} from '../server/lib/robots-check.mjs';
import { _setGuardLookup } from '../server/lib/http-json.mjs';
import { withBoardResponseCache, boardCacheStats } from '../server/lib/board-response-cache.mjs';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const fixture = (name) => readFileSync(resolve(__dirname, 'fixtures', name), 'utf8');

const DEFAULT_PACE = 250;
const JOB_PATH = '^/jobs/(?<posting_id>\\d+)/(?<slug>[^/]+)/?$';
const ENTRY = {
  name: 'Acme',
  provider: 'sitemap',
  careers_url: 'https://careers.example.com/jobs/',
  sitemap: { url: 'https://careers.example.com/sitemap.xml', job_path: JOB_PATH },
};
const allowAll = async () => ({ allowed: true, code: 'robots_allowed', reason: 'permits' });

// ── detailPaceMs: the stated delay is used as given, never shortened ─────────

test('no stated Crawl-delay keeps the default pace', () => {
  assert.equal(detailPaceMs({ crawlDelay: null }), DEFAULT_PACE);
  assert.equal(detailPaceMs({}), DEFAULT_PACE);
  assert.equal(detailPaceMs(undefined), DEFAULT_PACE);
  assert.equal(detailPaceMs({ crawlDelay: 0 }), DEFAULT_PACE);
});

test('a stated Crawl-delay is used as given', () => {
  assert.equal(detailPaceMs({ crawlDelay: 1 }), 1_000);
  assert.equal(detailPaceMs({ crawlDelay: 2.5 }), 2_500);
  assert.equal(detailPaceMs({ crawlDelay: MAX_CRAWL_DELAY_S }), MAX_CRAWL_DELAY_S * 1_000);
});

test('a sub-millisecond statement never speeds the pace up', () => {
  // Crawl-delay 0.1 is 100 ms, below the floor this source already applies.
  assert.equal(detailPaceMs({ crawlDelay: 0.1 }), DEFAULT_PACE);
});

// ── crawlDelayRefusal: a delay too long to honour refuses the board ─────────

test('a delay at the limit is honoured, not refused', () => {
  assert.equal(crawlDelayRefusal({ crawlDelay: MAX_CRAWL_DELAY_S }), null);
  assert.equal(crawlDelayRefusal({ crawlDelay: 5 }), null);
  assert.equal(crawlDelayRefusal({ crawlDelay: null }), null);
  assert.equal(crawlDelayRefusal({}), null);
});

test('a delay past the limit refuses the board instead of being shortened', () => {
  const why = crawlDelayRefusal({ crawlDelay: 86_400 });
  assert.match(why, /86400s/);
  assert.match(why, new RegExp(`${MAX_CRAWL_DELAY_S}s`));

  // The pace function still reports what the host asked for. Nothing shortens
  // it and then fetches anyway; the caller refuses before it gets that far.
  assert.equal(detailPaceMs({ crawlDelay: 86_400 }), 86_400_000);
  assert.notEqual(crawlDelayRefusal({ crawlDelay: MAX_CRAWL_DELAY_S + 1 }), null);
});

test('a number too long for a finite float still refuses, never falls back to the default pace', async () => {
  // 309 nines parse to Infinity. The host asked for an effectively infinite
  // gap, which is over the limit — not "no delay stated".
  const body = `User-agent: *\nCrawl-delay: ${'9'.repeat(309)}\n`;
  assert.equal(crawlDelaySeconds(body, ROBOTS_PRODUCT_TOKEN), Infinity);
  assert.notEqual(crawlDelayRefusal({ crawlDelay: Infinity }), null);
  assert.equal(detailPaceMs({ crawlDelay: Infinity }), Infinity);

  let fetchCalls = 0;
  await assert.rejects(
    () => fetchSitemap(ENTRY.sitemap.url, {
      company: ENTRY,
      robotsGate: async () => ({ allowed: true, code: 'robots_allowed', reason: 'permits', crawlDelay: crawlDelaySeconds(body, ROBOTS_PRODUCT_TOKEN) }),
      fetchImpl: async () => { fetchCalls += 1; return { ok: true, status: 200, headers: { get: () => null }, text: async () => '<urlset></urlset>' }; },
      sleep: async () => {},
    }),
    /more than the 60s/,
  );
  assert.equal(fetchCalls, 0);
});

// ── paceRequests: the gap is between individual requests ─────────────────────

test('the paced view leaves the stated gap before every request after the first', async () => {
  // The gap is a property of the host, not of one kind of request, so the root
  // sitemap, each child sitemap and each detail page all pass through this. The
  // sleep is injected, so the case asserts the wait it asks for without waiting.
  // paceRequests reads Date.now(), so the clock is faked too: the stubbed sleep
  // advances it by the wait it was asked for, and a slow CI runner cannot add
  // time between two requests.
  const realNow = Date.now;
  // paceRequests starts with last = 0, so the clock starts well above the gap;
  // otherwise the first request would look like it still has to wait.
  let clock = 1_000_000;
  Date.now = () => clock;
  try {
    const calls = [];
    const waits = [];
    const ctx = {
      async fetchText(url) { calls.push(url); return 'x'; },
      async sleep(ms) { waits.push(ms); clock += ms; },
    };

    const paced = paceRequests(ctx, 1_000);
    await paced.fetchText('root');
    await paced.fetchText('child');
    await paced.fetchText('detail');

    assert.deepEqual(calls, ['root', 'child', 'detail']);
    assert.deepEqual(waits, [1_000, 1_000], 'the first request is not delayed, the next two wait the stated gap');
  } finally {
    Date.now = realNow;
  }
});

test('the paced view does not swallow a failed request', async () => {
  const ctx = {
    async fetchText() { throw new Error('boom'); },
    async sleep() {},
  };
  await assert.rejects(() => paceRequests(ctx, 10).fetchText('x'), /boom/);
});

// ── fetchSitemap wiring: the verdict's Crawl-delay decides the pace ──────────

test('a Crawl-delay past the limit refuses before the root sitemap is fetched', async () => {
  let fetchCalls = 0;
  let gateCalls = 0;
  let message = '';
  try {
    await fetchSitemap(ENTRY.sitemap.url, {
      company: ENTRY,
      robotsGate: async () => { gateCalls += 1; return { allowed: true, code: 'robots_allowed', reason: 'permits', crawlDelay: 86_400 }; },
      fetchImpl: async () => { fetchCalls += 1; return { ok: true, status: 200, headers: { get: () => null }, text: async () => '<urlset></urlset>' }; },
      sleep: async () => {},
    });
  } catch (err) { message = err.message; }
  assert.match(message, /robots\.txt asks for 86400s between requests, more than the 60s/);
  assert.match(message, /not fetching https:\/\/careers\.example\.com\/sitemap\.xml/);
  assert.equal(gateCalls, 1);
  assert.equal(fetchCalls, 0);
});

test('a stated Crawl-delay paces every request the source makes', async () => {
  // With a constant fake clock every request after the first owes exactly the
  // stated gap: last is stamped at the same fake instant, so waitMs is the
  // pace itself. Crawl-delay 1 → 1000 ms; one root read and two detail pages.
  const realNow = Date.now;
  Date.now = () => 1_000_000;
  const sleeps = [];
  const detailCalls = [];
  try {
    const jobs = await fetchSitemap(ENTRY.sitemap.url, {
      company: { ...ENTRY, sitemap: { ...ENTRY.sitemap, fetchDetails: true, detailLimit: 2 } },
      robotsGate: async () => ({ allowed: true, code: 'robots_allowed', reason: 'permits', crawlDelay: 1 }),
      fetchImpl: async (url) => {
        if (url === ENTRY.sitemap.url) return { ok: true, status: 200, headers: { get: () => null }, text: async () => fixture('sitemap-employer-urlset.xml') };
        detailCalls.push(url);
        return { ok: true, status: 200, headers: { get: () => null }, text: async () => fixture('sitemap-employer-detail.html') };
      },
      sleep: async (ms) => { sleeps.push(ms); },
      titleWanted: () => true,
    });
    assert.equal(jobs.length, 10);
    assert.equal(detailCalls.length, 2);
    assert.deepEqual(sleeps, [1_000, 1_000], 'root → detail 1 and detail 1 → detail 2 both wait the stated 1 s');
  } finally {
    Date.now = realNow;
  }
});

test('a retried request waits for its slot again — a retry is a request the host sees', async () => {
  // The root sitemap answers 503 twice, then 200. Crawl-delay 10 → 10 s between
  // requests. The retry wrapper's own backoff is a real timer this fake clock
  // cannot see; what the clock does see is the pacer's wait, so every attempt
  // after the first must start exactly one stated gap after the previous one
  // ended — never at the retry wrapper's default half-second.
  const realNow = Date.now;
  let clock = 1_000_000;
  Date.now = () => clock;
  const starts = [];
  let attempts = 0;
  try {
    const jobs = await fetchSitemap(ENTRY.sitemap.url, {
      company: ENTRY,
      robotsGate: async () => ({ allowed: true, code: 'robots_allowed', reason: 'permits', crawlDelay: 10 }),
      fetchImpl: async () => {
        starts.push(clock - 1_000_000);
        attempts += 1;
        if (attempts < 3) return { ok: false, status: 503, headers: { get: () => null }, text: async () => '' };
        return { ok: true, status: 200, headers: { get: () => null }, text: async () => '<urlset></urlset>' };
      },
      // The stubbed sleep advances the clock by the wait it was asked for.
      sleep: async (ms) => { clock += ms; },
    });
    assert.deepEqual(jobs, []);
  } finally {
    Date.now = realNow;
  }
  assert.equal(attempts, 3);
  assert.deepEqual(starts, [0, 10_000, 20_000]);
});

test('a Retry-After shorter than the stated gap does not bring a detail retry in early', async () => {
  // Crawl-delay 2 → 2 s. The detail page answers 429 with `Retry-After: 1`.
  // The retry wrapper honours the header and waits its second; the pacer then
  // holds the attempt until the stated gap has passed, as for every request.
  const realNow = Date.now;
  let clock = 1_000_000;
  Date.now = () => clock;
  const sleeps = [];
  let detailAttempts = 0;
  try {
    const jobs = await fetchSitemap(ENTRY.sitemap.url, {
      company: { ...ENTRY, sitemap: { ...ENTRY.sitemap, fetchDetails: true, detailLimit: 1 } },
      robotsGate: async () => ({ allowed: true, code: 'robots_allowed', reason: 'permits', crawlDelay: 2 }),
      fetchImpl: async (url) => {
        if (url === ENTRY.sitemap.url) return { ok: true, status: 200, headers: { get: () => null }, text: async () => fixture('sitemap-employer-urlset.xml') };
        detailAttempts += 1;
        if (detailAttempts < 2) return { ok: false, status: 429, headers: { get: (name) => (name === 'retry-after' ? '1' : null) }, text: async () => '' };
        return { ok: true, status: 200, headers: { get: () => null }, text: async () => fixture('sitemap-employer-detail.html') };
      },
      sleep: async (ms) => { sleeps.push(ms); clock += ms; },
    });
    assert.equal(jobs.length, 10);
  } finally {
    Date.now = realNow;
  }
  assert.equal(detailAttempts, 2);
  // root → detail, then the failed detail → its retry: both wait the stated 2 s.
  assert.deepEqual(sleeps, [2_000, 2_000]);
});

test('inside the board-response cache the paced transport paces every attempt and never deadlocks', async () => {
  // The EN scanner opens this cache scope around its company loop, and the
  // paced view sits under the cache's loader there. Two reads of one index in
  // one scope: a child sitemap that answers 503 once, then a stale entry
  // revalidated with If-None-Match. Five transport calls, and every one after
  // a fetch's first waits for its slot — the revalidation request too, since
  // the host sees it like any other.
  const INDEX = '<sitemapindex><sitemap><loc>https://careers.example.com/sitemap-jobs-1.xml</loc></sitemap></sitemapindex>';
  const CHILD = '<urlset><url><loc>https://careers.example.com/jobs/1/manager/</loc></url></urlset>';
  const realNow = Date.now;
  let clock = 1_000_000;
  Date.now = () => clock;
  const calls = [];
  const sleeps = [];
  const fetchImpl = async (url, init = {}) => {
    const headers = { get: (name) => (name === 'etag' ? (url.endsWith('/sitemap.xml') ? '"a"' : '"b"') : null) };
    calls.push(init.headers?.['if-none-match'] ?? null);
    if (init.headers?.['if-none-match']) return { ok: false, status: 304, headers, text: async () => '' };
    // The child's first read answers 503 once.
    if (!url.endsWith('/sitemap.xml') && calls.filter((value) => value === null).length === 2) {
      return { ok: false, status: 503, headers, text: async () => '' };
    }
    return { ok: true, status: 200, headers, text: async () => (url.endsWith('/sitemap.xml') ? INDEX : CHILD) };
  };
  const company = { ...ENTRY, sitemap: { ...ENTRY.sitemap, index_filter: 'sitemap-jobs' } };
  const opts = {
    company,
    robotsGate: async () => ({ allowed: true, code: 'robots_allowed', reason: 'permits', crawlDelay: 2 }),
    fetchImpl,
    sleep: async (ms) => { sleeps.push(ms); clock += ms; },
  };
  let timer;
  try {
    // The stats live in the scope, so they are read before it closes.
    const { rows, stats } = await Promise.race([
      withBoardResponseCache({ ttlMs: 0 }, async () => {
        const first = await fetchSitemap(ENTRY.sitemap.url, opts);
        const second = await fetchSitemap(ENTRY.sitemap.url, opts);
        return { rows: [first.length, second.length], stats: boardCacheStats() };
      }),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('deadlocked inside the board-response cache scope')), 5_000);
      }),
    ]);
    assert.deepEqual(rows, [1, 1]);
    // root, child (503), child again; then both revalidated.
    assert.deepEqual(calls, [null, null, null, '"a"', '"b"']);
    assert.deepEqual(stats, { hits: 0, misses: 2, revalidated: 2 });
  } finally {
    clearTimeout(timer);
    Date.now = realNow;
  }
  // A fetch's first request owes nothing; the child, its retry and the second
  // fetch's revalidating child read each wait the stated 2 s.
  assert.deepEqual(sleeps, [2_000, 2_000, 2_000]);
});

test('the paced transport keeps the DNS-rebinding guard on the real path', async () => {
  // The paced view is the retry wrapper's transport, so the guard a sitemap
  // request passes is the one its one-attempt transport runs. With the default
  // transport (no fetchImpl injected) a hostname that resolves into private
  // space is refused BEFORE a request is made. globalThis.fetch is replaced, so
  // nothing can reach the network whichever way this case goes.
  const realFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => { calls += 1; return new Response('<urlset></urlset>'); };
  const undoLookup = _setGuardLookup(async () => [{ address: '10.0.0.5', family: 4 }]);
  try {
    await assert.rejects(
      () => fetchSitemap(ENTRY.sitemap.url, { company: ENTRY, robotsGate: allowAll }),
      (e) => e.code === 'ECAREEROPS_BLOCKED_ADDRESS',
    );
  } finally {
    undoLookup();
    globalThis.fetch = realFetch;
  }
  assert.equal(calls, 0, 'the guard refuses before the transport is called');
});

// ── robots-check: crawlDelaySeconds + the verdict carries it ─────────────────

const PUBLIC = ['93.184.215.14'];

/** A fetch-like transport answering from a table keyed by URL. */
function transport(table) {
  const calls = [];
  const fetchImpl = async (url) => {
    calls.push(url);
    const entry = typeof table === 'function' ? await table(url) : table[url];
    if (entry instanceof Error) throw entry;
    if (!entry) return { status: 404, headers: { get: () => null }, text: async () => '' };
    return {
      status: entry.status ?? 200,
      headers: { get: () => (entry.location ? entry.location : null) },
      text: async () => entry.body ?? '',
    };
  };
  return { fetchImpl, calls };
}

/** robotsAllows with a fresh cache, a public resolver and a canned robots.txt. */
async function gate(url, body) {
  const origin = new URL(url).origin;
  const { fetchImpl } = transport({ [`${origin}/robots.txt`]: { body } });
  return robotsAllows(url, { fetchImpl, resolver: async () => PUBLIC, cache: new Map() });
}

test('Crawl-delay: the own group wins over *, and * applies when there is none', () => {
  const body = 'User-agent: *\nCrawl-delay: 5\nDisallow: /api/\n\nUser-agent: career-ops\nCrawl-delay: 2\nAllow: /\n';
  assert.equal(crawlDelaySeconds(body, ROBOTS_PRODUCT_TOKEN), 2);
  assert.equal(crawlDelaySeconds(body, 'otherbot'), 5);
});

test('Crawl-delay: absent, malformed or negative reads as none; the first value in a group wins', () => {
  assert.equal(crawlDelaySeconds('User-agent: *\nDisallow: /api/\n', ROBOTS_PRODUCT_TOKEN), null);
  assert.equal(crawlDelaySeconds('User-agent: *\nCrawl-delay: soon\nCrawl-delay: -3\n', ROBOTS_PRODUCT_TOKEN), null);
  assert.equal(crawlDelaySeconds('Crawl-delay: 9\nUser-agent: *\nAllow: /\n', ROBOTS_PRODUCT_TOKEN), null);
  assert.equal(crawlDelaySeconds('User-agent: *\nCrawl-delay: 1.5 # polite\n', ROBOTS_PRODUCT_TOKEN), 1.5);
  assert.equal(crawlDelaySeconds('User-agent: *\nCrawl-delay: 7\nCrawl-delay: 9\n', ROBOTS_PRODUCT_TOKEN), 7);
});

test('an allowed verdict carries the Crawl-delay; a denied one does not', async () => {
  const allowed = await gate('https://example.com/c', 'User-agent: *\nCrawl-delay: 3\nDisallow: /api/\n');
  assert.deepEqual([allowed.allowed, allowed.crawlDelay], [true, 3]);
  const none = await gate('https://example.com/c', 'User-agent: *\nDisallow: /api/\n');
  assert.deepEqual([none.allowed, none.crawlDelay], [true, null]);
  const denied = await gate('https://example.com/api/x', 'User-agent: *\nCrawl-delay: 3\nDisallow: /api/\n');
  assert.deepEqual([denied.allowed, 'crawlDelay' in denied], [false, false]);
});

// ── robots-check: a Crawl-delay line closes its User-agent record ────────────

test('a Crawl-delay-only * group does not inherit Disallow rules from the following agent group', async () => {
  const body = [
    'User-agent: *',
    'Crawl-delay: 5',
    '',
    'User-agent: GPTBot',
    'Disallow: /',
    '',
  ].join('\n');

  assert.equal(isPathAllowed(body, ROBOTS_PRODUCT_TOKEN, '/jobs/123'), true);
  assert.equal(isPathAllowed(body, '*', '/jobs/123'), true);
  assert.equal(isPathAllowed(body, 'GPTBot', '/jobs/123'), false);
  assert.equal(crawlDelaySeconds(body, ROBOTS_PRODUCT_TOKEN), 5);
  assert.equal(crawlDelaySeconds(body, 'GPTBot'), 5);

  const verdict = await gate('https://example.com/jobs/123', body);
  assert.deepEqual([verdict.allowed, verdict.code, verdict.crawlDelay], [true, 'robots_allowed', 5]);
});

test('a Crawl-delay-only named group does not inherit Disallow rules from the next group', () => {
  const body = [
    'User-agent: career-ops',
    'Crawl-delay: 2',
    '',
    'User-agent: BadBot',
    'Disallow: /',
    '',
  ].join('\n');

  assert.equal(isPathAllowed(body, ROBOTS_PRODUCT_TOKEN, '/jobs/123'), true);
  assert.equal(isPathAllowed(body, 'BadBot', '/jobs/123'), false);
  assert.equal(crawlDelaySeconds(body, ROBOTS_PRODUCT_TOKEN), 2);
});

test('a malformed Crawl-delay closes its User-agent block so a later group delay cannot leak into *', () => {
  const body = [
    'User-agent: *',
    'Crawl-delay: invalid',
    '',
    'User-agent: SlowBot',
    'Crawl-delay: 60',
    '',
  ].join('\n');

  assert.equal(crawlDelaySeconds(body, ROBOTS_PRODUCT_TOKEN), null);
  assert.equal(crawlDelaySeconds(body, 'SlowBot'), 60);
});

test('multiple User-agent lines before Crawl-delay share the delay without merging into the next group', () => {
  const body = [
    'User-agent: AlphaBot',
    'User-agent: BetaBot',
    'Crawl-delay: 3',
    '',
    'User-agent: GammaBot',
    'Disallow: /',
    '',
  ].join('\n');

  assert.equal(isPathAllowed(body, 'AlphaBot', '/jobs'), true);
  assert.equal(isPathAllowed(body, 'BetaBot', '/jobs'), true);
  assert.equal(isPathAllowed(body, 'GammaBot', '/jobs'), false);
  assert.equal(crawlDelaySeconds(body, 'AlphaBot'), 3);
  assert.equal(crawlDelaySeconds(body, 'BetaBot'), 3);
  assert.equal(crawlDelaySeconds(body, 'GammaBot'), null);
});

test('Crawl-delay followed by Disallow in the same group still binds that group and separates the next', () => {
  const body = [
    'User-agent: career-ops',
    'Crawl-delay: 2',
    'Disallow: /private',
    '',
    'User-agent: *',
    'Disallow: /',
    '',
  ].join('\n');

  assert.equal(isPathAllowed(body, ROBOTS_PRODUCT_TOKEN, '/jobs'), true);
  assert.equal(isPathAllowed(body, ROBOTS_PRODUCT_TOKEN, '/private'), false);
  assert.equal(isPathAllowed(body, 'OtherBot', '/jobs'), false);
  assert.equal(crawlDelaySeconds(body, ROBOTS_PRODUCT_TOKEN), 2);
});

test('a named group with only Crawl-delay still falls back to * path rules', () => {
  const body = [
    'User-agent: *',
    'Disallow: /',
    '',
    'User-agent: career-ops',
    'Crawl-delay: 2',
    '',
  ].join('\n');

  assert.equal(isPathAllowed(body, ROBOTS_PRODUCT_TOKEN, '/jobs'), false);
  assert.equal(crawlDelaySeconds(body, ROBOTS_PRODUCT_TOKEN), 2);
});
