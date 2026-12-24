/**
 * joinup.ch source + adapter — CI-isolated tests (fake fetchImpl, no network,
 * no parent-project dependency). Parent career-ops `providers/joinup.mjs`
 * parity (#8273): /browse/jobs answers 404, so the source now reads the /jobs
 * page and its React Server Components payload (`self.__next_f.push` script
 * chunks, `"pages":[[ {job}, ... ]]`). The parser must FAIL CLOSED on a missing
 * or unparseable payload, and on a malformed payload chunk — a silent zero
 * would look like an empty board and quietly drop the source from every scan.
 * Also covers hostname-anchored detection, redirect:'error', the ISO/epoch
 * `publishedAt` handling, the uuid/title filter, and the first-page-only
 * truncation mark.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  toEpochMs,
  normalizeJoinupHit,
  parseJoinupHtml,
  assertJoinupUrl,
  fetchJoinup,
  BROWSE_URL,
  JOINUP_HOST_RE,
  meta,
} from '../server/lib/sources/joinup.mjs';
import { joinupAdapter } from '../server/lib/portals/adapters/joinup.mjs';

// --- fixtures ---------------------------------------------------------------

// Build a /jobs page the way Next writes it: the flight text is cut into
// chunks and each chunk is one JSON string literal inside a self.__next_f.push
// call. A job object can straddle two chunks.
const flightPage = (jobs, cut = 90) => {
  const flight = `1f:["$","$L29",null,{"state":{"queries":[{"state":{"data":{"json":{"pages":[${JSON.stringify(jobs)}],"pageParams":[null]}}}}]}}]\n`;
  const chunks = [];
  for (let i = 0; i < flight.length; i += cut) chunks.push(flight.slice(i, i + cut));
  return `<html><body>${chunks.map((c) => `<script>self.__next_f.push([1,${JSON.stringify(c)}])</script>`).join('')}</body></html>`;
};

const ID = '2a141dbd-5b9a-4aec-8a9f-e34d5089b24d';
const job = {
  id: ID,
  title: 'Head of "Finance" [CH]',
  locationLabel: 'Zurich, Switzerland',
  workMode: 'hybrid',
  publishedAt: '2026-01-02T10:00:00.000Z',
  company: 'Acme',
  startupSlug: 'acme',
};

// Rows the filter must drop: a non-uuid id, a blank title, non-objects.
const invalidRows = [
  { id: 'not-a-uuid', title: 'Spoofed', company: 'X' },
  { id: '60da212f-6a83-4ac9-bf3c-2277e7327a99', title: '  ', company: 'Y' },
  7,
  null,
];

// A Response-like fake that records what fetchText passed through.
function fakeFetch(body, capture) {
  return async (url, opts) => {
    if (capture) { capture.url = url; capture.opts = opts; }
    return { ok: true, status: 200, text: async () => body };
  };
}

// ---------------------------------------------------------------------------
// meta + adapter surface: host-detected, host-pinned, /jobs endpoint
// ---------------------------------------------------------------------------

test('meta: id/label/region + BROWSE_URL on /jobs + adapter.id', () => {
  assert.equal(meta.value, 'joinup');
  assert.equal(meta.label, 'JOINUP');
  assert.equal(meta.region, 'en');
  assert.equal(BROWSE_URL, 'https://joinup.ch/jobs');
  assert.equal(joinupAdapter.id, 'joinup');
  assert.equal(joinupAdapter.label, 'JOINUP');
  assert.equal(joinupAdapter.fetch, fetchJoinup);
});

test('adapter: matches a joinup.ch careers_url; buildEndpoint returns the /jobs page', () => {
  assert.ok(joinupAdapter.matches({ careers_url: 'https://joinup.ch/jobs' }));
  assert.ok(joinupAdapter.matches({ careers_url: 'https://joinup.ch/browse/jobs' })); // legacy path — host still matches
  assert.ok(joinupAdapter.matches({ careers_url: 'https://www.joinup.ch/anything' })); // subdomain
  assert.equal(joinupAdapter.buildEndpoint({ careers_url: 'https://joinup.ch/jobs' }), BROWSE_URL);
});

test('adapter: rejects path-spoofed / off-host / empty (SSRF), buildEndpoint → null', () => {
  assert.equal(joinupAdapter.matches({ careers_url: 'https://evil.example/joinup.ch' }), false);
  assert.equal(joinupAdapter.matches({ careers_url: 'https://notjoinup.ch/jobs' }), false);
  assert.equal(joinupAdapter.matches({ careers_url: 'https://example.com/jobs' }), false);
  assert.equal(joinupAdapter.matches({}), false);
  assert.equal(joinupAdapter.matches(null), false);
  assert.equal(joinupAdapter.buildEndpoint({ careers_url: 'https://example.com/jobs' }), null);
});

// ---------------------------------------------------------------------------
// toEpochMs — ISO strings, Unix seconds, ms, and "missing" (non-positive) values
// ---------------------------------------------------------------------------

test('toEpochMs: ISO string, seconds, ms, and non-positive/unparseable → null', () => {
  assert.equal(toEpochMs('2026-01-02'), Date.parse('2026-01-02'));
  assert.equal(toEpochMs(1_735_776_000), 1_735_776_000 * 1000); // Unix seconds → ms
  assert.equal(toEpochMs(1_735_776_000_000), 1_735_776_000_000); // already ms
  assert.equal(toEpochMs(0), null);
  assert.equal(toEpochMs(-5), null);
  assert.equal(toEpochMs(''), null);
  assert.equal(toEpochMs(null), null);
  assert.equal(toEpochMs(undefined), null);
  assert.equal(toEpochMs('not a date'), null);
});

// ---------------------------------------------------------------------------
// normalizeJoinupHit — /jobs payload mapping + uuid/title filter
// ---------------------------------------------------------------------------

test('normalizeJoinupHit: maps a /jobs payload job into the web-ui shape', () => {
  const n = normalizeJoinupHit(job, 'Fallback');
  assert.ok(n);
  assert.equal(n.id, `joinup-${ID}`);
  assert.equal(n.title, 'Head of "Finance" [CH]');
  assert.equal(n.company, 'Acme');
  assert.equal(n.url, `https://joinup.ch/jobs/${ID}`);
  assert.equal(n.location, 'Zurich, Switzerland');
  assert.equal(n.salary, '');
  assert.equal(n.snippet, '');
  assert.equal(n.isRemote, false);
  assert.equal(n.workplaceType, '');
  assert.equal(n.relocates, false);
  assert.equal(n.source, 'joinup');
  assert.equal(n.date, new Date(Date.parse('2026-01-02T10:00:00.000Z')).toISOString());
});

test('normalizeJoinupHit: company falls back to the entry name', () => {
  assert.equal(normalizeJoinupHit({ ...job, company: '' }, 'EntryCo').company, 'EntryCo');
  assert.equal(normalizeJoinupHit({ ...job, company: '' }).company, '');
});

test('normalizeJoinupHit: drops rows without a valid uuid id or a non-empty title', () => {
  assert.equal(normalizeJoinupHit({ ...job, id: 'not-a-uuid' }), null);
  assert.equal(normalizeJoinupHit({ ...job, title: '   ' }), null);
  assert.equal(normalizeJoinupHit(null), null);
});

test('normalizeJoinupHit: a job without publishedAt yields date ""', () => {
  assert.equal(normalizeJoinupHit({ ...job, publishedAt: '' }).date, '');
});

test('normalizeJoinupHit: a missing locationLabel yields location ""', () => {
  assert.equal(normalizeJoinupHit({ ...job, locationLabel: undefined }).location, '');
});

// ---------------------------------------------------------------------------
// parseJoinupHtml — RSC payload extraction, filtering, dedupe, truncation,
// fail-closed on a missing/broken payload
// ---------------------------------------------------------------------------

test('parseJoinupHtml: extracts + maps payload jobs, drops invalid rows', () => {
  const jobs = parseJoinupHtml(flightPage([job, ...invalidRows]), { company: { name: 'JOINUP' } });
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].url, `https://joinup.ch/jobs/${ID}`);
  assert.equal(jobs[0].company, 'Acme');
  assert.equal(jobs[0].title, 'Head of "Finance" [CH]');
});

test('parseJoinupHtml: joins jobs split across payload chunks', () => {
  const many = Array.from({ length: 5 }, (_, i) => ({ ...job, id: `00000000-0000-4000-8000-00000000000${i}`, title: `Role ${i}` }));
  const jobs = parseJoinupHtml(flightPage(many, 37));
  assert.equal(jobs.length, 5);
  assert.equal(jobs[4].title, 'Role 4');
});

test('parseJoinupHtml: dedupes jobs sharing a url (id)', () => {
  const jobs = parseJoinupHtml(flightPage([job, { ...job, company: 'Acme (dup)' }]));
  assert.equal(jobs.length, 1);
});

test('parseJoinupHtml: a structurally valid payload with no jobs is an empty board → []', () => {
  assert.deepEqual(parseJoinupHtml(flightPage([])), []);
});

test('parseJoinupHtml: THROWS on a page with no jobs payload (fails closed)', () => {
  assert.throws(() => parseJoinupHtml('<html>no data here</html>'), /"pages"/);
  assert.throws(() => parseJoinupHtml(null), /"pages"/);
});

test('parseJoinupHtml: THROWS on a truncated jobs list (fails closed)', () => {
  const page = `<script>self.__next_f.push([1,${JSON.stringify('x:{"pages":[[{"id":"a","title":')}])</script>`;
  assert.throws(() => parseJoinupHtml(page), /cut off/);
});

test('parseJoinupHtml: THROWS on an unparseable jobs list (fails closed)', () => {
  const page = `<script>self.__next_f.push([1,${JSON.stringify('x:{"pages":[[{oops,,}]]')}])</script>`;
  assert.throws(() => parseJoinupHtml(page), /failed to parse/);
});

test('parseJoinupHtml: THROWS on a malformed payload chunk (fails closed)', () => {
  const page = `${flightPage([job])}<script>self.__next_f.push([1,"bad \\q escape"])</script>`;
  assert.throws(() => parseJoinupHtml(page), /payload chunk/);
});

test('parseJoinupHtml: marks a full first page as first-page-only; a short page stays complete', () => {
  const full = Array.from({ length: 20 }, (_, i) => ({ ...job, id: `00000000-0000-4000-8000-0000000001${String(i).padStart(2, '0')}`, title: `Full ${i}` }));
  const fullRead = parseJoinupHtml(flightPage(full, 1000));
  assert.equal(fullRead.length, 20);
  assert.deepEqual(fullRead.truncated, { fetched: 20, reason: 'first-page-only' });

  const short = parseJoinupHtml(flightPage([job]));
  assert.equal(short.truncated, undefined);
});

test('parseJoinupHtml: the error prefix names the entry, falls back without one, keeps "$" literal', () => {
  for (const [name, expected] of [['A$&B', 'joinup: A$&B: '], [undefined, 'joinup: jobs page']]) {
    const opts = name === undefined ? {} : { company: { name } };
    assert.throws(
      () => parseJoinupHtml('<html></html>', opts),
      (err) => err.message.startsWith(expected) && !err.message.includes('undefined'),
      `error prefix for ${name === undefined ? 'no name' : name}`,
    );
  }
});

// ---------------------------------------------------------------------------
// assertJoinupUrl — SSRF guard
// ---------------------------------------------------------------------------

test('assertJoinupUrl: https + host-pinned to joinup.ch', () => {
  assert.equal(assertJoinupUrl(BROWSE_URL), BROWSE_URL);
  assert.ok(JOINUP_HOST_RE.test('joinup.ch'));
  assert.throws(() => assertJoinupUrl('https://evil.com/x'), /untrusted hostname/);
  assert.throws(() => assertJoinupUrl('http://joinup.ch/x'), /HTTPS/);
  assert.throws(() => assertJoinupUrl('nonsense'), /invalid URL/);
});

// ---------------------------------------------------------------------------
// fetchJoinup — single host-pinned request, redirect:'error', fail-closed
// ---------------------------------------------------------------------------

test('fetchJoinup: one host-pinned request to /jobs with redirect:"error"', async () => {
  const capture = {};
  const jobs = await fetchJoinup(BROWSE_URL, {
    fetchImpl: fakeFetch(flightPage([job]), capture),
    company: { name: 'JOINUP' },
  });
  assert.equal(capture.url, 'https://joinup.ch/jobs');
  assert.equal(capture.opts.redirect, 'error');
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].url, `https://joinup.ch/jobs/${ID}`);
  assert.ok(jobs.every((j) => j.source === 'joinup'));
});

test('fetchJoinup: ignores a caller-supplied endpoint and still fetches /jobs', async () => {
  const capture = {};
  await fetchJoinup('https://joinup.ch/some/other/path', {
    fetchImpl: fakeFetch(flightPage([job]), capture),
  });
  assert.equal(capture.url, 'https://joinup.ch/jobs');
});

test('fetchJoinup: a failing sole request THROWS (dead-board contract)', async () => {
  const failing = async () => ({ ok: false, status: 503, text: async () => '' });
  await assert.rejects(() => fetchJoinup(BROWSE_URL, { fetchImpl: failing }), /HTTP 503/);
});

test('fetchJoinup: a payload-less page THROWS with the entry-name prefix', async () => {
  await assert.rejects(
    () => fetchJoinup(BROWSE_URL, { fetchImpl: fakeFetch('<html>nope</html>'), company: { name: 'JOINUP' } }),
    /joinup: JOINUP: /,
  );
});
