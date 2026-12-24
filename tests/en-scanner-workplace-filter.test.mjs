// Parent #7008 — the server-side `workplace_filter` block from portals.yml.
// The provider half was already here and ahead (ashby/lever/personio/…
// stamp `workplaceType`, the SPA reads it in a client filter), but the key
// was read nowhere in web-ui's server, so a shared portals.yml that drops
// onsite roles in the parent CLI still showed them here.
//
// web-ui labels are Title Case ('Remote' / 'Hybrid' / 'Onsite' or ''), so the
// normalizer is trim().toLowerCase() with the 'on-site' alias folded in.
//
// CI-isolated: CAREER_OPS_ROOT is a temp dir, the only transport is the
// injected fetchImpl, no network, nothing binds a port.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';

let runEnScan;
let buildWorkplaceFilter;
let dir;

before(async () => {
  dir = mkdtempSync(resolve(tmpdir(), 'en-scan-workplace-filter-'));
  mkdirSync(resolve(dir, 'config'), { recursive: true });
  mkdirSync(resolve(dir, 'data'), { recursive: true });
  writeFileSync(resolve(dir, 'cv.md'), '# placeholder\n');
  writeFileSync(resolve(dir, 'config', 'profile.yml'), 'candidate:\n  full_name: Test\n');
  writeFileSync(resolve(dir, 'data', 'applications.md'), '');
  writeFileSync(resolve(dir, 'data', 'pipeline.md'), '# pipeline\n');
  process.env.CAREER_OPS_ROOT = dir;
  ({ runEnScan, buildWorkplaceFilter } = await import('../server/lib/en-scanner.mjs'));
});

after(() => {
  delete process.env.CAREER_OPS_ROOT;
});

// ───────────────── buildWorkplaceFilter — no-op cases ─────────────────

test('a missing/empty workplace_filter passes everything', () => {
  for (const cfg of [null, undefined, {}, { allow: [] }, { allow: 'remote' }, { allow: ['invalid', 'unspecified'] }]) {
    const f = buildWorkplaceFilter(cfg);
    assert.equal(f('Remote'), true, JSON.stringify(cfg));
    assert.equal(f('Onsite'), true, JSON.stringify(cfg));
    assert.equal(f(undefined), true, JSON.stringify(cfg));
  }
});

// ───────────── buildWorkplaceFilter — allow list semantics ────────────

test('allow [remote] keeps remote only (web-ui Title Case labels)', () => {
  const f = buildWorkplaceFilter({ allow: ['remote'] });
  assert.equal(f('Remote'), true);
  assert.equal(f('Hybrid'), false);
  assert.equal(f('Onsite'), false);
  // Lowercase rows from any source are honored too.
  assert.equal(f('remote'), true);
  assert.equal(f('onsite'), false);
});

test('allow [remote, hybrid] keeps both, rejects onsite', () => {
  const f = buildWorkplaceFilter({ allow: ['remote', 'hybrid'] });
  assert.equal(f('Remote'), true);
  assert.equal(f('Hybrid'), true);
  assert.equal(f('Onsite'), false);
});

test('config aliases, case and whitespace normalize', () => {
  const f = buildWorkplaceFilter({ allow: ['  REMOTE  ', 'On-Site'] });
  assert.equal(f('Remote'), true);
  assert.equal(f('Onsite'), true);
  assert.equal(f('Hybrid'), false);
});

test('a partially valid allow retains the valid entries', () => {
  const f = buildWorkplaceFilter({ allow: ['remote', 'invalid_entry'] });
  assert.equal(f('Remote'), true);
  assert.equal(f('Onsite'), false);
});

// ───────────── buildWorkplaceFilter — include_unknown ─────────────────

test('default include_unknown=true passes missing and unrecognized types', () => {
  const f = buildWorkplaceFilter({ allow: ['remote'] });
  for (const wt of [undefined, null, '', 'unspecified', 'flexible']) {
    assert.equal(f(wt), true, `unknown value ${JSON.stringify(wt)} passes`);
  }
  assert.equal(f('Remote'), true);
  assert.equal(f('Hybrid'), false);
});

test('explicit include_unknown=true behaves the same', () => {
  const f = buildWorkplaceFilter({ allow: ['remote', 'hybrid'], include_unknown: true });
  assert.equal(f(undefined), true);
  assert.equal(f('unspecified'), true);
  assert.equal(f('Hybrid'), true);
  assert.equal(f('Onsite'), false);
});

test('explicit include_unknown=false drops missing and unrecognized types', () => {
  const f = buildWorkplaceFilter({ allow: ['remote'], include_unknown: false });
  assert.equal(f('Remote'), true);
  assert.equal(f('Hybrid'), false);
  assert.equal(f('Onsite'), false);
  for (const wt of [undefined, null, '', 'unspecified', 'unknown']) {
    assert.equal(f(wt), false, `unknown value ${JSON.stringify(wt)} is dropped`);
  }
});

// ───────────────────── runEnScan end to end ───────────────────────────

