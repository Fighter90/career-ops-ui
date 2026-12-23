/**
 * Bolt source (parent #7337 port) — CI-isolated suite.
 *
 * Bolt runs its own careers site (bolt.eu/en/careers/positions/), a Next.js
 * app-router page with no ATS widget and no JSON API: every open position
 * ships in the ONE HTML response, as the `parsedJobs` prop inside the flight
 * stream (`self.__next_f.push([1,"…"])`, possibly split across chunks). There
 * is nothing to page — the 20 on-screen cards are a client-side paging of that
 * array — so the source makes exactly one request to a fixed, host-pinned URL
 * and normalizes the whole inventory.
 *
 * Ported cases: meta/adapter contract (explicit `provider: bolt` only, fixed
 * endpoint), the position mapping (title as JSON text, city+country places,
 * `$D` date marker, no description from the teaser, listingIdentity), the
 * dropped-row rules, the fail-closed parse gates, and the fetch contract (one
 * request to the fixed page, `redirect: 'error'`, transient 503 retried, 403
 * passed straight through). No network — parsePositions is pure; fetchBolt
 * runs on a fake fetchImpl.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  meta,
  POSITIONS_URL,
  assertBoltUrl,
  parsePositions,
  fetchBolt,
} from '../server/lib/sources/bolt.mjs';
import { boltAdapter } from '../server/lib/portals/adapters/bolt.mjs';

const ID_A = '11111111-aaaa-4bbb-8ccc-000000000001';
const ID_B = '11111111-aaaa-4bbb-8ccc-000000000002';
const ID_C = '11111111-aaaa-4bbb-8ccc-000000000003';
const ID_D = '11111111-aaaa-4bbb-8ccc-000000000004';
const ID_E = '11111111-aaaa-4bbb-8ccc-000000000005';
const BASE = 'https://bolt.eu/en/careers/positions/';

/** A position as the page ships it (shape captured from the live page, values fictional). */
function position(id, title, locations, posted = '$D2026-10-07T00:00:00.000Z') {
  return {
    id,
    header: { roleTitle: title, parentTeamTitle: 'Operations', locations },
    body: { description: 'Teaser text.', jobPostedDate: posted, applyLinkProps: { href: `/en/careers/positions/${id}/` } },
  };
}

/**
 * The page: the jobs array sits in a flight chunk, which is a JSON string
 * literal inside a script call, and can be split across several chunks.
 */
function pageWith(jobsJson) {
  const stream = `1:{"children":[],"parsedJobs":${jobsJson},"other":{"x":[1,2]}}`;
  const mid = Math.floor(stream.length / 2);
  const chunk = (s) => `<script>self.__next_f.push([1,${JSON.stringify(s)}])</script>`;
  return `<!doctype html><html><body>${chunk('0:["$","div",null,{}]\n')}${chunk(stream.slice(0, mid))}${chunk(stream.slice(mid))}</body></html>`;
}

function page(rows) {
  return pageWith(JSON.stringify(rows));
}

/** A fake fetch that records every call and answers with `respond`. */
function makeFetch(respond) {
  const calls = [];
  const fetchImpl = async (url, opts = {}) => {
    // Every request, retry included, must refuse redirects.
    if (opts.redirect !== 'error') throw new Error(`bolt request without redirect: 'error' (${url})`);
    calls.push({ url, opts });
    return respond(url, calls.length);
  };
  return { calls, fetchImpl };
}

/** A 200 text response, the shape fetchTextWithRetry reads. */
function textResponse(body) {
  return { ok: true, status: 200, headers: { get: () => null }, text: async () => body };
}

// ── meta + adapter contract ─────────────────────────────────────────────────

test('bolt: meta — value, label, region en', () => {
  assert.deepEqual(meta, { value: 'bolt', label: 'Bolt', region: 'en' });
  assert.equal(boltAdapter.id, 'bolt');
  assert.equal(boltAdapter.label, 'Bolt');
});

test('bolt: the source registry auto-discovers the new source', async () => {
  const { SOURCES } = await import('../server/lib/sources/registry.mjs');
  assert.ok(SOURCES.some((s) => s.value === 'bolt'), 'bolt missing from SOURCES');
});

