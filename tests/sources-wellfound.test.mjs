// tests/sources-wellfound.test.mjs — Wellfound source contract (parent #7353).
// CI-isolated: no network — the page fetch is injected via fetchImpl; the
// inter-request pause goes through the opts.sleep seam.
//
// The page builders reproduce the Apollo cache shape of the live pages: a
// company page links ROOT_QUERY → Startup → jobListingsConnection.edges →
// JobListing (remoteConfig as a __ref); a board page links
// ROOT_QUERY.talent.seoLandingPageJobSearchResults → StartupResult →
// JobListingSearchResult (remoteConfig inline, full description).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  meta,
  companySlugFromUrl,
  companyJobsUrl,
  wellfoundListingIdentity,
  parseCompensation,
  formatLocation,
  workplaceTypeOf,
  extractApolloState,
  parseCompanyPage,
  parseBoardPage,
  resolveBoardConfig,
  isPastEndRedirect,
  assertWellfoundUrl,
  fetchWellfound,
} from '../server/lib/sources/wellfound.mjs';
import { wellfoundAdapter } from '../server/lib/portals/adapters/wellfound.mjs';

// ── page builders ──

const html = (data) => `<html><head></head><body><script id="__NEXT_DATA__" type="application/json">${
  JSON.stringify({ props: { pageProps: { apolloState: { data } } }, page: '/company/jobs' })
}</script></body></html>`;

/** A JobListing as a company page carries it. */
const listing = (id, over = {}) => ({
  __typename: 'JobListing',
  id: String(id),
  public: true,
  title: `QA Engineer ${id}`,
  slug: `qa-engineer-${id}`,
  jobType: 'full_time',
  locationNames: ['Berlin'],
  acceptedRemoteLocationNames: [],
  remote: false,
  remoteConfig: { __ref: `JobListingRemoteConfig:${id}` },
  compensation: '',
  liveStartAt: 1792669151,
  descriptionSnippet: '<p>A teaser, not the description.</p>',
  atsSource: null,
  ...over,
});

/**
 * A company jobs page. `jobs` are the edges; `foreign` are JobListing records
 * of other companies that sit in the cache without an edge, as on a page past
 * the last one.
 */
function companyPage({ slug = 'acme', name = 'Acme', live = null, totalPageCount = 1, jobs = [], foreign = [], kinds = {} } = {}) {
  const data = {
    ROOT_QUERY: { __typename: 'Query', [`startup(${JSON.stringify({ slug })})`]: { __ref: 'Startup:1' } },
    'Startup:1': {
      __typename: 'Startup', id: '1', slug, name,
      liveJobListingsCount: live ?? jobs.length,
      'jobListingsConnection({"after":"MA==","filters":{"acceptedRemoteLocationIds":[],"jobSourceIds":[],"jobTypes":[],"locationIds":[],"roleIds":[]},"first":20})': {
        __typename: 'JobListingConnection',
        totalPageCount,
        pageSize: 20,
        edges: jobs.map((j) => ({ __typename: 'JobListingEdge', node: { __ref: `JobListing:${j.id}` } })),
      },
    },
    'Startup:2': { __typename: 'Startup', id: '2', slug: 'globex', name: 'Globex' },
  };
  for (const j of [...jobs, ...foreign]) {
    data[`JobListing:${j.id}`] = j;
    data[`JobListingRemoteConfig:${j.id}`] = { __typename: 'JobListingRemoteConfig', id: String(j.id), kind: kinds[j.id] ?? null };
  }
  return html(data);
}

/** A JobListingSearchResult as a board page carries it. */
const result = (id, over = {}) => ({
  __typename: 'JobListingSearchResult',
  id: String(id),
  title: `QA Engineer ${id}`,
  slug: `qa-engineer-${id}`,
  jobType: 'full-time',
  locationNames: ['Berlin'],
  acceptedRemoteLocationNames: [],
  remote: false,
  remoteConfig: null,
  compensation: '€70k – €90k',
  liveStartAt: 1793924801,
  description: `Full description of job ${id}.`,
  atsSource: 'AtsIntegration::Ashby::Listing',
  ...over,
});

/** A board page: `companies` is [{ slug, name, jobs: [result…] }]. */
function boardPage({ total = null, pageCount = 1, companies = [] } = {}) {
  const shown = companies.reduce((n, c) => n + c.jobs.length, 0);
  const data = {
    ROOT_QUERY: {
      __typename: 'Query',
      talent: {
        __typename: 'Talent',
        'seoLandingPageJobSearchResults({"location":"germany","page":1,"role":"qa-engineer"})': {
          __typename: 'Results',
          totalStartupCount: companies.length,
          totalJobCount: total ?? shown,
          perPage: 20,
          pageCount,
          startups: companies.map((c, i) => ({ __ref: `StartupResult:${100 + i}` })),
        },
      },
    },
  };
  companies.forEach((c, i) => {
    data[`StartupResult:${100 + i}`] = {
      __typename: 'StartupResult', id: String(100 + i), slug: c.slug, name: c.name,
      highlightedJobListings: c.jobs.map((j) => ({ __ref: `JobListingSearchResult:${j.id}` })),
    };
    for (const j of c.jobs) data[`JobListingSearchResult:${j.id}`] = j;
  });
  return html(data);
}

/** Twenty companies with one job each, ids from `start`: a full board page. */
const fullBoardCompanies = (start) => Array.from({ length: 20 }, (_, i) => ({
  slug: `co-${start + i}`, name: `Co ${start + i}`, jobs: [result(start + i)],
}));

// What the transport throws for a 3xx under redirect: 'error' (refused) and
// under redirect: 'manual' (inspected: status and Location kept).
const redirectError = () => new TypeError('fetch failed', { cause: new Error('unexpected redirect') });
const manualRedirect = (status, location) => Object.assign(new Error(`HTTP ${status}`), { status, location });
const httpError = (status) => Object.assign(new Error(`HTTP ${status}`), { status });

/**
 * A fetchImpl answering from `route(url)`; records every call. Text responses
 * come back as `{ ok, status, text() }`, errors as rejections.
 */
function makeFetcher(route) {
  const fetcher = async (url, opts) => {
    fetcher.calls.push({ url, opts });
    const out = await route(url, fetcher.calls.length);
    if (out instanceof Error) throw out;
    return { ok: true, status: 200, text: async () => out, headers: { get: () => null } };
  };
  fetcher.calls = [];
  return fetcher;
}

