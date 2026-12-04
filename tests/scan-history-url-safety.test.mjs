// Parent #7591 — the scanners' scan-history WRITE boundary.
//
// tests/scan-sanitize.test.mjs pins safePostingUrl itself; this suite pins that
// BOTH scanners write it: a board that lists a `javascript:` href, a `file:`
// link or a placeholder has no posting URL, so its history row carries an
// empty url cell (every reader requires http(s) on the cell and skips the
// row), and a years_min cut records NO `skipped_experience` row for it — on
// this scan or the next. The unit alone left the wiring unpinned: reverting a
// writer to normalizeScanUrl(j.url) kept every test green.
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

test('runRuScan: a non-http(s) URL never reaches scan-history.tsv — its row carries an empty url cell (#7591)', async () => {
  // The RU five are dispatched statically (RU_DISPATCH), so the hostile URL
  // arrives the way production would: habr's parser builds
  // `HABR_BASE + href` from any non-empty href — a `javascript:` href yields
  // the malformed `https://career.habr.comjavascript:…`, which parses as
  // neither http: nor https: and must write an EMPTY url cell.
  const { runRuScan, loadSeenUrls } = await import('../server/lib/ru-scanner.mjs');
  writePortals(['russian_portals:', '  queries: scan-safety-probe', '  sources: [habr]']);

  const html = `<section class="vacancies-list">
<div class="vacancy-card"><div class="vacancy-card__inner"><div class="vacancy-card__company"><a class="link-comp" href="/c/go">Go Corp</a></div><div class="vacancy-card__title"><a class="vacancy-card__title-link" href="/vacancies/9001">Go Developer</a></div></div></div>
<div class="vacancy-card"><div class="vacancy-card__inner"><div class="vacancy-card__company"><a class="link-comp" href="/c/bad">Bad Corp</a></div><div class="vacancy-card__title"><a class="vacancy-card__title-link" href="javascript:alert(document.domain)">PHP Developer</a></div></div></div>
</section>`;

  const r = await runRuScan({
    fetchImpl: async () => new Response(html, { status: 200, headers: { 'content-type': 'text/html' } }),
    onLog: () => {},
  });
  assert.equal(r.counts.fresh, 2, 'the scan itself keeps both rows — the gate is the WRITE boundary, not a filter');

  // Not trimEnd(): the empty url cell IS a trailing tab, and trimEnd would eat it.
  const text = readFileSync(data('scan-history.tsv'), 'utf8');
  assert.ok(!text.includes('javascript:'), `board-authored text never lands in the history — got: ${JSON.stringify(text)}`);
  const cells = text.split('\n').filter((l) => l !== '').map((l) => l.split('\t'));
  assert.equal(cells.length, 2, 'one row per posting, as before');
  const SAFE_RU = 'https://career.habr.com/vacancies/9001';
  const safe = cells.find((c) => c[WEBUI_URL_INDEX] === SAFE_RU);
  assert.ok(safe, 'an http(s) posting keeps its URL in the url cell, byte for byte');
  const hostile = cells.find((c) => c[3] === 'Bad Corp');
  assert.ok(hostile, 'the hostile posting still has its row');
  assert.equal(hostile[WEBUI_URL_INDEX], '', 'with an EMPTY url cell — the form every reader skips');

  // … and an empty cell is inert: the parent chose '' as the sentinel precisely
  // so every reader (requiring http(s) on the cell) skips the row. Pinned
  // hermetically — both files rewritten, so pipeline.md cannot contribute.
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
