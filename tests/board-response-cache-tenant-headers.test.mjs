// CAR-286 / parent career-ops #7215 — the cache key must carry EVERY request
// header, not only the credential ones.
//
// adp-myjobs reads every tenant from one tenant-independent list URL and names
// the tenant only in the `orgoid` header — not a credential header, so the old
// key collapsed all tenants of one scan onto the first board's body: the
// parent measured three ADP myjobs boards returning the same 200 rows with the
// cache on and 93 / 85 / 571 distinct titles without it. Which header a host
// reads that way cannot be listed ahead of time, so the key now carries all
// of them (lowercase names via Headers, sorted; header VALUES are hashed into
// the key and never logged or surfaced).
//
// The parent's key also carries `maxBytes` (web-ui never did): a smaller cap
// must not be answered with a body saved under a larger one.
//
// CI-isolated: every fetch goes through an injected fetchImpl — no network.
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { withBoardResponseCache } from '../server/lib/board-response-cache.mjs';
import { fetchJson } from '../server/lib/http-json.mjs';

const DEFAULT_TTL_MS = 15 * 60 * 1000;

function jsonResponse(payload) {
  return new Response(JSON.stringify(payload), {
    status: 200,
    headers: { 'content-type': 'application/json', etag: '"v1"' },
  });
}

/** A counting fetchImpl that echoes the `orgoid` header it was asked for. */
function tenantEchoFetch() {
  const hits = [];
  const impl = async (url, opts = {}) => {
    hits.push({ url, orgoid: opts.headers?.orgoid ?? opts.headers?.ORGOID ?? null });
    return new Response(JSON.stringify({ tenant: opts.headers?.orgoid ?? opts.headers?.ORGOID ?? null }), {
      status: 200,
      headers: { 'content-type': 'application/json', etag: '"v1"' },
    });
  };
  impl.hits = hits;
  return impl;
}

// ───────────────── the #7215 reproduction ─────────────────

test('three tenants named only in a request header are three saved responses', async () => {
  // adp-myjobs' list URL is tenant-independent; the tenant rides only in the
  // orgoid header. One cache scope = one scan run.
  const fetchImpl = tenantEchoFetch();
  const url = 'https://myjobs.example.test/public/staffing/v1/job-requisitions?rb=CareerSite&$top=200&$skip=0';
  const read = (orgoid) => fetchJson(fetchImpl, url, {
    headers: { accept: 'application/json', 'accept-language': 'en-US', orgoid },
  });
  const [first, second, third] = await withBoardResponseCache({ ttlMs: DEFAULT_TTL_MS }, () => Promise.all([
    read('0F18AC8F6B800272'),
    read('1A29BD9F7C911383'),
    read('2C3ACFA08DA02771'),
  ]));
  assert.equal(fetchImpl.hits.length, 3, `three tenants made ${fetchImpl.hits.length} network calls (the cache collapsed them onto one)`);
  assert.equal(first.tenant, '0F18AC8F6B800272');
  assert.equal(second.tenant, '1A29BD9F7C911383');
  assert.equal(third.tenant, '2C3ACFA08DA02771');
});

test('a second scan read of a tenant board reuses its OWN saved body', async () => {
  const fetchImpl = tenantEchoFetch();
  const url = 'https://myjobs.example.test/public/staffing/v1/job-requisitions?rb=CareerSite&$top=200&$skip=0';
  await withBoardResponseCache({ ttlMs: DEFAULT_TTL_MS }, async () => {
    await fetchJson(fetchImpl, url, { headers: { orgoid: 'TENANT_AAAA' } });
    await fetchJson(fetchImpl, url, { headers: { orgoid: 'TENANT_BBBB' } });
    const again = await fetchJson(fetchImpl, url, { headers: { orgoid: 'TENANT_AAAA' } });
    assert.equal(again.tenant, 'TENANT_AAAA', 'the reuse must answer with A for A, never with the co-tenant');
    assert.equal(fetchImpl.hits.length, 2, 'two tenants are two fetches; the A reread is a hit');
  });
});

// ───────────────── key stability ─────────────────

test('header-name capitalization does not split an entry', async () => {
  const fetchImpl = tenantEchoFetch();
  const url = 'https://myjobs.example.test/public/staffing/v1/job-requisitions';
  await withBoardResponseCache({ ttlMs: DEFAULT_TTL_MS }, async () => {
    await fetchJson(fetchImpl, url, { headers: { orgoid: 'TENANT_AAAA' } });
    await fetchJson(fetchImpl, url, { headers: { ORGOID: 'TENANT_AAAA' } });
  });
  assert.equal(fetchImpl.hits.length, 1, 'Headers lowercase the names, so capitalization must not split an entry');
});

// ───────────────── maxBytes is part of the key ─────────────────

test('a smaller maxBytes does not reuse a larger saved body', async () => {
  // web-ui's body cap is JSON-only (CAR-264), so the capped read goes through
  // fetchJson: the 70-char board is over the 10-byte cap and must refuse —
  // NOT be answered with the body the uncapped read saved.
  const wide = { n: 1, pad: 'x'.repeat(50) };
  const calls = [];
  const fetchImpl = Object.assign(
    async (url) => { calls.push(url); return jsonResponse(wide); },
    { hits: calls },
  );
  const url = 'https://boards.example.test/wide';
  await withBoardResponseCache({ ttlMs: DEFAULT_TTL_MS }, async () => {
    const full = await fetchJson(fetchImpl, url);
    assert.equal(full.pad.length, 50);
    await assert.rejects(
      () => fetchJson(fetchImpl, url, { maxBytes: 10 }),
      (e) => e?.code === 'response_too_large',
      'a capped read must refetch, not be answered with the body saved under the larger (uncapped) read',
    );
  });
  assert.equal(calls.length, 2, `the capped read shared the uncapped entry (${calls.length} requests)`);
});