/** Run `fn` with console.error captured. */
async function captureErrors(fn) {
  const lines = [];
  const orig = console.error;
  console.error = (...a) => { lines.push(a.join(' ')); };
  try {
    return { value: await fn(), lines };
  } catch (err) {
    return { error: err, lines };
  } finally {
    console.error = orig;
  }
}

const NO_SLEEP = async () => {};
const companyEntry = { name: 'Acme', careers_url: 'https://wellfound.com/company/acme' };
const boardEntry = (wellfound, extra = {}) => ({ name: 'WF board', provider: 'wellfound', wellfound, ...extra });
const companyEndpoint = companyJobsUrl('acme');

// ── meta, adapter ──

test('meta + adapter: wellfound / Wellfound / en; company URLs detect, the board needs provider + block', () => {
  assert.deepEqual(meta, { value: 'wellfound', label: 'Wellfound', region: 'en' });

  const hits = [
    ['https://wellfound.com/company/acme', 'acme'],
    ['https://wellfound.com/company/acme/jobs', 'acme'],
    ['https://wellfound.com/company/acme/jobs?page=2', 'acme'],
    ['https://www.wellfound.com/company/acme/', 'acme'],
    ['https://wellfound.com/company/example_co_', 'example_co_'],
    ['https://wellfound.com/company/Acme-1', 'acme-1'],
  ];
  for (const [u, slug] of hits) {
    assert.equal(companySlugFromUrl(u), slug, u);
    assert.equal(wellfoundAdapter.matches({ careers_url: u }), true, u);
    assert.equal(wellfoundAdapter.buildEndpoint({ careers_url: u }), `https://wellfound.com/company/${slug}/jobs`, u);
  }

  const misses = [
    'http://wellfound.com/company/acme',
    'https://wellfound.com.evil.example/company/acme',
    'https://evilwellfound.com/company/acme',
    'https://wellfound.com/role/qa-engineer',
    'https://wellfound.com/jobs/4881145-qa-engineer',
    'https://wellfound.com/company/',
    'https://wellfound.com/company/acme%2Fx',
    'not a url',
    '',
  ];
  for (const u of misses) {
    assert.equal(companySlugFromUrl(u), null, u);
    assert.equal(wellfoundAdapter.matches({ careers_url: u }), false, u);
  }
  for (const e of [null, undefined, {}, { careers_url: 42 }, { careers_url: null }]) {
    assert.equal(wellfoundAdapter.matches(e), false, JSON.stringify(e));
    assert.equal(wellfoundAdapter.buildEndpoint(e), null, JSON.stringify(e));
  }

  // The board is selected only by provider + block.
  assert.equal(wellfoundAdapter.matches(boardEntry({ roles: ['qa-engineer'] })), true);
  assert.equal(wellfoundAdapter.buildEndpoint(boardEntry({ roles: ['qa-engineer'] })), 'https://wellfound.com');
  assert.equal(wellfoundAdapter.matches({ provider: 'wellfound' }), false);
  assert.equal(wellfoundAdapter.buildEndpoint({ provider: 'wellfound' }), null);
  assert.equal(wellfoundAdapter.matches({ provider: 'wttj', wellfound: { roles: ['qa-engineer'] } }), false);
  // api: is honoured as a fallback
  assert.equal(wellfoundAdapter.buildEndpoint({ api: 'https://wellfound.com/company/acme' }), companyEndpoint);
  // A role URL never selects the board
  assert.equal(wellfoundAdapter.matches({ careers_url: 'https://wellfound.com/role/qa-engineer' }), false);
});

test('assertWellfoundUrl: https only, the pinned host, default port', () => {
  assert.equal(assertWellfoundUrl('https://wellfound.com'), 'https://wellfound.com');
  assert.equal(assertWellfoundUrl('https://www.wellfound.com/company/acme/jobs'), 'https://www.wellfound.com/company/acme/jobs');
  assert.throws(() => assertWellfoundUrl('http://wellfound.com'), /HTTPS/);
  assert.throws(() => assertWellfoundUrl('https://wellfound.com:8443/x'), /port/);
  assert.throws(() => assertWellfoundUrl('https://evil.example/company/acme'), /untrusted hostname/);
  assert.throws(() => assertWellfoundUrl('not a url'), /invalid URL/);
});

// ── helpers ──

test('parseCompensation: $/€/₹ ranges, a trailing currency code and an equity tail; anything else has none', () => {
  const cases = [
    ['$175k – $215k', { min: 175000, max: 215000, currency: 'USD' }],
    ['€80k – €100k', { min: 80000, max: 100000, currency: 'EUR' }],
    ['€80k – €100k • 0.1% – 0.5%', { min: 80000, max: 100000, currency: 'EUR' }],
    ['$100k – $130k • No equity', { min: 100000, max: 130000, currency: 'USD' }],
    ['$90k – $120k CAD', { min: 90000, max: 120000, currency: 'CAD' }],
    ['$90k – $120k CAD • No equity', { min: 90000, max: 120000, currency: 'CAD' }],
    ['₹10L – ₹25L • No equity', { min: 1000000, max: 2500000, currency: 'INR' }],
    ['$1.5k – $2k', { min: 1500, max: 2000, currency: 'USD' }],
  ];
  for (const [s, want] of cases) assert.deepEqual(parseCompensation(s), want, s);
  for (const s of ['', '0.5% – 1%', '$100k', '$100k – €120k', '$130k – $100k', 'Competitive', null, 42]) {
    assert.equal(parseCompensation(s), undefined, String(s));
  }
});

test('formatLocation: a remote-only job is located in its accepted regions; others list places, then Remote (regions)', () => {
  const qase = formatLocation({ locationNames: ['Delaware'], acceptedRemoteLocationNames: ['Europe'], remote: true }, 'REMOTE');
  assert.equal(qase.location, 'Remote (Europe)');
  assert.deepEqual(qase.locations, ['Delaware']);

  assert.equal(formatLocation({ locationNames: ['Geneva'], acceptedRemoteLocationNames: ['Switzerland', 'Paris, France'], remote: true }, 'ONSITE_OR_REMOTE').location,
    'Geneva; Remote (Switzerland, Paris, France)');
  assert.equal(formatLocation({ locationNames: ['Boston', 'Denver'], acceptedRemoteLocationNames: [], remote: true }, 'REMOTE').location,
    'Boston; Denver; Remote');

  const onsite = formatLocation({ locationNames: ['Munich', ' Munich ', ''], remote: false }, 'ONSITE');
  assert.equal(onsite.location, 'Munich');
  assert.deepEqual(onsite.locations, ['Munich']);

  const nothing = formatLocation({ remote: true }, null);
  assert.equal(nothing.location, 'Remote');
  assert.deepEqual(nothing.locations, []);
});

