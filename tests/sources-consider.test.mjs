/**
 * Consider source + adapter — CI-isolated tests (fake fetchImpl, no network,
 * no parent-project dependency). Parent career-ops `providers/consider.mjs`
 * parity. Consider boards take their POST origin from a config-driven
 * careers_url, so the structural host guard (`resolveOrigin`) is THE security
 * boundary: it must reject non-https, IP-literal, loopback, link-local, and
 * internal-suffix hosts before any request goes out. Also covers url
 * absolutization, company attribution, dedupe, the dead-board throw, and the
 * epoch-ms / ISO timeStamp shapes.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  fetchConsider,
  normalizeConsiderJob,
  resolveOrigin,
  locationString,
  toEpochMs,
  meta,
  ENDPOINT_PATH,
  DEFAULT_SIZE,
} from '../server/lib/sources/consider.mjs';
import { considerAdapter } from '../server/lib/portals/adapters/consider.mjs';

const OK_ENTRY = {
  name: 'Founderful',
  provider: 'consider',
  consider_board: 'wingman',
  careers_url: 'https://jobs.founderful.com/jobs',
};

// A Consider search-jobs response shaped like the live board.
const cannedJobs = (jobs) => async (url, opts) => ({
  ok: true,
  status: 200,
  json: async () => ({ jobs, total: jobs.length, __url: url, __opts: opts }),
});

// ---------------------------------------------------------------------------
// meta + adapter surface: provider-selected, host-pinned endpoint
// ---------------------------------------------------------------------------

test('meta: id/label/region', () => {
  assert.equal(meta.value, 'consider');
  assert.equal(meta.label, 'Consider');
  assert.equal(meta.region, 'en');
  assert.equal(ENDPOINT_PATH, '/api-boards/search-jobs');
  assert.equal(DEFAULT_SIZE, 500);
});

test('adapter: id/label/fetch + matches ONLY provider:consider', () => {
  assert.equal(considerAdapter.id, 'consider');
  assert.equal(considerAdapter.label, 'Consider');
  assert.equal(considerAdapter.fetch, fetchConsider);

  assert.ok(considerAdapter.matches({ provider: 'consider' }));
  // careers_url alone never claims it — the board id can't be derived from the host
  assert.equal(considerAdapter.matches({ careers_url: 'https://jobs.founderful.com/jobs' }), false);
  assert.equal(considerAdapter.matches({ provider: 'greenhouse' }), false);
  assert.equal(considerAdapter.matches({}), false);
  assert.equal(considerAdapter.matches(null), false);
});

test('adapter.buildEndpoint: public https origin + consider_board → endpoint, else null', () => {
  assert.equal(
    considerAdapter.buildEndpoint(OK_ENTRY),
    'https://jobs.founderful.com/api-boards/search-jobs',
  );
  // missing board → null
  assert.equal(considerAdapter.buildEndpoint({ provider: 'consider', careers_url: 'https://jobs.founderful.com/jobs' }), null);
  // non-public / unsafe host → null (origin guard fails)
  assert.equal(considerAdapter.buildEndpoint({ provider: 'consider', consider_board: 'x', careers_url: 'http://jobs.founderful.com/jobs' }), null);
  assert.equal(considerAdapter.buildEndpoint({ provider: 'consider', consider_board: 'x', careers_url: 'https://127.0.0.1/jobs' }), null);
  assert.equal(considerAdapter.buildEndpoint({}), null);
});

// ---------------------------------------------------------------------------
// resolveOrigin — the STRUCTURAL SSRF guard (security boundary)
// ---------------------------------------------------------------------------

test('resolveOrigin: ACCEPTS a public https host', () => {
  assert.equal(resolveOrigin({ careers_url: 'https://jobs.founderful.com/jobs' }), 'https://jobs.founderful.com');
  assert.equal(resolveOrigin({ careers_url: 'https://careers.balderton.com/x?y=1' }), 'https://careers.balderton.com');
});

test('resolveOrigin: REJECTS http / IP-literal / localhost / .internal / .local / single-label', () => {
  const unsafe = [
    ['http://jobs.founderful.com/jobs', 'non-https'],
    ['https://127.0.0.1/jobs', 'IPv4 loopback'],
    ['https://169.254.169.254/jobs', 'cloud metadata IPv4'],
    ['https://[::1]/jobs', 'IPv6 loopback'],
    ['https://localhost/jobs', 'localhost'],
    ['https://stuff.internal/jobs', '.internal suffix'],
    ['https://box.local/jobs', '.local suffix'],
    ['https://intranet/jobs', 'single-label host'],
    ['not a url', 'unparseable'],
  ];
  for (const [careers_url, label] of unsafe) {
    assert.equal(resolveOrigin({ careers_url }), null, `should reject ${label}: ${careers_url}`);
  }
  assert.equal(resolveOrigin({}), null);
  assert.equal(resolveOrigin(null), null);
});

// ---------------------------------------------------------------------------
// toEpochMs — epoch-seconds / epoch-ms / ISO; non-positive → null
// ---------------------------------------------------------------------------

test('toEpochMs: handles epoch-ms, epoch-seconds, ISO; non-positive/absent → null', () => {
  assert.equal(toEpochMs(1_700_000_000_000), 1_700_000_000_000); // already ms
  assert.equal(toEpochMs(1_700_000_000), 1_700_000_000_000);     // seconds → ms
  assert.equal(toEpochMs('2026-01-02'), Date.parse('2026-01-02'));
  assert.equal(toEpochMs(0), null);
  assert.equal(toEpochMs(-5), null);
  assert.equal(toEpochMs(''), null);
  assert.equal(toEpochMs(null), null);
  assert.equal(toEpochMs('not a date'), null);
});

// ---------------------------------------------------------------------------
// locationString — locations[] / normalizedLocations / remote fallback
// ---------------------------------------------------------------------------

test('locationString: joins locations[], else normalizedLocations labels, else Remote/""', () => {
  assert.equal(locationString({ locations: ['Zurich', 'Berlin'] }), 'Zurich, Berlin');
  assert.equal(locationString({ normalizedLocations: [{ label: 'London' }, { value: 'Paris' }] }), 'London, Paris');
  assert.equal(locationString({ remote: true }), 'Remote');
  assert.equal(locationString({ remote: false }), '');
  assert.equal(locationString({}), '');
});

// ---------------------------------------------------------------------------
// normalizeConsiderJob — url absolutize, attribution, remote, date, drops
// ---------------------------------------------------------------------------

const ORIGIN = 'https://jobs.founderful.com';

test('normalizeConsiderJob: maps a row into the web-ui shape (absolute url kept)', () => {
  const n = normalizeConsiderJob(
    { title: 'AI Engineer', url: 'https://acme.com/jobs/1', companyName: 'Acme', locations: ['Remote'], timeStamp: '2026-01-02', remote: true },
    { origin: ORIGIN, company: OK_ENTRY },
  );
  assert.ok(n);
  assert.equal(n.title, 'AI Engineer');
  assert.equal(n.company, 'Acme');
  assert.equal(n.url, 'https://acme.com/jobs/1');
  assert.equal(n.location, 'Remote');
  assert.equal(n.isRemote, true);
  assert.equal(n.workplaceType, 'Remote');
  assert.equal(n.relocates, false);
  assert.equal(n.salary, '');
  assert.equal(n.snippet, '');
  assert.equal(n.source, 'consider');
  assert.equal(n.date, new Date(Date.parse('2026-01-02')).toISOString());
  assert.ok(n.id.startsWith('consider-'));
});

test('normalizeConsiderJob: absolutizes a relative url against the board origin', () => {
  const n = normalizeConsiderJob({ title: 'X', url: '/company/acme/job/42' }, { origin: ORIGIN });
  assert.equal(n.url, 'https://jobs.founderful.com/company/acme/job/42');
});

test('normalizeConsiderJob: falls back to applyUrl; drops rows with neither url', () => {
  const n = normalizeConsiderJob({ title: 'X', applyUrl: 'https://acme.com/apply/9' }, { origin: ORIGIN });
  assert.equal(n.url, 'https://acme.com/apply/9');
  assert.equal(normalizeConsiderJob({ title: 'No URL' }, { origin: ORIGIN }), null);
  assert.equal(normalizeConsiderJob(null, { origin: ORIGIN }), null);
});

test('normalizeConsiderJob: company falls back to the entry name when companyName absent', () => {
  const n = normalizeConsiderJob({ title: 'X', url: 'https://acme.com/1' }, { origin: ORIGIN, company: { name: 'Founderful' } });
  assert.equal(n.company, 'Founderful');
});

test('normalizeConsiderJob: workplaceType from the remote and hybrid flags; none for both flags, neither flag or no flags', () => {
  const row = (n, flags) => normalizeConsiderJob({ title: 'X', url: `https://a.com/${n}`, ...flags }, {});
  // remote only → Remote, hybrid only → Hybrid
  assert.equal(row(1, { remote: true, hybrid: false }).workplaceType, 'Remote');
  assert.equal(row(1, { remote: true, hybrid: false }).isRemote, true);
  assert.equal(row(2, { remote: false, hybrid: true }).workplaceType, 'Hybrid');
  assert.equal(row(2, { remote: false, hybrid: true }).isRemote, false);
  // both flags (a role that can be done either way) and neither (onsite or an
  // unflagged hybrid) set no type — a plain remote:false is NOT Onsite.
  for (const [n, flags] of [[3, { remote: true, hybrid: true }], [4, { remote: false }], [5, { remote: false, hybrid: false }], [6, {}]]) {
    const j = row(n, flags);
    assert.equal(j.workplaceType, '', `no workplaceType for ${JSON.stringify(flags)}`);
    assert.equal(j.isRemote, false, `not remote for ${JSON.stringify(flags)}`);
  }
});

test('normalizeConsiderJob: salary is the yearly figure as a display string; hourly/monthly/invalid → ""', () => {
  const pay = (minValue, maxValue, period = 'year', currency = 'EUR') => ({ minValue, maxValue, period: { value: period }, currency: { value: currency } });
  const sal = (salary) => normalizeConsiderJob({ title: 'X', url: 'https://a.com/s', salary }, {}).salary;

  assert.equal(sal(pay(90000, 120000)), '90000 - 120000 EUR');
  // a one-sided range fills the missing bound
  assert.equal(sal(pay(100000, null)), '100000 - 100000 EUR');
  assert.equal(sal(pay(null, 100000, 'year', 'usd')), '100000 - 100000 USD');
  // bounds posted the other way round are ordered min - max, as the parent does
  assert.equal(sal(pay(120000, 90000)), '90000 - 120000 EUR');
  // not annual, a zero/text bound, a missing or non-3-letter currency, or none at all
  assert.equal(sal(pay(50, 80, 'hour')), '');
  assert.equal(sal(pay(5000, 6000, 'month')), '');
  assert.equal(sal(pay(0, 0)), '');
  assert.equal(sal(pay('90000', '120000')), '');
  assert.equal(sal(pay(90000, 120000, 'year', '')), '');
  assert.equal(sal(pay(90000, 120000, 'year', 'euro')), '');
  assert.equal(sal(null), '');
  assert.equal(sal(undefined), '');
});

test('normalizeConsiderJob: an epoch-ms timeStamp maps to an ISO date; a 0 stamp → ""', () => {
  const ms = normalizeConsiderJob({ title: 'X', url: 'https://a.com/1', timeStamp: 1_700_000_000_000 }, {});
  assert.equal(ms.date, new Date(1_700_000_000_000).toISOString());
  const zero = normalizeConsiderJob({ title: 'X', url: 'https://a.com/2', timeStamp: 0 }, {});
  assert.equal(zero.date, '');
});

// ---------------------------------------------------------------------------
// fetchConsider — single POST, body/headers/redirect, normalize, dedupe, throws
// ---------------------------------------------------------------------------

// A fetchImpl that answers the anonymous GET /jobs handshake with an HTML page
// carrying a csrfToken + Set-Cookie, then the search POST with `jobs`.
function considerFetch(jobs, { cookie = 'sid=xyz', csrf = 'tok-abcd1234' } = {}) {
  const calls = [];
  const impl = async (url, opts = {}) => {
    calls.push({ url, opts });
    if ((opts.method || 'GET') === 'GET') {
      return {
        ok: true, status: 200,
        text: async () => `<script>{"csrfToken":"${csrf}","x":1}</script>`,
        headers: { getSetCookie: () => [`${cookie}; Path=/; HttpOnly`] },
      };
    }
    return { ok: true, status: 200, json: async () => ({ jobs }) };
  };
  return { impl, calls };
}

test('fetchConsider: GET /jobs handshake then a POST carrying the cookie + x-csrf-token', async () => {
  const { impl, calls } = considerFetch([
    { title: 'AI Eng', url: 'https://acme.com/x', companyName: 'Acme', locations: ['Remote'], timeStamp: '2026-01-02' },
  ]);
  const jobs = await fetchConsider(considerAdapter.buildEndpoint(OK_ENTRY), { fetchImpl: impl, company: OK_ENTRY });

  assert.equal(calls.length, 2); // handshake GET + search POST
  assert.equal(calls[0].url, 'https://jobs.founderful.com/jobs'); // handshake
  assert.equal((calls[0].opts.method || 'GET'), 'GET');
  assert.equal(calls[0].opts.redirect, 'error');

  const post = calls[1];
  assert.equal(post.url, 'https://jobs.founderful.com/api-boards/search-jobs');
  assert.equal(post.opts.method, 'POST');
  assert.equal(post.opts.redirect, 'error');
  assert.equal(post.opts.headers.referer, 'https://jobs.founderful.com/jobs');
  assert.equal(post.opts.headers.cookie, 'sid=xyz'); // from the handshake Set-Cookie
  assert.equal(post.opts.headers['x-csrf-token'], 'tok-abcd1234'); // from the HTML
  assert.deepEqual(JSON.parse(post.opts.body), { meta: { size: 500 }, board: { id: 'wingman', isParent: true }, query: { promoteFeatured: true } });

  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].company, 'Acme');
  assert.equal(jobs[0].source, 'consider');
});

test('fetchConsider: degrades to a POST with no CSRF headers when the handshake fails', async () => {
  const calls = [];
  const impl = async (url, opts = {}) => {
    calls.push({ url, opts });
    if ((opts.method || 'GET') === 'GET') throw new Error('handshake network fail');
    return { ok: true, status: 200, json: async () => ({ jobs: [] }) };
  };
  await fetchConsider(null, { fetchImpl: impl, company: OK_ENTRY });
  const post = calls.find((c) => c.opts.method === 'POST');
  assert.ok(post, 'POST still attempted after a failed handshake');
  assert.equal(post.opts.headers.cookie, undefined);
  assert.equal(post.opts.headers['x-csrf-token'], undefined);
});

test('fetchConsider: consider_size overrides the default meta.size', async () => {
  const { impl, calls } = considerFetch([]);
  await fetchConsider(null, { fetchImpl: impl, company: { ...OK_ENTRY, consider_size: 42 } });
  const post = calls.find((c) => c.opts.method === 'POST');
  assert.equal(JSON.parse(post.opts.body).meta.size, 42);
});

test('fetchConsider: attributes companyless rows to the entry name and dedupes by url', async () => {
  const fetchImpl = cannedJobs([
    { title: 'A', url: 'https://acme.com/1' },                         // no companyName → entry name
    { title: 'A dup', url: 'https://acme.com/1', companyName: 'Acme' }, // same url → dropped
    { title: 'B', applyUrl: 'https://acme.com/2', companyName: 'Beta' },
    { title: 'No URL' },                                                // dropped
  ]);
  const jobs = await fetchConsider(null, { fetchImpl, company: OK_ENTRY });
  assert.equal(jobs.length, 2); // dup + url-less dropped
  assert.equal(jobs[0].company, 'Founderful'); // fell back to entry name
  assert.equal(jobs[0].url, 'https://acme.com/1');
  assert.equal(jobs[1].company, 'Beta');
  assert.equal(jobs[1].url, 'https://acme.com/2');
});

test('fetchConsider: DEAD-BOARD — a fetch failure THROWS (single request, nothing succeeded)', async () => {
  const failing = async () => ({ ok: false, status: 503 });
  await assert.rejects(() => fetchConsider(null, { fetchImpl: failing, company: OK_ENTRY }), /HTTP 503/);

  const rejecting = async () => { throw new Error('board down'); };
  await assert.rejects(() => fetchConsider(null, { fetchImpl: rejecting, company: OK_ENTRY }), /board down/);
});

test('fetchConsider: rejects an unsafe careers_url BEFORE any fetch (SSRF)', async () => {
  let called = false;
  const fetchImpl = async () => { called = true; return { ok: true, status: 200, json: async () => ({ jobs: [] }) }; };
  await assert.rejects(
    () => fetchConsider(null, { fetchImpl, company: { name: 'Evil', consider_board: 'x', careers_url: 'https://169.254.169.254/jobs' } }),
    /public host|https/,
  );
  assert.equal(called, false); // guard fires before the network
});

test('fetchConsider: throws when consider_board is missing', async () => {
  const fetchImpl = async () => ({ ok: true, status: 200, json: async () => ({ jobs: [] }) });
  await assert.rejects(
    () => fetchConsider(null, { fetchImpl, company: { name: 'X', careers_url: 'https://jobs.founderful.com/jobs' } }),
    /consider_board/,
  );
});

test('fetchConsider: a 200 without a jobs array THROWS (wrong shape ≠ empty board)', async () => {
  await assert.rejects(
    () => fetchConsider(null, { fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({}) }), company: OK_ENTRY }),
    /Consider/,
  );
});

test('fetchConsider: raw jobs that ALL fail normalization throw (was: silently [])', async () => {
  const fetchImpl = cannedJobs([{ nope: 1 }, { title: 'No URL' }]);
  await assert.rejects(() => fetchConsider(null, { fetchImpl, company: OK_ENTRY }), /none parsed/);
});

test('fetchConsider: rows with an empty/blank title are dropped, not emitted title-less', async () => {
  const fetchImpl = cannedJobs([
    { title: '', url: 'https://acme.com/1', companyName: 'Acme' },
    { title: '   ', url: 'https://acme.com/2', companyName: 'Acme' },
    { title: 'Keeper', url: 'https://acme.com/3', companyName: 'Acme' },
  ]);
  const jobs = await fetchConsider(null, { fetchImpl, company: OK_ENTRY });
  assert.deepEqual(jobs.map((j) => j.title), ['Keeper']);
});

test('normalizeConsiderJob: job URLs must be https (javascript:/http: dropped)', () => {
  assert.equal(normalizeConsiderJob({ title: 'X', url: 'javascript:alert(1)', companyName: 'A' }, { origin: 'https://jobs.founderful.com' }), null);
  assert.equal(normalizeConsiderJob({ title: 'X', url: 'http://acme.com/1', companyName: 'A' }, { origin: 'https://jobs.founderful.com' }), null);
  assert.equal(normalizeConsiderJob({ title: 'X', url: 'https://acme.com/2', companyName: 'A' }, { origin: 'https://jobs.founderful.com' }).url, 'https://acme.com/2');
});

test('resolveOrigin: rejects an explicit port and *.localhost (SSRF hardening)', () => {
  assert.equal(resolveOrigin({ careers_url: 'https://jobs.founderful.com:8443/jobs' }), null);
  assert.equal(resolveOrigin({ careers_url: 'https://evil.localhost/jobs' }), null);
  assert.equal(resolveOrigin({ careers_url: 'https://jobs.founderful.com/jobs' }), 'https://jobs.founderful.com');
});

// ---------------------------------------------------------------------------
// parent #6467 — the whole board through meta.sequence + transient retries
// ---------------------------------------------------------------------------

const noSleep = async () => {};
const withWarnings = async (fn) => {
  const warnings = [];
  const orig = console.error;
  console.error = (...args) => { warnings.push(args.join(' ')); };
  try {
    return { value: await fn(), warnings };
  } finally {
    console.error = orig;
  }
};

// A walk impl: answers the anonymous GET /jobs handshake, then `pages` full
// pages of `size` rows, each answering the cursor `s<page+1>` while more pages
// remain. Records every POST body (meta) and query.
function walkFetch({ pages, size = 2, total, shape } = {}) {
  const bodies = [];
  const queries = [];
  const impl = async (_url, opts = {}) => {
    if ((opts.method || 'GET') === 'GET') {
      return {
        ok: true, status: 200,
        text: async () => '<script>{"csrfToken":"tok-abcd1234"}</script>',
        headers: { getSetCookie: () => ['sid=xyz; Path=/'] },
      };
    }
    const { meta, query } = JSON.parse(opts.body);
    const page = meta.sequence ? Number(meta.sequence.slice(1)) : 0;
    bodies.push(meta);
    queries.push(query);
    const row = (i) => ({ title: `T${page}-${i}`, url: `https://jobs.acmevc.example/j${page}-${i}`, companyName: 'Acme' });
    const response = { jobs: Array.from({ length: size }, (_, i) => row(i)), ...(total === undefined ? {} : { total }) };
    if (page + 1 < pages) response.meta = { sequence: `s${page + 1}` };
    const shaped = shape ? shape(page, response, row) : response;
    return { ok: true, status: 200, json: async () => shaped };
  };
  return { impl, bodies, queries };
}

test('fetchConsider: consider_size is clamped to 1000 (the API 500s above it)', async () => {
  const { impl, bodies } = walkFetch({ pages: 1, size: 1, total: 1 });
  await fetchConsider(null, { fetchImpl: impl, company: { ...OK_ENTRY, consider_size: 5000 }, sleep: noSleep });
  assert.equal(bodies[0].size, 1000);
  const { impl: atMax, bodies: atMaxBodies } = walkFetch({ pages: 1, size: 1, total: 1 });
  await fetchConsider(null, { fetchImpl: atMax, company: { ...OK_ENTRY, consider_size: 1000 }, sleep: noSleep });
  assert.equal(atMaxBodies[0].size, 1000);
});

test('fetchConsider: follows meta.sequence to the end of the board, waiting between pages', async () => {
  const { impl, bodies } = walkFetch({ pages: 3, size: 2, total: 6 });
  const delays = [];
  const { value: jobs, warnings } = await withWarnings(() => fetchConsider(null, {
    fetchImpl: impl,
    company: { ...OK_ENTRY, consider_size: 2 },
    sleep: async (ms) => { delays.push(ms); },
  }));
  assert.equal(jobs.length, 6);
  assert.deepEqual(warnings, [], 'a walk that reaches the end never warns');
  assert.equal(jobs.truncated, undefined, 'a board read to its end is not marked');
  assert.deepEqual(bodies, [{ size: 2 }, { size: 2, sequence: 's1' }, { size: 2, sequence: 's2' }]);
  assert.deepEqual(delays, [250, 250], 'the courtesy pause sits between pages, not before the first');
});

test('fetchConsider: stops at a short page and at a cursor that does not move', async () => {
  // A short page means the board ended there, even when it carries a cursor.
  const short = walkFetch({ pages: 3, size: 2, total: 6, shape: (_p, response, row) => ({ ...response, jobs: [row(0)] }) });
  const shortRun = await withWarnings(() => fetchConsider(null, { fetchImpl: short.impl, company: { ...OK_ENTRY, consider_size: 2 }, sleep: noSleep }));
  assert.equal(short.bodies.length, 1);
  assert.equal(shortRun.warnings.length, 0);

  const stuck = walkFetch({ pages: 3, size: 2, total: 6, shape: (_p, response) => ({ ...response, meta: { sequence: 's1' } }) });
  const stuckRun = await withWarnings(() => fetchConsider(null, { fetchImpl: stuck.impl, company: { ...OK_ENTRY, consider_size: 2 }, sleep: noSleep }));
  assert.equal(stuck.bodies.length, 2, 'a cursor equal to the one already sent ends the walk');
  assert.equal(stuckRun.warnings.length, 0);
});

test('fetchConsider: warns when max_pages ends the walk with a cursor left, and marks the board page-cap', async () => {
  const { impl } = walkFetch({ pages: 5, size: 2, total: 10 });
  const { value: jobs, warnings } = await withWarnings(() => fetchConsider(null, {
    fetchImpl: impl,
    company: { ...OK_ENTRY, consider_size: 2, max_pages: 2 },
    sleep: noSleep,
  }));
  assert.equal(jobs.length, 4);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /Founderful truncated at max_pages=2 \(4 of 10 jobs\) — raise max_pages on this entry for more/);
  assert.equal(jobs.truncated?.reason, 'page-cap', 'the partly-read board says so to the scanner');
  assert.equal(jobs.truncated?.fetched, 4);
});

test('fetchConsider: no cap warning and no mark when the board ends exactly at max_pages', async () => {
  const { impl } = walkFetch({ pages: 2, size: 2, total: 4 });
  const { value: jobs, warnings } = await withWarnings(() => fetchConsider(null, {
    fetchImpl: impl,
    company: { ...OK_ENTRY, consider_size: 2, max_pages: 2 },
    sleep: noSleep,
  }));
  assert.deepEqual(warnings, []);
  assert.equal(jobs.truncated, undefined);
});

test('fetchConsider: at the 100-page hard cap the warning names it instead of advising a raise', async () => {
  const { impl } = walkFetch({ pages: 200, size: 2, total: 400 });
  const { value: jobs, warnings } = await withWarnings(() => fetchConsider(null, {
    fetchImpl: impl,
    company: { ...OK_ENTRY, consider_size: 2, max_pages: 5000 },
    sleep: noSleep,
  }));
  assert.equal(jobs.length, 200, 'max_pages is clamped to the hard cap (100 pages × 2 rows)');
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /truncated at max_pages=100 \(200 of 400 jobs\) — the 100-page hard cap, so raising max_pages reads no more/);
  assert.doesNotMatch(warnings[0], /raise max_pages on this entry/);
});

test('fetchConsider: a later page failing after its retries keeps the rows read and warns', async () => {
  const http429 = Object.assign(new Error('HTTP 429'), { status: 429 });
  let posts = 0;
  const impl = async (_url, opts = {}) => {
    if ((opts.method || 'GET') === 'GET') {
      return {
        ok: true, status: 200,
        text: async () => '<script>{"csrfToken":"tok-abcd1234"}</script>',
        headers: { getSetCookie: () => ['sid=xyz; Path=/'] },
      };
    }
    posts++;
    if (posts === 1) {
      return { ok: true, status: 200, json: async () => ({ jobs: [
        { title: 'T0-0', url: 'https://jobs.acmevc.example/j0-0', companyName: 'Acme' },
        { title: 'T0-1', url: 'https://jobs.acmevc.example/j0-1', companyName: 'Acme' },
      ], total: 10, meta: { sequence: 's1' } }) };
    }
    throw http429;
  };
  const { value: jobs, warnings } = await withWarnings(() => fetchConsider(null, {
    fetchImpl: impl,
    company: { ...OK_ENTRY, consider_size: 2 },
    sleep: noSleep,
  }));
  assert.equal(jobs.length, 2, 'page 1 kept, the failing page 2 contributed nothing');
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /truncated at page 2 of 10 after 3 attempts \(2 jobs\): HTTP 429/,
    'the warning names the failed page, the attempts the retry helper really made, and the rows kept');
  assert.equal(jobs.truncated?.reason, 'fetch-error', 'the partly-read board says so to the scanner');
  assert.equal(jobs.truncated?.fetched, 2);
});

test('fetchConsider: page 0 failing still throws after its retries (dead-board contract)', async () => {
  const http500 = Object.assign(new Error('HTTP 500'), { status: 500 });
  let posts = 0;
  const impl = async (_url, opts = {}) => {
    if ((opts.method || 'GET') === 'GET') {
      return { ok: true, status: 200, text: async () => '', headers: { getSetCookie: () => [] } };
    }
    posts++;
    throw http500;
  };
  await assert.rejects(
    () => fetchConsider(null, { fetchImpl: impl, company: OK_ENTRY, sleep: noSleep }),
    /HTTP 500/,
  );
  assert.equal(posts, 3, 'the shared retry budget (2 retries) ran before the throw');
});

// ---------------------------------------------------------------------------
// parent #7698 — consider_posted_since, the board's own "Posted" window
// ---------------------------------------------------------------------------

test('fetchConsider: consider_posted_since rides query.postedSince on every page and reads the window to its end', async () => {
  const { impl, queries } = walkFetch({ pages: 3, size: 2, total: 6 });
  const { value: jobs, warnings } = await withWarnings(() => fetchConsider(null, {
    fetchImpl: impl,
    company: { ...OK_ENTRY, consider_size: 2, consider_posted_since: ' P7D ' },
    sleep: noSleep,
  }));
  assert.equal(jobs.length, 6);
  assert.equal(jobs.truncated, undefined);
  assert.deepEqual(warnings, []);
  assert.equal(queries.length, 3);
  for (const q of queries) assert.deepEqual(q, { promoteFeatured: true, postedSince: 'P7D' });
});

test('fetchConsider: sends no postedSince without consider_posted_since', async () => {
  const { impl, queries } = walkFetch({ pages: 2, size: 2, total: 4 });
  await fetchConsider(null, { fetchImpl: impl, company: { ...OK_ENTRY, consider_size: 2 }, sleep: noSleep });
  for (const q of queries) assert.deepEqual(q, { promoteFeatured: true });
});

test('fetchConsider: a windowed read cut at max_pages is marked page-cap', async () => {
  const { impl, queries } = walkFetch({ pages: 5, size: 2, total: 10 });
  const { value: jobs } = await withWarnings(() => fetchConsider(null, {
    fetchImpl: impl,
    company: { ...OK_ENTRY, consider_size: 2, max_pages: 2, consider_posted_since: 'P30D' },
    sleep: noSleep,
  }));
  assert.equal(queries.length, 2);
  assert.equal(jobs.truncated?.reason, 'page-cap');
});

test('fetchConsider: accepts ISO 8601 durations for consider_posted_since', async () => {
  for (const duration of ['P7D', 'P2W', 'P1M', 'PT12H', 'P1DT12H', 'P1Y2M3DT4H5M6S']) {
    const { impl, queries } = walkFetch({ pages: 1, size: 2, total: 2 });
    await fetchConsider(null, { fetchImpl: impl, company: { ...OK_ENTRY, consider_size: 2, consider_posted_since: duration }, sleep: noSleep });
    assert.equal(queries[0]?.postedSince, duration, `accepts ${duration}`);
  }
});

test('fetchConsider: refuses a consider_posted_since that is not an ISO 8601 duration, before any request', async () => {
  for (const bad of ['7d', 'P', 'PT', 'P7', 'P1DT', '7', 'week', 'P-1D', 7, true]) {
    let calls = 0;
    const fetchImpl = async () => { calls++; return { ok: true, status: 200, json: async () => ({ jobs: [] }) }; };
    await assert.rejects(
      () => fetchConsider(null, { fetchImpl, company: { ...OK_ENTRY, consider_posted_since: bad }, sleep: noSleep }),
      /consider_posted_since must be an ISO 8601 duration/,
      `rejects ${JSON.stringify(bad)}`,
    );
    assert.equal(calls, 0, `no request goes out for ${JSON.stringify(bad)}`);
  }
});

test('fetchConsider: treats an empty consider_posted_since as not set', async () => {
  const { impl, queries } = walkFetch({ pages: 1, size: 2, total: 2 });
  await fetchConsider(null, { fetchImpl: impl, company: { ...OK_ENTRY, consider_size: 2, consider_posted_since: '' }, sleep: noSleep });
  assert.deepEqual(queries[0], { promoteFeatured: true });
});
