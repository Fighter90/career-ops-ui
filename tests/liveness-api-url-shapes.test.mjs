/**
 * liveness-api URL shapes — parent-sync wave CAR-282 (career-ops #7526, #7476).
 *
 * "Still live?" must read the URL forms users actually track:
 *   - Greenhouse embed boards: `boards[.eu].greenhouse.io/embed/job_app?for={board}&token={id}`
 *     resolves directly on every board host; the bare `?token=` form (no `for`)
 *     follows the embed redirect like the gh_jid flow already does;
 *   - Lever's `/apply` suffix on `jobs.(eu.)?lever.co/{slug}/{id}/apply`;
 *   - SmartRecruiters UUID posting ids (`/company/{uuid}[-{slug}]`), matched
 *     against the posting's `uuid` when the response carries a numeric `id`;
 *   - Workday boards on `*.myworkdaysite.com` (the web-ui workday source emits
 *     them): `wdN.myworkdaysite.com/recruiting/{tenant}/{site}/job/{path}`.
 *
 * CI-isolated: no network — the SSRF-safe GET is injected through the
 * `deps.safeGet` seam (web-ui adaptation: safeGet follows redirects itself and
 * reports the landing as `finalUrl`).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveAtsApi, checkLivenessViaApi } from '../server/lib/liveness-api.mjs';

const check = (url, impl) => checkLivenessViaApi(url, { safeGet: impl });

test('#7526 — Greenhouse /embed/job_app with for and token resolves directly on every board host', () => {
  for (const url of [
    'https://boards.greenhouse.io/embed/job_app?for=celonis&token=7823005003',
    'https://boards.eu.greenhouse.io/embed/job_app?for=celonis&token=7823005003',
    'https://job-boards.greenhouse.io/embed/job_app?for=celonis&token=7823005003',
    'https://job-boards.eu.greenhouse.io/embed/job_app/?for=celonis&token=7823005003',
  ]) {
    const resolved = resolveAtsApi(url);
    assert.equal(resolved?.ats, 'greenhouse', url);
    assert.equal(resolved?.apiUrl, 'https://boards-api.greenhouse.io/v1/boards/celonis/jobs/7823005003', url);
  }
});

test('#7526 — Greenhouse /embed/job_app without for follows the embed redirect', async () => {
  const url = 'https://job-boards.greenhouse.io/embed/job_app?token=7823005003&utm_source=li';
  const resolved = resolveAtsApi(url);
  assert.equal(resolved?.ats, 'greenhouse-embedded');
  assert.equal(resolved?.apiUrl, 'https://boards.greenhouse.io/embed/job_app?token=7823005003');

  const calls = [];
  const verdict = await check(url, async (u) => {
    calls.push(u);
    if (calls.length === 1) {
      return {
        status: 200,
        text: '<html></html>',
        finalUrl: 'https://job-boards.greenhouse.io/embed/job_app?for=celonis&token=7823005003',
      };
    }
    return { status: 200, text: JSON.stringify({ id: 7823005003 }), finalUrl: u };
  });
  assert.equal(verdict?.result, 'active');
  assert.deepEqual(calls, [
    'https://boards.greenhouse.io/embed/job_app?token=7823005003',
    'https://boards-api.greenhouse.io/v1/boards/celonis/jobs/7823005003',
  ]);
});

test('#7526 — Greenhouse rejects unsafe embed params, non-board hosts, and plain http', () => {
  for (const url of [
    'https://boards.greenhouse.io/embed/job_app?for=acme%2Fprivate&token=7823005003',
    'https://boards.greenhouse.io/embed/job_app?for=..&token=7823005003',
    'https://boards.greenhouse.io/embed/job_app?for=&token=7823005003',
    'https://boards.greenhouse.io/embed/job_app?for=celonis&token=abc',
    'https://boards.greenhouse.io/embed/job_board?for=celonis',
    'https://boards.greenhouse.io/embed/jobs/7823005003',
    'https://boards-api.greenhouse.io/embed/job_app?for=celonis&token=7823005003',
    'https://evil.example/embed/job_app?for=celonis&token=7823005003',
    'http://boards.greenhouse.io/embed/job_app?for=celonis&token=7823005003',
    'http://boards.greenhouse.io/embed/job_app?token=7823005003',
  ]) {
    assert.equal(resolveAtsApi(url), null, url);
  }
});

test('#7526 — Lever /apply variants resolve on US and EU hosts and reject invalid paths', () => {
  const id = '5ac21346-8e0c-4494-8e7a-3eb92ff77902';
  for (const [url, expected] of [
    [`https://jobs.lever.co/acme/${id}/apply`, `https://api.lever.co/v0/postings/acme/${id}`],
    [`https://jobs.lever.co/acme/${id}/apply/`, `https://api.lever.co/v0/postings/acme/${id}`],
    [`https://jobs.eu.lever.co/acme-eu/${id}/apply`, `https://api.eu.lever.co/v0/postings/acme-eu/${id}`],
  ]) {
    const resolved = resolveAtsApi(url);
    assert.equal(resolved?.ats, 'lever', url);
    assert.equal(resolved?.apiUrl, expected, url);
  }

  for (const url of [
    'https://jobs.lever.co/acme/apply',
    'https://jobs.lever.co/acme/apply/apply',
    `https://jobs.lever.co/acme/${id}/other`,
    'http://jobs.lever.co/acme/5ac21346-8e0c-4494-8e7a-3eb92ff77902/apply',
  ]) {
    assert.equal(resolveAtsApi(url), null, url);
  }
});

test('#7526 — SmartRecruiters keeps UUID posting ids whole instead of truncating at the first hyphen', async () => {
  const uuid = '12345678-1234-4abc-8def-1234567890ab';
  const expectedApi = `https://api.smartrecruiters.com/v1/companies/ACME/postings/${uuid}`;

  for (const url of [
    `https://jobs.smartrecruiters.com/ACME/${uuid}`,
    `https://jobs.smartrecruiters.com/ACME/${uuid}/`,
    `https://jobs.smartrecruiters.com/ACME/${uuid}-security-analyst`,
    `https://jobs.smartrecruiters.com/ACME/${uuid.toUpperCase()}-security-analyst/`,
  ]) {
    const resolved = resolveAtsApi(url);
    assert.equal(resolved?.ats, 'smartrecruiters', url);
    assert.equal(resolved?.apiUrl, expectedApi, url);
  }

  const live = await check(
    `https://jobs.smartrecruiters.com/ACME/${uuid}-security-analyst`,
    async (u) => ({ status: 200, text: JSON.stringify({ id: uuid.toUpperCase(), active: true }), finalUrl: u }),
  );
  assert.equal(live?.result, 'active');

  const closed = await check(
    `https://jobs.smartrecruiters.com/ACME/${uuid.toUpperCase()}`,
    async (u) => ({ status: 200, text: JSON.stringify({ id: uuid, active: false }), finalUrl: u }),
  );
  assert.equal(closed?.result, 'expired');

  const missingId = await check(
    `https://jobs.smartrecruiters.com/ACME/${uuid}`,
    async (u) => ({ status: 200, text: JSON.stringify({ active: true }), finalUrl: u }),
  );
  assert.equal(missingId, null);
});

test('#7526 — SmartRecruiters UUID requests match posting.uuid when the response id is numeric', async () => {
  const uuid = '12345678-1234-4abc-8def-1234567890ab';

  const liveByUuid = await check(
    `https://jobs.smartrecruiters.com/ACME/${uuid}-security-analyst`,
    async (u) => ({ status: 200, text: JSON.stringify({ id: '884352026', uuid: uuid.toUpperCase(), active: true }), finalUrl: u }),
  );
  assert.equal(liveByUuid?.result, 'active');

  const closedByUuid = await check(
    `https://jobs.smartrecruiters.com/ACME/${uuid.toUpperCase()}`,
    async (u) => ({ status: 200, text: JSON.stringify({ id: '884352026', uuid, active: false }), finalUrl: u }),
  );
  assert.equal(closedByUuid?.result, 'expired');

  const mismatchedUuid = await check(
    `https://jobs.smartrecruiters.com/ACME/${uuid}`,
    async (u) => ({
      status: 200,
      text: JSON.stringify({ id: '884352026', uuid: '00000000-0000-4abc-8def-1234567890ab', active: true }),
      finalUrl: u,
    }),
  );
  assert.equal(mismatchedUuid, null);
});

test('#7476 — myworkdaysite.com postings resolve to the per-job CXS endpoint with or without a locale prefix', async () => {
  const expectedApi = 'https://wd5.myworkdaysite.com/wday/cxs/guidewire/external/job/India---Bangalore/Staff-Product-Security-Engineer_JR_15441';
  const scannerUrl = 'https://wd5.myworkdaysite.com/recruiting/guidewire/external/job/India---Bangalore/Staff-Product-Security-Engineer_JR_15441';
  const browserUrl = 'https://wd5.myworkdaysite.com/en-US/recruiting/Guidewire/external/job/India---Bangalore/Staff-Product-Security-Engineer_JR_15441/';

  for (const url of [scannerUrl, browserUrl]) {
    const resolved = resolveAtsApi(url);
    assert.equal(resolved?.ats, 'workday', url);
    assert.equal(resolved?.apiUrl, expectedApi, url);
  }

  let requestedUrl = null;
  const live = await check(browserUrl, async (u) => {
    requestedUrl = u;
    return { status: 200, text: JSON.stringify({ jobPostingInfo: { title: 'Engineer', canApply: true, posted: true } }), finalUrl: u };
  });
  assert.equal(requestedUrl, expectedApi);
  assert.equal(live?.result, 'active');
  assert.equal(live?.code, 'workday_api_ok');

  // The jobs host keeps its own shape (hostKind: 'jobs').
  const jobsResolved = resolveAtsApi('https://acme.wd1.myworkdayjobs.com/en-US/careers/job/Remote/Engineer_R1');
  assert.equal(jobsResolved?.ats, 'workday');
  assert.equal(jobsResolved?.apiUrl, 'https://acme.wd1.myworkdayjobs.com/wday/cxs/acme/careers/job/Remote/Engineer_R1');

  for (const url of [
    'https://www.myworkdaysite.com/recruiting/guidewire/external/job/Remote/Role_R1',
    'https://wd5.myworkdaysite.com/guidewire/external/job/Remote/Role_R1',
    'https://wd5.myworkdaysite.com/recruiting/guidewire/external/job/Remote/Role..R1',
    'http://wd5.myworkdaysite.com/recruiting/guidewire/external/job/Remote/Role_R1',
  ]) {
    assert.equal(resolveAtsApi(url), null, url);
  }
});
