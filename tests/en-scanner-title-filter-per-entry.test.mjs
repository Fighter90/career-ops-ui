// Parent #7354 — a `tracked_companies` entry's own `title_filter` replaces the
// global filter for that entry only, including the global negatives. An entry
// without a usable positive (missing, blank-only) keeps the GLOBAL positives,
// with or without its own negatives. web-ui had one global predicate, so a
// user who narrowed one company in the shared portals.yml got that company's
// full, unfiltered board here.
//
// web-ui's `buildTitleFilter` is a boolean predicate — the parent's
// match/reject/rescue verdicts are not mirrored, so the parent's
// rescue_title_misses / by_title_keyword cases have no counterpart here.
//
// CI-isolated: CAREER_OPS_ROOT is a temp dir, the only transport is the
// injected fetchImpl, no network, nothing binds a port.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';

let runEnScan;
let dir;

before(async () => {
  dir = mkdtempSync(resolve(tmpdir(), 'en-scan-title-per-entry-'));
  mkdirSync(resolve(dir, 'config'), { recursive: true });
  mkdirSync(resolve(dir, 'data'), { recursive: true });
  writeFileSync(resolve(dir, 'cv.md'), '# placeholder\n');
  writeFileSync(resolve(dir, 'config', 'profile.yml'), 'candidate:\n  full_name: Test\n');
  writeFileSync(resolve(dir, 'data', 'applications.md'), '');
  writeFileSync(resolve(dir, 'data', 'pipeline.md'), '# pipeline\n');
  process.env.CAREER_OPS_ROOT = dir;
  ({ runEnScan } = await import('../server/lib/en-scanner.mjs'));
});

after(() => {
  delete process.env.CAREER_OPS_ROOT;
});

// The parent's tests/fixtures/title-filter-board.mjs, served through the
// greenhouse adapter (content decoded to description). Job 1 is dropped by a
// global negative "Compliance", job 2 passes the global positive "Software",
// job 3 only "Contract", job 4 only "Librarian".
const BOARD_JOBS = [
  { id: 1, title: 'Contract Compliance Specialist', url: 'https://example.invalid/jobs/1', description: 'Procurement role' },
  { id: 2, title: 'Software Engineer', url: 'https://example.invalid/jobs/2', description: 'Engineering role' },
  { id: 3, title: 'Senior Contract Developer', url: 'https://example.invalid/jobs/3', description: 'Contract development' },
  { id: 4, title: 'Librarian', url: 'https://example.invalid/jobs/4', description: 'Library services' },
];

const ghBoard = (slug, urlPrefix) => async (url) => {
  if (String(url).includes(`/boards/${slug}/jobs`)) {
    return new Response(JSON.stringify({
      jobs: BOARD_JOBS.map((j) => ({
        id: j.id,
        title: j.title,
        company_name: slug,
        absolute_url: `${urlPrefix}${j.url.replace('https://example.invalid', '')}`,
        location: { name: 'Remote' },
        offices: [],
        first_published: '2026-01-01',
        content: `<p>${j.description}</p>`,
      })),
    }), { status: 200, headers: { 'content-type': 'application/json' } });
  }
  return new Response('nf', { status: 404 });
};

const writePortals = (text) => writeFileSync(resolve(dir, 'portals.yml'), text);

const entry = (name, slug, extra = '') => [
  `  - name: ${name}`,
  `    careers_url: https://job-boards.greenhouse.io/${slug}`,
  `    api: https://boards-api.greenhouse.io/v1/boards/${slug}/jobs`,
  '    enabled: true',
  extra,
].filter(Boolean).join('\n');

const kept = (res) => res.fresh.map((j) => j.url).sort();

test('the global title_filter applies to an entry without its own', async () => {
  writePortals([
    'title_filter:',
    '  positive: ["Software"]',
    'tracked_companies:',
    entry('Global Only Board', 'ghco'),
  ].join('\n'));
  const logs = [];
  const res = await runEnScan({ writeFiles: false, fetchImpl: ghBoard('ghco', 'https://example.invalid'), onLog: (_s, l) => logs.push(l) });
  assert.deepEqual(kept(res), ['https://example.invalid/jobs/2']);
  assert.ok(logs.some((l) => /Filtered by title:\s+3 removed/.test(l)), logs.join('\n'));
});

