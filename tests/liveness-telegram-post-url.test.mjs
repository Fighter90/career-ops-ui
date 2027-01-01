// tests/liveness-telegram-post-url.test.mjs — a Telegram channel post permalink
// is a message page, not an employer posting page: its 404/410, deletion or
// closure banner says nothing about the vacancy and must never close it
// (parent #9690). web-ui has no browser rung or batch evaluator, so this covers
// the core classifier, the closure-evidence predicate and the API rung.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classifyLiveness, isClosureEvidence } from '../server/lib/liveness-core.mjs';
import { checkLivenessViaApi } from '../server/lib/liveness-api.mjs';

const TG = 'https://t.me/DotNetRuJobsFeed/5972';

test('HTTP 404/410 and closure banners on a Telegram post permalink are uncertain, not expired', () => {
  for (const status of [404, 410]) {
    const v = classifyLiveness({ status, requestedUrl: TG, finalUrl: TG, bodyText: 'Not found', applyControls: [] });
    assert.deepEqual([v.result, v.code], ['uncertain', 'non_employer_post_url'], `HTTP ${status}`);
  }
  for (const bodyText of ['This job is no longer available.', 'Вакансия закрыта', 'This job has expired']) {
    const v = classifyLiveness({ status: 200, requestedUrl: TG, finalUrl: TG, bodyText, applyControls: ['Apply'] });
    assert.equal(v.result, 'uncertain', bodyText);
    assert.equal(v.code, 'non_employer_post_url', bodyText);
  }
  const redirected = classifyLiveness({
    status: 404,
    requestedUrl: 'https://example.com/jobs/1',
    finalUrl: TG,
    bodyText: 'Not found',
    applyControls: [],
  });
  assert.deepEqual([redirected.result, redirected.code], ['uncertain', 'non_employer_post_url']);
});

test('a normal employer posting still closes on 404/410', () => {
  for (const status of [404, 410]) {
    const url = 'https://boards.greenhouse.io/acme/jobs/123';
    const v = classifyLiveness({ status, requestedUrl: url, finalUrl: url, bodyText: '', applyControls: [] });
    assert.deepEqual([v.result, v.code], ['expired', 'http_gone']);
  }
});

test('isClosureEvidence refuses a Telegram permalink even with an expired verdict', () => {
  const expired = { url: TG, result: 'expired', code: 'http_gone' };
  assert.equal(isClosureEvidence(expired), false);
  assert.equal(isClosureEvidence({ result: 'expired', code: 'http_gone' }, TG), false);
  assert.equal(isClosureEvidence({ result: 'expired', code: 'http_gone' }, 'https://boards.greenhouse.io/acme/jobs/1'), true);
  assert.equal(isClosureEvidence({ result: 'expired', code: 'http_gone' }), true);
});

test('a post permalink is recognized in its URL spellings; a channel page or reserved route is not', () => {
  for (const url of [
    'https://t.me/DotNetRuJobsFeed/5972',
    'https://www.t.me/DotNetRuJobsFeed/5972',
    'http://telegram.me/DotNetRuJobsFeed/5972',
  ]) {
    const v = classifyLiveness({ status: 404, requestedUrl: url, finalUrl: url, bodyText: '', applyControls: [] });
    assert.equal(v.code, 'non_employer_post_url', url);
  }
  for (const url of [
    'https://t.me/DotNetRuJobsFeed',
    'https://t.me/s/DotNetRuJobsFeed',
    'https://t.me/joinchat/12345678',
    'https://example.com/jobs/1',
  ]) {
    assert.equal(isClosureEvidence({ url, result: 'expired', code: 'http_gone' }), true, url);
  }
});

test('checkLivenessViaApi answers a Telegram permalink conservatively without a request', async () => {
  let called = false;
  const safeGet = async () => { called = true; throw new Error('must not fetch'); };
  const v = await checkLivenessViaApi(TG, { safeGet });
  assert.deepEqual([v.result, v.code], ['uncertain', 'non_employer_post_url']);
  assert.equal(called, false);
});
