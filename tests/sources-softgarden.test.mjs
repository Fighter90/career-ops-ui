/**
 * softgarden source — Phase-2 (v1.242.0) correctness.
 *
 * Covers what sources-parity-v1117.test.mjs does not: the shape contract at
 * fetch level — a 200 that is not the jobs widget (challenge page, wrong
 * template) THROWS instead of parsing as an empty board, while a genuine
 * widget page with zero postings still reads as a healthy empty board.
 * CI-isolated: fake fetchImpl, no network.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fetchSoftgarden, parseWidget, resolveWidgetUrl } from '../server/lib/sources/softgarden.mjs';

const WIDGET_URL = 'https://renk-group.softgarden.io/de/widgets/jobs';

const jobBlock = (id, title) =>
  `<div class="matchElement" id="job_id_${id}"><div class="matchValue title">` +
  `<a href="../../job/${id}/${title.toLowerCase().replace(/\s+/g, '-')}">${title}</a></div></div>`;

/** A minimal but structurally real widget page (the markers a real page carries). */
const widgetPage = (blocks = '') =>
  `<html xmlns:wicket="http://wicket.sourceforge.net/"><head>` +
  `<style type="text/css" id="jobSearchCss">#jobsContainer .matchContainer .title { width: 38% }</style>` +
  `</head><body><div id="jobsContainer">${blocks}</div></body></html>`;

const textResponse = (body) => async () => ({ ok: true, status: 200, text: async () => body });

test('fetchSoftgarden: a non-widget 200 (challenge page, foreign template) THROWS', async () => {
  for (const body of [
    '<!DOCTYPE html><html><head><title>Just a moment...</title></head><body>cf-challenge</body></html>',
    '<html><body><div id="app">not a softgarden widget</div></body></html>',
    '',
  ]) {
    await assert.rejects(
      () => fetchSoftgarden(WIDGET_URL, { fetchImpl: textResponse(body), company: { name: 'RENK' } }),
      /widget/,
      JSON.stringify(body.slice(0, 60)),
    );
  }
});

test('fetchSoftgarden: an empty-but-real widget page is a healthy empty board', async () => {
  const jobs = await fetchSoftgarden(WIDGET_URL, {
    fetchImpl: textResponse(widgetPage('')),
    company: { name: 'RENK' },
  });
  assert.deepEqual(jobs, []);
});

test('fetchSoftgarden: a widget page with postings parses through the same guard', async () => {
  const jobs = await fetchSoftgarden(WIDGET_URL, {
    fetchImpl: textResponse(widgetPage(jobBlock(101, 'ML Engineer'))),
    company: { name: 'RENK' },
  });
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].title, 'ML Engineer');
  assert.equal(jobs[0].source, 'softgarden');
});

test('parseWidget stays a pure parser: non-string input is [] (the fetch layer owns the throw)', () => {
  assert.deepEqual(parseWidget(null, WIDGET_URL, 'x'), []);
  assert.deepEqual(parseWidget(undefined, WIDGET_URL, 'x'), []);
});

test('resolveWidgetUrl keeps rejecting off-host targets (regression guard)', () => {
  assert.equal(resolveWidgetUrl({ careers_url: 'https://evil.example.com/de/widgets/jobs' }), null);
  assert.equal(resolveWidgetUrl({ careers_url: 'https://softgarden.io.evil.test/de/widgets/jobs' }), null);
});

// ── parent #7373 ──────────────────────────────────────────────────────
// G1: an `http:` board is UPGRADED to https, not refused — the widget page is
// what the whole board is read from, and every sibling adapter treats its
// board URL as https. Entries that were silently unmatched start working,
// and stop being fetched in the clear.

test('resolveWidgetUrl upgrades an http: board to https instead of refusing it (parent #7373)', () => {
  assert.equal(
    resolveWidgetUrl({ api: 'http://acme.softgarden.io/de/widgets/jobs' }),
    'https://acme.softgarden.io/de/widgets/jobs',
  );
  assert.equal(
    resolveWidgetUrl({ careers_url: 'http://renk-group.softgarden.io/en/vacancies' }),
    'https://renk-group.softgarden.io/en/widgets/jobs',
  );
});

// G2: a card href is page-controlled, and resolving it preserves an absolute
// scheme — `javascript:alert(1)//job/42` still contains /job/ and satisfied
// the /job/ match, becoming the posting URL verbatim. Only http(s) may reach
// the tracker.
test('parseWidget drops a non-http(s) href and keeps a relative one (parent #7373)', () => {
  const card = (href) =>
    `<div class="matchElement" id="job_id_7"><div class="matchValue title"><a href="${href}">Engineer</a></div></div>`;
  const hostileRows = parseWidget(card('javascript:alert(1)//job/7/x'), WIDGET_URL);
  const normalRows = parseWidget(card('../../job/7/x'), WIDGET_URL);
  assert.equal(hostileRows.length, 0, 'a javascript: href must never become the posting URL');
  assert.equal(normalRows.length, 1);
  assert.match(normalRows[0].url, /^https:\/\//);
});

// G3: the tag strip in clean() is linear (parent #7384) — a run of unclosed
// `<` used to send `<[^>]*>` into quadratic backtracking (n²/2 steps). The
// behavior is identical; only the complexity changes, so this pins the
// port with a time ceiling the old form cannot meet.
test('clean() strips tags in linear time on a pathological unclosed-< input (parent #7384)', () => {
  const hugeTitle = '<'.repeat(40_000);
  const page =
    `<div class="matchElement" id="job_id_9"><div class="matchValue title">` +
    `<a href="../../job/9/x">${hugeTitle}</a></div></div>`;
  const started = performance.now();
  const rows = parseWidget(page, WIDGET_URL);
  const elapsed = performance.now() - started;
  assert.equal(rows.length, 1);
  assert.ok(elapsed < 2000, `a 40k-char unclosed-< title took ${elapsed.toFixed(0)} ms — the quadratic strip is back`);
});