test('workplaceTypeOf: REMOTE and ONSITE when remote agrees; ONSITE_OR_REMOTE, a contradiction or no kind gives none', () => {
  const got = [
    workplaceTypeOf('REMOTE', true), workplaceTypeOf('ONSITE', false), workplaceTypeOf('ONSITE', undefined),
    workplaceTypeOf('ONSITE_OR_REMOTE', true), workplaceTypeOf('ONSITE', true), workplaceTypeOf('REMOTE', false),
    workplaceTypeOf(null, true), workplaceTypeOf(undefined, false),
  ];
  assert.deepEqual(got, ['remote', 'onsite', 'onsite', undefined, undefined, undefined, undefined, undefined]);
});

test('wellfoundListingIdentity: the company slug + string job id, nothing for an unusable part', () => {
  assert.deepEqual(wellfoundListingIdentity('acme', '4881145'),
    { ats_provider: 'wellfound', board_slug: 'acme', posting_id: '4881145' });
  for (const [s, id] of [['acme', 4881145], ['acme', '0123'], ['acme', ''], ['', '1'], [' acme', '1'], ['ac me', '1'], [null, '1']]) {
    assert.equal(wellfoundListingIdentity(s, id), undefined, `${s}/${id}`);
  }
});

// ── parsing: empty vs broken ──

test('a page without __NEXT_DATA__ or apolloState throws; a missing record or result set throws; empty lists are empty', () => {
  for (const page of [
    '<html><body>nothing</body></html>',
    '<script id="__NEXT_DATA__" type="application/json">{not json</script>',
    `<script id="__NEXT_DATA__" type="application/json">${JSON.stringify({ props: { pageProps: {} } })}</script>`,
  ]) {
    assert.throws(() => extractApolloState(page, 'test page'), /wellfound: test page/);
  }
  assert.throws(() => parseCompanyPage(companyPage({ slug: 'acme' }), 'globex', 'Globex'), /no startup record/);
  assert.throws(() => parseBoardPage(html({ ROOT_QUERY: { talent: {} } }), 'board'), /seoLandingPageJobSearchResults/);
  assert.equal(parseCompanyPage(companyPage({ jobs: [] }), 'acme', 'Acme').jobs.length, 0);
  assert.equal(parseBoardPage(boardPage({ companies: [] }), 'board').jobs.length, 0);
});

// ── company branch ──

test('company page: one request to /company/{slug}/jobs with redirect error; rows map to the job shape; the teaser is not a description', async () => {
  const jobs = [
    listing(4881145, {
      title: 'Senior Engineer, MCP & Developer Tools',
      slug: 'senior-engineer-mcp-developer-tools',
      locationNames: ['Delaware'], acceptedRemoteLocationNames: ['Europe'], remote: true,
      compensation: '€80k – €100k', jobType: 'full_time',
    }),
    listing(4756849, { title: 'Contract QA', slug: 'contract-qa', jobType: 'contract', liveStartAt: null }),
  ];
  const fetcher = makeFetcher(() => companyPage({ name: 'Acme Labs', jobs, kinds: { 4881145: 'REMOTE' } }));
  const out = await fetchWellfound(companyEndpoint, { fetchImpl: fetcher, company: companyEntry, sleep: NO_SLEEP });
  const [a, b] = out;

  assert.equal(fetcher.calls.length, 1);
  assert.equal(fetcher.calls[0].url, 'https://wellfound.com/company/acme/jobs');
  assert.equal(fetcher.calls[0].opts.redirect, 'error');
  assert.match(fetcher.calls[0].opts.headers['User-Agent'], /Mozilla/);

  assert.equal(out.length, 2);
  assert.equal(a.id, 'wellfound-4881145');
  assert.equal(a.url, 'https://wellfound.com/jobs/4881145-senior-engineer-mcp-developer-tools');
  assert.equal(a.title, 'Senior Engineer, MCP & Developer Tools');
  assert.equal(a.company, 'Acme Labs');
  assert.equal(a.location, 'Remote (Europe)');
  assert.equal(a.isRemote, true);
  assert.equal(a.workplaceType, 'Remote');
  assert.equal(a.date, new Date(1792669151000).toISOString());
  assert.equal(a.salary, '80000–100000 EUR');
  assert.deepEqual(a.listingIdentity, { ats_provider: 'wellfound', board_slug: 'acme', posting_id: '4881145' });
  assert.equal('description' in a, false); // the teaser is not a description
  assert.equal(a.source, 'wellfound');

  assert.equal(b.id, 'wellfound-4756849');
  assert.equal(b.workplaceType, '');
  assert.equal(b.isRemote, false);
  assert.equal(b.date, '');
  assert.equal(b.salary, '');
  assert.equal(b.location, 'Berlin');
});

test('company pages: ?page=2…totalPageCount, 250 ms between requests, redirect error on every page', async () => {
  const p1 = Array.from({ length: 20 }, (_, i) => listing(1000 + i));
  const p2 = Array.from({ length: 20 }, (_, i) => listing(2000 + i));
  const p3 = [listing(3000), listing(3001), listing(3002)];
  const pages = { 1: p1, 2: p2, 3: p3 };
  const fetcher = makeFetcher((url) => {
    const n = Number(new URL(url).searchParams.get('page') || 1);
    return companyPage({ totalPageCount: 3, live: 43, jobs: pages[n] });
  });
  const sleeps = [];
  const out = await fetchWellfound(companyEndpoint, {
    fetchImpl: fetcher, company: companyEntry, sleep: async (ms) => { sleeps.push(ms); },
  });

  assert.equal(out.length, 43);
  assert.deepEqual(fetcher.calls.map((c) => c.url), [
    'https://wellfound.com/company/acme/jobs',
    'https://wellfound.com/company/acme/jobs?page=2',
    'https://wellfound.com/company/acme/jobs?page=3',
  ]);
  assert.deepEqual(sleeps, [250, 250]);
  assert.ok(fetcher.calls.every((c) => c.opts.redirect === 'error'));
  assert.equal(out.truncated, undefined);
});

