/**
 * Goldman Sachs source (CAR-310 — port of parent career-ops #7319,
 * providers/goldman.mjs) — the higher.gs.com careers search's public,
 * logged-out GraphQL endpoint (POST api-higher.gs.com, query GetRoles),
 * walked 100 roles per page.
 *
 * Ported from the parent's tests/providers/goldman.test.mjs, translated to
 * the web-ui row shape (id / source / date / workplaceType) and the injected
 * fetchImpl transport. Deliberately not ported: the parent's probe branch
 * (ctx.maxPages — unreachable in web-ui) and the parent scan.mjs
 * isOfferSeen cross-URL dedup (web-ui dedups by URL key; no consumer).
 *
 * CI-isolated: fake fetchImpl, no network, no parent-layout dependency,
 * fixtures built in-file.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  meta,
  GOLDMAN_ENDPOINT,
  GOLDMAN_ENDPOINT_HOST,
  GOLDMAN_SITE_HOST,
  PUBLIC_EXPERIENCES,
  resolveMaxPages,
  resolveExperiences,
  assertGoldmanUrl,
  toGoldmanRow,
  fetchGoldman,
} from '../server/lib/sources/goldman.mjs';
import { goldmanAdapter } from '../server/lib/portals/adapters/goldman.mjs';
import { resolveAdapter } from '../server/lib/portals/registry.mjs';

const ENDPOINT = GOLDMAN_ENDPOINT;
const SITE = 'https://higher.gs.com/results';

// ── fixtures ────────────────────────────────────────────────────────────────

const item = (id, title, locations = [{ primary: true, city: 'New York', state: 'New York', country: 'United States' }]) => ({
  roleId: `${id}_GS`,
  jobTitle: title,
  locations,
  externalSource: { sourceId: id },
});

/** A board of `total` roles served 100 per page; records every fetchImpl call. */
function boardTransport(total, calls) {
  return async (url, opts) => {
    calls.push({ url, opts });
    const vars = JSON.parse(opts.body).variables.searchQueryInput;
    const start = vars.page.pageNumber * vars.page.pageSize;
    const n = Math.max(0, Math.min(vars.page.pageSize, total - start));
    const items = Array.from({ length: n }, (_, i) => item(String(100000 + start + i), `Role ${start + i}`));
    return { ok: true, status: 200, json: async () => ({ data: { roleSearch: { totalCount: total, items } } }) };
  };
}

/** A transport that always answers one fixed JSON payload. */
const onePage = (payload) => async () => ({ ok: true, status: 200, json: async () => payload });

/** Swallow console.error for one async run, returning what it printed. */
async function quiet(fn) {
  const lines = [];
  const orig = console.error;
  console.error = (...a) => { lines.push(a.join(' ')); };
  try { return { result: await fn(), lines }; } finally { console.error = orig; }
}

const entry = (extra = {}) => ({ name: 'Goldman Sachs', careers_url: SITE, ...extra });

/** Skip the 300 ms inter-page courtesy pause in every fetch test. */
const FAST = { sleep: async () => {} };

// ── meta / adapter surface ──────────────────────────────────────────────────

test('meta is registry-shaped', () => {
  assert.deepEqual(meta, { value: 'goldman', label: 'Goldman Sachs', region: 'en' });
  assert.deepEqual(PUBLIC_EXPERIENCES, ['PROFESSIONAL', 'EARLY_CAREER', 'CAMPUS']);
  assert.equal(GOLDMAN_ENDPOINT_HOST, 'api-higher.gs.com');
  assert.equal(GOLDMAN_SITE_HOST, 'higher.gs.com');
});