test('a per-entry title_filter replaces the global positive list for that entry', async () => {
  writePortals([
    'title_filter:',
    '  positive: ["Software"]',
    'tracked_companies:',
    entry('Library Board', 'ghco', '    title_filter:\n      positive:\n        - "Librarian"'),
  ].join('\n'));
  const res = await runEnScan({ writeFiles: false, fetchImpl: ghBoard('ghco', 'https://example.invalid') });
  assert.deepEqual(kept(res), ['https://example.invalid/jobs/4']);
});

test('a per-entry title_filter replaces the global negative list for that entry only', async () => {
  writePortals([
    'title_filter:',
    '  positive: ["Contract"]',
    '  negative: ["Compliance"]',
    'tracked_companies:',
    entry('Override Board', 'ghco', '    title_filter:\n      positive:\n        - "Contract"'),
  ].join('\n'));
  const res = await runEnScan({ writeFiles: false, fetchImpl: ghBoard('ghco', 'https://example.invalid') });
  // The entry filter's own (empty) negatives replace the global one, so job 1
  // ("Contract Compliance Specialist") is no longer vetoed.
  assert.deepEqual(kept(res), ['https://example.invalid/jobs/1', 'https://example.invalid/jobs/3']);
});

test('a per-entry title_filter respects its own negative list', async () => {
  writePortals([
    'title_filter:',
    '  positive: ["Contract"]',
    'tracked_companies:',
    entry('Negative Override Board', 'ghco', '    title_filter:\n      positive:\n        - "Contract"\n      negative:\n        - "Senior"'),
  ].join('\n'));
  const res = await runEnScan({ writeFiles: false, fetchImpl: ghBoard('ghco', 'https://example.invalid') });
  assert.deepEqual(kept(res), ['https://example.invalid/jobs/1']);
});

test('an entry with negatives but no positives keeps the global positives', async () => {
  writePortals([
    'title_filter:',
    '  positive: ["Software"]',
    'tracked_companies:',
    entry('Negative Only Board', 'ghco', '    title_filter:\n      negative:\n        - "Contract"'),
  ].join('\n'));
  const res = await runEnScan({ writeFiles: false, fetchImpl: ghBoard('ghco', 'https://example.invalid') });
  // Job 2 passes the global positive; jobs 1 and 3 are cut by the entry's own
  // negative — proving the global positives were kept, not dropped.
  assert.deepEqual(kept(res), ['https://example.invalid/jobs/2']);
});

test('an entry with negatives only drops matching titles while keeping global positives', async () => {
  writePortals([
    'title_filter:',
    '  positive: ["Software"]',
    'tracked_companies:',
    entry('Negative Drop Board', 'ghco', '    title_filter:\n      negative:\n        - "Engineer"'),
  ].join('\n'));
  const res = await runEnScan({ writeFiles: false, fetchImpl: ghBoard('ghco', 'https://example.invalid') });
  assert.deepEqual(kept(res), []);
});

test('an entry with blank-string positives falls back to the global positives', async () => {
  writePortals([
    'title_filter:',
    '  positive: ["Software"]',
    'tracked_companies:',
    entry('Blank Positives Board', 'ghco', '    title_filter:\n      positive:\n        - ""\n        - "   "\n      negative:\n        - "Contract"'),
  ].join('\n'));
  const res = await runEnScan({ writeFiles: false, fetchImpl: ghBoard('ghco', 'https://example.invalid') });
  assert.deepEqual(kept(res), ['https://example.invalid/jobs/2']);
});

test('an entry with blank-only positives and no negatives falls back to the global positives', async () => {
  writePortals([
    'title_filter:',
    '  positive: ["Software"]',
    'tracked_companies:',
    entry('Blank Only Board', 'ghco', '    title_filter:\n      positive:\n        - ""\n        - "   "'),
  ].join('\n'));
  const res = await runEnScan({ writeFiles: false, fetchImpl: ghBoard('ghco', 'https://example.invalid') });
  assert.deepEqual(kept(res), ['https://example.invalid/jobs/2']);
});

test('an unknown key in a per-entry title_filter is rejected by name', async () => {
  writePortals([
    'title_filter:',
    '  positive: ["Software"]',
    'tracked_companies:',
    entry('Bad Entry Board', 'ghco', '    title_filter:\n      positve:\n        - "Librarian"'),
  ].join('\n'));
  await assert.rejects(
    () => runEnScan({ writeFiles: false, fetchImpl: ghBoard('ghco', 'https://example.invalid') }),
    (e) => /Bad Entry Board/.test(e.message) && /title_filter\.positve/.test(e.message),
  );
});

