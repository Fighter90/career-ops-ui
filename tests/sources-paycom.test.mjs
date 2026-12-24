/**
 * Paycom source (parent #7731 port — the per-company Paycom ATS board) —
 * CI-isolated suite.
 *
 * Fixtures follow the live shape: the career page embeds an anonymous JWT and
 * the tenant's `atsPortalMantleServiceUrl`; the second hop is a POST to
 * `<service>/api/ats/job-posting-previews/search` answering
 * `{ jobPostingPreviews: [{ jobId, jobTitle, locations, description, postedOn,
 * positionType, remoteType, isHotJob }], jobPostingPreviewsCount }`.
 *
 * No network: every case runs on a fake `fetchImpl` returning hand-rolled
 * response stubs.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  meta,
  resolvePaycomClientKey,
  careerPageUrl,
  assertPaycomUrl,
  extractPaycomSession,
  parsePaycom,
  fetchPaycom,
} from '../server/lib/sources/paycom.mjs';
import { paycomAdapter } from '../server/lib/portals/adapters/paycom.mjs';

const KEY = '0123456789ABCDEF0123456789ABCDEF';
const CAREERS = `https://www.paycomonline.net/v4/ats/web.php/portal/${KEY}/career-page`;
const SVC = 'https://portal-applicant-tracking.us-cent.paycomonline.net/';
const JWT = ['eyJ0eXAiOiJKV1QiLCJhbGciOiJSUzI1NiJ9', 'e30', 'c2ln'].join('.');

const pageHtml = (svc = SVC) =>
  '<script>window.__data = {"anonToken":"' + JWT + '",' +
  '"atsPortalMantleServiceUrl":"' + svc.replace(/\\/g, '\\\\').replace(/\//g, '\\/') + '"};</script>';

const row = (jobId, jobTitle, locations = 'Springfield, IL 62701') => ({
  jobId, jobTitle, positionType: '', remoteType: '', locations,
  description: 'A short teaser...', postedOn: '', isHotJob: false,
});

const okText = (body) => ({ ok: true, status: 200, headers: { get: () => null }, text: async () => body });
const okJson = (body) => ({ ok: true, status: 200, headers: { get: () => null }, json: async () => body });

function makeFetch({ payload = { jobPostingPreviews: [], jobPostingPreviewsCount: 0 }, html = pageHtml() } = {}) {
  const calls = [];
  const impl = async (url, opts = {}) => {
    calls.push({ url, opts });
    if (opts.method === 'POST') return okJson(payload);
    return okText(html);
  };
  return { calls, impl };
}

const entry = { name: 'Acme', careers_url: CAREERS };

const fetchAs = async (payload, { html, company = entry } = {}) => {
  const { calls, impl } = makeFetch({ payload, html });
  const jobs = await fetchPaycom(CAREERS, { fetchImpl: impl, company });
  return { jobs, calls };
};

test('paycom: meta and adapter identity', () => {
  assert.deepEqual(meta, { value: 'paycom', label: 'Paycom', region: 'en' });
  assert.equal(paycomAdapter.id, 'paycom');
  assert.equal(paycomAdapter.label, 'Paycom');
});

test('paycom: the client key resolves from the careers path, a posting link and the explicit field', () => {
  assert.equal(resolvePaycomClientKey({ name: 'X', careers_url: CAREERS }), KEY);
  assert.equal(
    resolvePaycomClientKey({ name: 'X', careers_url: `https://www.paycomonline.net/v4/ats/web.php/portal/${KEY}/jobs/101` }),
    KEY,
    'a posting link resolves to its tenant',
  );
  assert.equal(resolvePaycomClientKey({ name: 'X', client_key: KEY }), KEY, 'explicit client_key honoured');
  assert.equal(careerPageUrl(KEY), CAREERS);
});

test('paycom: junk entries never throw and resolve to null', () => {
  const junk = [
    { careers_url: 'https://www.paycomonline.net/v4/ats/web.php/foo' },
    { careers_url: `https://evil.example.com/v4/ats/web.php/portal/${KEY}/career-page` },
    { careers_url: `https://www.paycomonline.net.evil.example/v4/ats/web.php/portal/${KEY}/career-page` },
    { careers_url: `http://www.paycomonline.net/v4/ats/web.php/portal/${KEY}/career-page` },
    { careers_url: 'https://www.paycomonline.net/v4/ats/web.php/portal/not-hex!/career-page' },
    { careers_url: 'not a url' },
    { careers_url: 42 },
    { careers_url: null },
    { client_key: `${KEY.slice(0, 15)}` },
    {},
    null,
  ];
  for (const e of junk) {
    assert.equal(resolvePaycomClientKey(e), null, JSON.stringify(e));
    assert.equal(paycomAdapter.buildEndpoint(e), null, JSON.stringify(e));
  }
});

test('paycom: assertPaycomUrl keeps the fetch on https and the exact host', () => {
  assert.equal(assertPaycomUrl(CAREERS), CAREERS);
  assert.throws(() => assertPaycomUrl(`http://www.paycomonline.net/v4/ats/web.php/portal/${KEY}/career-page`), /HTTPS/);
  assert.throws(() => assertPaycomUrl('https://www.paycomonline.net.evil.example/x'), /untrusted hostname/);
  assert.throws(() => assertPaycomUrl('not a url'), /invalid URL/);
});

test('paycom: extractPaycomSession pulls the anonymous JWT and unescapes the service url', () => {
  const session = extractPaycomSession(pageHtml());
  assert.equal(session.jwt, JWT);
  assert.equal(session.serviceUrl, SVC, 'escaped slashes decoded, trailing slash kept');
  assert.equal(extractPaycomSession(pageHtml('https://portal-applicant-tracking.us-cent.paycomonline.net')).serviceUrl,
    'https://portal-applicant-tracking.us-cent.paycomonline.net/', 'a missing trailing slash is added');
  assert.equal(extractPaycomSession('<html>no token here</html>'), null, 'no token → null');
  assert.equal(extractPaycomSession(`<script>{"anonToken":"${JWT}"}</script>`), null, 'no service url → null');
  assert.equal(extractPaycomSession(null), null);
});

test('paycom: fetch normalizes rows to the scan row contract', async () => {
  const { jobs } = await fetchAs({
    jobPostingPreviews: [
      row(101, 'Relationship Banker', 'Main Branch - Springfield, IL 62701'),
      row(102, ''),
      row(101, 'Duplicate'),
      row(null, 'No id'),
      row(103, '  Teller  ', ''),
    ],
    jobPostingPreviewsCount: 5,
  });
  assert.equal(jobs.length, 2, 'empty title, duplicate and missing id dropped');

  const [a, b] = jobs;
  assert.equal(a.url, `https://www.paycomonline.net/v4/ats/web.php/portal/${KEY}/jobs/101`);
  assert.equal(a.title, 'Relationship Banker');
  assert.equal(a.company, 'Acme');
  assert.equal(a.location, 'Main Branch - Springfield, IL 62701');
  assert.equal(a.source, 'paycom');
  assert.equal(a.id, 'paycom-101');
  assert.equal(a.salary, '');
  assert.equal(a.isRemote, false);
  assert.equal(a.workplaceType, '');
  assert.equal(a.relocates, false);
  assert.equal(a.date, '');
  assert.equal(a.snippet, '');
  assert.equal('description' in a, false, 'the preview teaser is not used as description');

  assert.equal(b.title, 'Teller', 'title trimmed');
  assert.equal(b.location, '', 'empty location kept empty');
});

test("paycom: both requests pass redirect: 'error' and the search POSTs to the service url with the page token", async () => {
  const { jobs, calls } = await fetchAs({ jobPostingPreviews: [row(101, 'A')], jobPostingPreviewsCount: 1 });
  assert.equal(jobs.length, 1);
  assert.equal(calls.length, 2);
  assert.ok(calls.every((c) => c.opts.redirect === 'error'), 'both requests refuse redirects');
  assert.equal(calls[0].url, CAREERS);
  const post = calls[1];
  assert.equal(post.url, `${SVC}api/ats/job-posting-previews/search`);
  assert.equal(post.opts.method, 'POST');
  assert.equal(post.opts.headers.authorization, JWT);
  assert.equal(post.opts.headers['content-type'], 'application/json');
  const body = JSON.parse(post.opts.body);
  assert.equal(body.skip, 0);
  assert.equal(body.take, 200);
  assert.deepEqual(Object.keys(body.filtersForQuery).sort(), [
    'categories', 'distanceFrom', 'educationLevels', 'keywordSearchText', 'location',
    'otherFilters', 'positionTypes', 'shiftTypes', 'sortOption', 'travelTypes', 'workEnvironments',
  ]);
});

test('paycom: listingIdentity is paycom/<client key>/<jobId>', async () => {
  const { jobs } = await fetchAs({ jobPostingPreviews: [row(101, 'A'), row('104', 'String id')] });
  const [numeric, str] = jobs;
  assert.deepEqual(numeric.listingIdentity, { ats_provider: 'paycom', board_slug: KEY, posting_id: '101' });
  assert.deepEqual(str.listingIdentity, { ats_provider: 'paycom', board_slug: KEY, posting_id: '104' },
    'a string jobId keeps its identity uncoerced');
});

test('paycom: odd job ids leave listingIdentity off but keep the row', () => {
  for (const bad of [' 104', '104 ', 'a\nb', 1.5, 0, -3]) {
    const [r] = parsePaycom({ jobPostingPreviews: [row(bad, 'Odd id')] }, KEY, 'Acme');
    assert.ok(r, `row for ${JSON.stringify(bad)} should survive`);
    assert.equal('listingIdentity' in r, false, JSON.stringify(bad));
  }
});

test('paycom: rows with a non-string, non-number jobId are skipped, the rest kept', () => {
  const jobs = parsePaycom({ jobPostingPreviews: [
    row({ toString: null }, 'Object id'),
    row([7], 'Array id'),
    row(true, 'Boolean id'),
    row(201, 'Good'),
  ] }, KEY, 'Acme');
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].title, 'Good');
});

test('paycom: a reported total above the rows read marks the board truncated and warns once', async () => {
  const origWarn = console.warn;
  const warnings = [];
  console.warn = (m) => warnings.push(String(m));
  try {
    const { jobs: capped } = await fetchAs({ jobPostingPreviews: [row(1, 'A'), row(2, 'B')], jobPostingPreviewsCount: 5 });
    assert.equal(capped.length, 2);
    assert.deepEqual(capped.truncated, { fetched: 2, total: 5, reason: 'page-cap' });
    assert.equal(warnings.length, 1);

    const { jobs: whole } = await fetchAs({ jobPostingPreviews: [row(1, 'A'), row(2, 'B')], jobPostingPreviewsCount: 2 });
    assert.equal('truncated' in whole, false, 'a complete board is not marked');
  } finally {
    console.warn = origWarn;
  }
});

test('paycom: the guards run before the search request', async () => {
  // service url off paycomonline.net — the page's own regex accepts a host
  // that ENDS in the vendor label without a dot boundary ("evilpaycomonline.net"),
  // so this pins the source's own suffix check, not just the extraction regex.
  const offHost = makeFetch({ payload: { jobPostingPreviews: [] }, html: pageHtml('https://evilpaycomonline.net/') });
  await assert.rejects(
    () => fetchPaycom(CAREERS, { fetchImpl: offHost.impl, company: entry }),
    /untrusted service host/,
  );
  assert.equal(offHost.calls.some((c) => c.opts.method === 'POST'), false);
  assert.equal(offHost.calls.length, 1, 'only the career page was read');

  // a page without a token
  const tokenless = makeFetch({ payload: { jobPostingPreviews: [] }, html: '<html>maintenance</html>' });
  await assert.rejects(
    () => fetchPaycom(CAREERS, { fetchImpl: tokenless.impl, company: entry }),
    /no anonymous token/,
  );
  assert.equal(tokenless.calls.some((c) => c.opts.method === 'POST'), false);

  // an endpoint that names no client key
  const noKey = makeFetch();
  await assert.rejects(
    () => fetchPaycom('https://www.paycomonline.net/v4/ats/web.php/foo', { fetchImpl: noKey.impl, company: { name: 'Bad' } }),
    /cannot derive client key/,
  );
  assert.equal(noKey.calls.length, 0, 'a bad entry never reaches the network');

  // a foreign endpoint host
  const foreign = makeFetch();
  await assert.rejects(
    () => fetchPaycom('https://evil.example.com/x', { fetchImpl: foreign.impl, company: entry }),
    /untrusted hostname/,
  );
  assert.equal(foreign.calls.length, 0);
});

test('paycom: an empty board is [], a broken envelope throws naming jobPostingPreviews', async () => {
  const { jobs } = await fetchAs({ jobPostingPreviews: [], jobPostingPreviewsCount: 0 });
  assert.deepEqual(jobs, []);

  for (const [label, payload] of [
    ['null', null],
    ['{}', {}],
    ['non-array', { jobPostingPreviews: 'nope' }],
    ['string', ''],
  ]) {
    await assert.rejects(
      () => fetchAs(payload),
      /jobPostingPreviews/,
      `${label} body names the envelope`,
    );
  }
});

test('paycom: adapter matches Paycom tenants and explicit provider entries, buildEndpoint never throws', () => {
  assert.equal(paycomAdapter.matches({ name: 'Acme', careers_url: CAREERS }), true);
  assert.equal(paycomAdapter.matches({ name: 'Acme', client_key: KEY }), true);
  assert.equal(paycomAdapter.matches({ name: 'Acme', provider: 'paycom', careers_url: 'https://careers.acme.example/' }), true,
    'an explicit provider entry needs no portal url');
  assert.equal(paycomAdapter.matches({ name: 'Acme', careers_url: 'https://careers.acme.example/' }), false);
  assert.equal(paycomAdapter.matches({}), false);
  assert.equal(paycomAdapter.matches(null), false);

  assert.equal(paycomAdapter.buildEndpoint({ name: 'Acme', careers_url: CAREERS }), CAREERS);
  assert.equal(
    paycomAdapter.buildEndpoint({ name: 'Acme', careers_url: `https://www.paycomonline.net/v4/ats/web.php/portal/${KEY}/jobs/101` }),
    CAREERS,
    'a posting link builds the board’s career page',
  );
  assert.equal(paycomAdapter.buildEndpoint({ name: 'Acme', provider: 'paycom', client_key: KEY }), CAREERS);
  assert.equal(paycomAdapter.buildEndpoint({}), null);
});
