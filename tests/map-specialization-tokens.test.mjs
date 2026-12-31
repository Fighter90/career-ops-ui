/**
 * v1.251.1 — the specialization filter must match on DISTINCTIVE tokens:
 * seniority (senior/junior/lead/ведущий…) and generic job nouns
 * (developer/engineer/…) are dropped from the role's matcher, so
 * «Senior PHP Developer» keeps the PHP postings and stops matching
 * «Senior Java Developer». A role with no distinctive tokens left
 * («Software Engineer») falls back to the whole-phrase match.
 * «Go» stays word-bounded: it never catches «Golang» or «Google».
 *
 * The ticket's table (8 postings, 3+1 roles) drives the assertions via the
 * status chip "visible / total mapped".
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, statSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);

function resolvePlaywright() {
  try {
    // CI: npm install --no-save playwright
    return require('playwright');
  } catch {
    return null; // нет браузера — тесты ниже skip-нутся (CI-safe)
  }
}

const ROOT = mkdtempSync(resolve(tmpdir(), 'pw-map-tokens-'));
let server; let baseUrl; let browser; let context;

const POSTINGS = [
  ['Senior PHP Developer', 'https://example.com/j/1'],
  ['Senior Java Developer', 'https://example.com/j/2'],
  ['Ведущий PHP-разработчик', 'https://example.com/j/3'],
  ['Golang Developer', 'https://example.com/j/4'],
  ['Go Engineer', 'https://example.com/j/5'],
  ['Platform Engineer', 'https://example.com/j/6'],
  ['Data Engineer', 'https://example.com/j/7'],
  ['Software Engineer', 'https://example.com/j/8'],
];
const ROLES = ['Senior PHP Developer', 'Go Developer', 'Platform Engineer', 'Software Engineer'];

// Probe by LAUNCHING, not by checking a path: the default headless run uses
// the headless-shell build, which chromium.executablePath() does not name, so
// a path probe can lie in both directions. The file is opt-in on the browser
// binary — a failed launch skips every `{ skip: SKIP_TOKENS }` test with a
// true SKIP_TOKENS instead of failing them all from before() (2026-11-11
// gate: the Playwright update left build 1248 undownloaded). The probe
// browser is reused; before() never re-launches.
const pw = resolvePlaywright();
if (pw) {
  try { browser = await pw.chromium.launch({ headless: process.env.PWDEBUG !== '1' }); } catch { /* binary not installed */ }
}
const SKIP_TOKENS = !pw || !browser;
const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// Triage 2026-10-26 — the whole file failed 5/5 on clean checkouts with
// `TimeoutError` on `#job-map.leaflet-container`: index.html loads Leaflet
// from `/vendor/leaflet/leaflet.js`, which the server resolves from
// node_modules first and from the COMMITTED public/vendor/leaflet copy as
// the fallback. On a checkout without a resolvable node_modules/leaflet and
// without the (then untracked) vendored copy, `window.L` stayed undefined,
// map.js bailed before mounting the container, and every wait timed out.
// The vendored dist is committed now; this guard keeps it from silently
// disappearing again (it is plain fs — runs even when Playwright is absent).
test('the vendored Leaflet dist is committed — the map cannot boot without it', () => {
  for (const rel of ['leaflet.js', 'leaflet.css', 'images/marker-icon.png', 'images/layers.png']) {
    const p = resolve(REPO, 'public', 'vendor', 'leaflet', rel);
    let size = 0;
    try { size = statSync(p).size; } catch { /* missing */ }
    assert.ok(size > 0,
      `public/vendor/leaflet/${rel} is missing (${size} bytes) — index.html loads it `
      + `unconditionally and it is the only Leaflet source on clean checkouts. `
      + `Restore: cp node_modules/leaflet/dist/{leaflet.js,leaflet.css} public/vendor/leaflet/ `
      + `&& cp -R node_modules/leaflet/dist/images public/vendor/leaflet/ (or run npm ci).`);
  }
  const html = readFileSync(resolve(REPO, 'public', 'index.html'), 'utf8');
  assert.match(html, /src="\/vendor\/leaflet\/leaflet\.js"/, 'index.html loads the vendored Leaflet');
  assert.match(html, /href="\/vendor\/leaflet\/leaflet\.css"/, 'index.html loads the vendored Leaflet CSS');
});
before(async () => {
  if (SKIP_TOKENS) return;
  process.env.CAREER_OPS_ROOT = ROOT;
  for (const d of ['config', 'data', 'modes']) mkdirSync(resolve(ROOT, d), { recursive: true });
  writeFileSync(resolve(ROOT, 'cv.md'), '# CV\n');
  writeFileSync(resolve(ROOT, 'config', 'profile.yml'),
    'candidate:\n  full_name: Tester\ntarget_roles:\n  primary:\n'
    + ROLES.map((r) => `    - ${r}`).join('\n') + '\n');
  writeFileSync(resolve(ROOT, 'config', 'plugins.yml'), 'plugins:\n  commute:\n    home_lat: 53.8\n    home_lon: -1.55\n    max_minutes: 45\n');
  writeFileSync(resolve(ROOT, 'portals.yml'), 'tracked_companies: []\n');
  writeFileSync(resolve(ROOT, 'data', 'applications.md'), '');
  // Fixed coordinates per posting — no geocode round-trips in the test.
  writeFileSync(resolve(ROOT, 'data', 'commute.tsv'), [
    'url\tlocation\tprecision\tlat\tlon\tkm\tmin\tchecked\tfactor',
    ...POSTINGS.map(([, url], i) => `${url}\tLeeds, UK\tcity\t${53.5 + i * 0.05}\t${-1.6 + i * 0.05}\t${10 + i}\t${20 + i * 3}\t2026-10-12\t1`),
    '',
  ].join('\n'));
  writeFileSync(resolve(ROOT, 'modes', 'oferta.md'), 'x\n');
  writeFileSync(resolve(ROOT, 'data', 'last-scan.json'), JSON.stringify({
    en: { kind: 'en', when: new Date().toISOString(),
      fresh: POSTINGS.map(([title, url], i) => ({ company: `Co${i + 1}`, title, location: 'Leeds, UK', source: 'greenhouse', url })),
      filtered: POSTINGS.map(([title, url], i) => ({ company: `Co${i + 1}`, title, location: 'Leeds, UK', source: 'greenhouse', url })) },
    ru: null,
  }));

  const { createApp } = await import('../server/index.mjs');
  const app = createApp();
  await new Promise((r) => { server = app.listen(0, '127.0.0.1', () => { baseUrl = `http://127.0.0.1:${server.address().port}`; r(); }); });
  // `browser` is the load-time probe's launch — already up, do not launch again.
  context = await browser.newContext();
  // Strictly offline: the map is unusable in an air-gapped gate if `load`
  // waits on the Google Fonts stylesheet or the OSM tile host.
  await context.route('https://tile.openstreetmap.org/**', (route) => route.abort());
  await context.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//, (route) => route.abort());
});