test('bolt: the adapter registry resolves it only via provider: bolt, never from a bolt.eu URL', async () => {
  const { resolveAdapter } = await import('../server/lib/portals/registry.mjs');
  assert.equal(resolveAdapter({ name: 'Bolt', careers_url: BASE }), null);
  const resolved = resolveAdapter({ name: 'Bolt', provider: 'bolt' });
  assert.ok(resolved);
  assert.equal(resolved.adapter.id, 'bolt');
  assert.equal(resolved.endpoint, BASE);
});

test('bolt: the adapter matches ONLY provider: bolt — a bolt.eu URL alone is never claimed', () => {
  assert.equal(boltAdapter.matches({ name: 'Bolt', provider: 'bolt' }), true);
  assert.equal(boltAdapter.matches({ name: 'Bolt', provider: 'bolt', careers_url: BASE }), true);
  assert.equal(boltAdapter.matches({ name: 'Bolt', careers_url: BASE }), false, 'branded domain, explicit provider only');
  assert.equal(boltAdapter.matches({ name: 'Bolt', careers_url: 'https://bolt.eu/et/careers/positions/?country=es' }), false);
  assert.equal(boltAdapter.matches({ name: 'Bolt', provider: 'deel' }), false);
  assert.equal(boltAdapter.matches(null), false);
  assert.equal(boltAdapter.matches('bolt'), false);
});

test('bolt: buildEndpoint is the one fixed positions page, whatever the entry carries', () => {
  assert.equal(boltAdapter.buildEndpoint(), BASE);
  assert.equal(boltAdapter.buildEndpoint({ name: 'Acme', careers_url: 'https://bolt.eu/et/careers/positions/?country=es' }), BASE);
  assert.equal(boltAdapter.buildEndpoint(null), BASE);
});

test('bolt: assertBoltUrl pins https on exactly bolt.eu, default port', () => {
  assert.equal(assertBoltUrl(BASE), BASE);
  assert.throws(() => assertBoltUrl('http://bolt.eu/en/careers/positions/'), /HTTPS/);
  assert.throws(() => assertBoltUrl('https://bolt.eu.evil.example/en/careers/positions/'), /untrusted hostname/);
  assert.throws(() => assertBoltUrl('https://bolt.eu:8443/en/careers/positions/'), /non-default port/);
  assert.throws(() => assertBoltUrl('not a url'), /invalid URL/);
});

// ── parsePositions(): normalization ─────────────────────────────────────────

test('bolt: returns every position, url rebuilt on the fixed page, company = entry name', () => {
  const rows = [
    position(ID_A, 'Operations Lead & Strategy', [
      { city: 'Tallinn', country: 'Estonia', countryCode: 'ee' },
      { city: 'Warsaw', country: 'Poland', countryCode: 'pl' },
    ]),
    position(ID_B, '  Account Manager  ', [{ city: '', country: 'Spain', countryCode: 'es' }], '$Dnot-a-date'),
    position(ID_C, 'Remote Analyst', []),
  ];
  const jobs = parsePositions(page(rows), 'Acme');
  assert.equal(jobs.length, 3);
  const [a, b, c] = jobs;
  assert.equal(a.url, `${BASE}${ID_A}/`);
  assert.equal(a.company, 'Acme');
  assert.equal(a.id, `bolt-${ID_A}`);
  assert.equal(a.source, 'bolt');
  assert.equal(a.title, 'Operations Lead & Strategy', 'title is taken as the page gives it (already JSON text, no entity decoding)');
  assert.equal(a.location, 'Tallinn, Estonia; Warsaw, Poland');
  assert.equal(a.date, '2026-10-07', 'the $D date marker becomes the row date');
  assert.equal(b.title, 'Account Manager', 'title trimmed');
  assert.equal(b.location, 'Spain', 'an empty city is dropped');
  assert.equal(b.date, '', 'a bad date is left off');
  assert.equal(c.location, '');
  assert.equal(c.isRemote, true, 'a remote title reads as remote');
  assert.equal(a.snippet, '', 'no description: the page carries only a teaser');
  assert.deepEqual(a.listingIdentity, { ats_provider: 'bolt', board_slug: 'bolt', posting_id: ID_A });
});

test('bolt: malformed, untitled, unusable-id and duplicate rows are dropped; the rest stand', () => {
  const messy = parsePositions(page([
    position(ID_A, 'Kept', []),
    position(ID_A, 'Duplicate id', []),
    { id: ID_B, header: { roleTitle: '' } },
    { id: 'not-a-uuid', header: { roleTitle: 'Bad id' } },
    null,
    'x',
  ]));
  assert.equal(messy.length, 1);
  assert.equal(messy[0].title, 'Kept');
  assert.equal(messy[0].company, 'Bolt', 'company defaults to Bolt');
});

