/**
 * Talents Connect (JobShop) source (CAR-318 — port of parent career-ops
 * PR #7811, providers/talents-connect.mjs) — one employer per entry, its job
 * shop page read for the search headers (tenant / job shop / short-lived
 * Typesense key), then the shop's own search API paged 250 rows at a time.
 *
 * Fixtures follow the live payload shape: a search page whose __NUXT_DATA__
 * (a devalue array) carries queryHeaders {tenantId, jobShopId, acceptLanguage}
 * and the key under `typesenseApiKey-{jobShopId}`, and multi_search answers of
 * {results: [{found, hits: [{document}]}]}.
 *
 * CI-isolated: injected fake fetchImpl, no network, no parent-layout
 * dependency, fixtures built in-file.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  meta,
  API_URL,
  PAGE_SIZE,
  resolveShop,
  isPublicShopHost,
  parseShopPage,
  buildLocation,
  parseSearchResponse,
  resolveMaxPages,
  fetchTalentsConnect,
} from '../server/lib/sources/talents-connect.mjs';
import { talentsConnectAdapter } from '../server/lib/portals/adapters/talents-connect.mjs';
import { boardTruncation } from '../server/lib/board-truncation.mjs';

const SITE = 'https://karriere.acme.example';
const SHOP_ID = '0b9413c4-a8c5-52cc-a116-f8cf6e7b6db7';
const OTHER_SHOP_ID = '2fdb1a42-45dd-5837-a02e-19672241b8fd';
const KEY = 'dCs0aEdET0RNbmVoUmk1cisrYk52bXZScldZMS9XT1IxSTBDWW10MHd1UT1MaVJpeyJmaWx0ZXJfYnki';

// ── fixtures ────────────────────────────────────────────────────────────────

/**
 * A __NUXT_DATA__ array shaped like the live one: the state object maps each
 * key name to an index; the `once` object maps the same names to a sentinel
 * index that holds no string.
 */
function nuxtData({ tenant = 'acme', shop = SHOP_ID, key = KEY, lang = 'de', wrapKey = false } = {}) {
  return [
    ['ShallowReactive', 1],
    { data: 2, state: 9, once: 12 },
    ['ShallowReactive', 3],
    { [`typesenseApiKey-${shop}`]: wrapKey ? 13 : 4, [`typesenseApiKey-${shop}-acme-acme-en`]: 5, jobShopData: 6 },
    key,
    'aGVsbG8td29ybGQtdGhpcy1pcy10aGUtc2Vjb25kLWtleS1mb3ItYW5vdGhlci12YW5pdHk=',
    {},
    tenant,
    shop,
    { $squeryHeaders: 10 },
    { tenantId: 7, jobShopId: 8, jobShopVanity: 7, acceptLanguage: 11 },
    lang,
    { [`typesenseApiKey-${shop}`]: 14 },
    ['Reactive', 4],
    false,
  ];
}

const page = (data = nuxtData()) => `<!DOCTYPE html><html><head><title>Jobs</title></head><body><div id="__nuxt"></div>
<script type="application/json" data-nuxt-data="nuxt-app" data-ssr="true" id="__NUXT_DATA__">${JSON.stringify(data)}</script></body></html>`;

function doc(n, over = {}) {
  return {
    title: `Role ${n} (m/w/d)`,
    url: `${SITE}/jobs/role-${n}-m-w-d/00000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
    offer_uuid: `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
    location: ['Berlin'],
    country: ['Deutschland'],
    external_id: `R${n}`,
    create_date_timestamp: 1793181932,
    schema_values: { contract_types: [], location_types: [], working_time_types: ['FULL_TIME'] },
    introduction: '<p>Intro &amp; more</p>',
    description: '<ul><li>Build things</li></ul>',
    expectation: '<p>Know things</p>',
    offering: '',
    benefits: ['<p>Bike</p>'],
    additional: '',
    about: '<p>About ExampleCo</p>',
    ...over,
  };
}

