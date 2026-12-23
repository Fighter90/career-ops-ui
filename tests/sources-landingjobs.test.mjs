/**
 * Landing.jobs source + adapter tests (v1.80.0 parity).
 * CI-isolated — uses a fake fetchImpl, no network, no parent project.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  fetchLandingjobs,
  assertLandingjobsUrl,
  companyFromUrl,
  landingSalary,
  resolveMaxPages,
  FEED_URL,
} from '../server/lib/sources/landingjobs.mjs';
import { landingjobsAdapter } from '../server/lib/portals/adapters/landingjobs.mjs';
import { boardTruncation } from '../server/lib/board-truncation.mjs';

// ---------------------------------------------------------------------------
// Shared fake feed data
// ---------------------------------------------------------------------------
const FAKE_FEED = [
  {
    id: 1001,
    title: 'Senior Backend Engineer',
    url: 'https://landing.jobs/at/acme-corp/senior-backend-engineer',
    locations: [{ city: 'Lisbon', country_code: 'PT' }],
    remote: true,
    published_at: '2026-06-15T10:00:00Z',
    created_at: '2026-06-14T08:00:00Z',
    gross_salary_low: 80000,
    gross_salary_high: 110000,
  },
  {
    id: 1002,
    title: 'Frontend Developer',
    url: 'https://landing.jobs/at/globex-solutions/frontend-dev',
    locations: [],
    remote: false,
    created_at: '2026-06-20T09:00:00Z',
  },
  {
    // Bad host — should be dropped
    id: 1003,
    title: 'Dropped Bad Host',
    url: 'https://evil.com/job/123',
  },
  {
    // Missing title — should be dropped
    id: 1004,
    title: '',
    url: 'https://landing.jobs/at/some-co/role',
  },
  {
    // Missing URL — should be dropped
    id: 1005,
    title: 'No URL Job',
    url: '',
  },
];

function makeFetchImpl(payload) {
  return async () => ({
    ok: true,
    json: async () => payload,
  });
}

// ---------------------------------------------------------------------------
// companyFromUrl
// ---------------------------------------------------------------------------
test('companyFromUrl: derives humanized company from /at/<slug>/<job> path', () => {
  assert.equal(
    companyFromUrl('https://landing.jobs/at/acme-corp/some-role'),
    'Acme Corp',
  );
  assert.equal(
    companyFromUrl('https://landing.jobs/at/my_company/role'),
    'My Company',
  );
});

test('companyFromUrl: returns empty string for non-/at/ paths', () => {
  assert.equal(companyFromUrl('https://landing.jobs/jobs/123'), '');
  assert.equal(companyFromUrl('https://landing.jobs/'), '');
});

test('companyFromUrl: returns empty string for malformed URLs', () => {
  assert.equal(companyFromUrl('not-a-url'), '');
});

// ---------------------------------------------------------------------------
// fetchLandingjobs — normalization
// ---------------------------------------------------------------------------
test('fetchLandingjobs: normalizes valid rows, drops bad rows', async () => {
  const fetchImpl = makeFetchImpl(FAKE_FEED);
  const jobs = await fetchLandingjobs(FEED_URL, { fetchImpl });

  // 3 valid (drops evil.com, missing title, missing url)
  assert.equal(jobs.length, 2);
});

test('fetchLandingjobs: 12-field shape on first job', async () => {
  const fetchImpl = makeFetchImpl(FAKE_FEED);
  const [job] = await fetchLandingjobs(FEED_URL, { fetchImpl });

  // All 12 fields present
  const FIELDS = [
    'id', 'title', 'company', 'url', 'salary', 'location',
    'isRemote', 'workplaceType', 'relocates', 'date', 'snippet', 'source',
  ];
  for (const f of FIELDS) {
    assert.ok(f in job, `field "${f}" missing`);
  }
});

test('fetchLandingjobs: first job field values', async () => {
  const fetchImpl = makeFetchImpl(FAKE_FEED);
  const [job] = await fetchLandingjobs(FEED_URL, { fetchImpl });

  assert.equal(job.id, 'landingjobs-1001');
  assert.equal(job.title, 'Senior Backend Engineer');
  assert.equal(job.company, 'Acme Corp');
  assert.equal(job.url, 'https://landing.jobs/at/acme-corp/senior-backend-engineer');
  assert.equal(job.salary, '80000–110000');
  assert.equal(job.location, 'Lisbon, PT, Remote');
  assert.equal(job.isRemote, true);
  assert.equal(job.workplaceType, 'Remote');
  assert.equal(job.relocates, false);
  assert.equal(job.date, '2026-06-15');
  assert.equal(job.snippet, '');
  assert.equal(job.source, 'landingjobs');
});

test('fetchLandingjobs: second job (on-site, no salary, fallback date from created_at)', async () => {
  const fetchImpl = makeFetchImpl(FAKE_FEED);
  const [, job] = await fetchLandingjobs(FEED_URL, { fetchImpl });

  assert.equal(job.id, 'landingjobs-1002');
  assert.equal(job.company, 'Globex Solutions');
  assert.equal(job.isRemote, false);
  assert.equal(job.workplaceType, 'Onsite');
  assert.equal(job.salary, '');
  assert.equal(job.date, '2026-06-20');
  assert.equal(job.source, 'landingjobs');
});

test('fetchLandingjobs: company-from-url derivation for /at/<slug>/<job>', async () => {
  const fetchImpl = makeFetchImpl([
    {
      id: 99,
      title: 'Engineer',
      url: 'https://landing.jobs/at/my-startup/engineer',
      remote: false,
    },
  ]);
  const [job] = await fetchLandingjobs(FEED_URL, { fetchImpl });
  assert.equal(job.company, 'My Startup');
});

test('fetchLandingjobs: company falls back to Landing.jobs for non-/at/ URLs', async () => {
  const fetchImpl = makeFetchImpl([
    {
      id: 100,
      title: 'Designer',
      url: 'https://landing.jobs/jobs/designer-100',
      remote: false,
    },
  ]);
  const [job] = await fetchLandingjobs(FEED_URL, { fetchImpl });
  assert.equal(job.company, 'Landing.jobs');
});

test('fetchLandingjobs: drops bad-host, missing-title, missing-url rows', async () => {
  const fetchImpl = makeFetchImpl([
    { id: 1, title: 'Bad Host', url: 'https://evil.com/job' },
    { id: 2, title: '', url: 'https://landing.jobs/at/co/role' },
    { id: 3, title: 'Good', url: 'https://landing.jobs/at/co/role' },
    { id: 4, title: 'No URL', url: null },
  ]);
  const jobs = await fetchLandingjobs(FEED_URL, { fetchImpl });
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].title, 'Good');
});

test('fetchLandingjobs: HTTP error throws', async () => {
  const fetchImpl = async () => ({ ok: false, status: 503 });
  await assert.rejects(
    () => fetchLandingjobs(FEED_URL, { fetchImpl }),
    /HTTP 503/,
  );
});

test('fetchLandingjobs: non-array response throws', async () => {
  const fetchImpl = async () => ({
    ok: true,
    json: async () => ({ jobs: [] }),
  });
  await assert.rejects(
    () => fetchLandingjobs(FEED_URL, { fetchImpl }),
    /Landing\.jobs jobs: expected an array/,
  );
});

// ---------------------------------------------------------------------------
// Offset pagination + the parent-#8221 walk contract: the un-parameterized GET
// serves only the first 50 postings; the feed pages with ?offset=N (the API
// ignores `limit`, `page` and `per_page`). Each page retries transient
// failures; the walk ends on an empty page or a short page (the real end), a
// full page that adds nothing new is NOT the end, and a walk the page budget
// stops on a full page is marked truncated.
// ---------------------------------------------------------------------------

const noSleep = async () => {};

const mk = (from, n) => Array.from({ length: n }, (_, i) => ({
  id: from + i,
  title: `Engineer ${from + i}`,
  url: `https://landing.jobs/at/acme/job-${from + i}`,
}));

const fullPage = () => Array.from({ length: 50 }, (_, i) => ({
  id: 5000 + i,
  title: `Role ${i}`,
  url: `https://landing.jobs/at/acme/role-${i}`,
}));

/** URL-recording fake: `handler(pageNumber, url)` returns the JSON body. */
function pagedFetch(handler) {
  const calls = [];
  const impl = async (url) => {
    calls.push(url);
    const page = handler(calls.length, url);
    if (page instanceof Error) throw page;
    return { ok: true, json: async () => page };
  };
  impl.calls = calls;
  return impl;
}

