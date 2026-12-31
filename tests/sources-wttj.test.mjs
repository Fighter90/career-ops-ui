/**
 * Welcome to the Jungle source + adapter tests (CI-isolated, fake fetchImpl).
 * No live network, no parent-project files, no port binding.
 *
 * Covers the meaningful cases for the 12-field web-ui job shape (salary is a
 * string; isRemote /
 * workplaceType / id / source added).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  fetchWttj,
  resolveWttjConfig,
  parseEnvPayload,
  normalizeWttjHit,
  assertHost,
  ENV_URL,
} from '../server/lib/sources/wttj.mjs';
import { wttjAdapter } from '../server/lib/portals/adapters/wttj.mjs';

// ---------------------------------------------------------------------------
// Fixtures / fake fetch
// ---------------------------------------------------------------------------

const HEX_KEY = '0123456789abcdef0123456789abcdef';
const envText = (appId, apiKey) =>
  `window.env = ${JSON.stringify({
    PUBLIC_ALGOLIA_APPLICATION_ID: appId,
    PUBLIC_ALGOLIA_API_KEY_CLIENT: apiKey,
    OTHER: 'noise',
  })};`;
const ENV_OK = envText('AB12CD34', HEX_KEY);

const mkHit = (slug, title) => ({
  name: title,
  slug,
  organization: { name: 'Acme', slug: 'acme' },
  offices: [{ city: 'Paris', country: 'France' }],
});

// Response-like fake: env text on /api/env, Algolia JSON elsewhere. Records
// every call so header/host/param assertions can inspect them.
function mkFetch(env, hitsFor) {
  const calls = [];
  const fetchImpl = async (url, opts = {}) => {
    calls.push({ url, opts });
    if (url.includes('/api/env')) {
      return { ok: true, status: 200, text: async () => env, json: async () => { throw new Error('env is not json'); } };
    }
    const params = new URLSearchParams(JSON.parse(opts.body).params);
    const info = { url, opts, query: params.get('query'), hitsPerPage: params.get('hitsPerPage') };
    return { ok: true, status: 200, json: async () => hitsFor(info), text: async () => '' };
  };
  return { calls, fetchImpl };
}

// ---------------------------------------------------------------------------
// parseEnvPayload
// ---------------------------------------------------------------------------

test('parseEnvPayload: extracts and trims the Algolia app id + client key', () => {
  const creds = parseEnvPayload(envText(' AB12CD34 ', HEX_KEY));
  assert.equal(creds.appId, 'AB12CD34');
  assert.equal(creds.apiKey, HEX_KEY);
});

test('parseEnvPayload: accepts a long non-hex (secured/base64) client key — length bounds only', () => {
  const securedKey = 'QWxnb2xpYSBzZWN1cmVkIGtleQ==' + 'x'.repeat(100);
  assert.equal(parseEnvPayload(envText('AB12CD34', securedKey)).apiKey, securedKey);
});

test('parseEnvPayload: rejects short key, non-alphanumeric app id, and malformed payloads', () => {
  assert.throws(() => parseEnvPayload(envText('AB12CD34', 'short')), /api key shape/);
  assert.throws(() => parseEnvPayload(envText('bad app id!', HEX_KEY)), /unexpected Algolia app id/);
  assert.throws(() => parseEnvPayload('window.env = undefined;'), /no JSON object/);
  assert.throws(() => parseEnvPayload('window.env = {not json};'), /not valid JSON/);
});

// ---------------------------------------------------------------------------
// normalizeWttjHit → 12-field web-ui shape
// ---------------------------------------------------------------------------

test('normalizeWttjHit: maps a full hit to the 12-field web-ui shape', () => {
  const j = normalizeWttjHit({
    name: '  Senior Data Engineer  ',
    slug: 'senior-data-engineer_abc123',
    organization: { name: 'Example SAS', slug: 'example-sas' },
    offices: [{ city: 'Paris', country: 'France' }, { city: 'Lyon', country: 'France' }],
    remote: 'fulltime',
    published_at_timestamp: 1751500800,
    salary_yearly_minimum: 60000,
    salary_maximum: 80000,
    salary_period: 'yearly',
    salary_currency: 'eur',
  });
  assert.equal(j.id, 'wttj-example-sas-senior-data-engineer_abc123');
  assert.equal(j.title, 'Senior Data Engineer');
  assert.equal(j.company, 'Example SAS');
  assert.equal(j.url, 'https://www.welcometothejungle.com/en/companies/example-sas/jobs/senior-data-engineer_abc123');
  assert.equal(j.location, 'Paris, France · Lyon, France · Remote');
  assert.deepEqual(j.locations, ['Paris, France', 'Lyon, France']);
  assert.equal(j.isRemote, true);
  assert.equal(j.workplaceType, 'Remote');
  assert.equal(j.salary, '60000–80000 EUR');
  assert.equal(j.date, new Date(1751500800000).toISOString().slice(0, 10));
  assert.equal(j.relocates, false);
  assert.equal(j.snippet, '');
  assert.equal(j.source, 'wttj');
});

test('normalizeWttjHit: ignores a non-yearly salary_maximum (keeps the annualized minimum)', () => {
  const j = normalizeWttjHit({
    name: 'Job',
    slug: 'job-1',
    organization: { name: 'Acme', slug: 'acme' },
    salary_yearly_minimum: 50000,
    salary_maximum: 5000,
    salary_period: 'monthly',
    salary_currency: 'eur',
  });
  assert.equal(j.salary, '50000 EUR');
});

test('normalizeWttjHit: bare hit falls back to the board name and omits absent salary/date/location', () => {
  const j = normalizeWttjHit({ name: 'Job', slug: 'job-1', organization: { slug: 'acme' } });
  assert.equal(j.company, 'Welcome to the Jungle');
  assert.equal(j.location, '');
  assert.equal(j.salary, '');
  assert.equal(j.date, '');
  assert.equal(j.isRemote, false);
  assert.equal(j.workplaceType, 'Onsite');
  assert.equal(j.id, 'wttj-acme-job-1');
});

// Parent #10438: offices.country_code:FR matches a hit when ANY office is in
// France, so keeping only offices[0] let a multi-office role miss the filter
// and hid every other place the posting is open in.
test('normalizeWttjHit: keeps every office, joined with " · " and deduped case-insensitively', async () => {
  const { buildLocationFilter } = await import('../server/lib/location-filter.mjs');
  const multi = normalizeWttjHit({
    name: 'Data Analyst',
    slug: 'data-analyst_1',
    organization: { name: 'Acme', slug: 'acme' },
    remote: 'no',
    offices: [
      { city: 'London', country: 'United Kingdom' },
      { city: 'Paris', country: 'France' },
      { city: 'Paris', country: 'France' },
      { city: 'paris', country: 'FRANCE' },
      null,
    ],
  });
  assert.equal(multi.location, 'London, United Kingdom · Paris, France');
  assert.deepEqual(multi.locations, ['London, United Kingdom', 'Paris, France']);
  assert.equal(buildLocationFilter({ allow: ['France'] })(multi.location), true, 'location_filter sees a non-first office');
});

test('normalizeWttjHit: a single office keeps the single-office location and adds locations', () => {
  const single = normalizeWttjHit({
    name: 'Engineer',
    slug: 'engineer-1',
    organization: { name: 'Acme', slug: 'acme' },
    offices: [{ city: 'Paris', country: 'France' }],
    remote: 'fulltime',
  });
  assert.equal(single.location, 'Paris, France, Remote');
  assert.deepEqual(single.locations, ['Paris, France']);
  const noOffices = normalizeWttjHit({ name: 'Job', slug: 'job-1', organization: { slug: 'acme' } });
  assert.equal('locations' in noOffices, false);
});

test('normalizeWttjHit: returns null for missing org slug, path-unsafe slugs, and non-objects', () => {
  assert.equal(normalizeWttjHit({ name: 'Job', slug: 'job-1', organization: {} }), null);
  assert.equal(normalizeWttjHit({ name: 'Job', slug: '../evil', organization: { slug: 'acme' } }), null);
  assert.equal(normalizeWttjHit(null), null);
  assert.equal(normalizeWttjHit('nope'), null);
});

// ---------------------------------------------------------------------------
// fetchWttj — env bootstrap, per-query Algolia calls, headers, dedup
// ---------------------------------------------------------------------------

test('fetchWttj: one Algolia query per search, dedups across queries, bootstraps /api/env with redirect error', async () => {
  const { calls, fetchImpl } = mkFetch(ENV_OK, ({ query }) => ({
    hits: query === 'finops'
      ? [mkHit('job-a', 'FinOps Lead'), mkHit('job-b', 'FinOps Analyst')]
      : [mkHit('job-b', 'FinOps Analyst'), mkHit('job-c', 'Snowflake Engineer')],
  }));
  const jobs = await fetchWttj(ENV_URL, {
    fetchImpl,
    company: { name: 'WTTJ', provider: 'wttj', wttj: { queries: ['finops', 'snowflake'] } },
  });

  assert.equal(jobs.length, 3); // job-b deduped
  const envCall = calls.find((c) => c.url.includes('/api/env'));
  assert.equal(envCall.url, ENV_URL);
  assert.equal(envCall.opts.redirect, 'error');

  const algoliaCalls = calls.filter((c) => !c.url.includes('/api/env'));
  assert.equal(algoliaCalls.length, 2);
  assert.equal(algoliaCalls[0].url, 'https://AB12CD34-dsn.algolia.net/1/indexes/wttj_jobs_production_en/query');
  const h = algoliaCalls[0].opts.headers;
  assert.equal(h['x-algolia-application-id'], 'AB12CD34');
  assert.equal(h['x-algolia-api-key'], HEX_KEY);
  assert.equal(h.referer, 'https://www.welcometothejungle.com/');
  assert.equal(algoliaCalls[0].opts.redirect, 'error');
});

test('fetchWttj: defaults to 100 hits per query and caps max_hits at 200', async () => {
  const def = mkFetch(ENV_OK, () => ({ hits: [] }));
  await fetchWttj(ENV_URL, { fetchImpl: def.fetchImpl, company: { provider: 'wttj', wttj: { queries: ['x'] } } });
  assert.equal(def.calls.find((c) => !c.url.includes('/api/env')).opts.body.includes('hitsPerPage=100'), true);

  const capped = mkFetch(ENV_OK, () => ({ hits: [] }));
  await fetchWttj(ENV_URL, { fetchImpl: capped.fetchImpl, company: { provider: 'wttj', wttj: { queries: ['x'], max_hits: 500 } } });
  assert.equal(capped.calls.find((c) => !c.url.includes('/api/env')).opts.body.includes('hitsPerPage=200'), true);
});

test('fetchWttj: throws without an explicit wttj.queries config (never scans the whole board)', async () => {
  const { fetchImpl } = mkFetch(ENV_OK, () => ({ hits: [] }));
  await assert.rejects(
    () => fetchWttj(ENV_URL, { fetchImpl, company: { provider: 'wttj' } }),
    /the WTTJ board is global/,
  );
});

test('fetchWttj: throws on an Algolia response without a hits array', async () => {
  const { fetchImpl } = mkFetch(ENV_OK, () => ({ error: 'nope' }));
  await assert.rejects(
    () => fetchWttj(ENV_URL, { fetchImpl, company: { provider: 'wttj', wttj: { queries: ['x'] } } }),
    /unexpected Algolia response/,
  );
});

// ---------------------------------------------------------------------------
// assertHost SSRF guard
// ---------------------------------------------------------------------------

test('assertHost: pins protocol + hostname', () => {
  assert.equal(assertHost(ENV_URL, 'www.welcometothejungle.com', 'env'), ENV_URL);
  assert.throws(() => assertHost('http://www.welcometothejungle.com/api/env', 'www.welcometothejungle.com', 'env'), /must use HTTPS/);
  assert.throws(() => assertHost('https://evil.com/api/env', 'www.welcometothejungle.com', 'env'), /untrusted env hostname/);
  assert.throws(() => assertHost('not-a-url', 'www.welcometothejungle.com', 'env'), /invalid URL/);
});

// ---------------------------------------------------------------------------
// Adapter contract
// ---------------------------------------------------------------------------

test('adapter: id/label, matches only provider=wttj, buildEndpoint + fetch wiring', async () => {
  assert.equal(wttjAdapter.id, 'wttj');
  assert.equal(wttjAdapter.label, 'Welcome to the Jungle');

  assert.equal(wttjAdapter.matches({ provider: 'wttj' }), true);
  assert.equal(wttjAdapter.matches({ provider: 'themuse' }), false);
  assert.equal(wttjAdapter.matches({ careers_url: 'https://www.welcometothejungle.com/en/jobs' }), false);

  assert.equal(wttjAdapter.buildEndpoint({ provider: 'wttj' }), ENV_URL);
  assert.equal(wttjAdapter.buildEndpoint({ provider: 'wttj', api: 'https://www.welcometothejungle.com/api/env' }), 'https://www.welcometothejungle.com/api/env');

  const { fetchImpl } = mkFetch(ENV_OK, () => ({ hits: [mkHit('job-a', 'FinOps Lead')] }));
  const jobs = await wttjAdapter.fetch(wttjAdapter.buildEndpoint({ provider: 'wttj' }), {
    fetchImpl,
    company: { provider: 'wttj', wttj: { queries: ['finops'] } },
  });
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].source, 'wttj');
});

test('wttj accepts a filters expression alone — the empty query is the useful default', () => {
  // A server-side filter already narrows the board, so requiring a keyword on
  // top of it would force the caller to invent one. The empty query means
  // "everything that passes the filter", which is the exhaustive scan the
  // filter was configured to make possible.
  const cfg = resolveWttjConfig({ wttj: { filters: 'offices.country_code:FR AND contract_type:full_time' } });
  assert.deepEqual(cfg.queries, ['']);
  assert.equal(cfg.filters, 'offices.country_code:FR AND contract_type:full_time');
});

test('wttj raises the hit cap only when a filter narrows the board', () => {
  // Without a filter a high cap buys nothing: Algolia's relevance ranking picks
  // which hits come back, so asking for 1000 of a 14k-hit query still returns a
  // ranked sample. With a filter the result SET is smaller, so one request can
  // actually exhaust it.
  const filtered = resolveWttjConfig({ wttj: { filters: 'remote:true', max_hits: 1000 } });
  assert.equal(filtered.maxHits, 1000);
  const unfiltered = resolveWttjConfig({ wttj: { queries: ['product manager'], max_hits: 1000 } });
  assert.equal(unfiltered.maxHits, 200, 'clamped to the unfiltered cap');
});

test('wttj still refuses an entry that narrows the board by neither means', () => {
  assert.throws(
    () => resolveWttjConfig({ wttj: {} }),
    /narrow it with/,
    'a global board with no filter and no query must not be scanned by accident',
  );
});

test('wttj rejects an over-long filters expression rather than sending it', () => {
  assert.throws(
    () => resolveWttjConfig({ wttj: { filters: 'a'.repeat(1001) } }),
    /too long/,
  );
});