test('a page past the last one keeps no foreign JobListing: jobs come only through edges', async () => {
  const p1 = Array.from({ length: 20 }, (_, i) => listing(1000 + i));
  const foreign = [listing(9001, { startup: { __ref: 'Startup:2' } }), listing(9002, { startup: { __ref: 'Startup:2' } })];
  const fetcher = makeFetcher((url) => (url.includes('page=2')
    ? companyPage({ totalPageCount: 2, live: 20, jobs: [], foreign })
    : companyPage({ totalPageCount: 2, live: 20, jobs: p1 })));
  const out = await fetchWellfound(companyEndpoint, { fetchImpl: fetcher, company: companyEntry, sleep: NO_SLEEP });
  assert.equal(out.length, 20);
  assert.equal(out.some((j) => /900[12]/.test(j.url)), false);
});

test('a non-public row, or one without a usable id, slug or title, is skipped and the rest stands', async () => {
  const rows = [
    listing(1),
    listing(2, { public: false }),
    listing(3, { id: undefined }),
    listing(4, { slug: 'Bad Slug!' }),
    listing(5, { title: '  ' }),
    listing(6, { slug: 'bad-\uD800' }),
    listing(7, { id: '0007' }),
    listing(8),
  ];
  const fetcher = makeFetcher(() => companyPage({ jobs: rows }));
  const out = await fetchWellfound(companyEndpoint, { fetchImpl: fetcher, company: companyEntry, sleep: NO_SLEEP });
  assert.equal(out.map((j) => j.url.match(/jobs\/(\d+)/)[1]).join(','), '1,8');
});

test('an unknown company slug (404) throws a configuration error that keeps status 404', async () => {
  const fetcher = makeFetcher(() => httpError(404));
  const err = await fetchWellfound(companyEndpoint, { fetchImpl: fetcher, company: companyEntry, sleep: NO_SLEEP })
    .then(() => null, (e) => e);
  assert.match(err.message, /company "acme" not found/);
  assert.equal(err.status, 404);
  assert.equal(fetcher.calls.length, 1);
});

test('an entry with neither a company URL nor a wellfound: block throws before any request', async () => {
  const fetcher = makeFetcher(() => 'x');
  await assert.rejects(
    () => fetchWellfound('https://wellfound.com', { fetchImpl: fetcher, company: { name: 'NoUrl' } }),
    /needs careers_url/,
  );
  assert.equal(fetcher.calls.length, 0);
});

test('company pages: the source cap (25, max_pages, hard cap 100) bounds the walk whatever totalPageCount says, and warns', async () => {
  const full = (n) => Array.from({ length: 20 }, (_, i) => listing(n * 100 + i));
  const route = (url) => companyPage({ totalPageCount: 500, live: 10000, jobs: full(Number(new URL(url).searchParams.get('page') || 1)) });

  const f1 = makeFetcher(route);
  const { value: out, lines } = await captureErrors(() => fetchWellfound(companyEndpoint, { fetchImpl: f1, company: companyEntry, sleep: NO_SLEEP }));
  const f2 = makeFetcher(route);
  const { value: out2 } = await captureErrors(() => fetchWellfound(companyEndpoint, { fetchImpl: f2, company: { ...companyEntry, max_pages: 2 }, sleep: NO_SLEEP }));
  const f3 = makeFetcher(route);
  await captureErrors(() => fetchWellfound(companyEndpoint, { fetchImpl: f3, company: { ...companyEntry, max_pages: 100000 }, sleep: NO_SLEEP }));

  assert.equal(f1.calls.length, 25);
  assert.equal(out.truncated.reason, 'page-cap');
  assert.ok(lines.some((l) => /raise max_pages/.test(l)), lines.join('\n'));
  assert.equal(f2.calls.length, 2);
  assert.equal(out2.length, 40);
  assert.equal(f3.calls.length, 100);
});

test('a short page at the max_pages boundary ends the walk as complete', async () => {
  const fetcher = makeFetcher((url) => (url.includes('page=2')
    ? companyPage({ totalPageCount: 2, jobs: [listing(2)] })
    : companyPage({ totalPageCount: 2, jobs: Array.from({ length: 20 }, (_, i) => listing(100 + i)) })));
  const { value: out, lines } = await captureErrors(() => fetchWellfound(companyEndpoint, {
    fetchImpl: fetcher, company: { ...companyEntry, max_pages: 2 }, sleep: NO_SLEEP,
  }));
  assert.equal(out.length, 21);
  assert.equal(out.truncated, undefined);
  assert.equal(lines.some((l) => /raise max_pages/.test(l)), false);
});

test('a failed page 2 keeps page 1, marks the result fetch-error, and does not say "raise max_pages"', async () => {
  const fetcher = makeFetcher((url) => (url.includes('page=2')
    ? httpError(500)
    : companyPage({ totalPageCount: 3, jobs: Array.from({ length: 20 }, (_, i) => listing(100 + i)) })));
  const { value: out, lines } = await captureErrors(() => fetchWellfound(companyEndpoint, { fetchImpl: fetcher, company: companyEntry, sleep: NO_SLEEP }));
  assert.equal(out.length, 20);
  assert.equal(out.truncated.reason, 'fetch-error');
  assert.equal(lines.some((l) => /raise max_pages/.test(l)), false);
  assert.ok(lines.some((l) => /truncated at page 2/.test(l)), lines.join('\n'));
});

test('an unparseable later page keeps the pages read and marks unrecognised-page, also when the board expands the company', async () => {
  const route = (url) => (url.includes('page=2')
    ? '<html><body>Just a moment...</body></html>'
    : companyPage({ totalPageCount: 3, jobs: Array.from({ length: 20 }, (_, i) => listing(100 + i)) }));

  const { value: out, error } = await captureErrors(() => fetchWellfound(companyEndpoint, {
    fetchImpl: makeFetcher(route), company: companyEntry, sleep: NO_SLEEP,
  }));
  assert.equal(error, undefined);
  assert.equal(out.length, 20);
  assert.equal(out.truncated.reason, 'unrecognised-page');

  const board = boardPage({ total: 30, companies: [{ slug: 'acme', name: 'Acme', jobs: [result(100), result(101), result(102)] }] });
  const { value: boardOut } = await captureErrors(() => fetchWellfound('https://wellfound.com', {
    fetchImpl: makeFetcher((url) => (url.includes('/company/') ? route(url) : board)),
    company: boardEntry({ roles: ['qa-engineer'] }),
    sleep: NO_SLEEP,
  }));
  assert.equal(boardOut.length, 20);
  assert.equal(boardOut.truncated.reason, 'unrecognised-page');
});

