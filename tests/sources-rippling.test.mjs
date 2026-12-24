/**
 * Rippling source + adapter. v2 same-origin paginated board API (parent #4353).
 * CI-isolated (fake fetchImpl — no network, no parent project dependency).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ripplingSlugFromCareersUrl,
  buildRipplingEndpoint,
  fetchRippling,
  parseRipplingPage,
  ripplingListingIdentity,
  RIPPLING_CAREERS_HOST_RE,
  RIPPLING_API_HOST,
  API_BASE,
} from '../server/lib/sources/rippling.mjs';
import { ripplingAdapter } from '../server/lib/portals/adapters/rippling.mjs';

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const BOARD_JSON = {
  page: 0, pageSize: 1000, totalItems: 4, totalPages: 1,
  items: [
    {
      id: 'abc-123',
      name: 'Senior Engineer',
      url: 'https://ats.rippling.com/acme-jobs/jobs/abc-123',
      department: { name: 'Engineering' },
      locations: [{ name: 'San Francisco, CA' }],
      created: '2026-06-01T00:00:00Z',
    },
    {
      id: 'def-456',
      name: 'Remote Product Manager',
      url: 'https://ats.rippling.com/acme-jobs/jobs/def-456',
      locations: [{ name: 'Remote' }],
      created: '2026-06-15',
    },
    {
      // no url — should be dropped
      id: 'no-url',
      name: 'Ghost Role',
      locations: [{ name: 'Austin, TX' }],
    },
    {
      // no name/title — should be dropped
      id: 'no-name',
      url: 'https://ats.rippling.com/acme-jobs/jobs/no-name',
    },
  ],
};

const VALID_CAREERS_URL = 'https://ats.rippling.com/acme-jobs/jobs';
const VALID_API_URL = 'https://ats.rippling.com/api/v2/board/acme-jobs/jobs?page=0&pageSize=1000';

const jsonFetch = (body) => async () => ({ ok: true, status: 200, json: async () => body });

/** Capture console.error lines while running fn. */
async function captureErrors(fn) {
  const errors = [];
  const orig = console.error;
  console.error = (...a) => { errors.push(a.join(' ')); };
  try { return { result: await fn(), errors }; } finally { console.error = orig; }
}

const pageOf = (n, count) => ({
  page: n, pageSize: 1000, totalItems: 2000, totalPages: 2,
  items: Array.from({ length: count }, (_, i) => ({
    id: `${n}-${i}`, name: `Role ${n}-${i}`, url: `https://ats.rippling.com/bigco/jobs/${n}-${i}`, locations: [],
  })),
});
const BIG_EP = 'https://ats.rippling.com/api/v2/board/bigco/jobs?page=0&pageSize=1000';
const FAST = { interPageDelayMs: 0, retryDelayMs: 0 };

// ---------------------------------------------------------------------------
// Slug extraction
// ---------------------------------------------------------------------------

test('ripplingSlugFromCareersUrl: extracts slug from /slug/jobs path', () => {
  assert.equal(ripplingSlugFromCareersUrl(VALID_CAREERS_URL), 'acme-jobs');
});

test('ripplingSlugFromCareersUrl: extracts slug from /slug only (no trailing /jobs)', () => {
  assert.equal(ripplingSlugFromCareersUrl('https://ats.rippling.com/my-company'), 'my-company');
});

test('ripplingSlugFromCareersUrl: returns null for non-ats.rippling.com host', () => {
  assert.equal(ripplingSlugFromCareersUrl('https://acme.example.com/jobs'), null);
  assert.equal(ripplingSlugFromCareersUrl('https://rippling.com/jobs'), null);
});

test('ripplingSlugFromCareersUrl: returns null for http (non-https)', () => {
  assert.equal(ripplingSlugFromCareersUrl('http://ats.rippling.com/acme-jobs/jobs'), null);
});

test('ripplingSlugFromCareersUrl: returns null for empty / malformed input', () => {
  assert.equal(ripplingSlugFromCareersUrl(''), null);
  assert.equal(ripplingSlugFromCareersUrl('not-a-url'), null);
});

// ---------------------------------------------------------------------------
// Endpoint transform (careers → API)
// ---------------------------------------------------------------------------