const result = (docs, found = docs.length) => ({ results: [{ facet_counts: [], found, hits: docs.map((d) => ({ document: d })), page: 1 }] });
const docs = (from, count) => Array.from({ length: count }, (_, i) => doc(from + i));

function httpError(status) {
  const e = new Error(`HTTP ${status}`);
  e.status = status;
  return e;
}

/** A 200 text response the shared fetchText transport can read. */
const respondText = (body) => ({
  ok: true,
  status: 200,
  text: async () => body,
  headers: { get: () => null },
});

/** A 200 JSON response the shared fetchJson transport can read. */
const respondJson = (body) => ({
  ok: true,
  status: 200,
  json: async () => body,
  text: async () => JSON.stringify(body),
  headers: { get: () => null },
});

/**
 * Stub transport. `html` answers every page GET (a function receives the
 * URL); `pages` answers the search POSTs in order (an Error is thrown). Every
 * call is recorded with its options.
 */
function makeTransport({ html = page(), pages = [result([doc(1)])] } = {}) {
  const calls = [];
  let searchCalls = 0;
  const fetchImpl = async (url, opts = {}) => {
    calls.push({ url, opts });
    if (url === API_URL) {
      const answer = pages[Math.min(searchCalls++, pages.length - 1)];
      if (answer instanceof Error) throw answer;
      return respondJson(answer);
    }
    const answer = typeof html === 'function' ? html(url, opts) : html;
    if (answer instanceof Error) throw answer;
    return respondText(answer);
  };
  return { fetchImpl, calls };
}

const entry = (over = {}) => ({ name: 'Acme', provider: 'talents-connect', careers_url: `${SITE}/`, ...over });
const searchCalls = (calls) => calls.filter((c) => c.url === API_URL);

/** Runs `fn` with console.error captured (the source's warnings). */
async function withErrors(fn) {
  const errors = [];
  const original = console.error;
  console.error = (...args) => { errors.push(args.join(' ')); };
  try {
    return { result: await fn(), errors };
  } finally {
    console.error = original;
  }
}

// ── meta + adapter contract ─────────────────────────────────────────────────

test('talents-connect: meta exports the auto-discovery contract', () => {
  assert.deepEqual(meta, { value: 'talents-connect', label: 'Talents Connect (JobShop)', region: 'en' });
});

test('talents-connect adapter: matches only an explicit provider pin (every tenant is on its own domain)', () => {
  assert.equal(talentsConnectAdapter.id, 'talents-connect');
  assert.equal(talentsConnectAdapter.label, 'Talents Connect (JobShop)');
  assert.equal(talentsConnectAdapter.matches(entry()), true);
  // No opt-in → never claimed, whatever the careers_url looks like.
  assert.equal(talentsConnectAdapter.matches({ name: 'Acme', careers_url: `${SITE}/` }), false);
  assert.equal(talentsConnectAdapter.matches({ name: 'Acme', provider: 'rexx', careers_url: `${SITE}/` }), false);
  assert.equal(talentsConnectAdapter.matches({}), false);
  assert.equal(talentsConnectAdapter.matches(null), false);
  assert.equal(typeof talentsConnectAdapter.fetch, 'function');
});

test('talents-connect adapter: buildEndpoint returns the shop base string, null otherwise (never throws)', () => {
  assert.equal(talentsConnectAdapter.buildEndpoint(entry()), SITE);
  assert.equal(talentsConnectAdapter.buildEndpoint(entry({ careers_url: `${SITE}/en/` })), `${SITE}/en`);
  assert.equal(
    talentsConnectAdapter.buildEndpoint(entry({ api: `${SITE}/de-at/search`, careers_url: 'https://www.acme.example/careers' })),
    `${SITE}/de-at`,
  );
  const junk = [
    null, {}, { careers_url: `http://${SITE}/` }, { careers_url: 'not a url' },
    { careers_url: 'https://169.254.169.254/latest/meta-data/' },
    { careers_url: 'https://localhost/' },
    { careers_url: 'https://jobs.corp.internal/' },
    { careers_url: 'https://intranet/' },
    { careers_url: 42 },
    { provider: 'talents-connect' },
  ];
  for (const company of junk) {
    const endpoint = talentsConnectAdapter.buildEndpoint(company);
    assert.equal(endpoint, null, `buildEndpoint(${JSON.stringify(company)})`);
    assert.ok(endpoint === null || typeof endpoint === 'string', 'string-or-null contract');
  }
});

