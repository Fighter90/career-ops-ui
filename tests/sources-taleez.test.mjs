/**
 * Taleez source (CAR-307 — port of parent career-ops PR #7060,
 * providers/taleez.mjs) — per-company French ATS.
 *
 *   tracked_companies:
 *     - name: ExampleCo
 *       careers_url: https://exampleco.taleez.com
 *       enabled: true
 *
 * One public JSON request per tenant (`/api/careez`) carries the whole board;
 * there is no pagination. Each posting's public page is
 * `https://taleez.com/apply/<slug>` on the VENDOR's domain (never fetched).
 *
 * Cases are ported from the parent's tests/providers/taleez.test.mjs and
 * adapted to the web-ui scan-row contract (flat strings, `date` instead of
 * `postedAt`, no `locations[]`/`country`/`employmentType`).
 *
 * CI-isolated: injected fake fetchImpl, no network, no parent-layout
 * dependency, fixtures built in-file.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  meta,
  TALEEZ_HOST_RE,
  resolveTaleezTenant,
  taleezApiUrlFor,
  assertTaleezUrl,
  parseTaleezResponse,
  taleezListingIdentity,
  fetchTaleez,
} from '../server/lib/sources/taleez.mjs';
import { taleezAdapter } from '../server/lib/portals/adapters/taleez.mjs';

const API = 'https://exampleco.taleez.com/api/careez';

// ── fixtures ────────────────────────────────────────────────────────────────

const sitePayload = {
  id: 1951,
  name: 'EXAMPLECO',
  url: 'https://exampleco.taleez.com',
  jobs: [
    {
      id: 586128,
      creationDate: 1787747773000,
      publishDate: 1794585015000,
      label: 'Directeur de magasin H/F',
      slug: 'directeur-de-magasin-h-f-issy-les-moulineaux-exampleco-cdi-1',
      contract: 'CDI',
      location: {
        locationType: 'CITY',
        postalCode: '92130',
        city: 'Issy-les-Moulineaux',
        department: 'Hauts-de-Seine',
        region: 'Île-de-France',
        country: 'FR',
      },
      lang: 'FR',
      remote: false,
    },
    {
      id: 591837,
      publishDate: 1789376901000,
      label: 'Backend Engineer (H/F)',
      slug: 'backend-engineer-h-f-toulouse-exampleco-cdi',
      location: { city: 'Toulouse', region: 'Occitanie', country: 'FR' },
      lang: 'EN',
      remote: true,
    },
    { id: 3, label: '', slug: 'empty-title' },
    { id: 4, label: 'No slug' },
    { id: 5, label: 'Numeric slug', slug: 42 },
    null,
    'not a row',
  ],
};

const company = (extra = {}) => ({ name: 'ExampleCo', careers_url: 'https://exampleco.taleez.com/', ...extra });

/** A 200 JSON response the shared fetchJson transport can read. */
const respond = (body) => ({
  ok: true,
  status: 200,
  json: async () => body,
  text: async () => JSON.stringify(body),
  headers: { get: () => null },
});

// ── meta + adapter contract ─────────────────────────────────────────────────

test('taleez: meta exports the auto-discovery contract', () => {
  assert.deepEqual(meta, { value: 'taleez', label: 'Taleez', region: 'en' });
});

test('taleez adapter: detects a <tenant>.taleez.com careers site', () => {
  assert.equal(taleezAdapter.id, 'taleez');
  assert.equal(taleezAdapter.label, 'Taleez');
  assert.equal(taleezAdapter.matches(company()), true);
  assert.equal(taleezAdapter.matches({ name: 'Acme', provider: 'taleez' }), true, 'an explicit provider pin matches');
  assert.equal(taleezAdapter.matches({ name: 'Acme', careers_url: 'https://example.com/careers' }), false);
  assert.equal(taleezAdapter.matches({}), false);
  assert.equal(taleezAdapter.matches(null), false);
});

test('taleez adapter: buildEndpoint resolves <tenant>.taleez.com → /api/careez', () => {
  assert.equal(taleezAdapter.buildEndpoint(company()), API);
  assert.equal(
    taleezAdapter.buildEndpoint({ name: 'Acme', careers_url: 'https://acme.taleez.com/some/page?x=1#top' }),
    'https://acme.taleez.com/api/careez',
    'the input path, query and fragment are discarded',
  );
  assert.equal(
    taleezAdapter.buildEndpoint({ name: 'Acme', api: 'https://exampleco.taleez.com/api/careez', careers_url: 'https://example.com' }),
    API,
    'an explicit api: URL wins',
  );
});