test('buildRipplingEndpoint: page-0 v2 board URL on ats.rippling.com', () => {
  assert.equal(buildRipplingEndpoint('acme-jobs'), VALID_API_URL);
  assert.equal(buildRipplingEndpoint('acme-jobs', 3), 'https://ats.rippling.com/api/v2/board/acme-jobs/jobs?page=3&pageSize=1000');
});

test('buildRipplingEndpoint: URL-encodes slug (safety)', () => {
  const ep = buildRipplingEndpoint('my slug');
  assert.ok(ep.includes('my%20slug'));
  assert.ok(ep.startsWith(API_BASE));
});

// ---------------------------------------------------------------------------
// parseRipplingPage (parent #4353)
// ---------------------------------------------------------------------------

test('parseRipplingPage: raw count, drops, trims, joins locations with " · "', () => {
  const { jobs, rawCount } = parseRipplingPage({ items: [
    { id: '1', name: 'Account Executive', url: 'https://ats.rippling.com/acme/jobs/uuid-1', locations: [{ name: 'Remote (United States)' }] },
    { id: '2', name: '  ML Engineer  ', url: '  https://ats.rippling.com/acme/jobs/uuid-2  ', locations: [{ name: 'Berlin, Germany' }, { name: 'Hamburg, Germany' }] },
    { id: '3', name: 'No Loc Role', url: 'https://ats.rippling.com/acme/jobs/uuid-3', locations: [] },
    { id: '4', name: 'Missing Locations', url: 'https://ats.rippling.com/acme/jobs/uuid-4' },
    { id: '5', name: '', url: 'https://ats.rippling.com/acme/jobs/uuid-5' },
    { id: '6', name: 'No URL Role' },
    { id: '7', name: 'Insecure', url: 'http://ats.rippling.com/acme/jobs/uuid-7' },
  ] }, 'Acme');
  assert.equal(rawCount, 7);
  assert.equal(jobs.length, 4);
  assert.equal(jobs[0].location, 'Remote (United States)');
  assert.equal(jobs[0].company, 'Acme');
  assert.equal(jobs[1].title, 'ML Engineer');
  assert.equal(jobs[1].url, 'https://ats.rippling.com/acme/jobs/uuid-2');
  assert.equal(jobs[1].location, 'Berlin, Germany · Hamburg, Germany');
  assert.equal(jobs[2].location, '');
  assert.equal(jobs[3].location, '');
});

test('parseRipplingPage: posting url host-locked to ats.rippling.com', () => {
  const { jobs } = parseRipplingPage({ items: [
    { name: 'External Host', url: 'https://evil.example/acme/jobs/uuid-x' },
    { name: 'Valid Host', url: 'https://ats.rippling.com/acme/jobs/uuid-9' },
  ] }, 'Acme');
  assert.deepEqual(jobs.map((j) => j.title), ['Valid Host']);
});

test('parseRipplingPage: empty items[] is an empty board; any other envelope throws', () => {
  assert.deepEqual(parseRipplingPage({ items: [] }, 'X'), { jobs: [], rawCount: 0 });
  for (const bad of [{}, { items: null }, { items: 'nope' }, null, 'not json', 42, []]) {
    assert.throws(() => parseRipplingPage(bad, 'X'), /unexpected response/, JSON.stringify(bad));
  }
});

// ---------------------------------------------------------------------------
// Multi-location fold (parent #7478): the v2 board API fans ONE multi-location
// posting out into separate items[] entries sharing the same id and url
// (live: New York / Toronto / San Francisco), and puts the country in
// `country` while `name` is often just "New York, NY" or "Remote, US".
// ---------------------------------------------------------------------------

const FANNED_URL = 'https://ats.rippling.com/rippling/jobs/51ec1407-4563-4927-8b39-ee89d589dc7c';

