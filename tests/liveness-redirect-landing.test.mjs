// tests/liveness-redirect-landing.test.mjs — a dead posting URL that redirects to
// a generic careers landing page is expired when the page never names the role,
// and stays uncertain when it does (a migrated posting keeps its title). Also
// covers the sign-in redirect guard and the application-handoff exemption
// (parent #8427, #8320).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classifyLiveness } from '../server/lib/liveness-core.mjs';

const landing = 'Search jobs at Example Bank. Browse open roles by team. Teller. Branch Manager. Loan Officer. Apply now. '.repeat(4);
const base = {
  status: 200,
  requestedUrl: 'https://careers.examplebank.test/sr-analyst-fraud/job/28389898',
  finalUrl: 'https://www.examplebank.test/careers/',
  bodyText: landing,
  applyControls: ['Apply now'],
};

test('a landing page that omits the role title -> expired (redirected_to_landing)', () => {
  const v = classifyLiveness({ ...base, expectedTitle: 'Sr. Analyst, Fraud Risk Management' });
  assert.equal(v.result, 'expired');
  assert.equal(v.code, 'redirected_to_landing');
});

test('no title supplied -> still uncertain (redirected_off_posting)', () => {
  const v = classifyLiveness(base);
  assert.equal(v.result, 'uncertain');
  assert.equal(v.code, 'redirected_off_posting');
});

test('a landing page that names the role -> uncertain, not expired', () => {
  const v = classifyLiveness({
    ...base,
    finalUrl: 'https://www.examplebank.test/careers/search?q=fraud',
    bodyText: `${landing} Sr. Analyst, Fraud Risk Management. `.repeat(2),
    expectedTitle: 'Sr. Analyst, Fraud Risk Management',
  });
  assert.equal(v.result, 'uncertain');
  assert.equal(v.code, 'redirected_off_posting');
});

test('a redirect that keeps the job id stays active', () => {
  const v = classifyLiveness({
    ...base,
    finalUrl: 'https://jobs.examplebank.test/sr-analyst-fraud/job/28389898',
    bodyText: 'Sr. Analyst, Fraud Risk Management. Own fraud reviews and reporting for the bank. '.repeat(6),
    expectedTitle: 'Sr. Analyst, Fraud Risk Management',
  });
  assert.equal(v.result, 'active');
});

test('the role title matches regardless of letter case', () => {
  const v = classifyLiveness({
    ...base,
    finalUrl: 'https://www.examplebank.test/careers/search?q=fraud',
    bodyText: `${landing} SR. ANALYST, FRAUD RISK MANAGEMENT. `.repeat(2),
    expectedTitle: 'Sr. Analyst, Fraud Risk Management',
  });
  assert.equal(v.result, 'uncertain');
  assert.equal(v.code, 'redirected_off_posting');
});

test('an unrendered page behind a redirect stays uncertain', () => {
  const v = classifyLiveness({ ...base, bodyText: '', applyControls: [], expectedTitle: 'Sr. Analyst, Fraud Risk Management' });
  assert.equal(v.result, 'uncertain');
  assert.notEqual(v.code, 'redirected_to_landing');
});

test('a location tag in the stored title does not expire a page that names the role', () => {
  for (const expectedTitle of [
    'Software Engineer - Remote United States of America',
    'Software Engineer (Remote - United States of America)',
  ]) {
    const v = classifyLiveness({
      ...base,
      finalUrl: 'https://www.examplebank.test/careers/search?q=engineer',
      bodyText: `${landing} Software Engineer. Build and run services. `.repeat(2),
      expectedTitle,
    });
    assert.equal(v.result, 'uncertain', expectedTitle);
    assert.equal(v.code, 'redirected_off_posting', expectedTitle);
  }
  const deadTagged = classifyLiveness({ ...base, expectedTitle: 'Software Engineer - Remote United States of America' });
  assert.equal(deadTagged.result, 'expired');
  assert.equal(deadTagged.code, 'redirected_to_landing');
});

test('a department suffix stays in the match: "Director of Sales" is not "Director - Engineering"', () => {
  const v = classifyLiveness({
    ...base,
    bodyText: `${landing} Director of Sales. Lead the sales team. `.repeat(2),
    expectedTitle: 'Director - Engineering',
  });
  assert.equal(v.result, 'expired');
  assert.equal(v.code, 'redirected_to_landing');
});

// Sign-in pages behind a redirect are uncertain, not evidence the posting closed.
test('a sign-in page behind a redirect (body text or URL) -> uncertain (sign_in_required)', () => {
  const signIn = (extra) => classifyLiveness({
    ...base,
    expectedTitle: 'Sr. Analyst, Fraud Risk Management',
    ...extra,
  });
  const signInBody = signIn({
    finalUrl: 'https://careers.examplebank.test/account',
    bodyText: 'Please sign in to continue to your account. Use your email address and password. '.repeat(6),
    applyControls: [],
  });
  assert.equal(signInBody.result, 'uncertain');
  assert.equal(signInBody.code, 'sign_in_required');

  const signInUrl = signIn({
    finalUrl: 'https://careers.examplebank.test/login?next=%2Fjob',
    bodyText: 'Email address. Password. Forgot your password? Remember this device. '.repeat(8),
    applyControls: [],
  });
  assert.equal(signInUrl.result, 'uncertain');
  assert.equal(signInUrl.code, 'sign_in_required');
});

test('a landing page with a Sign in nav link is still expired', () => {
  const v = classifyLiveness({
    ...base,
    expectedTitle: 'Sr. Analyst, Fraud Risk Management',
    bodyText: `${landing} Sign in. Register. `.repeat(2),
  });
  assert.equal(v.result, 'expired');
  assert.equal(v.code, 'redirected_to_landing');
});