// ── resolveShop ─────────────────────────────────────────────────────────────

test('talents-connect: resolveShop rebuilds the origin and keeps only a locale prefix', () => {
  assert.deepEqual(resolveShop('https://Karriere.Acme.example:8443/search?utm_source=x#top'), { origin: SITE, prefix: '' });
  assert.deepEqual(resolveShop(`${SITE}/en/`), { origin: SITE, prefix: '/en' });
  assert.deepEqual(resolveShop(`${SITE}/EN/offer/role/00000000-0000-4000-8000-000000000001`), { origin: SITE, prefix: '/en' });
  assert.deepEqual(resolveShop(`${SITE}/de-at/search`), { origin: SITE, prefix: '/de-at' });
  assert.deepEqual(resolveShop(`${SITE}/jobs/role/00000000-0000-4000-8000-000000000001`), { origin: SITE, prefix: '' });
  for (const raw of ['http://karriere.acme.example/', 'not a url', '', null, 42, undefined]) {
    assert.equal(resolveShop(raw), null, String(raw));
  }
});

test('talents-connect: resolveShop refuses hosts that can never be a public careers site', () => {
  for (const raw of [
    'https://169.254.169.254/',
    'https://127.0.0.1/',
    'https://localhost/',
    'https://localhost.localdomain/',
    'https://jobs.corp.internal/',
    'https://careers.local/',
    'https://intranet/',
    'https://[::1]/',
  ]) {
    assert.equal(resolveShop(raw), null, raw);
  }
  assert.equal(isPublicShopHost('karriere.acme.example'), true);
  assert.equal(isPublicShopHost('localhost'), false);
  assert.equal(isPublicShopHost('jobs.corp.internal'), false);
});

// ── parseShopPage ───────────────────────────────────────────────────────────

test('talents-connect: parseShopPage reads tenant, job shop and the key named after that shop', () => {
  assert.deepEqual(parseShopPage(page()), { tenantId: 'acme', jobShopId: SHOP_ID, apiKey: KEY, acceptLanguage: 'de' });
  // The key reached through a ["Reactive", i] wrapper still resolves.
  assert.equal(parseShopPage(page(nuxtData({ wrapKey: true }))).apiKey, KEY);
  // An accept language that is not a language tag is left out.
  assert.equal('acceptLanguage' in parseShopPage(page(nuxtData({ lang: 'de; drop' }))), false);
});

test('talents-connect: parseShopPage throws a named error on a page that is not a job shop', () => {
  assert.throws(() => parseShopPage('<html><body>Welcome</body></html>'), /no __NUXT_DATA__/);
  assert.throws(() => parseShopPage('<script id="__NUXT_DATA__" type="application/json">{nope</script>'), /not valid JSON/);
  assert.throws(() => parseShopPage('<script id="__NUXT_DATA__" type="application/json">{"a":1}</script>'), /not an array/);
  assert.throws(() => parseShopPage(page([{ data: 1 }, 'x'])), /no tenantId \/ jobShopId/);
  assert.throws(() => parseShopPage(page(nuxtData({ tenant: 'a b' }))), /tenant id/);
  assert.throws(() => parseShopPage(page(nuxtData({ shop: 'not-a-uuid' }))), /job shop id/);
  assert.throws(() => parseShopPage(page(nuxtData({ key: 'short' }))), /no search key/);
  assert.throws(() => parseShopPage(null), /no __NUXT_DATA__/);
});

// ── buildLocation ───────────────────────────────────────────────────────────