test('parseRipplingPage: folds fanned-out sibling items sharing a posting URL; rawCount stays exact (parent #7478)', () => {
  const fanned = parseRipplingPage({
    items: [
      { id: '51ec1407', name: 'Engineering Manager, HRIS Flow Platform', url: FANNED_URL, locations: [{ name: 'New York, NY', country: 'United States', workplaceType: 'ON_SITE' }] },
      { id: '51ec1407', name: 'Engineering Manager, HRIS Flow Platform', url: FANNED_URL, locations: [{ name: 'Toronto, Canada', country: 'Canada', workplaceType: 'ON_SITE' }] },
      { id: '51ec1407', name: 'Engineering Manager, HRIS Flow Platform', url: FANNED_URL, locations: [{ name: 'Remote (United States)', country: 'United States', workplaceType: 'REMOTE' }] },
      // A case-variant sibling dedups against the first location (feed order kept).
      { id: '51ec1407', name: 'Engineering Manager, HRIS Flow Platform', url: FANNED_URL, locations: [{ name: 'new york, ny', country: 'United States', workplaceType: 'ON_SITE' }] },
      { id: 'ad23b635', name: 'Claims Lead', url: 'https://ats.rippling.com/rippling/jobs/ad23b635', locations: [{ name: 'Remote, US', country: 'United States', workplaceType: 'REMOTE' }] },
      { id: 'remote-uk', name: 'Payroll Engineer', url: 'https://ats.rippling.com/rippling/jobs/remote-uk', locations: [{ name: 'London, United Kingdom', country: 'United Kingdom', workplaceType: 'REMOTE' }] },
    ],
  }, 'Rippling');
  assert.equal(fanned.rawCount, 6, 'rawCount is the page\'s raw row count, not the folded one');
  assert.equal(fanned.jobs.length, 3, 'siblings sharing a posting URL fold into one row');
  assert.deepEqual(
    fanned.jobs.map((j) => j.url),
    [FANNED_URL, 'https://ats.rippling.com/rippling/jobs/ad23b635', 'https://ats.rippling.com/rippling/jobs/remote-uk'],
  );
});

test('parseRipplingPage: joins sibling locations in feed order, appending the missing country (parent #7478)', () => {
  const { jobs } = parseRipplingPage({
    items: [
      { id: '51ec1407', name: 'Engineering Manager, HRIS Flow Platform', url: FANNED_URL, locations: [{ name: 'New York, NY', country: 'United States', workplaceType: 'ON_SITE' }] },
      { id: '51ec1407', name: 'Engineering Manager, HRIS Flow Platform', url: FANNED_URL, locations: [{ name: 'Toronto, Canada', country: 'Canada', workplaceType: 'ON_SITE' }] },
      { id: '51ec1407', name: 'Engineering Manager, HRIS Flow Platform', url: FANNED_URL, locations: [{ name: 'Remote (United States)', country: 'United States', workplaceType: 'REMOTE' }] },
    ],
  }, 'Rippling');
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].location, 'New York, NY, United States · Toronto, Canada · Remote (United States)');
  assert.equal(jobs[0].id, 'rippling-51ec1407', 'siblings share one id');
  assert.equal(jobs[0].company, 'Rippling');
});

test('parseRipplingPage: appends the full country to abbreviated names and marks REMOTE absent from the name (parent #7478)', () => {
  const { jobs } = parseRipplingPage({
    items: [
      { id: 'ad23b635', name: 'Claims Lead', url: 'https://ats.rippling.com/rippling/jobs/ad23b635', locations: [{ name: 'Remote, US', country: 'United States', workplaceType: 'REMOTE' }] },
      { id: 'remote-uk', name: 'Payroll Engineer', url: 'https://ats.rippling.com/rippling/jobs/remote-uk', locations: [{ name: 'London, United Kingdom', country: 'United Kingdom', workplaceType: 'REMOTE' }] },
    ],
  }, 'Rippling');
  assert.equal(jobs[0].location, 'Remote, US, United States', 'country appended once; no ", Remote" — the name already says Remote');
  assert.equal(jobs[0].isRemote, true);
  assert.equal(jobs[1].location, 'London, United Kingdom, Remote', 'workplaceType REMOTE appends ", Remote" when the name does not say it');
  assert.equal(jobs[1].isRemote, true);
  assert.equal(jobs[1].workplaceType, 'Remote');
});

test('parseRipplingPage: a location without a name assembles city, state, country (parent #7478)', () => {
  const { jobs } = parseRipplingPage({ items: [
    { id: 'c1', name: 'Ops Lead', url: 'https://ats.rippling.com/acme/jobs/c1', locations: [{ city: 'Austin', state: 'TX', country: 'United States' }] },
  ] }, 'Acme');
  assert.equal(jobs[0].location, 'Austin, TX, United States');
});