test('adapter matches the explicit provider id and the exact higher.gs.com https host', () => {
  assert.equal(goldmanAdapter.id, 'goldman');
  assert.equal(goldmanAdapter.label, 'Goldman Sachs');
  assert.equal(goldmanAdapter.matches(entry({ provider: 'goldman' })), true);
  assert.equal(goldmanAdapter.matches(entry()), true);
  // Case-insensitive host, any path.
  assert.equal(goldmanAdapter.matches({ careers_url: 'https://Higher.GS.com/Results' }), true);
  const jokers = [
    'https://evil.example.com/higher.gs.com/results',
    'https://higher.gs.com.evil.example.com/results',
    'http://higher.gs.com/results',
    'not a url',
  ];
  for (const u of jokers) assert.equal(goldmanAdapter.matches({ careers_url: u }), false, u);
  for (const v of [null, 7, undefined]) assert.equal(goldmanAdapter.matches({ careers_url: v }), false, String(v));
  assert.equal(goldmanAdapter.matches(null), false);
  assert.equal(goldmanAdapter.matches(undefined), false);
});

test('adapter buildEndpoint returns the fixed endpoint string or null, never throws', () => {
  assert.equal(goldmanAdapter.buildEndpoint(entry({ provider: 'goldman' })), ENDPOINT);
  assert.equal(goldmanAdapter.buildEndpoint(entry()), ENDPOINT);
  for (const bad of [
    { careers_url: 'https://evil.example.com/higher.gs.com/results' },
    { careers_url: 'https://higher.gs.com.evil.example.com/results' },
    { careers_url: 'http://higher.gs.com/results' },
    { careers_url: 'not a url' },
    { careers_url: null },
    { careers_url: 7 },
    {},
    null,
    undefined,
  ]) {
    assert.equal(goldmanAdapter.buildEndpoint(bad), null, JSON.stringify(bad));
  }
});

test('resolveAdapter wires the goldman adapter for a matched entry and skips a refused one', () => {
  const wired = resolveAdapter(entry());
  assert.ok(wired);
  assert.equal(wired.adapter.id, 'goldman');
  assert.equal(wired.endpoint, ENDPOINT);
  const explicit = resolveAdapter({ name: 'Goldman Sachs', provider: 'goldman' });
  assert.equal(explicit.adapter.id, 'goldman');
  assert.equal(explicit.endpoint, ENDPOINT);
  assert.equal(resolveAdapter({ name: 'Not Goldman', careers_url: 'https://higher.gs.com.evil.example.com' }), null);
});

// ── SSRF guard ──────────────────────────────────────────────────────────────

test('assertGoldmanUrl pins https + api-higher.gs.com exactly', () => {
  assert.equal(assertGoldmanUrl(ENDPOINT), ENDPOINT);
  assert.throws(() => assertGoldmanUrl('http://api-higher.gs.com/gateway/api/v1/graphql'), /HTTPS/);
  assert.throws(() => assertGoldmanUrl('https://api-higher.gs.com.evil.test/graphql'), /untrusted hostname/);
  assert.throws(() => assertGoldmanUrl('https://evil.test/graphql'), /untrusted hostname/);
  assert.throws(() => assertGoldmanUrl('not a url'), /invalid URL/);
});

test('fetchGoldman: guard fires before any I/O on an untrusted endpoint', async () => {
  let called = false;
  const fetchImpl = async () => { called = true; };
  await assert.rejects(() => fetchGoldman('https://evil.test/graphql', { fetchImpl }), /untrusted hostname/);
  await assert.rejects(() => fetchGoldman('http://api-higher.gs.com/gateway/api/v1/graphql', { fetchImpl }), /HTTPS/);
  assert.equal(called, false, 'no request may leave for an untrusted endpoint');
});

// ── row normalization ───────────────────────────────────────────────────────

