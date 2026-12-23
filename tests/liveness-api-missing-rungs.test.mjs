/**
 * liveness-api — the eleven ATS rungs the parent reads and the web-ui mirror
 * never carried (P-L2), plus the Workday structured-403 reading.
 *
 * Nine of the eleven are portable through the fixed-host API template;
 * Meituan and Alibaba are NOT, because both boards answer only a POST and the
 * outbound transport here (`safeGet`) is GET-only. They are reported as
 * `risk:` rather than half-ported.
 *
 * CI-isolated: no network — the SSRF-safe GET is injected through the
 * `deps.safeGet` seam, and the provider throttle through `deps.sleep`.
 *
 * Every rung follows the module's CONSERVATIVE BY DESIGN rule: a status or body
 * this rung does not recognise stays `uncertain` (or null → uncertain), never
 * `expired`, because an expired verdict is written to scan-history as
 * skipped_expired and dedup-filters a real job out of every later scan.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  resolveAtsApi, checkLivenessViaApi, classifyWorkablePosting, VEJ_KEY_MONITOR, throttleProviderRequest,
} from '../server/lib/liveness-api.mjs';

const json = (body, status = 200) => ({ status, text: JSON.stringify(body) });

// The GET the rung actually made, with the options the module asked for.
function recorder(answer) {
  const calls = [];
  const impl = async (url, opts) => {
    calls.push({ url, opts });
    const r = typeof answer === 'function' ? await answer(url, opts) : answer;
    return { ...r, finalUrl: r.finalUrl ?? url };
  };
  impl.calls = calls;
  return impl;
}

// A no-op sleep so the LinkedIn rung's 3.5 s provider throttle does not slow
// the suite; production still waits.
const noSleep = async () => {};

const check = (url, safeGet) => checkLivenessViaApi(url, { safeGet, sleep: noSleep });

// ---------------------------------------------------------------------------
// 1. URL → fixed API host, for every new rung
// ---------------------------------------------------------------------------

const WORKABLE = 'https://apply.workable.com/acme-corp/j/ABC12345';
const WORKABLE_SHORT = 'https://apply.workable.com/j/ABC12345';
const ZOHO = 'https://exampleco.zohorecruit.com/jobs/Careers/100000000001853029/Senior-DevOps-Engineer';
const HIREHIVE = 'https://acme.hirehive.com/backend-engineer-berlin-Ab12Cd';
const HIBOB = 'https://acme.careers.hibob.com/jobs/0b1c2d3e-0000-4000-8000-000000000001';
const LINKEDIN = 'https://www.linkedin.com/jobs/view/staff-engineer-at-acme-4402976479';
const NOFLUFF = 'https://nofluffjobs.com/pl/job/senior-java-developer-acme-warszawa';
const TENCENT = 'http://careers.tencent.com/jobdesc.html?postId=2047225595858944000';
const VDAB = 'https://www.vdab.be/vindeenjob/vacatures/74748133';

test('every new rung resolves to a fixed ATS API host', () => {
  assert.equal(resolveAtsApi(WORKABLE)?.ats, 'workable');
  assert.equal(resolveAtsApi(WORKABLE).apiUrl, 'https://apply.workable.com/api/v2/accounts/acme-corp/jobs/ABC12345');
  assert.equal(resolveAtsApi(WORKABLE_SHORT)?.ats, 'workable-short');
  assert.equal(resolveAtsApi(ZOHO)?.ats, 'zoho-recruit');
  assert.equal(resolveAtsApi(ZOHO).apiUrl, 'https://exampleco.zohorecruit.com/jobs/Careers/100000000001853029');
  assert.equal(resolveAtsApi(HIREHIVE)?.ats, 'hirehive');
  assert.equal(resolveAtsApi(HIREHIVE).apiUrl, 'https://acme.hirehive.com/api/v2/jobs/job_Ab12Cd');
  assert.equal(resolveAtsApi('https://acme.hirehive.com/job/214176/backend-engineer').apiUrl,
    'https://acme.hirehive.com/api/v1/jobs/214176');
  assert.equal(resolveAtsApi(HIBOB)?.ats, 'hibob');
  assert.equal(resolveAtsApi(HIBOB).apiUrl,
    'https://acme.careers.hibob.com/api/job-ad/0b1c2d3e-0000-4000-8000-000000000001/application-form');
  assert.equal(resolveAtsApi(LINKEDIN)?.ats, 'linkedin');
  assert.equal(resolveAtsApi(LINKEDIN).apiUrl, 'https://www.linkedin.com/jobs-guest/jobs/api/jobPosting/4402976479');
  assert.equal(resolveAtsApi(NOFLUFF)?.ats, 'nofluffjobs');
  assert.equal(resolveAtsApi(NOFLUFF).apiUrl, 'https://nofluffjobs.com/api/posting/senior-java-developer-acme-warszawa');
  assert.equal(resolveAtsApi(TENCENT)?.ats, 'tencent');
  assert.equal(resolveAtsApi(TENCENT).apiUrl,
    'https://careers.tencent.com/tencentcareer/api/post/ByPostId?postId=2047225595858944000&language=zh-cn');
  assert.equal(resolveAtsApi(VDAB)?.ats, 'vdab');
  assert.equal(resolveAtsApi(VDAB).apiUrl, 'https://www.vdab.be/rest/vindeenjob/v4/vacatures/74748133?preview=false');
});

test('look-alike hosts, traversal and non-posting paths never resolve', () => {
  for (const url of [
    'https://apply.workable.com.evil.test/acme-corp/j/ABC12345',
    'https://apply.workable.com/acme-corp/j/%2e%2e',
    'https://apply.workable.com/j/APPLY',
    // A share-link shortcode spelled where the account belongs is not an account.
    'https://apply.workable.com/j/jobs/view/ABC12345',
    'https://linkedin.com.example.org/jobs/view/4402976479',
    'https://www.linkedin.com/in/example-person',
    'https://www.linkedin.com/jobs/search/?keywords=engineer',
    'https://www.linkedin.com/jobs/search/?currentJobId=abc',
    // A short numeric suffix on a title slug is a year, not a posting.
    'https://www.linkedin.com/jobs/view/staff-engineer-2026/',
    'https://nofluffjobs.com.evil.test/pl/job/senior-java-developer-acme-warszawa',
    'https://nofluffjobs.com/pl/?criteria=category%3Dsales',
    'https://careers.tencent.com.evil.test/jobdesc.html?postId=2047225595858944000',
    'https://acme.hirehive.com/',
    'https://www.hirehive.com/pricing-plans',
    'https://acme.hirehive.com/backend-engineer-berlin-Ab12Cd/apply',
    'https://acme.careers.hibob.com/',
    'https://exampleco.zohorecruit.com/jobs/Careers',
    'https://www.vdab.be/vindeenjob/vacatures',
    'https://www.vdab.be/vindeenjob/vacature/74748133',
  ]) {
    assert.equal(resolveAtsApi(url), null, url);
  }
  // Plain http resolves only for a rung whose page it is (Tencent writes its
  // own PostURL as http); every other rung requires https.
  assert.equal(resolveAtsApi('http://www.linkedin.com/jobs/view/4402976479'), null);
  assert.equal(resolveAtsApi('http://apply.workable.com/acme-corp/j/ABC12345'), null);
});

test('the remaining URL shapes of the new rungs resolve', () => {
  // Workable share link with the apply tab.
  assert.equal(resolveAtsApi('https://apply.workable.com/j/ABC12345/apply')?.ats, 'workable-short');
  // Workable's /jobs/view/{shortcode} shape and the shared account/j form.
  assert.equal(resolveAtsApi('https://apply.workable.com/acme-corp/jobs/view/ABC12345').apiUrl,
    'https://apply.workable.com/api/v2/accounts/acme-corp/jobs/ABC12345');
  // A LinkedIn email link, and a bare short path id with no title slug.
  assert.equal(resolveAtsApi('https://www.linkedin.com/comm/jobs/view/4402976479')?.ats, 'linkedin');
  assert.equal(resolveAtsApi('https://www.linkedin.com/jobs/view/4402976479')?.ats, 'linkedin');
  // HiBob's apply tab is the same posting.
  assert.equal(resolveAtsApi(`${HIBOB}/apply`)?.ats, 'hibob');
  // Zoho without the slug, and HireHive by posting number.
  assert.equal(resolveAtsApi(ZOHO.replace('/Senior-DevOps-Engineer', ''))?.ats, 'zoho-recruit');
  assert.equal(resolveAtsApi('https://acme.hirehive.com/job/214176')?.ats, 'hirehive');
  // VDAB without the title slug.
  assert.equal(resolveAtsApi(`${VDAB}/embedded-software-developer`)?.ats, 'vdab');
});


test('the LinkedIn rung throttles its unauthenticated guest endpoint', () => {
  assert.equal(resolveAtsApi(LINKEDIN).throttleMs, 3_500);
  assert.equal(resolveAtsApi(TENCENT).throttleMs, 1_000);
});

test('the provider throttle waits out the slot it reserved, and spaces back-to-back callers', async () => {
  const waits = [];
  const sleep = async (ms) => { waits.push(ms); };
  // The first caller reserves the slot and waits for nothing; the second (and
  // every later one in the same interval) waits for the reserved spacing.
  assert.equal(await throttleProviderRequest('__test_throttle', 50, sleep), 0);
  const second = await throttleProviderRequest('__test_throttle', 50, sleep);
  assert.ok(second > 0 && second <= 50, String(second));
  assert.deepEqual(waits, [second]);
  // No interval configured = no reservation and no wait.
  assert.equal(await throttleProviderRequest('__test_throttle', 0, sleep), 0);
});

// ---------------------------------------------------------------------------
// 2. Workable
// ---------------------------------------------------------------------------

test('Workable: a published posting is live; a 404 is authoritative', async () => {
  const live = recorder(json({ state: 'published' }));
  const v = await check(WORKABLE, live);
  assert.equal(v.result, 'active');
  assert.equal(v.code, 'workable_api_published');
  assert.equal(v.provider, 'workable');
  assert.deepEqual(live.calls.map((c) => c.url), ['https://apply.workable.com/api/v2/accounts/acme-corp/jobs/ABC12345']);

  const gone = await check(WORKABLE, recorder({ status: 404, text: 'Job not found' }));
  assert.equal(gone.result, 'expired');
  assert.equal(gone.code, 'workable_api_gone');

  const odd = await check(WORKABLE, recorder(json({ state: 'closed' })));
  assert.equal(odd.result, 'uncertain');
  assert.equal(odd.code, 'workable_state_unrecognised');
});

test('Workable: the share link follows its own redirect to the account API', async () => {
  const impl = recorder((url) => (url === WORKABLE_SHORT
    ? { status: 200, text: '', finalUrl: WORKABLE }
    : json({ state: 'published' })));
  const v = await check(WORKABLE_SHORT, impl);
  assert.equal(v.result, 'active');
  assert.deepEqual(impl.calls.map((c) => c.url), [
    WORKABLE_SHORT,
    'https://apply.workable.com/api/v2/accounts/acme-corp/jobs/ABC12345',
  ]);

  // A landing elsewhere, or on a different shortcode, names no account.
  const offHost = await check(WORKABLE_SHORT, recorder({
    status: 200, text: '', finalUrl: 'https://evil.example/acme-corp/j/ABC12345',
  }));
  assert.equal(offHost, null);
  const otherCode = await check(WORKABLE_SHORT, recorder({
    status: 200, text: '', finalUrl: 'https://apply.workable.com/acme-corp/j/OTHER999',
  }));
  assert.equal(otherCode, null);
});

test('classifyWorkablePosting is pure and conservative', () => {
  assert.equal(classifyWorkablePosting({ state: 'published' }).result, 'active');
  assert.equal(classifyWorkablePosting({ state: 'draft' }).result, 'uncertain');
  assert.equal(classifyWorkablePosting({}).result, 'uncertain');
  assert.equal(classifyWorkablePosting(null), null);
  assert.equal(classifyWorkablePosting('nope'), null);
});

// ---------------------------------------------------------------------------
// 3. Zoho Recruit — HTML page, record in the body
// ---------------------------------------------------------------------------

const zohoPage = (record) => `<html><script>var jobs = JSON.parse('${JSON.stringify(record)}');</script></html>`;

test('Zoho Recruit: the posting page record decides, and the request asks for HTML', async () => {
  const open = recorder({ status: 200, text: zohoPage({ id: '100000000001853029', Posting_Title: 'DevOps' }) });
  const live = await check(ZOHO, open);
  assert.equal(live.result, 'active');
  assert.equal(live.code, 'zoho_recruit_page_ok');
  assert.equal(open.calls[0].opts.headers.Accept, 'text/html');

  const locked = await check(ZOHO, recorder({ status: 200, text: zohoPage({ id: '100000000001853029', Is_Locked: true }) }));
  assert.equal(locked.result, 'expired');
  assert.equal(locked.code, 'zoho_recruit_filled');

  const unpublished = await check(ZOHO, recorder({ status: 200, text: zohoPage({ id: '100000000001853029', Publish: false }) }));
  assert.equal(unpublished.result, 'expired');
});

test('Zoho Recruit: a removed posting is the board\'s notice; anything else stays inconclusive', async () => {
  const removed = await check(ZOHO, recorder({
    status: 200, text: '<html><body>This job posting is no longer available.</body></html>',
  }));
  assert.equal(removed.result, 'expired');
  assert.equal(removed.code, 'zoho_recruit_unavailable');

  // A record for another id, or a page this rung cannot read, falls back.
  assert.equal(await check(ZOHO, recorder({ status: 200, text: zohoPage({ id: '999' }) })), null);
  assert.equal(await check(ZOHO, recorder({ status: 200, text: '<html>maintenance</html>' })), null);
  assert.equal(await check(ZOHO, recorder({ status: 500, text: 'oops' })), null);

  // Zoho's record id arrives quoted in the real page. A numeric id that large
  // cannot round-trip through a JSON number, so it never matches — conservative.
  const inexact = await check(ZOHO, recorder({
    status: 200, text: zohoPage({ id: 100000000001853029, Posting_Title: 'DevOps' }),
  }));
  assert.equal(inexact, null);
});

test('Zoho Recruit: a posting on each Zoho regional domain resolves to its own host', async () => {
  // The parent's host guard: the tenant label, then the vendor's regional
  // domains. The web-ui source scans only `.zohorecruit.com`, so a posting
  // on any other region reaches the rung from the tracker, not from a scan.
  const id = '100000000001853029';
  for (const tld of ['com', 'ca', 'eu', 'in', 'com.au', 'jp', 'sa', 'com.cn']) {
    const host = `exampleconsulting.zohorecruit.${tld}`;
    const resolved = resolveAtsApi(`https://${host}/jobs/Careers/${id}/Senior-DevOps-Engineer`);
    assert.equal(resolved?.ats, 'zoho-recruit', tld);
    assert.equal(resolved.apiUrl, `https://${host}/jobs/Careers/${id}`, tld);
    assert.deepEqual(resolved.parts, { tenant: 'exampleconsulting', host, portal: 'Careers', id }, tld);
  }
  // Lookalikes stay out: a regional domain as a suffix of another host, a
  // hyphenated vendor label, a TLD Zoho does not serve.
  for (const url of [
    'https://exampleconsulting.zohorecruit.ca.evil.test/jobs/Careers/100000000001853029',
    'https://evil-zohorecruit.ca/jobs/Careers/100000000001853029',
    'https://exampleconsulting.zohorecruit.xyz/jobs/Careers/100000000001853029',
    'https://exampleco.evilzohorecruit.com/jobs/Careers/100000000001853029',
  ]) {
    assert.equal(resolveAtsApi(url), null, url);
  }
  // End to end: the request goes to the regional host itself.
  const regional = `https://exampleconsulting.zohorecruit.eu/jobs/Careers/${id}`;
  const page = recorder({ status: 200, text: zohoPage({ id, Posting_Title: 'DevOps' }) });
  const live = await check(regional, page);
  assert.equal(live.result, 'active');
  assert.deepEqual(page.calls.map((c) => c.url), [regional]);
});

// ---------------------------------------------------------------------------
// 4. HireHive — v1/v2 APIs, 404 body read
// ---------------------------------------------------------------------------

test('HireHive: a 200 carrying this posting is live', async () => {
  const v = await check(HIREHIVE, recorder(json({ id: 'job_Ab12Cd', title: 'Backend Engineer' })));
  assert.equal(v.result, 'active');
  assert.equal(v.code, 'hirehive_api_ok');
});

test('HireHive: only "Job is not published" closes the posting on a 404', async () => {
  const gone = await check(HIREHIVE, recorder(json({ message: 'Job is not published' }, 404)));
  assert.equal(gone.result, 'expired');
  assert.equal(gone.code, 'hirehive_unpublished');

  for (const body of [{ message: 'Job not found' }, { message: 'Company not found' }, { message: 'Job does not match company' }]) {
    assert.equal(await check(HIREHIVE, recorder(json(body, 404))), null, JSON.stringify(body));
  }
  assert.equal(await check(HIREHIVE, recorder({ status: 404, text: '<html>Not Found</html>' })), null);
});

test('HireHive: a 200 for another posting is inconclusive', async () => {
  assert.equal(await check(HIREHIVE, recorder(json({ id: 'job_ZZ99Zz', title: 'Other' }))), null);
  assert.equal(await check(HIREHIVE, recorder(json({ id: 'job_Ab12Cd', title: '  ' }))), null);
});

// ---------------------------------------------------------------------------
// 5. HiBob — 404 closes only when the tenant board answers
// ---------------------------------------------------------------------------

test('HiBob: a 200 is live; a 404 asks the tenant board before closing', async () => {
  const live = recorder(json({ data: { jobAd: { title: 'Engineer' } } }));
  const v = await check(HIBOB, live);
  assert.equal(v.result, 'active');
  assert.equal(v.code, 'hibob_api_ok');
  assert.equal(live.calls[0].opts.headers.companyidentifier, 'acme');

  const both = recorder((url) => (url.includes('/application-form')
    ? { status: 404, text: '{"message":"not found"}' }
    : json({})));
  const gone = await check(HIBOB, both);
  assert.equal(gone.result, 'expired');
  assert.equal(gone.code, 'hibob_api_gone');
  assert.deepEqual(both.calls.map((c) => c.url), [
    'https://acme.careers.hibob.com/api/job-ad/0b1c2d3e-0000-4000-8000-000000000001/application-form',
    'https://acme.careers.hibob.com/api/job-ad',
  ]);

  // A label with no careers site answers 404 on its board too: not a verdict.
  assert.equal(await check(HIBOB, recorder((url) => (url.includes('/application-form')
    ? { status: 404, text: '' }
    : { status: 401, text: '' }))), null);

  // A board request that fails outright cannot upgrade the 404 to a closure.
  const boom = async (url) => {
    if (url.includes('/application-form')) return { status: 404, text: '' };
    throw new Error('network');
  };
  assert.equal(await check(HIBOB, boom), null);

  // The parent never reads the 404 body (it cancels it): an EMPTY body on the
  // posting endpoint still asks the board, and the board's 200 closes the
  // posting. A JSON parse in front of the board request would turn this into
  // an inconclusive null.
  const emptyBody = recorder((url) => (url.includes('/application-form')
    ? { status: 404, text: '' }
    : json({})));
  const goneToo = await check(HIBOB, emptyBody);
  assert.equal(goneToo.result, 'expired');
  assert.equal(goneToo.code, 'hibob_api_gone');
  assert.equal(emptyBody.calls.length, 2);

  // A 410 is not the rung's signal: inconclusive, and the board is never asked.
  const only = recorder({ status: 410, text: '' });
  assert.equal(await check(HIBOB, only), null);
  assert.deepEqual(only.calls.map((c) => c.url), [
    'https://acme.careers.hibob.com/api/job-ad/0b1c2d3e-0000-4000-8000-000000000001/application-form',
  ]);
});

// ---------------------------------------------------------------------------
// 6. LinkedIn — two independent signals, and they must agree
// ---------------------------------------------------------------------------

const LINKEDIN_CLOSED = '<figcaption class="closed-job__flavor--closed">No longer accepting applications</figcaption>';
const LINKEDIN_LIVE = '<a class="public_jobs_apply-link-onsite" href="/apply">Apply</a>';

test('LinkedIn: the closed banner without an apply control is expired', async () => {
  const v = await check(LINKEDIN, recorder({ status: 200, text: LINKEDIN_CLOSED }));
  assert.equal(v.result, 'expired');
  assert.equal(v.code, 'linkedin_closed_marker');
});

test('LinkedIn: an apply control without the banner is live', async () => {
  const onsite = await check(LINKEDIN, recorder({ status: 200, text: LINKEDIN_LIVE }));
  assert.equal(onsite.result, 'active');
  assert.equal(onsite.code, 'linkedin_apply_control');
  const modal = await check(LINKEDIN, recorder({
    status: 200, text: '<div id="job-details-topcard-apply-modal">Apply</div>',
  }));
  assert.equal(modal.result, 'active');
});

test('LinkedIn: one signal is never enough, and an unreadable body is inconclusive', async () => {
  const both = await check(LINKEDIN, recorder({ status: 200, text: `${LINKEDIN_CLOSED}${LINKEDIN_LIVE}` }));
  assert.equal(both.result, 'uncertain');
  assert.equal(both.code, 'linkedin_signals_disagree');

  const neither = await check(LINKEDIN, recorder({ status: 200, text: '<section><h1>Staff Engineer</h1></section>' }));
  assert.equal(neither.result, 'uncertain');

  assert.equal(await check(LINKEDIN, recorder({ status: 200, text: '' })), null);
  assert.equal(await check(LINKEDIN, recorder({ status: 429, text: '' })), null);
});

// ---------------------------------------------------------------------------
// 7. No Fluff Jobs — the board reads backwards in a browser
// ---------------------------------------------------------------------------

test('No Fluff Jobs: PUBLISHED is live, EXPIRED is closed', async () => {
  const live = await check(NOFLUFF, recorder(json({ status: 'PUBLISHED' })));
  assert.equal(live.result, 'active');
  assert.equal(live.code, 'nofluffjobs_api_published');

  const gone = await check(NOFLUFF, recorder(json({ status: 'EXPIRED', expiredBeforeDays: 3 })));
  assert.equal(gone.result, 'expired');
  assert.equal(gone.code, 'nofluffjobs_api_expired');
  assert.match(gone.reason, /3 day/);

  const odd = await check(NOFLUFF, recorder(json({ status: 'SUSPENDED' })));
  assert.equal(odd.result, 'uncertain');
  assert.equal(odd.code, 'nofluffjobs_status_unrecognised');
});

test('No Fluff Jobs: only a 404 DOES_NOT_EXIST closes the posting', async () => {
  const gone = await check(NOFLUFF, recorder(json({ status: 'DOES_NOT_EXIST' }, 404)));
  assert.equal(gone.result, 'expired');
  assert.equal(gone.code, 'nofluffjobs_api_gone');

  for (const body of [{ error: 'Not Found' }, { status: 'EXPIRED' }]) {
    assert.equal(await check(NOFLUFF, recorder(json(body, 404))), null, JSON.stringify(body));
  }
  assert.equal(await check(NOFLUFF, recorder({ status: 404, text: '<html>404</html>' })), null);
  // An unreadable 200 body is no answer at all.
  assert.equal(await check(NOFLUFF, recorder({ status: 200, text: '<html></html>' })), null);
  assert.equal(await check(NOFLUFF, recorder({ status: 429, text: '' })), null);
});

// ---------------------------------------------------------------------------
// 8. Tencent — the closed answer is a 500, and the page URL is often http
// ---------------------------------------------------------------------------

const TENCENT_ID = '2047225595858944000';

test('Tencent: Code 200 with this PostId is live, Code 500 E1005 is closed', async () => {
  const live = await check(TENCENT, recorder(json({ Code: 200, Data: { PostId: TENCENT_ID } })));
  assert.equal(live.result, 'active');
  assert.equal(live.code, 'tencent_api_active');

  const gone = await check(TENCENT, recorder(json({ Code: 500, Data: 'E1005' }, 500)));
  assert.equal(gone.result, 'expired');
  assert.equal(gone.code, 'tencent_api_e1005');

  // A 500 the rung cannot read, and a 200 naming another posting, stay uncertain.
  for (const [status, body] of [[500, { Code: 500, Data: 'E9999' }], [200, { Code: 200, Data: { PostId: '1' } }]]) {
    const v = await check(TENCENT, recorder(json(body, status)));
    assert.equal(v.result, 'uncertain', JSON.stringify(body));
    assert.equal(v.code, 'tencent_answer_unrecognised');
  }
  // A 19-digit id parsed as a JSON number cannot be exact, so it never matches.
  const inexact = await check(TENCENT, recorder(json({ Code: 200, Data: { PostId: Number(TENCENT_ID) } })));
  assert.equal(inexact.result, 'uncertain');
  // A null Data on a non-200 answer is named, not thrown on.
  const nullData = await check(TENCENT, recorder(json({ Code: 500, Data: null }, 500)));
  assert.equal(nullData.result, 'uncertain');
  assert.match(nullData.reason, /Data null/);
  assert.equal(await check(TENCENT, recorder({ status: 500, text: '<html>oops</html>' })), null);
});

// ---------------------------------------------------------------------------
// 9. VDAB — the closed vacancy keeps its page AND its apply button
// ---------------------------------------------------------------------------

test('VDAB: gepubliceerd decides, PASSIEF closes, HANGEND stays uncertain', async () => {
  const vacancy = (fields) => json({ referentie: { id: 74748133 }, ...fields });

  const live = recorder(vacancy({ gepubliceerd: true, status: 'ACTIEF' }));
  const active = await check(VDAB, live);
  assert.equal(active.result, 'active');
  assert.equal(active.code, 'vdab_api_published');
  assert.equal(live.calls[0].opts.headers['vej-key-monitor'], VEJ_KEY_MONITOR);

  const closed = await check(VDAB, recorder(vacancy({ gepubliceerd: false, status: 'PASSIEF' })));
  assert.equal(closed.result, 'expired');
  assert.equal(closed.code, 'vdab_api_closed');

  const pending = await check(VDAB, recorder(vacancy({ gepubliceerd: false, status: 'HANGEND' })));
  assert.equal(pending.result, 'uncertain');
  assert.equal(pending.code, 'vdab_api_pending');

  const odd = await check(VDAB, recorder(vacancy({ gepubliceerd: false, status: 'ONBEKEND' })));
  assert.equal(odd.result, 'uncertain');
  assert.equal(odd.code, 'vdab_status_unrecognised');
});

test('VDAB: only a 404 NOT_FOUND closes; a record for another vacancy falls back', async () => {
  const gone = await check(VDAB, recorder(json({ code: 'NOT_FOUND' }, 404)));
  assert.equal(gone.result, 'expired');
  assert.equal(gone.code, 'vdab_api_gone');

  assert.equal(await check(VDAB, recorder(json({ code: 'SOMETHING' }, 404))), null);
  assert.equal(await check(VDAB, recorder(json({ referentie: { id: 1 }, gepubliceerd: false, status: 'PASSIEF' }))), null);
  assert.equal(await check(VDAB, recorder(json({ gepubliceerd: false }))), null);
  // An id that is not a string or a safe integer never matches.
  assert.equal(await check(VDAB, recorder(json({ referentie: { id: [74748133] }, gepubliceerd: true }))), null);
  // A 403 (rotated key) or a 410 costs the rung, not the posting.
  assert.equal(await check(VDAB, recorder({ status: 403, text: '' })), null);
  assert.equal(await check(VDAB, recorder({ status: 410, text: '' })), null);
});

// ---------------------------------------------------------------------------
// 10. Workday — a withdrawn posting answers a structured 403
// ---------------------------------------------------------------------------

const WORKDAY = 'https://acme.wd1.myworkdayjobs.com/External/job/Berlin/Engineer_R123';

test('Workday: a 403 S22 body is a withdrawn posting; any other 403 stays inconclusive', async () => {
  const withdrawn = await check(WORKDAY, recorder(json({ httpStatus: 403, errorCode: 'S22' }, 403)));
  assert.equal(withdrawn.result, 'expired');
  assert.equal(withdrawn.code, 'workday_api_withdrawn');
  assert.equal(withdrawn.provider, 'workday');

  assert.equal(await check(WORKDAY, recorder(json({ httpStatus: 403, errorCode: 'S1' }, 403))), null);
  assert.equal(await check(WORKDAY, recorder({ status: 403, text: '<html>Attention Required! | Cloudflare</html>' })), null);

  // A 200 is still proof of a live posting, and the apply-flow suffix is still
  // stripped by the web-ui rung.
  const live = await check(WORKDAY, recorder(json({ jobPostingInfo: { title: 'Engineer' } })));
  assert.equal(live.result, 'active');
  assert.equal(live.code, 'workday_api_ok');
  assert.equal(resolveAtsApi(`${WORKDAY}/apply/autofillWithResume`).ats, 'workday');
});