/** Offset-aware feed stub: serves `feed.slice(offset, offset + 50)` for ?offset=N. */
function feedStub(feed) {
  const calls = [];
  const impl = async (url) => {
    calls.push(url);
    const offset = Number(new URL(url).searchParams.get('offset') || 0);
    return { ok: true, json: async () => feed.slice(offset, offset + 50) };
  };
  impl.calls = calls;
  return impl;
}

test('fetchLandingjobs: reads every page of the feed, not just the first 50', async () => {
  const fetchImpl = feedStub(mk(1, 63));
  const jobs = await fetchLandingjobs(FEED_URL, { fetchImpl, sleep: noSleep });
  assert.equal(jobs.length, 63);
  assert.equal(fetchImpl.calls.length, 2);
  assert.equal(fetchImpl.calls[0], FEED_URL, 'the first page requests the bare feed URL, like the parent');
  assert.deepEqual(
    fetchImpl.calls.map((u) => new URL(u).searchParams.get('offset')),
    [null, '50'],
    'the offset advances by the page length and stops on the short last page',
  );
});

test('fetchLandingjobs: loops ?offset=N until a short page (the API ignores limit)', async () => {
  const fetchImpl = pagedFetch((n) => (n === 1 ? fullPage() : [
    { id: 9999, title: 'Tail Role', url: 'https://landing.jobs/at/globex/tail' },
  ]));
  const jobs = await fetchLandingjobs(FEED_URL, { fetchImpl, sleep: noSleep });

  assert.equal(fetchImpl.calls.length, 2);
  assert.equal(fetchImpl.calls[0], FEED_URL);
  const first = new URL(fetchImpl.calls[0]);
  assert.equal(first.searchParams.get('offset'), null, 'the first page sends no offset param');
  assert.equal(first.searchParams.get('limit'), null, 'the API ignores limit, so it is not sent');
  const second = new URL(fetchImpl.calls[1]);
  assert.equal(second.searchParams.get('offset'), '50');
  assert.equal(jobs.length, 51); // 50 + 1
});