test('talents-connect: buildLocation pairs cities with countries, and lists them apart when the lists differ', () => {
  assert.deepEqual(buildLocation(['Berlin', 'Hamburg'], ['Deutschland', 'Deutschland']), {
    location: 'Berlin, Deutschland / Hamburg, Deutschland',
    locations: ['Berlin', 'Hamburg'],
  });
  assert.deepEqual(buildLocation(['Prague'], ['Czechia', 'Germany']), { location: 'Prague / Czechia / Germany', locations: ['Prague'] });
  assert.deepEqual(buildLocation(['Berlin', 'Berlin'], ['Deutschland', 'Deutschland']), { location: 'Berlin, Deutschland', locations: ['Berlin'] });
  assert.deepEqual(buildLocation(undefined, null), { location: '', locations: [] });
});

// ── fetch: row normalization ────────────────────────────────────────────────

test('talents-connect: fetch normalizes the live document shape into a web-ui row', async () => {
  const { fetchImpl } = makeTransport({ pages: [result([doc(1, { title: 'QA &amp; Test Engineer (m/w/d)' })])] });
  const [job, ...rest] = await fetchTalentsConnect(SITE, { fetchImpl, company: entry() });
  assert.equal(rest.length, 0);
  assert.deepEqual(job, {
    id: 'talents-connect-00000000-0000-4000-8000-000000000001',
    title: 'QA & Test Engineer (m/w/d)',
    company: 'Acme',
    url: `${SITE}/jobs/role-1-m-w-d/00000000-0000-4000-8000-000000000001`,
    salary: '',
    location: 'Berlin, Deutschland',
    isRemote: false,
    workplaceType: '',
    relocates: false,
    date: '2026-10-28T10:05:32.000Z',
    snippet: 'Intro & more Build things Know things Bike About ExampleCo',
    description: 'Intro & more Build things Know things Bike About ExampleCo',
    requisitionId: 'R1',
    listingIdentity: {
      ats_provider: 'talents-connect',
      board_slug: `acme/${SHOP_ID}`,
      posting_id: '00000000-0000-4000-8000-000000000001',
    },
    source: 'talents-connect',
  });
  // employmentType has no web-ui row field and is deliberately not carried.
  assert.equal('employmentType' in job, false);
});

test('talents-connect: fetch keeps an offer-redirect link as given, and two of them stay two postings', async () => {
  const redirect = (id) => `${SITE}/offer-redirect/?offerApiId=${id}&showApplicationForm=false`;
  const { fetchImpl } = makeTransport({
    pages: [result([
      doc(1, { url: redirect('UjQwMDE='), offer_uuid: undefined }),
      doc(2, { url: redirect('UjQwMzk='), offer_uuid: undefined }),
    ])],
  });
  const jobs = await fetchTalentsConnect(SITE, { fetchImpl, company: entry() });
  assert.deepEqual(jobs.map((j) => j.url), [redirect('UjQwMDE='), redirect('UjQwMzk=')]);
  assert.notEqual(jobs[0].id, jobs[1].id);
  // Without an offer_uuid the row still carries a usable identity: the URL.
  assert.equal('listingIdentity' in jobs[0], false);
});

test('talents-connect: fetch drops rows without a title or with a link off the shop host, and leaves unknown fields off', async () => {
  const { fetchImpl } = makeTransport({
    pages: [result([
      doc(1, { title: '  ' }),
      doc(2, { url: 'https://evil.example/jobs/x/1' }),
      doc(3, { url: 'http://karriere.acme.example/jobs/x/3' }),
      doc(4, { url: 'https://karriere.acme.example:8443/jobs/x/4' }),
      doc(5, { url: 'not a url' }),
      null,
      { document: null },
      doc(6, {
        location: [], country: [], external_id: '', create_date_timestamp: 0, schema_values: null,
        introduction: '', description: '', expectation: '', benefits: [], about: '', offer_uuid: ' padded ',
      }),
    ])],
  });
  const jobs = await fetchTalentsConnect(SITE, { fetchImpl, company: entry() });
  assert.equal(jobs.length, 1);
  assert.deepEqual(jobs[0], {
    id: `talents-connect-${SITE}/jobs/role-6-m-w-d/00000000-0000-4000-8000-000000000006`,
    title: 'Role 6 (m/w/d)',
    company: 'Acme',
    url: `${SITE}/jobs/role-6-m-w-d/00000000-0000-4000-8000-000000000006`,
    salary: '',
    location: '',
    isRemote: false,
    workplaceType: '',
    relocates: false,
    date: '',
    snippet: '',
    source: 'talents-connect',
  });
});

