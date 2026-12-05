/**
 * CAR-256 (parent-sync #6636) — a board read only PARTLY (page cap, 429,
 * fetch error) is reported as `partial`, not as a complete read.
 *
 * The parent's lib/board-truncation.mjs is mirrored: a provider can tag its
 * result array with the canonical `truncated` shape ({reason, fetched?,
 * total?}) or the legacy per-provider `<name>Truncated` / `<name>Incomplete`
 * flag; the scanner reads ALL of them (web-ui previously knew only
 * `ultiproTruncated` + `peoplesoftIncomplete`) and surfaces
 * `partialSources` entries ({company, reason, fetched?, total?}) in the scan
 * result and the last-scan snapshot.
 *
 * CI-isolated: CAREER_OPS_ROOT is a temp dir; the only transport is the
 * injected fetchImpl; no network.
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';

let boardTruncation;
let markTruncated;
let describeTruncation;
let partialBoardsNote;
let runEnScan;
let loadLastScan;
let ALL_ADAPTERS;

const writePortals = (lines) => writeFileSync(resolve(dir, 'portals.yml'), lines.join('\n'));

let dir;

before(async () => {
  dir = mkdtempSync(resolve(tmpdir(), 'car256-trunc-'));
  mkdirSync(resolve(dir, 'config'), { recursive: true });
  mkdirSync(resolve(dir, 'data'), { recursive: true });
  writeFileSync(resolve(dir, 'cv.md'), '# placeholder\n');
  writeFileSync(resolve(dir, 'config', 'profile.yml'), 'candidate:\n  full_name: Test\n');
  writeFileSync(resolve(dir, 'data', 'applications.md'), '');
  writeFileSync(resolve(dir, 'data', 'pipeline.md'), '# pipeline\n');
  writePortals(['tracked_companies: []']);
  process.env.CAREER_OPS_ROOT = dir;
  ({ boardTruncation, markTruncated, describeTruncation, partialBoardsNote } = await import('../server/lib/board-truncation.mjs'));
  ({ runEnScan, loadLastScan } = await import('../server/lib/en-scanner.mjs'));
  ({ ALL_ADAPTERS } = await import('../server/lib/portals/registry.mjs'));
});

after(() => {
  delete process.env.CAREER_OPS_ROOT;
});

// ── the mirror lib ──────────────────────────────────────────────────

test('boardTruncation: no jobs / untagged array → null', () => {
  assert.equal(boardTruncation(null), null);
  assert.equal(boardTruncation(undefined), null);
  assert.equal(boardTruncation('nope'), null);
  assert.equal(boardTruncation([]), null);
  assert.equal(boardTruncation([{ title: 'x' }]), null);
});

test('boardTruncation: canonical truncated string → {reason, source:"truncated"}', () => {
  const jobs = [{ title: 'x' }];
  jobs.truncated = 'rate-limited';
  assert.deepEqual(boardTruncation(jobs), { reason: 'rate-limited', source: 'truncated' });
});

test('boardTruncation: canonical truncated object carries fetched/total counts', () => {
  const jobs = [{ title: 'x' }];
  jobs.truncated = { reason: 'page-cap', fetched: 100, total: 340 };
  assert.deepEqual(boardTruncation(jobs), { reason: 'page-cap', fetched: 100, total: 340, source: 'truncated' });
});

test('boardTruncation: legacy <name>Truncated flag (true) → cap-or-fetch-error', () => {
  const jobs = [{ title: 'x' }];
  jobs.doverTruncated = true;
  assert.deepEqual(boardTruncation(jobs), { reason: 'cap-or-fetch-error', source: 'doverTruncated' });
});

test('boardTruncation: legacy <name>Incomplete object → its reason', () => {
  const jobs = [{ title: 'x' }];
  jobs.peoplesoftIncomplete = { complete: false, reason: 'stopCause', collected: 5, reportedTotal: 20 };
  assert.deepEqual(boardTruncation(jobs), { reason: 'stopCause', source: 'peoplesoftIncomplete' });
});

test('boardTruncation: a falsy legacy flag means "not truncated"', () => {
  const jobs = [{ title: 'x' }];
  jobs.ultiproTruncated = false;
  assert.equal(boardTruncation(jobs), null);
});

test('boardTruncation: the canonical shape wins over a legacy tag', () => {
  const jobs = [{ title: 'x' }];
  jobs.truncated = { reason: 'page-cap' };
  jobs.doverTruncated = true;
  const t = boardTruncation(jobs);
  assert.equal(t.source, 'truncated');
  assert.equal(t.reason, 'page-cap');
});

test('markTruncated stamps the canonical shape and returns the same array', () => {
  const jobs = [{ title: 'x' }];
  const out = markTruncated(jobs, 'page-cap', { fetched: 2 });
  assert.equal(out, jobs);
  assert.deepEqual(jobs.truncated, { fetched: 2, reason: 'page-cap' });
});

test('describeTruncation renders one summary fragment', () => {
  assert.equal(describeTruncation('Apple', { reason: 'page-cap', fetched: 100, total: 340 }),
    'Apple (page-cap, 100 of 340)');
  assert.equal(describeTruncation('Apple', { reason: 'rate-limited', fetched: 12 }),
    'Apple (rate-limited, 12 read)');
  assert.equal(describeTruncation('Apple', { reason: 'cap-or-fetch-error' }),
    'Apple (cap-or-fetch-error)');
});

// CAR-294 (parent #7051) — a board read without bodies returned every posting
// but not their descriptions; the fragment names WHAT is missing.

test('describeTruncation: descriptions-omitted names what is missing (parent #7051)', () => {
  assert.equal(
    describeTruncation('Stripe', { reason: 'descriptions-omitted', fetched: 0, total: 3, source: 'truncated' }),
    'Stripe (descriptions omitted, 0 of 3 with descriptions)',
  );
  assert.equal(
    describeTruncation('Stripe', { reason: 'descriptions-omitted', source: 'truncated' }),
    'Stripe (descriptions omitted)',
  );
});

test('partialBoardsNote: a descriptions-only partial read gets its own headline (parent #7051)', () => {
  const omitted = { reason: 'descriptions-omitted', fetched: 0, total: 3, source: 'truncated' };
  const capped = { reason: 'page-cap', fetched: 100, total: 340, source: 'truncated' };
  assert.equal(partialBoardsNote([omitted]), 'board(s) returned without some job descriptions');
  assert.equal(partialBoardsNote([capped]), 'board(s) only PARTLY read — postings beyond the cut were not scanned');
  assert.equal(partialBoardsNote([omitted, capped]), 'board(s) only PARTLY read — postings beyond the cut were not scanned');
});

// ── the scanner surfaces partial reads ──────────────────────────────

const withAdapter = async (adapter, portals, opts) => {
  ALL_ADAPTERS.unshift(adapter);
  try {
    writePortals(portals);
    return await runEnScan({ onLog: () => {}, ...opts });
  } finally {
    ALL_ADAPTERS.splice(ALL_ADAPTERS.indexOf(adapter), 1);
  }
};

test('a canonical-truncated board lands in partialSources + truncatedSources (result + snapshot)', async () => {
  const flagged = () => Object.assign(
    [{ title: 'Senior Platform Engineer', url: 'https://example.com/tc/1' }],
    { truncated: { reason: 'page-cap', fetched: 100, total: 340 } },
  );
  const fake = {
    id: 'zz-car256-trunc',
    label: 'TruncC',
    matches: (c) => c.provider === 'zz-car256-trunc',
    buildEndpoint: () => 'https://example.com/car256-trunc',
    fetch: flagged,
  };
  const result = await withAdapter(fake, [
    'tracked_companies:',
    '  - name: Trunc Canonical Co',
    '    provider: zz-car256-trunc',
  ], { writeFiles: true });
  assert.deepEqual(result.partialSources, [
    { company: 'Trunc Canonical Co', reason: 'page-cap', fetched: 100, total: 340, source: 'truncated' },
  ]);
  assert.deepEqual(result.truncatedSources, ['Trunc Canonical Co'],
    'truncatedSources keeps carrying the names');
  const snapshot = loadLastScan();
  assert.deepEqual(snapshot.en.partialSources, [
    { company: 'Trunc Canonical Co', reason: 'page-cap', fetched: 100, total: 340, source: 'truncated' },
  ]);
});

test('a NON-ultipro legacy tag (<name>Truncated) is also recognized', async () => {
  const flagged = () => Object.assign(
    [{ title: 'Senior Platform Engineer', url: 'https://example.com/dv/1' }],
    { kalibrrTruncated: true },
  );
  const fake = {
    id: 'zz-car256-legacy',
    label: 'LegacyT',
    matches: (c) => c.provider === 'zz-car256-legacy',
    buildEndpoint: () => 'https://example.com/car256-legacy',
    fetch: flagged,
  };
  const result = await withAdapter(fake, [
    'tracked_companies:',
    '  - name: Legacy Tag Co',
    '    provider: zz-car256-legacy',
  ], { writeFiles: false });
  assert.deepEqual(result.partialSources, [
    { company: 'Legacy Tag Co', reason: 'cap-or-fetch-error', source: 'kalibrrTruncated' },
  ]);
  assert.deepEqual(result.truncatedSources, ['Legacy Tag Co']);
});

test('partialSources stays empty when no board was truncated', async () => {
  const fake = {
    id: 'zz-car256-clean',
    label: 'Clean',
    matches: (c) => c.provider === 'zz-car256-clean',
    buildEndpoint: () => 'https://example.com/car256-clean',
    fetch: async () => [{ title: 'Senior Go Engineer', url: 'https://example.com/cl/1' }],
  };
  const result = await withAdapter(fake, [
    'tracked_companies:',
    '  - name: Clean Co',
    '    provider: zz-car256-clean',
  ], { writeFiles: false });
  assert.deepEqual(result.partialSources, []);
  assert.deepEqual(result.truncatedSources, []);
});

// CAR-294 (parent #7051) — the run summary's headline follows the reason: a
// board that returned every posting but not their descriptions is not
// "only PARTLY read" (nothing was unread), it is missing descriptions.

// It follows it END TO END: the per-board fetch-time ⚠ line carries its own
// "board only partly read" tail, and the advice line under the list must not
// tell the user to raise max_pages — that cannot fetch a body the board left
// off.

const OMITTED = { reason: 'descriptions-omitted', fetched: 0, total: 3 };
const CAPPED = { reason: 'page-cap', fetched: 100, total: 340 };
const DESCRIPTIONS_ADVICE = 'set greenhouse.fetchDetails: true on the entry when it is off';

const runSummary = async (companies) => {
  const rows = (n, truncated) => Object.assign(
    [{ title: 'Senior Platform Engineer', url: `https://example.com/car294/${n}` }],
    { truncated },
  );
  const fake = {
    id: 'zz-car294-reason',
    label: 'ReasonR',
    matches: (c) => String(c.provider || '').startsWith('zz-car294-reason-'),
    buildEndpoint: (c) => `https://example.com/car294-${c.provider}`,
    fetch: (_url, opts) => {
      const kind = opts.company.provider.slice('zz-car294-reason-'.length);
      return rows(kind === 'omitted' ? 1 : 2, kind === 'omitted' ? OMITTED : CAPPED);
    },
  };
  const logs = [];
  await withAdapter(fake, [
    'tracked_companies:',
    ...companies.map(([name, kind]) => `  - name: ${name}\n    provider: zz-car294-reason-${kind}`),
  ], { writeFiles: false, onLog: (stream, line) => logs.push(`${stream}:${line}`) });
  return logs.filter((l) => l.startsWith('stderr:'));
};

test('a descriptions-only read is never called "partly read", and is advised on fetchDetails (parent #7051)', async () => {
  const err = await runSummary([['Desc Omit Co', 'omitted']]);
  assert.ok(
    err.some((l) => l.includes('board(s) returned without some job descriptions')),
    `summary must name the descriptions-only read: ${JSON.stringify(err)}`,
  );
  // Case-insensitive on purpose: it must catch the per-board tail as well.
  assert.ok(
    !err.some((l) => /partly read/i.test(l)),
    `nothing may call a descriptions-only read "partly read": ${JSON.stringify(err)}`,
  );
  assert.ok(
    err.some((l) => l.includes('Desc Omit Co (descriptions omitted, 0 of 3 with descriptions) — board returned without some job descriptions')),
    `the per-board line must follow the reason: ${JSON.stringify(err)}`,
  );
  assert.ok(!err.some((l) => l.includes('raise max_pages')), `max_pages cannot fetch a body: ${JSON.stringify(err)}`);
  assert.ok(err.some((l) => l.includes(DESCRIPTIONS_ADVICE)), `the advice must point at fetchDetails: ${JSON.stringify(err)}`);
});

test('a page-cap-only read keeps the unread-postings headline and its max_pages advice', async () => {
  const err = await runSummary([['Page Cap Co', 'capped']]);
  assert.ok(err.some((l) => /board\(s\) only PARTLY read/.test(l)), JSON.stringify(err));
  assert.ok(err.some((l) => l.includes('Page Cap Co (page-cap, 100 of 340) — board only partly read')), JSON.stringify(err));
  assert.ok(err.some((l) => l.includes('raise max_pages')), JSON.stringify(err));
  assert.ok(!err.some((l) => l.includes(DESCRIPTIONS_ADVICE)), JSON.stringify(err));
});

test('a mixed run keeps the unread-postings headline and advises on both reasons (parent #7051)', async () => {
  const err = await runSummary([['Desc Omit Co', 'omitted'], ['Page Cap Co', 'capped']]);
  assert.ok(err.some((l) => /board\(s\) only PARTLY read/.test(l)), JSON.stringify(err));
  assert.ok(err.some((l) => l.includes('Desc Omit Co (descriptions omitted, 0 of 3 with descriptions) — board returned without some job descriptions')), JSON.stringify(err));
  assert.ok(err.some((l) => l.includes('Page Cap Co (page-cap, 100 of 340) — board only partly read')), JSON.stringify(err));
  assert.ok(err.some((l) => l.includes('raise max_pages')), JSON.stringify(err));
  assert.ok(err.some((l) => l.includes(DESCRIPTIONS_ADVICE)), JSON.stringify(err));
});
