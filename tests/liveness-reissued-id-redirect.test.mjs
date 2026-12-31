// tests/liveness-reissued-id-redirect.test.mjs — a redirect that reissues the
// posting under a new id scheme is still the posting (parent #9186).
//
// A board moved its postings from /careers/{uuid} to /careers/{number}/{slug}
// and redirects the old address. The requested id was gone from the final URL,
// so the redirect guard read the posting as uncertain/redirected_off_posting.
// The guard keeps its job for every other redirect: to a listing page, to
// another host, and to another posting of the same id kind.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classifyLiveness } from '../server/lib/liveness-core.mjs';

const UUID = 'd409026e-8311-4cc0-8e9f-43926f42aa97';
const bodyText = 'Forward Deployed Engineer. '.repeat(30);
const applyControls = ['SUBMIT APPLICATION'];
const verdict = (requestedUrl, finalUrl) => classifyLiveness({ status: 200, requestedUrl, finalUrl, bodyText, applyControls });

test('a reissued posting id keeps the posting active, and every other redirect stays off the posting', () => {
  const cases = [
    [`https://ats.example.ai/careers/${UUID}?src=LinkedIn`, 'https://ats.example.ai/careers/10069/forward-deployed-engineer?src=LinkedIn',
      'apply_control_visible', 'a UUID reissued as a number in the same segment'],
    ['https://jobs.example.com/careers/1234567', `https://jobs.example.com/careers/${UUID}`,
      'apply_control_visible', 'a number reissued as a UUID'],
    [`https://ats.example.ai/careers/${UUID}`, 'https://ats.example.ai/careers',
      'redirected_off_posting', 'a redirect to the listing page'],
    [`https://ats.example.ai/careers/${UUID}`, 'https://ats.example.ai/careers/search?page=10069',
      'redirected_off_posting', 'a number in another segment'],
    [`https://ats.example.ai/careers/${UUID}`, 'https://other.example.ai/careers/10069/role',
      'redirected_off_posting', 'a redirect to another host'],
    [`https://ats.example.ai/careers/${UUID}`, 'https://ats.example.ai/jobs/10069/role',
      'redirected_off_posting', 'a different path before the id'],
    ['https://jobs.example.com/careers/1234567', 'https://jobs.example.com/careers/7654321',
      'redirected_off_posting', 'another posting of the same id kind'],
    [`https://ats.example.ai/careers/${UUID}`, 'https://ats.example.ai/careers/10069/login',
      'sign_in_required', 'a reissued id that lands on a sign-in path'],
    [`https://ats.example.ai/careers/${UUID}`, 'https://ats.example.ai/careers/10069/engineer?returnUrl=/login',
      'apply_control_visible', 'a reissued id with a sign-in return address in the query'],
    [`https://ats.example.ai/careers/${UUID}`, 'https://ats.example.ai/careers/10069/#/login',
      'sign_in_required', 'a reissued id that lands on a hash-routed sign-in page'],
    [`https://ats.example.ai/careers/${UUID}`, 'https://ats.example.ai/careers/10069/engineer#/apply?next=/login',
      'apply_control_visible', 'a reissued id with a hash route whose query names a sign-in'],
    [`https://ats.example.ai/careers/${UUID}`, 'https://ats.example.ai/careers/10069/#!/login',
      'sign_in_required', 'a reissued id that lands on a hashbang sign-in route'],
    [`https://ats.example.ai/careers/Openings/${UUID}`, 'https://ats.example.ai/careers/openings/10069/role',
      'redirected_off_posting', 'a path that differs only in case before the id'],
    [`https://ats.example.ai/careers/${UUID.toUpperCase()}`, 'https://ats.example.ai/careers/10069/role',
      'apply_control_visible', 'an upper-case UUID reissued as a number'],
  ];
  for (const [from, to, code, label] of cases) {
    assert.equal(verdict(from, to).code, code, `${label}: ${JSON.stringify(verdict(from, to))}`);
  }
});

test('a reissued redirect whose page asks to sign in is sign_in_required; the same text on a direct posting stays active', () => {
  const signInBody = 'Please sign in to continue. ' + bodyText;
  const reissuedSignIn = classifyLiveness({
    status: 200,
    requestedUrl: `https://ats.example.ai/careers/${UUID}`,
    finalUrl: 'https://ats.example.ai/careers/10069/engineer?returnUrl=/login',
    bodyText: signInBody,
    applyControls: ['Apply with LinkedIn'],
  });
  assert.equal(reissuedSignIn.code, 'sign_in_required');

  const direct = classifyLiveness({
    status: 200,
    requestedUrl: 'https://ats.example.ai/careers/10069/engineer',
    finalUrl: 'https://ats.example.ai/careers/10069/engineer',
    bodyText: signInBody,
    applyControls: ['Apply with LinkedIn'],
  });
  assert.equal(direct.code, 'apply_control_visible');
});