// ── fetch: transport contract ───────────────────────────────────────────────

test('talents-connect: every request passes redirect: "error", and the search sends the page headers and body', async () => {
  const { fetchImpl, calls } = makeTransport({ pages: [result(docs(1, PAGE_SIZE), 260), result(docs(251, 10), 260)] });
  await fetchTalentsConnect(SITE, { fetchImpl, company: entry() });
  assert.equal(calls.length, 3);
  for (const c of calls) assert.equal(c.opts?.redirect, 'error', c.url);
  assert.equal(calls[0].url, `${SITE}/search`);
  const [first, second] = searchCalls(calls);
  assert.equal(first.url, API_URL);
  assert.equal(first.opts.method, 'POST');
  assert.equal(first.opts.headers['x-tenant-id'], 'acme');
  assert.equal(first.opts.headers['x-jobshop-id'], SHOP_ID);
  assert.equal(first.opts.headers['x-typesense-api-key'], KEY);
  assert.equal(first.opts.headers['accept-language'], 'de');
  const body = JSON.parse(first.opts.body);
  assert.deepEqual(
    { ...body.searches[0], include_fields: undefined },
    { collection: 'offers', q: '*', per_page: 250, page: 1, include_fields: undefined },
  );
  // Contact persons (names, e-mails, phone numbers) are never requested.
  assert.doesNotMatch(body.searches[0].include_fields, /contact/);
  assert.equal(JSON.parse(second.opts.body).searches[0].page, 2);
});

test('talents-connect: reads the locale shop the entry names and falls back to its home page when /search is 404', async () => {
  const { fetchImpl, calls } = makeTransport({
    html: (url) => (url.endsWith('/search') ? httpError(404) : page(nuxtData({ shop: OTHER_SHOP_ID }))),
  });
  const jobs = await fetchTalentsConnect(SITE, {
    fetchImpl,
    company: entry({ careers_url: `${SITE}/en/offer/role/00000000-0000-4000-8000-000000000001` }),
  });
  assert.deepEqual(calls.slice(0, 2).map((c) => c.url), [`${SITE}/en/search`, `${SITE}/en/`]);
  assert.equal(searchCalls(calls)[0].opts.headers['x-jobshop-id'], OTHER_SHOP_ID);
  assert.equal(jobs[0].listingIdentity.board_slug, `acme/${OTHER_SHOP_ID}`);
});

test('talents-connect: no fallback on a non-404 page error, and a missing shop throws 404', async () => {
  const fail500 = makeTransport({ html: () => httpError(500) });
  await assert.rejects(() => fetchTalentsConnect(SITE, { fetchImpl: fail500.fetchImpl, company: entry() }), (err) => err.status === 500);
  assert.equal(fail500.calls.filter((c) => c.url === `${SITE}/`).length, 0);

  const gone = makeTransport({ html: () => httpError(404) });
  await assert.rejects(() => fetchTalentsConnect(SITE, { fetchImpl: gone.fetchImpl, company: entry() }), (err) => err.status === 404);
  assert.equal(searchCalls(gone.calls).length, 0);
});