// Greenhouse derives workplaceType from the location: 'Remote' for a remote
// location, 'Onsite' when it is neither remote nor hybrid.
const ghBoard = (slug) => async (url) => {
  if (String(url).includes(`/boards/${slug}/jobs`)) {
    return new Response(JSON.stringify({
      jobs: [
        { id: 1, title: 'Remote Engineer', company_name: slug, absolute_url: 'https://example.invalid/jobs/remote', location: { name: 'Remote' }, offices: [], first_published: '2026-01-01', content: '<p>Works from anywhere.</p>' },
        { id: 2, title: 'Office Engineer', company_name: slug, absolute_url: 'https://example.invalid/jobs/office', location: { name: 'New York, NY' }, offices: [], first_published: '2026-01-02', content: '<p>Works from the office.</p>' },
        { id: 3, title: 'Mixed Engineer', company_name: slug, absolute_url: 'https://example.invalid/jobs/mixed', location: { name: 'Somewhere' }, offices: [], first_published: '2026-01-03', content: '<p>No stated model.</p>' },
      ],
    }), { status: 200, headers: { 'content-type': 'application/json' } });
  }
  return new Response('nf', { status: 404 });
};

const writePortals = (text) => writeFileSync(resolve(dir, 'portals.yml'), text);
const GH_ENTRY = [
  'tracked_companies:',
  '  - name: GH-Co',
  '    careers_url: https://job-boards.greenhouse.io/ghco',
  '    api: https://boards-api.greenhouse.io/v1/boards/ghco/jobs',
  '    enabled: true',
].join('\n');

test('without workplace_filter every posting passes (no behavior change)', async () => {
  writePortals(GH_ENTRY);
  const res = await runEnScan({ writeFiles: false, fetchImpl: ghBoard('ghco') });
  assert.deepEqual(res.fresh.map((j) => j.title).sort(), ['Mixed Engineer', 'Office Engineer', 'Remote Engineer']);
  // No summary line for a filter that is not configured.
  const logs = [];
  writePortals(GH_ENTRY);
  await runEnScan({ writeFiles: false, fetchImpl: ghBoard('ghco'), onLog: (_s, l) => logs.push(l) });
  assert.ok(!logs.some((l) => /Filtered by workplace/.test(l)), logs.join('\n'));
});

test('workplace_filter allow [remote] with include_unknown false drops onsite rows and counts them', async () => {
  writePortals([GH_ENTRY, 'workplace_filter:', '  allow: [remote]', '  include_unknown: false'].join('\n'));
  const logs = [];
  const res = await runEnScan({ writeFiles: false, fetchImpl: ghBoard('ghco'), onLog: (_s, l) => logs.push(l) });
  // Greenhouse stamps a workplaceType on every row ('Remote' / 'Onsite'), so
  // include_unknown only governs hypothetical blanks here — the two Onsite
  // postings fail the allow list either way.
  assert.deepEqual(res.fresh.map((j) => j.title).sort(), ['Remote Engineer']);
  assert.ok(logs.some((l) => /Filtered by workplace:\s+2 removed/.test(l)), logs.join('\n'));
  assert.equal(res.counts.workplaceSkipped, 2);
  // The title lump no longer double-counts the workplace cuts.
  assert.equal(res.counts.removedTitle, 0);
});

test('a posting cut by both the content and the workplace filter is booked to the workplace count (parent order)', async () => {
  writePortals([
    GH_ENTRY,
    'workplace_filter:',
    '  allow: [remote]',
    'content_filter:',
    '  negative: ["office"]',
  ].join('\n'));
  const logs = [];
  const res = await runEnScan({ writeFiles: false, fetchImpl: ghBoard('ghco'), onLog: (_s, l) => logs.push(l) });
  // The parent checks the workplace filter BEFORE the content filter
  // (scan.mjs: workplaceFilter → employmentTypeFilter → contentFilter), so
  // "Office Engineer" (Onsite, and its description fails content_filter) is
  // a workplace cut, not a title-lump cut. "Mixed Engineer" (Onsite) is a
  // workplace cut alone; "Remote Engineer" passes everything.
  assert.deepEqual(res.fresh.map((j) => j.title), ['Remote Engineer']);
  assert.equal(res.counts.workplaceSkipped, 2);
  assert.equal(res.counts.removedTitle, 0);
  assert.ok(logs.some((l) => /Filtered by workplace:\s+2 removed/.test(l)), logs.join('\n'));
});

test('workplace_filter allow [remote, onsite] keeps every stated type it allows', async () => {
  writePortals([GH_ENTRY, 'workplace_filter:', '  allow: [remote, onsite]'].join('\n'));
  const res = await runEnScan({ writeFiles: false, fetchImpl: ghBoard('ghco') });
  assert.deepEqual(res.fresh.map((j) => j.title).sort(), ['Mixed Engineer', 'Office Engineer', 'Remote Engineer']);
});

test('a misspelled workplace_filter key is a top-level typo, not a silent no-op', async () => {
  writePortals([GH_ENTRY, 'workpalce_filter:', '  allow: [remote]'].join('\n'));
  await assert.rejects(
    () => runEnScan({ writeFiles: false, fetchImpl: ghBoard('ghco') }),
    /workpalce_filter.*workplace_filter/s,
  );
});
