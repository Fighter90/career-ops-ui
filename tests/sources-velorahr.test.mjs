/**
 * VeloraHR source + adapter — CI-isolated suite (fake fetchImpl, no network,
 * no parent checkout).
 *
 * Ported from the parent's tests/providers/velorahr.test.mjs (upstream #7336):
 * tenant detection (anchored `.career.velorahr.com` host, `<slug>-<siteId>`
 * first path segment, https only), the offers-API page parse (title candidate
 * fallback, positive-integer id, dropped junk rows, city/province/country
 * location, `work_mode` → workplaceType, list-row description, listingIdentity
 * omitted for a padded raw id), and the paginated walk driven by the
 * per-page `Content-Range` total (stale-total refusal, short-page partial,
 * page-cap partial with the source total, no partial list on a later-page
 * failure, transient 5xx retried, empty-vs-unknown site resolved through the
 * careers page).
 *
 * Deliberate web-ui differences from the parent: rows are the scanner's
 * normalized shape (id/title/company/url/salary/location/isRemote/
 * workplaceType/relocates/date/snippet/description/source) — parent-only
 * `country` / `locations[]` / `employmentType` fields have no consumer here —
 * and there is no probe context (`ctx.maxPages`) because web-ui's scanner has
 * no probe path.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  meta,
  resolveSite,
  resolveMaxPages,
  apiUrlFor,
  assertVelorahrUrl,
  parseVeloraHrPage,
  fetchVelorahr,
  PAGE_SIZE,
  DEFAULT_MAX_PAGES,
  MAX_PAGES_CAP,
  INTER_PAGE_DELAY_MS,
  TENANT_HOST_RE,
} from '../server/lib/sources/velorahr.mjs';
import { REDIRECT_REFUSAL_CAUSE_MESSAGE } from '../server/lib/http-json.mjs';
import { velorahrAdapter } from '../server/lib/portals/adapters/velorahr.mjs';

const ORIGIN = 'https://acme.career.velorahr.com';
const CAREERS = `${ORIGIN}/acme-careers-123`;
const ENTRY = { name: 'Acme', provider: 'velorahr', careers_url: CAREERS };

// Shape of the real list API, reduced to the fields the source reads.
const offer = (id, extra = {}) => ({
  id,
  title: `Analyst ${id} [REQ${id}]`,
  clean_title: `Analyst ${id}`,
  city: 'Madrid',
  province: 'Madrid',
  country: 'ES',
  work_mode: 'hibrido',
  description_html: '<p>Join <strong>Acme</strong> &amp; grow.</p><ul><li>Plan</li></ul>',
  requirements_html: '<p>3 years of experience</p>',
  created_at: '2026-11-12T12:23:50+00:00',
  ...extra,
});

/** A Response-shaped stub: `{ ok, status, headers.get, text }`. */
function response(body, headers = {}, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: (name) => headers[String(name).toLowerCase()] ?? null },
    text: async () => (typeof body === 'string' ? body : JSON.stringify(body)),
  };
}
const page = (rows, total = rows.length) =>
  response({ data: rows, success: true }, { 'content-range': `Rest 0-99/${total}` });