test('rows normalize: title trimmed, primary location first, role URL, no date invented', async () => {
  const rows = await fetchGoldman(ENDPOINT, { ...FAST, company: entry(), fetchImpl: onePage({
    data: { roleSearch: { totalCount: 4, items: [
      item('187325', '  Strategy Associate  ', [
        { primary: false, city: 'London', country: 'United Kingdom' },
        { primary: true, city: 'New York', state: 'New York', country: 'United States' },
      ]),
      item('187326', ''),
      { roleId: 'x', jobTitle: 'No id', externalSource: {} },
      null,
    ] } } }) });
  assert.equal(rows.length, 1, 'rows without a title or id are skipped');

  const row = toGoldmanRow(item('187325', '  Strategy Associate  ', [
    { primary: false, city: 'London', country: 'United Kingdom' },
    { primary: true, city: 'New York', state: 'New York', country: 'United States' },
  ]), 'Goldman Sachs');
  assert.equal(row.title, 'Strategy Associate');
  assert.equal(row.url, 'https://higher.gs.com/roles/187325');
  assert.equal(row.location, 'New York, New York, United States; London, United Kingdom');
  assert.equal(row.id, 'goldman-187325');
  assert.equal(row.company, 'Goldman Sachs');
  assert.equal(row.date, '', 'the payload carries no posting date');
  assert.equal(row.isRemote, false);
  assert.equal(row.workplaceType, '', 'no workplace type in the payload — blank means unknown');
  assert.equal(row.source, 'goldman');
  assert.equal(row.salary, '');
  assert.equal('description' in row, false);

  // Rows without a title or an id that forms a role URL are skipped.
  assert.equal(toGoldmanRow(item('187326', ''), 'Goldman Sachs'), null);
  assert.equal(toGoldmanRow({ roleId: 'x', jobTitle: 'No id', externalSource: {} }, 'Goldman Sachs'), null);
  assert.equal(toGoldmanRow(null, 'Goldman Sachs'), null);
});

test('toGoldmanRow: a Remote-titled role reads as Remote, but never invents a workplaceType', () => {
  const row = toGoldmanRow(item('187403', 'Remote Engineering Analyst'), 'Goldman Sachs');
  assert.equal(row.isRemote, true);
  assert.equal(row.workplaceType, '', 'the payload carries no workplace type — the SPA falls back to isRemote');
});

test('toGoldmanRow: locations are deduplicated and empty stays an empty string', () => {
  const two = toGoldmanRow(item('187401', 'Two places', [
    { primary: true, city: 'New York', state: 'New York', country: 'United States' },
    { primary: false, city: 'London', country: 'United Kingdom' },
    { primary: false, city: 'London', country: 'United Kingdom' },
  ]), 'Goldman Sachs');
  assert.equal(two.location, 'New York, New York, United States; London, United Kingdom');
  const none = toGoldmanRow(item('187402', 'No place', []), 'Goldman Sachs');
  assert.equal(none.location, '');
});

test('toGoldmanRow: ids "." and ".." (and lone surrogates) cannot form a role URL and drop the row', () => {
  assert.equal(toGoldmanRow(item('..', 'Dot dot'), 'Goldman Sachs'), null);
  assert.equal(toGoldmanRow(item('.', 'Dot'), 'Goldman Sachs'), null);
  assert.equal(toGoldmanRow(item('\uD800bad', 'Bad'), 'Goldman Sachs'), null,
    'safeEncodeURIComponent drops a lone-surrogate id instead of throwing');
});

// ── request shape ───────────────────────────────────────────────────────────

test('fetchGoldman POSTs GetRoles with redirect:"error", all public experiences, no origin/referer', async () => {
  const recorded = [];
  await fetchGoldman(ENDPOINT, { ...FAST, company: entry(), fetchImpl: async (url, opts) => {
    recorded.push({ url, opts });
    return { ok: true, status: 200, json: async () => ({ data: { roleSearch: { totalCount: 1, items: [item('187325', 'Strategy Associate')] } } }) };
  } });
  const req = recorded[0];
  const sent = JSON.parse(req.opts.body);
  assert.equal(recorded.length, 1);
  assert.equal(req.url, ENDPOINT);
  assert.equal(req.opts.method, 'POST');
  assert.equal(req.opts.redirect, 'error');
  assert.equal(sent.operationName, 'GetRoles');
  assert.deepEqual(sent.variables.searchQueryInput.experiences, ['PROFESSIONAL', 'EARLY_CAREER', 'CAMPUS']);
  assert.deepEqual(sent.variables.searchQueryInput.page, { pageSize: 100, pageNumber: 0 });
  assert.deepEqual(sent.variables.searchQueryInput.sort, { sortStrategy: 'RELEVANCE', sortOrder: 'DESC' });
  assert.deepEqual(sent.variables.searchQueryInput.filters, []);
  assert.equal(sent.variables.searchQueryInput.searchTerm, '');
  assert.equal(req.opts.headers['content-type'], 'application/json');
  assert.equal(req.opts.headers.accept, 'application/json');
  assert.ok(req.opts.headers['user-agent'], 'a browser-like UA is sent');
  assert.equal('origin' in req.opts.headers, false, 'no borrowed origin header');
  assert.equal('referer' in req.opts.headers, false, 'no borrowed referer header');
});