test('"You need to sign a consent form" is not a sign-in prompt', () => {
  const v = classifyLiveness({
    ...base,
    expectedTitle: 'Sr. Analyst, Fraud Risk Management',
    bodyText: `${landing} You need to sign a consent form before applying. `.repeat(2),
  });
  assert.equal(v.code, 'redirected_to_landing');
});

// A board's apply link hands the reader to the employer's own page (LaraJobs,
// #8320). The board's id is absent from the employer's address, so the redirect
// stays unconfirmed; a closure stated there still counts, and a 404 is gone.
const employerForm = 'Join Acme. Tell us about yourself. First name. Last name. Email. Upload your resume. Submit application. '.repeat(4);
const digitRunAd = 'https://board.example.test/jobs/acme-php-developer-01m9012345dk6hyjydk6zfmzq1/apply';
const handoff = (extra) => classifyLiveness({
  status: 200,
  requestedUrl: digitRunAd,
  finalUrl: 'https://careers.acme.test/openings/php',
  bodyText: employerForm,
  applyControls: ['Submit application'],
  expectedTitle: 'PHP Developer',
  ...extra,
});

test('an application handoff stays uncertain, not expired and not active', () => {
  const offPosting = (v) => v.result === 'uncertain' && v.code === 'redirected_off_posting';
  assert.ok(offPosting(handoff()), 'a page that does not name the title stays uncertain');
  assert.ok(offPosting(handoff({ bodyText: `${employerForm} Senior Accountant. Apply now.`, applyControls: ['Apply now'] })), 'an Apply control on another role\'s page is not active');
  assert.ok(offPosting(handoff({ bodyText: `PHP Developer. ${employerForm}`, applyControls: [] })), 'naming the role with no control is not no_apply_control');
});

test('a closure stated on the employer\'s page still expires the posting; a 404 is gone', () => {
  const closed = handoff({ bodyText: `${employerForm} This position has been filled.` });
  assert.equal(closed.result, 'expired');
  assert.equal(closed.code, 'expired_body');
  const gone = handoff({ status: 404, bodyText: 'Not found', applyControls: [] });
  assert.equal(gone.result, 'expired');
  assert.equal(gone.code, 'http_gone');
});

test('a handoff to a sign-in path or hash route is uncertain, whatever the page says', () => {
  const plainAd = 'https://board.example.test/jobs/acme-php-developer-01m90yrgy8dk6hyjydk6zfmzq1/apply';
  for (const requestedUrl of [digitRunAd, plainAd]) {
    const loginWall = handoff({
      requestedUrl,
      finalUrl: 'https://accounts.acme.test/login?next=%2Fopenings%2Fphp',
      bodyText: `${'Email address. Password. Forgot your password? Remember this device. '.repeat(8)} This position has been filled.`,
      applyControls: ['Apply with LinkedIn'],
    });
    assert.equal(loginWall.result, 'uncertain', 'login path');
    assert.equal(loginWall.code, 'sign_in_required', 'login path');

    const hashRoute = handoff({ requestedUrl, finalUrl: 'https://careers.acme.test/portal#/login' });
    assert.equal(hashRoute.result, 'uncertain', 'hash route');
    assert.equal(hashRoute.code, 'sign_in_required', 'hash route');
  }
});

test('a sign-in return address in the query is not a sign-in wall', () => {
  const plainAd = 'https://board.example.test/jobs/acme-php-developer-01m90yrgy8dk6hyjydk6zfmzq1/apply';
  const returnAddress = 'https://careers.acme.test/openings/php?next=/login';
  for (const [requestedUrl, expectedCode] of [[digitRunAd, 'redirected_off_posting'], [plainAd, 'apply_control_visible']]) {
    const queryOnly = handoff({ requestedUrl, finalUrl: returnAddress });
    assert.equal(queryOnly.code, expectedCode, requestedUrl);
    const closed = handoff({ requestedUrl, finalUrl: returnAddress, bodyText: `${employerForm} This position has been filled.` });
    assert.equal(closed.result, 'expired', requestedUrl);
    assert.equal(closed.code, 'expired_body', requestedUrl);
  }
});

test('sign-in wording on the employer\'s page does not make a link with no id a sign-in wall', () => {
  const plainAd = 'https://board.example.test/jobs/acme-php-developer-01m90yrgy8dk6hyjydk6zfmzq1/apply';
  const v = handoff({ requestedUrl: plainAd, bodyText: `${employerForm} Sign in to apply faster next time.` });
  assert.equal(v.result, 'active');
  assert.equal(v.code, 'apply_control_visible');
});

test('an apply link back on the board is not a handoff; a posting page that leaves its site is not either', () => {
  const backOnBoard = handoff({ finalUrl: 'https://board.example.test/', bodyText: landing });
  assert.equal(backOnBoard.result, 'expired');
  assert.equal(backOnBoard.code, 'redirected_to_landing');
  const onBoardWww = handoff({ finalUrl: 'https://www.board.example.test/jobs', bodyText: landing });
  assert.equal(onBoardWww.result, 'expired');
  assert.equal(onBoardWww.code, 'redirected_to_landing');
  const notApplyLink = handoff({ requestedUrl: 'https://board.example.test/jobs/acme-php-developer-01m9012345dk6hyjydk6zfmzq1', bodyText: landing });
  assert.equal(notApplyLink.result, 'expired');
  assert.equal(notApplyLink.code, 'redirected_to_landing');
});