test('a non-object per-entry title_filter is rejected by name', async () => {
  writePortals([
    'title_filter:',
    '  positive: ["Software"]',
    'tracked_companies:',
    entry('String Filter Board', 'ghco', '    title_filter: "Librarian"'),
  ].join('\n'));
  await assert.rejects(
    () => runEnScan({ writeFiles: false, fetchImpl: ghBoard('ghco', 'https://example.invalid') }),
    (e) => /String Filter Board/.test(e.message) && /title_filter must be an object/.test(e.message),
  );
});

test('an array per-entry title_filter is rejected by name', async () => {
  writePortals([
    'title_filter:',
    '  positive: ["Software"]',
    'tracked_companies:',
    entry('Array Filter Board', 'ghco', '    title_filter:\n      - "Librarian"'),
  ].join('\n'));
  await assert.rejects(
    () => runEnScan({ writeFiles: false, fetchImpl: ghBoard('ghco', 'https://example.invalid') }),
    (e) => /Array Filter Board/.test(e.message) && /title_filter must be an object/.test(e.message),
  );
});

// The parent checks the entry shape in its target loop, i.e. only for the
// entries it is about to scan: scan.mjs `resolveEntries` and
// validate-portals.mjs `validateEntryList` both `continue` past
// `enabled: false` BEFORE the title_filter check. A switched-off company
// with a half-edited block must not stop the scan of every other company.
test('a disabled entry with a broken title_filter does not block the scan', async () => {
  writePortals([
    'title_filter:',
    '  positive: ["Software"]',
    'tracked_companies:',
    '  - name: Off Board',
    '    careers_url: https://job-boards.greenhouse.io/ghoff',
    '    api: https://boards-api.greenhouse.io/v1/boards/ghoff/jobs',
    '    enabled: false',
    '    title_filter:',
    '      positve:',
    '        - "Librarian"',
    entry('Global Only Board', 'ghco'),
  ].join('\n'));
  const res = await runEnScan({ writeFiles: false, fetchImpl: ghBoard('ghco', 'https://example.invalid') });
  assert.deepEqual(kept(res), ['https://example.invalid/jobs/2']);
});

// The carry-over path: rows of a FAILED entry re-run their own entry's title
// filter, not the global one. Run 1 saves the snapshot with both boards
// contributing; run 2 fails the Library Board — its Librarian row may only
// survive the carry if the ENTRY filter (positive Librarian) re-runs on it;
// under the global filter (positive Software) it would be dropped.
test('carried rows re-run their own entry title filter', async () => {
  writePortals([
    'title_filter:',
    '  positive: ["Software"]',
    'tracked_companies:',
    entry('Library Board', 'libboard', '    title_filter:\n      positive:\n        - "Librarian"'),
    entry('Soft Board', 'softboard'),
  ].join('\n'));
  let libFails = false;
  const fetchImpl = async (url) => {
    if (String(url).includes('/boards/libboard/jobs')) {
      if (libFails) throw new Error('network reset');
      return ghBoard('libboard', 'https://example.invalid/lib')(url);
    }
    return ghBoard('softboard', 'https://example.invalid/soft')(url);
  };
  // Run 1 — both boards scan clean; the snapshot carries both keepsets.
  await runEnScan({ writeFiles: true, fetchImpl });
  // Run 2 — the Library Board's fetch fails; its old rows are carried only
  // through the entry's own filter.
  libFails = true;
  await runEnScan({ writeFiles: true, fetchImpl });
  const { loadLastScan } = await import('../server/lib/en-scanner.mjs');
  const snap = loadLastScan().en;
  const carriedLibrarian = (snap.filtered || []).find((j) => j.url === 'https://example.invalid/lib/jobs/4');
  assert.ok(carriedLibrarian, 'the failed Library Board’s Librarian row must be carried, not dropped');
  assert.equal(carriedLibrarian.carried, true);
  // The succeeded Soft Board's rows are replaced wholesale — its old Librarian
  // rows never existed, but the fresh Software Engineer row is this run's own.
  assert.ok(!(snap.fresh || []).some((j) => j.url === 'https://example.invalid/lib/jobs/4'));
});
