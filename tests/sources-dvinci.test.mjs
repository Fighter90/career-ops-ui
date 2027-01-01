// tests/sources-dvinci.test.mjs — d.vinci source contract (parent career-ops
// `providers/dvinci.mjs`, upstream commit fafa70db3 / PR #8736).
//
// Ported from the parent's tests/providers/dvinci.test.mjs onto the web-ui
// source contract: CI-isolated (fake fetchImpl, no network, no parent-layout
// dependency). Two layers are pinned:
//   - the parent-shaped parse helpers (`resolveOrigin`, `parseDvinciResponse`,
//     `parseDvinciSalary`) — the cases the parent's suite locks verbatim;
//   - the normalized scan row (`fetchDvinci`) with display-string salary,
//     ISO date, and no work-model guess.
// Parent-only assertions with no web-ui counterpart (isOfferSeen / markOfferSeen
// listing-identity dedup, ctx.sleep / fetchJson context) are deliberately
// replaced by the equivalent web-ui seam (`fetchImpl` + `fetchJsonWithRetry`).
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  meta,
  resolveOrigin,
  buildFeedUrl,
  parseDvinciResponse,
  parseDvinciSalary,
  fetchDvinci,
  DVINCI_MAX_BYTES,
} from '../server/lib/sources/dvinci.mjs';
import { dvinciAdapter } from '../server/lib/portals/adapters/dvinci.mjs';
import { resolveAdapter } from '../server/lib/portals/registry.mjs';

const ENTRY = { name: 'Acme', careers_url: 'https://acme.dvinci-hr.com/' };

// A row in the feed's real shape (fields trimmed to what the source reads).
const row = (over = {}) => ({
  id: 52052,
  language: 'de',
  position: 'Platform Engineer (m/w/d)',
  jobPublicationURL: 'https://acme.dvinci-hr.com/de/jobs/52052/platform-engineer-mwd',
  startDate: null,
  introduction: '<p>Wir bauen R&amp;D Plattformen.</p>',
  tasks: '<li>Kubernetes betreiben</li>',
  profile: null,
  weOffer: null,
  jobOpening: {
    id: 42144,
    reference: '2026-0089',
    department: 'IT',
    location: 'Schiltach, Offenburg',
    locations: [
      { name: 'Schiltach', country: { name: 'Germany', isoA2: 'DE' } },
      { name: 'Offenburg', country: { name: 'Germany', isoA2: 'DE' } },
    ],
    salaryRange: '88,000.00 to 102,000.00 EUR gross per year',
    workingTimes: [{ id: 1, internalName: 'FULL_TIME', name: 'Full-time' }],
    createdDate: '2025-01-01T00:00:00.000Z',
  },
  ...over,
});

/** A 200 JSON response the shared transport can read. */
const respond = (body) => ({
  ok: true,
  status: 200,
  json: async () => body,
  text: async () => JSON.stringify(body),
  headers: { get: () => null },
});
const httpError = (status) => Object.assign(new Error(`HTTP ${status}`), { status });

test('meta: value/label/region', () => {
  assert.deepEqual(meta, { value: 'dvinci', label: 'd.vinci', region: 'en' });
});

test('resolveOrigin: a <tenant>.dvinci-hr.com URL resolves the tenant origin', () => {
  assert.equal(resolveOrigin({ name: 'Acme', careers_url: 'https://acme.dvinci-hr.com/de/jobs' }), 'https://acme.dvinci-hr.com');
  // The input path and port are discarded; only the host is kept.
  assert.equal(resolveOrigin({ name: 'Acme', api: 'https://acme.dvinci-hr.com:8443/x?y=1' }), 'https://acme.dvinci-hr.com');
  assert.equal(buildFeedUrl(ENTRY), 'https://acme.dvinci-hr.com/jobPublication/list.json');
  // api wins over careers_url when both are present.
  assert.equal(resolveOrigin({
    name: 'Acme',
    api: 'https://api-tenant.dvinci-hr.com/x',
    careers_url: 'https://other.dvinci-hr.com/',
  }), 'https://api-tenant.dvinci-hr.com');
});