test('fewer jobs than liveJobListingsCount warns and does not fail', async () => {
  const fetcher = makeFetcher(() => companyPage({ totalPageCount: 1, live: 5, jobs: [listing(1), listing(2)] }));
  const { lines } = await captureErrors(() => fetchWellfound(companyEndpoint, { fetchImpl: fetcher, company: companyEntry, sleep: NO_SLEEP }));
  assert.ok(lines.some((l) => /read 2 of the 5 jobs/.test(l)), lines.join(' | '));
});

test('company page: a Startup without a name or counts falls back to the entry name and reads one page', async () => {
  // The Startup carries no `name`, no liveJobListingsCount and the connection
  // no totalPageCount; the edges hold a numeric id, a non-string title, a
  // record missing from the cache and a null node.
  const data = {
    ROOT_QUERY: { __typename: 'Query', 'startup({"slug":"acme"})': { __ref: 'Startup:1' } },
    'Startup:1': {
      __typename: 'Startup', slug: 'acme',
      'jobListingsConnection({"first":20})': {
        __typename: 'JobListingConnection',
        edges: [
          { node: { __ref: 'JobListing:4881145' } },
          { node: { __ref: 'JobListing:2' } },
          { node: { __ref: 'JobListing:9' } },
          { node: { __ref: 'JobListing:3' } },
          { node: null },
        ],
      },
    },
    'JobListing:4881145': {
      __typename: 'JobListing', id: 4881145, public: true, title: 'Numeric id', slug: 'numeric-id',
      locationNames: ['Berlin', null, 7, 'Berlin'], remote: false, remoteConfig: null, compensation: '',
    },
    'JobListing:2': {
      __typename: 'JobListing', id: '2', public: true, title: 42, slug: 'bad-title',
      locationNames: ['Berlin'], remote: false, remoteConfig: null,
    },
    'JobListing:9': {
      __typename: 'JobListing', id: '9', public: true, title: 'No location', slug: 'no-location',
      remote: false, remoteConfig: null,
    },
  };
  const fetcher = makeFetcher(() => html(data));
  const out = await fetchWellfound(companyEndpoint, { fetchImpl: fetcher, company: companyEntry, sleep: NO_SLEEP });

  assert.equal(fetcher.calls.length, 1);
  assert.equal(out.length, 2);
  assert.equal(out[0].id, 'wellfound-4881145'); // a numeric id is read
  assert.equal(out[0].url, 'https://wellfound.com/jobs/4881145-numeric-id');
  assert.equal(out[0].company, 'Acme'); // the entry name; the Startup has none
  assert.equal(out[0].location, 'Berlin'); // non-strings and duplicates dropped
  assert.equal(out[0].date, '');
  assert.equal(out[0].salary, '');
  assert.equal(out[1].id, 'wellfound-9');
  assert.equal(out[1].location, '');
  assert.equal(out[1].isRemote, false);
  assert.equal(out.truncated, undefined);
});

test('company page: two jobListingsConnection records throw (the page shape is ambiguous)', () => {
  const data = {
    ROOT_QUERY: { __typename: 'Query', 'startup({"slug":"acme"})': { __ref: 'Startup:1' } },
    'Startup:1': {
      __typename: 'Startup', slug: 'acme', name: 'Acme',
      'jobListingsConnection({"first":20})': { __typename: 'JobListingConnection', edges: [] },
      'jobListingsConnection({"first":40})': { __typename: 'JobListingConnection', edges: [] },
    },
  };
  assert.throws(() => parseCompanyPage(html(data), 'acme', 'Acme'), /found 2 connections/);
});

test('company page: an unparseable first page throws instead of reading as an empty board', async () => {
  const err = await fetchWellfound(companyEndpoint, {
    fetchImpl: makeFetcher(() => '<html><body>Just a moment...</body></html>'),
    company: companyEntry,
    sleep: NO_SLEEP,
  }).then(() => null, (e) => e);
  assert.match(err.message, /__NEXT_DATA__/);
});

test('company pages: a capped walk without a liveJobListingsCount warns without a total', async () => {
  const full = (n) => Array.from({ length: 20 }, (_, i) => listing(n * 100 + i));
  // `live` is not a count here, so the page reports none.
  const fetcher = makeFetcher(() => companyPage({ totalPageCount: 500, live: 'n/a', jobs: full(1) }));
  const { value: out, lines } = await captureErrors(() => fetchWellfound(companyEndpoint, {
    fetchImpl: fetcher, company: { ...companyEntry, max_pages: 1 }, sleep: NO_SLEEP,
  }));
  assert.equal(fetcher.calls.length, 1);
  assert.equal(out.truncated.reason, 'page-cap');
  assert.equal('total' in out.truncated, false);
  assert.ok(lines.some((l) => /raise max_pages/.test(l) && /\(20 jobs\)/.test(l)), lines.join('\n'));
});

test('company pages: without the sleep seam the walk still paces itself between pages', async () => {
  const fetcher = makeFetcher((url) => (url.includes('page=2')
    ? companyPage({ totalPageCount: 2, jobs: [listing(2)] })
    : companyPage({ totalPageCount: 2, jobs: Array.from({ length: 20 }, (_, i) => listing(100 + i)) })));
  const out = await fetchWellfound(companyEndpoint, { fetchImpl: fetcher, company: companyEntry });
  assert.equal(fetcher.calls.length, 2);
  assert.equal(out.length, 21);
});

// ── board config ──