test('talents-connect: throws on an entry with no public https URL, before any request', async () => {
  const { fetchImpl, calls } = makeTransport();
  await assert.rejects(
    () => fetchTalentsConnect(SITE, { fetchImpl, company: entry({ careers_url: 'http://karriere.acme.example/' }) }),
    /no https job shop URL/,
  );
  await assert.rejects(
    () => fetchTalentsConnect(SITE, { fetchImpl, company: entry({ careers_url: 'https://169.254.169.254/' }) }),
    /no https job shop URL/,
  );
  await assert.rejects(
    () => fetchTalentsConnect(SITE, { fetchImpl, company: { name: 'Acme', provider: 'talents-connect' } }),
    /no https job shop URL/,
  );
  assert.equal(calls.length, 0);
});

// ── fetch: envelope guards ──────────────────────────────────────────────────

test('talents-connect: an empty board is [], a changed envelope or a refused search throws', async () => {
  assert.deepEqual(await fetchTalentsConnect(SITE, { fetchImpl: makeTransport({ pages: [result([], 0)] }).fetchImpl, company: entry() }), []);
  for (const [body, re] of [
    [{}, /expected a container with one of \[results\]/],
    [[], /expected a JSON object/],
    [{ results: [] }, /results\[0\]\.hits: expected an array/],
    [{ results: [{ found: 1, hits: null }] }, /results\[0\]\.hits: expected an array/],
    [{ results: [{ found: 1, hits: {} }] }, /results\[0\]\.hits: expected an array/],
    ['', /expected a JSON object/],
    [null, /expected a JSON object/],
  ]) {
    const { fetchImpl } = makeTransport({ pages: [body] });
    await assert.rejects(() => fetchTalentsConnect(SITE, { fetchImpl, company: entry() }), re, JSON.stringify(body));
  }
  const refused = { results: [{ code: 401, error: 'Forbidden - a valid `x-typesense-api-key` header must be sent.' }] };
  await assert.rejects(
    () => fetchTalentsConnect(SITE, { fetchImpl: makeTransport({ pages: [refused] }).fetchImpl, company: entry() }),
    (err) => err.status === 401 && /search refused \(401\)/.test(err.message),
  );
});

test('talents-connect: parseSearchResponse reports the raw row count and the source total', () => {
  const parsed = parseSearchResponse(result([doc(1), { document: { title: '' } }], 7), {
    origin: SITE, company: 'Acme', tenantId: 'acme', jobShopId: SHOP_ID,
  });
  assert.equal(parsed.rawCount, 2);
  assert.equal(parsed.total, 7);
  assert.equal(parsed.jobs.length, 1);
});

// ── pagination ──────────────────────────────────────────────────────────────

test('talents-connect: a short page ends the walk, and `found` ends it on a full page', async () => {
  const short = makeTransport({ pages: [result(docs(1, PAGE_SIZE), 1000), result(docs(251, 3), 1000)] });
  assert.equal((await fetchTalentsConnect(SITE, { fetchImpl: short.fetchImpl, company: entry() })).length, 253);
  assert.equal(searchCalls(short.calls).length, 2);

  const exact = makeTransport({
    pages: [result(docs(1, PAGE_SIZE), 500), result(docs(251, PAGE_SIZE), 500), result(docs(501, PAGE_SIZE), 500)],
  });
  const jobs = await fetchTalentsConnect(SITE, { fetchImpl: exact.fetchImpl, company: entry() });
  assert.equal(jobs.length, 500);
  assert.equal(searchCalls(exact.calls).length, 2);
  assert.equal(boardTruncation(jobs), null);

  const grown = makeTransport({
    pages: [result(docs(1, PAGE_SIZE), 500), result(docs(251, PAGE_SIZE), 501), result(docs(501, 1), 501)],
  });
  assert.equal((await fetchTalentsConnect(SITE, { fetchImpl: grown.fetchImpl, company: entry() })).length, 501,
    'the `found` of the latest page decides the stop');
  assert.equal(searchCalls(grown.calls).length, 3);
});

