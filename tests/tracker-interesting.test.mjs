/**
 * Tracker «interesting» marks — GET/POST /api/tracker/interesting plus the
 * #/tracker ★ toggle + «interesting only» filter wiring. CI-isolated:
 * mkdtemp CAREER_OPS_ROOT set BEFORE the dynamic import, 127.0.0.1:0, no
 * network, no LLM.
 */
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, existsSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
let server; let baseUrl; let marksPath; let appsPath; let root;

before(async () => {
  root = mkdtempSync(resolve(tmpdir(), 'tracker-interesting-'));
  mkdirSync(resolve(root, 'data'), { recursive: true });
  mkdirSync(resolve(root, 'config'), { recursive: true });
  writeFileSync(resolve(root, 'cv.md'), '# Jane Dev\n');
  writeFileSync(resolve(root, 'config', 'profile.yml'), 'candidate:\n  full_name: Jane\n');
  writeFileSync(resolve(root, 'portals.yml'), 'tracked_companies: []\n');
  appsPath = resolve(root, 'data', 'applications.md');
  writeFileSync(appsPath, '# Applications\n| 1 | Acme | Backend | 4.2/5 | Applied |\n');
  process.env.CAREER_OPS_ROOT = root;
  marksPath = resolve(root, 'data', 'tracker-interesting.json');
  const { createApp } = await import('../server/index.mjs');
  const app = createApp();
  await new Promise((r) => { server = app.listen(0, '127.0.0.1', () => { baseUrl = `http://127.0.0.1:${server.address().port}`; r(); }); });
});
beforeEach(() => { if (existsSync(marksPath)) rmSync(marksPath); });
after(async () => {
  delete process.env.CAREER_OPS_ROOT;
  await new Promise((r) => server.close(r));
  rmSync(root, { recursive: true, force: true });
});

const mark = (b) => fetch(`${baseUrl}/api/tracker/interesting`, {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b),
});
const list = async () => (await (await fetch(`${baseUrl}/api/tracker/interesting`)).json()).nums;

test('GET with no marks file → { nums: [] }', async () => {
  assert.deepEqual(await list(), []);
});

test('mark, re-mark (idempotent), unmark — round-trips through the file', async () => {
  let r = await mark({ row: 7, interesting: true });
  assert.equal(r.status, 200);
  assert.deepEqual((await r.json()).nums, [7]);
  await mark({ row: 3, interesting: true });
  await mark({ row: 7, interesting: true });
  assert.deepEqual(await list(), [3, 7]);
  assert.deepEqual(JSON.parse(readFileSync(marksPath, 'utf8')), { nums: [3, 7] });
  r = await mark({ row: 7, interesting: false });
  assert.deepEqual((await r.json()).nums, [3]);
  assert.deepEqual(await list(), [3]);
});

test('the tracker table itself is never touched', async () => {
  const original = readFileSync(appsPath, 'utf8');
  await mark({ row: 1, interesting: true });
  assert.equal(readFileSync(appsPath, 'utf8'), original);
});

for (const [name, body] of [
  ['missing row', { interesting: true }],
  ['zero row', { row: 0, interesting: true }],
  ['fractional row', { row: 1.5, interesting: true }],
  ['string row', { row: '1', interesting: true }],
  ['missing flag', { row: 1 }],
  ['string flag', { row: 1, interesting: 'yes' }],
]) {
  test(`400 on ${name}`, async () => {
    const r = await mark(body);
    assert.equal(r.status, 400);
    assert.ok((await r.json()).error);
    assert.equal(existsSync(marksPath), false);
  });
}

test('a corrupt or hand-edited file reads fail-safe', async () => {
  writeFileSync(marksPath, '{not json');
  assert.deepEqual(await list(), []);
  writeFileSync(marksPath, JSON.stringify({ nums: [5, 'x', -1, 5, 2] }));
  assert.deepEqual(await list(), [2, 5]);
});

test('concurrent marks are all kept (read-modify-write under the lock)', async () => {
  await Promise.all([1, 2, 3, 4, 5].map((row) => mark({ row, interesting: true })));
  assert.deepEqual(await list(), [1, 2, 3, 4, 5]);
});

test('view: ★ toggle and «interesting only» filter are wired', () => {
  const src = readFileSync(resolve(__dirname, '..', 'public', 'js', 'views', 'tracker.js'), 'utf8');
  assert.match(src, /API\.get\('\/api\/tracker\/interesting'\)\.catch\(/, 'marks read fails soft');
  assert.match(src, /API\.post\('\/api\/tracker\/interesting', \{ row: num, interesting: next \}\)/);
  assert.match(src, /'aria-pressed'/, 'the star exposes its toggle state');
  assert.match(src, /if \(interestingOnly\.checked && !isInteresting\(r\)\) continue;/, 'filter drops unmarked rows');
  assert.match(src, /interestingLabel, filterText/, 'the filter sits in the toolbar');
});