test('board config: a missing, empty or malformed wellfound: block throws a named error before any request', async () => {
  const cfgs = [
    ['empty block', {}],
    ['only remote', { remote: true }],
    ['remote without roles', { locations: ['germany'], remote: true }],
    ['unknown key', { roles: ['qa-engineer'], role: ['x'] }],
    ['uppercase slug', { roles: ['QA-Engineer'] }],
    ['slug with a slash', { locations: ['germany/berlin'] }],
    ['roles not a list', { roles: 'qa-engineer' }],
    ['remote not boolean', { roles: ['qa-engineer'], remote: 'yes' }],
    ['bad max_companies', { roles: ['qa-engineer'], max_companies: -1 }],
    ['too many pages', { roles: ['a', 'b', 'c', 'd', 'e'], locations: ['f', 'g', 'h', 'i', 'j'] }],
  ];
  for (const [label, cfg] of cfgs) {
    const fetcher = makeFetcher(() => boardPage());
    const err = await fetchWellfound('https://wellfound.com', {
      fetchImpl: fetcher, company: boardEntry(cfg), sleep: NO_SLEEP,
    }).then(() => null, (e) => e);
    assert.ok(err, `${label}: no throw`);
    assert.match(err.message, /^wellfound: WF board — /, label);
    assert.equal(fetcher.calls.length, 0, `${label}: made a request`);
  }
  // No block at all: resolveBoardConfig names it; the adapter already refuses
  // the entry (no endpoint), so the source is never reached with one.
  assert.throws(() => resolveBoardConfig({ name: 'WF board', provider: 'wellfound' }), /wellfound: WF board — the board needs/);
  // A block that is not an object is refused the same way.
  assert.throws(() => resolveBoardConfig({ name: 'B', provider: 'wellfound', wellfound: 'x' }), /wellfound: B — /);
});

test('board config: roles x locations, roles alone, locations alone, remote per role; max_companies defaults to 25, capped at 100', () => {
  const paths = (cfg) => resolveBoardConfig(boardEntry(cfg)).urls.map((u) => u.path).join(' ');
  assert.equal(paths({ roles: ['qa-engineer', 'software-engineer'], locations: ['germany'], remote: true }),
    '/role/l/qa-engineer/germany /role/l/software-engineer/germany /role/r/qa-engineer /role/r/software-engineer');
  assert.equal(paths({ roles: ['qa-engineer'] }), '/role/qa-engineer');
  assert.equal(paths({ locations: ['berlin', 'berlin'] }), '/location/berlin');
  assert.equal(resolveBoardConfig(boardEntry({ roles: ['x'] })).maxCompanies, 25);
  assert.equal(resolveBoardConfig(boardEntry({ roles: ['x'], max_companies: 500 })).maxCompanies, 100);
});

test('entry fallbacks: a nameless board entry reads as "Wellfound"; a nameless company entry errors as "entry"', async () => {
  // The config error names the block "Wellfound" when the entry has no name.
  assert.throws(() => resolveBoardConfig({ provider: 'wellfound', wellfound: {} }), /wellfound: Wellfound — the Wellfound board is global/);

  // No company URL and no block: the error names the nameless entry "entry".
  const err = await fetchWellfound('https://wellfound.com', {
    fetchImpl: makeFetcher(() => 'x'),
    company: { careers_url: 'https://example.com/careers' },
    sleep: NO_SLEEP,
  }).then(() => null, (e) => e);
  assert.match(err.message, /wellfound: entry needs careers_url/);

  // A board entry with no name still maps its rows.
  const out = await fetchWellfound('https://wellfound.com', {
    fetchImpl: makeFetcher(() => boardPage({ companies: [{ slug: 'acme', name: 'Acme', jobs: [result(11)] }] })),
    company: { provider: 'wellfound', wellfound: { roles: ['qa-engineer'] } },
    sleep: NO_SLEEP,
  });
  assert.equal(out.length, 1);
  assert.equal(out[0].company, 'Acme');
});

// ── board branch ──

test('board page: one request per filter URL; jobs carry the company from StartupResult and the full description', async () => {
  const companies = [
    {
      slug: 'acme',
      name: 'Acme',
      jobs: [result(11, {
        remote: true,
        acceptedRemoteLocationNames: ['Germany'],
        remoteConfig: { __typename: 'JobListingRemoteConfig', kind: 'REMOTE' },
        locationNames: ['Munich'],
      })],
    },
    { slug: 'globex', name: 'Globex', jobs: [result(21), result(22, { compensation: '' })] },
  ];
  const fetcher = makeFetcher(() => boardPage({ companies }));
  const out = await fetchWellfound('https://wellfound.com', {
    fetchImpl: fetcher,
    company: boardEntry({ roles: ['qa-engineer'], locations: ['germany'] }),
    sleep: NO_SLEEP,
  });
  const [a, b, c] = out;

  assert.equal(fetcher.calls.length, 1);
  assert.equal(fetcher.calls[0].url, 'https://wellfound.com/role/l/qa-engineer/germany');
  assert.equal(fetcher.calls[0].opts.redirect, 'error');
  assert.equal(out.length, 3);
  assert.equal(a.company, 'Acme');
  assert.equal(a.location, 'Remote (Germany)');
  assert.equal(a.description, 'Full description of job 11.'); // board rows keep it
  assert.equal(a.url, 'https://wellfound.com/jobs/11-qa-engineer-11');
  assert.equal(a.workplaceType, 'Remote');
  assert.deepEqual(a.listingIdentity, { ats_provider: 'wellfound', board_slug: 'acme', posting_id: '11' });
  assert.equal(a.salary, '70000–90000 EUR');
  assert.equal(b.company, 'Globex');
  assert.equal(c.salary, '');
  assert.equal(out.truncated, undefined);
});

test('board page: a result set without startups throws; unusable, dangling and uncounted companies are handled as missing fields', () => {
  // A null result set is a markup change, not an empty board.
  assert.throws(() => parseBoardPage(html({ ROOT_QUERY: { talent: null } }), 'board'), /found 0 result sets/);

  const data = {
    ROOT_QUERY: {
      __typename: 'Query',
      talent: {
        __typename: 'Talent',
        'seoLandingPageJobSearchResults({})': {
          __typename: 'Results',
          startups: [
            { __ref: 'StartupResult:1' },
            { __ref: 'StartupResult:2' },
            { __ref: 'StartupResult:3' },
            { __ref: 'StartupResult:4' },
            { __ref: 'StartupResult:404' },
            'junk',
          ],
        },
      },
    },
    'StartupResult:1': { __typename: 'StartupResult', slug: 'acme', name: 'Acme', highlightedJobListings: [{ __ref: 'JobListingSearchResult:11' }] },
    'StartupResult:2': { __typename: 'StartupResult', slug: 'globex', name: 'Globex' },
    'StartupResult:3': { __typename: 'StartupResult', slug: 'Bad Slug', name: 'Bad', highlightedJobListings: [] },
    'StartupResult:4': { __typename: 'StartupResult', slug: 'co', name: 42, highlightedJobListings: [] },
    'JobListingSearchResult:11': result(11),
  };
  const parsed = parseBoardPage(html(data), 'board');
  assert.equal(parsed.jobs.length, 1);
  assert.equal(parsed.jobs[0].company, 'Acme');
  assert.equal(parsed.rawCompanies, 6);
  assert.equal(parsed.rawShown, 1); // only the one real highlighted list
  assert.equal(parsed.totalJobCount, null); // missing counts stay null
  assert.equal(parsed.pageCount, null);
  assert.deepEqual(parsed.atLimit, []);
});

