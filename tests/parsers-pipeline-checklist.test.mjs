/**
 * Pipeline in the parent's checklist format.
 *
 * Upstream career-ops (career-ops-hq, v1.35.0) writes data/pipeline.md as
 * `## Pending` / `## Processed` sections of `- [ ] url | company | title | …`
 * rows (scan.mjs PIPELINE_SKELETON + appendToPipeline) — no code fence. The UI
 * only read URLs from a fence, so on such a project it showed 0 pending, and an
 * added URL landed in a new fence at the end of the file, where the parent's
 * `/career-ops pipeline` never looks. The fenced format must keep working.
 *
 * CI-isolated: pure string functions, no fs, no network.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parsePipeline, addPipelineUrl, removePipelineUrl, restorePipelineLines } from '../server/lib/parsers.mjs';

const CHECKLIST = [
  '# Pipeline — Pending URLs',
  '',
  'Paste job URLs below as `- [ ] {url}` then run `/career-ops pipeline`.',
  '',
  '## Pending',
  '',
  '- [ ] https://www.arbeitsagentur.de/jobsuche/jobdetail/1-S | Acme GmbH | Head of Platform | Stuttgart | posted: 2026-10-02',
  '- [ ] local:jds/linkedin-4473300731.md | Jobster | Director Engineering | Heidelberg | note: linkedin https://www.linkedin.com/jobs/view/4473300731',
  '',
  '## Processed',
  '',
  '- [x] https://done.example.com/jobs/9 | Done Inc | Old Role',
  '',
].join('\n');

test('parsePipeline reads the pending rows of a checklist pipeline', () => {
  assert.deepEqual(parsePipeline(CHECKLIST), [
    'https://www.arbeitsagentur.de/jobsuche/jobdetail/1-S',
    'local:jds/linkedin-4473300731.md',
  ]);
});

test('parsePipeline ignores processed ([x]) rows and prose', () => {
  assert.equal(parsePipeline(CHECKLIST).some((u) => u === 'https://done.example.com/jobs/9'), false);
});

test('addPipelineUrl appends a checklist row at the end of ## Pending, not a fence', () => {
  const after = addPipelineUrl(CHECKLIST, 'https://boards.example.com/jobs/42');
  assert.ok(!after.includes('```'), 'no code fence is created');
  const pending = after.split('## Processed')[0];
  assert.match(pending, /^- \[ \] https:\/\/boards\.example\.com\/jobs\/42$/m);
  assert.deepEqual(parsePipeline(after).at(-1), 'https://boards.example.com/jobs/42');
  // the existing rows (with their columns) and the Processed section survive untouched
  assert.ok(after.includes(CHECKLIST.split('\n')[6]));
  assert.ok(after.includes('- [x] https://done.example.com/jobs/9 | Done Inc | Old Role'));
});

test('addPipelineUrl dedups against checklist rows (canonical key)', () => {
  const after = addPipelineUrl(CHECKLIST, 'https://www.arbeitsagentur.de/jobsuche/jobdetail/1-S?utm_source=x');
  assert.equal(after, CHECKLIST);
});

test('addPipelineUrl does not re-queue a posting already processed ([x])', () => {
  const after = addPipelineUrl(CHECKLIST, 'https://done.example.com/jobs/9');
  assert.equal(after, CHECKLIST);
});

test('addPipelineUrl writes compensation as a labeled note: segment in checklist rows', () => {
  // The parent reads checklist columns positionally (url | company | title |
  // location | comp), so a bare 2nd column would be taken for the company.
  const after = addPipelineUrl(CHECKLIST, 'https://boards.example.com/jobs/43', { comp: '90k EUR' });
  assert.match(after, /^- \[ \] https:\/\/boards\.example\.com\/jobs\/43 \| note: comp 90k EUR$/m);
});

test('addPipelineUrl adds a ## Pending section to a checklist file that lost it', () => {
  const noPending = '# Pipeline\n\n## Processed\n\n- [x] https://done.example.com/jobs/9\n';
  const after = addPipelineUrl(noPending, 'https://boards.example.com/jobs/44');
  assert.ok(!after.includes('```'), 'no code fence is created');
  assert.ok(after.includes('## Pending'));
  assert.ok(after.indexOf('## Pending') < after.indexOf('## Processed'));
  assert.deepEqual(parsePipeline(after), ['https://boards.example.com/jobs/44']);
});

test('removePipelineUrl drops only the matching pending row', () => {
  const after = removePipelineUrl(CHECKLIST, 'https://www.arbeitsagentur.de/jobsuche/jobdetail/1-S');
  assert.deepEqual(parsePipeline(after), ['local:jds/linkedin-4473300731.md']);
  assert.ok(after.includes('## Processed'));
  assert.ok(after.includes('- [x] https://done.example.com/jobs/9 | Done Inc | Old Role'));
});

test('the fenced format is unchanged', () => {
  const fenced = '# Pipeline\n\n```\nhttps://a.com/1\n```\n';
  const after = addPipelineUrl(fenced, 'https://b.com/2');
  assert.equal(after, '# Pipeline\n\n```\nhttps://a.com/1\nhttps://b.com/2\n```\n');
  assert.deepEqual(parsePipeline(removePipelineUrl(after, 'https://a.com/1')), ['https://b.com/2']);
});

test('an empty file still gets the fenced skeleton (format default unchanged)', () => {
  const after = addPipelineUrl('', 'https://a.com/1');
  assert.ok(after.includes('```\nhttps://a.com/1\n```'));
});

// CAR-338 (parent #8319) — the parent's scan.mjs appendToPipeline writes the
// new rows with the file's own line ending, so a CRLF pipeline.md stays CRLF.
// The web-ui checklist append (addChecklistRow via addPipelineUrl) must do the
// same: the parent's `/career-ops pipeline` reader walks the file line by line,
// and bare LF rows inside a CRLF file leave it mixed-ending.
const CRLF_CHECKLIST = CHECKLIST.split('\n').join('\r\n');

test('a row appended to Pending in a CRLF checklist uses CRLF (parent #8319)', () => {
  const after = addPipelineUrl(CRLF_CHECKLIST, 'https://boards.example.com/jobs/42');
  assert.ok(after.includes('https://boards.example.com/jobs/42'));
  // Every newline in the output must be part of a \r\n pair — no bare LF left.
  assert.equal(after.replace(/\r\n/g, '').includes('\n'), false, JSON.stringify(after));
  // Content is preserved: the row lands in Pending, Processed stays.
  assert.ok(after.includes('## Processed'));
  assert.deepEqual(parsePipeline(after).at(-1), 'https://boards.example.com/jobs/42');
});

test('a new Pending section in a CRLF checklist uses CRLF (parent #8319)', () => {
  const crlfNoPending = '# Pipeline — Pending URLs\r\n\r\n## Processed\r\n\r\n- [x] https://done.example.com/jobs/9 | Done Inc | Old Role\r\n';
  const after = addPipelineUrl(crlfNoPending, 'https://boards.example.com/jobs/44');
  assert.ok(after.includes('https://boards.example.com/jobs/44'));
  assert.equal(after.replace(/\r\n/g, '').includes('\n'), false, JSON.stringify(after));
  assert.ok(after.indexOf('## Pending') < after.indexOf('## Processed'));
});

test('restoring multiple rows into a CRLF checklist uses CRLF (CAR-338 review)', () => {
  const r = restorePipelineLines(CRLF_CHECKLIST, [
    '- [ ] https://c.example/3 | C',
    '- [ ] https://d.example/4 | D',
  ]);
  assert.equal(r.restored, 2);
  assert.equal(r.updated.replace(/\r\n/g, '').includes('\n'), false, JSON.stringify(r.updated));
  assert.deepEqual(parsePipeline(r.updated).slice(-2), ['https://c.example/3', 'https://d.example/4']);
});

test('restoring rows into a CRLF checklist without Pending creates it with CRLF (CAR-338 review)', () => {
  const crlfNoPending = '# Pipeline — Pending URLs\r\n\r\n## Processed\r\n\r\n- [x] https://done.example.com/jobs/9 | Done Inc | Old Role\r\n';
  const r = restorePipelineLines(crlfNoPending, [
    '- [ ] https://c.example/3 | C',
    '- [ ] https://d.example/4 | D',
  ]);
  assert.equal(r.restored, 2);
  assert.equal(r.updated.replace(/\r\n/g, '').includes('\n'), false, JSON.stringify(r.updated));
  assert.ok(r.updated.indexOf('## Pending') < r.updated.indexOf('## Processed'));
  assert.deepEqual(parsePipeline(r.updated), ['https://c.example/3', 'https://d.example/4']);
});

test('an LF checklist stays LF (parent #8319)', () => {
  const after = addPipelineUrl(CHECKLIST, 'https://boards.example.com/jobs/42');
  assert.equal(after.includes('\r'), false);
});

// CAR-338 review — CRLF preservation covers the fenced / bare formats too,
// not just checklist rows (scan uses all three shapes).
test('a URL appended to a CRLF fenced pipeline keeps CRLF', () => {
  const crlfFenced = '# Pipeline\r\n\r\n```\r\nhttps://old.example/1\r\n```\r\n';
  const after = addPipelineUrl(crlfFenced, 'https://new.example/2');
  assert.equal(after.replace(/\r\n/g, '').includes('\n'), false, JSON.stringify(after));
  assert.deepEqual(parsePipeline(after), ['https://old.example/1', 'https://new.example/2']);
});

test('a URL appended to a CRLF bare-URL pipeline keeps CRLF', () => {
  const crlfBare = 'https://old.example/1\r\n';
  const after = addPipelineUrl(crlfBare, 'https://new.example/2');
  assert.equal(after.replace(/\r\n/g, '').includes('\n'), false, JSON.stringify(after));
  assert.deepEqual(parsePipeline(after), ['https://old.example/1', 'https://new.example/2']);
});

test('a URL appended to CRLF prose (new fence skeleton) keeps CRLF', () => {
  const crlfProse = '# Pipeline\r\n\r\nNotes line\r\n';
  const after = addPipelineUrl(crlfProse, 'https://new.example/2');
  assert.equal(after.replace(/\r\n/g, '').includes('\n'), false, JSON.stringify(after));
  assert.deepEqual(parsePipeline(after), ['https://new.example/2']);
});

test('restoring rows into a CRLF fenced pipeline keeps CRLF', () => {
  const crlfFenced = '# Pipeline\r\n\r\n```\r\nhttps://keep.example/1 | 100k\r\n```\r\n';
  const r = restorePipelineLines(crlfFenced, ['https://b.example/2 | 200k EUR']);
  assert.equal(r.restored, 1);
  assert.equal(r.updated.replace(/\r\n/g, '').includes('\n'), false, JSON.stringify(r.updated));
  assert.deepEqual(parsePipeline(r.updated), ['https://keep.example/1', 'https://b.example/2']);
});

test('restoring rows into a CRLF bare-URL pipeline keeps CRLF', () => {
  const r = restorePipelineLines('https://keep.example/1\r\n', ['https://b.example/2']);
  assert.equal(r.restored, 1);
  assert.equal(r.updated.replace(/\r\n/g, '').includes('\n'), false, JSON.stringify(r.updated));
  assert.deepEqual(parsePipeline(r.updated), ['https://keep.example/1', 'https://b.example/2']);
});
