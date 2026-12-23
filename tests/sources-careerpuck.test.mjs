/**
 * CareerPuck source — CI-isolated tests (fake fetchImpl, no network).
 *
 * Ported from the parent's tests/providers/careerpuck.test.mjs (career-ops
 * #7126) onto the web-ui source contract: a per-company ATS auto-detected from
 * `https://app.careerpuck.com/job-board/<permalink>` (or an explicit
 * `provider: careerpuck`), one public JSON board read, no pagination.
 *
 * Two layers are pinned:
 *   - the parent-shaped parse helpers (`parseCareerPuckBoard` and friends) —
 *     the cases the parent's suite locks verbatim;
 *   - the normalized scan row the scanner consumes (`fetchCareerPuck`), whose
 *     workplaceType is capitalized and whose date is ISO.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  meta,
  boardPermalinkOf,
  resolvePermalink,
  careerpuckApiUrl,
  assertCareerPuckUrl,
  permalinkOfEndpoint,
  postingUrl,
  descriptionText,
  parseCareerPuckJob,
  parseCareerPuckBoard,
  fetchCareerPuck,
} from '../server/lib/sources/careerpuck.mjs';
import { careerpuckAdapter } from '../server/lib/portals/adapters/careerpuck.mjs';

const BOARD_URL = 'https://app.careerpuck.com/job-board/acmeco';
const API_URL = 'https://api.careerpuck.com/v1/public/job-boards/acmeco';
const ENTRY = { name: 'Acme', careers_url: BOARD_URL };

// The entity style the live API sends: content is entity-escaped HTML whose
// punctuation is written as named references too (&semi;, &comma;, &lpar;).
const CONTENT = '&lt;h3&gt;What You&amp;apos&semi;ll Do&lt;&sol;h3&gt;&lt;p data-pm-slice&equals;&quot;1 1 &lbrack;&rbrack;&quot;&gt;'
  + 'Lead &lpar;PSC&rpar; work at Acme&amp;&num;x2019&semi;s team&comma; &amp;amp&semi; more&period;&lt;&sol;p&gt;'
  + '&lt;ul&gt;&lt;li&gt;Build things&lt;&sol;li&gt;&lt;li&gt;R&amp;D &#x25cf; 100&percnt;&lt;&sol;li&gt;&lt;&sol;ul&gt;';

const row = (id, extra = {}) => ({
  permalink: `pm${id}`,
  status: 'public',
  formType: 'third-party',
  atsSourcePlatform: 'icims-api',
  atsSourceId: `2026-${id}`,
  requisitionId: null,
  title: `Engineer ${id}`,
  content: CONTENT,
  location: 'Durham, North Carolina, United States',
  workType: 'Regular',
  workplaceType: 'remote',
  language: 'english',
  publicUrl: `${BOARD_URL}/job/2026-${id}`,
  applyUrl: `https://careers-acme.icims.com/jobs/${id}/job`,
  postedAt: '2026-11-15T15:07:44.691Z',
  ...extra,
});

const envelope = (rows) => ({
  jobs: rows,
  employerProfile: { permalink: 'acmeco', name: 'Acme Corporation' },
  departments: [],
  offices: [],
  permalink: 'acmeco',
});

/** A fake fetchImpl answering by URL; an Error item is thrown. Records every call. */
function routedFetch(routes) {
  const calls = [];
  const served = new Map();
  const fetchImpl = async (url, opts = {}) => {
    calls.push({ url, opts });
    const list = routes[url];
    if (!list) throw new Error(`unexpected request ${url}`);
    const i = served.get(url) ?? 0;
    served.set(url, i + 1);
    const answer = list[Math.min(i, list.length - 1)];
    if (answer instanceof Error) throw answer;
    return {
      ok: true,
      status: 200,
      headers: { get: () => null },
      json: async () => answer,
      text: async () => JSON.stringify(answer),
    };
  };
  return { calls, fetchImpl };
}

// A no-sleep retry budget: the tests must not wait out the backoff.
const noSleep = { sleep: async () => {} };

test('meta: value/label/region', () => {
  assert.deepEqual(meta, { value: 'careerpuck', label: 'CareerPuck', region: 'en' });
});

