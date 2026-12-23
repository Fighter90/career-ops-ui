/**
 * InHire source — CI-isolated tests (fake fetchImpl, no network).
 *
 * Ported from the parent's tests/providers/inhire.test.mjs (career-ops #7276)
 * and adapted to the web-ui source contract: the tenant lives on the row's
 * hostname, workplaceType is capitalized for the SPA filter, and the row is a
 * scan row (`date` / `snippet` empty — the list endpoint carries neither).
 *
 * InHire is a per-tenant ATS: `https://<tenant>.inhire.app`, served by the
 * fixed public API `https://api.inhire.app/job-posts/public/pages` with the
 * tenant in an `X-Tenant` header. One request per tenant, no pagination.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  meta,
  INHIRE_HOST_RE,
  INHIRE_API_URL,
  assertInhireApiUrl,
  resolveInhireTenant,
  parseInhireResponse,
  inhireListingIdentity,
  fetchInhire,
} from '../server/lib/sources/inhire.mjs';
import { inhireAdapter } from '../server/lib/portals/adapters/inhire.mjs';
import { BROWSER_LIKE_USER_AGENT } from '../server/lib/http-json.mjs';

const ENTRY = { name: 'Acme', careers_url: 'https://acme.inhire.app' };
const UUID_A = '7c1f0a2e-0000-4000-8000-000000000001';
const UUID_B = '7c1f0a2e-0000-4000-8000-000000000002';

/** The list shape InHire returns (fictional tenant and ids). */
const page = (rows) => ({ tenantName: 'Acme Ltda', about: '<p>About</p>', jobsPage: rows });
const row = (id, title, extra = {}) => ({
  careerPageId: 'default',
  careerPageIds: ['default'],
  displayName: title,
  jobId: id,
  status: 'published',
  workplaceType: 'Hybrid',
  location: 'São Paulo, SP, BR',
  ...extra,
});

/** A fetchImpl that records every call and answers with `reply(url, opts)`. */
function makeFetch(reply) {
  const calls = [];
  const fetchImpl = async (url, opts) => {
    calls.push({ url, opts });
    return { ok: true, status: 200, headers: { get: () => null }, json: async () => reply(url, opts) };
  };
  return { calls, fetchImpl };
}

// ---------------------------------------------------------------------------
// meta
// ---------------------------------------------------------------------------

test('meta: the source registers as inhire / InHire / en', () => {
  assert.deepEqual(meta, { value: 'inhire', label: 'InHire', region: 'en' });
});

// ---------------------------------------------------------------------------
// fetch(): normalization, header, redirect
// ---------------------------------------------------------------------------

test('fetchInhire: one list request to the fixed API URL, tenant in X-Tenant, redirect error', async () => {
  const { calls, fetchImpl } = makeFetch(() => page([
    row(UUID_A, '  [Vendas] Consultor Sênior  ', { workplaceType: 'On-site' }),
    row(UUID_B, 'Analista de Dados', { workplaceType: 'Remote', location: 'Remoto' }),
    row('7c1f0a2e-0000-4000-8000-000000000003', 'Engenheira de Software', { workplaceType: 'Unspecified' }),
  ]));
  const jobs = await fetchInhire(INHIRE_API_URL, { fetchImpl, company: ENTRY });

  assert.equal(calls.length, 1, 'a list-only source makes exactly one request');
  assert.equal(calls[0].url, 'https://api.inhire.app/job-posts/public/pages');
  assert.equal(calls[0].opts.headers['X-Tenant'], 'acme');
  assert.equal(calls[0].opts.headers['user-agent'], BROWSER_LIKE_USER_AGENT);
  assert.equal(calls[0].opts.redirect, 'error');

  assert.equal(jobs.length, 3, 'every published row is returned');
  const [a, b, c] = jobs;

  assert.equal(a.title, '[Vendas] Consultor Sênior', 'the title is trimmed');
  assert.equal(a.url, 'https://acme.inhire.app/vagas/7c1f0a2e-0000-4000-8000-000000000001/vendas-consultor-senior');
  assert.equal(a.company, 'Acme', 'company comes from the portal entry');
  assert.equal(a.location, 'São Paulo, SP, BR');
  assert.equal(a.workplaceType, 'Onsite');
  assert.equal(a.isRemote, false);
  assert.equal(a.source, 'inhire');
  assert.match(a.id, /inhire/);

  assert.equal(b.workplaceType, 'Remote');
  assert.equal(b.isRemote, true);
  assert.equal(c.workplaceType, undefined, 'Unspecified is omitted, not invented');
  assert.equal(c.isRemote, false);

  const hybrid = parseInhireResponse(page([row(UUID_A, 'Hybrid role')]), 'Acme', 'acme')[0];
  assert.equal(hybrid.workplaceType, 'Hybrid');
  assert.equal(hybrid.isRemote, false);
});

