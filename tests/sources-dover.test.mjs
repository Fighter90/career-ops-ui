/**
 * Dover source (v1.253.0 parent parity) — CI-isolated suite.
 * Ported from the parent's dover provider cases: board resolution (UUID
 * regex, https + host pin, decoded company segment), the DRF page parse
 * (is_published/is_sample drops, primary-first locations, "Remote
 * (International)" rendering, surrogate-safe id segment, hasNext), the
 * max_pages cap, and the pagination stop rules (first-page failure throws;
 * later-page failure keeps partials and — CAR-255 parity — a page cap or a
 * later-page fetch error marks the result `truncated`, the canonical
 * partial-read shape; a short page
 * or a missing `next` ends the sweep). No network — parseDoverPage is pure;
 * fetchDover runs on a fake fetchImpl.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseDoverPage,
  resolveBoard,
  resolveMaxPages,
  apiUrlFor,
  assertDoverUrl,
  fetchDover,
  PAGE_SIZE,
  DEFAULT_MAX_PAGES,
  MAX_PAGES_CAP,
  HOST,
} from '../server/lib/sources/dover.mjs';
import { doverAdapter } from '../server/lib/portals/adapters/dover.mjs';

const UUID = '0f0e9d8c-7b6a-5432-1098-76543210fedc';
const CAREERS_URL = `https://app.dover.com/Acme/careers/${UUID}`;
const ENTRY = { name: 'Acme', provider: 'dover', careers_url: CAREERS_URL };

const result = (i, extra = {}) => ({ id: `job-${i}`, title: `Role ${i}`, locations: [], ...extra });
const page = (results, next = '') => ({ count: results.length, next, previous: null, results });
const fullPage = (offset, withNext = true) => page(
  Array.from({ length: PAGE_SIZE }, (_, i) => result(offset + i)),
  withNext ? `https://${HOST}/api/v1/careers-page/${UUID}/jobs?limit=${PAGE_SIZE}&offset=${offset + PAGE_SIZE}` : '',
);

test('dover: resolveBoard — https + host + <company>/careers/<uuid> only', () => {
  assert.deepEqual(resolveBoard(ENTRY), { company: 'Acme', board: UUID, slug: null });
  assert.deepEqual(
    resolveBoard({ careers_url: `https://app.dover.com/Acme/careers/${UUID.toUpperCase()}` }),
    { company: 'Acme', board: UUID, slug: null },
    'the board is normalised to lowercase');
  assert.deepEqual(
    resolveBoard({ careers_url: `https://app.dover.com/Acme%20Corp/careers/${UUID}` }),
    { company: 'Acme Corp', board: UUID, slug: null },
    'the company segment is decoded');
  assert.equal(resolveBoard({ careers_url: `http://app.dover.com/Acme/careers/${UUID}` }), null, 'http is refused');
  assert.equal(resolveBoard({ careers_url: `https://evil.com/Acme/careers/${UUID}` }), null, 'foreign host refused');
  assert.equal(resolveBoard({ careers_url: `https://app.dover.com/Acme/jobs/${UUID}` }), null, 'wrong path marker');
  assert.equal(resolveBoard({ careers_url: 'https://app.dover.com/Acme/careers/not-a-uuid' }), null);
  assert.equal(resolveBoard({ careers_url: 'https://app.dover.com/careers' }), null);
  assert.equal(resolveBoard({ careers_url: 'not a url' }), null);
  assert.equal(resolveBoard({}), null);
  assert.equal(resolveBoard(null), null);
});

test('dover: resolveMaxPages — positive integer, capped at 20', () => {
  assert.equal(resolveMaxPages({}), DEFAULT_MAX_PAGES);
  assert.equal(resolveMaxPages({ max_pages: 3 }), 3);
  assert.equal(resolveMaxPages({ max_pages: 9999 }), MAX_PAGES_CAP);
  assert.equal(resolveMaxPages({ max_pages: -1 }), DEFAULT_MAX_PAGES);
  assert.equal(resolveMaxPages({ max_pages: 0 }), DEFAULT_MAX_PAGES);
  assert.equal(resolveMaxPages({ max_pages: '5' }), DEFAULT_MAX_PAGES, 'a non-integer is ignored, not trusted');
});

test('dover: apiUrlFor — limit/offset pagination on the pinned host', () => {
  assert.equal(
    apiUrlFor(UUID, 0),
    `https://${HOST}/api/v1/careers-page/${UUID}/jobs?limit=${PAGE_SIZE}&offset=0`);
  assert.equal(
    apiUrlFor(UUID, 2),
    `https://${HOST}/api/v1/careers-page/${UUID}/jobs?limit=${PAGE_SIZE}&offset=${PAGE_SIZE * 2}`);
});

test('dover: parseDoverPage — valid rows build the apply URL from the careers_url company', () => {
  const { jobs, rawCount, hasNext } = parseDoverPage(
    page([result(1), result(2)]),
    { companyName: 'Acme', companySegment: 'Acme' });
  assert.equal(rawCount, 2);
  assert.equal(hasNext, false);
  assert.equal(jobs.length, 2);
  assert.equal(jobs[0].title, 'Role 1');
  assert.equal(jobs[0].url, `https://${HOST}/apply/Acme/job-1`);
  assert.equal(jobs[0].company, 'Acme');
});

test('dover: parseDoverPage — a percent-encoded id stays in the URL, a lone surrogate drops the row', () => {
  const { jobs } = parseDoverPage(
    page([result(1, { id: 'a/b c' }), result(2, { id: '\uD800lone' }), result(3, { id: 42 })]),
    { companyName: 'Acme', companySegment: 'Acme' });
  assert.equal(jobs.length, 1, 'surrogate and non-string ids drop just their row');
  assert.equal(jobs[0].url, `https://${HOST}/apply/Acme/a%2Fb%20c`);
});

test('dover: parseDoverPage — unpublished and sample rows are dropped', () => {
  const { jobs } = parseDoverPage(
    page([
      result(1, { is_published: false }),
      result(2, { is_sample: true }),
      result(3),
    ]),
    { companyName: 'Acme', companySegment: 'Acme' });
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].title, 'Role 3');
});

test('dover: parseDoverPage — locations render primary-first, deduped, " · "-joined', () => {
  const { jobs } = parseDoverPage(
    page([result(1, {
      locations: [
        { location_type: 'ONSITE', name: 'Berlin Office', is_primary: false },
        { location_type: 'ONSITE', location_option: { display_name: 'Berlin, Germany' }, is_primary: true },
        { location_type: 'ONSITE', location_option: { display_name: 'Berlin, Germany' }, is_primary: false },
        'garbage',
      ],
    })]),
    { companyName: 'Acme', companySegment: 'Acme' });
  assert.equal(jobs[0].location, 'Berlin, Germany · Berlin Office');
});

test('dover: parseDoverPage — worldwide remote renders "Remote (International)", never a US city', () => {
  const { jobs } = parseDoverPage(
    page([result(1, {
      locations: [{ location_type: 'REMOTE', location_option: { display_name: 'International', country: 'US' } }],
    })]),
    { companyName: 'Acme', companySegment: 'Acme' });
  assert.equal(jobs[0].location, 'Remote (International)');
});

test('dover: parseDoverPage — hybrid and workplace_type fallbacks', () => {
  const { jobs } = parseDoverPage(
    page([
      result(1, { locations: [{ location_type: 'HYBRID', location_option: { display_name: 'London, UK' } }] }),
      result(2, { workplace_type: 'REMOTE' }),
      result(3, { locations: [{ location_type: 'REMOTE' }], workplace_type: 'REMOTE' }),
    ]),
    { companyName: 'Acme', companySegment: 'Acme' });
  assert.equal(jobs[0].location, 'London, UK (Hybrid)');
  assert.equal(jobs[1].location, 'Remote', 'no locations + workplace REMOTE reads as Remote');
  assert.equal(jobs[2].location, 'Remote', 'a placeless REMOTE location renders bare Remote');
});

test('dover: parseDoverPage — a non-DRF envelope throws naming what arrived', () => {
  assert.throws(
    () => parseDoverPage({ count: 5 }, { companyName: 'Acme', companySegment: 'Acme' }),
    /expected results\[\], got: \[count\]/);
  assert.throws(
    () => parseDoverPage('login page', { companyName: 'Acme', companySegment: 'Acme' }),
    /got: \[string\]/);
  assert.throws(
    () => parseDoverPage(null, { companyName: 'Acme', companySegment: 'Acme' }),
    /dover: unexpected response/);
});

test('dover: hasNext follows json.next', () => {
  assert.equal(parseDoverPage(page([], 'https://x'), { companyName: 'A', companySegment: 'A' }).hasNext, true);
  assert.equal(parseDoverPage(page([], ''), { companyName: 'A', companySegment: 'A' }).hasNext, false);
  assert.equal(parseDoverPage(page([result(1)]), { companyName: 'A', companySegment: 'A' }).hasNext, false);
});

test('dover: assertDoverUrl — HTTPS on the API host only, default port only', () => {
  assert.equal(assertDoverUrl(apiUrlFor(UUID, 0)), apiUrlFor(UUID, 0));
  assert.throws(() => assertDoverUrl(`http://${HOST}/api/v1/careers-page/x/jobs`), /must use HTTPS/);
  assert.throws(() => assertDoverUrl(`https://${HOST}:8443/api/v1/careers-page/x/jobs`), /non-default port/);
  assert.throws(() => assertDoverUrl('https://evil.example/jobs'), /untrusted hostname/);
  assert.throws(() => assertDoverUrl('not a url'), /invalid URL/);
});

test('dover: fetchDover — the first page failing means there is no board', async () => {
  let calls = 0;
  const fetchImpl = async () => { calls += 1; return { ok: false, status: 404, headers: { get: () => null }, json: async () => ({}) }; };
  await assert.rejects(
    () => fetchDover(apiUrlFor(UUID, 0), { fetchImpl, company: ENTRY, delayMs: 0 }),
    /HTTP 404/);
  assert.equal(calls, 1, 'a permanent 4xx is not retried');
});

test('dover: fetchDover — a later page failing keeps the collected jobs and marks the board partial', async () => {
  let calls = 0;
  const fetchImpl = async () => {
    calls += 1;
    if (calls === 1) return { ok: true, status: 200, json: async () => fullPage(0) };
    return { ok: false, status: 503, headers: { get: () => null }, json: async () => ({}) };
  };
  const jobs = await fetchDover(apiUrlFor(UUID, 0), { fetchImpl, company: ENTRY, delayMs: 0, retries: 0 });
  assert.equal(calls, 2);
  assert.equal(jobs.length, PAGE_SIZE, 'page-1 jobs kept');
  // CAR-255 parity (upstream dover) — a fetch-error stop is a partial read,
  // tagged in the canonical shape so the scan reports the board as partial.
  assert.deepEqual(jobs.truncated, { reason: 'fetch-error', fetched: PAGE_SIZE });
});

test('dover: fetchDover — a later-page shape throw keeps the collected jobs and marks the board partial', async () => {
  let calls = 0;
  const fetchImpl = async () => {
    calls += 1;
    if (calls === 1) return { ok: true, status: 200, json: async () => fullPage(0) };
    // A shape change on page 2 (no results[]): the parse throws inside the
    // try, so the page-1 partials survive instead of being discarded.
    return { ok: true, status: 200, json: async () => ({ count: 5 }) };
  };
  const jobs = await fetchDover(apiUrlFor(UUID, 0), { fetchImpl, company: ENTRY, delayMs: 0, retries: 0 });
  assert.equal(calls, 2);
  assert.equal(jobs.length, PAGE_SIZE, 'page-1 jobs kept');
  assert.deepEqual(jobs.truncated, { reason: 'fetch-error', fetched: PAGE_SIZE }, 'a shape stop is a partial read too');
});

test('dover: fetchDover — a short page (raw count, before filtering) ends the sweep', async () => {
  let calls = 0;
  const fetchImpl = async () => {
    calls += 1;
    return {
      ok: true,
      status: 200,
      json: async () => page(Array.from({ length: 12 }, (_, i) => result(i)), 'https://next'),
    };
  };
  const jobs = await fetchDover(apiUrlFor(UUID, 0), { fetchImpl, company: ENTRY, delayMs: 0 });
  assert.equal(calls, 1);
  assert.equal(jobs.length, 12);
  assert.equal(jobs.doverTruncated, undefined);
});

test('dover: fetchDover — a missing `next` ends the sweep on a full page', async () => {
  let calls = 0;
  const fetchImpl = async () => {
    calls += 1;
    return { ok: true, status: 200, json: async () => fullPage(0, false) };
  };
  const jobs = await fetchDover(apiUrlFor(UUID, 0), { fetchImpl, company: ENTRY, delayMs: 0 });
  assert.equal(calls, 1);
  assert.equal(jobs.length, PAGE_SIZE);
});

test('dover: fetchDover — exhausting max_pages marks the array truncated (partial board)', async () => {
  let calls = 0;
  const fetchImpl = async () => {
    calls += 1;
    return { ok: true, status: 200, json: async () => fullPage((calls - 1) * PAGE_SIZE) };
  };
  const jobs = await fetchDover(apiUrlFor(UUID, 0), {
    fetchImpl, company: { ...ENTRY, max_pages: 2 }, delayMs: 0,
  });
  assert.equal(calls, 2);
  assert.equal(jobs.length, PAGE_SIZE * 2);
  assert.deepEqual(jobs.truncated, { reason: 'page-cap', fetched: PAGE_SIZE * 2 }, 'the cap stopped the sweep — the board is partial');
});

test('dover: fetchDover — a short last-allowed page is a natural end, not a cap stop', async () => {
  // Page 2 (the last allowed) is short → the natural-end break fires without
  // incrementing page, so the sweep must NOT read as a ceiling stop.
  let calls = 0;
  const fetchImpl = async () => {
    calls += 1;
    return { ok: true, status: 200, json: async () => (calls === 1 ? fullPage(0) : page([result(999)])) };
  };
  const jobs = await fetchDover(apiUrlFor(UUID, 0), {
    fetchImpl, company: { ...ENTRY, max_pages: 2 }, delayMs: 0,
  });
  assert.equal(calls, 2);
  assert.equal(jobs.length, PAGE_SIZE + 1);
  assert.equal(jobs.doverTruncated, undefined);
  assert.equal(jobs.truncated, undefined, 'a short last-allowed page is a natural end, not a partial read');
});

test('dover: fetchDover — normalized rows carry the web-ui shape', async () => {
  const fetchImpl = async () => ({
    ok: true,
    status: 200,
    json: async () => page([result(1, { title: 'Remote Platform Engineer' })]),
  });
  const jobs = await fetchDover(apiUrlFor(UUID, 0), { fetchImpl, company: ENTRY, delayMs: 0 });
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].id, `dover-https://${HOST}/apply/Acme/job-1`);
  assert.equal(jobs[0].source, 'dover');
  assert.equal(jobs[0].company, 'Acme');
  assert.equal(jobs[0].isRemote, true);
  assert.equal(jobs[0].date, '');
});

test('dover: fetchDover — an entry without a resolvable board rejects before any request', async () => {
  const fetchImpl = async () => { throw new Error('must not be called'); };
  await assert.rejects(
    () => fetchDover(apiUrlFor(UUID, 0), { fetchImpl, company: { name: 'Acme', careers_url: 'https://app.dover.com/Acme' }, delayMs: 0 }),
    /cannot derive the app\.dover\.com board/);
});

test('dover adapter: provider- or host-selected, endpoint resolved, invalid → null, null-safe matches', () => {
  assert.equal(doverAdapter.buildEndpoint(ENTRY), apiUrlFor(UUID, 0));
  assert.equal(doverAdapter.buildEndpoint({ provider: 'dover', careers_url: 'https://app.dover.com/Acme' }), null);
  assert.equal(doverAdapter.buildEndpoint({ provider: 'dover' }), null);
  assert.equal(doverAdapter.matches(ENTRY), true, 'provider-selected');
  assert.equal(doverAdapter.matches({ careers_url: CAREERS_URL }), true, 'a Dover-hosted careers_url auto-detects');
  assert.equal(doverAdapter.matches({ careers_url: 'https://app.dover.com/Acme/notcareers/xyz' }), false, 'a non-careers path is never claimed');
  assert.equal(doverAdapter.matches({ provider: 'greenhouse' }), false);
  assert.equal(doverAdapter.matches(null), false, 'a null entry is false, never a throw');
  assert.equal(doverAdapter.matches(undefined), false);
  assert.equal(doverAdapter.matches(42), false);
});

// ---------------------------------------------------------------------------
// CAR-300 (parent #7290) — the second public URL form:
// `https://app.dover.com/jobs/<slug>`. The slug resolves to the board uuid
// through `GET /api/v1/careers-page-slug/<slug>` at fetch time; today such an
// entry matches no adapter and is silently skipped.
// ---------------------------------------------------------------------------

const SLUG = 'acme';
const SLUG_URL = `https://app.dover.com/jobs/${SLUG}`;
const SLUG_LOOKUP = `https://${HOST}/api/v1/careers-page-slug/${SLUG}`;
const lookupBody = { id: UUID, slug: SLUG, name: 'Acme Corp' };

test('dover: resolveBoard — returns { slug, board: null } for the /jobs/<slug> form (parent #7290)', () => {
  assert.deepEqual(resolveBoard({ careers_url: SLUG_URL }), { company: 'acme', board: null, slug: 'acme' });
  assert.deepEqual(
    resolveBoard({ careers_url: `${SLUG_URL}/` }),
    { company: 'acme', board: null, slug: 'acme' },
    'a trailing slash is ignored');
  assert.deepEqual(
    resolveBoard({ careers_url: `${SLUG_URL}?utm_source=x` }),
    { company: 'acme', board: null, slug: 'acme' },
    'a query string is ignored');
  // Overlap: a company literally named "jobs" publishes /jobs/careers/<uuid>.
  // That is the <Company>/careers/<uuid> form (checked first), not the slug
  // form with slug "careers" — that reading would discard the board id.
  assert.deepEqual(
    resolveBoard({ careers_url: `https://app.dover.com/jobs/careers/${UUID}` }),
    { company: 'jobs', board: UUID, slug: null },
  );
  assert.equal(
    resolveBoard({ careers_url: 'https://app.dover.com/jobs/careers' })?.slug,
    'careers',
    'a real slug named "careers" (no uuid after it) is still the slug form',
  );
});

test('dover: resolveBoard — returns null (no throw) for malformed /jobs/<slug> URLs (parent #7290)', () => {
  const slugJunk = [
    'https://app.dover.com/jobs',                   // no slug
    'https://app.dover.com/jobs/',                  // no slug
    'http://app.dover.com/jobs/acme',               // non-https
    'https://example.com/jobs/acme',                // other host
    'https://evil.example/app.dover.com/jobs/acme', // path spoof
    'https://app.dover.com/jobs/ac%2Fme',           // percent-escaped slash
    'https://app.dover.com/jobs/ac.me',             // dot
    'https://app.dover.com/jobs/-acme',             // non-alphanumeric edge
    `https://app.dover.com/jobs/${'a'.repeat(101)}`, // over-long
    'https://app.dover.com/jobs/acme/extra',        // extra path segment
    `https://app.dover.com/Acme/careers/${UUID}/extra`, // extra segment after the board
  ];
  for (const u of slugJunk) {
    assert.equal(resolveBoard({ careers_url: u }), null, u);
    assert.equal(doverAdapter.buildEndpoint({ careers_url: u }), null, u);
    assert.equal(doverAdapter.matches({ careers_url: u }), false, u);
  }
});

test('dover adapter: buildEndpoint claims the /jobs/<slug> form via the slug lookup URL (parent #7290)', () => {
  assert.equal(doverAdapter.buildEndpoint({ careers_url: SLUG_URL }), SLUG_LOOKUP);
  assert.equal(doverAdapter.buildEndpoint({ careers_url: `${SLUG_URL}/` }), SLUG_LOOKUP);
  assert.equal(doverAdapter.buildEndpoint({ careers_url: `${SLUG_URL}?utm_source=x` }), SLUG_LOOKUP);
  assert.equal(doverAdapter.matches({ careers_url: SLUG_URL }), true, 'the slug form auto-detects');
  // The <Company>/careers/<uuid> form keeps resolving to the page-0 list API.
  assert.equal(doverAdapter.buildEndpoint(ENTRY), apiUrlFor(UUID, 0));
  assert.equal(
    doverAdapter.buildEndpoint({ careers_url: `https://app.dover.com/jobs/careers/${UUID}` }),
    apiUrlFor(UUID, 0),
    'the /jobs/careers/<uuid> overlap resolves as a board, not a slug',
  );
});

test('dover: fetchDover — resolves /jobs/<slug> through the slug lookup, then reads the board list (parent #7290)', async () => {
  const calls = [];
  const fetchImpl = async (url, opts) => {
    calls.push({ url, opts });
    if (url === SLUG_LOOKUP) return { ok: true, status: 200, json: async () => lookupBody };
    return { ok: true, status: 200, json: async () => page([result(1)]) };
  };
  const jobs = await fetchDover(SLUG_LOOKUP, {
    fetchImpl,
    company: { name: 'Acme Inc', careers_url: SLUG_URL },
    delayMs: 0,
  });
  assert.equal(calls.length, 2);
  assert.equal(calls[0].url, SLUG_LOOKUP, 'the slug lookup is the first request');
  assert.equal(calls[1].url, apiUrlFor(UUID, 0), 'the board list is read with the resolved uuid');
  assert.equal(calls[0].opts.redirect, 'error', 'the slug lookup passes redirect:"error" too (SSRF guard)');
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].company, 'Acme Inc', 'company comes from the entry name');
  assert.equal(jobs[0].url, `https://${HOST}/apply/Acme%20Corp/job-1`, 'the apply URL segment comes from the lookup name');
});

test('dover: fetchDover — name fallbacks: entry name → lookup name → slug (parent #7290)', async () => {
  const withName = async (url) => (
    url === SLUG_LOOKUP
      ? { ok: true, status: 200, json: async () => lookupBody }
      : { ok: true, status: 200, json: async () => page([result(1)]) }
  );
  const unnamed = await fetchDover(SLUG_LOOKUP, { fetchImpl: withName, company: { careers_url: SLUG_URL }, delayMs: 0 });
  assert.equal(unnamed[0].company, 'Acme Corp', 'without an entry name, the lookup name is the company');
  assert.equal(unnamed[0].url, `https://${HOST}/apply/Acme%20Corp/job-1`);

  const nameless = async (url) => (
    url === SLUG_LOOKUP
      ? { ok: true, status: 200, json: async () => ({ id: UUID }) }
      : { ok: true, status: 200, json: async () => page([result(1)]) }
  );
  const noName = await fetchDover(SLUG_LOOKUP, { fetchImpl: nameless, company: { careers_url: SLUG_URL }, delayMs: 0 });
  assert.equal(noName[0].company, 'acme', 'without either, the slug is the company');
  assert.equal(noName[0].url, `https://${HOST}/apply/acme/job-1`);
});

test('dover: fetchDover — a lookup name with a lone surrogate falls back to the slug segment (CAR-300 review)', async () => {
  const fetchImpl = async (url) => (
    url === SLUG_LOOKUP
      ? { ok: true, status: 200, json: async () => ({ ...lookupBody, name: 'Acme \uD800 Corp' }) }
      : { ok: true, status: 200, json: async () => page([result(1)]) }
  );
  const jobs = await fetchDover(SLUG_LOOKUP, {
    fetchImpl,
    company: { name: 'Acme Inc', careers_url: SLUG_URL },
    delayMs: 0,
  });
  assert.equal(jobs.length, 1, 'the board is read, not aborted by the encode throw');
  assert.equal(jobs[0].url, `https://${HOST}/apply/${SLUG}/job-1`, 'the apply URL segment falls back to the slug');
});

test('dover: fetchDover — an unknown slug (404) surfaces as an error, not an empty board (parent #7290)', async () => {
  let listCalled = false;
  const fetchImpl = async (url) => {
    if (url.includes('/careers-page-slug/')) return { ok: false, status: 404, headers: { get: () => null }, json: async () => ({}) };
    listCalled = true;
    return { ok: true, status: 200, json: async () => page([]) };
  };
  await assert.rejects(
    () => fetchDover(SLUG_LOOKUP, {
      fetchImpl,
      company: { name: 'Acme', careers_url: 'https://app.dover.com/jobs/no-such-company' },
      delayMs: 0,
    }),
    /HTTP 404/,
  );
  assert.equal(listCalled, false, 'the list is never requested when the slug cannot resolve');
});

test('dover: fetchDover — a slug lookup response that carries no board uuid throws (parent #7290)', async () => {
  for (const bad of [{}, { id: 'not-a-uuid' }, { id: 42 }, null, [], 'x']) {
    const fetchImpl = async (url) => (
      url === SLUG_LOOKUP
        ? { ok: true, status: 200, json: async () => bad }
        : { ok: true, status: 200, json: async () => { throw new Error('the list must not be requested'); } }
    );
    await assert.rejects(
      () => fetchDover(SLUG_LOOKUP, { fetchImpl, company: { name: 'Acme', careers_url: SLUG_URL }, delayMs: 0 }),
      /unexpected slug lookup response/,
      `lookup body ${JSON.stringify(bad)}`,
    );
  }
});

test('dover: fetchDover — pages a /jobs/<slug> board by offset using the resolved board uuid (parent #7290)', async () => {
  const listUrls = [];
  const fetchImpl = async (url) => {
    if (url === SLUG_LOOKUP) return { ok: true, status: 200, json: async () => lookupBody };
    listUrls.push(url);
    return {
      ok: true,
      status: 200,
      json: async () => (listUrls.length === 1 ? fullPage(0) : fullPage(PAGE_SIZE, false)),
    };
  };
  const jobs = await fetchDover(SLUG_LOOKUP, { fetchImpl, company: { name: 'BigCo', careers_url: SLUG_URL }, delayMs: 0 });
  assert.equal(listUrls.length, 2);
  assert.equal(listUrls[0], apiUrlFor(UUID, 0));
  const second = new URL(listUrls[1]);
  assert.equal(second.pathname, `/api/v1/careers-page/${UUID}/jobs`, 'page 2 uses the resolved board uuid');
  assert.equal(second.searchParams.get('offset'), String(PAGE_SIZE));
  assert.equal(jobs.length, PAGE_SIZE * 2);
});

test('dover: fetchDover — keeps the page-cap truncated signal on a slug board (parent #7290)', async () => {
  let listCalls = 0;
  const fetchImpl = async (url) => {
    if (url === SLUG_LOOKUP) return { ok: true, status: 200, json: async () => lookupBody };
    listCalls += 1;
    return { ok: true, status: 200, json: async () => fullPage((listCalls - 1) * PAGE_SIZE) };
  };
  const jobs = await fetchDover(SLUG_LOOKUP, {
    fetchImpl,
    company: { name: 'BigCo', careers_url: SLUG_URL, max_pages: 2 },
    delayMs: 0,
  });
  assert.equal(listCalls, 2);
  assert.deepEqual(jobs.truncated, { reason: 'page-cap', fetched: PAGE_SIZE * 2 });
});
