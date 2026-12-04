// Parent #7591 — the scanners' scan-history WRITE boundary.
//
// tests/scan-sanitize.test.mjs pins safePostingUrl itself; this suite pins that
// BOTH scanners route their writes through it: a board that lists a
// `javascript:` href, a `file:` link or a placeholder has no posting URL, so
// the writer gives it NO row at all (parent parity — the parent filters such
// offers out of the write, because an empty-cell row is skipped silently by
// every reader: invisible to the seen-set read, it would re-append the same
// junk row on every scan), and a years_min cut records NO `skipped_experience`
// row for it — on this scan or the next. The unit alone left the wiring
// unpinned: reverting a writer to normalizeScanUrl(j.url) kept every test green.
//
// The EN scanner reaches the writers through a stub adapter; the RU scanner
// through a stub fetchImpl (its habr parser concatenates any `href` onto the
// base host, so a hostile href is exactly the malformed-URL case the writer
// must refuse). CI-isolated: CAREER_OPS_ROOT is a temp dir, the stubs never
// touch the network, no server.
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

test('runEnScan: a non-http(s) URL gets NO scan-history row — the writer filters it out (#7591)', async () => {
  const jobs = [
    { title: 'Dev', company: 'Acme', url: SAFE },
    { title: 'Dev', company: 'Hostile', url: HOSTILE },
  ];
  await withHostileAdapter(jobs, async () => {
    const r = await en.runEnScan({ fetchImpl: async () => { throw new Error('no network in this test'); } });
    assert.equal(r.fresh.length, 2, 'the scan itself keeps both rows — the gate is the WRITE boundary, not a filter');
  });
  // A second run: an empty-cell row is invisible to the seen-set read (every
  // reader requires http(s) on the cell), so writing one would re-append the
  // same junk row on every scan. The parent filters the offer out of the
  // write for exactly this reason — the file must not grow.
  await withHostileAdapter(jobs, async () => {
    await en.runEnScan({ fetchImpl: async () => { throw new Error('no network in this test'); } });
  });

  const text = readFileSync(data('scan-history.tsv'), 'utf8');
  assert.ok(!text.includes('javascript:'), `board-authored text never lands in the history — got: ${JSON.stringify(text)}`);
  // Not trimEnd(): the empty url cell IS a trailing tab, and trimEnd would eat it.
  const cells = text.split('\n').filter((l) => l !== '').map((l) => l.split('\t'));
  assert.equal(cells.length, 1, 'one row — the http(s) posting; the unsafe one gets NO row, not an empty-cell row');
  assert.equal(cells[0][WEBUI_URL_INDEX], SAFE, 'an http(s) posting keeps its URL in the url cell, byte for byte');
  assert.ok(cells.every((c) => c[WEBUI_URL_INDEX] !== ''), 'no empty-cell rows');

  // … and the unsafe posting never became a row, so it pins nothing: no one's "seen".
  const { seen } = en.collectSeenUrls();
  assert.deepEqual([...seen].sort(), [SAFE].sort(), 'only the http(s) posting is seen');

  // pipeline.md keeps its own http(s) gate (already in place before #7591).
  const pipeline = readFileSync(data('pipeline.md'), 'utf8');
  assert.ok(pipeline.split('\n').some((l) => l === SAFE), 'the safe posting is a pipeline row verbatim');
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

test('runRuScan: a non-http(s) URL gets NO scan-history row — the writer filters it out (#7591)', async () => {
  // The RU five are dispatched statically (RU_DISPATCH), so the hostile URL
  // arrives the way production would: habr's parser builds
  // `HABR_BASE + href` from any non-empty href — a `javascript:` href yields
  // the malformed `https://career.habr.comjavascript:…`, which parses as
  // neither http: nor https: and gets NO history row (parent parity — the
  // writer filters the offer out; an empty-cell row would re-append on every
  // scan, invisible to the seen-set read).
  const { runRuScan, loadSeenUrls } = await import('../server/lib/ru-scanner.mjs');
  writePortals(['russian_portals:', '  queries: scan-safety-probe', '  sources: [habr]']);

  const html = `<section class="vacancies-list">
<div class="vacancy-card"><div class="vacancy-card__inner"><div class="vacancy-card__company"><a class="link-comp" href="/c/go">Go Corp</a></div><div class="vacancy-card__title"><a class="vacancy-card__title-link" href="/vacancies/9001">Go Developer</a></div></div></div>
<div class="vacancy-card"><div class="vacancy-card__inner"><div class="vacancy-card__company"><a class="link-comp" href="/c/bad">Bad Corp</a></div><div class="vacancy-card__title"><a class="vacancy-card__title-link" href="javascript:alert(document.domain)">PHP Developer</a></div></div></div>
</section>`;

  const stub = () => new Response(html, { status: 200, headers: { 'content-type': 'text/html' } });
  const r = await runRuScan({ fetchImpl: stub, onLog: () => {} });
  assert.equal(r.counts.fresh, 2, 'the scan itself keeps both rows — the gate is the WRITE boundary, not a filter');
  // Second run: the same junk must not grow the file (see the EN twin above).
  await runRuScan({ fetchImpl: stub, onLog: () => {} });

  // Not trimEnd(): the empty url cell IS a trailing tab, and trimEnd would eat it.
  const text = readFileSync(data('scan-history.tsv'), 'utf8');
  assert.ok(!text.includes('javascript:'), `board-authored text never lands in the history — got: ${JSON.stringify(text)}`);
  const cells = text.split('\n').filter((l) => l !== '').map((l) => l.split('\t'));
  assert.equal(cells.length, 1, 'one row across BOTH runs — the http(s) posting; the unsafe one gets NO row');
  const SAFE_RU = 'https://career.habr.com/vacancies/9001';
  assert.equal(cells[0][WEBUI_URL_INDEX], SAFE_RU, 'an http(s) posting keeps its URL in the url cell, byte for byte');
  assert.ok(cells.every((c) => c[WEBUI_URL_INDEX] !== ''), 'no empty-cell rows');

  // … and an empty cell stays inert on READ (belt-and-braces for legacy rows
  // or hand-edited files — the writer itself no longer produces this form):
  // the parent chose '' as the sentinel precisely so every reader (requiring
  // http(s) on the cell) skips the row. Pinned hermetically — both files
  // rewritten, so pipeline.md cannot contribute.
  // (The scan's own malformed-but-https-prefixed value stays a pipeline matter:
  // `defaultUrlGate` is the prefix match the issue says to keep.)
  writeFileSync(data('scan-history.tsv'), [
    ['2026-01-01', 'habr', '1', 'Real Co', 'Real Role', 'https://career.habr.com/vacancies/8888', ''].join('\t'),
    ['2026-01-01', 'habr', '2', 'Bad Corp', 'Bad Role', '', ''].join('\t'),
  ].join('\n') + '\n');
  writeFileSync(data('pipeline.md'), '');
  assert.deepEqual(
    [...loadSeenUrls()].sort(),
    ['https://career.habr.com/vacancies/8888'].sort(),
    'the empty-cell row pins nothing; the real row pins',
  );
});