test('fetchRippling: folds fanned-out sibling rows across page boundaries (parent #7478)', async () => {
  const crossUrl = 'https://ats.rippling.com/bigco/jobs/straddle-uuid';
  let n = 0;
  const fetchImpl = async () => {
    n++;
    if (n === 1) {
      const p0 = pageOf(0, 999);
      p0.items.push({ id: 'straddle-uuid', name: 'Staff Engineer', url: crossUrl, locations: [{ name: 'Seattle, WA', country: 'United States' }] });
      return { ok: true, status: 200, json: async () => p0 };
    }
    return { ok: true, status: 200, json: async () => ({
      page: 1, pageSize: 1000, totalItems: 1001, totalPages: 2,
      items: [{ id: 'straddle-uuid', name: 'Staff Engineer', url: crossUrl, locations: [{ name: 'Toronto, Canada', country: 'Canada' }] }],
    }) };
  };
  const jobs = await fetchRippling(BIG_EP, { fetchImpl, ...FAST });
  const straddled = jobs.filter((j) => j.url === crossUrl);
  assert.equal(n, 2, 'walked page 0 (full) and page 1');
  assert.equal(jobs.length, 1000, 'the straddled siblings fold into ONE row');
  assert.equal(straddled.length, 1);
  assert.equal(straddled[0].location, 'Seattle, WA, United States · Toronto, Canada');
});

// ---------------------------------------------------------------------------
// fetchRippling: normalization via fake fetchImpl
// ---------------------------------------------------------------------------

test('fetchRippling: returns 12-field shape, source=rippling', async () => {
  const jobs = await fetchRippling(VALID_API_URL, { fetchImpl: jsonFetch(BOARD_JSON) });
  // 2 valid (no-url and no-name dropped)
  assert.equal(jobs.length, 2);
  const [j0] = jobs;

  const REQUIRED = ['id','title','url','company','location','isRemote','workplaceType','salary','date','snippet','relocates','source'];
  for (const f of REQUIRED) {
    assert.ok(Object.hasOwn(j0, f), `missing field: ${f}`);
  }

  assert.equal(j0.title, 'Senior Engineer');
  assert.equal(j0.id, 'rippling-abc-123');
  assert.equal(j0.location, 'San Francisco, CA');
  assert.equal(j0.isRemote, false);
  assert.equal(j0.workplaceType, 'Onsite');
  assert.equal(j0.salary, '');
  assert.equal(j0.snippet, '');
  assert.equal(j0.relocates, false);
  assert.equal(j0.source, 'rippling');
  assert.equal(j0.date, '2026-06-01');
});

test('fetchRippling: remote inference from locations[].name', async () => {
  const jobs = await fetchRippling(VALID_API_URL, { fetchImpl: jsonFetch(BOARD_JSON) });
  const remote = jobs.find((j) => j.title === 'Remote Product Manager');
  assert.ok(remote);
  assert.equal(remote.isRemote, true);
  assert.equal(remote.workplaceType, 'Remote');
  assert.equal(remote.location, 'Remote');
  assert.equal(remote.date, '2026-06-15');
});

test('fetchRippling: requests the page-0 v2 URL with redirect:error; a short page is one request', async () => {
  const calls = [];
  const fetchImpl = async (url, init) => { calls.push({ url, init }); return { ok: true, status: 200, json: async () => BOARD_JSON }; };
  await fetchRippling(VALID_API_URL, { fetchImpl });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, VALID_API_URL);
  assert.equal(calls[0].init.redirect, 'error');
});

test('fetchRippling: a non-{items[]} envelope throws a descriptive error', async () => {
  await assert.rejects(() => fetchRippling(VALID_API_URL, { fetchImpl: jsonFetch([]) }), /unexpected response/);
});

test('fetchRippling: rejects off-host endpoint (not ats.rippling.com)', async () => {
  await assert.rejects(
    () => fetchRippling('https://evil.com/api/v2/board/acme/jobs', { fetchImpl: jsonFetch({ items: [] }) }),
    /untrusted hostname/
  );
  await assert.rejects(
    () => fetchRippling('https://api.rippling.com/platform/api/ats/v1/board/acme/jobs', { fetchImpl: jsonFetch({ items: [] }) }),
    /untrusted hostname/
  );
});

test('fetchRippling: rejects http endpoint', async () => {
  await assert.rejects(
    () => fetchRippling('http://ats.rippling.com/api/v2/board/acme/jobs', { fetchImpl: jsonFetch({ items: [] }) }),
    /must use HTTPS/
  );
});