// ── listingIdentity ─────────────────────────────────────────────────────────

test('clean ids carry the goldman/higher.gs.com/<sourceId> listingIdentity; padded ids keep the row without one', () => {
  const clean = toGoldmanRow(item('187325', 'Strategy Associate'), 'Goldman Sachs');
  assert.deepEqual(clean.listingIdentity, { ats_provider: 'goldman', board_slug: 'higher.gs.com', posting_id: '187325' });
  assert.equal(Object.keys(clean.listingIdentity).length, 3);

  const padded = toGoldmanRow(item(' 187400 ', 'Padded'), 'Goldman Sachs');
  assert.ok(padded, 'a padded id keeps the row (URL dedup still works)');
  assert.equal('listingIdentity' in padded, false, 'a padded id never becomes an identity');
  assert.equal(padded.url, 'https://higher.gs.com/roles/%20187400%20');
  assert.equal(padded.externalId, ' 187400 ');
  assert.equal(padded.id, 'goldman-%20187400%20', 'the row id is the encoded sourceId — no raw whitespace');

  const ctrl = toGoldmanRow(item('a\u0000b', 'Control'), 'Goldman Sachs');
  assert.ok(ctrl);
  assert.equal('listingIdentity' in ctrl, false, 'a control-character id never becomes an identity');
  assert.equal(ctrl.id, 'goldman-a%00b', 'the row id is the encoded sourceId — no control character');

  const numeric = toGoldmanRow(item(187404, 'Numeric'), 'Goldman Sachs');
  assert.deepEqual(numeric.listingIdentity, { ats_provider: 'goldman', board_slug: 'higher.gs.com', posting_id: '187404' });
});

test('role URLs go through safeEncodeURIComponent (bad id dropped, clean id escaped)', async () => {
  const rows = await fetchGoldman(ENDPOINT, { ...FAST, company: entry(), fetchImpl: onePage({
    data: { roleSearch: { totalCount: 2, items: [item('\uD800bad', 'Bad'), item('a b/1', 'Spaced')] } },
  }) });
  assert.equal(rows.length, 1);
  assert.equal(rows[0].url, 'https://higher.gs.com/roles/a%20b%2F1');
});

// ── experiences config ──────────────────────────────────────────────────────

test('goldman.experiences narrows the request (case-insensitive, deduplicated)', async () => {
  const calls = [];
  await fetchGoldman(ENDPOINT, { ...FAST, fetchImpl: boardTransport(5, calls), company: entry({
    goldman: { experiences: ['professional', 'EARLY_CAREER'] },
  }) });
  const sent = JSON.parse(calls[0].opts.body).variables.searchQueryInput.experiences;
  assert.deepEqual(sent, ['PROFESSIONAL', 'EARLY_CAREER']);
});

test('bad goldman.experiences values throw before any request', async () => {
  assert.throws(() => resolveExperiences({ goldman: { experiences: ['INTERNAL_MOBILITY'] } }), /goldman/);
  assert.throws(() => resolveExperiences({ goldman: { experiences: ['PROFESIONAL'] } }), /goldman/);
  assert.throws(() => resolveExperiences({ goldman: { experiences: [] } }), /goldman/);
  assert.throws(() => resolveExperiences({ goldman: { experiences: 'CAMPUS' } }), /goldman/);
  // ...and fetchGoldman propagates them without a single request.
  let called = false;
  const fetchImpl = async () => { called = true; };
  for (const bad of [['INTERNAL_MOBILITY'], ['PROFESIONAL'], [], 'CAMPUS']) {
    await assert.rejects(
      () => fetchGoldman(ENDPOINT, { ...FAST, fetchImpl, company: entry({ goldman: { experiences: bad } }) }),
      /goldman/,
    );
  }
  assert.equal(called, false, 'no request may leave for an invalid experiences config');
});

