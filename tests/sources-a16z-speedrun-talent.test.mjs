/**
 * a16z Speedrun talent-network source + adapter tests (parent career-ops
 * providers/a16z-speedrun-talent.mjs parity). Board-wide, zero-auth JSON
 * aggregator paged 0-indexed off `{FEED_URL}?page=N&source=career-ops`.
 * CI-isolated: fake fetchImpl serving canned JSON, no network.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeSpeedrunJob,
  parseSpeedrunJobs,
  fetchSpeedrunTalent,
  assertSpeedrunUrl,
  applyUrlOf,
  FEED_URL,
  MAX_RESULTS,
  meta,
} from '../server/lib/sources/a16z-speedrun-talent.mjs';
import { a16zSpeedrunTalentAdapter } from '../server/lib/portals/adapters/a16z-speedrun-talent.mjs';
import { DESCRIPTION_CAP } from '../server/lib/html-to-text.mjs';

// --- canned record + fake fetch (fetchJson expects res.ok + res.json()) -----
const mkRec = (n, page = 0, extra = {}) => ({
  id: `${page}-${n}`,
  title: `Role ${n}`,
  company: `Co ${n}`,
  url: `https://speedrun-talent-network.com/jobs/p${page}-${n}`,
  location: 'New York, NY',
  remote: false,
  published_at: '2026-07-01T00:00:00.000Z',
  ...extra,
});

// pages: array indexed by 0-based page number. A page past the end → { jobs: [] }.
const mkFetch = (pages) => {
  const calls = [];
  const fetchImpl = async (url, opts) => {
    calls.push({ url, opts });
    const page = Number(new URL(url).searchParams.get('page'));
    const body = pages[page] ?? { jobs: [], total_pages: pages.length };
    return { ok: true, json: async () => body };
  };
  return { calls, fetchImpl };
};

// Capture console.error emitted while `fn` runs (the truncation warning path).
async function withCapturedErrors(fn) {
  const warnings = [];
  const real = console.error;
  console.error = (...args) => warnings.push(args.join(' '));
  try {
    const result = await fn();
    return { result, warnings };
  } finally {
    console.error = real;
  }
}

// ---------------------------------------------------------------------------
// meta + adapter identity
// ---------------------------------------------------------------------------
test('meta: value/label/region + adapter identity + FEED_URL', () => {
  assert.equal(meta.value, 'a16z-speedrun-talent');
  assert.equal(meta.label, 'a16z Speedrun');
  assert.equal(meta.region, 'en');
  assert.equal(a16zSpeedrunTalentAdapter.id, 'a16z-speedrun-talent');
  assert.equal(a16zSpeedrunTalentAdapter.label, 'a16z Speedrun');
  assert.equal(FEED_URL, 'https://speedrun-talent-network.com/api/v1/jobs');
});

// ---------------------------------------------------------------------------
// normalizeSpeedrunJob — field mapping into the rich web-ui job shape
// ---------------------------------------------------------------------------
test('normalizeSpeedrunJob: full record → 12-field web-ui job shape', () => {
  const job = normalizeSpeedrunJob(
    {
      id: 'abc123',
      title: '  Founding Engineer  ',
      url: 'https://speedrun-talent-network.com/jobs/founding-engineer-light-abc123',
      company: '  Light  ',
      location: '  New York, NY  ',
      remote: false,
      published_at: '2026-07-01T12:00:00.000Z',
    },
    'Fallback',
  );
  const fields = ['id', 'title', 'company', 'url', 'salary', 'location',
    'isRemote', 'workplaceType', 'relocates', 'date', 'snippet', 'source'];
  for (const f of fields) {
    assert.ok(Object.prototype.hasOwnProperty.call(job, f), `missing field: ${f}`);
  }
  assert.equal(job.id, 'a16z-speedrun-talent-abc123');
  assert.equal(job.title, 'Founding Engineer');
  assert.equal(job.url, 'https://speedrun-talent-network.com/jobs/founding-engineer-light-abc123');
  assert.equal(job.company, 'Light'); // record company wins over fallback
  assert.equal(job.location, 'New York, NY');
  assert.equal(job.isRemote, false);
  assert.equal(job.workplaceType, 'Onsite');
  assert.equal(job.relocates, false);
  assert.equal(job.date, '2026-07-01'); // published_at ISO → YYYY-MM-DD
  assert.equal(job.salary, '');
  assert.equal(job.snippet, '');
  assert.equal(job.source, 'a16z-speedrun-talent');
});

test('normalizeSpeedrunJob: appends "Remote" + derives isRemote/workplaceType', () => {
  const remoteLoc = normalizeSpeedrunJob({ title: 'R', url: 'https://speedrun-talent-network.com/jobs/r', location: 'SF Bay Area', remote: true });
  const remoteOnly = normalizeSpeedrunJob({ title: 'R', url: 'https://speedrun-talent-network.com/jobs/r2', location: null, remote: true });
  assert.equal(remoteLoc.location, 'SF Bay Area, Remote');
  assert.equal(remoteLoc.isRemote, true);
  assert.equal(remoteLoc.workplaceType, 'Remote');
  assert.equal(remoteOnly.location, 'Remote'); // null base location → just "Remote"
  assert.equal(remoteOnly.isRemote, true);
});

test('normalizeSpeedrunJob: company falls back entry name → constant default', () => {
  const coEntry = normalizeSpeedrunJob({ title: 'T', url: 'https://speedrun-talent-network.com/jobs/c1', company: '' }, 'Entry Name');
  const coDefault = normalizeSpeedrunJob({ title: 'T', url: 'https://speedrun-talent-network.com/jobs/c2' });
  const coBlank = normalizeSpeedrunJob({ title: 'T', url: 'https://speedrun-talent-network.com/jobs/c3' }, '   ');
  assert.equal(coEntry.company, 'Entry Name');
  assert.equal(coDefault.company, 'a16z speedrun talent network');
  assert.equal(coBlank.company, 'a16z speedrun talent network');
  // id falls back to the url when the record carries no id
  assert.equal(coDefault.id, 'a16z-speedrun-talent-https://speedrun-talent-network.com/jobs/c2');
});

// externalId (the feed's own posting id, parent #6913): the row id prefers it;
// an id that cannot be coerced (object / blank) never becomes a placeholder —
// absent beats wrong, and the url fallback is used instead.
test('normalizeSpeedrunJob: id coercion — numeric id coerced, object/blank id falls back to the url (#6913)', () => {
  const numId = normalizeSpeedrunJob({ title: 'T', url: 'https://speedrun-talent-network.com/jobs/ni', id: 42113 });
  const blankId = normalizeSpeedrunJob({ title: 'T', url: 'https://speedrun-talent-network.com/jobs/bi', id: '   ' });
  const objId = normalizeSpeedrunJob({ title: 'T', url: 'https://speedrun-talent-network.com/jobs/oi', id: {} });
  assert.equal(numId.id, 'a16z-speedrun-talent-42113', 'numeric id coerced to a string');
  assert.equal(blankId.id, 'a16z-speedrun-talent-https://speedrun-talent-network.com/jobs/bi', 'blank id → url fallback');
  assert.equal(objId.id, 'a16z-speedrun-talent-https://speedrun-talent-network.com/jobs/oi', 'object id → url fallback (no "[object Object]")');
});

// fetch() carries the feed id through to every returned row id (#6913).
test('fetchSpeedrunTalent: carries the feed id through as the row id', async () => {
  const { fetchImpl } = mkFetch([
    { jobs: [mkRec(0, 0), mkRec(1, 0)], total: 2, page: 0, page_size: 50, total_pages: 1 },
  ]);
  const jobs = await fetchSpeedrunTalent(FEED_URL, { fetchImpl, company: {} });
  assert.equal(jobs[0].id, 'a16z-speedrun-talent-0-0');
  assert.equal(jobs[1].id, 'a16z-speedrun-talent-0-1');
});

test('normalizeSpeedrunJob: date "" when published_at is absent or unparseable', () => {
  const noDate = normalizeSpeedrunJob({ title: 'T', url: 'https://speedrun-talent-network.com/jobs/nd', published_at: null });
  const badDate = normalizeSpeedrunJob({ title: 'T', url: 'https://speedrun-talent-network.com/jobs/bd', published_at: 'not-a-date' });
  assert.equal(noDate.date, '');
  assert.equal(badDate.date, '');
});

test('normalizeSpeedrunJob: host-locks url; drops off-host/non-https/no-url/empty-title/non-object', () => {
  const drops = [
    normalizeSpeedrunJob({ title: 'Off host', url: 'https://evil.example/jobs/x' }),
    normalizeSpeedrunJob({ title: 'Insecure', url: 'http://speedrun-talent-network.com/jobs/x' }),
    normalizeSpeedrunJob({ title: 'No URL' }),
    normalizeSpeedrunJob({ title: '', url: 'https://speedrun-talent-network.com/jobs/x' }),
    normalizeSpeedrunJob(null),
  ];
  assert.ok(drops.every((r) => r === null));
});

// ---------------------------------------------------------------------------
// parseSpeedrunJobs — page mapper
// ---------------------------------------------------------------------------
test('parseSpeedrunJobs: maps a page, dedups repeated urls, honors cap, tolerates non-array', () => {
  const json = { jobs: [mkRec(1), mkRec(2), mkRec(1)] }; // third record repeats url
  const jobs = parseSpeedrunJobs(json);
  assert.equal(jobs.length, 2);
  assert.ok(jobs.every((j) => j.source === 'a16z-speedrun-talent'));
  assert.equal(parseSpeedrunJobs(json, 1).length, 1); // cap honored
  assert.deepEqual(parseSpeedrunJobs(12345), []);
  assert.deepEqual(parseSpeedrunJobs({ jobs: 'nope' }), []);
  // fallbackCompany threads through into rows missing a company
  const withFallback = parseSpeedrunJobs({ jobs: [{ title: 'T', url: 'https://speedrun-talent-network.com/jobs/fb' }] }, MAX_RESULTS, 'Fallback Co');
  assert.equal(withFallback[0].company, 'Fallback Co');
});

// ---------------------------------------------------------------------------
// fetchSpeedrunTalent — pagination orchestrator
// ---------------------------------------------------------------------------
test('fetchSpeedrunTalent: 0-based paging + source=career-ops + q, stops on short page', async () => {
  const page0 = { jobs: Array.from({ length: 100 }, (_, i) => mkRec(i, 0)), total: 133, page: 0, page_size: 100, total_pages: 2 };
  const page1 = { jobs: [mkRec(100, 1), mkRec(101, 1), { title: '', url: 'https://speedrun-talent-network.com/jobs/bad' }], total: 133, page: 1, page_size: 100, total_pages: 2 };
  const { calls, fetchImpl } = mkFetch([page0, page1]);
  const jobs = await fetchSpeedrunTalent(FEED_URL, { fetchImpl, company: { name: 'a16z speedrun talent network', max_pages: 5, q: 'engineer' } });

  assert.equal(calls.length, 2);
  assert.ok(calls.every((c) => c.url.startsWith('https://speedrun-talent-network.com/api/v1/jobs?')));
  assert.ok(calls.every((c) => new URL(c.url).searchParams.get('source') === 'career-ops'));
  assert.ok(calls.every((c) => new URL(c.url).searchParams.get('q') === 'engineer'));
  assert.equal(new URL(calls[0].url).searchParams.get('page'), '0'); // 0-indexed
  assert.equal(new URL(calls[1].url).searchParams.get('page'), '1');
  assert.equal(calls[0].opts.redirect, 'error'); // SSRF-safe
  assert.equal(calls[0].opts.headers.accept, 'application/json');
  assert.equal(jobs.length, 102); // 100 + 2 valid; blank-title row dropped
  assert.equal(jobs[0].title, 'Role 0');
  assert.equal(jobs[101].title, 'Role 101');
});

test('fetchSpeedrunTalent: stops when total_pages is reached before max_pages', async () => {
  // Two full pages, total_pages=2 → stops after page 1 even though max_pages=5.
  const { calls, fetchImpl } = mkFetch([
    { jobs: Array.from({ length: 100 }, (_, i) => mkRec(i, 0)), total_pages: 2 },
    { jobs: Array.from({ length: 100 }, (_, i) => mkRec(i, 1)), total_pages: 2 },
  ]);
  const jobs = await fetchSpeedrunTalent(FEED_URL, { fetchImpl, company: { max_pages: 5 } });
  assert.equal(calls.length, 2);
  assert.equal(jobs.length, 200);
});

test('fetchSpeedrunTalent: max_pages caps ahead of total_pages', async () => {
  const full = (page) => ({ jobs: Array.from({ length: 100 }, (_, i) => mkRec(i, page)), total: 5000, total_pages: 50 });
  const { calls, fetchImpl } = mkFetch([full(0), full(1), full(2)]);
  const { result: jobs, warnings } = await withCapturedErrors(
    () => fetchSpeedrunTalent(FEED_URL, { fetchImpl, company: { max_pages: 2 } }),
  );
  assert.equal(calls.length, 2);
  assert.equal(jobs.length, 200);
  assert.ok(warnings.some((w) => w.includes('truncated at max_pages=2')));
});

test('fetchSpeedrunTalent: falls back to joined keywords[] when q: is absent', async () => {
  const { calls, fetchImpl } = mkFetch([{ jobs: [mkRec(0, 0)], total_pages: 1 }]);
  await fetchSpeedrunTalent(FEED_URL, { fetchImpl, company: { keywords: ['machine', '', 'learning'] } });
  assert.equal(new URL(calls[0].url).searchParams.get('q'), 'machine learning');
});

test('fetchSpeedrunTalent: clamps an oversized max_pages to the 1000-page cap + warns', async () => {
  // Same 100 urls every page → dedups to 100, so the ONLY bound is the page cap.
  const sameRec = (i) => ({ title: `Role ${i}`, company: `Co ${i}`, url: `https://speedrun-talent-network.com/jobs/same-${i}`, remote: false });
  const calls = [];
  const fetchImpl = async (url) => {
    calls.push(url);
    return { ok: true, json: async () => ({ jobs: Array.from({ length: 100 }, (_, i) => sameRec(i)), total: 5_000_000, total_pages: 50_000 }) };
  };
  const { warnings } = await withCapturedErrors(
    () => fetchSpeedrunTalent(FEED_URL, { fetchImpl, company: { max_pages: 999_999 } }),
  );
  assert.equal(calls.length, 1000); // clamped to MAX_PAGES_CAP (parent #36d0c44: 120 → 1000)
  assert.ok(warnings.some((w) => w.includes('truncated at max_pages=1000')));
});

test('fetchSpeedrunTalent: retries a transient page failure instead of aborting the board (#2506)', async () => {
  // First attempt at page 0 returns a transient 503; the retry succeeds, so the
  // board is scanned in full rather than aborting to nothing.
  const attempts = new Map();
  const calls = [];
  const fetchImpl = async (url) => {
    calls.push(url);
    const page = Number(new URL(url).searchParams.get('page'));
    const n = (attempts.get(page) || 0) + 1;
    attempts.set(page, n);
    if (page === 0 && n === 1) return { ok: false, status: 503 }; // transient blip
    const body = page === 0
      ? { jobs: Array.from({ length: 100 }, (_, i) => mkRec(i, 0)), total_pages: 2 }
      : { jobs: [mkRec(100, 1), mkRec(101, 1)], total_pages: 2 };
    return { ok: true, json: async () => body };
  };
  // pageDelayMs:1 → retry backoff is 1ms (no real wait) and inter-page delay is negligible.
  const jobs = await fetchSpeedrunTalent(FEED_URL, { fetchImpl, pageDelayMs: 1, company: { max_pages: 5 } });
  assert.equal(attempts.get(0), 2); // page 0 fetched twice (1 fail + 1 retry)
  assert.equal(jobs.length, 102);   // full board, not aborted
});

test('fetchSpeedrunTalent: a PERMANENT 4xx on the first page is not retried and throws', async () => {
  const calls = [];
  const fetchImpl = async (url) => { calls.push(url); return { ok: false, status: 404 }; };
  await assert.rejects(
    () => fetchSpeedrunTalent(FEED_URL, { fetchImpl, pageDelayMs: 1, company: { max_pages: 3 } }),
    /HTTP 404/,
  );
  assert.equal(calls.length, 1); // 404 is permanent — no retry
});

test('fetchSpeedrunTalent: throws on a malformed FIRST page (shape-change canary)', async () => {
  await assert.rejects(
    () => fetchSpeedrunTalent(FEED_URL, { fetchImpl: async () => ({ ok: true, json: async () => ({ nope: true }) }) }),
    /unexpected API response/,
  );
});

test('fetchSpeedrunTalent: fail-soft on a malformed LATER page (keeps earlier jobs)', async () => {
  const { fetchImpl } = mkFetch([
    { jobs: Array.from({ length: 100 }, (_, i) => mkRec(i, 0)), total: 500, total_pages: 5 },
    { nope: true }, // page 1 malformed → fail-soft, no throw
  ]);
  const jobs = await fetchSpeedrunTalent(FEED_URL, { fetchImpl, company: { max_pages: 3 } });
  assert.equal(jobs.length, 100);
});

// ---------------------------------------------------------------------------
// assertSpeedrunUrl — host lock (message-phrase regexes, never a bare host regex)
// ---------------------------------------------------------------------------
test('assertSpeedrunUrl: pins host over HTTPS; rejects off-host/non-https/invalid', () => {
  assert.equal(assertSpeedrunUrl(FEED_URL), FEED_URL);
  assert.throws(() => assertSpeedrunUrl('https://evil.com/'), /untrusted hostname/);
  assert.throws(() => assertSpeedrunUrl('http://speedrun-talent-network.com/'), /must use HTTPS/);
  assert.throws(() => assertSpeedrunUrl('not a url'), /invalid URL/);
});

// ---------------------------------------------------------------------------
// adapter — provider-selected only; endpoint default/override
// ---------------------------------------------------------------------------
test('adapter: matches only provider=a16z-speedrun-talent; buildEndpoint default/override', () => {
  assert.ok(a16zSpeedrunTalentAdapter.matches({ provider: 'a16z-speedrun-talent' }));
  assert.equal(a16zSpeedrunTalentAdapter.matches({ provider: 'himalayas' }), false);
  assert.equal(a16zSpeedrunTalentAdapter.matches({ careers_url: 'https://speedrun-talent-network.com' }), false);
  assert.equal(a16zSpeedrunTalentAdapter.buildEndpoint({ provider: 'a16z-speedrun-talent' }), FEED_URL);
  const custom = 'https://speedrun-talent-network.com/api/v1/jobs?mirror=1';
  assert.equal(a16zSpeedrunTalentAdapter.buildEndpoint({ 'a16z-speedrun-talent': custom }), custom);
  assert.equal(a16zSpeedrunTalentAdapter.buildEndpoint({ api: custom }), custom);
});

test('adapter: buildEndpoint re-validates the override host — off-host/non-https/garbage → canonical feed', () => {
  // Parity with the cryptocurrencyjobs adapter: an off-host or non-HTTPS
  // override never reaches the fetch slot; it falls back to FEED_URL rather
  // than deferring the rejection to the fetch-time assertSpeedrunUrl guard.
  const be = (c) => a16zSpeedrunTalentAdapter.buildEndpoint(c);
  assert.equal(be({ api: 'https://evil.example.com/api/v1/jobs' }), FEED_URL, 'off-host → feed');
  assert.equal(be({ 'a16z-speedrun-talent': 'https://sub.speedrun-talent-network.com/x' }), FEED_URL, 'subdomain → feed (exact host only)');
  assert.equal(be({ api: 'http://speedrun-talent-network.com/api/v1/jobs' }), FEED_URL, 'non-https → feed');
  assert.equal(be({ api: 'not a url' }), FEED_URL, 'garbage → feed');
});

// #2547 — total_pages outranks the short-page break. A board that rotates a
// listing out mid-sweep can return a 49/50 page that is NOT the last page; the
// feed's own total_pages says so, so iteration must continue.
test('fetchSpeedrunTalent: keeps paginating past a short-but-nonempty page while total_pages says there is more (#2547)', async () => {
  const pages = Array.from({ length: 6 }, (_, p) => ({
    jobs: Array.from({ length: p === 2 ? 49 : 50 }, (_, i) => mkRec(p * 50 + i, p)),
    total: 300, page: p, page_size: 50, total_pages: 6,
  }));
  const { calls, fetchImpl } = mkFetch(pages);
  const jobs = await fetchSpeedrunTalent(FEED_URL, { fetchImpl, company: { max_pages: 6 } });
  const seen = calls.map((c) => Number(new URL(c.url).searchParams.get('page')));
  assert.deepEqual(seen, [0, 1, 2, 3, 4, 5], 'must fetch all 6 pages, not stop at the short page 2');
  assert.equal(jobs.length, 299, '50*5 + 49 = 299 jobs');
});

// #2547 — trusting total_pages is only safe because an empty page ends
// iteration unconditionally: an over-reporting feed stops at the first empty
// response instead of burning the whole page budget.
test('fetchSpeedrunTalent: stops at the first empty page when total_pages over-reports (#2547)', async () => {
  const pages = [
    { jobs: Array.from({ length: 50 }, (_, i) => mkRec(i, 0)), page: 0, page_size: 50, total_pages: 50 },
    { jobs: Array.from({ length: 50 }, (_, i) => mkRec(50 + i, 1)), page: 1, page_size: 50, total_pages: 50 },
    { jobs: Array.from({ length: 50 }, (_, i) => mkRec(100 + i, 2)), page: 2, page_size: 50, total_pages: 50 },
    { jobs: [], page: 3, page_size: 50, total_pages: 50 },
  ];
  const { calls, fetchImpl } = mkFetch(pages);
  const jobs = await fetchSpeedrunTalent(FEED_URL, { fetchImpl, company: { max_pages: 20 } });
  assert.equal(calls.length, 4, 'stops at the first empty page (0,1,2,3), not up to max_pages=20');
  assert.equal(jobs.length, 150, '3 full pages of 50');
});

// ---------------------------------------------------------------------------
// C1 (parent #7133) — a max_pages cut marks the board 'page-cap', not whole
// ---------------------------------------------------------------------------

// The board must be reported as PARTLY read when max_pages truncates the feed:
// the scanner's partial-coverage log reads `jobs.truncated`, and the returned
// array — not the loop's internal one — is what gets tagged.
test('fetchSpeedrunTalent: marks the board page-cap when max_pages truncates the feed (#7133)', async () => {
  const full = (page) => ({ jobs: Array.from({ length: 50 }, (_, i) => mkRec(i, page)), total: 16830, total_pages: 337 });
  const { fetchImpl } = mkFetch([full(0), full(1)]);
  const { result: jobs } = await withCapturedErrors(
    () => fetchSpeedrunTalent(FEED_URL, { fetchImpl, company: { max_pages: 2 } }),
  );
  assert.equal(jobs.length, 100);
  assert.equal(jobs.truncated?.reason, 'page-cap');
  assert.equal(jobs.truncated?.fetched, 100);
});

// The page cap and the defensive MAX_RESULTS ceiling can coincide: at 50
// unique jobs per page, page 999 (the 1000th page) reaches MAX_RESULTS on the
// last allowed page. The MAX_RESULTS break used to exit before the cap block,
// leaving the partial sweep unmarked and unwarned.
test('fetchSpeedrunTalent: marks page-cap when MAX_RESULTS is reached on the last allowed page (#7133)', async () => {
  const fetchImpl = async (url) => {
    const page = Number(new URL(url).searchParams.get('page'));
    return {
      ok: true,
      json: async () => ({
        jobs: Array.from({ length: 50 }, (_, i) => mkRec(page * 50 + i, page)),
        total: 100000,
        page,
        page_size: 50,
        total_pages: 2000,
      }),
    };
  };
  const { result: jobs, warnings } = await withCapturedErrors(
    () => fetchSpeedrunTalent(FEED_URL, { fetchImpl, company: { max_pages: 1000 } }),
  );
  assert.equal(jobs.length, MAX_RESULTS);
  assert.equal(jobs.truncated?.reason, 'page-cap');
  assert.equal(jobs.truncated?.fetched, MAX_RESULTS);
  assert.ok(warnings.some((w) => w.includes('truncated at max_pages=1000')));
});

// A sweep that lands exactly on max_pages === total_pages is complete, not
// truncated: no false "page-cap" tag on a board read in full.
test('fetchSpeedrunTalent: leaves a sweep that exactly covers total_pages unmarked (#7133)', async () => {
  const pages = Array.from({ length: 2 }, (_, p) => ({
    jobs: Array.from({ length: 50 }, (_, i) => mkRec(p * 50 + i, p)), total: 100, total_pages: 2,
  }));
  const { fetchImpl } = mkFetch(pages);
  const jobs = await fetchSpeedrunTalent(FEED_URL, { fetchImpl, company: { max_pages: 2 } });
  assert.equal(jobs.length, 100);
  assert.equal(jobs.truncated, undefined);
});

// ---------------------------------------------------------------------------
// C4 (parent #7661) — workplaceType from the feed's workplace_type
// ---------------------------------------------------------------------------

test('normalizeSpeedrunJob: sets workplaceType from workplace_type (#7661)', () => {
  const wt = (extra) => normalizeSpeedrunJob({
    title: 'W', url: 'https://speedrun-talent-network.com/jobs/w', ...extra,
  })?.workplaceType;
  assert.equal(wt({ workplace_type: 'Remote', remote: true }), 'Remote');
  assert.equal(wt({ workplace_type: 'Hybrid', remote: false }), 'Hybrid');
  assert.equal(wt({ workplace_type: 'OnSite' }), 'Onsite');
  assert.equal(wt({ workplace_type: 'Onsite' }), 'Onsite');
  assert.equal(wt({ workplace_type: 'on-site' }), 'Onsite');
});

// The parent omits workplaceType for a null/absent/unknown workplace_type; the
// web-ui convention keeps the field ALWAYS set, so those fall back to the
// legacy `remote` boolean (the pre-#7661 behavior).
test('normalizeSpeedrunJob: a null/absent/unknown workplace_type falls back to the remote boolean (web-ui keeps the field set)', () => {
  const wt = (extra) => normalizeSpeedrunJob({
    title: 'W', url: 'https://speedrun-talent-network.com/jobs/w', ...extra,
  })?.workplaceType;
  assert.equal(wt({ workplace_type: null, remote: true }), 'Remote');
  assert.equal(wt({ remote: true }), 'Remote');
  assert.equal(wt({ workplace_type: 'Unspecified', remote: false }), 'Onsite');
  assert.equal(wt({}), 'Onsite');
});

test('normalizeSpeedrunJob: isRemote follows workplaceType once workplace_type wins (#7661)', () => {
  const job = (extra) => normalizeSpeedrunJob({
    title: 'W', url: 'https://speedrun-talent-network.com/jobs/w', ...extra,
  });
  const fromField = job({ workplace_type: 'Remote', remote: false, location: 'NYC' });
  assert.equal(fromField.workplaceType, 'Remote');
  assert.equal(fromField.isRemote, true);
  // The location suffix still keys on the feed's `remote` boolean (parent-faithful).
  assert.equal(fromField.location, 'NYC');
  const hybrid = job({ workplace_type: 'Hybrid', remote: true });
  assert.equal(hybrid.workplaceType, 'Hybrid');
  assert.equal(hybrid.isRemote, false);
});

// ---------------------------------------------------------------------------
// C7 (parent #7699) — the annual comp band renders as the display salary string
// ---------------------------------------------------------------------------
const salOf = (comp_min, comp_max, comp_currency = 'USD', comp_period = null) =>
  normalizeSpeedrunJob({
    title: 'T', url: 'https://speedrun-talent-network.com/jobs/s',
    comp_min, comp_max, comp_currency, comp_period,
  })?.salary;

test('normalizeSpeedrunJob: renders an annual comp band (comp_period year or null) with its upper-cased currency (#7699)', () => {
  assert.equal(salOf(150000, 200000), '150000 - 200000 USD');
  assert.equal(salOf(90000, 120000, 'eur', 'year'), '90000 - 120000 EUR');
  assert.equal(salOf(100000, null), '100000 USD', 'a one-sided band fills the other bound');
  assert.equal(salOf(null, 100000, null), '100000', 'no currency when the feed gives none');
});

test('normalizeSpeedrunJob: sets no salary for a non-annual band, no numbers, zero, text, non-finite or negative bounds (#7699)', () => {
  assert.equal(salOf(50, 80, 'USD', 'hour'), '');
  assert.equal(salOf(5000, 6000, 'USD', 'month'), '');
  assert.equal(salOf(1, 2, 'USD', 'week'), '');
  assert.equal(salOf(1, 2, 'USD', 'day'), '');
  assert.equal(salOf(null, null), '');
  assert.equal(salOf(0, 0), '');
  assert.equal(salOf('150000', '200000'), '');
  assert.equal(salOf(NaN, Infinity), '');
  assert.equal(salOf(-5, -1), '');
});

test('fetchSpeedrunTalent: carries the feed comp band through as the salary string (#7699)', async () => {
  const { fetchImpl } = mkFetch([{
    jobs: [mkRec(0, 0, { comp_min: 120000, comp_max: 160000, comp_currency: 'USD', comp_period: null })],
    total_pages: 1,
  }]);
  const jobs = await fetchSpeedrunTalent(FEED_URL, { fetchImpl, company: {} });
  assert.equal(jobs[0].salary, '120000 - 160000 USD');
});

// ---------------------------------------------------------------------------
// C5 (parent #7699, opt-in) — a16z_speedrun_talent.filters ride the feed query
// ---------------------------------------------------------------------------
const onePageFetch = () => mkFetch([{ jobs: [mkRec(0)], total_pages: 1 }]);

test('fetchSpeedrunTalent: passes documented filters to the feed query on every page (#7699)', async () => {
  const { calls, fetchImpl } = mkFetch([
    { jobs: [mkRec(0)], total_pages: 2 },
    { jobs: [mkRec(1)], total_pages: 2 },
  ]);
  await fetchSpeedrunTalent(FEED_URL, {
    fetchImpl,
    company: {
      name: 'sr', q: 'engineer',
      a16z_speedrun_talent: { filters: {
        scope: 'everywhere', fn: 'engineering', wp: 'remote', sen: ['senior', 'staff', '_'], posted: '7d', sort: 'new',
        comp: 150000, remote: true, ai: 1, founding: false, loc: 'remote, berlin', stealth: 'hide',
        cohort: null,
      } },
    },
  });
  assert.equal(calls.length, 2);
  assert.equal(new URL(calls[0].url).searchParams.get('page'), '0');
  assert.equal(new URL(calls[1].url).searchParams.get('page'), '1');
  for (const c of calls) {
    assert.deepEqual(Object.fromEntries(new URL(c.url).searchParams), {
      page: new URL(c.url).searchParams.get('page'),
      source: 'career-ops', q: 'engineer', scope: 'everywhere', fn: 'engineering', wp: 'remote',
      sen: 'senior,staff,_', posted: '7d', sort: 'new', comp: '150000', remote: '1', ai: '1',
      loc: 'remote,berlin', stealth: 'hide',
    });
  }
});

test('fetchSpeedrunTalent: takes multiword city names in loc, as a list or a string, keeping internal spaces (#7699)', async () => {
  const locForms = [['San Francisco', 'New York'], 'San Francisco, New York', ['Saint-Denis', "O'Fallon", 'St. Louis', 'Zürich']];
  const locGot = [];
  for (const loc of locForms) {
    const { calls, fetchImpl } = onePageFetch();
    await fetchSpeedrunTalent(FEED_URL, { fetchImpl, company: { name: 'sr', a16z_speedrun_talent: { filters: { loc } } } });
    locGot.push(new URL(calls[0].url).searchParams.get('loc'));
  }
  assert.deepEqual(locGot, ['San Francisco,New York', 'San Francisco,New York', "Saint-Denis,O'Fallon,St. Louis,Zürich"]);
});

test('fetchSpeedrunTalent: sends only page and source when the entry has no filters (#7699)', async () => {
  const { calls, fetchImpl } = onePageFetch();
  await fetchSpeedrunTalent(FEED_URL, { fetchImpl, company: { name: 'sr' } });
  assert.equal(calls.length, 1);
  assert.equal([...new URL(calls[0].url).searchParams.keys()].join(), 'page,source');
});

test('fetchSpeedrunTalent: throws on an unknown filter, an invalid value or a filters that is not a map, before any request (#7699)', async () => {
  const badFilters = [
    { bogus: 'x' }, { bogus: '' }, { bogus: null }, { fn_typo: '' }, { typo: null },
    { page: 3 }, { source: 'x' }, { q: 'x' },
    { posted: '1y' }, { scope: 'galaxy' }, { sort: 'oldest' }, { stealth: 'maybe' },
    { comp: -1 }, { comp: '150000' }, { comp: 1.5 }, { remote: 'yes' }, { ai: 2 },
    { sen: ['senior', false] }, { sen: ['senior', 7] }, { loc: 'San Francisco, a\nb' }, { loc: ['x;y'] },
    { fn: ['San Francisco'] }, { fn: 'a&page=3' }, { fn: [' ', ''] }, { fn: ['ok', 'bad value'] }, { fn: {} },
    { sen: false }, { wp: 7 }, { loc: true },
    { metro: 'sf,nyc,la,sv,dc,chi' }, { company: 5 }, { company: 'x'.repeat(121) },
  ];
  const refusedCalls = [];
  const refusedFetch = async (url) => {
    refusedCalls.push(url);
    return { ok: true, json: async () => ({ jobs: [mkRec(0)], total_pages: 1 }) };
  };
  for (const filters of badFilters) {
    await assert.rejects(
      () => fetchSpeedrunTalent(FEED_URL, { fetchImpl: refusedFetch, company: { name: 'sr', a16z_speedrun_talent: { filters } } }),
      /a16z-speedrun-talent: sr — /,
      `expected a refusal for filters ${JSON.stringify(filters)}`,
    );
  }
  for (const filters of ['fn=engineering', ['fn'], 7]) {
    await assert.rejects(
      () => fetchSpeedrunTalent(FEED_URL, { fetchImpl: refusedFetch, company: { name: 'sr', a16z_speedrun_talent: { filters } } }),
      /filters must be a map/,
      `expected "filters must be a map" for ${JSON.stringify(filters)}`,
    );
  }
  assert.equal(refusedCalls.length, 0, 'no request may be made before the filters validate');
});

test('fetchSpeedrunTalent: throws on settings that are not a map, a fetchDetails that is not a boolean or a detailLimit that is not a positive integer, before any request (#7699)', async () => {
  const badSettings = ['x', ['filters'], { fetchDetails: 'true' }, { fetchDetails: 1 }, { detailLimit: 0 }, { detailLimit: '50' }, { detailLimit: 2.5 }, { fetchDetail: true }, { detail_limit: 50 }];
  const refusedCalls = [];
  const refusedFetch = async (url) => {
    refusedCalls.push(url);
    return { ok: true, json: async () => ({ jobs: [mkRec(0)], total_pages: 1 }) };
  };
  for (const settings of badSettings) {
    await assert.rejects(
      () => fetchSpeedrunTalent(FEED_URL, { fetchImpl: refusedFetch, company: { name: 'sr', a16z_speedrun_talent: settings } }),
      /a16z-speedrun-talent: sr — /,
      `expected a refusal for settings ${JSON.stringify(settings)}`,
    );
  }
  assert.equal(refusedCalls.length, 0, 'no request may be made before the settings validate');
});

// ---------------------------------------------------------------------------
// C6 (parent #7699, opt-in) — fetchDetails / detailLimit read /api/v1/jobs/<id>
// ---------------------------------------------------------------------------
const srJob = (i, extra = {}) => ({
  id: `d-${i}`,
  title: `D${i}`,
  company: 'Co',
  url: `https://speedrun-talent-network.com/jobs/d${i}`,
  ...extra,
});

const detailFor = (id) => {
  const i = Number(id.slice(2));
  if (i === 0) return { status: 'open', description_text: '  Build things.  ', apply: { kind: 'external', url: 'https://boards.greenhouse.io/acme/jobs/1' } };
  if (i === 1) return { status: 'open', description_text: 'Onsite apply.', apply: { kind: 'onsite', url: 'https://speedrun-talent-network.com/jobs/d1' } };
  if (i === 2) return { status: 'open', description_text: 'Hands off to speedrun.', apply: { kind: 'external', url: 'https://speedrun-talent-network.com/go/2' } };
  if (i === 3) return { status: 'open', description_text: 'Insecure.', apply: { kind: 'external', url: 'http://jobs.acme.example/3' } };
  if (i === 4) return { status: 'closed', description_text: null, apply: null };
  if (i === 5) return { status: 'open', description_text: '   ', apply: { kind: 'external', url: 'not a url' } };
  return { status: 'open', description_text: `Text ${i}`, apply: { kind: 'external', url: `https://jobs.acme.example/${i}` } };
};

const isDetailUrl = (url) => new URL(url).pathname.startsWith('/api/v1/jobs/');

const detailRun = async (entryExtra, { failId } = {}) => {
  const detailCalls = [];
  let inFlight = 0;
  let peak = 0;
  const fetchImpl = async (url) => {
    if (!isDetailUrl(url)) {
      return { ok: true, json: async () => ({ jobs: Array.from({ length: 12 }, (_, i) => srJob(i)), total_pages: 1 }) };
    }
    detailCalls.push(url);
    inFlight += 1;
    peak = Math.max(peak, inFlight);
    await new Promise((resolve) => setTimeout(resolve, 5));
    inFlight -= 1;
    const id = decodeURIComponent(new URL(url).pathname.split('/').pop());
    if (id === failId) return { ok: false, status: 404 };
    return { ok: true, json: async () => ({ job: detailFor(id) }) };
  };
  const { result: rows, warnings } = await withCapturedErrors(
    () => fetchSpeedrunTalent(FEED_URL, { fetchImpl, sleep: async () => {}, company: { name: 'sr', ...entryExtra } }),
  );
  return { rows, detailCalls, peak, warnings };
};

test('fetchSpeedrunTalent: reads no job detail unless fetchDetails is true (#7699)', async () => {
  const run = await detailRun({});
  assert.equal(run.detailCalls.length, 0);
  assert.ok(run.rows.every((r) => !('description' in r) && r.url.startsWith('https://speedrun-talent-network.com/jobs/d')));
  assert.ok(run.rows.every((r) => r.snippet === ''));
});

test('fetchSpeedrunTalent: pauses between detail batches, not before the first (#7699)', async () => {
  const pauses = [];
  const fetchImpl = async (url) => (isDetailUrl(url)
    ? { ok: true, json: async () => ({ job: { status: 'open' } }) }
    : { ok: true, json: async () => ({ jobs: Array.from({ length: 12 }, (_, i) => srJob(i)), total_pages: 1 }) });
  await fetchSpeedrunTalent(FEED_URL, {
    fetchImpl, sleep: async (ms) => pauses.push(ms),
    company: { name: 'sr', a16z_speedrun_talent: { fetchDetails: true, detailLimit: 12 } },
  });
  assert.equal(pauses.length, 2, '12 details in batches of 5 → two pauses, none before the first batch');
  assert.ok(pauses.every((ms) => ms === 250), 'pauses 250 ms between detail batches');
});

test('fetchSpeedrunTalent: with fetchDetails sets url to the employer apply url and description to description_text (#7699)', async () => {
  const run = await detailRun({ a16z_speedrun_talent: { fetchDetails: true, detailLimit: 8 } }, { failId: 'd-6' });
  const byTitle = Object.fromEntries(run.rows.map((r) => [r.title, r]));
  assert.equal(byTitle.D0.url, 'https://boards.greenhouse.io/acme/jobs/1');
  assert.equal(byTitle.D0.snippet, 'Build things.');
  assert.equal(byTitle.D0.description, 'Build things.');
  assert.equal(byTitle.D0.id, 'a16z-speedrun-talent-d-0');
  assert.ok(
    [1, 2, 3, 4, 5].every((i) => byTitle[`D${i}`].url === `https://speedrun-talent-network.com/jobs/d${i}`),
    'keeps the feed url for an onsite apply, a speedrun-host apply, an http apply, a closed role and an invalid apply url',
  );
  assert.equal(byTitle.D1.description, 'Onsite apply.');
  assert.ok(!('description' in byTitle.D4), 'a closed role gets no description');
  assert.ok(!('description' in byTitle.D5), 'a blank description_text sets none');
  assert.ok(!('description' in byTitle.D8), 'a job past detailLimit keeps the listed fields');
  assert.equal(byTitle.D8.url, 'https://speedrun-talent-network.com/jobs/d8');
  assert.equal(run.detailCalls.length, 8, 'reads at most detailLimit details');
  assert.ok(
    run.detailCalls.every((u) => new URL(u).searchParams.get('source') === 'career-ops'
      && new URL(u).origin === 'https://speedrun-talent-network.com'),
  );
  assert.equal(run.peak, 5, 'details are read five at a time');
  assert.equal(run.rows.length, 12);
  assert.equal(byTitle.D6.url, 'https://speedrun-talent-network.com/jobs/d6');
  assert.ok(!('description' in byTitle.D6), 'a failed detail keeps the job as listed');
  assert.equal(byTitle.D7.url, 'https://jobs.acme.example/7');
  assert.equal(run.warnings.length, 1, 'warns once about the failed detail');
  assert.ok(run.warnings[0].includes('1 of 8 job details not read'));
});

// A detail body is a whole JD (kilobytes). web-ui keeps the text whole only up
// to the shared DESCRIPTION_CAP and puts a short teaser in `snippet` — the row
// shape every detail-enriching sibling keeps (jazzhr, adp-workforcenow, eploy),
// and the bound /api/scan-results enforces for `description` ALONE: an uncapped
// snippet rides the wire whole (uncapped snippets bloat scan payloads).
test('fetchSpeedrunTalent: caps a long detail text — description at DESCRIPTION_CAP, snippet at 500 chars (#7699)', async () => {
  const longText = 'Build things. '.repeat(800).trim(); // 11,199 chars — a full JD
  const fetchImpl = async (url) => (isDetailUrl(url)
    ? { ok: true, json: async () => ({ job: { status: 'open', description_text: longText } }) }
    : { ok: true, json: async () => ({ jobs: [srJob(0)], total_pages: 1 }) });
  const rows = await fetchSpeedrunTalent(FEED_URL, {
    fetchImpl, sleep: async () => {},
    company: { name: 'sr', a16z_speedrun_talent: { fetchDetails: true } },
  });
  assert.equal(rows[0].description, longText.slice(0, DESCRIPTION_CAP), 'description bounded at the shared cap');
  assert.equal(rows[0].snippet, longText.slice(0, 500), 'snippet is the short teaser, not the whole JD');
});

test('fetchSpeedrunTalent: accepts a missing or oversized detailLimit and reads at most the jobs listed (#7699)', async () => {
  const dflt = await detailRun({ a16z_speedrun_talent: { fetchDetails: true } });
  const big = await detailRun({ a16z_speedrun_talent: { fetchDetails: true, detailLimit: 5000 } });
  assert.equal(dflt.detailCalls.length, 12);
  assert.equal(big.detailCalls.length, 12);
});

test('fetchSpeedrunTalent: defaults detailLimit to 25 (#7699)', async () => {
  const calls = [];
  const manyJobs = Array.from({ length: 40 }, (_, i) => srJob(2000 + i));
  const fetchImpl = async (url) => {
    calls.push(url);
    return isDetailUrl(url)
      ? { ok: true, json: async () => ({ job: { status: 'open' } }) }
      : { ok: true, json: async () => ({ jobs: manyJobs, total_pages: 1 }) };
  };
  await fetchSpeedrunTalent(FEED_URL, {
    fetchImpl, sleep: async () => {},
    company: { name: 'sr', a16z_speedrun_talent: { fetchDetails: true } },
  });
  assert.equal(calls.length, 1 + 25, 'default detailLimit is 25');
});

test('fetchSpeedrunTalent: caps detailLimit at 100 (#7699)', async () => {
  const calls = [];
  const manyJobs = Array.from({ length: 150 }, (_, i) => srJob(1000 + i));
  const fetchImpl = async (url) => {
    calls.push(url);
    return isDetailUrl(url)
      ? { ok: true, json: async () => ({ job: { status: 'open' } }) }
      : { ok: true, json: async () => ({ jobs: manyJobs, total_pages: 1 }) };
  };
  await fetchSpeedrunTalent(FEED_URL, {
    fetchImpl, sleep: async () => {},
    company: { name: 'sr', a16z_speedrun_talent: { fetchDetails: true, detailLimit: 5000 } },
  });
  assert.equal(calls.length, 1 + 100);
});

test('fetchSpeedrunTalent: skips the detail read for an id with a lone surrogate and keeps the job (#7699)', async () => {
  const calls = [];
  const fetchImpl = async (url) => {
    calls.push(url);
    return isDetailUrl(url)
      ? { ok: true, json: async () => ({ job: { status: 'open' } }) }
      : { ok: true, json: async () => ({ jobs: [{ id: 'bad-\uD800', title: 'Odd', url: 'https://speedrun-talent-network.com/jobs/d77' }], total_pages: 1 }) };
  };
  const rows = await fetchSpeedrunTalent(FEED_URL, {
    fetchImpl, sleep: async () => {},
    company: { name: 'sr', a16z_speedrun_talent: { fetchDetails: true } },
  });
  assert.equal(calls.length, 1, 'no detail request');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].url, 'https://speedrun-talent-network.com/jobs/d77');
});

test('fetchSpeedrunTalent: skips the detail read for a job with no feed id (url-fallback row id) (#7699)', async () => {
  const calls = [];
  const fetchImpl = async (url) => {
    calls.push(url);
    return isDetailUrl(url)
      ? { ok: true, json: async () => ({ job: { status: 'open' } }) }
      : { ok: true, json: async () => ({ jobs: [{ title: 'NoId', url: 'https://speedrun-talent-network.com/jobs/noid' }], total_pages: 1 }) };
  };
  const rows = await fetchSpeedrunTalent(FEED_URL, {
    fetchImpl, sleep: async () => {},
    company: { name: 'sr', a16z_speedrun_talent: { fetchDetails: true } },
  });
  assert.equal(calls.length, 1, 'no detail request');
  assert.equal(rows[0].id, 'a16z-speedrun-talent-https://speedrun-talent-network.com/jobs/noid');
});

// ---------------------------------------------------------------------------
// applyUrlOf — the employer apply url only for an external https apply
// off the feed host (its subdomains count as the feed host)
// ---------------------------------------------------------------------------
test('applyUrlOf: the employer apply url only for an external https apply off the feed host (#7699)', () => {
  assert.equal(applyUrlOf({ apply: { kind: 'external', url: 'https://boards.greenhouse.io/acme/jobs/1' } }), 'https://boards.greenhouse.io/acme/jobs/1');
  assert.equal(applyUrlOf({ apply: { kind: 'onsite', url: 'https://speedrun-talent-network.com/jobs/x' } }), null, 'an onsite apply is the job page itself');
  assert.equal(applyUrlOf({ apply: { kind: 'external', url: 'https://speedrun-talent-network.com/go/2' } }), null, 'an apply on the feed host is not the employer posting');
  assert.equal(applyUrlOf({ apply: { kind: 'external', url: 'https://sub.speedrun-talent-network.com/x' } }), null, 'a feed subdomain counts as the feed host');
  assert.equal(applyUrlOf({ apply: { kind: 'external', url: 'http://jobs.acme.example/3' } }), null);
  assert.equal(applyUrlOf({ apply: { kind: 'external', url: 'not a url' } }), null);
  assert.equal(applyUrlOf({ apply: {} }), null);
  assert.equal(applyUrlOf(null), null);
});
