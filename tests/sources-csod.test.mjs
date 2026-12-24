/**
 * csod (Cornerstone) source — the title strip is linear (CAR-324, parent
 * #7384). CI-isolated: `parseRequisitions` is pure — no network, no parent.
 *
 * `displayJobTitle` arrives as HTML, and its strip used the quadratic
 * `/<[^>]*>/g`: each unclosed `<` rescanned the title to its end, so 40,000
 * of them (a malformed or hostile posting) blocked the event loop for about
 * 4 s on every call. The linear form `/<[^>]*(>?)/g` replaces a match only
 * when it closed and hands an unclosed run back unchanged — the output on
 * well-formed markup is the same, only the time changes.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRequisitions } from '../server/lib/sources/csod.mjs';

const CFG = { origin: 'https://career-ohb.csod.com', siteId: 4, corpName: 'career-ohb' };
const page = (requisitions) => ({ data: { totalCount: requisitions.length, requisitions } });
const row = (requisitionId, displayJobTitle) => ({ requisitionId, displayJobTitle, locations: [] });

test('parseRequisitions: a title strips tags, decodes entities and collapses whitespace as before', () => {
  const { total, jobs } = parseRequisitions(page([
    row(8410, 'IT <b>Specialist</b>   &amp; Support (m/w/d)'),
    row(8411, '<span title="a<b">Remote</span> Engineer'),
    row(8412, 'Warehouse <'),
    row(8413, ''),
  ]), CFG, 'OHB');
  assert.equal(total, 4);
  assert.deepEqual(jobs.map((j) => j.title), [
    'IT Specialist & Support (m/w/d)',
    'Remote Engineer', // a `<` inside an attribute is part of the tag, as before
    'Warehouse <', // an unclosed `<` is text, as before
  ]);
  assert.equal(jobs[1].isRemote, true);
  // A title-less row is dropped, as before.
  assert.deepEqual(jobs.map((j) => j.id), ['csod-8410', 'csod-8411', 'csod-8412']);
});

test('parseRequisitions: 40,000 unclosed "<" in a title are stripped within budget (linear, parent #7384)', () => {
  const hostile = '<'.repeat(40_000);
  assert.equal(parseRequisitions(page([row(1, hostile)]), CFG).jobs[0].title, hostile);
  // The quadratic strip takes seconds on every run; the linear one well under
  // a millisecond, which a loaded runner can still stall — the fastest of
  // three runs is what the bound is checked against.
  let best = Infinity;
  for (let i = 0; i < 3 && best >= 200; i += 1) {
    const started = performance.now();
    parseRequisitions(page([row(1, hostile)]), CFG);
    best = Math.min(best, performance.now() - started);
  }
  assert.ok(best < 200, `a 40,000-character run of "<" took ${best.toFixed(0)} ms — the quadratic strip is back`);
});