test('fetchRippling: rejects a same-host URL that is not a v2 board endpoint', async () => {
  await assert.rejects(
    () => fetchRippling('https://ats.rippling.com/acme/jobs', { fetchImpl: jsonFetch({ items: [] }) }),
    /not a v2 board endpoint/
  );
});

test('fetchRippling: company name from entry, else capitalized slug from path', async () => {
  const one = { items: [BOARD_JSON.items[0]] };
  const bySlug = await fetchRippling(VALID_API_URL, { fetchImpl: jsonFetch(one) });
  assert.equal(bySlug[0].company, 'Acme-jobs');
  const byName = await fetchRippling(VALID_API_URL, { fetchImpl: jsonFetch(one), company: { name: 'Acme Inc' } });
  assert.equal(byName[0].company, 'Acme Inc');
});

// ---------------------------------------------------------------------------
// Pagination (parent #4353)
// ---------------------------------------------------------------------------

test('fetchRippling: paginates past page 0 and stops on the natural short page', async () => {
  const urls = [];
  const fetchImpl = async (url) => { urls.push(url); return { ok: true, status: 200, json: async () => (urls.length === 1 ? pageOf(0, 1000) : pageOf(1, 500)) }; };
  const jobs = await fetchRippling(BIG_EP, { fetchImpl, ...FAST });
  assert.equal(urls.length, 2);
  assert.equal(jobs.length, 1500);
  assert.match(urls[1], /[?&]page=1&pageSize=1000$/);
});

test('fetchRippling: a short page that is also the last allowed page is a natural end, not a cap warning', async () => {
  let n = 0;
  const fetchImpl = async () => { n++; return { ok: true, status: 200, json: async () => (n === 1 ? pageOf(0, 1000) : pageOf(1, 300)) }; };
  const { result, errors } = await captureErrors(() => fetchRippling(BIG_EP, { fetchImpl, company: { max_pages: 2 }, ...FAST }));
  assert.equal(n, 2);
  assert.equal(result.length, 1300);
  assert.ok(!errors.some((e) => /raise max_pages/.test(e)), JSON.stringify(errors));
});

test('fetchRippling: DEFAULT_MAX_PAGES (10) clamps an always-full board and warns', async () => {
  let n = 0;
  const fetchImpl = async () => { n++; if (n > 15) throw new Error('unbounded'); return { ok: true, status: 200, json: async () => pageOf(n, 1000) }; };
  const { result, errors } = await captureErrors(() => fetchRippling(BIG_EP, { fetchImpl, ...FAST }));
  assert.equal(n, 10);
  assert.equal(result.length, 10_000);
  assert.ok(errors.some((e) => /raise max_pages/.test(e)));
});

test('fetchRippling: honors an entry max_pages override', async () => {
  let n = 0;
  const fetchImpl = async () => { n++; return { ok: true, status: 200, json: async () => pageOf(n, 1000) }; };
  await captureErrors(() => fetchRippling(BIG_EP, { fetchImpl, company: { max_pages: 2 }, ...FAST }));
  assert.equal(n, 2);
});

test('fetchRippling: opts.maxPages (health probe) caps at one request, no cap warning', async () => {
  let n = 0;
  const fetchImpl = async () => { n++; return { ok: true, status: 200, json: async () => pageOf(0, 1000) }; };
  const { errors } = await captureErrors(() => fetchRippling(BIG_EP, { fetchImpl, maxPages: 1, ...FAST }));
  assert.equal(n, 1);
  assert.ok(!errors.some((e) => /raise max_pages/.test(e)));
});

test('fetchRippling: a later page failing keeps earlier pages, no cap warning', async () => {
  let n = 0;
  const fetchImpl = async () => { n++; if (n === 1) return { ok: true, status: 200, json: async () => pageOf(0, 1000) }; throw new Error('page 1 blew up'); };
  const { result, errors } = await captureErrors(() => fetchRippling(BIG_EP, { fetchImpl, ...FAST }));
  assert.equal(result.length, 1000);
  assert.ok(!errors.some((e) => /raise max_pages/.test(e)));
  assert.ok(errors.some((e) => /truncated at page 2/.test(e)));
});

test('fetchRippling: a page-0 failure throws (dead board reads as failure)', async () => {
  const fetchImpl = async () => ({ ok: false, status: 404, json: async () => ({}) });
  await assert.rejects(() => fetchRippling(BIG_EP, { fetchImpl, ...FAST }));
});