test('taleez adapter: buildEndpoint returns null (never throws) for untrusted or unusable input', () => {
  const misses = [
    ['non-taleez host', { careers_url: 'https://example.com/careers' }],
    ['path-spoofed host', { careers_url: 'https://evil.example/acme.taleez.com' }],
    ['suffix-spoofed host', { careers_url: 'https://acme.taleez.com.evil.example/' }],
    ['look-alike domain', { careers_url: 'https://acme.eviltaleez.com/' }],
    ['hyphen instead of dot', { careers_url: 'https://acme-taleez.com/' }],
    ['no dot before the vendor domain', { careers_url: 'https://acmetaleez.com/' }],
    ['nested subdomain', { careers_url: 'https://a.b.taleez.com/' }],
    ['any character for the last dot', { careers_url: 'https://acme.taleezxcom/' }],
    ['non-https', { careers_url: 'http://acme.taleez.com/' }],
    ['malformed URL', { careers_url: 'not a url' }],
    ['bare vendor domain', { careers_url: 'https://taleez.com/apply/some-job' }],
    ...['www', 'app', 'api', 'blog', 'files', 'static', 'help', 'aide', 'status'].map((sub) => [
      `vendor subdomain ${sub}`,
      { careers_url: `https://${sub}.taleez.com/` },
    ]),
    ['null careers_url', { careers_url: null }],
    ['numeric careers_url', { careers_url: 7 }],
    ['missing careers_url', {}],
  ];
  for (const [label, extra] of misses) {
    let out;
    assert.doesNotThrow(() => {
      out = taleezAdapter.buildEndpoint({ name: 'X', ...extra });
    }, `buildEndpoint threw on ${label}`);
    assert.equal(out, null, `buildEndpoint should return null for ${label}`);
  }
  assert.equal(taleezAdapter.buildEndpoint(null), null, 'a null entry');
  assert.equal(taleezAdapter.buildEndpoint(undefined), null, 'an undefined entry');
  assert.equal(resolveTaleezTenant(null), null);
  assert.equal(resolveTaleezTenant(undefined), null);
  assert.equal(TALEEZ_HOST_RE.test('acme.taleez.com'), true);
  assert.equal(TALEEZ_HOST_RE.test('a.b.taleez.com'), false, 'anchored on the full hostname');
  assert.equal(taleezApiUrlFor('acme'), 'https://acme.taleez.com/api/careez');
});

test('taleez: the adapter is wired into ALL_ADAPTERS and resolveAdapter resolves it', async () => {
  const { resolveAdapter, ALL_ADAPTERS } = await import('../server/lib/portals/registry.mjs');
  assert.ok(ALL_ADAPTERS.some((a) => a.id === 'taleez'), 'taleez adapter missing from ALL_ADAPTERS');
  const resolved = resolveAdapter({ name: 'ExampleCo', careers_url: 'https://exampleco.taleez.com/jobs' });
  assert.ok(resolved);
  assert.equal(resolved.adapter.id, 'taleez');
  assert.equal(resolved.endpoint, API);
  const pinned = resolveAdapter({ name: 'ExampleCo', provider: 'taleez', api: 'https://exampleco.taleez.com/jobs' });
  assert.ok(pinned);
  assert.equal(pinned.adapter.id, 'taleez');
  assert.equal(pinned.endpoint, API);
  assert.equal(resolveAdapter({ name: 'ExampleCo', careers_url: 'https://exampleco.com/careers' }), null);
});

test('assertTaleezUrl: refuses a non-https or off-host endpoint', () => {
  assert.equal(assertTaleezUrl(API), API);
  assert.throws(() => assertTaleezUrl('http://acme.taleez.com/api/careez'), /HTTPS/);
  assert.throws(() => assertTaleezUrl('https://acme.taleez.com.evil.example/api/careez'), /untrusted hostname/);
  assert.throws(() => assertTaleezUrl('https://www.taleez.com/api/careez'), /untrusted hostname/, 'a vendor subdomain is not a tenant');
  assert.throws(() => assertTaleezUrl('not a url'), /invalid URL/);
});

// ── fetch(): request shape and SSRF guard ───────────────────────────────────

test('fetchTaleez: makes exactly one request to <tenant>.taleez.com/api/careez with redirect: error', async () => {
  const calls = [];
  const fetchImpl = async (url, opts) => {
    calls.push({ url, opts });
    return respond(sitePayload);
  };
  const jobs = await fetchTaleez(API, { fetchImpl, company: { name: 'ExampleCo' } });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, API);
  assert.equal(calls[0].opts.redirect, 'error');
  assert.equal(jobs.length, 2, 'the 2 well-formed postings out of 7 rows');
});