test('resolveOrigin: a branded host is claimed only with an explicit provider: dvinci', () => {
  const branded = { name: 'ExampleCo', careers_url: 'https://jobs.exampleco.example/de/jobs' };
  assert.equal(resolveOrigin(branded), null);
  assert.equal(resolveOrigin({ ...branded, provider: 'dvinci' }), 'https://jobs.exampleco.example');
  assert.equal(
    buildFeedUrl({ ...branded, provider: 'dvinci' }),
    'https://jobs.exampleco.example/jobPublication/list.json',
  );
});

test('resolveOrigin: junk never throws and never matches', () => {
  const junk = [
    { name: 'X', careers_url: 'http://acme.dvinci-hr.com/' },
    { name: 'X', careers_url: 'https://evil.example/acme.dvinci-hr.com/' },
    { name: 'X', careers_url: 'https://acme.dvinci-hr.com.evil.example/' },
    { name: 'X', careers_url: 'https://user:pw@acme.dvinci-hr.com/' },
    { name: 'X', careers_url: 'not a url' },
    { name: 'X', careers_url: null },
    { name: 'X', careers_url: 7 },
    { name: 'X' },
    null,
  ];
  for (const entry of junk) {
    assert.equal(resolveOrigin(entry), null, JSON.stringify(entry));
    assert.equal(buildFeedUrl(entry), null, JSON.stringify(entry));
  }
});

test('adapter: matches a tenant URL or provider pin; buildEndpoint is a string or null', () => {
  assert.equal(dvinciAdapter.id, 'dvinci');
  assert.equal(dvinciAdapter.label, 'd.vinci');
  assert.equal(dvinciAdapter.matches({ name: 'Acme', careers_url: 'https://acme.dvinci-hr.com/de/jobs' }), true);
  assert.equal(dvinciAdapter.matches({ name: 'Acme', api: 'https://acme.dvinci-hr.com' }), true);
  assert.equal(dvinciAdapter.matches({ provider: 'dvinci', careers_url: 'https://jobs.exampleco.example' }), true);
  assert.equal(dvinciAdapter.matches({ provider: 'dvinci' }), false);
  for (const bad of [
    null,
    'x',
    {},
    { careers_url: 'http://acme.dvinci-hr.com/' },
    { careers_url: 'https://evil.example/acme.dvinci-hr.com/' },
    { careers_url: 'https://acme.dvinci-hr.com.evil.example/' },
    { careers_url: 'https://user:pw@acme.dvinci-hr.com/' },
    { careers_url: 'https://jobs.exampleco.example/de/jobs' },
  ]) {
    assert.equal(dvinciAdapter.matches(bad), false, JSON.stringify(bad));
  }
  assert.equal(
    dvinciAdapter.buildEndpoint({ name: 'Acme', careers_url: 'https://acme.dvinci-hr.com/de/jobs' }),
    'https://acme.dvinci-hr.com/jobPublication/list.json',
  );
  assert.equal(
    dvinciAdapter.buildEndpoint({ provider: 'dvinci', careers_url: 'https://jobs.exampleco.example/de/jobs' }),
    'https://jobs.exampleco.example/jobPublication/list.json',
  );
  for (const bad of [null, {}, { careers_url: 'http://acme.dvinci-hr.com' }, { careers_url: 42 }, { careers_url: 'not a url' }]) {
    assert.doesNotThrow(() => dvinciAdapter.buildEndpoint(bad));
    assert.equal(dvinciAdapter.buildEndpoint(bad), null);
  }
});

test('adapter: resolveAdapter finds d.vinci from a tenant URL and an explicit provider', () => {
  const byUrl = resolveAdapter({ name: 'Acme', careers_url: 'https://acme.dvinci-hr.com/de/jobs' });
  assert.equal(byUrl?.adapter.id, 'dvinci');
  assert.equal(byUrl.endpoint, 'https://acme.dvinci-hr.com/jobPublication/list.json');
  const byProvider = resolveAdapter({
    name: 'ExampleCo',
    provider: 'dvinci',
    careers_url: 'https://jobs.exampleco.example/de/jobs',
  });
  assert.equal(byProvider?.adapter.id, 'dvinci');
  assert.equal(byProvider.endpoint, 'https://jobs.exampleco.example/jobPublication/list.json');
});

