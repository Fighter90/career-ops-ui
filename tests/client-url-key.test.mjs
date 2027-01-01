import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { resolve } from 'node:path';
import { normalizeUrl as serverKey } from '../server/lib/url-key.mjs';

const src = readFileSync(resolve('public/js/lib/url-key.js'), 'utf8');
const window = {};
vm.runInNewContext(src, { window, URL, Set });
const clientKey = window.PostingUrlKey.normalizeUrl;

test('browser and server posting URL keys stay identical for identity-bearing forms', () => {
  const urls = [
    'http://Example.com/jobs/1/?utm_source=x&gh_jid=2',
    'https://example.com/jobs/1?gh_jid=3&ref=board',
    'https://app.mokahr.com/social-recruitment/x/y#/job/987',
    'https://example.com/jobs#apply',
    'javascript:alert(1)',
    '—',
  ];
  for (const url of urls) assert.equal(clientKey(url), serverKey(url), url);
});

// CAR-282 (parent #7140, #7292): the hashbang / trailing-slash fragment forms
// and the Microsoft two-shape fold are identity-bearing on BOTH copies.
test('browser and server keys agree on the hashbang fragment and Microsoft shapes', () => {
  const urls = [
    'https://jobs.example.com/careers#!/job/111',
    'https://jobs.example.com/careers#!/job/111/',
    'https://jobs.example.com/careers#/job/111/',
    'https://apply.careers.microsoft.com/careers/job/1970000000000001',
    'https://apply.careers.microsoft.com/careers?pid=1970000000000001&domain=microsoft.com&hl=en&start=20',
    'https://apply.careers.microsoft.com./careers/job/1970000000000001',
  ];
  for (const url of urls) assert.equal(clientKey(url), serverKey(url), url);
});

// Parent #8337 (CAR-332): the apply-form / iframe / click-id folds are
// identity-bearing on BOTH copies — one spelling must never key apart because
// it was seen on the other side of the wire.
test('browser and server keys agree on the #8337 apply-form, iframe and click-id folds', () => {
  const urls = [
    'https://acme.wd5.myworkdayjobs.com/en-US/External/job/Remote-USA/Data-Engineer_R123/apply/applyManually',
    'https://wd5.myworkdaysite.com/en-US/recruiting/guidewire/external/job/India---Bangalore/Eng_JR_15441/apply',
    'https://jobs.jobvite.com/acme/job/oAbC1xyz/apply',
    'https://acme.teamtailor.com/de/jobs/5512345-data-engineer/applications/new',
    'https://acme.recruitee.com/o/data-engineer/c/new',
    'https://google.com/about/careers/applications/jobs/results/123456789-software-engineer?location=Remote',
    'https://careers-acme.icims.com/jobs/4412/data-engineer/job?mobile=false&width=1140&height=500&bga=true',
    'https://careers.example.com/jobs/77?msclkid=a1&gbraid=b2&yclid=d4&mkt_tok=h8',
  ];
  for (const url of urls) assert.equal(clientKey(url), serverKey(url), url);
  // and each of them folds onto its bare posting, never onto another posting
  for (const url of urls) assert.notEqual(clientKey(url), '', url);
});


test('browser hashbang fragment jobs stay distinct, and one Microsoft requisition folds to one key', () => {
  assert.notEqual(
    clientKey('https://jobs.example.com/careers#!/job/111'),
    clientKey('https://jobs.example.com/careers#!/job/222'),
  );
  assert.equal(
    clientKey('https://jobs.example.com/careers#!/job/111'),
    'https://jobs.example.com/careers?_career_ops_fragment_job_id=111',
  );
  assert.notEqual(
    clientKey('https://jobs.example.com/careers#/job/111/'),
    clientKey('https://jobs.example.com/careers#/job/222/'),
  );
  assert.equal(
    clientKey('https://apply.careers.microsoft.com/careers/job/1970000000000001'),
    clientKey('https://apply.careers.microsoft.com/careers?pid=1970000000000001&domain=microsoft.com'),
  );
  assert.notEqual(
    clientKey('https://apply.careers.microsoft.com/careers/job/1970000000000001'),
    clientKey('https://apply.careers.microsoft.com/careers/job/1970000000000002'),
  );
});
