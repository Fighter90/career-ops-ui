/**
 * Tracker «Company type» — row tagging (lib/company-type.mjs) on GET
 * /api/tracker plus the #/tracker filter wiring. CI-isolated: mkdtemp
 * CAREER_OPS_ROOT set BEFORE the dynamic import, 127.0.0.1:0, no network.
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
let server; let baseUrl; let root; let ct;

before(async () => {
  root = mkdtempSync(resolve(tmpdir(), 'tracker-company-type-'));
  for (const d of ['data', 'config', 'reports']) mkdirSync(resolve(root, d), { recursive: true });
  writeFileSync(resolve(root, 'cv.md'), '# Jane Dev\n');
  writeFileSync(resolve(root, 'config', 'profile.yml'), 'candidate:\n  full_name: Jane\n');
  writeFileSync(resolve(root, 'portals.yml'), 'tracked_companies: []\n');
  writeFileSync(resolve(root, 'data', 'applications.md'), [
    '# Applications',
    '| # | Date | Company | Role | Score | Status | PDF | Report | Notes |',
    '|---|---|---|---|---|---|---|---|---|',
    '| 1 | 2026-12-01 | Acme Inc. | Backend | 4.2/5 | Applied | ❌ | [1](reports/acme.md) | |',
    '| 2 | 2026-12-01 | Vendorly | QA | 3.5/5 | Evaluated | ❌ | [2](reports/vendorly.md) | |',
    '| 3 | 2026-12-01 | Hireco | QA | 3.0/5 | Evaluated | ❌ | [3](reports/hireco.md) | |',
    '| 4 | 2026-12-01 | Nobody | QA | 3.0/5 | Evaluated | ❌ | [4](../../etc/passwd) | |',
    '',
  ].join('\n'));
  // Acme's report says startup, but the researched card wins.
  writeFileSync(resolve(root, 'reports', 'acme.md'), '## D\n- **Company type:** Growth-stage startup / VC-backed — medium\n');
  writeFileSync(resolve(root, 'reports', 'vendorly.md'),
    '## D\nWithout a salary range, only the company type, market and level matter.\n\n'
    + '| Company type | Confidence | Evidence |\n|---|---|---|\n| Agency / outsourcing / consulting vendor | High | clients |\n');
  writeFileSync(resolve(root, 'reports', 'hireco.md'), '**Company type:** Recruiter / staffing listing — low\n');
  writeFileSync(resolve(root, 'data', 'companies.json'), JSON.stringify({
    version: 1,
    companies: { acme: { name: 'Acme', business_type: 'outstaffing', aliases: [] } },
  }));
  process.env.CAREER_OPS_ROOT = root;
  ct = await import('../server/lib/company-type.mjs');
  const { createApp } = await import('../server/index.mjs');
  const app = createApp();
  await new Promise((r) => { server = app.listen(0, '127.0.0.1', () => { baseUrl = `http://127.0.0.1:${server.address().port}`; r(); }); });
});
after(async () => {
  delete process.env.CAREER_OPS_ROOT;
  await new Promise((r) => server.close(r));
  rmSync(root, { recursive: true, force: true });
});

test('classifyCompanyType folds Block D categories, earliest phrase wins', () => {
  const c = ct.classifyCompanyType;
  assert.equal(c('Public big tech / mature tech'), 'product');
  assert.equal(c('Enterprise / traditional corporate (bank)'), 'product');
  assert.equal(c('Growth-stage startup (not an agency)'), 'product');
  assert.equal(c('Agency / outsourcing / consulting vendor'), 'outsourcing');
  assert.equal(c('IT outstaffing / consulting vendor'), 'outstaffing');
  assert.equal(c('Recruiter / staffing listing'), 'agency');
  assert.equal(c('Government / academic / nonprofit'), 'other');
  assert.equal(c('Unknown — company hidden'), 'unknown');
  assert.equal(c('nothing useful'), null);
});

test('reportCompanyType reads the labelled passage, not prose mentions', () => {
  const r = ct.reportCompanyType;
  assert.equal(r('- **Company type:** Local SMB / service business — low'), 'product');
  assert.equal(r('### Company type classification\n\nAgency / outsourcing vendor'), 'outsourcing');
  assert.equal(r('based on company type, startup equity and level'), null);
  assert.equal(r('no block d here'), null);
});

test('companyKey matches the parent: case, punctuation, legal suffix ignored', () => {
  assert.equal(ct.companyKey('Acme Inc.'), 'acme');
  assert.equal(ct.companyKey('ТОВ Ромашка'), 'ромашка');
  assert.equal(ct.companyKey('AG Grid'), 'ag-grid');
});

test('GET /api/tracker tags every row; card > report > unknown; path stays in reports/', async () => {
  const body = await (await fetch(`${baseUrl}/api/tracker?page=1&pageSize=50`)).json();
  const byNum = Object.fromEntries(body.rows.map((r) => [String(Number(r.num)), r.companyType]));
  assert.deepEqual(byNum, { 1: 'outstaffing', 2: 'outsourcing', 3: 'agency', 4: 'unknown' });
  const legacy = await (await fetch(`${baseUrl}/api/tracker`)).json();
  assert.ok(legacy.rows.every((r) => ct.COMPANY_TYPES.includes(r.companyType)));
});

test('#/tracker wires a company-type select into both filter paths', () => {
  const src = readFileSync(resolve(__dirname, '..', 'public', 'js', 'views', 'tracker.js'), 'utf8');
  assert.match(src, /'data-key': 'company-type'/);
  assert.match(src, /if \(!typeOk\(r\)\) continue;/, 'page-local filter');
  assert.match(src, /isInteresting\(r\)\) && typeOk\(r\)\);/, 'whole-history (allRows) filter');
  assert.match(src, /filterType\.addEventListener\('input', \(\) => onWholeHistoryFilter\(filterType/);
  for (const k of ct.COMPANY_TYPES) {
    const en = readFileSync(resolve(__dirname, '..', 'public', 'js', 'lib', 'locales', 'i18n-dict.en.js'), 'utf8');
    assert.ok(en.includes(`"track.companyType.${k}"`), `en dict has ${k}`);
  }
});

test('review cases: Cyrillic label, line-bounded passage, negation, word boundaries', () => {
  const r = ct.reportCompanyType;
  assert.equal(r('**Тип компании:** продуктовая'), 'product');
  assert.equal(r('**Тип компанії:** аутсорс'), 'outsourcing');
  assert.equal(r('**Company type:** Unclear\n**Stage:** Series B startup'), null);
  assert.equal(r('### Company type\n\nRecruiter / staffing listing'), 'agency');
  assert.equal(ct.classifyCompanyType('Not a recruiting agency — product company'), 'product');
  assert.equal(ct.classifyCompanyType('Foundation-model AI lab, VC-backed'), 'product');
  assert.equal(ct.classifyCompanyType('Video production studio'), null);
});