test('fetchDvinci: requests the tenant feed once with redirect: "error" and the 32 MB cap', async () => {
  const calls = [];
  const jobs = await fetchDvinci('https://acme.dvinci-hr.com/jobPublication/list.json', {
    company: ENTRY,
    fetchImpl: async (url, opts) => {
      calls.push({ url, opts });
      return respond([
        row(),
        row({ id: 52053, position: '  ', jobPublicationURL: 'https://acme.dvinci-hr.com/de/jobs/52053/x' }),
        row({ id: 52054, jobPublicationURL: 'http://acme.dvinci-hr.com/de/jobs/52054/x' }),
        row({ id: 52055, jobPublicationURL: undefined }),
        null,
      ]);
    },
  });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://acme.dvinci-hr.com/jobPublication/list.json');
  assert.equal(calls[0].opts.redirect, 'error');
  assert.equal(jobs.length, 1);
  assert.deepEqual(DVINCI_MAX_BYTES, 32 * 1024 * 1024);

  // The cap reaches the transport: a declared content-length over it refuses
  // before reading the body.
  await assert.rejects(
    fetchDvinci('https://acme.dvinci-hr.com/jobPublication/list.json', {
      company: ENTRY,
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        headers: { get: (h) => (String(h).toLowerCase() === 'content-length' ? String(DVINCI_MAX_BYTES + 1) : null) },
        json: async () => [],
      }),
    }),
    /exceeded maxBytes/,
  );
});

test('fetchDvinci: a transient 503 is retried, a permanent 404 fails at once', async () => {
  let attempts = 0;
  const flaky = {
    fetchImpl: async () => {
      attempts += 1;
      if (attempts === 1) throw httpError(503);
      return respond([row()]);
    },
    sleep: async () => {},
  };
  const retried = await fetchDvinci('https://acme.dvinci-hr.com/jobPublication/list.json', { company: ENTRY, ...flaky });
  assert.equal(attempts, 2);
  assert.equal(retried.length, 1);

  let gone = 0;
  let goneErr = null;
  try {
    await fetchDvinci('https://acme.dvinci-hr.com/jobPublication/list.json', {
      company: ENTRY,
      sleep: async () => {},
      fetchImpl: async () => {
        gone += 1;
        throw httpError(404);
      },
    });
  } catch (e) {
    goneErr = e;
  }
  assert.equal(gone, 1);
  assert.equal(goneErr?.status, 404);
});

test('fetchDvinci: normalizes the scan row (salary display string, ISO date, listingIdentity)', async () => {
  const jobs = await fetchDvinci('https://acme.dvinci-hr.com/jobPublication/list.json', {
    company: ENTRY,
    fetchImpl: async () => respond([row(), row({ startDate: '2026-11-30T08:00:00.000Z' })]),
  });
  const [j] = jobs;
  assert.deepEqual(
    {
      id: j.id,
      title: j.title,
      url: j.url,
      company: j.company,
      salary: j.salary,
      location: j.location,
      isRemote: j.isRemote,
      workplaceType: j.workplaceType,
      relocates: j.relocates,
      language: j.language,
      requisitionId: j.requisitionId,
      source: j.source,
      listingIdentity: j.listingIdentity,
    },
    {
      id: 'dvinci-52052',
      title: 'Platform Engineer (m/w/d)',
      url: 'https://acme.dvinci-hr.com/de/jobs/52052/platform-engineer-mwd',
      company: 'Acme',
      salary: '88000 - 102000 EUR',
      location: 'Schiltach, Offenburg, Germany',
      isRemote: false,
      workplaceType: '',
      relocates: false,
      language: 'de',
      requisitionId: '2026-0089',
      source: 'dvinci',
      listingIdentity: { ats_provider: 'dvinci', board_slug: 'acme.dvinci-hr.com', posting_id: '52052' },
    },
  );
  assert.equal(j.date, '');
  assert.ok(j.description.includes('R&D Plattformen'));
  assert.ok(j.description.includes('Kubernetes betreiben'));
  assert.equal(j.description.includes('<'), false);
  assert.equal(j.snippet, j.description);
  // Parent-only fields with no web-ui consumer stay off the scan row.
  for (const k of ['locations', 'country', 'employmentType', 'department', 'team', 'postedAt']) {
    assert.equal(k in j, false, `${k} should not be emitted on the scan row`);
  }
  // startDate drives the row date; createdDate is ignored.
  assert.equal(jobs[1].date, '2026-11-30T08:00:00.000Z');
});

