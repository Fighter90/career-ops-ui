/**
 * deutschebahn: a partly read board says so (CAR-324, parent #7042), and the
 * tag strip in clean() is linear (parent #7384). Stubbed transport, no
 * network, no parent. The blanked-page rules live in
 * sources-deutschebahn-blanked-page.test.mjs; this file is the parent's
 * truncated-board cases (tests/providers/deutschebahn.test.mjs) in the web-ui
 * contract: the user sees a partial read only through `markTruncated`.
 *
 * Marked are exactly the stops the source already warned about: a later page
 * that failed ('fetch-error'), a page that came back empty while the reported
 * total says more remain ('source-reports-more'), and max_pages cutting a
 * larger board ('page-cap'). A board that ended on its own, a capped walk that
 * already covered the reported total, and a MAX_JOBS stop stay unmarked — as
 * upstream.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  fetchDeutschebahn,
  parseHits,
} from '../server/lib/sources/deutschebahn.mjs';
import { boardTruncation } from '../server/lib/board-truncation.mjs';

const ENDPOINT = 'https://db.jobs/service/search/de-de/5441588';
const ORIGIN = 'https://db.jobs';
const textResponse = (s) => ({ ok: true, status: 200, text: async () => s });
const hit = (id, title = `Job ${id}`) =>
  `<a href="/de-de/Suche/Job-1396${id}?jobId=${id}" class="m-search-hit" data-job-id="${id}"><h3 class="m-search-hit__title"><span class="m-search-hit__title-text"> ${title} </span></h3><ul><li><i aria-label="Arbeitsort"></i> Berlin </li></ul></a>`;
const full = (ids) => '<html>' + Array.from({ length: 1000 }, (_, i) => hit(ids[i % ids.length])).join('') + '</html>';
const countHtml = (n) => `<span class="result-count" data-count="${n}">${n} Stellen</span>`;

async function run(pagesOrFn, company = {}) {
  let n = 0;
  const fetchImpl = async () => {
    const body = typeof pagesOrFn === 'function' ? pagesOrFn(++n) : (pagesOrFn[n++] ?? '<html></html>');
    return textResponse(body);
  };
  const warnings = [];
  const orig = console.warn;
  console.warn = (m) => warnings.push(String(m));
  try {
    const jobs = await fetchDeutschebahn(ENDPOINT, { fetchImpl, company: { name: 'Deutsche Bahn', ...company } });
    return { jobs, warnings };
  } finally {
    console.warn = orig;
  }
}

// ── clean(): linear tag strip (parent #7384) ────────────────────────────

test('parseHits: title and location strip tags, decode entities and collapse whitespace as before', () => {
  const html = `<html>${hit('1', '<b>Triebzugf&uuml;hrer</b> (m/w/d)')}${hit('2', 'Dispatcher <')}</html>`
    .replaceAll('Berlin </li>', 'Berlin &amp; <i>Hamburg</i> </li>');
  const jobs = parseHits(html, ORIGIN);
  assert.deepEqual(jobs.map((j) => j.title), ['Triebzugführer (m/w/d)', 'Dispatcher <']);
  assert.deepEqual(jobs.map((j) => j.location), ['Berlin & Hamburg', 'Berlin & Hamburg']);
});

test('parseHits: 40,000 unclosed "<" in a title are stripped within budget (linear, parent #7384)', () => {
  // Each unclosed `<` used to make /<[^>]*>/g rescan the title to its end:
  // about 4 s per call on text a posting supplies. The linear form hands an
  // unclosed run back unchanged, so the title survives as it was.
  const hostile = '<'.repeat(40_000);
  const html = `<html>${hit('1', hostile)}</html>`;
  assert.equal(parseHits(html, ORIGIN)[0].title, hostile);
  // The quadratic strip takes seconds on every run; the linear one well under
  // a millisecond, which a loaded runner can still stall — the fastest of
  // three runs is what the bound is checked against.
  let best = Infinity;
  for (let i = 0; i < 3 && best >= 200; i += 1) {
    const started = performance.now();
    parseHits(html, ORIGIN);
    best = Math.min(best, performance.now() - started);
  }
  assert.ok(best < 200, `a 40,000-character run of "<" took ${best.toFixed(0)} ms — the quadratic strip is back`);
});

// ── partial reads are marked (parent #7042) ─────────────────────────────

test('marks the board partial when a later page fails', async () => {
  const r = await run((n) => {
    if (n === 1) return full(['630365', '631112']);
    throw new Error('boom');
  });
  assert.equal(r.jobs.length, 2, 'the pages already collected are kept');
  assert.equal(r.warnings.length, 1);
  assert.match(r.warnings[0], /page 1 failed/);
  assert.deepEqual(boardTruncation(r.jobs), { reason: 'fetch-error', fetched: 2, source: 'truncated' });
});

test('marks the board partial when a page inside the reported total is empty', async () => {
  const r = await run([full(['630365', '631112']), `<html>${countHtml('3.596')}</html>`]);
  assert.equal(r.jobs.length, 2);
  assert.equal(r.warnings.length, 1);
  assert.match(r.warnings[0], /3596 postings reported/);
  assert.deepEqual(boardTruncation(r.jobs), { reason: 'source-reports-more', fetched: 2, source: 'truncated' });
});

test('marks the board partial when max_pages cuts the walk', async () => {
  const r = await run((n) => full([String(700100 + n)]), { max_pages: 3 });
  assert.equal(r.jobs.length, 3);
  assert.equal(r.warnings.length, 1);
  assert.match(r.warnings[0], /raise max_pages/);
  assert.deepEqual(boardTruncation(r.jobs), { reason: 'page-cap', fetched: 3, source: 'truncated' });
});

test('leaves a board that ended on its own unmarked', async () => {
  // The offset reached the reported total, or the page reports no count.
  const end = await run([full(['630365', '631112']), `<html>${countHtml('2')}</html>`]);
  const noCount = await run([full(['630365', '631112']), '<html><h1>Suche</h1></html>']);
  for (const r of [end, noCount]) {
    assert.equal(r.jobs.length, 2);
    assert.equal(r.warnings.length, 0);
    assert.equal(boardTruncation(r.jobs), null);
  }
  // A short page, a genuinely empty board and a MAX_JOBS stop (one full page
  // of unique postings) are unmarked too.
  const short = await run([`<html>${hit('1')}${hit('2')}</html>`]);
  const empty = await run([`<html>${countHtml('0')}</html>`]);
  const maxJobs = await run(() => full(Array.from({ length: 1000 }, (_, i) => String(600000 + i))));
  assert.equal(maxJobs.jobs.length, 1000);
  for (const r of [short, empty, maxJobs]) assert.equal(boardTruncation(r.jobs), null, `${r.jobs.length} jobs were marked`);
});

test('leaves a capped walk that covered the reported total unmarked', async () => {
  const coveredPage = (id) => full([id]).replace('</html>', `${countHtml('2.500')}</html>`);
  const r = await run((n) => coveredPage(String(700150 + n)), { max_pages: 3 });
  assert.equal(r.jobs.length, 3);
  assert.equal(r.warnings.length, 0);
  assert.equal(boardTruncation(r.jobs), null);
});
