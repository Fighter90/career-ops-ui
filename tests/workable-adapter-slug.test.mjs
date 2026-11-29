/**
 * Workable adapter — account-slug resolution (parent #7498, K1).
 *
 * THE BUG: on `apply.workable.com` the adapter took pathname segment 0 as the
 * account slug, so a posting share link `apply.workable.com/j/<shortcode>`
 * resolved to account `j` and an API path resolved to account `api` — both
 * fetched `…/api/v<N>/accounts/<that>/jobs` and answered HTTP 404 on every
 * scan. The account slug of an API URL sits AFTER `/accounts/`, and a share
 * link carries no account at all. `isWorkableApi` had the same hole: any
 * https URL on apply.workable.com was returned verbatim as the jobs endpoint.
 *
 * Vectors ported from the parent's tests/providers/workable.test.mjs
 * (resolveWorkableSlug share-link / API-path blocks). The adapter owns
 * matches()/buildEndpoint, so these run against the registry contract —
 * a tightened matches() stops claiming such entries, and the scanner then
 * skips them instead of 404ing (working boards are unaffected: such entries
 * only ever produced 404s).
 *
 * CI-isolated: pure URL parsing + a fake fetchImpl, no network.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { workableAdapter } from '../server/lib/portals/adapters/workable.mjs';

const matches = (company) => workableAdapter.matches(company);
const ep = (company) => workableAdapter.buildEndpoint(company);
const v3 = (slug) => `https://apply.workable.com/api/v3/accounts/${slug}/jobs?details=true`;
const WIDGET_URL = 'https://apply.workable.com/api/v1/widget/accounts/acme-widgets?details=true';

// ── share links (/j/<shortcode>) carry no account slug ────────────────

test('share links /j/<shortcode> are not claimed as boards (any case, bare /j/ too)', () => {
  for (const url of [
    'https://apply.workable.com/j/801183DB79',
    'https://apply.workable.com/J/801183DB79',
    'https://apply.workable.com/j/',
  ]) {
    const company = { name: 'Acme', careers_url: url };
    assert.equal(matches(company), false, `matches() must refuse ${url}`);
    assert.equal(ep(company), null, `buildEndpoint() must refuse ${url}`);
  }
});

test('a bare apply.workable.com host is not an endpoint either', () => {
  const company = { name: 'Acme', api: 'https://apply.workable.com' };
  assert.equal(matches(company), false);
  assert.equal(ep(company), null);
});

test('an account-scoped posting /<account>/j/<shortcode> still yields the account slug', () => {
  const company = { name: 'Acme', careers_url: 'https://apply.workable.com/acme-widgets/j/801183DB79/' };
  assert.equal(matches(company), true);
  assert.equal(ep(company), v3('acme-widgets'));
});

// ── API URLs carry the slug after /accounts/, not in segment 0 ────────

test('account slugs are read out of API endpoints (careers_url and api), api wins', () => {
  const cases = [
    // a real api: endpoint is returned verbatim
    [{ careers_url: 'https://acme.example/careers', api: WIDGET_URL }, WIDGET_URL],
    [{ careers_url: 'https://acme.example/careers', api: 'https://apply.workable.com/api/v1/accounts/acme-widgets/jobs/801183DB79' },
      'https://apply.workable.com/api/v1/accounts/acme-widgets/jobs/801183DB79'],
    [{ careers_url: 'https://acme.example/careers', api: 'https://apply.workable.com/api/v3/accounts/acme-widgets/jobs' },
      'https://apply.workable.com/api/v3/accounts/acme-widgets/jobs'],
    // a bare board path in api: is honoured the same as before (verbatim)
    [{ careers_url: 'https://acme.example/careers', api: 'https://apply.workable.com/acme-widgets' },
      'https://apply.workable.com/acme-widgets'],
    // an API-shaped careers_url yields the slug after /accounts/, rebuilt as v3
    [{ careers_url: 'https://apply.workable.com/api/v1/widget/accounts/acme-widgets/' }, v3('acme-widgets')],
    [{ careers_url: WIDGET_URL }, v3('acme-widgets')],
    // the slug keeps the payload's casing — only the segment KEYWORD is case-folded
    [{ careers_url: 'https://apply.workable.com/API/v3/accounts/AcmeWidgets/jobs' }, v3('AcmeWidgets')],
    // a blank / null api falls back to careers_url
    [{ careers_url: 'https://apply.workable.com/acme-widgets', api: '   ' }, v3('acme-widgets')],
    [{ careers_url: 'https://apply.workable.com/acme-widgets', api: null }, v3('acme-widgets')],
    // an api on a foreign host is not a workable pin — careers_url decides
    [{ careers_url: 'https://apply.workable.com/acme-widgets', api: 'https://boards-api.greenhouse.io/v1/boards/acme/jobs' },
      v3('acme-widgets')],
  ];
  for (const [company, expected] of cases) {
    assert.equal(matches(company), true, `matches() must claim ${company.api || company.careers_url}`);
    assert.equal(ep(company), expected, `buildEndpoint() for ${company.api || company.careers_url}`);
  }
});

test('truncated API paths are refused, not read as account "api"', () => {
  for (const url of [
    'https://apply.workable.com/api',
    'https://apply.workable.com/api/',
    'https://apply.workable.com/api/v1/widget/accounts/',
    'https://apply.workable.com/api/v3/accounts',
    'https://apply.workable.com/api/v3/accounts//jobs',
    'https://apply.workable.com/api/v1/widget/accounts//jobs',
  ]) {
    assert.equal(matches({ name: 'Acme', careers_url: url }), false, `matches() must refuse ${url}`);
    assert.equal(ep({ name: 'Acme', careers_url: url }), null, `buildEndpoint() must refuse ${url}`);
    assert.equal(matches({ name: 'Acme', api: url }), false, `api: ${url} must not be claimed either`);
    assert.equal(ep({ name: 'Acme', api: url }), null, `api: ${url} must not become an endpoint`);
  }
});

// ── fetch wiring: a real api: pin is fetched as-is ────────────────────

test('fetchWorkable runs the pinned widget api: URL (slug after /accounts/)', async () => {
  const calls = [];
  const fetchImpl = async (url) => {
    calls.push(String(url));
    return { ok: true, json: async () => ({ name: 'Acme', jobs: [{ title: 'Dev', shortcode: 'S1', shortlink: 'https://apply.workable.com/j/S1' }] }) };
  };
  const jobs = await workableAdapter.fetch(WIDGET_URL, { fetchImpl, retryDelayMs: 0 });
  assert.equal(calls.length, 1);
  assert.equal(calls[0], WIDGET_URL);
  assert.equal(jobs.length, 1);
});
