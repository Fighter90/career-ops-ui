/**
 * BambooHR source — CI-isolated tests (fake fetchImpl, no network).
 *
 * Covers the v1.242.0 phase-2 rule for this source: a 200 with the wrong shape
 * THROWS instead of reading as an empty board (previously
 * `Array.isArray(json.result) ? json.result : []` turned any envelope change
 * into a healthy-looking 0 postings), plus the redirect/SSRF surface that was
 * previously only exercised implicitly.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  fetchBambooHR,
  parseBambooHRResponse,
  bamboohrListingIdentity,
  assertBambooHRUrl,
  BAMBOOHR_HOST_RE,
} from '../server/lib/sources/bamboohr.mjs';
import { buildLocationFilter } from '../server/lib/location-filter.mjs';

const ORIGIN = 'https://acme.bamboohr.com';

test('parseBambooHRResponse: normalizes the documented {result:[...]} envelope', () => {
  const rows = [
    { id: 42, jobOpeningName: 'ML Engineer', location: { city: 'Lindon', state: 'UT' }, isRemote: false },
    { id: '43', jobOpeningName: 'Support Specialist', location: {}, isRemote: true },
    { id: '', jobOpeningName: 'blank id' }, // dropped: blank id collapses postings
    { id: 44 }, // dropped: no title
  ];
  const jobs = parseBambooHRResponse({ result: rows }, 'Acme', ORIGIN);
  assert.equal(jobs.length, 2);
  assert.equal(jobs[0].id, 'bamboohr-42');
  assert.equal(jobs[0].title, 'ML Engineer');
  assert.equal(jobs[0].company, 'Acme');
  assert.equal(jobs[0].url, `${ORIGIN}/careers/42`);
  assert.equal(jobs[0].location, 'Lindon, UT');
  assert.equal(jobs[0].isRemote, false);
  assert.equal(jobs[0].workplaceType, 'Onsite');
  assert.equal(jobs[1].location, 'Remote');
  assert.equal(jobs[1].isRemote, true);
  assert.equal(jobs[1].workplaceType, 'Remote');
  assert.equal(jobs[0].source, 'bamboohr');
});

test('parseBambooHRResponse: a legit empty board ({result:[]}) still reads as []', () => {
  assert.deepEqual(parseBambooHRResponse({ result: [] }, 'Acme', ORIGIN), []);
});

test('parseBambooHRResponse: a wrong-shape 200 throws instead of reading as an empty board', () => {
  assert.throws(() => parseBambooHRResponse({ jobs: [] }, 'Acme', ORIGIN), /BambooHR/);
  assert.throws(() => parseBambooHRResponse({ result: null }, 'Acme', ORIGIN), /BambooHR/);
  assert.throws(() => parseBambooHRResponse(null, 'Acme', ORIGIN), /BambooHR/);
  assert.throws(() => parseBambooHRResponse('<html>challenge</html>', 'Acme', ORIGIN), /BambooHR/);
});

// ---------------------------------------------------------------------------
// bamboohrListingIdentity — the posting's ATS-native identity (parent #6955)
// ---------------------------------------------------------------------------

test('bamboohrListingIdentity: a number id and its decimal string give the SAME posting_id', () => {
  const fromNumber = bamboohrListingIdentity('acme', 12345);
  const fromString = bamboohrListingIdentity('acme', '12345');
  assert.deepEqual(fromNumber, { ats_provider: 'bamboohr', board_slug: 'acme', posting_id: '12345' });
  assert.deepEqual(fromString, { ats_provider: 'bamboohr', board_slug: 'acme', posting_id: '12345' });
  assert.equal(fromNumber.posting_id, fromString.posting_id, 'both payload spellings of one id agree');
});

test('bamboohrListingIdentity: a non-canonical id falls back to URL dedup (undefined)', () => {
  assert.equal(bamboohrListingIdentity('acme', '0123'), undefined, 'leading-zero string is not canonical decimal');
  assert.equal(bamboohrListingIdentity('acme', 0), undefined);
  assert.equal(bamboohrListingIdentity('acme', -7), undefined);
  assert.equal(bamboohrListingIdentity('acme', 7.5), undefined);
  assert.equal(bamboohrListingIdentity('acme', Number.MAX_SAFE_INTEGER + 1), undefined, 'unsafe integer');
  assert.equal(bamboohrListingIdentity('acme', ''), undefined, 'empty string id');
  assert.equal(bamboohrListingIdentity('acme', ' 7'), undefined, 'padded string id');
  assert.equal(bamboohrListingIdentity('acme', '+7'), undefined, 'signed string id');
  assert.equal(bamboohrListingIdentity('acme', 'abc'), undefined, 'non-decimal string id');
  assert.equal(bamboohrListingIdentity('acme', null), undefined);
  assert.equal(bamboohrListingIdentity('acme', undefined), undefined);
});

test('bamboohrListingIdentity: an unusable tenant yields no identity', () => {
  assert.equal(bamboohrListingIdentity('', 7), undefined, 'empty tenant');
  assert.equal(bamboohrListingIdentity(' acme', 7), undefined, 'padded tenant');
  assert.equal(bamboohrListingIdentity('acme.bamboohr.com', 7), undefined, 'dot/subdomain remnants in tenant');
  assert.equal(bamboohrListingIdentity('ACME', 7), undefined, 'uppercase tenant');
  assert.equal(bamboohrListingIdentity('-acme', 7), undefined, 'leading-hyphen tenant');
  assert.equal(bamboohrListingIdentity(null, 7), undefined);
  assert.equal(bamboohrListingIdentity(undefined, 7), undefined);
  assert.equal(bamboohrListingIdentity(42, 7), undefined, 'non-string tenant');
});

test('parseBambooHRResponse: rows carry the listingIdentity built from origin + payload id', () => {
  const jobs = parseBambooHRResponse(
    {
      result: [
        { id: 42, jobOpeningName: 'ML Engineer' },
        { id: '43', jobOpeningName: 'Support Specialist' },
        { id: '0044', jobOpeningName: 'Padded id' },
      ],
    },
    'Acme',
    ORIGIN,
  );
  assert.equal(jobs.length, 3);
  assert.deepEqual(jobs[0].listingIdentity, { ats_provider: 'bamboohr', board_slug: 'acme', posting_id: '42' });
  assert.deepEqual(jobs[1].listingIdentity, { ats_provider: 'bamboohr', board_slug: 'acme', posting_id: '43' });
  assert.equal(jobs[2].listingIdentity, undefined, 'a non-canonical id keeps URL dedup only');
});

test('parseBambooHRResponse: a multi-hyphen tenant slug keeps its spelling', () => {
  const jobs = parseBambooHRResponse(
    { result: [{ id: 5, jobOpeningName: 'Dev' }] },
    'Acme',
    'https://team-acme.bamboohr.com',
  );
  assert.deepEqual(jobs[0].listingIdentity, { ats_provider: 'bamboohr', board_slug: 'team-acme', posting_id: '5' });
});

test('parseBambooHRResponse: a malformed origin yields no identity and never throws', () => {
  const jobs = parseBambooHRResponse(
    { result: [{ id: 42, jobOpeningName: 'ML Engineer' }] },
    'Acme',
    'not a url',
  );
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].listingIdentity, undefined);
});

test('fetchBambooHR: propagates the shape throw on a 200 with the wrong envelope', async () => {
  const fetchImpl = async () => ({ ok: true, status: 200, text: async () => JSON.stringify({ openings: [] }) });
  await assert.rejects(
    () => fetchBambooHR(`${ORIGIN}/careers/list`, { fetchImpl, company: { name: 'Acme' } }),
    /BambooHR/,
  );
});

test('fetchBambooHR: happy path parses the list without a probe request', async () => {
  let calls = 0;
  const fetchImpl = async () => {
    calls += 1;
    return {
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ result: [{ id: 9, jobOpeningName: 'QA Engineer' }] }),
    };
  };
  const jobs = await fetchBambooHR(`${ORIGIN}/careers/list`, { fetchImpl, company: { name: 'Acme' } });
  assert.equal(calls, 1, 'a healthy board needs exactly one request (no embed2 probe)');
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].url, `${ORIGIN}/careers/9`);
});

test('assertBambooHRUrl: https + anchored <tenant>.bamboohr.com only', () => {
  assert.equal(assertBambooHRUrl(`${ORIGIN}/careers/list`), `${ORIGIN}/careers/list`);
  assert.throws(() => assertBambooHRUrl('https://acme.bamboohr.com.evil.com/careers/list'), /untrusted hostname/);
  assert.throws(() => assertBambooHRUrl('https://bamboohr.com/careers/list'), /untrusted hostname/);
  assert.throws(() => assertBambooHRUrl('http://acme.bamboohr.com/careers/list'), /HTTPS/);
  assert.throws(() => assertBambooHRUrl('not a url'), /invalid URL/);
  // the anchored host regex itself never matches look-alikes
  assert.ok(BAMBOOHR_HOST_RE.test('acme.bamboohr.com'));
  assert.ok(!BAMBOOHR_HOST_RE.test('acme.bamboohr.com.evil.com'));
});

// ---------------------------------------------------------------------------
// CAR-300 (parent #7629) — remote openings as live boards list them:
// `locationType` is "1" and `isRemote` is null. A remote opening has no
// office, so `location` is empty and the place the hire must be in, if any,
// is in `atsLocation`. Reading only `location` + `isRemote` left these with
// location '', workplaceType 'Onsite' — `allow: [Remote]` dropped them and a
// place-based filter could not rescue them.
// ---------------------------------------------------------------------------

test('parseBambooHRResponse: locationOf — office place, atsLocation fallback, locationType "1" (parent #7629)', () => {
  const noPlace = { country: null, state: null, province: null, city: null };
  const [remote, placeless, notRemote, province, remoteOffice, bothPlaces] = parseBambooHRResponse({
    meta: { totalCount: 6 },
    result: [
      { id: '90', jobOpeningName: 'Lead Business Development Manager', location: { city: null, state: null },
        atsLocation: { country: 'Canada', state: 'Ontario', province: null, city: 'London' }, isRemote: null, locationType: '1' },
      { id: '340', jobOpeningName: 'Researcher', location: { city: null, state: null }, atsLocation: noPlace, isRemote: null, locationType: '1' },
      { id: '83', jobOpeningName: 'Director - Commercial Sales', location: { city: 'London', state: 'Ontario' }, atsLocation: noPlace, isRemote: null, locationType: '2' },
      { id: '91', jobOpeningName: 'Account Manager', location: { city: null, state: null },
        atsLocation: { country: 'Germany', state: null, province: 'Bavaria', city: 'Munich' }, isRemote: null, locationType: '1' },
      { id: '92', jobOpeningName: 'Support Engineer', location: { city: 'Remote', state: null }, atsLocation: noPlace, isRemote: null, locationType: '1' },
      { id: '93', jobOpeningName: 'Field Engineer', location: { city: 'Toronto', state: 'Ontario' },
        atsLocation: { country: 'Canada', state: 'Ontario', province: null, city: 'London' }, isRemote: null, locationType: '2' },
    ],
  }, 'Acme', 'https://acme.bamboohr.com');

  assert.equal(
    remote.location,
    'London, Ontario, Canada, Remote',
    'reads a remote opening (locationType "1") with its place from atsLocation',
  );
  assert.equal(remote.isRemote, true);
  assert.equal(remote.workplaceType, 'Remote');

  assert.equal(placeless.location, 'Remote', 'gives a remote opening with no place the location "Remote"');
  assert.equal(placeless.isRemote, true);

  assert.equal(notRemote.location, 'London, Ontario', 'keeps the office of an opening that is not remote');
  assert.equal(notRemote.isRemote, false);
  assert.equal(notRemote.workplaceType, 'Onsite');

  assert.equal(
    province.location,
    'Munich, Bavaria, Germany, Remote',
    'reads atsLocation.province when atsLocation.state is empty',
  );

  assert.equal(remoteOffice.location, 'Remote', 'does not append Remote to a place that already says it');

  assert.equal(bothPlaces.location, 'Toronto, Ontario', 'keeps the office when atsLocation names another place');
  assert.equal(bothPlaces.isRemote, false);
});

test('parseBambooHRResponse: the assembled place reaches the location_filter (parent #7629)', () => {
  const noPlace = { country: null, state: null, province: null, city: null };
  const [remote, placeless] = parseBambooHRResponse({
    result: [
      { id: '90', jobOpeningName: 'Lead Business Development Manager', location: { city: null, state: null },
        atsLocation: { country: 'Canada', state: 'Ontario', province: null, city: 'London' }, isRemote: null, locationType: '1' },
      { id: '340', jobOpeningName: 'Researcher', location: { city: null, state: null }, atsLocation: noPlace, isRemote: null, locationType: '1' },
    ],
  }, 'Acme', 'https://acme.bamboohr.com');
  assert.equal(
    buildLocationFilter({ block: ['Canada'] })(remote.location),
    false,
    'block: [Canada] drops a remote opening whose place is in Canada',
  );
  assert.equal(
    buildLocationFilter({ allow: ['Remote'], strict: true })(placeless.location),
    true,
    'strict allow: [Remote] keeps a remote opening with no place',
  );
});