// ---------------------------------------------------------------------------
// Board detection — boardPermalinkOf / resolvePermalink / adapter
// ---------------------------------------------------------------------------

test('boardPermalinkOf: claims the board and any path under it', () => {
  for (const raw of [
    BOARD_URL,
    `${BOARD_URL}/`,
    `${BOARD_URL}/job/2026-1`,
    `${BOARD_URL}?department=Sales#top`,
    'https://APP.careerpuck.com/job-board/acmeco',
    'https://app.careerpuck.com:8443/job-board/acmeco',
  ]) {
    assert.equal(boardPermalinkOf(raw), 'acmeco', raw);
  }
  assert.equal(boardPermalinkOf('https://app.careerpuck.com/job-board/Acme_Co-2'), 'Acme_Co-2', 'permalink kept as written');
});

test('boardPermalinkOf: 17 non-matches return null and never throw', () => {
  for (const raw of [
    'http://app.careerpuck.com/job-board/acmeco', // non-HTTPS
    'https://app.careerpuck.com.evil.example/job-board/acmeco', // look-alike suffix
    'https://evilapp.careerpuck.com/job-board/acmeco', // look-alike subdomain
    'https://careerpuck.com/job-board/acmeco', // apex host
    'https://api.careerpuck.com/v1/public/job-boards/acmeco', // the API host itself
    'https://app.careerpuck.com/', // app root, no board
    'https://app.careerpuck.com/job-board/', // empty permalink
    'https://app.careerpuck.com/job-board/-acme', // leading hyphen
    'https://app.careerpuck.com/job-board/ac%2Fme', // escaped slash
    'https://app.careerpuck.com/job-board/..', // dot segment
    'https://app.careerpuck.com/other/acmeco', // not a job board
    'https://careers.example.com/jobs', // branded careers page
    'not a url',
    null,
    42,
    {},
  ]) {
    assert.equal(boardPermalinkOf(raw), null, JSON.stringify(raw));
  }
  assert.equal(boardPermalinkOf(undefined), null);
});

test('resolvePermalink: api first, then careers_url; unusable values fall through', () => {
  assert.equal(resolvePermalink(ENTRY), 'acmeco');
  assert.equal(resolvePermalink({ api: BOARD_URL }), 'acmeco');
  assert.equal(resolvePermalink({ careers_url: 'https://careers.example.com/', api: BOARD_URL }), 'acmeco');
  assert.equal(resolvePermalink({ careers_url: 'https://careers.example.com/' }), null);
  assert.equal(resolvePermalink(null), null);
  assert.equal(resolvePermalink(undefined), null);
});

test('adapter: matches the board URL, a posting link, the api field and provider: careerpuck', () => {
  assert.equal(careerpuckAdapter.id, 'careerpuck');
  assert.equal(careerpuckAdapter.label, 'CareerPuck');
  assert.equal(careerpuckAdapter.matches(ENTRY), true);
  assert.equal(careerpuckAdapter.matches({ careers_url: `${BOARD_URL}/job/2026-1` }), true);
  assert.equal(careerpuckAdapter.matches({ api: BOARD_URL }), true);
  assert.equal(careerpuckAdapter.matches({ provider: 'careerpuck', name: 'Acme' }), true);
  for (const entry of [
    { careers_url: 'https://careers.example.com/jobs' },
    { careers_url: 'https://app.careerpuck.com/' },
    { careers_url: 'http://app.careerpuck.com/job-board/acmeco' },
    {},
    null,
  ]) {
    assert.equal(careerpuckAdapter.matches(entry), false, JSON.stringify(entry));
  }
});

test('adapter.buildEndpoint: the public API URL for a board, else null — never throws', () => {
  assert.equal(careerpuckAdapter.buildEndpoint(ENTRY), API_URL);
  assert.equal(careerpuckAdapter.buildEndpoint({ api: BOARD_URL }), API_URL);
  assert.equal(
    careerpuckAdapter.buildEndpoint({ careers_url: 'https://app.careerpuck.com:9999/job-board/acmeco/job/2026-1?x=1' }),
    API_URL,
    'port, path, query and fragment never reach the endpoint',
  );
  for (const entry of [
    { careers_url: 'https://careers.example.com/jobs' },
    { careers_url: 'https://app.careerpuck.com/' },
    { careers_url: 'http://app.careerpuck.com/job-board/acmeco' },
    {},
    null,
    undefined,
  ]) {
    assert.equal(careerpuckAdapter.buildEndpoint(entry), null, JSON.stringify(entry));
  }
  assert.equal(careerpuckAdapter.fetch, fetchCareerPuck, 'the adapter fetches through the source');
});