test('fetchInhire: list-only — no date, no snippet/description from the list response', async () => {
  const { fetchImpl } = makeFetch(() => page([row(UUID_A, 'Analista de Dados')]));
  const [job] = await fetchInhire(INHIRE_API_URL, { fetchImpl, company: ENTRY });
  assert.equal(job.date, '');
  assert.equal(job.snippet, '');
  assert.equal('description' in job, false);
});

test('fetchInhire: the company falls back to the payload tenantName when the entry has none', () => {
  const [job] = parseInhireResponse(page([row(UUID_A, 'Dev')]), '', 'acme');
  assert.equal(job.company, 'Acme Ltda');
});

test('fetchInhire: the URL slug follows the title (NFD-folded, non-alphanumerics to dashes)', () => {
  const [job] = parseInhireResponse(page([row(UUID_A, '[Vendas] Consultor Sênior')]), 'Acme', 'acme');
  assert.equal(job.url, `https://acme.inhire.app/vagas/${UUID_A}/vendas-consultor-senior`);
  const [fallback] = parseInhireResponse(page([row(UUID_A, '***')]), 'Acme', 'acme');
  assert.equal(fallback.url, `https://acme.inhire.app/vagas/${UUID_A}/vaga`, 'an unsluggable title falls back to vaga');
});

// ---------------------------------------------------------------------------
// rows the parser drops
// ---------------------------------------------------------------------------

test('parseInhireResponse: drops unpublished, untitled, id-less and non-object rows', () => {
  const jobs = parseInhireResponse(page([
    row('id-ok', 'Kept'),
    row('id-draft', 'Draft', { status: 'draft' }),
    row('id-nostatus', 'No status', { status: undefined }),
    row('id-blank', '   '),
    row('', 'Empty id'),
    row(undefined, 'No id'),
    row(42, 'Numeric id'),
    null,
    'not an object',
  ]), 'Acme', 'acme');
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].title, 'Kept');
});

test('parseInhireResponse: a lone-surrogate jobId drops just that row', () => {
  const jobs = parseInhireResponse(page([
    row('\uD800', 'Broken id'),
    row(UUID_A, 'Fine'),
  ]), 'Acme', 'acme');
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].title, 'Fine');
});

// ---------------------------------------------------------------------------
// empty vs broken
// ---------------------------------------------------------------------------

test('fetchInhire: a live tenant with jobsPage: [] reads as an empty board', async () => {
  const { fetchImpl } = makeFetch(() => page([]));
  assert.deepEqual(await fetchInhire(INHIRE_API_URL, { fetchImpl, company: ENTRY }), []);
});

test('fetchInhire: a 200 with the wrong shape THROWS instead of reading as an empty board', async () => {
  for (const [label, body] of [
    ['missing jobsPage', { tenantName: 'Acme' }],
    ['jobsPage as object', { jobsPage: {} }],
    ['null body', null],
    ['string body', 'oops'],
  ]) {
    const { fetchImpl } = makeFetch(() => body);
    await assert.rejects(
      () => fetchInhire(INHIRE_API_URL, { fetchImpl, company: ENTRY }),
      /InHire/,
      `${label} must throw a named shape error`,
    );
  }
});

// ---------------------------------------------------------------------------
// 404 unknown tenant, other errors unwrapped
// ---------------------------------------------------------------------------

test('fetchInhire: a 404 becomes a named tenant error that keeps status 404', async () => {
  const notFound = Object.assign(new Error('HTTP 404'), { status: 404 });
  const fetchImpl = async () => { throw notFound; };
  await assert.rejects(
    () => fetchInhire(INHIRE_API_URL, { fetchImpl, company: ENTRY }),
    (err) => {
      assert.equal(err.status, 404);
      assert.match(err.message, /tenant "acme" not found/);
      return true;
    },
  );
});