after(async () => {
  await browser?.close();
  await new Promise((r) => server?.close(r));
});

async function chipAfterSpec(page, role) {
  // CAR-125 — the specialization select became a chip row; the same token
  // matcher drives it, so the expected counts are unchanged.
  const chip = role === null
    ? page.locator('.v2-map-chip.v2-map-chip-any')
    : page.locator('.v2-map-chip[data-spec]').filter({ hasText: role });
  await page.locator('.v2-map-chip').first().waitFor({ timeout: 10000 });
  await chip.click().catch((e) => { throw new Error('chip click: ' + e.message.split('\n')[0]); });
  const want = role === null ? '8 / 8' : role === 'Senior PHP Developer' ? '2 / 8'
    : role === 'Go Developer' ? '1 / 8'
    : role === 'Platform Engineer' ? '1 / 8'
    : role === 'Software Engineer' ? '1 / 8' : '';
  try {
    await page.waitForFunction(
      (w) => (document.querySelector('.job-map-status-chip')?.textContent || '').startsWith(w),
      want, { timeout: 10000 },
    );
  } catch (e) {
    const got = await page.evaluate(() => ({
      chip: document.querySelector('.job-map-status-chip')?.textContent || '(none)',
      active: [...document.querySelectorAll('.v2-map-chip.is-active')].map((o) => o.textContent),
      options: [...document.querySelectorAll('.v2-map-chip[data-spec]')].map((o) => o.textContent),
    }));
    e.message += ` — want "${want}", got ${JSON.stringify(got)}`;
    throw e;
  }
  return (await page.locator('.job-map-status-chip').textContent()).trim();
}