test('fetchTaleez: a configured careers_url entry resolves the tenant and stamps it on the rows', async () => {
  const calls = [];
  const fetchImpl = async (url) => {
    calls.push(url);
    return respond(sitePayload);
  };
  const jobs = await fetchTaleez(API, { fetchImpl, company: company() });
  assert.deepEqual(calls, [API], 'the pinned /api/careez endpoint is the only request');
  assert.equal(jobs.length, 2);
  assert.deepEqual(jobs[0].listingIdentity, {
    ats_provider: 'taleez',
    board_slug: 'exampleco',
    posting_id: '586128',
  });
});

test('fetchTaleez: rejects an untrusted host before any request', async () => {
  let calls = 0;
  const fetchImpl = async () => {
    calls += 1;
    throw new Error('should never be called');
  };
  await assert.rejects(
    () => fetchTaleez('https://acme.taleez.com.evil.example/api/careez', { fetchImpl, company: { name: 'Spoof' } }),
    /untrusted hostname/,
  );
  await assert.rejects(
    () => fetchTaleez(API, { fetchImpl, company: { name: 'Spoof', careers_url: 'https://acme.taleez.com.evil.example/' } }),
    /taleez: cannot derive/,
  );
  assert.equal(calls, 0);
});

// ── parseTaleezResponse(): normalization ────────────────────────────────────

test('parseTaleezResponse: title, apply URL and company', () => {
  const [a] = parseTaleezResponse(sitePayload, 'ExampleCo', 'exampleco');
  assert.equal(a.title, 'Directeur de magasin H/F');
  assert.equal(a.url, 'https://taleez.com/apply/directeur-de-magasin-h-f-issy-les-moulineaux-exampleco-cdi-1');
  assert.equal(a.company, 'ExampleCo');
  assert.equal(a.source, 'taleez');
  assert.equal(a.salary, '');
  assert.equal(a.relocates, false);
  assert.equal(a.snippet, '');
  assert.ok(a.id.includes('directeur-de-magasin-h-f-issy-les-moulineaux-exampleco-cdi-1'), 'the row id carries the slug');
});

test('parseTaleezResponse: location is city, region, country name (FR → France)', () => {
  const [a] = parseTaleezResponse(sitePayload, 'ExampleCo', 'exampleco');
  assert.equal(a.location, 'Issy-les-Moulineaux, Île-de-France, France');
});

test('parseTaleezResponse: remote: true appends "Remote" and workplaceType is not inferred', () => {
  const [, b] = parseTaleezResponse(sitePayload, 'ExampleCo', 'exampleco');
  assert.equal(b.location, 'Toulouse, Occitanie, France, Remote');
  assert.equal(b.workplaceType, '');
  assert.equal(b.isRemote, true, 'the payload remote flag is transcribed as isRemote');
});

test('parseTaleezResponse: postedAt is creationDate, not the later re-publication publishDate', () => {
  const [a, b] = parseTaleezResponse(sitePayload, 'ExampleCo', 'exampleco');
  assert.equal(a.date, new Date(1787747773000).toISOString());
  assert.equal(b.date, new Date(1789376901000).toISOString(), 'falls back to publishDate when creationDate is absent');
});

test('parseTaleezResponse: non-numeric dates leave date empty', () => {
  const rows = parseTaleezResponse(
    { jobs: [{ id: 9, label: 'T', slug: 's', creationDate: 'last week', publishDate: 'yesterday' }] },
    'X',
    'x',
  );
  assert.equal(rows.length, 1);
  assert.equal(rows[0].date, '');
});

test('parseTaleezResponse: lang → language', () => {
  const [a, b] = parseTaleezResponse(sitePayload, 'ExampleCo', 'exampleco');
  assert.equal(a.language, 'FR');
  assert.equal(b.language, 'EN');
});

test('parseTaleezResponse: no location object + remote → "Remote", exactly once', () => {
  const noLoc = parseTaleezResponse({ jobs: [{ id: 9, label: 'T', slug: 's', remote: true }] }, 'X', 'x');
  assert.equal(noLoc[0].location, 'Remote');

  const remoteVille = parseTaleezResponse(
    { jobs: [{ id: 9, label: 'T', slug: 's', remote: true, location: { city: 'Remoteville' } }] },
    'X',
    'x',
  );
  assert.equal(remoteVille[0].location, 'Remoteville, Remote');

  const dupRemote = parseTaleezResponse(
    { jobs: [{ id: 9, label: 'T', slug: 's', remote: true, location: { city: 'Remote' } }] },
    'X',
    'x',
  );
  assert.equal(dupRemote[0].location, 'Remote', 'does not double-append Remote');
});