test('careerpuckApiUrl: the fixed public origin; the permalink is percent-encoded', () => {
  assert.equal(careerpuckApiUrl('acmeco'), API_URL);
  assert.equal(
    careerpuckApiUrl('Acme_Co-2'),
    'https://api.careerpuck.com/v1/public/job-boards/Acme_Co-2',
  );
});

test('assertCareerPuckUrl: https + exactly api.careerpuck.com + default port', () => {
  assert.equal(assertCareerPuckUrl(API_URL), API_URL);
  assert.throws(() => assertCareerPuckUrl('http://api.careerpuck.com/v1/public/job-boards/acmeco'), /HTTPS/);
  assert.throws(() => assertCareerPuckUrl('https://api.careerpuck.com.evil.example/v1/public/job-boards/acmeco'), /untrusted hostname/);
  assert.throws(() => assertCareerPuckUrl('https://app.careerpuck.com/v1/public/job-boards/acmeco'), /untrusted hostname/);
  assert.throws(() => assertCareerPuckUrl('https://api.careerpuck.com:8443/v1/public/job-boards/acmeco'), /port/);
  assert.throws(() => assertCareerPuckUrl('not a url'), /invalid URL/);
});

test('permalinkOfEndpoint: only the documented public job-boards path on the API host', () => {
  assert.equal(permalinkOfEndpoint(API_URL), 'acmeco');
  assert.equal(permalinkOfEndpoint(careerpuckApiUrl('Acme_Co-2')), 'Acme_Co-2', 'permalink kept as written');
  assert.equal(
    permalinkOfEndpoint('https://API.careerpuck.com/v1/public/job-boards/acmeco'),
    'acmeco',
    'a differently-cased host is the same host',
  );
  for (const endpoint of [
    'https://api.careerpuck.com/v1/employers/job-boards/acmeco', // the authenticated route
    'https://api.careerpuck.com/v1/public/job-boards/', // empty permalink
    'https://api.careerpuck.com/v1/public/job-boards/-acme', // leading hyphen
    'https://api.careerpuck.com/v1/public/job-boards/acmeco/jobs', // a path under the board
    'https://api.careerpuck.com.evil.example/v1/public/job-boards/acmeco', // look-alike host
    'https://app.careerpuck.com/v1/public/job-boards/acmeco', // the board app host
    'http://api.careerpuck.com/v1/public/job-boards/acmeco', // non-HTTPS
    'not a url',
    '',
    null,
    42,
  ]) {
    assert.equal(permalinkOfEndpoint(endpoint), null, JSON.stringify(endpoint));
  }
});

// ---------------------------------------------------------------------------
// Description + posting URL
// ---------------------------------------------------------------------------

test('descriptionText: decodes escaped HTML and punctuation entities, leaves no markup', () => {
  assert.equal(
    descriptionText(CONTENT),
    "What You'll Do Lead (PSC) work at Acme’s team, & more. Build things R&D ● 100%",
  );
  const leaked = descriptionText('&lt;script&gt;alert&lpar;1&rpar;&lt;&sol;script&gt;&lt;b&gt;ok&lt;&sol;b&gt;');
  assert.doesNotMatch(leaked, /[<>]/);
  assert.equal(descriptionText(null), '');
  assert.equal(descriptionText(42), '');
  assert.equal(descriptionText(''), '');
});