test('resolveMaxPages: default 20, a positive override honored up to the 100 cap', () => {
  assert.equal(resolveMaxPages({}), 20);
  assert.equal(resolveMaxPages({ max_pages: 5 }), 5);
  assert.equal(resolveMaxPages({ max_pages: 5000 }), 100);
  for (const bad of [0, -3, 1.5, '20', null]) {
    assert.equal(resolveMaxPages({ max_pages: bad }), 20, JSON.stringify(bad));
  }
});

// ── empty vs broken ─────────────────────────────────────────────────────────

test('a present-and-empty roleSearch.items reads as []', async () => {
  const { result: empty } = await quiet(() => fetchGoldman(ENDPOINT, { ...FAST, company: entry(),
    fetchImpl: onePage({ data: { roleSearch: { totalCount: 0, items: [] } } }) }));
  assert.deepEqual(empty, []);
  assert.equal(empty.truncated, undefined, 'an empty board is not a truncation');
});

test('a 200 without the roleSearch envelope throws a named error', async () => {
  for (const body of [null, 'x', {}, { data: {} }, { data: { roleSearch: { items: null } } }, { errors: [{ message: 'Validation error' }] }]) {
    await assert.rejects(
      () => fetchGoldman(ENDPOINT, { ...FAST, fetchImpl: onePage(body), company: entry() }),
      /goldman/,
      `expected a named shape error for ${JSON.stringify(body)}`,
    );
  }
});

// ── pagination ──────────────────────────────────────────────────────────────

test('a 936-role board is read to its short last page: 10 calls, untruncated, silent', async () => {
  const calls = [];
  const { result: rows, lines } = await quiet(() => fetchGoldman(ENDPOINT, { ...FAST, fetchImpl: boardTransport(936, calls), company: entry() }));
  assert.equal(rows.length, 936);
  assert.equal(calls.length, 10);
  assert.equal(rows.truncated, undefined);
  assert.deepEqual(lines, []);
  assert.ok(calls.every((c) => c.opts.redirect === 'error'), 'redirect:"error" on every page');
  assert.ok(calls.every((c, i) => JSON.parse(c.opts.body).variables.searchQueryInput.page.pageNumber === i), '0-based pages in order');
});

test('an exact-multiple board ends on its empty page (300 roles, 4 calls)', async () => {
  const calls = [];
  const { result: rows } = await quiet(() => fetchGoldman(ENDPOINT, { ...FAST, fetchImpl: boardTransport(300, calls), company: entry() }));
  assert.equal(rows.length, 300);
  assert.equal(calls.length, 4);
  assert.equal(rows.truncated, undefined);
});

test('a 50,000-role board stops at the default cap and marks page-cap with the total', async () => {
  const calls = [];
  const { result: rows, lines } = await quiet(() => fetchGoldman(ENDPOINT, { ...FAST, fetchImpl: boardTransport(50000, calls), company: entry() }));
  assert.equal(calls.length, 20);
  assert.equal(rows.length, 2000);
  assert.deepEqual(rows.truncated, { reason: 'page-cap', fetched: 2000, total: 50000 });
  assert.equal(lines.length, 1);
  assert.match(lines[0], /raise max_pages/);
});

test('max_pages is clamped to the hard ceiling (5000 → 100 calls)', async () => {
  const calls = [];
  const { result: rows } = await quiet(() => fetchGoldman(ENDPOINT, { ...FAST, fetchImpl: boardTransport(50000, calls), company: entry({ max_pages: 5000 }) }));
  assert.equal(calls.length, 100);
  assert.equal(rows.truncated?.reason, 'page-cap');
});

test('an understated totalCount never ends the walk early', async () => {
  const calls = [];
  const base = boardTransport(450, calls);
  const lying = async (url, opts) => {
    const res = await base(url, opts);
    const payload = await res.json();
    payload.data.roleSearch.totalCount = 200;
    return { ok: true, status: 200, json: async () => payload };
  };
  const { result: rows } = await quiet(() => fetchGoldman(ENDPOINT, { ...FAST, fetchImpl: lying, company: entry() }));
  assert.equal(rows.length, 450);
  assert.equal(rows.truncated, undefined);
});

