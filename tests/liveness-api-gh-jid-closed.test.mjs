// tests/liveness-api-gh-jid-closed.test.mjs — a closed job on a company careers
// domain (block.xyz, stripe.com) answers the Greenhouse embed endpoint with 404
// and names no board. The per-job API on the board the domain names settles it,
// once that board is known to exist (parent #9143).
//
// CI-isolated: the SSRF-safe GET is injected through the `deps.safeGet` seam.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkLivenessViaApi, resolveAtsApi } from '../server/lib/liveness-api.mjs';

const routes = (table) => {
  const calls = [];
  const safeGet = async (url) => {
    calls.push(String(url));
    const status = table[String(url)];
    assert.ok(status, `unexpected request ${url}`);
    return { status, text: status === 200 ? '{}' : '', finalUrl: url };
  };
  return { calls, safeGet };
};

const EMBED = 'https://boards.greenhouse.io/embed/job_app?token=';

test('the careers domain names the board hint', () => {
  assert.equal(resolveAtsApi('http://block.xyz/careers/jobs/5225220008?gh_jid=5225220008').parts.boardHint, 'block');
  assert.equal(resolveAtsApi('https://stripe.com/jobs/search?gh_jid=8014898').parts.boardHint, 'stripe');
  assert.equal(resolveAtsApi('https://careers.upstart.com/jobs?gh_jid=8047410').parts.boardHint, 'upstart');
});

test('embed 404 and a per-job 404 on the existing domain board read as expired', async () => {
  const { calls, safeGet } = routes({
    [`${EMBED}8014898`]: 404,
    'https://boards-api.greenhouse.io/v1/boards/stripe': 200,
    'https://boards-api.greenhouse.io/v1/boards/stripe/jobs/8014898': 404,
  });
  const verdict = await checkLivenessViaApi('https://stripe.com/jobs/search?gh_jid=8014898', { safeGet });
  assert.equal(verdict.result, 'expired');
  assert.equal(verdict.code, 'greenhouse-embedded_api_gone');
  assert.equal(calls.length, 3);
});

test('embed 404 with a per-job 200 on the domain board reads as active', async () => {
  const { safeGet } = routes({
    [`${EMBED}5225220008`]: 404,
    'https://boards-api.greenhouse.io/v1/boards/block': 200,
    'https://boards-api.greenhouse.io/v1/boards/block/jobs/5225220008': 200,
  });
  const verdict = await checkLivenessViaApi('http://block.xyz/careers/jobs/5225220008?gh_jid=5225220008', { safeGet });
  assert.equal(verdict.result, 'active');
});

test('embed 404 on a domain with no such board stays inconclusive', async () => {
  const { calls, safeGet } = routes({
    [`${EMBED}123`]: 404,
    'https://boards-api.greenhouse.io/v1/boards/acme': 404,
  });
  const verdict = await checkLivenessViaApi('https://careers.acme.com/jobs?gh_jid=123', { safeGet });
  assert.equal(verdict, null);
  assert.equal(calls.length, 2);
});

test('an embed answer other than 404 or a redirect asks no board', async () => {
  const { calls, safeGet } = routes({ [`${EMBED}123`]: 500 });
  const verdict = await checkLivenessViaApi('https://careers.acme.com/jobs?gh_jid=123', { safeGet });
  assert.equal(verdict, null);
  assert.equal(calls.length, 1);
});
