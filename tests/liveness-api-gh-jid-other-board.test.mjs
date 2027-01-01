// tests/liveness-api-gh-jid-other-board.test.mjs — a leftover ?gh_jid= on another
// board's link does not send the closed-posting check to Greenhouse (parent #9897).
// The number there belongs to an unrelated job, so its answer says nothing about
// this posting.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkLivenessViaApi, resolveAtsApi } from '../server/lib/liveness-api.mjs';

const UUID = '2f4f6cd5-2ad8-4a0c-847b-5b3c12cc63e9';

test('a board with its own API entry keeps it when the link carries a gh_jid', () => {
  for (const [ats, url] of [
    ['lever', `https://jobs.lever.co/acme/${UUID}`],
    ['ashby', `https://jobs.ashbyhq.com/acme/${UUID}`],
    ['workable', 'https://apply.workable.com/acme/j/ABC123'],
    ['workable-short', 'https://apply.workable.com/j/ABC123'],
    ['workday', 'https://acme.wd1.myworkdayjobs.com/en-US/Careers/job/Remote/Engineer_R1'],
    ['smartrecruiters', 'https://jobs.smartrecruiters.com/Acme/744000012345678-engineer'],
    ['hirehive', 'https://acme.hirehive.com/backend-engineer-berlin-Ab12Cd'],
    ['linkedin', 'https://www.linkedin.com/jobs/view/4402976479'],
  ]) {
    const plain = resolveAtsApi(url);
    const tagged = resolveAtsApi(`${url}?gh_jid=42`);
    assert.equal(plain?.ats, ats, url);
    assert.equal(tagged?.ats, ats, `${url}?gh_jid=42`);
    assert.equal(tagged.apiUrl, plain.apiUrl);
  }
});

test('a board whose link names the posting stays with the browser when no API entry takes it', () => {
  for (const url of [
    'https://acme.recruitee.com/o/engineer',
    'https://acme.jobs.personio.de/job/12345',
    'https://careers-acme.icims.com/jobs/1234/engineer/job',
    'https://jobs.jobvite.com/acme/job/oABC12',
    'https://acme.teamtailor.com/jobs/123-engineer',
    'https://acme.breezy.hr/p/abc-engineer',
    'https://acme.bamboohr.com/careers/12',
    `https://ats.rippling.com/acme/jobs/${UUID}`,
    'https://jobs.workable.com/view/abc/engineer',
    // An entry that takes https only leaves a plain-http link to the browser too.
    `http://jobs.lever.co/acme/${UUID}`,
    'http://acme.hirehive.com/backend-engineer-berlin-Ab12Cd',
    'http://acme.careers.hibob.com/jobs/0b1c2d3e-0000-4000-8000-000000000001',
    'http://acme.zohorecruit.com/jobs/Careers/100000000001853029/Senior-Engineer',
    'http://recruiting.ultipro.com/EXA1000EXCO/JobBoard/0c8a6f9e-2b1d-4e57-9a3c-5d7f1e2b4c60/',
  ]) {
    assert.equal(resolveAtsApi(`${url}?gh_jid=42`), null, url);
  }
});

test('a page that embeds Greenhouse still resolves by its gh_jid', () => {
  for (const url of [
    'https://careers.acme.com/jobs?gh_jid=8001',
    'https://app.careerpuck.com/job-board/acme/job/8001?gh_jid=8001',
  ]) {
    assert.equal(resolveAtsApi(url)?.ats, 'greenhouse-embedded', url);
  }
});

test('a live posting is not read as closed because an unrelated Greenhouse job is gone', async () => {
  const posting = `https://jobs.lever.co/acme/${UUID}?gh_jid=42`;
  const answers = {
    [`https://api.lever.co/v0/postings/acme/${UUID}`]: { status: 200, text: '{}' },
    'https://boards.greenhouse.io/embed/job_app?token=42': { status: 404, text: '' },
  };
  const calls = [];
  const safeGet = async (url) => {
    calls.push(String(url));
    assert.ok(answers[String(url)], `unexpected request ${url}`);
    return { ...answers[String(url)], finalUrl: url };
  };
  const verdict = await checkLivenessViaApi(posting, { safeGet });
  assert.equal(verdict?.result, 'active');
  assert.deepEqual(calls, [`https://api.lever.co/v0/postings/acme/${UUID}`]);
});