test('talents-connect: DEFAULT_MAX_PAGES stops the walk even when the source reports more, and says so', async () => {
  let n = 0;
  const pages = Array.from({ length: 25 }, () => result(docs((n++) * PAGE_SIZE + 1, PAGE_SIZE), 100_000));
  const { fetchImpl, calls } = makeTransport({ pages });
  const { result: jobs, errors } = await withErrors(() => fetchTalentsConnect(SITE, { fetchImpl, company: entry() }));
  assert.deepEqual(resolveMaxPages(entry()), 20);
  assert.equal(searchCalls(calls).length, 20);
  assert.equal(jobs.length, 5000);
  assert.equal(boardTruncation(jobs)?.reason, 'page-cap');
  assert.ok(errors.some((e) => /raise max_pages/.test(e)), errors.join(' | '));
});

test('talents-connect: max_pages lowers the cap, and a short last page at the cap is complete', async () => {
  const pages = [
    result(docs(1, PAGE_SIZE), 1000),
    result(docs(251, PAGE_SIZE), 1000),
    result(docs(501, PAGE_SIZE), 1000),
  ];
  const capped = makeTransport({ pages });
  const { result: cappedJobs, errors: cappedErrors } = await withErrors(() =>
    fetchTalentsConnect(SITE, { fetchImpl: capped.fetchImpl, company: entry({ max_pages: 2 }) }));
  assert.equal(searchCalls(capped.calls).length, 2);
  assert.equal(boardTruncation(cappedJobs)?.reason, 'page-cap');
  assert.ok(cappedErrors.some((e) => /raise max_pages/.test(e)), cappedErrors.join(' | '));

  const atCap = makeTransport({ pages: [result(docs(1, PAGE_SIZE), 1000), result(docs(251, 40), 1000)] });
  const { result: atCapJobs, errors: atCapErrors } = await withErrors(() =>
    fetchTalentsConnect(SITE, { fetchImpl: atCap.fetchImpl, company: entry({ max_pages: 2 }) }));
  assert.equal(atCapJobs.length, 290);
  assert.equal(boardTruncation(atCapJobs), null);
  assert.equal(atCapErrors.length, 0);

  // max_pages is capped at MAX_PAGES_CAP (200).
  assert.equal(resolveMaxPages({ max_pages: 10_000 }), 200);
  assert.equal(resolveMaxPages({ max_pages: 0 }), 20);
  assert.equal(resolveMaxPages({ max_pages: 'x' }), 20);
});

test('talents-connect: a failed page 2 keeps page 1, warns without blaming max_pages, and marks the board partial', async () => {
  const { fetchImpl } = makeTransport({ pages: [result(docs(1, PAGE_SIZE), 600), httpError(400)] });
  const { result: jobs, errors } = await withErrors(() => fetchTalentsConnect(SITE, { fetchImpl, company: entry() }));
  assert.equal(jobs.length, PAGE_SIZE);
  assert.equal(boardTruncation(jobs)?.reason, 'fetch-error');
  assert.ok(errors.some((e) => /page 2 failed/.test(e)), errors.join(' | '));
  assert.ok(!errors.some((e) => /raise max_pages/.test(e)));
});

test('talents-connect: a failed first search page fails the target', async () => {
  const { fetchImpl } = makeTransport({ pages: [httpError(503)] });
  await assert.rejects(() => fetchTalentsConnect(SITE, { fetchImpl, company: entry() }), (err) => err.status === 503);
});

// ── listingIdentity ─────────────────────────────────────────────────────────

test('talents-connect: listingIdentity names the tenant, shop and offer', async () => {
  const { fetchImpl } = makeTransport({ pages: [result([doc(1), doc(2)])] });
  const [row, other] = await fetchTalentsConnect(SITE, { fetchImpl, company: entry() });
  assert.deepEqual(row.listingIdentity, {
    ats_provider: 'talents-connect',
    board_slug: `acme/${SHOP_ID}`,
    posting_id: '00000000-0000-4000-8000-000000000001',
  });
  assert.notDeepEqual(row.listingIdentity, other.listingIdentity);
});