test('fetchDvinci: a branded host works with provider: dvinci; an unclaimed host throws before any request', async () => {
  const calls = [];
  const branded = { name: 'ExampleCo', provider: 'dvinci', careers_url: 'https://jobs.exampleco.example/de/jobs' };
  await fetchDvinci('https://jobs.exampleco.example/jobPublication/list.json', {
    company: branded,
    fetchImpl: async (url) => {
      calls.push(url);
      return respond([]);
    },
  });
  assert.deepEqual(calls, ['https://jobs.exampleco.example/jobPublication/list.json']);

  let entered = 0;
  await assert.rejects(
    () => fetchDvinci('https://evil.example/jobPublication/list.json', {
      company: { name: 'Spoof', careers_url: 'https://evil.example/' },
      fetchImpl: async () => {
        entered += 1;
        return respond([]);
      },
    }),
    /cannot derive the feed URL/,
  );
  assert.equal(entered, 0);
  // A bare branded host with no provider entry is refused too.
  await assert.rejects(
    () => fetchDvinci('https://jobs.exampleco.example/jobPublication/list.json', {
      fetchImpl: async () => {
        entered += 1;
        return respond([]);
      },
    }),
    /cannot derive the feed URL/,
  );
  assert.equal(entered, 0);
});

test('parseDvinciResponse: empty feed is [] and a non-array body throws naming what it got', () => {
  assert.deepEqual(parseDvinciResponse([], 'Acme', 'acme.dvinci-hr.com'), []);
  for (const [body, got] of [[{}, '[]'], [{ jobs: [] }, '[jobs]'], ['oops', '[string]'], [null, '[null]'], [42, '[number]']]) {
    assert.throws(
      () => parseDvinciResponse(body, 'X', 'x.dvinci-hr.com'),
      (err) => err.message.startsWith('dvinci: unexpected response for X')
        && err.message.includes(`got: ${got}`),
      `body=${JSON.stringify(body)}`,
    );
  }
});

test('parseDvinciResponse: parent-shaped row fields (locations, country, salary object, department, employmentType)', () => {
  const [j] = parseDvinciResponse([row()], 'Acme', 'acme.dvinci-hr.com');
  assert.equal(j.location, 'Schiltach, Offenburg, Germany');
  assert.deepEqual(j.locations, ['Schiltach', 'Offenburg']);
  assert.equal(j.country, 'DE');
  assert.deepEqual(j.salary, { min: 88000, max: 102000, currency: 'EUR' });
  assert.equal(j.employmentType, 'full_time');
  assert.equal(j.department, 'IT');
  assert.equal(j.requisitionId, '2026-0089');
  assert.equal(j.language, 'de');
  assert.equal(j.company, 'Acme');
  assert.equal('postedAt' in j, false);
  assert.equal('team' in j, false);
});

test('parseDvinciResponse: postedAt comes from startDate and is NaN-safe (createdDate ignored)', () => {
  const [dated] = parseDvinciResponse([row({ startDate: '2026-11-30T08:00:00.000Z' })], 'Acme', 'acme.dvinci-hr.com');
  const [badDate] = parseDvinciResponse([row({ startDate: 'soon' })], 'Acme', 'acme.dvinci-hr.com');
  assert.equal(dated.postedAt, Date.parse('2026-11-30T08:00:00.000Z'));
  assert.equal('postedAt' in badDate, false);
});

test('parseDvinciSalary: reads English and German annual ranges, ignores monthly or missing figures', () => {
  assert.deepEqual(parseDvinciSalary('88,000.00 to 102,000.00 EUR gross per year'), { min: 88000, max: 102000, currency: 'EUR' });
  assert.deepEqual(parseDvinciSalary('50.000,00 bis 65.000,00 EUR brutto pro Jahr'), { min: 50000, max: 65000, currency: 'EUR' });
  assert.equal(parseDvinciSalary('4.000,00 bis 5.000,00 EUR brutto pro Monat'), undefined);
  assert.equal(parseDvinciSalary('nach Vereinbarung'), undefined);
  assert.equal(parseDvinciSalary(null), undefined);
  assert.equal(parseDvinciSalary(42), undefined);
  assert.equal(parseDvinciSalary(''), undefined);
});