test('board: a job listed on two filter URLs is returned once; requests are 250 ms apart', async () => {
  const companies = [{ slug: 'acme', name: 'Acme', jobs: [result(11)] }];
  const fetcher = makeFetcher(() => boardPage({ companies }));
  const sleeps = [];
  const out = await fetchWellfound('https://wellfound.com', {
    fetchImpl: fetcher,
    company: boardEntry({ roles: ['qa-engineer'], locations: ['germany', 'berlin'] }),
    sleep: async (ms) => { sleeps.push(ms); },
  });
  assert.equal(fetcher.calls.length, 2);
  assert.equal(out.length, 1);
  assert.deepEqual(sleeps, [250]);
});

test('board pages: ?page=2…pageCount, never past it; pages after the first inspect a redirect instead of refusing it', async () => {
  const fetcher = makeFetcher((url) => {
    const n = Number(new URL(url).searchParams.get('page') || 1);
    return boardPage({ total: 60, pageCount: 3, companies: fullBoardCompanies(n * 100) });
  });
  const out = await fetchWellfound('https://wellfound.com', {
    fetchImpl: fetcher, company: boardEntry({ roles: ['qa-engineer'] }), sleep: NO_SLEEP,
  });
  assert.equal(fetcher.calls.length, 3);
  assert.equal(fetcher.calls[2].url, 'https://wellfound.com/role/qa-engineer?page=3');
  assert.equal(out.length, 60);
  assert.deepEqual(fetcher.calls.map((c) => c.opts.redirect), ['error', 'manual', 'manual']);
});

test('isPastEndRedirect: only a 303 back to page 1 of the same search on wellfound.com', () => {
  const path = '/role/l/qa-engineer/germany';
  const yes = [manualRedirect(303, `https://wellfound.com${path}`), manualRedirect(303, path)];
  const no = [
    manualRedirect(302, `https://wellfound.com${path}`),
    manualRedirect(303, `https://wellfound.com${path}?page=1`),
    manualRedirect(303, 'https://wellfound.com/login'),
    manualRedirect(303, `https://evil.example${path}`),
    manualRedirect(303, null),
    manualRedirect(303, 'http://['), // an unparseable Location header
    redirectError(),
    httpError(500),
  ];
  for (const e of yes) assert.equal(isPastEndRedirect(e, path), true);
  for (const e of no) assert.equal(isPastEndRedirect(e, path), false);
});

test('board: a 303 back to page 1 on a later page ends the walk as complete (the list shrank)', async () => {
  const fetcher = makeFetcher((url) => (url.includes('page=2')
    ? manualRedirect(303, 'https://wellfound.com/role/qa-engineer')
    : boardPage({ total: 40, pageCount: 2, companies: fullBoardCompanies(100) })));
  const { value: out, lines } = await captureErrors(() => fetchWellfound('https://wellfound.com', {
    fetchImpl: fetcher, company: boardEntry({ roles: ['qa-engineer'] }), sleep: NO_SLEEP,
  }));
  assert.equal(out.length, 20);
  assert.equal(out.truncated, undefined);
  assert.deepEqual(lines, []);
});

test('board: another redirect on a later page keeps page 1 and marks fetch-error', async () => {
  const fetcher = makeFetcher((url) => (url.includes('page=2')
    ? manualRedirect(302, 'https://wellfound.com/login')
    : boardPage({ total: 40, pageCount: 2, companies: fullBoardCompanies(100) })));
  const { value: out, lines } = await captureErrors(() => fetchWellfound('https://wellfound.com', {
    fetchImpl: fetcher, company: boardEntry({ roles: ['qa-engineer'] }), sleep: NO_SLEEP,
  }));
  assert.equal(out.length, 20);
  assert.equal(out.truncated.reason, 'fetch-error');
  assert.ok(lines.some((l) => /truncated at page 2/.test(l)), lines.join('\n'));
});

test('board: an unparseable later page keeps the pages read and marks unrecognised-page; an unparseable first page throws', async () => {
  const fetcher = makeFetcher((url) => (url.includes('page=2')
    ? '<html><body>Just a moment...</body></html>'
    : boardPage({ total: 40, pageCount: 2, companies: fullBoardCompanies(100) })));
  const { value: out, error } = await captureErrors(() => fetchWellfound('https://wellfound.com', {
    fetchImpl: fetcher, company: boardEntry({ roles: ['qa-engineer'] }), sleep: NO_SLEEP,
  }));
  assert.equal(error, undefined);
  assert.equal(out.length, 20);
  assert.equal(out.truncated.reason, 'unrecognised-page');

  const first = await fetchWellfound('https://wellfound.com', {
    fetchImpl: makeFetcher(() => '<html>no data</html>'),
    company: boardEntry({ roles: ['qa-engineer'] }),
    sleep: NO_SLEEP,
  }).then(() => null, (e) => e);
  assert.match(first.message, /__NEXT_DATA__/);
});

test('board: a 303 or 404 on page 1 is a configuration error naming the path, never an empty or broader result', async () => {
  for (const [label, answer] of [['303', redirectError()], ['404', httpError(404)]]) {
    const fetcher = makeFetcher(() => answer);
    const err = await fetchWellfound('https://wellfound.com', {
      fetchImpl: fetcher,
      company: boardEntry({ roles: ['qa-engineer'], locations: ['nowhere'] }),
      sleep: NO_SLEEP,
    }).then(() => null, (e) => e);
    assert.ok(err, `${label}: no throw`);
    assert.match(err.message, /\/role\/l\/qa-engineer\/nowhere .*check the slugs/, label);
    if (label === '404') assert.equal(err.status, 404);
  }
});