test('fetchLandingjobs: a short first page still costs exactly one request', async () => {
  const fetchImpl = pagedFetch(() => FAKE_FEED);
  const jobs = await fetchLandingjobs(FEED_URL, { fetchImpl });
  assert.equal(fetchImpl.calls.length, 1);
  assert.equal(jobs.length, 2);
});

test('fetchLandingjobs: a short last page is the real end — no truncation mark', async () => {
  const fetchImpl = feedStub(mk(1, 63));
  const jobs = await fetchLandingjobs(FEED_URL, {
    fetchImpl, sleep: noSleep, company: { name: 'LJ', max_pages: 2 },
  });
  assert.equal(jobs.length, 63);
  assert.equal(boardTruncation(jobs), null);
});

test('fetchLandingjobs: keeps walking past a page of repeated postings until an empty page', async () => {
  const full = mk(1, 50);
  const fresh = mk(51, 50);
  const fetchImpl = pagedFetch((n) => (n <= 2 ? full : n === 3 ? fresh : []));
  const jobs = await fetchLandingjobs(FEED_URL, { fetchImpl, sleep: noSleep });
  assert.equal(jobs.length, 100);
  assert.equal(fetchImpl.calls.length, 4);
});

test('fetchLandingjobs: dedupes overlapping pages by the raw posting id, not just the URL', async () => {
  const full = mk(1, 50);
  // Page 2 re-serves id 50 under a different URL (an offset overlap): the kind
  // of repeated posting the parent's walk skips by id.
  const second = [
    { id: 50, title: 'Engineer 50', url: 'https://landing.jobs/at/acme/job-50-mirror' },
    { id: 51, title: 'Engineer 51', url: 'https://landing.jobs/at/acme/job-51' },
  ];
  const fetchImpl = pagedFetch((n) => (n === 1 ? full : second));
  const jobs = await fetchLandingjobs(FEED_URL, { fetchImpl, sleep: noSleep });
  assert.equal(jobs.length, 51);
  assert.deepEqual(jobs.map((j) => j.id), [
    ...Array.from({ length: 50 }, (_, i) => `landingjobs-${i + 1}`),
    'landingjobs-51',
  ]);
});

test('fetchLandingjobs: a transient error on a later page is retried, not fatal', async () => {
  const feed = mk(1, 63);
  const fetchImpl = pagedFetch((n, url) => {
    const offset = Number(new URL(url).searchParams.get('offset') || 0);
    if (offset === 50 && n === 2) return Object.assign(new Error('HTTP 503'), { status: 503 });
    return feed.slice(offset, offset + 50);
  });
  const jobs = await fetchLandingjobs(FEED_URL, { fetchImpl, sleep: noSleep });
  assert.equal(jobs.length, 63);
  assert.equal(fetchImpl.calls.length, 3, 'the 503 page was retried once, then answered');
});