test('fetchInhire: other HTTP errors are rethrown unwrapped', async () => {
  const serverError = Object.assign(new Error('HTTP 503'), { status: 503 });
  const fetchImpl = async () => { throw serverError; };
  await assert.rejects(
    () => fetchInhire(INHIRE_API_URL, { fetchImpl, company: ENTRY }),
    (err) => err === serverError,
  );
});

// ---------------------------------------------------------------------------
// guard runs before any request
// ---------------------------------------------------------------------------

test('fetchInhire: an underivable tenant throws before any request', async () => {
  for (const [label, company] of [
    ['untrusted host', { name: 'X', careers_url: 'https://evil.example/acme.inhire.app' }],
    ['InHire API host', { name: 'X', careers_url: 'https://api.inhire.app' }],
    ['non-https', { name: 'X', careers_url: 'http://acme.inhire.app' }],
    ['missing entry', undefined],
  ]) {
    let calls = 0;
    const fetchImpl = async () => { calls += 1; return { ok: true, status: 200, json: async () => page([]) }; };
    await assert.rejects(
      () => fetchInhire(INHIRE_API_URL, { fetchImpl, company }),
      /cannot derive tenant/,
      label,
    );
    assert.equal(calls, 0, `${label}: no request may leave before the tenant is validated`);
  }
});

// ---------------------------------------------------------------------------
// tenant detection (source + adapter)
// ---------------------------------------------------------------------------

test('resolveInhireTenant: three career-page forms and an explicit api: all resolve', () => {
  const cases = [
    ['https://acme.inhire.app', 'acme'],
    ['https://acme.inhire.app/vagas/1234/analista', 'acme'],
    ['https://acme-brasil.inhire.app/?utm=x', 'acme-brasil'],
  ];
  for (const [url, want] of cases) {
    assert.equal(resolveInhireTenant({ name: 'Acme', careers_url: url }), want, url);
    assert.equal(inhireAdapter.buildEndpoint({ name: 'Acme', careers_url: url }), INHIRE_API_URL, url);
  }
  assert.equal(resolveInhireTenant({ name: 'Acme', api: 'https://acme.inhire.app' }), 'acme');
  assert.equal(inhireAdapter.buildEndpoint({ name: 'Acme', api: 'https://acme.inhire.app' }), INHIRE_API_URL);
});

test('resolveInhireTenant: rejects everything that is not an https <tenant>.inhire.app host', () => {
  const rejected = [
    ['non-https', 'http://acme.inhire.app'],
    ['other host', 'https://example.com/careers'],
    ['inhire.app in the path', 'https://evil.example/acme.inhire.app'],
    ['suffix spoof', 'https://acme.inhire.app.evil.example'],
    ['prefix spoof', 'https://evilinhire.app'],
    ['InHire API host', 'https://api.inhire.app/job-posts/public/pages'],
    ['InHire marketing host', 'https://www.inhire.app'],
    ['InHire files host', 'https://files.inhire.app'],
    ['bare inhire.app', 'https://inhire.app'],
    ['malformed', 'https://'],
    ['null', null],
    ['number', 7],
    ['missing', undefined],
  ];
  for (const [label, url] of rejected) {
    assert.equal(resolveInhireTenant({ name: 'X', careers_url: url }), null, label);
    assert.equal(inhireAdapter.matches({ name: 'X', careers_url: url }), false, `adapter must not claim ${label}`);
  }
});

test('resolveInhireTenant: only the hostname is read (port, path and query discarded)', () => {
  assert.equal(resolveInhireTenant({ careers_url: 'https://acme.inhire.app:8443/x' }), 'acme');
  assert.equal(INHIRE_HOST_RE.test('acme.inhire.app'), true);
  assert.equal(INHIRE_HOST_RE.test('acme.inhire.app.evil.example'), false);
});