test('postingUrl: the employer https applyUrl wins; a careerpuck publicUrl is the fallback', () => {
  for (const [r, want, label] of [
    [{ applyUrl: 'https://jobs.acme.example/1', publicUrl: `${BOARD_URL}/job/1` }, 'https://jobs.acme.example/1', 'applyUrl over publicUrl'],
    [{ applyUrl: null, publicUrl: `${BOARD_URL}/job/1` }, `${BOARD_URL}/job/1`, 'publicUrl when applyUrl is missing'],
    [{ applyUrl: 'http://jobs.acme.example/1', publicUrl: `${BOARD_URL}/job/1` }, `${BOARD_URL}/job/1`, 'publicUrl when applyUrl is not https'],
    [{ applyUrl: 'not a url', publicUrl: `${BOARD_URL}/job/1` }, `${BOARD_URL}/job/1`, 'publicUrl when applyUrl is malformed'],
    [{ applyUrl: 'https://jobs.acme.example/1', publicUrl: null }, 'https://jobs.acme.example/1', 'applyUrl when publicUrl is missing'],
    [{ applyUrl: null, publicUrl: 'https://evil.example/job-board/acmeco/job/1' }, null, 'null when only a foreign publicUrl is left'],
    [{}, null, 'null for a row with neither'],
    [{ applyUrl: 'javascript:alert(1)', publicUrl: null }, null, 'never a script URL'],
  ]) {
    assert.equal(postingUrl(r), want, label);
  }
});

// ---------------------------------------------------------------------------
// Board parsing (parent-shaped rows)
// ---------------------------------------------------------------------------