// ── Phase 2 (v1.242.0): parse-inside-try + remote heuristic ──────────

test('fetchRippling: a later page with a WRONG-SHAPE 200 keeps the collected partials', async () => {
  // parseRipplingPage throws on a non-{items[]} envelope; that throw happens
  // AFTER the fetch succeeded, so it must be treated like any other later-page
  // failure — keep the partials, warn, stop — never discard them.
  let n = 0;
  const fetchImpl = async () => {
    n += 1;
    if (n === 1) return { ok: true, status: 200, json: async () => pageOf(0, 1000) };
    return { ok: true, status: 200, json: async () => ({ error: 'tenant changed its envelope' }) };
  };
  const { result, errors } = await captureErrors(() => fetchRippling(BIG_EP, { fetchImpl, ...FAST }));
  assert.equal(n, 2);
  assert.equal(result.length, 1000, 'page-1 partials must survive a page-2 shape failure');
  assert.ok(errors.some((e) => /truncated at page 2/.test(e)), JSON.stringify(errors));
});

test('fetchRippling: a page-0 WRONG-SHAPE 200 throws (dead board reads as failure)', async () => {
  const fetchImpl = jsonFetch({ error: 'challenge' });
  await assert.rejects(() => fetchRippling(VALID_API_URL, { fetchImpl }), /unexpected response/);
});

test('"Distributed" in a title is not a remote-work signal', () => {
  const jobs = parseRipplingPage({ items: [
    { id: 'dse', name: 'Distributed Systems Engineer', url: 'https://ats.rippling.com/acme/jobs/dse', locations: [] },
    { id: 'rem', name: 'Remote Backend Engineer', url: 'https://ats.rippling.com/acme/jobs/rem', locations: [] },
    { id: 'wfh', name: 'Support Agent (home office)', url: 'https://ats.rippling.com/acme/jobs/wfh', locations: [] },
  ] }, 'Acme');
  const byTitle = Object.fromEntries(jobs.jobs.map((j) => [j.title, j]));
  assert.equal(byTitle['Distributed Systems Engineer'].isRemote, false);
  assert.equal(byTitle['Distributed Systems Engineer'].workplaceType, 'Onsite');
  assert.equal(byTitle['Remote Backend Engineer'].isRemote, true);
  assert.equal(byTitle['Support Agent (home office)'].isRemote, true);
});

// ---------------------------------------------------------------------------
// Adapter
// ---------------------------------------------------------------------------

test('adapter.matches: true for careers_url on ats.rippling.com', () => {
  assert.ok(ripplingAdapter.matches({ careers_url: VALID_CAREERS_URL }));
});

test('adapter.matches: true for provider=rippling even without URL', () => {
  assert.ok(ripplingAdapter.matches({ provider: 'rippling' }));
});

test('adapter.matches: false for non-rippling host', () => {
  assert.equal(ripplingAdapter.matches({ careers_url: 'https://acme.com/jobs' }), false);
});

test('adapter.matches: false for empty company', () => {
  assert.equal(ripplingAdapter.matches({}), false);
});

test('adapter.buildEndpoint: transforms careers_url to the v2 same-origin board URL', () => {
  assert.equal(
    ripplingAdapter.buildEndpoint({ careers_url: VALID_CAREERS_URL }),
    VALID_API_URL
  );
});

test('adapter.buildEndpoint: returns null for non-rippling URL', () => {
  assert.equal(
    ripplingAdapter.buildEndpoint({ careers_url: 'https://acme.example.com/jobs' }),
    null
  );
});

// ---------------------------------------------------------------------------
// Exported constants sanity
// ---------------------------------------------------------------------------

test('RIPPLING_CAREERS_HOST_RE matches ats.rippling.com only', () => {
  assert.ok(RIPPLING_CAREERS_HOST_RE.test('ats.rippling.com'));
  assert.ok(!RIPPLING_CAREERS_HOST_RE.test('rippling.com'));
  assert.ok(!RIPPLING_CAREERS_HOST_RE.test('evil.ats.rippling.com.evil.com'));
});

test('RIPPLING_API_HOST and API_BASE constants: v2 same-origin board (parent #4353)', () => {
  assert.equal(RIPPLING_API_HOST, 'ats.rippling.com');
  assert.equal(API_BASE, 'https://ats.rippling.com/api/v2/board');
});