test('adapter: matches on an explicit provider: inhire and never throws', () => {
  assert.equal(inhireAdapter.id, 'inhire');
  assert.equal(inhireAdapter.label, 'InHire');
  assert.equal(inhireAdapter.matches({ name: 'Acme', provider: 'inhire', careers_url: 'https://acme.inhire.app' }), true);
  assert.equal(inhireAdapter.matches({ name: 'Acme', provider: 'inhire' }), true);
  assert.equal(inhireAdapter.matches(null), false);
  assert.equal(inhireAdapter.matches({}), false);
  assert.equal(inhireAdapter.buildEndpoint(null), null);
  assert.equal(inhireAdapter.buildEndpoint({ name: 'X', careers_url: 'https://example.com' }), null);
  assert.equal(typeof inhireAdapter.fetch, 'function');
});

test('inhire: the adapter is wired into ALL_ADAPTERS and resolveAdapter resolves it', async () => {
  const { resolveAdapter, ALL_ADAPTERS } = await import('../server/lib/portals/registry.mjs');
  assert.ok(ALL_ADAPTERS.some((a) => a.id === 'inhire'), 'inhire adapter missing from ALL_ADAPTERS');
  const resolved = resolveAdapter({ name: 'Acme', careers_url: 'https://acme.inhire.app/vagas/1234/analista' });
  assert.ok(resolved);
  assert.equal(resolved.adapter.id, 'inhire');
  assert.equal(resolved.endpoint, INHIRE_API_URL);
  const pinned = resolveAdapter({ name: 'Acme', provider: 'inhire', api: 'https://acme.inhire.app' });
  assert.ok(pinned);
  assert.equal(pinned.adapter.id, 'inhire');
  assert.equal(pinned.endpoint, INHIRE_API_URL);
  assert.equal(resolveAdapter({ name: 'ExampleCo', careers_url: 'https://example.com/careers' }), null);
});

test('assertInhireApiUrl: https on the pinned API literal only', () => {
  assert.equal(assertInhireApiUrl(INHIRE_API_URL), INHIRE_API_URL);
  assert.throws(() => assertInhireApiUrl('https://api.inhire.app/job-posts/public/other'), /untrusted|pinned/i);
  assert.throws(() => assertInhireApiUrl('https://api.inhire.app.evil.example/job-posts/public/pages'), /untrusted|pinned/i);
  assert.throws(() => assertInhireApiUrl('http://api.inhire.app/job-posts/public/pages'), /HTTPS/);
  assert.throws(() => assertInhireApiUrl('not a url'), /invalid URL/);
});

// ---------------------------------------------------------------------------
// listingIdentity
// ---------------------------------------------------------------------------

test('parseInhireResponse: rows carry the inhire/<tenant>/<jobId> listingIdentity', () => {
  const [job] = parseInhireResponse(page([row(UUID_A, 'Analista de Dados')]), 'Acme', 'acme');
  assert.deepEqual(job.listingIdentity, { ats_provider: 'inhire', board_slug: 'acme', posting_id: UUID_A });
  assert.equal(Object.keys(job.listingIdentity).length, 3);
});

test('inhireListingIdentity: padded, empty, non-string or control-character ids fall back to URL dedup', () => {
  assert.equal(inhireListingIdentity('acme', ` ${UUID_A} `), undefined, 'padded id');
  assert.equal(inhireListingIdentity('acme', ''), undefined, 'empty id');
  assert.equal(inhireListingIdentity('acme', 7), undefined, 'non-string id');
  assert.equal(inhireListingIdentity('acme', null), undefined);
  assert.equal(inhireListingIdentity('acme', 'a\u0000b'), undefined, 'control character');
  assert.equal(inhireListingIdentity('', UUID_A), undefined, 'empty tenant');
  assert.equal(inhireListingIdentity('api', UUID_A), undefined, 'non-tenant subdomain');
});

test('a retitled posting keeps the same listingIdentity while its URL changes', () => {
  const [first] = parseInhireResponse(page([row(UUID_A, 'Analista de Dados')]), 'Acme', 'acme');
  const [retitled] = parseInhireResponse(page([row(UUID_A, 'Analista de Dados Sênior')]), 'Acme', 'acme');
  assert.notEqual(retitled.url, first.url, 'the slug follows the title, so the URL is new');
  assert.deepEqual(retitled.listingIdentity, first.listingIdentity, 'the ATS identity joins the two');

  const [other] = parseInhireResponse(page([row(UUID_B, 'Analista de Dados')]), 'Acme', 'acme');
  assert.notDeepEqual(other.listingIdentity, first.listingIdentity, 'a different jobId is a different listing');
});
