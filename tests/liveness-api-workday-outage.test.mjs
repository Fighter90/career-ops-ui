// tests/liveness-api-workday-outage.test.mjs — a Workday API outage is uncertain,
// not expired (parent #8425).
//
// A 429 or 5xx from the CXS API says nothing about the posting: it is throttled
// or failing, so the check reports uncertain with workday_api_unavailable and a
// later scan retries. Other providers keep their inconclusive `null`.
// CI-isolated: the SSRF-safe GET is injected through the `deps.safeGet` seam.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkLivenessViaApi } from '../server/lib/liveness-api.mjs';

const posting = 'https://acme.wd3.myworkdayjobs.com/en-US/External/job/Berlin/QA-Engineer_R0419758-1';

test('Workday 429 and 5xx answers are uncertain (workday_api_unavailable)', async () => {
  for (const status of [429, 503]) {
    const v = await checkLivenessViaApi(posting, {
      safeGet: async (url) => ({ status, text: 'busy', finalUrl: url }),
    });
    assert.equal(v?.result, 'uncertain', `status ${status}`);
    assert.equal(v?.code, 'workday_api_unavailable', `status ${status}`);
    assert.equal(v?.provider, 'workday');
  }
});

test('a Workday 404 stays authoritative expired', async () => {
  const v = await checkLivenessViaApi(posting, {
    safeGet: async (url) => ({ status: 404, text: '', finalUrl: url }),
  });
  assert.equal(v?.result, 'expired');
  assert.equal(v?.code, 'workday_api_gone');
});

test('non-Workday providers keep their 5xx inconclusive null', async () => {
  const v = await checkLivenessViaApi('https://boards.greenhouse.io/acme/jobs/4567890', {
    safeGet: async (url) => ({ status: 503, text: '', finalUrl: url }),
  });
  assert.equal(v, null);
});
