// Parent #7591 — the scanners' scan-history WRITE boundary.
//
// tests/scan-sanitize.test.mjs pins safePostingUrl itself; this suite pins that
// the EN scanner writes it: a board that lists a `javascript:` href, a `file:`
// link or a placeholder has no posting URL, so its history row carries an
// empty url cell (every reader requires http(s) on the cell and skips the
// row), and a years_min cut records NO `skipped_experience` row for it — on
// this scan or the next. The unit alone left the wiring unpinned: reverting a
// writer to normalizeScanUrl(j.url) kept every test green.
//
// Every real source pins its own URLs to https, so only a stub adapter reaches
// the writers with an unsafe URL. CI-isolated: CAREER_OPS_ROOT is a temp dir,
// the stub never touches the network, no server.
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';

let dir;
let en;
let ALL_ADAPTERS;

const data = (f) => resolve(dir, 'data', f);
const writePortals = (lines) => writeFileSync(resolve(dir, 'portals.yml'), lines.join('\n'));

const SAFE = 'https://boards.example/jobs/7';
const HOSTILE = 'javascript:alert(document.domain)';

/** The web-ui row shape: date | source | id | company | title | url | closes_at. */
const WEBUI_URL_INDEX = 5;

async function withHostileAdapter(jobs, fn) {
  const adapter = {
    id: 'zz-unsafe-url',
    matches: (c) => c.provider === 'zz-unsafe-url',
    buildEndpoint: () => 'https://unsafe.test/api',
    fetch: async () => jobs.map((j, i) => ({ id: String(i + 1), location: 'Remote', source: 'zz-unsafe-url', ...j })),
  };
  ALL_ADAPTERS.unshift(adapter);
  try {
    return await fn();
  } finally {
    ALL_ADAPTERS.splice(ALL_ADAPTERS.indexOf(adapter), 1);
  }
}

before(async () => {
  dir = mkdtempSync(resolve(tmpdir(), 'scan-history-url-safety-'));
  mkdirSync(resolve(dir, 'data'), { recursive: true });
  writeFileSync(resolve(dir, 'cv.md'), '# cv\n');
  process.env.CAREER_OPS_ROOT = dir;
  en = await import('../server/lib/en-scanner.mjs');
  ({ ALL_ADAPTERS } = await import('../server/lib/portals/registry.mjs'));
});

after(() => {
  delete process.env.CAREER_OPS_ROOT;
  rmSync(dir, { recursive: true, force: true });
});

beforeEach(() => {
  for (const f of readdirSync(data(''))) rmSync(data(f), { force: true });
  writePortals(['tracked_companies:', '  - { name: Hostile Co, provider: zz-unsafe-url }']);
});

test('runEnScan: a non-http(s) URL never reaches scan-history.tsv — its row carries an empty url cell (#7591)', async () => {
  await withHostileAdapter([
    { title: 'Dev', company: 'Acme', url: SAFE },
    { title: 'Dev', company: 'Hostile', url: HOSTILE },
  ], async () => {
    const r = await en.runEnScan({ fetchImpl: async () => { throw new Error('no network in this test'); } });
    assert.equal(r.fresh.length, 2, 'the scan itself keeps both rows — the gate is the WRITE boundary, not a filter');
  });

  const text = readFileSync(data('scan-history.tsv'), 'utf8');
  assert.ok(!text.includes('javascript:'), `board-authored text never lands in the history — got: ${JSON.stringify(text)}`);
  // Not trimEnd(): the empty url cell IS a trailing tab, and trimEnd would eat it.
  const cells = text.split('\n').filter((l) => l !== '').map((l) => l.split('\t'));
  assert.equal(cells.length, 2, 'one row per posting, as before');
  const safe = cells.find((c) => c[WEBUI_URL_INDEX] === SAFE);
  assert.ok(safe, 'an http(s) posting keeps its URL in the url cell, byte for byte');
  const hostile = cells.find((c) => c[3] === 'Hostile');
  assert.ok(hostile, 'the hostile posting still has its row');
  assert.equal(hostile[WEBUI_URL_INDEX], '', 'with an EMPTY url cell — the form every reader skips');

  // … and the readers do skip it: it pins nothing, so it is no one's "seen".
  const { seen } = en.collectSeenUrls();
  assert.deepEqual([...seen].sort(), [SAFE].sort(), 'only the http(s) posting is seen');

  // pipeline.md keeps its own http(s) gate (already in place before #7591).
  const pipeline = readFileSync(data('pipeline.md'), 'utf8');
  assert.ok(pipeline.split('\n').includes(SAFE), 'the safe posting is a pipeline row verbatim');
  assert.ok(!pipeline.includes('javascript:'), 'the hostile value is no pipeline row either');
});

test('runEnScan: a years_min cut records NO skipped_experience row for a non-http(s) URL — on this scan or the next (#7591)', async () => {
  writePortals(['tracked_companies:', '  - { name: Hostile Co, provider: zz-unsafe-url }', 'years_min: 3']);
  await withHostileAdapter([
    { title: 'Dev', company: 'Hostile', url: HOSTILE, description: '<p>Requirements: 2-4 years of experience.</p>' },
  ], async () => {
    // Twice: a row with an empty url cell is invisible to the recorded-set
    // read, so writing one would re-append the same junk row on every scan.
    for (const run of [1, 2]) {
      const r = await en.runEnScan({ fetchImpl: async () => { throw new Error('no network in this test'); } });
      assert.equal(r.counts.yearsSkipped, 1, `run ${run}: the posting is still cut by years_min`);
    }
  });
  assert.equal(existsSync(data('scan-history.tsv')), false,
    `no row at all for a posting with no URL — got: ${existsSync(data('scan-history.tsv')) ? JSON.stringify(readFileSync(data('scan-history.tsv'), 'utf8')) : ''}`);
});