test('fetchLandingjobs: retries exhausted on a mid-walk failure fail the board', async () => {
  const fetchImpl = pagedFetch((n) => (n === 1
    ? fullPage()
    : Object.assign(new Error('HTTP 503'), { status: 503 })));
  await assert.rejects(
    () => fetchLandingjobs(FEED_URL, { fetchImpl, sleep: noSleep }),
    /HTTP 503/,
  );
});

test('fetchLandingjobs: a full page when the page budget runs out is marked page-cap', async () => {
  const fetchImpl = feedStub(mk(1, 63));
  const jobs = await fetchLandingjobs(FEED_URL, {
    fetchImpl, sleep: noSleep, company: { name: 'LJ', max_pages: 1 },
  });
  assert.equal(jobs.length, 50);
  const t = boardTruncation(jobs);
  assert.equal(t?.reason, 'page-cap');
  assert.equal(t?.fetched, 50);
});

test('fetchLandingjobs: the default page cap bounds a full-page board (10 × 50) and marks it', async () => {
  const fetchImpl = feedStub(mk(1, 10 * 50 + 7));
  const jobs = await fetchLandingjobs(FEED_URL, { fetchImpl, sleep: noSleep });
  assert.equal(fetchImpl.calls.length, 10);
  assert.equal(jobs.length, 10 * 50);
  assert.equal(boardTruncation(jobs)?.reason, 'page-cap');
});

test('fetchLandingjobs: a tenant that ignores offset walks to the page cap on repeats', async () => {
  const fetchImpl = pagedFetch(() => fullPage());
  const jobs = await fetchLandingjobs(FEED_URL, { fetchImpl, sleep: noSleep });
  assert.equal(fetchImpl.calls.length, 10);
  assert.equal(jobs.length, 50); // every page re-served the same rows
  assert.equal(boardTruncation(jobs)?.reason, 'page-cap');
});

test('resolveMaxPages: default 10, per-entry override, hard cap 50, junk falls back', () => {
  assert.equal(resolveMaxPages({}), 10);
  assert.equal(resolveMaxPages(undefined), 10);
  assert.equal(resolveMaxPages({ max_pages: 3 }), 3);
  assert.equal(resolveMaxPages({ max_pages: 100 }), 50);
  assert.equal(resolveMaxPages({ max_pages: 0 }), 10);
  assert.equal(resolveMaxPages({ max_pages: -2 }), 10);
  assert.equal(resolveMaxPages({ max_pages: 'many' }), 10);
});

test('fetchLandingjobs: first-page failure throws', async () => {
  await assert.rejects(
    () => fetchLandingjobs(FEED_URL, { fetchImpl: async () => ({ ok: false, status: 503 }), sleep: noSleep }),
    /HTTP 503/,
  );
});

// ---------------------------------------------------------------------------
// assertLandingjobsUrl — SSRF host-lock
// ---------------------------------------------------------------------------
test('assertLandingjobsUrl: accepts valid HTTPS landing.jobs URL', () => {
  assert.equal(assertLandingjobsUrl(FEED_URL), FEED_URL);
  assert.equal(
    assertLandingjobsUrl('https://landing.jobs/api/v1/jobs?page=2'),
    'https://landing.jobs/api/v1/jobs?page=2',
  );
});

test('assertLandingjobsUrl: throws on non-HTTPS', () => {
  assert.throws(
    () => assertLandingjobsUrl('http://landing.jobs/api/v1/jobs'),
    /must use HTTPS/,
  );
});

test('assertLandingjobsUrl: throws on untrusted hostname', () => {
  assert.throws(
    () => assertLandingjobsUrl('https://evil.com/api/v1/jobs'),
    /untrusted hostname/,
  );
});

test('assertLandingjobsUrl: throws on malformed URL', () => {
  assert.throws(
    () => assertLandingjobsUrl('not-a-url'),
    /invalid URL/,
  );
});

// ---------------------------------------------------------------------------
// Adapter
// ---------------------------------------------------------------------------
test('adapter: matches only on provider=landingjobs', () => {
  assert.ok(landingjobsAdapter.matches({ provider: 'landingjobs' }));
  assert.equal(landingjobsAdapter.matches({ provider: 'remotive' }), false);
  assert.equal(landingjobsAdapter.matches({ careers_url: 'https://landing.jobs' }), false);
  assert.equal(landingjobsAdapter.matches({}), false);
});

test('adapter: buildEndpoint returns FEED_URL when no override', () => {
  assert.equal(
    landingjobsAdapter.buildEndpoint({ provider: 'landingjobs' }),
    FEED_URL,
  );
});

test('adapter: buildEndpoint respects landingjobs override key', () => {
  assert.equal(
    landingjobsAdapter.buildEndpoint({
      provider: 'landingjobs',
      landingjobs: 'https://landing.jobs/api/v1/jobs?custom=1',
    }),
    'https://landing.jobs/api/v1/jobs?custom=1',
  );
});