test('v1.238.0 review: a pasted v2 API URL resolves its real slug, and unsafe segments are refused', async () => {
  const { ripplingSlugFromCareersUrl } = await import('../server/lib/sources/rippling.mjs');
  assert.equal(ripplingSlugFromCareersUrl('https://ats.rippling.com/api/v2/board/acme-jobs/jobs?page=0'), 'acme-jobs');
  assert.equal(ripplingSlugFromCareersUrl('https://ats.rippling.com/api/other'), null);
  assert.equal(ripplingSlugFromCareersUrl('https://ats.rippling.com/-bad/jobs'), null);
  assert.equal(ripplingSlugFromCareersUrl('https://ats.rippling.com/acme/jobs'), 'acme');
});

// ── Parent #6958: the posting's ATS-native listingIdentity ──────────────────
// The board slug the page was fetched at plus the payload's own string `id`,
// kept exactly as typed. It rides the rows; web-ui's scanner still dedups by
// URL key, so this completes the contract rather than changing a run.

test('ripplingListingIdentity: a clean slug and a clean string id form the identity', () => {
  const postingId = '4f9a2c1e-7b3d-4e8a-9c6f-1a2b3c4d5e6f';
  assert.deepEqual(ripplingListingIdentity('acme-jobs', postingId), {
    ats_provider: 'rippling',
    board_slug: 'acme-jobs',
    posting_id: postingId,
  });
  assert.equal(Object.keys(ripplingListingIdentity('acme-jobs', postingId)).length, 3, 'exactly the three identity keys');
});

test('ripplingListingIdentity: an empty, padded or control-character half gives none; ids are never coerced', () => {
  const postingId = 'abc-123';
  assert.equal(ripplingListingIdentity('acme-jobs', ''), undefined);
  assert.equal(ripplingListingIdentity('acme-jobs', ` ${postingId} `), undefined);
  assert.equal(ripplingListingIdentity('acme-jobs', 'a\u0007b'), undefined);
  assert.equal(ripplingListingIdentity('acme-jobs', 7), undefined);
  assert.equal(ripplingListingIdentity('acme-jobs', null), undefined);
  assert.equal(ripplingListingIdentity('', postingId), undefined);
  assert.equal(ripplingListingIdentity(' acme-jobs', postingId), undefined);
  assert.equal(ripplingListingIdentity(undefined, postingId), undefined);
});

test('fetchRippling: rows carry rippling/<slug>/<payload id>', async () => {
  const jobs = await fetchRippling(VALID_API_URL, { fetchImpl: jsonFetch(BOARD_JSON) });
  const byTitle = Object.fromEntries(jobs.map((j) => [j.title, j]));
  assert.deepEqual(byTitle['Senior Engineer'].listingIdentity, {
    ats_provider: 'rippling',
    board_slug: 'acme-jobs',
    posting_id: 'abc-123',
  });
  assert.deepEqual(byTitle['Remote Product Manager'].listingIdentity.posting_id, 'def-456');
});

test('fetchRippling: a numeric, padded or missing id keeps the row but leaves listingIdentity off', async () => {
  const jobs = await fetchRippling(VALID_API_URL, { fetchImpl: jsonFetch({ items: [
    { id: 42, name: 'Numeric', url: 'https://ats.rippling.com/acme-jobs/jobs/n', locations: [] },
    { id: ' p ', name: 'Padded', url: 'https://ats.rippling.com/acme-jobs/jobs/p', locations: [] },
    { name: 'Missing', url: 'https://ats.rippling.com/acme-jobs/jobs/m', locations: [] },
  ] }) });
  assert.deepEqual(jobs.map((j) => j.title), ['Numeric', 'Padded', 'Missing']);
  assert.ok(jobs.every((j) => !('listingIdentity' in j)), JSON.stringify(jobs));
});

test('parseRipplingPage: without a board slug no row carries a listingIdentity', () => {
  const { jobs } = parseRipplingPage({ items: [
    { id: 'abc-123', name: 'Senior Engineer', url: 'https://ats.rippling.com/acme/jobs/abc-123', locations: [] },
  ] }, 'Acme');
  assert.equal(jobs.length, 1);
  assert.equal('listingIdentity' in jobs[0], false);
});
