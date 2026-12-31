/**
 * Liveness classifier — the pre-range drift the web-ui mirror never carried:
 * closure banners the parent learned years before this sync (P-L1), the
 * CareerViet deadline rung, and the `insufficient_content` verdict.
 *
 * Pure and CI-isolated: one zero-dep module, no network, no filesystem, no
 * parent project.
 *
 * Why each case matters: an `expired` verdict is written to scan-history as
 * skipped_expired, and every later scan dedup-filters that URL out — so a
 * false "expired" silently deletes a real job, while a false "uncertain" costs
 * one wasted re-check. Every rung below is either a closure banner the parent
 * reads and web-ui did not (a real dead posting left in the pipeline), or the
 * reverse asymmetry (a live posting read as dead).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classifyLiveness } from '../server/lib/liveness-core.mjs';

// Padding to clear MIN_CONTENT_CHARS (300) so the short-body
// `insufficient_content` heuristic never fires and masks the branch under test.
const FILLER = ' ' + 'x'.repeat(400);

// A posting URL pair that keeps its job id across the redirect, so the
// `redirected_off_posting` guard stays out of the way.
const URL = 'https://boards.example.com/acme/jobs/1234567';

const post = (over = {}) => classifyLiveness({
  status: 200,
  requestedUrl: URL,
  finalUrl: URL,
  applyControls: [],
  ...over,
});

// ---------------------------------------------------------------------------
// 1. HARD closure banners absent from the mirror
// ---------------------------------------------------------------------------

test('hard banners: the five ATS-specific closure notices read as expired', () => {
  for (const [banner, name] of [
    ["You can't view this job because it's not available at this time.", 'generic not-available page'],
    ['The job you are looking for may have closed.', 'Eightfold'],
    ["The job you're searching for might have closed.", 'Eightfold (contraction)'],
    ['Deze vacature is niet meer gepubliceerd.', 'VDAB'],
    ['Oferta cerrada el 14/10/2026', 'getManfred'],
  ]) {
    const v = post({ bodyText: `${banner}${FILLER}` });
    assert.equal(v.result, 'expired', name);
    assert.equal(v.code, 'expired_body', name);
  }
});

test('hard banners: the five Polish closure phrases read as expired', () => {
  // normalizeForMatch() folds ą/ń/ż but not ł (NFD does not decompose it), so
  // the patterns carry [łl] classes and the pages arrive in both spellings.
  for (const [banner, name] of [
    ['Ogłoszenie wygasło', 'ogłoszenie wygasło'],
    ['Ogloszenie wygaslo', 'accent-free spelling'],
    ['Pracodawca zakończył zbieranie zgłoszeń', 'zbieranie zgłoszeń'],
    ['Oferta jest nieaktualna', 'oferta jest nieaktualna'],
    ['Oferta archiwalna', 'oferta archiwalna'],
    ['Kandydaci nie są już akceptowani', 'kandydaci nie są już akceptowani'],
  ]) {
    const v = post({ bodyText: `${banner}${FILLER}` });
    assert.equal(v.result, 'expired', name);
    assert.equal(v.code, 'expired_body', name);
  }
});

test('hard banners beat a visible apply control, exactly like the existing hard tier', () => {
  // The parent's tiers are load-bearing (ADR-0004): these banners sit in HARD
  // because a closed page can keep its Apply button (VDAB, Polish boards,
  // getManfred), so a live-looking control must not rescue them.
  const v = post({
    bodyText: `Deze vacature is niet meer gepubliceerd.${FILLER}`,
    applyControls: ['Solliciteer nu'],
  });
  assert.equal(v.result, 'expired');
  assert.equal(v.code, 'expired_body');
});

test('the new banners do not fire on live copy that merely shares their subject', () => {
  // The Eightfold pattern needs a closed verb: naming the posting is not a
  // closure. Without this control a pattern anchored on "the job you are
  // looking for" would expire every page that says it.
  const live = post({
    bodyText: `The job you are looking for is listed below.${FILLER}`,
    applyControls: ['Apply'],
  });
  assert.equal(live.result, 'active');
  // Nor does a live posting describing how it will end.
  const closing = post({
    bodyText: `The job you are looking for will close once the role has been filled.${FILLER}`,
    applyControls: ['Apply'],
  });
  assert.equal(closing.result, 'active');
});

// ---------------------------------------------------------------------------
// 2. Paylocity's dead-posting URL
// ---------------------------------------------------------------------------

test('the Paylocity jobnotfound URL is a closure, in every spelling of the tail', () => {
  for (const suffix of ['', '/', '?jobId=42', '#top']) {
    const v = post({ finalUrl: `https://recruiting.paylocity.com/recruiting/jobs/jobnotfound${suffix}` });
    assert.equal(v.result, 'expired', suffix);
    assert.equal(v.code, 'expired_url', suffix);
  }
});

test('a normal Paylocity posting URL is not a closure', () => {
  const detail = 'https://recruiting.paylocity.com/recruiting/jobs/Details/123456/Acme/Engineer';
  const v = post({
    requestedUrl: detail,
    finalUrl: detail,
    bodyText: FILLER,
    applyControls: ['Apply'],
  });
  assert.equal(v.result, 'active');
});

// ---------------------------------------------------------------------------
// 3. CareerViet's stated deadline
// ---------------------------------------------------------------------------

test('a past application deadline closes the posting even with an intact apply control', () => {
  // "Hết hạn nộp 30/11/2026" — normalizeForMatch folds the Vietnamese tone marks
  // to "het han nop 30/11/2026".
  const v = post({
    bodyText: `Hết hạn nộp 30/11/2026${FILLER}`,
    applyControls: ['NỘP ĐƠN ỨNG TUYỂN'],
    now: new Date('2026-12-01T00:00:00Z'),
  });
  assert.equal(v.result, 'expired');
  assert.equal(v.code, 'deadline_passed');
  assert.match(v.reason, /30\/11\/2026/);
});

test('the deadline day itself is still open', () => {
  const v = post({
    bodyText: `Hết hạn nộp 30/11/2026${FILLER}`,
    applyControls: ['Apply'],
    now: new Date('2026-11-29T17:00:00Z'), // 2026-11-30 00:00 in Ho Chi Minh City
  });
  assert.equal(v.result, 'active');
});

test('the deadline is read in Vietnam time, not UTC', () => {
  // 2026-11-30T18:00Z is already 2026-12-01 01:00 in Asia/Ho_Chi_Minh: the
  // posting is one day past its deadline even though UTC still says 30/11.
  const overdue = post({
    bodyText: `Hết hạn nộp 30/11/2026${FILLER}`,
    applyControls: ['Apply'],
    now: new Date('2026-11-30T18:00:00Z'),
  });
  assert.equal(overdue.result, 'expired');
  assert.equal(overdue.code, 'deadline_passed');
});

test('an impossible date is not read as a closure', () => {
  const v = post({
    bodyText: `Hết hạn nộp 31/02/2026${FILLER}`,
    applyControls: ['Apply'],
    now: new Date('2027-01-01T00:00:00Z'),
  });
  assert.equal(v.result, 'active');
});

test('only the first stated deadline counts, and only as a whole date', () => {
  const v = post({
    bodyText: `Hết hạn nộp 30/11${FILLER}`,
    applyControls: ['Apply'],
    now: new Date('2027-01-01T00:00:00Z'),
  });
  assert.equal(v.result, 'active');
});

test('a deadline is not read on a page that redirected off the posting', () => {
  const v = post({
    requestedUrl: 'https://boards.example.com/acme/jobs/1234567',
    finalUrl: 'https://boards.example.com/acme/jobs',
    bodyText: `Hết hạn nộp 30/11/2026${FILLER}`,
    now: new Date('2027-01-01T00:00:00Z'),
  });
  assert.equal(v.result, 'uncertain');
  assert.equal(v.code, 'redirected_off_posting');
});

// ---------------------------------------------------------------------------
// 4. A short page without a closure notice is unconfirmed, not closed
// ---------------------------------------------------------------------------

test('insufficient content is uncertain, never expired', () => {
  // A client-rendered posting that has not painted, or a slow SPA, reads the
  // same way as a dead one. The code stays `insufficient_content` (the JD
  // hydration poll keys on it); only the verdict flips, per ADR-0004.
  const v = post({ bodyText: 'Loading…' });
  assert.equal(v.result, 'uncertain');
  assert.equal(v.code, 'insufficient_content');
});

test('a short page with a visible apply control is still active', () => {
  const v = post({ bodyText: 'Engineer', applyControls: ['Apply now'] });
  assert.equal(v.result, 'active');
});

test('a short page carrying a hard banner is still expired', () => {
  const v = post({ bodyText: "The page you are looking for doesn't exist." });
  assert.equal(v.result, 'expired');
  assert.equal(v.code, 'expired_body');
});