test('parseTaleezResponse: a whitespace-only slug is dropped, a padded one is trimmed', () => {
  const rows = parseTaleezResponse(
    { jobs: [{ id: 9, label: 'T', slug: '   ' }, { id: 10, label: 'U', slug: '  ok-10 ' }] },
    'X',
    'x',
  );
  assert.equal(rows.length, 1);
  assert.equal(rows[0].url, 'https://taleez.com/apply/ok-10');
});

test('parseTaleezResponse: a site with jobs: [] is an empty board → []', () => {
  assert.deepEqual(parseTaleezResponse({ name: 'X', jobs: [] }, 'X', 'x'), []);
});

test('parseTaleezResponse: a body that is not a site with jobs[] throws, naming what arrived', () => {
  for (const body of [{}, { name: 'X', pages: [] }, { jobs: null }, { jobs: {} }, 'oops', null, []]) {
    assert.throws(
      () => parseTaleezResponse(body, 'X', 'x'),
      (err) => /Taleez site/.test(err.message) && /got /.test(err.message),
      `body=${JSON.stringify(body)} should throw a message that names what arrived`,
    );
  }
  // The two drift shapes a quarantine record has to explain: a site object
  // whose keys changed, and a non-object body (a challenge/error page).
  assert.throws(() => parseTaleezResponse({ name: 'X', pages: [] }, 'X', 'x'), /keys \[name, pages\]/);
  assert.throws(() => parseTaleezResponse('oops', 'X', 'x'), /got a string \(len 4\)/);
});

// ── listingIdentity ─────────────────────────────────────────────────────────

test('parseTaleezResponse: listingIdentity is taleez/<tenant>/<posting id>, externalId is the id', () => {
  const [row] = parseTaleezResponse(
    { jobs: [{ id: 586128, label: 'Data Engineer', slug: 'data-engineer-paris-acme-cdi' }] },
    'Acme',
    'acme',
  );
  assert.deepEqual(row.listingIdentity, { ats_provider: 'taleez', board_slug: 'acme', posting_id: '586128' });
  assert.equal(Object.keys(row.listingIdentity).length, 3);
  assert.equal(row.externalId, '586128');
});

test('parseTaleezResponse: a re-released slug keeps the identity, a different id does not', () => {
  const [original] = parseTaleezResponse(
    { jobs: [{ id: 586128, label: 'Data Engineer', slug: 'data-engineer-paris-acme-cdi' }] },
    'Acme',
    'acme',
  );
  // Taleez re-releases a posting under a new `-N` slug (a new URL that URL
  // dedup alone would file as a fresh posting).
  const [released] = parseTaleezResponse(
    { jobs: [{ id: 586128, label: 'Data Engineer', slug: 'data-engineer-paris-acme-cdi-1' }] },
    'Acme',
    'acme',
  );
  assert.notEqual(released.url, original.url);
  assert.deepEqual(released.listingIdentity, original.listingIdentity, 'same tenant + id = the same listing');

  const [other] = parseTaleezResponse(
    { jobs: [{ id: 586129, label: 'Data Engineer', slug: 'data-engineer-paris-acme-cdi-2' }] },
    'Acme',
    'acme',
  );
  assert.notDeepEqual(other.listingIdentity, original.listingIdentity, 'a different posting id is a different listing');
});

test('parseTaleezResponse: an unusable id keeps the URL but carries no identity', () => {
  const rows = parseTaleezResponse(
    {
      jobs: [
        { label: 'No id', slug: 'a' },
        { id: 0, label: 'Zero id', slug: 'b' },
        { id: '77', label: 'String id', slug: 'c' },
        { id: 1.5, label: 'Fractional id', slug: 'd' },
      ],
    },
    'Acme',
    'acme',
  );
  assert.equal(rows.length, 4);
  for (const row of rows) {
    assert.equal('listingIdentity' in row, false);
    assert.equal('externalId' in row, false);
    assert.ok(row.url.startsWith('https://taleez.com/apply/'));
  }
});

test('taleezListingIdentity: an empty tenant or a bad id gives no identity', () => {
  assert.equal(taleezListingIdentity('', 5), undefined);
  assert.equal(taleezListingIdentity('acme', Number.MAX_SAFE_INTEGER + 1), undefined, 'unsafe integer');
  assert.equal(taleezListingIdentity('acme', null), undefined);
});