test('a server that ignores pageNumber ends the walk instead of looping', async () => {
  const calls = [];
  const { result: rows } = await quiet(() => fetchGoldman(ENDPOINT, { ...FAST, company: entry(),
    fetchImpl: async (url, opts) => {
      calls.push({ url, opts });
      return { ok: true, status: 200, json: async () => ({ data: { roleSearch: { totalCount: 5000, items: Array.from({ length: 100 }, (_, i) => item(String(i), `R${i}`)) } } }) };
    } }));
  assert.equal(calls.length, 2);
  assert.equal(rows.length, 100);
});

test('a full page of malformed rows is a distinct page — the walk reads the valid page after it', async () => {
  const calls = [];
  const badPage = Array.from({ length: 100 }, (_, i) => ({ roleId: `b${i}`, jobTitle: '', externalSource: { sourceId: String(500000 + i) } }));
  const { result: rows } = await quiet(() => fetchGoldman(ENDPOINT, { ...FAST, company: entry(),
    fetchImpl: async (url, opts) => {
      calls.push({ url, opts });
      const page = JSON.parse(opts.body).variables.searchQueryInput.page.pageNumber;
      if (page === 0) return { ok: true, status: 200, json: async () => ({ data: { roleSearch: { totalCount: 105, items: badPage } } }) };
      if (page === 1) return { ok: true, status: 200, json: async () => ({ data: { roleSearch: { totalCount: 105, items: [item('600001', 'After the bad page')] } } }) };
      return { ok: true, status: 200, json: async () => ({ data: { roleSearch: { totalCount: 105, items: [] } } }) };
    } }));
  assert.equal(calls.length, 2);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].title, 'After the bad page');
});

test('the same malformed page served for every pageNumber ends the walk', async () => {
  const calls = [];
  const badPage = Array.from({ length: 100 }, (_, i) => ({ roleId: `b${i}`, jobTitle: '', externalSource: { sourceId: String(500000 + i) } }));
  await quiet(() => fetchGoldman(ENDPOINT, { ...FAST, company: entry(),
    fetchImpl: async (url, opts) => {
      calls.push({ url, opts });
      return { ok: true, status: 200, json: async () => ({ data: { roleSearch: { totalCount: 900, items: badPage } } }) };
    } }));
  assert.equal(calls.length, 2);
});

test('a 503 mid-walk is retried, then fails loud without the "raise max_pages" warning', async () => {
  let page2Attempts = 0;
  const calls = [];
  const ok = boardTransport(936, calls);
  const flaky = async (url, opts) => {
    const page = JSON.parse(opts.body).variables.searchQueryInput.page.pageNumber;
    if (page === 2) {
      page2Attempts += 1;
      return { ok: false, status: 503, headers: { get: () => null } };
    }
    return ok(url, opts);
  };
  const { result: error, lines } = await quiet(async () => {
    try {
      await fetchGoldman(ENDPOINT, { ...FAST, fetchImpl: flaky, company: entry() });
      return null;
    } catch (e) { return e; }
  });
  assert.ok(error, 'the walk throws after the retry budget is exhausted');
  assert.ok(page2Attempts > 1, `page 2 was retried (attempts: ${page2Attempts})`);
  assert.ok(!lines.some((l) => l.includes('raise max_pages')), 'no truncation warning for a loud failure');
});

// ── full-board dedup by URL ─────────────────────────────────────────────────

test('the same role URL twice on the board collapses to one row', async () => {
  const rows = await fetchGoldman(ENDPOINT, { ...FAST, company: entry(), fetchImpl: onePage({
    data: { roleSearch: { totalCount: 2, items: [item('187325', 'Strategy Associate'), item('187325', 'Strategy Associate (dup)')] } },
  }) });
  assert.equal(rows.length, 1);
  assert.equal(rows[0].title, 'Strategy Associate', 'the first occurrence wins');
});
