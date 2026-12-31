// tests/liveness-uk-gov-closed.test.mjs — closed adverts on two UK public-sector
// job sites read as expired (parent #8730).
//
// Apply for a public appointment (GOV.UK) and NHS Jobs keep a closed advert's
// whole page up under a banner, and both pages carry controls that read as
// Apply on a closed advert: the service's name "Apply for a public appointment"
// and a "How to apply" accordion button, an attachment named "HOW TO APPLY.pdf".
// The parent's browser fixture half is not applicable in web-ui (no browser rung).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classifyLiveness } from '../server/lib/liveness-core.mjs';

const PA_CLOSED_URL = 'https://apply-for-public-appointment.service.gov.uk/roles/1234';
const PA_OPEN_URL = 'https://apply-for-public-appointment.service.gov.uk/roles/1235';
const NHS_CLOSED_URL = 'https://www.jobs.nhs.uk/candidate/jobadvert/C1234-25-0001';
const NHS_OPEN_URL = 'https://www.jobs.nhs.uk/candidate/jobadvert/C1234-26-00002';

const PA_CHROME = ['Skip to main content', 'Apply for a public appointment', 'Back', 'How to apply , Show How to apply , Show this section'];
const NHS_ATTACHMENTS = ['Skip to main content', 'Role Profile.pdf (PDF, 154 KB)', 'HOW TO APPLY.pdf (PDF, 193 KB)'];

const ROLE_COPY = 'The board sets the strategy, holds the executive to account and oversees governance, risk and the use of public money. '.repeat(3);
const PA_BANNER = 'Important\nYou can’t apply for this appointment\nThe application deadline has passed or the appointment has been closed for applications.';

const classify = (url, bodyText, applyControls) =>
  classifyLiveness({ status: 200, requestedUrl: url, finalUrl: url, bodyText, applyControls });

const expect = (v, result, code, label) => {
  assert.equal(v.result, result, `${label}: ${JSON.stringify(v)}`);
  assert.equal(v.code, code, label);
};

test('closed public appointment pages: banner, heading or explanation alone', () => {
  expect(
    classify(PA_CLOSED_URL, `Apply for a public appointment\nBack\n${PA_BANNER}\nAppointment details\n${ROLE_COPY}`, PA_CHROME),
    'expired', 'expired_body', 'banner and chrome');
  expect(
    classify(PA_CLOSED_URL, `Important\nYou cannot apply for this appointment\nThe application deadline has passed.\n${ROLE_COPY}`, PA_CHROME),
    'expired', 'expired_body', 'heading over the deadline sentence');
  expect(
    classify(PA_CLOSED_URL, `Important\nThe appointment has been closed for applications.\n${ROLE_COPY}`, PA_CHROME),
    'expired', 'expired_body', 'explanation alone');
});

test('open public appointment with eligibility copy stays active or uncertain, never expired', () => {
  const PA_OPEN_BODY = [
    'Apply for a public appointment', 'Appointment details', 'Example Standards Agency - Chair',
    'Application deadline\t11pm on 11 January 2027', 'Apply for this appointment', ROLE_COPY,
    'You can’t apply for this appointment if you are currently employed by the agency or its sponsor department.',
    'We cannot accept applications submitted after the closing date.',
  ].join('\n');
  expect(classify(PA_OPEN_URL, PA_OPEN_BODY, [...PA_CHROME, 'Apply for this appointment']), 'active', 'apply_control_visible', 'open role');
  expect(classify(PA_OPEN_URL, PA_OPEN_BODY, []), 'uncertain', 'no_apply_control', 'eligibility copy with no Apply control');
});

test('closed NHS Jobs advert with "HOW TO APPLY.pdf" or no Apply control reads expired', () => {
  const NHS_CLOSED_BODY = `Example NHS Foundation Trust\nNon-Executive Director\nInformation:\nThis job is now closed\nJob summary\n${ROLE_COPY}`;
  expect(classify(NHS_CLOSED_URL, NHS_CLOSED_BODY, NHS_ATTACHMENTS), 'expired', 'expired_body', 'with attachment');
  expect(classify(NHS_CLOSED_URL, NHS_CLOSED_BODY, ['Skip to main content']), 'expired', 'expired_body', 'no apply control');
});

test('open NHS Jobs advert stays active; closed-loop prose stays live', () => {
  expect(
    classify(NHS_OPEN_URL,
      `Example NHS Foundation Trust\nHead of People Advisory\nThe closing date is 17 December 2026\nApply for this job\n${ROLE_COPY}\n` +
      'This vacancy may close early if we receive a high number of applications, so please apply as soon as you can.',
      ['Skip to main content', 'Apply for this job', 'Job Description.pdf (PDF, 388 KB)']),
    'active', 'apply_control_visible', 'open advert');
  expect(
    classify(NHS_OPEN_URL, `This role is now closed-loop: the team owns the service end to end. ${ROLE_COPY}`, ['Apply for this job']),
    'active', 'apply_control_visible', 'closed-loop prose');
});

test('"closed to external applicants" is live copy; "closed to new applicants" is a closure', () => {
  for (const sentence of [
    'This role is now closed to external applicants; internal candidates can still apply.',
    'This role is now closed to internal candidates. External candidates can still apply.',
    'This role is closed to external applicants; internal candidates can still apply.',
    'This role is closed to internal candidates. External candidates can still apply.',
  ]) {
    expect(classify(NHS_OPEN_URL, `${sentence}\n${ROLE_COPY}`, ['Apply for this job']), 'active', 'apply_control_visible', sentence);
    expect(classify(NHS_OPEN_URL, `${sentence}\n${ROLE_COPY}`, []), 'uncertain', 'no_apply_control', sentence);
  }
  for (const sentence of [
    'This job is now closed to new applicants.',
    'This job is now closed to applications.',
    'This job is closed to new applicants.',
  ]) {
    expect(classify(NHS_CLOSED_URL, `${sentence}\n${ROLE_COPY}`, ['Apply for this job']), 'expired', 'expired_body', sentence);
  }
});