test('parseDvinciResponse: localized country names are replaced by the English name from isoA2', () => {
  const withPlaces = (places) => parseDvinciResponse([row({
    jobOpening: { ...row().jobOpening, locations: places },
  })], 'Acme', 'acme.dvinci-hr.com')[0];
  const localized = withPlaces([{ name: 'Schiltach', country: { name: 'Deutschland', isoA2: 'DE' } }]);
  assert.equal(localized.location, 'Schiltach, Germany');
  assert.equal(localized.country, 'DE');
  const mixed = withPlaces([
    { name: 'Basel', country: { name: 'Schweiz', isoA2: 'CH' } },
    { name: 'Lörrach', country: { name: 'Deutschland', isoA2: 'DE' } },
  ]);
  assert.equal(mixed.location, 'Basel, Lörrach, Switzerland, Germany');
  assert.equal('country' in mixed, false);
  const odd = withPlaces([{ name: 'Wien', country: { name: 'Österreich', isoA2: 'Austria' } }]);
  assert.equal(odd.location, 'Wien, Österreich');
  assert.equal('country' in odd, false);
});

test('parseDvinciResponse: two working times name no single employment type', () => {
  const [both] = parseDvinciResponse([row({
    jobOpening: {
      ...row().jobOpening,
      workingTimes: [{ internalName: 'FULL_TIME' }, { internalName: 'PART_TIME' }],
    },
  })], 'Acme', 'acme.dvinci-hr.com');
  assert.equal('employmentType' in both, false);
});

test('parseDvinciResponse: falls back to jobOpening.location and omits absent optional fields', () => {
  const [flat] = parseDvinciResponse([row({ jobOpening: { location: 'Hamburg' } })], 'Acme', 'acme.dvinci-hr.com');
  assert.equal(flat.location, 'Hamburg');
  assert.equal('locations' in flat, false);
  assert.equal('salary' in flat, false);
  assert.equal('employmentType' in flat, false);
});

test('parseDvinciResponse: listingIdentity is <dvinci>/<host>/<publication id>, omitted for unusable ids', () => {
  const [j] = parseDvinciResponse([row()], 'Acme', 'acme.dvinci-hr.com');
  assert.deepEqual(j.listingIdentity, { ats_provider: 'dvinci', board_slug: 'acme.dvinci-hr.com', posting_id: '52052' });
  assert.equal(Object.keys(j.listingIdentity).length, 3);
  const noId = parseDvinciResponse([row({ id: '52052' }), row({ id: 0 }), row({ id: 1.5 })], 'Acme', 'acme.dvinci-hr.com');
  assert.equal(noId.length, 3);
  for (const r of noId) assert.equal('listingIdentity' in r, false);
});

test('parseDvinciResponse: falls back to the https form URL minus /apply when jobPublicationURL is null', () => {
  const noPage = parseDvinciResponse([
    row({ id: 52056, jobPublicationURL: null, applicationFormURL: 'https://acme.dvinci-hr.com/de/jobs/52056/apply' }),
    row({ id: 52057, jobPublicationURL: null, applicationFormURL: 'https://acme.dvinci-hr.com/de/form/52057' }),
    row({ id: 52058, jobPublicationURL: null, applicationFormURL: 'http://acme.dvinci-hr.com/de/jobs/52058/apply' }),
  ], 'Acme', 'acme.dvinci-hr.com');
  assert.equal(noPage.length, 1);
  assert.equal(noPage[0].url, 'https://acme.dvinci-hr.com/de/jobs/52056');
});

test('parseDvinciResponse: an https form URL with credentials or junk is never guessed', () => {
  const rows = parseDvinciResponse([
    row({ id: 1, jobPublicationURL: null, applicationFormURL: 'https://user:pw@acme.dvinci-hr.com/de/jobs/1/apply' }),
    row({ id: 2, jobPublicationURL: 'javascript:alert(1)' }),
    row({ id: 3, jobPublicationURL: 'https://acme.dvinci-hr.com/de/jobs/3' }),
  ], 'Acme', 'acme.dvinci-hr.com');
  assert.deepEqual(rows.map((r) => r.url), ['https://acme.dvinci-hr.com/de/jobs/3']);
});