test('parseCareerPuckBoard: keeps public titled rows with a usable URL, dedups by URL, maps fields', () => {
  const jobs = parseCareerPuckBoard(envelope([
    row('1'),
    row('2', { postedAt: null, location: null, workplaceType: null, content: '', requisitionId: 'REQ-77' }),
    row('3', { status: 'draft' }),
    row('4', { status: 'closed' }),
    row('5', { title: '   ' }),
    row('6', { publicUrl: null, applyUrl: null }),
    row('7', { publicUrl: 'https://evil.example/job-board/acmeco/job/7', applyUrl: null }),
    row('8', { publicUrl: 'http://app.careerpuck.com/job-board/acmeco/job/8', applyUrl: 'javascript:alert(1)' }),
    row('9', { title: '  R&D   Lead  ' }),
    row('1'),
    null,
    'junk',
    42,
  ]), 'Acme', 'acmeco');

  assert.equal(jobs.length, 3, JSON.stringify(jobs.map((j) => j.url)));
  const byTitle = Object.fromEntries(jobs.map((j) => [j.title, j]));

  const j1 = byTitle['Engineer 1'];
  assert.equal(j1.url, 'https://careers-acme.icims.com/jobs/1/job');
  assert.equal(j1.language, 'english');
  assert.equal(j1.company, 'Acme');
  assert.equal(j1.location, 'Durham, North Carolina, United States');
  assert.equal(j1.workplaceType, 'remote');
  assert.equal(j1.postedAt, Date.parse('2026-11-15T15:07:44.691Z'));
  assert.match(j1.description, /^What You'll Do/);
  assert.deepEqual(j1.listingIdentity, { ats_provider: 'careerpuck', board_slug: 'acmeco', posting_id: 'pm1' });
  assert.equal('requisitionId' in j1, false, 'never invents a requisitionId from the ATS source id');

  const j2 = byTitle['Engineer 2'];
  assert.equal('postedAt' in j2, false);
  assert.equal('workplaceType' in j2, false);
  assert.equal('description' in j2, false);
  assert.equal(j2.location, '');
  assert.equal(j2.requisitionId, 'REQ-77');

  assert.ok(byTitle['R&D Lead'], 'title whitespace collapsed, plain text kept as sent');
  assert.ok(!jobs.some((j) => /evil\.example|^http:|javascript:/.test(j.url)), 'no foreign/non-https/script URL leaks in');
});

test('parseCareerPuckBoard: listingIdentity omitted for an empty, padded or control-character permalink', () => {
  const [a, b, c] = parseCareerPuckBoard(envelope([
    row('1', { permalink: '' }),
    row('2', { permalink: ' padded ' }),
    row('3', { permalink: 'bad\u0007id' }),
  ]), 'Acme', 'acmeco');
  assert.equal('listingIdentity' in a, false);
  assert.equal('listingIdentity' in b, false);
  assert.equal('listingIdentity' in c, false);
});

test('parseCareerPuckBoard: company falls back to employerProfile.name', () => {
  const jobs = parseCareerPuckBoard(envelope([row('1')]), '', 'acmeco');
  assert.equal(jobs[0].company, 'Acme Corporation');
});

test('parseCareerPuckJob: maps a public row and rejects null', () => {
  assert.ok(parseCareerPuckJob(row('1', { status: 'public' }), 'Acme', 'acmeco'));
  assert.equal(parseCareerPuckJob(null, 'Acme', 'acmeco'), null);
});

test('parseCareerPuckBoard: [] for a present, empty jobs array', () => {
  assert.deepEqual(parseCareerPuckBoard(envelope([]), 'Acme', 'acmeco'), []);
});

test('parseCareerPuckBoard: a wrong-shape 200 throws descriptively instead of reading as empty', () => {
  for (const body of [
    {},
    { jobs: null },
    { jobs: {} },
    { jobs: 'x' },
    { results: [] },
    [],
    null,
    '',
    42,
    '<html>',
  ]) {
    assert.throws(
      () => parseCareerPuckBoard(body, 'Acme', 'acmeco'),
      /careerpuck: unexpected response/,
      JSON.stringify(body),
    );
  }
  assert.throws(
    () => parseCareerPuckBoard({ error: 'x', total: 1 }, 'Acme', 'acmeco'),
    /\[error, total\]/,
    'the error names the keys it got',
  );
});

// ---------------------------------------------------------------------------
// fetchCareerPuck — the host guard, one request, failure semantics
// ---------------------------------------------------------------------------

test('fetchCareerPuck: rejects a non-board entry before any request', async () => {
  for (const entry of [
    { name: 'Acme', careers_url: 'https://careers.example.com/jobs' },
    { name: 'Acme', careers_url: 'https://app.careerpuck.com/' },
    { name: 'Acme', careers_url: 'http://app.careerpuck.com/job-board/acmeco' },
    { name: 'Acme' },
  ]) {
    const { calls, fetchImpl } = routedFetch({});
    const endpoint = careerpuckAdapter.buildEndpoint(entry) ?? '';
    await assert.rejects(
      () => fetchCareerPuck(endpoint, { fetchImpl, company: entry, ...noSleep }),
      /no app\.careerpuck\.com\/job-board/,
      entry.careers_url ?? 'an entry with no URL',
    );
    assert.equal(calls.length, 0, 'the guard runs before any request');
  }
});

test('fetchCareerPuck: a hand-built endpoint cannot move the request off the public board route', async () => {
  // A foreign host or the authenticated /employers/ route in the endpoint
  // argument is ignored: the request is re-derived from the entry's board and
  // lands on the canonical public URL.
  for (const endpoint of [
    'https://api.careerpuck.com.evil.example/v1/public/job-boards/acmeco',
    'https://api.careerpuck.com/v1/employers/job-boards/acmeco',
    'http://api.careerpuck.com/v1/public/job-boards/acmeco',
    'not a url',
  ]) {
    const { calls, fetchImpl } = routedFetch({ [API_URL]: [envelope([row('1')])] });
    const jobs = await fetchCareerPuck(endpoint, { fetchImpl, company: ENTRY, ...noSleep });
    assert.equal(jobs.length, 1, endpoint);
    assert.deepEqual(calls.map((c) => c.url), [API_URL], endpoint);
  }
  // With no usable board anywhere there is nothing to fall back to: refuse
  // before any request rather than inventing a URL.
  const { calls, fetchImpl } = routedFetch({});
  await assert.rejects(
    () => fetchCareerPuck('https://api.careerpuck.com/v1/employers/job-boards/acmeco', {
      fetchImpl,
      company: { name: 'Acme', careers_url: 'https://careers.example.com/jobs' },
      ...noSleep,
    }),
    /no app\.careerpuck\.com\/job-board/,
  );
  assert.equal(calls.length, 0, 'no request without a board');
});

test('fetchCareerPuck: exactly one request to the public board endpoint, redirect refused, no /employers/', async () => {
  const { calls, fetchImpl } = routedFetch({ [API_URL]: [envelope([row('1'), row('2')])] });
  const entry = { name: 'Acme', careers_url: 'https://app.careerpuck.com:9999/job-board/acmeco/job/2026-1?x=1' };
  const jobs = await fetchCareerPuck(careerpuckAdapter.buildEndpoint(entry), { fetchImpl, company: entry, ...noSleep });

  assert.equal(jobs.length, 2);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, API_URL);
  assert.equal(calls[0].opts.redirect, 'error');
  assert.ok(!calls.some((c) => /\/employers\//.test(c.url)), 'never the authenticated employer routes');
});

test('fetchCareerPuck: normalizes to the web-ui scan row (capitalized workplaceType, ISO date)', async () => {
  const { fetchImpl } = routedFetch({
    [API_URL]: [envelope([row('1'), row('2', { postedAt: null, workplaceType: null, content: '' })])],
  });
  const jobs = await fetchCareerPuck(API_URL, { fetchImpl, company: ENTRY, ...noSleep });
  const j1 = jobs[0];
  assert.equal(j1.id, 'careerpuck-https://careers-acme.icims.com/jobs/1/job');
  assert.equal(j1.title, 'Engineer 1');
  assert.equal(j1.company, 'Acme');
  assert.equal(j1.url, 'https://careers-acme.icims.com/jobs/1/job');
  assert.equal(j1.salary, '');
  assert.equal(j1.location, 'Durham, North Carolina, United States');
  assert.equal(j1.isRemote, true);
  assert.equal(j1.workplaceType, 'Remote');
  assert.equal(j1.relocates, false);
  assert.equal(j1.date, '2026-11-15T15:07:44.691Z');
  assert.match(j1.description, /^What You'll Do/);
  assert.equal(j1.source, 'careerpuck');
  assert.equal(j1.language, 'english');
  assert.deepEqual(j1.listingIdentity, { ats_provider: 'careerpuck', board_slug: 'acmeco', posting_id: 'pm1' });

  const j2 = jobs[1];
  assert.equal(j2.workplaceType, '', 'an absent workplaceType is an empty string, not a guess');
  assert.equal(j2.isRemote, false);
  assert.equal(j2.date, '');
  assert.equal('description' in j2, false);
});

test('fetchCareerPuck: an unknown board answers 404 by name, without retrying', async () => {
  const notFound = Object.assign(new Error('Not Found'), { status: 404 });
  const { calls, fetchImpl } = routedFetch({ [API_URL]: [notFound] });
  let err = null;
  try { await fetchCareerPuck(API_URL, { fetchImpl, company: ENTRY, ...noSleep }); } catch (e) { err = e; }
  assert.equal(err?.status, 404);
  assert.match(err.message, /board "acmeco" answered 404/);
  assert.equal(calls.length, 1, 'a 404 is not retried');
});

test('fetchCareerPuck: a 500 after retries throws rather than reading as an empty board', async () => {
  const dead = Object.assign(new Error('Internal Server Error'), { status: 500 });
  const { calls, fetchImpl } = routedFetch({ [API_URL]: [dead, dead, dead] });
  let err = null;
  try { await fetchCareerPuck(API_URL, { fetchImpl, company: ENTRY, ...noSleep }); } catch (e) { err = e; }
  assert.equal(err?.status, 500);
  assert.equal(calls.length, 3, 'the shared retry budget is spent, then the failure surfaces');
});

test('fetchCareerPuck: retries a transient 503', async () => {
  const unavailable = Object.assign(new Error('Service Unavailable'), { status: 503 });
  const { calls, fetchImpl } = routedFetch({ [API_URL]: [unavailable, envelope([row('1')])] });
  const jobs = await fetchCareerPuck(API_URL, { fetchImpl, company: ENTRY, ...noSleep });
  assert.equal(jobs.length, 1);
  assert.equal(calls.length, 2);
});

test('fetchCareerPuck: a broken envelope throws; a live empty board reads as []', async () => {
  const broken = routedFetch({ [API_URL]: [{ message: 'maintenance' }] });
  await assert.rejects(
    () => fetchCareerPuck(API_URL, { fetchImpl: broken.fetchImpl, company: ENTRY, ...noSleep }),
    /unexpected response/,
  );
  const empty = routedFetch({ [API_URL]: [envelope([])] });
  assert.deepEqual(
    await fetchCareerPuck(API_URL, { fetchImpl: empty.fetchImpl, company: ENTRY, ...noSleep }),
    [],
  );
});
