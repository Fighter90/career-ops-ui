/**
 * Recruitee source — #3175: the list payload embeds each offer's HTML body for
 * free, stripped to plain text as `description` so the content_filter can match.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseRecruiteeResponse,
  fetchRecruitee,
  recruiteeListingIdentity,
} from '../server/lib/sources/recruitee.mjs';

const jsonFetch = (body) => async () => ({ ok: true, status: 200, json: async () => body });

test('recruitee: description is stripped from the offer HTML body', () => {
  const json = { offers: [{
    title: 'Backend Engineer',
    careers_url: 'https://careers.acme.com/o/backend-engineer',
    city: 'Berlin',
    country: 'Germany',
    description: '<p>Work with <b>Go</b> &amp; Postgres.</p>',
  }] };
  const jobs = parseRecruiteeResponse(json, 'Acme');
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].description, 'Work with Go & Postgres.');
});

test('recruitee: no body → empty description, not a crash', () => {
  const json = { offers: [{ title: 'X', url: 'https://acme.recruitee.com/o/x' }] };
  const jobs = parseRecruiteeResponse(json, 'Acme');
  assert.equal(jobs[0].description, '');
});

// v1.223.0 — close the coverage gap: the v1.214.2 quoted-angle fix (a `>` inside a
// tag attribute must not leak its tail into the text) had no test THROUGH the
// recruitee path, only in html-to-text itself. This exercises it end-to-end.
test('recruitee: a quoted ">" inside a tag attribute does not leak into the description (v1.214.2 path)', () => {
  const json = { offers: [{
    title: 'Engineer',
    careers_url: 'https://careers.acme.com/o/engineer',
    description: '<p>Pay <a title="salary > 100k" href="/x">details</a> here &amp; now.</p>',
  }] };
  const jobs = parseRecruiteeResponse(json, 'Acme');
  assert.equal(jobs[0].description, 'Pay details here & now.');
});

// ── Parent parity (#4190, #4414): demo filter, multi-location, drop rules ──
const loc = (offers) => parseRecruiteeResponse({ offers }, 'X').map((j) => j.location);

test('recruitee: drops Recruitee\'s own "(Sample)" postings, case-insensitively (#4190)', () => {
  const jobs = parseRecruiteeResponse({ offers: [
    { title: 'Senior Marketer (Sample)', careers_url: 'https://exampleco.recruitee.com/o/sample' },
    { title: 'senior marketer (sample)', careers_url: 'https://exampleco.recruitee.com/o/lowercase' },
    { title: 'Real Backend Engineer', careers_url: 'https://exampleco.recruitee.com/o/real' },
  ] }, 'ExampleCo');
  assert.deepEqual(jobs.map((j) => j.title), ['Real Backend Engineer']);
});

test('recruitee: bare word "sample" without the parenthesised tag survives', () => {
  const jobs = parseRecruiteeResponse({ offers: [
    { title: 'Sample Preparation Technician', careers_url: 'https://acme.recruitee.com/o/1' },
  ] }, 'Acme');
  assert.equal(jobs.length, 1);
});

test('recruitee: a sample-only tenant parses to zero jobs', () => {
  const jobs = parseRecruiteeResponse({ offers: [
    { title: 'Senior Marketer (Sample)', careers_url: 'https://deadtenant.recruitee.com/o/sample' },
  ] }, 'Dead Tenant');
  assert.equal(jobs.length, 0);
});

test('recruitee: locations[] with 2+ places beats the flat location field (#4414)', () => {
  assert.deepEqual(loc([
    {
      title: 'QA', careers_url: 'https://acmecorp.recruitee.com/o/qa',
      location: 'Zürich, Zürich, Switzerland',
      locations: [
        { name: 'Zürich, Switzerland', city: 'Zürich', country: 'Switzerland' },
        { name: 'remote in Germany', city: 'remote', country: 'Germany' },
      ],
    },
    { title: 'Single', careers_url: 'https://acmecorp.recruitee.com/o/single', location: 'Remote, EMEA', locations: [{ name: 'Remote, EMEA' }] },
    { title: 'Unusable', careers_url: 'https://acmecorp.recruitee.com/o/unusable', location: 'Berlin, Germany', locations: [{ city: 'Berlin' }, { name: 42 }] },
  ]), ['Zürich, Switzerland · remote in Germany', 'Remote, EMEA', 'Berlin, Germany']);
});

test('recruitee: joined location dedupes names; all-duplicate names fall back to the flat field', () => {
  assert.deepEqual(loc([
    { title: 'Dup', careers_url: 'https://x.recruitee.com/o/dup', locations: [{ name: 'Berlin, Germany' }, { name: 'Berlin, Germany' }, { name: 'Remote' }] },
    { title: 'Dup2', careers_url: 'https://x.recruitee.com/o/dup2', location: 'Berlin, Germany (HQ office)', locations: [{ name: 'Berlin, Germany' }, { name: 'Berlin, Germany' }] },
  ]), ['Berlin, Germany · Remote', 'Berlin, Germany (HQ office)']);
});

test('recruitee: country/city appended to a name only when not already a whole word of it', () => {
  assert.deepEqual(loc([
    { title: 'A', careers_url: 'https://x.recruitee.com/o/a', locations: [{ name: 'Berlin', country: 'Germany' }, { name: 'Paris', country: 'France' }] },
    { title: 'B', careers_url: 'https://x.recruitee.com/o/b', locations: [{ name: 'Zürich, Switzerland', country: 'Switzerland' }, { name: 'remote in Germany', country: 'Germany' }] },
    { title: 'C', careers_url: 'https://x.recruitee.com/o/c', locations: [{ name: 'Building A', city: 'Berlin', country: 'Germany' }, { name: 'Building B', city: 'Paris', country: 'France' }] },
    { title: 'D', careers_url: 'https://x.recruitee.com/o/d', locations: [{ name: 'Berlin Office', city: 'Berlin', country: 'Germany' }, { name: 'Paris HQ', city: 'Paris', country: 'France' }] },
    { title: 'E', careers_url: 'https://x.recruitee.com/o/e', locations: [{ name: 'Parisian HQ', city: 'Paris', country: 'France' }, { name: 'Örebro Office', city: 'Örebro', country: 'Sweden' }] },
  ]), [
    'Berlin, Germany · Paris, France',
    'Zürich, Switzerland · remote in Germany',
    'Building A, Berlin, Germany · Building B, Paris, France',
    'Berlin Office, Germany · Paris HQ, France',
    'Parisian HQ, Paris, France · Örebro Office, Sweden',
  ]);
});

test('recruitee: top-level remote flag appended once to a joined location', () => {
  const jobs = parseRecruiteeResponse({ offers: [
    { title: 'A', careers_url: 'https://x.recruitee.com/o/a', remote: true, locations: [{ name: 'Berlin, Germany' }, { name: 'Paris, France' }] },
    { title: 'B', careers_url: 'https://x.recruitee.com/o/b', remote: true, locations: [{ name: 'Zürich, Switzerland' }, { name: 'remote in Germany' }] },
    { title: 'C', careers_url: 'https://x.recruitee.com/o/c', remote: false, locations: [{ name: 'Berlin, Germany' }, { name: 'Paris, France' }] },
  ] }, 'X');
  assert.deepEqual(jobs.map((j) => j.location), [
    'Berlin, Germany · Paris, France · Remote',
    'Zürich, Switzerland · remote in Germany',
    'Berlin, Germany · Paris, France',
  ]);
  assert.deepEqual(jobs.map((j) => j.isRemote), [true, true, false]);
});

// Parent #10515: Recruitee states the work arrangement in three independent
// booleans (`remote`, `hybrid`, `on_site`). A single true flag names the
// workplace; missing or mixed flags do not imply one.
test('recruitee: workplace flags set workplaceType only when exactly one is true', () => {
  const parse = (flags) => parseRecruiteeResponse({ offers: [{
    title: 'Analyst', careers_url: 'https://acme.recruitee.com/o/analyst', city: 'Paris', ...flags,
  }] }, 'Acme')[0];
  const jobs = [parse({ hybrid: true }), parse({ on_site: true }), parse({ remote: true })];
  assert.deepEqual(jobs.map((j) => j.workplaceType), ['Hybrid', 'Onsite', 'Remote']);
  assert.deepEqual(jobs.map((j) => j.location), ['Paris', 'Paris', 'Paris, Remote']);
  for (const flags of [
    {}, { remote: false, hybrid: false, on_site: false }, { remote: 'false' },
    { remote: true, hybrid: true }, { hybrid: true, on_site: true }, { remote: true, on_site: true },
    { remote: true, hybrid: true, on_site: true },
  ]) {
    assert.equal(parse(flags).workplaceType, '', `flags ${JSON.stringify(flags)}`);
  }
});

test('recruitee: drops offers with no usable title (missing, blank, whitespace, non-string); trims the rest', () => {
  const jobs = parseRecruiteeResponse({ offers: [
    { title: '  Real Offer  ', careers_url: 'https://c.recruitee.com/o/real' },
    { careers_url: 'https://c.recruitee.com/o/no-title' },
    { title: '', careers_url: 'https://c.recruitee.com/o/blank' },
    { title: '   ', careers_url: 'https://c.recruitee.com/o/ws' },
    { title: 42, careers_url: 'https://c.recruitee.com/o/num' },
  ] }, 'C');
  assert.deepEqual(jobs.map((j) => j.title), ['Real Offer']);
});

test('recruitee: null/primitive offer entries are skipped without crashing the batch', () => {
  const jobs = parseRecruiteeResponse({ offers: [
    null,
    { title: 'Valid Before', careers_url: 'https://x.recruitee.com/o/before' },
    undefined, 'not an object', 42,
    { title: 'Valid After', careers_url: 'https://x.recruitee.com/o/after' },
  ] }, 'X');
  assert.deepEqual(jobs.map((j) => j.title), ['Valid Before', 'Valid After']);
});

test('recruitee: careers_url and url validated independently; dropped only when both fail', () => {
  const jobs = parseRecruiteeResponse({ offers: [
    { title: 'A', careers_url: 'http://x.recruitee.com/o/insecure', url: 'https://x.recruitee.com/o/fallback' },
    { title: 'B', careers_url: 'not a url', url: 'https://x.recruitee.com/o/fallback-2' },
    { title: 'C', careers_url: 'http://x.recruitee.com/o/insecure-2', url: 'not a url either' },
    { title: 'D', careers_url: 'https://careers.hostaway.com/o/senior-backend' },
  ] }, 'X');
  assert.deepEqual(jobs.map((j) => j.url), [
    'https://x.recruitee.com/o/fallback',
    'https://x.recruitee.com/o/fallback-2',
    'https://careers.hostaway.com/o/senior-backend',
  ]);
});

// ── Parent #7309: the posting's ATS-native listingIdentity ──────────────────
// The tenant label of the board's host plus the offer's integer id from the
// payload, never parsed out of a URL. It rides the rows; web-ui's scanner still
// dedups by URL key, so this completes the contract rather than changing a run.

test('recruiteeListingIdentity: a clean slug and a positive safe integer id form the identity', () => {
  assert.deepEqual(recruiteeListingIdentity('acme', 2796207), {
    ats_provider: 'recruitee',
    board_slug: 'acme',
    posting_id: '2796207',
  });
  assert.equal(Object.keys(recruiteeListingIdentity('acme', 7)).length, 3, 'exactly the three identity keys');
});

test('recruiteeListingIdentity: a non-integer, unsafe, non-positive id or an unclean slug gives none', () => {
  for (const id of ['7', 7.5, -7, 0, Number.MAX_SAFE_INTEGER + 1, null, undefined, NaN]) {
    assert.equal(recruiteeListingIdentity('acme', id), undefined, `id ${String(id)}`);
  }
  for (const slug of ['', ' acme', 'acme ', 'ac\nme', null, undefined, 42]) {
    assert.equal(recruiteeListingIdentity(slug, 7), undefined, `slug ${String(slug)}`);
  }
});

test('fetchRecruitee: rows carry recruitee/<host label>/<offer id>, whatever domain the offer URL is on', async () => {
  const jobs = await fetchRecruitee('https://acme.recruitee.com/api/offers/', {
    company: { name: 'Acme' },
    fetchImpl: jsonFetch({ offers: [
      { id: 2796207, title: 'Senior PM', careers_url: 'https://careers.acme.example/o/senior-pm' },
    ] }),
  });
  assert.equal(jobs.length, 1);
  assert.deepEqual(jobs[0].listingIdentity, { ats_provider: 'recruitee', board_slug: 'acme', posting_id: '2796207' });
  assert.equal(jobs[0].company, 'Acme');
});

test('fetchRecruitee: a non-positive or non-integer offer id keeps the row but leaves listingIdentity off', async () => {
  const jobs = await fetchRecruitee('https://acme.recruitee.com/api/offers/', {
    fetchImpl: jsonFetch({ offers: [
      { id: 0, title: 'Zero Id', careers_url: 'https://careers.acme.example/o/zero' },
      { id: '2796208', title: 'Text Id', careers_url: 'https://careers.acme.example/o/text' },
    ] }),
  });
  assert.equal(jobs.length, 2);
  assert.ok(jobs.every((j) => !('listingIdentity' in j)));
});

test('parseRecruiteeResponse: without a board slug no row carries a listingIdentity', () => {
  const jobs = parseRecruiteeResponse({ offers: [
    { id: 2796207, title: 'Senior PM', careers_url: 'https://acme.recruitee.com/o/senior-pm' },
  ] }, 'Acme');
  assert.equal(jobs.length, 1);
  assert.equal('listingIdentity' in jobs[0], false);
});

test('parseRecruiteeResponse: every language version of one offer carries the same listingIdentity', () => {
  const jobs = parseRecruiteeResponse({ offers: [{
    id: 42,
    title: 'QA Engineer (m/w/d)',
    careers_url: 'https://acme.recruitee.com/o/qa',
    translations: { en: { title: 'QA Engineer (m/f/d)' }, de: { title: 'QA Engineer (m/w/d)' } },
  }] }, 'Acme', { allLanguages: true, boardSlug: 'acme' });
  assert.equal(jobs.length, 2);
  assert.notEqual(jobs[0].url, jobs[1].url);
  assert.deepEqual(jobs[0].listingIdentity, { ats_provider: 'recruitee', board_slug: 'acme', posting_id: '42' });
  assert.deepEqual(jobs[1].listingIdentity, jobs[0].listingIdentity);
});

// ── Single-location flat `location` folds city, country and Remote (R1, parent #7495) ──

// Live Recruitee boards set flat `location` to a localized work-mode label
// ("Remote job", "Homeoffice", "Poste à distance", "Werken op afstand") on
// remote roles while keeping the city and country in top-level fields. The
// old single-place fallback returned a set `location` as-is with only the
// country appended — the city was dropped whenever `location` was set, and
// Remote was dropped whenever any location existed.
test('recruitee: a single-location offer folds city, country and Remote onto the flat location (#7495)', () => {
  const jobs = parseRecruiteeResponse({ offers: [
    { title: 'Remote EN', careers_url: 'https://x.recruitee.com/o/remote-en', location: 'Remote job', city: 'London', country: 'United Kingdom', remote: true, locations: [{ name: 'London', city: 'London', country: 'United Kingdom' }] },
    { title: 'Remote DE', careers_url: 'https://x.recruitee.com/o/remote-de', location: 'Homeoffice', city: 'Hamburg', country: 'Deutschland', remote: true, locations: [{ name: 'Hamburg', city: 'Hamburg', country: 'Deutschland' }] },
    { title: 'Remote FR', careers_url: 'https://x.recruitee.com/o/remote-fr', location: 'Poste à distance', city: 'Lyon', country: 'France', remote: true },
    { title: 'Remote City Loc', careers_url: 'https://x.recruitee.com/o/remote-city', location: 'Berlin, Germany', city: 'Berlin', country: 'Germany', remote: true },
  ] }, 'X');
  const byTitle = Object.fromEntries(jobs.map((j) => [j.title, j.location]));
  assert.equal(byTitle['Remote EN'], 'Remote job, London, United Kingdom', 'the city survives a set flat location');
  assert.equal(byTitle['Remote DE'], 'Homeoffice, Hamburg, Deutschland, Remote');
  assert.equal(byTitle['Remote FR'], 'Poste à distance, Lyon, France, Remote');
  assert.equal(byTitle['Remote City Loc'], 'Berlin, Germany, Remote');
});

test('recruitee: Remote is not duplicated when a part already names it; whole-word city/country dedup holds', () => {
  const jobs = parseRecruiteeResponse({ offers: [
    { title: 'Remote In City', careers_url: 'https://x.recruitee.com/o/remote-in-city', location: 'Werken op afstand', city: 'Bruges / Remote', country: 'België', remote: true },
    { title: 'Remote No Flat', careers_url: 'https://x.recruitee.com/o/remote-no-flat', city: 'Bruges / Remote', country: 'België', remote: true },
    { title: 'Near-miss City', careers_url: 'https://x.recruitee.com/o/near-miss-flat', location: 'Parisian HQ', city: 'Paris', country: 'France' },
    { title: 'Accented City', careers_url: 'https://x.recruitee.com/o/accented-flat', location: 'Örebro Office', city: 'Örebro', country: 'Sweden' },
    { title: 'City State', careers_url: 'https://x.recruitee.com/o/city-state', location: 'Remote job', city: 'Singapore', country: 'Singapore', remote: true },
    { title: 'Non-string Fields', careers_url: 'https://x.recruitee.com/o/non-string-fields', location: 'Berlin', city: 42, country: null, remote: false },
  ] }, 'X');
  const byTitle = Object.fromEntries(jobs.map((j) => [j.title, j.location]));
  assert.equal(byTitle['Remote In City'], 'Werken op afstand, Bruges / Remote, België');
  assert.equal(byTitle['Remote No Flat'], 'Bruges / Remote, België');
  assert.equal(byTitle['Near-miss City'], 'Parisian HQ, Paris, France', '"Parisian" is not the whole word "Paris" — the city appends');
  assert.equal(byTitle['Accented City'], 'Örebro Office, Sweden', 'the accented city is already a whole word of the name');
  assert.equal(byTitle['City State'], 'Remote job, Singapore');
  assert.equal(byTitle['Non-string Fields'], 'Berlin', 'non-string city/country fields are ignored');
});