test('adapter: buildEndpoint respects api override key', () => {
  assert.equal(
    landingjobsAdapter.buildEndpoint({
      provider: 'landingjobs',
      api: 'https://landing.jobs/api/v1/jobs?api=1',
    }),
    'https://landing.jobs/api/v1/jobs?api=1',
  );
});

test('adapter: id and label', () => {
  assert.equal(landingjobsAdapter.id, 'landingjobs');
  assert.equal(landingjobsAdapter.label, 'Landing.jobs');
});

// ---------------------------------------------------------------------------
// Salary (L1, parent #7202): one-sided ranges, currency, ordering, junk
// ---------------------------------------------------------------------------

// The feed publishes a gross annual range on roughly a quarter of postings;
// `gross_salary_low` / `gross_salary_high` are gross annual figures and
// `currency_code` names the currency. The old normalize required BOTH bounds
// and dropped the currency, so a low-only posting had no salary at all and a
// paid row read "80000–110000" with no way to compare currencies.
test('landingSalary: a full range maps through with its currency', () => {
  assert.deepEqual(
    landingSalary({ gross_salary_low: 50000, gross_salary_high: 67000, currency_code: 'EUR' }),
    { min: 50000, max: 67000, currency: 'EUR' },
  );
});

test('landingSalary: a one-sided range fills the missing bound and upper-cases the currency', () => {
  assert.deepEqual(
    landingSalary({ gross_salary_low: 40000, currency_code: 'eur' }),
    { min: 40000, max: 40000, currency: 'EUR' },
  );
  assert.deepEqual(
    landingSalary({ gross_salary_high: 40000, currency_code: 'EUR' }),
    { min: 40000, max: 40000, currency: 'EUR' },
  );
});

test('landingSalary: inverted bounds are ordered', () => {
  assert.deepEqual(
    landingSalary({ gross_salary_low: 90000, gross_salary_high: 30000, currency_code: 'EUR' }),
    { min: 30000, max: 90000, currency: 'EUR' },
  );
});

test('landingSalary: a missing currency_code yields an empty string, not undefined', () => {
  assert.deepEqual(
    landingSalary({ gross_salary_low: 50000, gross_salary_high: 60000 }),
    { min: 50000, max: 60000, currency: '' },
  );
});

test('landingSalary: no salary fields, explicit nulls, a non-numeric bound, NaN, a negative figure or a null posting give no salary', () => {
  assert.equal(landingSalary({ currency_code: 'EUR' }), undefined);
  assert.equal(landingSalary({ gross_salary_low: null, gross_salary_high: null }), undefined);
  assert.equal(landingSalary({ gross_salary_low: 'lots' }), undefined);
  assert.equal(landingSalary({ gross_salary_low: NaN }), undefined);
  assert.equal(landingSalary({ gross_salary_low: -5000 }), undefined);
  assert.equal(landingSalary(null), undefined);
});

test('fetchLandingjobs: the salary reaches the row as a filterable string with the currency', async () => {
  const fetchImpl = makeFetchImpl([
    { id: 1, title: 'Paid', url: 'https://landing.jobs/at/acme/paid', gross_salary_low: 50000, gross_salary_high: 65000, currency_code: 'EUR' },
    { id: 2, title: 'Low only', url: 'https://landing.jobs/at/acme/low', gross_salary_low: 40000, currency_code: 'eur' },
    { id: 3, title: 'No currency', url: 'https://landing.jobs/at/acme/nocur', gross_salary_low: 50000, gross_salary_high: 60000 },
    { id: 4, title: 'Unpaid', url: 'https://landing.jobs/at/acme/unpaid' },
    { id: 5, title: 'Junk', url: 'https://landing.jobs/at/acme/junk', gross_salary_low: 'lots', gross_salary_high: -1 },
  ]);
  const jobs = await fetchLandingjobs(FEED_URL, { fetchImpl });
  assert.equal(jobs[0].salary, '50000–65000 EUR');
  assert.equal(jobs[1].salary, '40000–40000 EUR', 'one-sided range filled, currency upper-cased');
  assert.equal(jobs[2].salary, '50000–60000', 'no currency → bounds only, no trailing space');
  assert.equal(jobs[3].salary, '');
  assert.equal(jobs[4].salary, '');
});

test('adapter: fetch is fetchLandingjobs', () => {
  assert.equal(landingjobsAdapter.fetch, fetchLandingjobs);
});
