/**
 * kariyer source (Kariyer.net, Türkiye) — CI-isolated suite.
 *
 * Ported from the parent's tests/providers/kariyer.test.mjs (upstream #7164),
 * rewritten to the web-ui source contract:
 *   - the assertion set is the parent's (listing-URL detection, canonical
 *     posting URL, TRT timestamps, workplace model, envelope strictness, the
 *     stable oldest-first walk, the promoted-pin dedupe, the page-cap /
 *     fetch-error markers, opt-in detail enrichment);
 *   - the probe branches (ctx.maxPages) have no web-ui counterpart and are not
 *     ported — no test asserts them;
 *   - the row shape is web-ui's: `locations[]`, `country`, `requisitionId` and
 *     `listingIdentity` have no consumer here and are not emitted.
 *
 * No network: every walk drives an injected fetchImpl. No parent-project
 * layout is read.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  meta,
  fetchKariyer,
  normalizeKariyerJob,
  resolveKariyerUrl,
  kariyerPostedAt,
  kariyerWorkplaceType,
  parseKariyerDetail,
  parseKariyerPage,
  assertKariyerUrl,
  isKariyerListingUrl,
  resolveMaxPages,
  parseKariyerConfig,
  SEARCH_URL,
  DETAIL_URL,
  BOARD_URL,
  PAGE_SIZE,
  DEFAULT_MAX_PAGES,
  MAX_PAGES_CAP,
} from '../server/lib/sources/kariyer.mjs';
import { kariyerAdapter } from '../server/lib/portals/adapters/kariyer.mjs';
import { boardTruncation } from '../server/lib/board-truncation.mjs';

const noSleep = async () => {};
// The transport contract: fetchJson reads `.ok`/`.headers`/`.json()`, so the
// fake answers a minimal Response shape.
const jsonResponse = (body) => ({ ok: true, status: 200, headers: { get: () => null }, json: async () => body });

const mkItem = (id, over = {}) => ({
  id,
  title: `Role ${id}`,
  companyName: `Co ${id}`,
  jobUrl: `/is-ilani/co-${id}-role-${id}-${id}`,
  locationText: 'İstanbul(Avr.)',
  workModel: 'OnSite',
  postingDate: '2026-11-16',
  showTime: '2026-11-16T08:40',
  jobCode: `REQ-${id}`,
  isSponsored: false,
  ...over,
});

const envelope = (items, currentPage = 1, totalJobCount = 22936) => ({
  statusCode: 'Success',
  data: { totalJobCount, currentPage, jobs: { items } },
});

test('kariyer: meta drives the source registry', () => {
  assert.deepEqual(meta, { value: 'kariyer', label: 'Kariyer.net', region: 'en' });
});

test('kariyer: adapter matches the provider pin and the board\'s own listing URLs only', () => {
  assert.equal(kariyerAdapter.id, 'kariyer');
  assert.equal(kariyerAdapter.label, 'Kariyer.net');
  assert.equal(kariyerAdapter.matches({ provider: 'kariyer' }), true);
  assert.equal(kariyerAdapter.matches({ careers_url: 'https://www.kariyer.net/is-ilanlari' }), true);
  assert.equal(kariyerAdapter.matches({ careers_url: 'https://www.kariyer.net/is-ilanlari?kw=python' }), true);
  assert.equal(kariyerAdapter.matches({ careers_url: 'https://www.kariyer.net/is-ilanlari/x-y' }), true);
  assert.equal(kariyerAdapter.matches({ api: 'https://kariyer.net/is-ilanlari' }), true);

  // The same host serves employer profiles and single postings: a company
  // entry must never be claimed by the country-wide board source.
  assert.equal(isKariyerListingUrl('https://www.kariyer.net/firma-profil/acme-1-2'), false);
  assert.equal(isKariyerListingUrl('https://www.kariyer.net/is-ilani/acme-role-4596857'), false);
  assert.equal(isKariyerListingUrl('http://www.kariyer.net/is-ilanlari'), false, 'https only');
  assert.equal(isKariyerListingUrl('https://www.kariyer.net.evil.example/is-ilanlari'), false, 'look-alike host');
  assert.equal(isKariyerListingUrl('https://evil.example/is-ilanlari'), false);
  assert.equal(isKariyerListingUrl('https://www.kariyer.net/is-ilanlarix'), false, 'prefix is not the listing path');
  assert.equal(isKariyerListingUrl('not a url'), false);
  assert.equal(isKariyerListingUrl(''), false);
  assert.equal(isKariyerListingUrl(42), false);
  assert.equal(isKariyerListingUrl(null), false);
  assert.equal(kariyerAdapter.matches({}), false);
  assert.equal(kariyerAdapter.matches(null), false);
  assert.equal(kariyerAdapter.matches(undefined), false);
});

test('kariyer: buildEndpoint is the pinned gateway, overridable only on it, and never throws', () => {
  assert.equal(kariyerAdapter.buildEndpoint({ provider: 'kariyer' }), SEARCH_URL);
  assert.equal(kariyerAdapter.buildEndpoint({}), SEARCH_URL);
  assert.equal(kariyerAdapter.buildEndpoint(null), SEARCH_URL);
  assert.equal(
    kariyerAdapter.buildEndpoint({ api: 'https://candidatewebapigw.kariyer.net/search' }),
    'https://candidatewebapigw.kariyer.net/search',
    'an on-host override is honoured',
  );
  for (const bad of [
    'http://candidatewebapigw.kariyer.net/search',
    'https://candidatewebapigw.kariyer.net.evil.example/search',
    'https://www.kariyer.net/is-ilanlari',
    'x',
    42,
    null,
  ]) {
    assert.equal(kariyerAdapter.buildEndpoint({ api: bad }), SEARCH_URL, `${String(bad)} falls back`);
  }
});

test('kariyer: assertKariyerUrl pins https and the gateway host', () => {
  assert.equal(assertKariyerUrl(SEARCH_URL), SEARCH_URL);
  assert.equal(assertKariyerUrl(DETAIL_URL), DETAIL_URL);
  assert.throws(() => assertKariyerUrl('http://candidatewebapigw.kariyer.net/search'), /must use HTTPS/);
  assert.throws(() => assertKariyerUrl('https://www.kariyer.net/search'), /untrusted hostname/);
  assert.throws(() => assertKariyerUrl('https://candidatewebapigw.kariyer.net.evil.example/x'), /untrusted hostname/);
  assert.throws(() => assertKariyerUrl('nope'), /invalid URL/);
});

test('kariyer: resolveKariyerUrl prefers the employer page and strips utm_*', () => {
  assert.equal(
    resolveKariyerUrl({
      jobUrl: '/is-ilani/acme-role-1',
      redirectedInformation: { redirectedJobUrl: 'https://acme.basf.jobs/dark_blue/job/Pendik-ICT-1' },
    }),
    'https://acme.basf.jobs/dark_blue/job/Pendik-ICT-1',
  );
  assert.equal(
    resolveKariyerUrl({
      jobUrl: '/is-ilani/acme-role-2',
      redirectedInformation: { redirectedJobUrl: 'https://jobs.smartrecruiters.com/Acme/2?utm_source=kariyer&UTM_Campaign=x&jobId=keep' },
    }),
    'https://jobs.smartrecruiters.com/Acme/2?jobId=keep',
    'utm_* goes, case-insensitively; functional params stay',
  );
  // The board's own click tracker is paid attribution, not the employer page.
  assert.equal(
    resolveKariyerUrl({
      jobUrl: '/is-ilani/acme-role-3',
      redirectedInformation: { redirectedJobUrl: 'https://stats.the-network.com/redirect/d975c639' },
    }),
    'https://www.kariyer.net/is-ilani/acme-role-3',
  );
  for (const upstream of ['http://insecure.example/j', 'not a url', undefined]) {
    assert.equal(
      resolveKariyerUrl({ jobUrl: '/is-ilani/acme-role-4', redirectedInformation: { redirectedJobUrl: upstream } }),
      'https://www.kariyer.net/is-ilani/acme-role-4',
      `${String(upstream)} falls back to the board page`,
    );
  }
  for (const jobUrl of ['//evil.example/jobs/1', '/\\evil.example/jobs/2', 'https://evil.example/jobs/3', 'is-ilani/acme-4', undefined]) {
    assert.equal(resolveKariyerUrl({ jobUrl }), '', `${String(jobUrl)} is unusable`);
  }
  assert.equal(resolveKariyerUrl({}), '');
  assert.equal(resolveKariyerUrl(null), '');
});

test('kariyer: kariyerPostedAt reads Turkish wall-clock (UTC+3) and falls back to the date', () => {
  assert.equal(new Date(kariyerPostedAt({ showTime: '2026-11-16T08:40' })).toISOString(), '2026-11-16T05:40:00.000Z');
  assert.equal(new Date(kariyerPostedAt({ postingDate: '2026-11-12' })).toISOString(), '2026-11-11T21:00:00.000Z');
  for (const item of [{ showTime: 'not a date', postingDate: 'also not' }, {}, null, { showTime: '', postingDate: '' }]) {
    assert.equal(kariyerPostedAt(item), undefined, 'an unusable date is omitted, never NaN');
  }
});

test('kariyer: the scan row date is the Turkish calendar day, not the UTC day', async () => {
  const jobs = await fetchKariyer(SEARCH_URL, {
    sleep: noSleep,
    delayMs: 0,
    fetchImpl: async () => jsonResponse(envelope([
      mkItem(1, { showTime: '', postingDate: '2026-11-16' }),
      mkItem(2, { showTime: 'not a date', postingDate: '2026-11-16' }),
      mkItem(3, { showTime: '2026-11-16T01:30', postingDate: '2026-11-16' }),
      mkItem(4, { showTime: '2026-11-16T08:40', postingDate: '2026-11-15' }),
    ], 1, 4)),
  });
  for (const id of [1, 2, 3, 4]) {
    const row = jobs.find((j) => j.id === `kariyer-${id}`);
    assert.equal(row.date, '2026-11-16', `row ${id} keeps the posting's Turkish calendar day`);
  }
  // The fallback epoch is still the TRT midnight expressed in UTC.
  assert.equal(jobs.find((j) => j.id === 'kariyer-1').postedAt, Date.parse('2026-11-16T00:00:00+03:00'));
});

test('kariyer: kariyerWorkplaceType maps the source\'s three values and omits anything else', () => {
  assert.equal(kariyerWorkplaceType({ workModel: 'OnSite' }), 'Onsite');
  assert.equal(kariyerWorkplaceType({ workModel: 'Remote' }), 'Remote');
  assert.equal(kariyerWorkplaceType({ workModel: ' hybrid ' }), 'Hybrid');
  for (const item of [{ workModel: 'Field' }, { workModel: '' }, {}, null]) {
    assert.equal(kariyerWorkplaceType(item), undefined, 'an unmapped workModel is not guessed');
  }
});

test('kariyer: normalizeKariyerJob maps the row fields and invents nothing', () => {
  const row = normalizeKariyerJob({
    id: 4596857,
    title: '  Yazılım Geliştirme Uzman Yardımcısı  ',
    companyName: '  SCO GRUP DANIŞMANLIK  ',
    jobUrl: '/is-ilani/sco-grup-yazilim-gelistirme-uzman-yardimcisi-4596857',
    locationText: '  İstanbul(Avr.)  ',
    allLocations: 'İstanbul(Avr.)',
    jobCode: ' RF-AF6464 ',
    showTime: '2026-11-12T17:14',
    postingDate: '2026-11-12',
    workModel: 'Hybrid',
    locations: [{ countryName: 'Türkiye', cityName: 'İstanbul(Avr.)' }],
    isSponsored: true,
  }, 'Fallback');

  assert.equal(row.title, 'Yazılım Geliştirme Uzman Yardımcısı');
  assert.equal(row.url, 'https://www.kariyer.net/is-ilani/sco-grup-yazilim-gelistirme-uzman-yardimcisi-4596857');
  assert.equal(row.company, 'SCO GRUP DANIŞMANLIK');
  assert.equal(row.location, 'İstanbul(Avr.)');
  assert.equal(row.workplaceType, 'Hybrid');
  assert.equal(row.externalId, '4596857');
  assert.equal(row.postedAt, Date.parse('2026-11-12T14:14:00.000Z'));
  // Fields with no web-ui consumer are not added.
  for (const absent of ['language', 'salary', 'description', 'locations', 'country', 'eligibilityText', 'visaText', 'listingIdentity', 'requisitionId']) {
    assert.equal(absent in row, false, `${absent} must not be emitted`);
  }
});

test('kariyer: normalizeKariyerJob falls back location → allLocations and company → entry → board', () => {
  const loc = normalizeKariyerJob({ id: 1, title: 'T', jobUrl: '/is-ilani/t-1', allLocations: 'Ankara' });
  assert.equal(loc.location, 'Ankara');
  assert.equal(normalizeKariyerJob({ id: 2, title: 'T', jobUrl: '/is-ilani/t-2' }, 'Entry Name').company, 'Entry Name');
  assert.equal(normalizeKariyerJob({ id: 3, title: 'T', jobUrl: '/is-ilani/t-3' }).company, 'kariyer.net');
  assert.equal(
    'workplaceType' in normalizeKariyerJob({ id: 4, title: 'T', jobUrl: '/is-ilani/t-4', workModel: 'Field' }),
    false,
    'an unmapped workModel is omitted, not defaulted',
  );
});

test('kariyer: normalizeKariyerJob drops empty-title, unusable-url and non-object rows', () => {
  assert.equal(normalizeKariyerJob({ id: 1, title: '   ', jobUrl: '/is-ilani/t-1' }), null);
  assert.equal(normalizeKariyerJob({ id: 2, title: 'No usable url', jobUrl: '//evil.example/d2' }), null);
  assert.equal(normalizeKariyerJob({ id: 3, title: 'No url at all' }), null);
  assert.equal(normalizeKariyerJob(null), null);
  assert.equal(normalizeKariyerJob('nope'), null);
});

test('kariyer: parseKariyerDetail prefers plain text and never invents prose', () => {
  assert.equal(parseKariyerDetail({ data: { jobGeneralInformation: { qualifications: 'Plain JD text' } } }), 'Plain JD text');
  assert.equal(
    parseKariyerDetail({ data: { jobGeneralInformation: { qualifications: '', qualificationsWithHtml: '<p>Genel <strong>Nitelikler</strong></p>' } } }),
    'Genel Nitelikler',
  );
  for (const payload of [{ data: { jobGeneralInformation: { qualifications: '' } } }, { data: {} }, {}, null]) {
    assert.equal(parseKariyerDetail(payload), '');
  }
});

test('kariyer: parseKariyerPage throws on every non-envelope payload', () => {
  for (const payload of [
    {},
    { data: {} },
    { data: { jobs: {} } },
    { data: { jobs: { items: null } } },
    { data: { jobs: { items: 'nope' } } },
    [],
    'nope',
    null,
  ]) {
    assert.throws(() => parseKariyerPage(payload, 1), /kariyer/, `${JSON.stringify(payload) ?? String(payload)} throws`);
  }
  const ok = parseKariyerPage(envelope([mkItem(1)], 1, 7), 1);
  assert.equal(ok.items.length, 1);
  assert.equal(ok.total, 7);
  assert.equal(parseKariyerPage({ data: { jobs: { items: [] } } }, 2).total, null, 'a missing total is null, not NaN');
});

test('kariyer: caps — default and gateway ceiling, detail config clamp', () => {
  assert.equal(resolveMaxPages({}), DEFAULT_MAX_PAGES);
  assert.equal(resolveMaxPages({ max_pages: 3 }), 3);
  assert.equal(resolveMaxPages({ max_pages: 500 }), MAX_PAGES_CAP);
  assert.equal(resolveMaxPages({ max_pages: 0 }), DEFAULT_MAX_PAGES);
  assert.equal(resolveMaxPages({ max_pages: 'lots' }), DEFAULT_MAX_PAGES);
  assert.deepEqual(parseKariyerConfig({}), { fetchDetails: false, detailLimit: 25 });
  assert.deepEqual(parseKariyerConfig({ kariyer: { fetchDetails: true, detailLimit: 4 } }), { fetchDetails: true, detailLimit: 4 });
  assert.deepEqual(parseKariyerConfig({ kariyer: { fetchDetails: 'yes', detailLimit: 0 } }), { fetchDetails: false, detailLimit: 1 });
  assert.deepEqual(parseKariyerConfig({ kariyer: { fetchDetails: true, detailLimit: 500 } }), { fetchDetails: true, detailLimit: 100 });
});

test('kariyer: the walk uses the stable ascending sort, dedupes the promoted pin and ends on a short page', async () => {
  const pin = mkItem(9999, { isSponsored: true });
  const pages = {
    1: envelope([pin, ...Array.from({ length: 1999 }, (_, i) => mkItem(i))], 1),
    2: envelope([pin, mkItem(2000), mkItem(2001)], 2),
    3: envelope([], 3), // must never be requested
  };
  const requested = [];
  const jobs = await fetchKariyer(SEARCH_URL, {
    sleep: noSleep,
    delayMs: 0,
    fetchImpl: async (url, opts) => {
      const body = JSON.parse(opts.body);
      requested.push({ url, opts, body });
      return jsonResponse(pages[body.currentPage]);
    },
  });

  assert.equal(jobs.length, 2002);
  assert.equal(requested.length, 2);
  for (const call of requested) {
    assert.equal(call.url, SEARCH_URL);
    assert.equal(call.opts.method, 'POST');
    assert.equal(call.opts.redirect, 'error');
    assert.equal(call.body.size, PAGE_SIZE);
    assert.equal(call.body.sortType, 'SortByDate');
    assert.equal(call.body.sortDirection, 'Ascending');
  }
  assert.deepEqual(requested.map((r) => r.body.currentPage), [1, 2]);

  const pinRows = jobs.filter((j) => j.url === `https://www.kariyer.net${pin.jobUrl}`);
  assert.equal(pinRows.length, 1, 'the promoted pins repeat on every page — kept once, never dropped');
  assert.equal(new Set(jobs.map((j) => j.url)).size, jobs.length);

  // The row shape the SPA consumes.
  const first = jobs.find((j) => j.id === 'kariyer-0');
  assert.equal(first.title, 'Role 0');
  assert.equal(first.company, 'Co 0');
  assert.equal(first.source, 'kariyer');
  assert.equal(first.salary, '');
  assert.equal(first.relocates, false);
  assert.equal(first.isRemote, false);
  assert.equal(first.workplaceType, 'Onsite');
  assert.equal(first.date, '2026-11-16');
  assert.equal(first.postedAt, Date.parse('2026-11-16T05:40:00.000Z'));
  assert.equal(boardTruncation(jobs), null, 'a naturally-ended walk is never marked partial');
});

test('kariyer: a present-and-empty board is [] and is not marked truncated', async () => {
  const jobs = await fetchKariyer(SEARCH_URL, {
    sleep: noSleep,
    delayMs: 0,
    fetchImpl: async () => jsonResponse(envelope([], 1, 0)),
  });
  assert.deepEqual(jobs, []);
  assert.equal(boardTruncation(jobs), null);
});

test('kariyer: max_pages stops a never-ending board, says how to raise it, and marks page-cap', async () => {
  const warnings = [];
  const original = console.error;
  let jobs;
  try {
    console.error = (...args) => warnings.push(args.join(' '));
    jobs = await fetchKariyer(SEARCH_URL, {
      sleep: noSleep,
      delayMs: 0,
      company: { name: 'Kariyer.net', max_pages: 2 },
      fetchImpl: async () => jsonResponse(envelope(Array.from({ length: PAGE_SIZE }, (_, i) => mkItem(i)), 1)),
    });
  } finally {
    console.error = original;
  }
  assert.equal(jobs.length, PAGE_SIZE);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /truncated at max_pages=2/);
  assert.match(warnings[0], /raise max_pages/);
  assert.deepEqual(boardTruncation(jobs), { reason: 'page-cap', source: 'truncated', fetched: PAGE_SIZE, total: 22936 });
});

test('kariyer: a full boundary page that reaches the reported total is complete', async () => {
  const warnings = [];
  const original = console.error;
  let jobs;
  try {
    console.error = (...args) => warnings.push(args.join(' '));
    jobs = await fetchKariyer(SEARCH_URL, {
      sleep: noSleep,
      delayMs: 0,
      company: { name: 'Kariyer.net', max_pages: 1 },
      fetchImpl: async () => jsonResponse(envelope(Array.from({ length: PAGE_SIZE }, (_, i) => mkItem(i)), 1, PAGE_SIZE)),
    });
  } finally {
    console.error = original;
  }
  assert.equal(jobs.length, PAGE_SIZE);
  assert.deepEqual(warnings, []);
  assert.equal(boardTruncation(jobs), null);
});

test('kariyer: max_pages above the gateway ceiling clamps and does not advise raising it', async () => {
  const warnings = [];
  const original = console.error;
  let jobs;
  try {
    console.error = (...args) => warnings.push(args.join(' '));
    jobs = await fetchKariyer(SEARCH_URL, {
      sleep: noSleep,
      delayMs: 0,
      company: { name: 'Kariyer.net', max_pages: 500 },
      fetchImpl: async () => jsonResponse(envelope(Array.from({ length: PAGE_SIZE }, (_, i) => mkItem(i)), 1)),
    });
  } finally {
    console.error = original;
  }
  assert.equal(jobs.length, PAGE_SIZE);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /truncated at max_pages=100/);
  assert.doesNotMatch(warnings[0], /raise max_pages/);
  assert.equal(boardTruncation(jobs)?.reason, 'page-cap');
});

test('kariyer: a later-page failure keeps the pages read so far and marks fetch-error', async () => {
  const warnings = [];
  const original = console.error;
  let jobs;
  try {
    console.error = (...args) => warnings.push(args.join(' '));
    jobs = await fetchKariyer(SEARCH_URL, {
      sleep: noSleep,
      delayMs: 0,
      retries: 0,
      company: { name: 'Kariyer.net', max_pages: 3 },
      fetchImpl: async (url, opts) => {
        if (JSON.parse(opts.body).currentPage > 1) {
          const err = new Error('HTTP 500 (search)');
          err.status = 500;
          throw err;
        }
        return jsonResponse(envelope(Array.from({ length: PAGE_SIZE }, (_, i) => mkItem(i)), 1));
      },
    });
  } finally {
    console.error = original;
  }
  assert.equal(jobs.length, PAGE_SIZE);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /page 2 failed/);
  assert.doesNotMatch(warnings[0], /raise max_pages/);
  assert.deepEqual(boardTruncation(jobs), { reason: 'fetch-error', source: 'truncated', fetched: PAGE_SIZE, total: 22936 });
});

test('kariyer: a first page that cannot be fetched fails loud (no silent empty board)', async () => {
  await assert.rejects(
    fetchKariyer(SEARCH_URL, {
      sleep: noSleep,
      delayMs: 0,
      retries: 0,
      fetchImpl: async () => {
        const err = new Error('HTTP 503 (search)');
        err.status = 503;
        throw err;
      },
    }),
    (err) => err.status === 503,
  );
});

test('kariyer: a non-envelope page-1 body throws instead of reading as empty', async () => {
  await assert.rejects(
    fetchKariyer(SEARCH_URL, {
      sleep: noSleep,
      delayMs: 0,
      fetchImpl: async () => jsonResponse({ statusCode: 'Success', data: { jobs: { items: null } } }),
    }),
    /kariyer/,
  );
});

test('kariyer: fetchDetails enriches the newest postings up to detailLimit on the pinned gateway', async () => {
  const listing = [mkItem(1), mkItem(2), mkItem(3)];
  const detailCalls = [];
  const jobs = await fetchKariyer(SEARCH_URL, {
    sleep: noSleep,
    delayMs: 0,
    company: { name: 'Kariyer.net', kariyer: { fetchDetails: true, detailLimit: 2 } },
    fetchImpl: async (url, opts) => {
      if (url.startsWith(DETAIL_URL)) {
        detailCalls.push({ url, opts });
        return jsonResponse({ data: { jobGeneralInformation: { qualifications: `JD for ${new URL(url).searchParams.get('jobId')}` } } });
      }
      return jsonResponse(envelope(listing, 1, 3));
    },
  });

  assert.equal(detailCalls.length, 2);
  for (const call of detailCalls) {
    assert.equal(call.opts.redirect, 'error');
    assert.equal(call.opts.method === undefined || call.opts.method === 'GET', true);
  }
  // The walk is oldest-first, so enrichment takes the NEWEST postings.
  assert.deepEqual(detailCalls.map((c) => new URL(c.url).searchParams.get('jobId')), ['2', '3']);
  assert.equal(jobs.find((j) => j.id === 'kariyer-1').description, undefined);
  assert.equal(jobs.find((j) => j.id === 'kariyer-2').description, 'JD for 2');
  assert.equal(jobs.find((j) => j.id === 'kariyer-3').description, 'JD for 3');
  assert.equal(jobs.find((j) => j.id === 'kariyer-2').snippet, 'JD for 2');
});

test('kariyer: a failing detail fetch keeps every listing row', async () => {
  const attempted = [];
  const jobs = await fetchKariyer(SEARCH_URL, {
    sleep: noSleep,
    delayMs: 0,
    retries: 0,
    company: { name: 'Kariyer.net', kariyer: { fetchDetails: true, detailLimit: 3 } },
    fetchImpl: async (url) => {
      if (url.startsWith(DETAIL_URL)) {
        attempted.push(new URL(url).searchParams.get('jobId'));
        const err = new Error('HTTP 503 (job)');
        err.status = 503;
        throw err;
      }
      return jsonResponse(envelope([mkItem(1), mkItem(2), mkItem(3)], 1, 3));
    },
  });
  assert.deepEqual(attempted, ['1', '2', '3']);
  assert.equal(jobs.length, 3);
  assert.equal(jobs.every((j) => j.description === undefined), true, 'enrichment is best-effort');
});

test('kariyer: an id that will not URI-encode skips its detail fetch, keeping both rows', async () => {
  const calls = [];
  const jobs = await fetchKariyer(SEARCH_URL, {
    sleep: noSleep,
    delayMs: 0,
    company: { name: 'Kariyer.net', kariyer: { fetchDetails: true, detailLimit: 3 } },
    fetchImpl: async (url) => {
      if (url.startsWith(DETAIL_URL)) {
        calls.push(url);
        return jsonResponse({ data: { jobGeneralInformation: { qualifications: 'JD' } } });
      }
      return jsonResponse(envelope([mkItem('clean'), mkItem('s1', { id: '\uD800' })], 1, 2));
    },
  });
  assert.equal(jobs.length, 2);
  assert.equal(calls.length, 1);
  assert.match(calls[0], /jobId=clean$/);
});

test('kariyer: detail enrichment is off by default (one request per page, no detail calls)', async () => {
  const urls = [];
  await fetchKariyer(SEARCH_URL, {
    sleep: noSleep,
    delayMs: 0,
    company: { name: 'Kariyer.net' },
    fetchImpl: async (url) => {
      urls.push(url);
      return jsonResponse(envelope([mkItem(1)], 1, 1));
    },
  });
  assert.deepEqual(urls, [SEARCH_URL]);
});

test('kariyer: the board URL used for configuration is the public listing path', () => {
  assert.equal(BOARD_URL, 'https://www.kariyer.net/is-ilanlari');
});

test('kariyer: a row without a board id falls back to its URL for the row id', async () => {
  const jobs = await fetchKariyer(SEARCH_URL, {
    sleep: noSleep,
    delayMs: 0,
    fetchImpl: async () => jsonResponse(envelope([
      { title: 'No id role', jobUrl: '/is-ilani/no-id-role-1' },
    ], 1, 1)),
  });
  assert.deepEqual(jobs.map((j) => j.id), ['kariyer-https://www.kariyer.net/is-ilani/no-id-role-1']);
});

test('kariyer: a cap stop without the source total still marks page-cap (no total count)', async () => {
  const original = console.error;
  let jobs;
  try {
    console.error = () => {};
    jobs = await fetchKariyer(SEARCH_URL, {
      sleep: noSleep,
      delayMs: 0,
      company: { name: 'Kariyer.net', max_pages: 1 },
      fetchImpl: async () => jsonResponse({ data: { jobs: { items: Array.from({ length: PAGE_SIZE }, (_, i) => mkItem(i)) } } }),
    });
  } finally {
    console.error = original;
  }
  assert.deepEqual(boardTruncation(jobs), { reason: 'page-cap', source: 'truncated', fetched: PAGE_SIZE });
});

test('kariyer: a pre-aborted scan fails loud instead of reporting an empty board', async () => {
  const ac = new AbortController();
  ac.abort();
  await assert.rejects(
    fetchKariyer(SEARCH_URL, {
      sleep: noSleep,
      delayMs: 0,
      signal: ac.signal,
      fetchImpl: async () => { throw new Error('must not be called'); },
    }),
    (err) => err?.name === 'AbortError',
  );
});