test('board pages: the source cap (10, or max_pages) bounds the walk whatever pageCount says, and warns', async () => {
  const route = (url) => boardPage({
    total: 2000, pageCount: 100,
    companies: fullBoardCompanies(Number(new URL(url).searchParams.get('page') || 1) * 100),
  });
  const f1 = makeFetcher(route);
  const { value: out, lines } = await captureErrors(() => fetchWellfound('https://wellfound.com', {
    fetchImpl: f1, company: boardEntry({ roles: ['qa-engineer'] }), sleep: NO_SLEEP,
  }));
  const f2 = makeFetcher(route);
  await captureErrors(() => fetchWellfound('https://wellfound.com', {
    fetchImpl: f2, company: boardEntry({ roles: ['qa-engineer'] }, { max_pages: 3 }), sleep: NO_SLEEP,
  }));
  assert.equal(f1.calls.length, 10);
  assert.equal(out.truncated.reason, 'page-cap');
  assert.ok(lines.some((l) => /raise max_pages/.test(l)), lines.join('\n'));
  assert.equal(f2.calls.length, 3);
});

// ── board completeness ──

test('board completeness: a company at the 3-job limit on an incomplete board is read in full; board rows keep their description', async () => {
  const board = boardPage({
    total: 6,
    companies: [
      { slug: 'acme', name: 'Acme', jobs: [result(1), result(2), result(3)] },
      { slug: 'globex', name: 'Globex', jobs: [result(9)] },
    ],
  });
  const acme = companyPage({ slug: 'acme', name: 'Acme', jobs: [listing(1), listing(2), listing(3), listing(4), listing(5)] });
  const fetcher = makeFetcher((url) => (url.includes('/company/') ? acme : board));
  const out = await fetchWellfound('https://wellfound.com', {
    fetchImpl: fetcher,
    company: boardEntry({ roles: ['qa-engineer'], locations: ['germany'] }),
    sleep: NO_SLEEP,
  });
  const one = out.find((j) => j.url.includes('/jobs/1-'));
  assert.deepEqual(fetcher.calls.map((c) => c.url), [
    'https://wellfound.com/role/l/qa-engineer/germany',
    'https://wellfound.com/company/acme/jobs',
  ]);
  assert.equal(out.length, 6);
  assert.equal(one.description, 'Full description of job 1.');
  assert.equal(out.truncated, undefined);
  assert.ok(fetcher.calls.every((c) => c.opts.redirect === 'error'));
});

test('board completeness: a complete board reads no company page', async () => {
  const fetcher = makeFetcher(() => boardPage({ companies: [{ slug: 'acme', name: 'Acme', jobs: [result(1), result(2), result(3)] }] }));
  const out = await fetchWellfound('https://wellfound.com', {
    fetchImpl: fetcher, company: boardEntry({ roles: ['qa-engineer'], locations: ['germany'] }), sleep: NO_SLEEP,
  });
  assert.equal(fetcher.calls.length, 1);
  assert.equal(out.length, 3);
});

test('board completeness: max_companies bounds the company reads, marks the result company-cap and warns', async () => {
  const companies = Array.from({ length: 4 }, (_, i) => ({
    slug: `co-${i}`, name: `Co ${i}`, jobs: [result(i * 10 + 1), result(i * 10 + 2), result(i * 10 + 3)],
  }));
  const fetcher = makeFetcher((url) => (url.includes('/company/')
    ? companyPage({ slug: url.match(/company\/([^/]+)/)[1], jobs: [] })
    : boardPage({ total: 100, companies })));
  const { value: out, lines } = await captureErrors(() => fetchWellfound('https://wellfound.com', {
    fetchImpl: fetcher,
    company: boardEntry({ roles: ['qa-engineer'], max_companies: 2 }),
    sleep: NO_SLEEP,
  }));
  assert.equal(fetcher.calls.filter((c) => c.url.includes('/company/')).length, 2);
  assert.equal(out.truncated.reason, 'company-cap');
  assert.ok(lines.some((l) => /raise wellfound\.max_companies/.test(l)), lines.join('\n'));
});

test('board completeness: a failed company read keeps the board rows and marks fetch-error', async () => {
  const fetcher = makeFetcher((url) => (url.includes('/company/')
    ? httpError(500)
    : boardPage({ total: 10, companies: [{ slug: 'acme', name: 'Acme', jobs: [result(1), result(2), result(3)] }] })));
  const { value: out } = await captureErrors(() => fetchWellfound('https://wellfound.com', {
    fetchImpl: fetcher, company: boardEntry({ roles: ['qa-engineer'] }), sleep: NO_SLEEP,
  }));
  assert.equal(out.length, 3);
  assert.equal(out.truncated.reason, 'fetch-error');
});

// ── listingIdentity across URLs ──

test('listingIdentity: board and company rows of one job share it; a renamed slug keeps the id', async () => {
  const [boardRow] = await fetchWellfound('https://wellfound.com', {
    fetchImpl: makeFetcher(() => boardPage({ companies: [{ slug: 'acme', name: 'Acme', jobs: [result(4881145, { slug: 'qa-engineer' })] }] })),
    company: boardEntry({ roles: ['qa-engineer'] }),
    sleep: NO_SLEEP,
  });
  const [companyRow] = await fetchWellfound(companyEndpoint, {
    fetchImpl: makeFetcher(() => companyPage({ jobs: [listing(4881145, { slug: 'qa-engineer' })] })),
    company: companyEntry,
    sleep: NO_SLEEP,
  });
  assert.deepEqual(boardRow.listingIdentity, companyRow.listingIdentity);
  const renamed = { ...companyRow, url: 'https://wellfound.com/jobs/4881145-senior-qa-engineer' };
  assert.equal(renamed.listingIdentity.posting_id, '4881145');

  const [other] = await fetchWellfound(companyEndpoint, {
    fetchImpl: makeFetcher(() => companyPage({ jobs: [listing(4881146, { slug: 'qa-engineer' })] })),
    company: companyEntry,
    sleep: NO_SLEEP,
  });
  assert.notEqual(other.listingIdentity.posting_id, boardRow.listingIdentity.posting_id);
});

// ── transport guards ──

test('fetchWellfound: an off-host endpoint is refused before any request; a pre-aborted signal fails loud', async () => {
  let fetched = false;
  await assert.rejects(
    () => fetchWellfound('https://evil.example/company/acme/jobs', {
      fetchImpl: async () => { fetched = true; return { ok: true, status: 200, text: async () => '' }; },
      company: companyEntry,
    }),
    /untrusted hostname/,
  );
  assert.equal(fetched, false);

  const controller = new AbortController();
  controller.abort();
  await assert.rejects(
    () => fetchWellfound(companyEndpoint, {
      fetchImpl: async () => { fetched = true; return { ok: true, status: 200, text: async () => '' }; },
      company: companyEntry,
      signal: controller.signal,
    }),
    /abort/i,
  );
  assert.equal(fetched, false);
});