test('specialization tokens: «Senior PHP Developer» keeps only the PHP postings', { skip: SKIP_TOKENS }, async () => {
  const page = await context.newPage();
  try {
    await page.goto(`${baseUrl}/#/map`);
    await page.waitForSelector('#job-map.leaflet-container', { timeout: 15000 });
    await page.waitForFunction(() => /8 \/ 8/.test(document.querySelector('.job-map-status-chip')?.textContent || ''), null, { timeout: 15000 });
    const chip = await chipAfterSpec(page, 'Senior PHP Developer');
    assert.match(chip, /^2 \/ 8/, 'PHP role: the seniority word no longer matches Java; «Ведущий PHP-разработчик» matches via PHP');
  } finally { await page.close(); }
});

test('specialization tokens: «Go Developer» keeps «Go Engineer», never «Golang»', { skip: SKIP_TOKENS }, async () => {
  const page = await context.newPage();
  try {
    await page.goto(`${baseUrl}/#/map`);
    await page.waitForSelector('#job-map.leaflet-container', { timeout: 15000 });
    await page.waitForFunction(() => /8 \/ 8/.test(document.querySelector('.job-map-status-chip')?.textContent || ''), null, { timeout: 15000 });
    const chip = await chipAfterSpec(page, 'Go Developer');
    assert.match(chip, /^1 \/ 8/, 'generic Developer dropped; word-bounded Go never matches Golang');
  } finally { await page.close(); }
});

test('specialization tokens: «Platform Engineer» keeps only itself (generic Engineer dropped)', { skip: SKIP_TOKENS }, async () => {
  const page = await context.newPage();
  try {
    await page.goto(`${baseUrl}/#/map`);
    await page.waitForSelector('#job-map.leaflet-container', { timeout: 15000 });
    await page.waitForFunction(() => /8 \/ 8/.test(document.querySelector('.job-map-status-chip')?.textContent || ''), null, { timeout: 15000 });
    const chip = await chipAfterSpec(page, 'Platform Engineer');
    assert.match(chip, /^1 \/ 8/, 'Data/Go Engineers no longer ride the generic token');
  } finally { await page.close(); }
});

test('specialization fallback: «Software Engineer» (no distinctive tokens) matches the whole phrase', { skip: SKIP_TOKENS }, async () => {
  const page = await context.newPage();
  try {
    await page.goto(`${baseUrl}/#/map`);
    await page.waitForSelector('#job-map.leaflet-container', { timeout: 15000 });
    await page.waitForFunction(() => /8 \/ 8/.test(document.querySelector('.job-map-status-chip')?.textContent || ''), null, { timeout: 15000 });
    const chip = await chipAfterSpec(page, 'Software Engineer');
    assert.match(chip, /^1 \/ 8/, 'the whole-phrase fallback matches its own posting, not Data/Go Engineers');
  } finally { await page.close(); }
});

test('specialization reset: «All specializations» restores all 8', { skip: SKIP_TOKENS }, async () => {
  const page = await context.newPage();
  try {
    await page.goto(`${baseUrl}/#/map`);
    await page.waitForSelector('#job-map.leaflet-container', { timeout: 15000 });
    await page.waitForFunction(() => /8 \/ 8/.test(document.querySelector('.job-map-status-chip')?.textContent || ''), null, { timeout: 15000 });
    const chip = await chipAfterSpec(page, null);
    assert.match(chip, /^8 \/ 8/);
  } finally { await page.close(); }
});