const httpError = (status) => Object.assign(new Error(`HTTP ${status}`), { status });
const rangeStart = (url) => Number(/^\[(\d+),/.exec(new URL(url).searchParams.get('range') || '')?.[1]);

/**
 * Fake transport. `list(url, n)` answers every offers request; `text(url)` the
 * careers page. Calls are recorded so the walk's requests can be checked.
 */
function makeFetch({ list, text } = {}) {
  const calls = { list: [], text: [] };
  const impl = async (url, opts = {}) => {
    if (String(url).includes('/api/public/career-site/')) {
      calls.list.push({ url, opts });
      return list(new URL(url), calls.list.length - 1);
    }
    calls.text.push({ url, opts });
    return text ? text(url) : response('<html></html>');
  };
  return { impl, calls };
}

async function captureErrors(fn) {
  const saved = console.error;
  const errors = [];
  console.error = (msg) => errors.push(msg);
  try {
    return { result: await fn(), errors };
  } finally {
    console.error = saved;
  }
}

test('velorahr: meta registers the source for the EN registry', () => {
  assert.deepEqual(meta, { value: 'velorahr', label: 'VeloraHR', region: 'en' });
});

test('velorahr: resolveSite accepts only <tenant>.career.velorahr.com/<slug>-<siteId>', () => {
  assert.deepEqual(resolveSite(ENTRY), { origin: ORIGIN, slug: 'acme-careers-123', siteId: '123' });
  assert.deepEqual(
    resolveSite({ careers_url: `${CAREERS}/offers/16120?utm=x#top` }),
    { origin: ORIGIN, slug: 'acme-careers-123', siteId: '123' },
    'a deeper link is accepted and its path/query/fragment dropped');
  assert.deepEqual(
    resolveSite({ careers_url: `${ORIGIN}/Acme_2-x-9` }),
    { origin: ORIGIN, slug: 'Acme_2-x-9', siteId: '9' },
    'the slug keeps whatever the tenant chose; the id is the trailing digit run');

  const rejected = [
    { careers_url: 'https://careers.acme.example.com/acme-careers-123' },
    { careers_url: 'http://acme.career.velorahr.com/acme-careers-123' },
    { careers_url: 'https://acme.career.velorahr.com.evil.example/acme-careers-123' },
    { careers_url: 'https://acme.career.velorahrXcom/acme-careers-123' },
    { careers_url: 'https://evil.example/acme.career.velorahr.com/acme-careers-123' },
    { careers_url: 'https://career.velorahr.com/acme-careers-123' },
    { careers_url: `${ORIGIN}/acme-careers` },
    { careers_url: `${ORIGIN}/` },
    { careers_url: 'not a url' },
    { careers_url: null },
    { careers_url: 7 },
    {},
    null,
  ];
  for (const entry of rejected) {
    assert.equal(resolveSite(entry), null, `refused: ${JSON.stringify(entry)}`);
  }
  assert.ok(TENANT_HOST_RE.source.includes('career') && TENANT_HOST_RE.source.includes('velorahr'));
});

test('velorahr: resolveMaxPages — positive integer, absolute ceiling of 100', () => {
  assert.equal(resolveMaxPages({}), DEFAULT_MAX_PAGES);
  assert.equal(resolveMaxPages({ max_pages: 2 }), 2);
  assert.equal(resolveMaxPages({ max_pages: 10_000 }), MAX_PAGES_CAP);
  assert.equal(resolveMaxPages({ max_pages: 0 }), DEFAULT_MAX_PAGES);
  assert.equal(resolveMaxPages({ max_pages: '5' }), DEFAULT_MAX_PAGES, 'a string is not trusted');
});

test('velorahr: apiUrlFor builds the pinned API URL with range/sort', () => {
  const url = new URL(apiUrlFor({ origin: ORIGIN, slug: 'acme-careers-123', siteId: '123' }, 100));
  assert.equal(url.origin, 'https://api.velorahr.com');
  assert.equal(url.pathname, '/api/public/career-site/123/offers');
  assert.equal(url.searchParams.get('range'), '[100,199]');
  assert.equal(url.searchParams.get('sort'), '["created_at","DESC"]');
});

test('velorahr: assertVelorahrUrl pins the vendor API host, https only', () => {
  assert.doesNotThrow(() => assertVelorahrUrl('https://api.velorahr.com/api/public/career-site/1/offers'));
  assert.throws(() => assertVelorahrUrl('http://api.velorahr.com/api/public/career-site/1/offers'), /HTTPS/);
  assert.throws(() => assertVelorahrUrl('https://api.velorahr.com:8443/api/public/career-site/1/offers'), /non-default port/);
  assert.throws(() => assertVelorahrUrl('https://api.velorahr.com.evil.example/x'), /untrusted hostname/);
  assert.throws(() => assertVelorahrUrl('https://evil.example/x'), /untrusted hostname/);
  assert.throws(() => assertVelorahrUrl('not a url'), /invalid URL/);
});

test('velorahr: parseVeloraHrPage trims each title candidate before the fallback', () => {
  const site = resolveSite(ENTRY);
  const { jobs, rawCount } = parseVeloraHrPage({
    data: [
      offer(201, { clean_title: '   ', title: ' [REQ-1] Spaced title ' }),
      offer(202, { clean_title: { toString: null }, title: 'Object clean title' }),
      offer(203, { clean_title: '   ', title: '   ' }),
    ],
  }, { companyName: 'Acme', ...site });
  assert.equal(rawCount, 3);
  assert.deepEqual(jobs.map((j) => j.title), ['[REQ-1] Spaced title', 'Object clean title']);
});

test('velorahr: parseVeloraHrPage builds normalized web-ui rows', () => {
  const site = resolveSite(ENTRY);
  const { jobs, rawCount } = parseVeloraHrPage({
    data: [
      offer(101),
      offer(102, {
        clean_title: '', title: 'Fallback title', province: 'Barcelona', city: 'Sant Cugat',
        work_mode: 'remoto', country: 'ES',
      }),
      offer(103, { work_mode: 'presencial', created_at: 'not a date', description_html: '', requirements_html: null }),
      offer('104', { country: 'xx', work_mode: 'desconocido' }),
      offer(105, { clean_title: '  ', title: '' }),   // no title → dropped
      offer(null),                                    // no id → dropped
      offer('abc'),                                   // unusable id → dropped
      offer(0),                                       // not a posting id → dropped
      offer('\uD800'),                                // lone surrogate → dropped
      null,                                           // junk row → dropped
    ],
  }, { companyName: 'Acme', ...site });

  assert.equal(rawCount, 10, 'rawCount is the rows the source returned, before filtering');
  assert.equal(jobs.length, 4);

  const [a, b, c, d] = jobs;
  assert.equal(a.id, 'velorahr-101');
  assert.equal(a.title, 'Analyst 101');
  assert.equal(a.url, `${CAREERS}/offers/101`);
  assert.equal(a.company, 'Acme');
  assert.equal(a.source, 'velorahr');
  assert.equal(a.salary, '');
  assert.equal(a.relocates, false);
  assert.equal(a.snippet, '');
  assert.equal(b.title, 'Fallback title');
  assert.equal(b.isRemote, true, 'remoto reads as remote');

  assert.equal(a.location, 'Madrid, Spain', 'country code resolved to its English name');
  assert.equal(b.location, 'Sant Cugat, Barcelona, Spain', 'province kept when it differs from the city');
  assert.equal(d.location, 'Madrid, xx', 'an unresolvable code stays in the location');

  assert.equal(a.workplaceType, 'Hybrid');
  assert.equal(b.workplaceType, 'Remote');
  assert.equal(c.workplaceType, 'Onsite');
  assert.equal(d.workplaceType, '', 'an unknown work_mode is left unset');
  assert.equal(c.isRemote, false);

  assert.equal(a.date, '2026-11-12T12:23:50+00:00');
  assert.equal(c.date, '', 'an unparseable created_at is omitted');

  assert.equal(a.description, 'Join Acme & grow. Plan 3 years of experience');
  assert.equal(c.description, '', 'no description when both html fields are empty');

  assert.deepEqual(a.listingIdentity, { ats_provider: 'velorahr', board_slug: '123', posting_id: '101' });
  assert.deepEqual(d.listingIdentity, { ats_provider: 'velorahr', board_slug: '123', posting_id: '104' });
  assert.equal('country' in a, false, 'the parent-only country field is not carried into a scan row');
  assert.equal('postedAt' in a, false, 'postedAt has no web-ui consumer; the SPA reads `date`');
});

test('velorahr: parseVeloraHrPage omits listingIdentity for a padded raw id', () => {
  const site = resolveSite(ENTRY);
  const { jobs } = parseVeloraHrPage(
    { data: [offer(' 301 '), offer(302), offer('303')] },
    { companyName: 'Acme', ...site });
  const byUrl = Object.fromEntries(jobs.map((j) => [j.url.split('/').pop(), j]));
  assert.equal(jobs.length, 3, 'a padded id keeps its row');
  assert.equal('listingIdentity' in byUrl['301'], false);
  assert.equal(byUrl['302'].listingIdentity.posting_id, '302');
  assert.equal(byUrl['303'].listingIdentity.posting_id, '303');
});

test('velorahr: parseVeloraHrPage drops a non-scalar id and keeps a placeless row clean', () => {
  const site = resolveSite(ENTRY);
  const { jobs, rawCount } = parseVeloraHrPage({
    data: [
      // A row with no place fields, a numeric created_at (epoch ms) and a
      // non-string work_mode: every optional field is simply absent.
      offer(401, { country: null, province: null, city: null, work_mode: 7, created_at: 1_731_497_030_000 }),
      offer({}, { clean_title: 'Object id' }),
    ],
  }, { companyName: 'Acme', ...site });
  assert.equal(rawCount, 2);
  assert.equal(jobs.length, 1, 'an id that is neither a string nor a number is dropped');
  const [row] = jobs;
  assert.equal(row.location, '', 'no city/province/country → empty location');
  assert.equal(row.date, '', 'a non-string created_at is not a date');
  assert.equal(row.workplaceType, '', 'a non-string work_mode is unset');
  assert.equal(row.isRemote, false);
});

test('velorahr: parseVeloraHrPage throws on a malformed container, accepts empty data[]', () => {
  const site = resolveSite(ENTRY);
  for (const body of [{}, { data: null }, { data: {} }, { offers: [] }, 'oops', null]) {
    assert.throws(
      () => parseVeloraHrPage(body, { companyName: 'Acme', ...site }),
      /velorahr: unexpected response for Acme/,
      `body ${JSON.stringify(body)}`);
  }
  assert.deepEqual(parseVeloraHrPage({ data: [] }, { companyName: 'Acme', ...site }).jobs, []);
  // The error names what arrived, so a scan log says why the board broke.
  assert.throws(
    () => parseVeloraHrPage({ success: true }, { companyName: 'Acme', ...site }),
    /got an object with keys \[success\]/,
    'the shape error names the keys the body did carry');
});

test('velorahr: adapter matches provider/careers_url and never throws from buildEndpoint', () => {
  assert.equal(velorahrAdapter.id, 'velorahr');
  assert.equal(velorahrAdapter.label, 'VeloraHR');
  assert.equal(velorahrAdapter.matches(ENTRY), true);
  assert.equal(velorahrAdapter.matches({ name: 'X', careers_url: CAREERS }), true, 'auto-detected from careers_url');
  assert.equal(velorahrAdapter.matches({ name: 'X', careers_url: 'https://evil.example/a-1' }), false);
  assert.equal(velorahrAdapter.matches({ name: 'X', careers_url: 'http://acme.career.velorahr.com/a-1' }), false);
  assert.equal(velorahrAdapter.matches(null), false);
  assert.equal(velorahrAdapter.matches({ name: 'X', provider: 'greenhouse' }), false);

  const endpoint = velorahrAdapter.buildEndpoint(ENTRY);
  assert.equal(typeof endpoint, 'string');
  assert.match(endpoint, /^https:\/\/api\.velorahr\.com\/api\/public\/career-site\/123\/offers\?/);
  assert.equal(velorahrAdapter.buildEndpoint({ name: 'X', careers_url: 'https://evil.example/a-1' }), null);
  assert.equal(velorahrAdapter.buildEndpoint(null), null, 'null, never a throw');
  assert.equal(velorahrAdapter.buildEndpoint({}), null);
  assert.equal(velorahrAdapter.fetch, fetchVelorahr);
});

test('velorahr: fetchVelorahr makes one request for a board that fits one page', async () => {
  const { impl, calls } = makeFetch({ list: () => page([offer(1), offer(2)]) });
  const jobs = await fetchVelorahr(velorahrAdapter.buildEndpoint(ENTRY), { fetchImpl: impl, company: ENTRY, delayMs: 0 });
  assert.equal(jobs.length, 2);
  assert.equal(calls.list.length, 1);
  assert.equal(calls.text.length, 0, 'a non-empty board never checks the careers page');
  const u = new URL(calls.list[0].url);
  assert.equal(u.searchParams.get('range'), '[0,99]');
  assert.equal(u.searchParams.get('sort'), '["created_at","DESC"]');
  assert.equal(calls.list[0].opts.redirect, 'error');
  assert.match(calls.list[0].opts.headers['User-Agent'], /Mozilla/);
});

test('velorahr: fetchVelorahr throws before any request for an unresolvable entry', async () => {
  for (const bad of [
    { name: 'Evil', careers_url: 'https://evil.example/acme-careers-123' },
    { name: 'Evil', careers_url: 'https://acme.career.velorahr.com.evil.example/acme-careers-123' },
    { name: 'NoId', careers_url: `${ORIGIN}/acme-careers` },
    { name: 'None' },
  ]) {
    const { impl, calls } = makeFetch({ list: () => { throw new Error('must not be reached'); } });
    await assert.rejects(
      () => fetchVelorahr(null, { fetchImpl: impl, company: bad }),
      /cannot derive the site/,
      JSON.stringify(bad));
    assert.equal(calls.list.length + calls.text.length, 0);
  }
  // A caller that passes no entry at all fails the same way, not with a crash.
  const { impl, calls } = makeFetch({ list: () => { throw new Error('must not be reached'); } });
  await assert.rejects(() => fetchVelorahr(null, { fetchImpl: impl }), /cannot derive the site/);
  assert.equal(calls.list.length + calls.text.length, 0);
});

test('velorahr: a nameless entry still labels the rows it returns', async () => {
  const { impl } = makeFetch({ list: () => page([offer(7)]) });
  const [row] = await fetchVelorahr(velorahrAdapter.buildEndpoint({ careers_url: CAREERS }),
    { fetchImpl: impl, company: { careers_url: CAREERS }, delayMs: 0 });
  assert.equal(row.company, 'acme-careers-123', 'the site slug stands in when the entry names no company');
});

test('velorahr: fetchVelorahr walks 100-row pages by the per-page reported total', async () => {
  const all = Array.from({ length: 230 }, (_, i) => offer(1000 + i));
  const { impl, calls } = makeFetch({ list: (u) => { const s = rangeStart(u); return page(all.slice(s, s + 100), 230); } });
  const jobs = await fetchVelorahr(velorahrAdapter.buildEndpoint(ENTRY), { fetchImpl: impl, company: ENTRY, delayMs: 0 });
  assert.equal(jobs.length, 230);
  assert.equal(calls.list.length, 3);
  assert.deepEqual(calls.list.map((c) => rangeStart(c.url)), [0, 100, 200]);
  assert.ok(calls.list.every((c) => c.opts.redirect === 'error'));
});

test('velorahr: an offer repeated across pages is returned once', async () => {
  const { impl, calls } = makeFetch({ list: (u) => {
    const s = rangeStart(u);
    if (s === 0) return page(Array.from({ length: 100 }, (_, i) => offer(1000 + i)), 101);
    return page([offer(1099), offer(2000)], 101); // 1099 already arrived on page 1
  } });
  const jobs = await fetchVelorahr(velorahrAdapter.buildEndpoint(ENTRY), { fetchImpl: impl, company: ENTRY, delayMs: 0 });
  assert.equal(calls.list.length, 2);
  assert.equal(jobs.length, 101, 'the repeated offer is collapsed, the new one kept');
  assert.equal(new Set(jobs.map((j) => j.url)).size, 101);
  assert.ok(jobs.some((j) => j.url.endsWith('/2000')));
});

test('velorahr: every page after the first waits the inter-page pacing', async () => {
  const all = Array.from({ length: 230 }, (_, i) => offer(1000 + i));
  const { impl } = makeFetch({ list: (u) => { const s = rangeStart(u); return page(all.slice(s, s + 100), 230); } });
  const slept = [];
  const jobs = await fetchVelorahr(velorahrAdapter.buildEndpoint(ENTRY), {
    fetchImpl: impl,
    company: ENTRY,
    sleep: async (ms) => { slept.push(ms); },
  });
  assert.equal(jobs.length, 230);
  assert.deepEqual(slept, [INTER_PAGE_DELAY_MS, INTER_PAGE_DELAY_MS],
    'a courtesy pause between pages, none before the first');
});

test('velorahr: a later page without Content-Range does not reuse page 1 total', async () => {
  // Real board has 230 rows; page 1 claims 150. A stale total would stop at 150.
  const all = Array.from({ length: 230 }, (_, i) => offer(1000 + i));
  const { impl } = makeFetch({ list: (u) => {
    const s = rangeStart(u);
    const rows = all.slice(s, s + 100);
    return s === 0 ? page(rows, 150) : response({ data: rows, success: true });
  } });
  const jobs = await fetchVelorahr(velorahrAdapter.buildEndpoint(ENTRY), { fetchImpl: impl, company: ENTRY, delayMs: 0 });
  assert.equal(jobs.length, 230);
});

test('velorahr: a source shortened page is still walked to its total', async () => {
  const all = Array.from({ length: 120 }, (_, i) => offer(1000 + i));
  const { impl, calls } = makeFetch({ list: (u) => { const s = rangeStart(u); return page(all.slice(s, s + 50), 120); } });
  const jobs = await fetchVelorahr(velorahrAdapter.buildEndpoint(ENTRY), { fetchImpl: impl, company: ENTRY, delayMs: 0 });
  assert.equal(jobs.length, 120);
  assert.equal(calls.list.length, 3);
});

test('velorahr: no Content-Range — a short page ends the walk', async () => {
  const all = Array.from({ length: 110 }, (_, i) => offer(1000 + i));
  const { impl, calls } = makeFetch({ list: (u) => {
    const s = rangeStart(u);
    const rows = s >= 100 ? all.slice(s, s + 10) : all.slice(s, s + 100);
    return response({ data: rows, success: true });
  } });
  const jobs = await fetchVelorahr(velorahrAdapter.buildEndpoint(ENTRY), { fetchImpl: impl, company: ENTRY, delayMs: 0 });
  assert.equal(jobs.length, 110);
  assert.equal(calls.list.length, 2);
});

test('velorahr: an empty page short of the reported total is a short-page partial', async () => {
  const all = Array.from({ length: 100 }, (_, i) => offer(1000 + i));
  const { impl } = makeFetch({ list: (u) => (rangeStart(u) === 0 ? page(all, 230) : page([], 230)) });
  const { result: jobs, errors } = await captureErrors(() => fetchVelorahr(
    velorahrAdapter.buildEndpoint(ENTRY), { fetchImpl: impl, company: ENTRY, delayMs: 0 }));
  assert.equal(jobs.length, 100);
  assert.deepEqual(jobs.truncated, { reason: 'short-page', fetched: 100, total: 230 });
  assert.equal(errors.filter((m) => /raise max_pages/.test(String(m))).length, 0);
  assert.ok(errors.some((m) => /empty page at offset 100/.test(String(m))));
});

test('velorahr: the provider ceiling is 20 pages / 2,000 rows, marked with the source total', async () => {
  const endless = (u) => {
    const s = rangeStart(u);
    return page(Array.from({ length: 100 }, (_, i) => offer(s + i + 1)), 1_000_000);
  };
  const { impl, calls } = makeFetch({ list: endless });
  const { result: jobs, errors } = await captureErrors(() => fetchVelorahr(
    velorahrAdapter.buildEndpoint(ENTRY), { fetchImpl: impl, company: ENTRY, delayMs: 0 }));
  assert.equal(calls.list.length, 20);
  assert.equal(jobs.length, 2000);
  assert.deepEqual(jobs.truncated, { reason: 'page-cap', fetched: 2000, total: 1_000_000 });
  assert.ok(errors.some((m) => /truncated at max_pages=20/.test(String(m)) && /raise max_pages/.test(String(m))));
});

test('velorahr: a page-cap stop with no reported total keeps the rows it read', async () => {
  const endless = (u) => {
    const s = rangeStart(u);
    // No Content-Range at all: without a total only the page cap can stop the walk.
    return response({ data: Array.from({ length: 100 }, (_, i) => offer(s + i + 1)), success: true });
  };
  const { impl, calls } = makeFetch({ list: endless });
  const { result: jobs, errors } = await captureErrors(() => fetchVelorahr(
    velorahrAdapter.buildEndpoint(ENTRY), { fetchImpl: impl, company: ENTRY, delayMs: 0 }));
  assert.equal(calls.list.length, 20);
  assert.equal(jobs.length, 2000);
  assert.deepEqual(jobs.truncated, { reason: 'page-cap', fetched: 2000 }, 'no total to report → fetched only');
  assert.ok(errors.some((m) => /truncated at max_pages=20/.test(String(m))));
  assert.equal(errors.filter((m) => /undefined/.test(String(m))).length, 0);
});

test('velorahr: entry.max_pages lowers the cap; a huge override is clamped to 100', async () => {
  const endless = (u) => {
    const s = rangeStart(u);
    return page(Array.from({ length: 100 }, (_, i) => offer(s + i + 1)), 1_000_000);
  };
  const small = makeFetch({ list: endless });
  const big = makeFetch({ list: endless });
  await captureErrors(() => fetchVelorahr(velorahrAdapter.buildEndpoint(ENTRY),
    { fetchImpl: small.impl, company: { ...ENTRY, max_pages: 2 }, delayMs: 0 }));
  await captureErrors(() => fetchVelorahr(velorahrAdapter.buildEndpoint(ENTRY),
    { fetchImpl: big.impl, company: { ...ENTRY, max_pages: 10_000 }, delayMs: 0 }));
  assert.equal(small.calls.list.length, 2);
  assert.equal(big.calls.list.length, 100);
});

test('velorahr: a board that ends exactly at the cap is complete, not truncated', async () => {
  const all = Array.from({ length: 200 }, (_, i) => offer(1000 + i));
  const { impl } = makeFetch({ list: (u) => { const s = rangeStart(u); return page(all.slice(s, s + 100), 200); } });
  const { result: jobs, errors } = await captureErrors(() => fetchVelorahr(
    velorahrAdapter.buildEndpoint(ENTRY), { fetchImpl: impl, company: { ...ENTRY, max_pages: 2 }, delayMs: 0 }));
  assert.equal(jobs.length, 200);
  assert.equal(jobs.truncated, undefined);
  assert.equal(errors.length, 0);
});

test('velorahr: an empty board returns [] after the careers page answers', async () => {
  const { impl, calls } = makeFetch({ list: () => page([], 0), text: () => response('<html>No openings</html>') });
  const jobs = await fetchVelorahr(velorahrAdapter.buildEndpoint(ENTRY), { fetchImpl: impl, company: ENTRY, delayMs: 0 });
  assert.deepEqual(jobs, []);
  assert.equal(calls.text.length, 1);
  assert.equal(calls.text[0].url, CAREERS);
  assert.equal(calls.text[0].opts.redirect, 'error');
});

test('velorahr: an unknown site id (empty list, careers page 404) fails loudly', async () => {
  const { impl } = makeFetch({ list: () => page([], 0), text: () => response('not found', {}, 404) });
  await assert.rejects(
    () => fetchVelorahr(velorahrAdapter.buildEndpoint(ENTRY), { fetchImpl: impl, company: ENTRY, delayMs: 0 }),
    (err) => err.status === 404);
});

test('velorahr: the careers-page check retries a transient failure and propagates a spent timeout', async () => {
  // A transient 503 on the empty-board check is retried (fetchTextWithRetry).
  let attempts = 0;
  const flaky = makeFetch({
    list: () => page([], 0),
    text: () => { attempts += 1; return attempts === 1 ? response('busy', {}, 503) : response('<html>No openings</html>'); },
  });
  const jobs = await fetchVelorahr(velorahrAdapter.buildEndpoint(ENTRY),
    { fetchImpl: flaky.impl, company: ENTRY, delayMs: 0, retryDelayMs: 0 });
  assert.deepEqual(jobs, []);
  assert.equal(attempts, 2, 'the careers page was retried once');

  // A request that spent its whole timeout propagates as the same object,
  // unwrapped, after exactly one request — on the careers-page path too.
  const timeout = Object.assign(new Error('timed out'), { name: 'TimeoutError' });
  const { impl, calls } = makeFetch({ list: () => page([], 0), text: () => { throw timeout; } });
  let thrown;
  try {
    await fetchVelorahr(velorahrAdapter.buildEndpoint(ENTRY),
      { fetchImpl: impl, company: ENTRY, delayMs: 0, retryDelayMs: 0 });
  } catch (err) { thrown = err; }
  assert.equal(thrown, timeout, 'the rejection propagates unwrapped');
  assert.equal(calls.text.length, 1, 'a spent timeout is not retried');
});

test('velorahr: rows that all fail to parse do not trigger the careers-page check', async () => {
  const { impl, calls } = makeFetch({
    list: () => page([offer(null), { id: 5 }]),
    text: () => { throw httpError(500); },
  });
  const jobs = await fetchVelorahr(velorahrAdapter.buildEndpoint(ENTRY), { fetchImpl: impl, company: ENTRY, delayMs: 0 });
  assert.equal(jobs.length, 0);
  assert.equal(calls.text.length, 0, 'raw rows were returned, so the board is not treated as empty');
});

test('velorahr: a non-JSON body throws naming the source', async () => {
  const { impl } = makeFetch({ list: () => response('<html>blocked</html>') });
  await assert.rejects(
    () => fetchVelorahr(velorahrAdapter.buildEndpoint(ENTRY), { fetchImpl: impl, company: ENTRY, delayMs: 0 }),
    /velorahr: Acme returned a body that is not JSON/);
});

test('velorahr: a later-page 404 fails the board (no silent partial list)', async () => {
  const all = Array.from({ length: 230 }, (_, i) => offer(1000 + i));
  const { impl } = makeFetch({ list: (u) => {
    if (rangeStart(u) === 0) return page(all.slice(0, 100), 230);
    throw httpError(404);
  } });
  const { errors } = await captureErrors(async () => {
    await assert.rejects(
      () => fetchVelorahr(velorahrAdapter.buildEndpoint(ENTRY), { fetchImpl: impl, company: ENTRY, delayMs: 0 }),
      (err) => err.status === 404);
  });
  assert.equal(errors.filter((m) => /raise max_pages/.test(String(m))).length, 0);
});

test('velorahr: a transient 503 is retried, a spent timeout is not', async () => {
  let attempts = 0;
  const flaky = makeFetch({ list: () => { attempts += 1; if (attempts === 1) throw httpError(503); return page([offer(1)]); } });
  const jobs = await fetchVelorahr(velorahrAdapter.buildEndpoint(ENTRY),
    { fetchImpl: flaky.impl, company: ENTRY, delayMs: 0, retryDelayMs: 0 });
  assert.equal(jobs.length, 1);
  assert.equal(attempts, 2);

  const timeout = Object.assign(new Error('timed out'), { name: 'TimeoutError' });
  let timedAttempts = 0;
  const { impl } = makeFetch({ list: () => { timedAttempts += 1; throw timeout; } });
  let thrown;
  try {
    await fetchVelorahr(velorahrAdapter.buildEndpoint(ENTRY),
      { fetchImpl: impl, company: ENTRY, delayMs: 0, retryDelayMs: 0 });
  } catch (err) { thrown = err; }
  assert.equal(thrown, timeout, 'the rejection propagates unwrapped');
  assert.equal(timedAttempts, 1, 'a request that spent its whole timeout is not retried');
});

test('velorahr: a refused redirect is a deterministic failure, never retried', async () => {
  // Our own `redirect: 'error'` SSRF guard meeting a 3xx: a bare TypeError with
  // no status, indistinguishable from a network error except by its cause.
  const refused = Object.assign(new TypeError('fetch failed'), {
    cause: { message: REDIRECT_REFUSAL_CAUSE_MESSAGE },
  });
  let attempts = 0;
  const { impl } = makeFetch({ list: () => { attempts += 1; throw refused; } });
  let thrown;
  try {
    await fetchVelorahr(velorahrAdapter.buildEndpoint(ENTRY),
      { fetchImpl: impl, company: ENTRY, delayMs: 0, retryDelayMs: 0 });
  } catch (err) { thrown = err; }
  assert.equal(thrown, refused, 'the guard refusal propagates unwrapped');
  assert.equal(attempts, 1, 'a refused redirect would be refused again — no retry');
});