test('bolt: a present-and-empty parsedJobs array is an empty board', () => {
  assert.deepEqual(parsePositions(page([])), []);
});

test('bolt: a row with no locations array and no posted date still parses', () => {
  const [job] = parsePositions(page([{ id: ID_C, header: { roleTitle: 'No places' } }]));
  assert.equal(job.title, 'No places');
  assert.equal(job.location, '', 'no locations array reads as no places');
  assert.equal(job.date, '', 'a missing date marker leaves the row undated');
});

test('bolt: fail-closed parse gates — a malformed 200 throws, never an empty board', () => {
  assert.throws(() => parsePositions('<html><body>nothing here</body></html>'), /parsedJobs.*not found/);
  assert.throws(() => parsePositions(''), /parsedJobs.*not found/);
  assert.throws(() => parsePositions(null), /parsedJobs.*not found/, 'a non-string body fails closed');
  assert.throws(() => parsePositions(pageWith('{"not":"an array"}')), /parsedJobs/);
  assert.throws(() => parsePositions(page([{ id: 1 }, { header: {} }, null])), /none parsed/);
  // The container's own edges: balanced brackets around invalid JSON, and a
  // container the stream never closes — both are a markup change, not an
  // empty board.
  assert.throws(() => parsePositions(pageWith('[{,}]')), /parsedJobs.*not found/);
  assert.throws(
    () => parsePositions('<script>self.__next_f.push([1,"{\\"parsedJobs\\":[{\\"a\\":1"])</script>'),
    /parsedJobs.*not found/,
    'a container that never closes fails closed',
  );
});

// ── fetchBolt(): the one-request contract ───────────────────────────────────

test('bolt: fetch issues exactly one request, to the fixed positions page', async () => {
  const rows = [
    position(ID_A, 'Operations Lead', [{ city: 'Tallinn', country: 'Estonia', countryCode: 'ee' }]),
    position(ID_B, 'Account Manager', [{ city: 'Madrid', country: 'Spain', countryCode: 'es' }]),
  ];
  const { calls, fetchImpl } = makeFetch(() => textResponse(page(rows)));
  // A config-supplied locale or host never decides where the request goes.
  const out = await fetchBolt(BASE, {
    fetchImpl,
    company: { name: 'Acme', careers_url: 'https://bolt.eu/et/careers/positions/?country=es' },
  });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, BASE);
  assert.equal(calls[0].opts.redirect, 'error');
  assert.equal(calls[0].opts.headers.accept, 'text/html');
  assert.equal(calls[0].opts.headers['accept-language'], 'en-US,en;q=0.9');
  assert.ok(calls[0].opts.headers['User-Agent'], 'a browser-like user agent is sent');
  assert.equal(out.length, 2);
  assert.equal(out[0].company, 'Acme');
});

test('bolt: fetch makes one request under ctx.maxPages and propagates a rejection unwrapped', async () => {
  const { calls, fetchImpl } = makeFetch(() => textResponse(page([position(ID_A, 'X', [])])));
  await fetchBolt(BASE, { fetchImpl, maxPages: 1 });
  assert.equal(calls.length, 1, 'there is no paging to cap');

  const sentinel = new Error('budget reached');
  const { fetchImpl: rejecting } = makeFetch(() => { throw sentinel; });
  await assert.rejects(() => fetchBolt(BASE, { fetchImpl: rejecting, maxPages: 1 }), (err) => err === sentinel);
});

test('bolt: a transient 503 is retried, a 403 passes through unretried', async () => {
  let n = 0;
  const { fetchImpl } = makeFetch(() => {
    n++;
    if (n === 1) {
      const e = new Error('HTTP 503');
      e.status = 503;
      throw e;
    }
    return textResponse(page([position(ID_A, 'X', [])]));
  });
  const out = await fetchBolt(BASE, { fetchImpl });
  assert.equal(n, 2);
  assert.equal(out.length, 1);

  let blocked = 0;
  const { fetchImpl: denied } = makeFetch(() => {
    blocked++;
    const e = new Error('HTTP 403');
    e.status = 403;
    throw e;
  });
  await assert.rejects(() => fetchBolt(BASE, { fetchImpl: denied }), (err) => err.status === 403);
  assert.equal(blocked, 1, 'a permanent 4xx is not retried');
});
