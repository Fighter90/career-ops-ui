#!/usr/bin/env node
/**
 * scripts/capture-dashboard-screenshots.mjs
 *
 * Generate one dashboard screenshot per locale into web-ui/images/.
 * Used by the READMEs, the in-app screenshots in docs/help/<locale>.md and
 * the cvstart.org landing.
 *
 * No external server is needed: like capture-car140-screenshots.mjs this
 * seeds a throw-away CAREER_OPS_ROOT fixture with clean demo data and a
 * throwaway provider key (.env) so the captured UI has no error/warning
 * banners, boots the web-ui server on an ephemeral loopback port, captures
 * every locale, then exits. Set CAREER_OPS_UI_URL to capture against an
 * already-running server instead.
 *
 *   node scripts/capture-dashboard-screenshots.mjs
 *
 * Idempotent: re-runs overwrite the existing PNGs.
 *
 * Output:
 *   web-ui/images/dashboard-en.png
 *   web-ui/images/dashboard-ru.png
 *   web-ui/images/dashboard-es.png
 *   web-ui/images/dashboard-pt-BR.png
 *   web-ui/images/dashboard-ko-KR.png
 *   web-ui/images/dashboard-ja.png
 *   web-ui/images/dashboard-zh-CN.png
 *   web-ui/images/dashboard-zh-TW.png
 *   web-ui/images/dashboard-fr.png
 */
import { chromium } from 'playwright';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEB_UI_ROOT = path.resolve(__dirname, '..');
const IMAGES_DIR = path.join(WEB_UI_ROOT, 'images');
const EXTERNAL_URL = process.env.CAREER_OPS_UI_URL || '';
const LOCALES = ['en', 'ru', 'es', 'pt-BR', 'ko', 'ja', 'zh-CN', 'zh-TW', 'fr', 'pl', 'da', 'ar', 'de', 'it', 'tr', 'hi', 'ta', 'vi'];
// What the lang switch stores in localStorage. Internal locale ID — not
// always the same as the file naming convention (ko ↔ ko-KR).
const LOCALE_TO_FILE = {
  en: 'en', ru: 'ru', es: 'es', 'pt-BR': 'pt-BR',
  ko: 'ko-KR', ja: 'ja', 'zh-CN': 'zh-CN', 'zh-TW': 'zh-TW', fr: 'fr',
  pl: 'pl', da: 'da', ar: 'ar',
  de: 'de', it: 'it', tr: 'tr', hi: 'hi',
  ta: 'ta', vi: 'vi',
};
const SETTLE_MS = 1500;
const VIEWPORT = { width: 1440, height: 900 };

if (!existsSync(IMAGES_DIR)) mkdirSync(IMAGES_DIR, { recursive: true });

const iso = (daysAgo) => new Date(Date.now() - daysAgo * 86400000).toISOString().slice(0, 10);

const CV_MD = [
  '# Alex Rivera — Senior Backend Engineer',
  '',
  '## Summary',
  '',
  'Backend engineer with nine years across platform and data infrastructure.',
  '',
  '## Experience',
  '',
  '### Meridian Systems — Berlin, Germany',
  '**Senior Backend Engineer**',
  '2021-03 — present',
  '',
  '- Owned the ingestion platform: 1.2B events/day on Kafka + Flink.',
  '',
].join('\n');

const PROFILE_YML = [
  'candidate:',
  '  full_name: Alex Rivera',
  '  email: alex.rivera@example.com',
  '  location: Berlin, Germany',
  '  timezone: Europe/Berlin',
  'target_roles:',
  '  primary:',
  '    - Senior Backend Engineer',
  '    - Platform Engineer',
  '    - Data Engineer',
  'compensation:',
  '  target_range: "€80,000 - €110,000"',
  '  currency: EUR',
  '',
].join('\n');

// A deliberately calm demo board: a handful of live stages so the funnel
// reads as one short row; zero/terminal stages collapse into "Rare statuses"
// (CAR-405) instead of filling the shot with tiny counters.
const APPLICATIONS = [
  ['1', iso(24), 'Acme Robotics', 'Senior Backend Engineer', 'Berlin, Germany', '4.6/5', 'Offer', 'High Confidence', '', '✅', '[041](reports/041-acme-senior-backend-engineer.md)', 'Offer call Friday; comp confirmed', 'https://jobs.example.com/acme/senior-backend'],
  ['2', iso(20), 'Globex', 'Senior Data Engineer', 'Amsterdam, Netherlands', '4.2/5', 'Interview', 'High Confidence', '', '✅', '[042](reports/042-globex-senior-data-engineer.md)', 'Tech round 2 scheduled', 'https://jobs.example.com/globex/senior-data-engineer'],
  ['3', iso(16), 'Initech', 'Backend Developer', 'London, UK', '3.8/5', 'Applied', 'Medium', '', '✅', '[043](reports/043-initech-backend-developer.md)', 'Applied via careers page', 'https://jobs.example.com/initech/backend-dev'],
  ['4', iso(12), 'Nordwind Labs', 'Platform Engineer', 'Berlin, Germany', '4.4/5', 'Evaluated', 'High Confidence', '', '✅', '[044](reports/044-nordwind-platform-engineer.md)', 'Strong fit — remote-first', 'https://jobs.example.com/nordwind/platform-engineer'],
  ['5', iso(9), 'Hooli', 'Senior Cloud Engineer', 'Amsterdam, Netherlands', '3.9/5', 'Evaluated', 'Medium', '', '✅', '[045](reports/045-hooli-senior-cloud-engineer.md)', 'Research relocation package', 'https://jobs.example.com/hooli/senior-cloud-engineer'],
  ['6', iso(7), 'Cyberdyne Systems', 'ML Platform Engineer', 'Berlin, Germany', '2.4/5', 'Rejected', 'Low', '', '❌', '[046](reports/046-cyberdyne-ml-platform-engineer.md)', 'Rejected after screen', 'https://jobs.example.com/cyberdyne/ml-platform-engineer'],
];

const REPORT_ROWS = [
  ['041-acme-senior-backend-engineer', 'Acme Robotics', 'Senior Backend Engineer', iso(24), '4.6 / 5', 'https://jobs.example.com/acme/senior-backend', 'High Confidence', 'Strong match. The platform team owns ingestion and serving for a 40-node robot fleet; the stack is Go + Postgres + Kafka.'],
  ['042-globex-senior-data-engineer', 'Globex', 'Senior Data Engineer', iso(20), '4.2 / 5', 'https://jobs.example.com/globex/senior-data-engineer', 'High Confidence', 'Solid data platform role with a clear streaming ownership story and a good engineering culture.'],
  ['044-nordwind-platform-engineer', 'Nordwind Labs', 'Platform Engineer', iso(12), '4.4 / 5', 'https://jobs.example.com/nordwind/platform-engineer', 'High Confidence', 'Remote-first platform team of nine, Europe-wide. Terraform + Kubernetes day-to-day.'],
];

const PIPELINE_ROWS = [
  ['https://jobs.example.com/soylent/fullstack', 'Soylent', 'Full-Stack Engineer', 'Madrid, Spain'],
  ['https://jobs.example.com/wayne/senior-backend', 'Wayne Enterprises', 'Senior Backend Engineer', 'Paris, France'],
];

function seedDashboardFixture(dir) {
  for (const sub of ['data', 'config', 'modes', 'reports', 'jds']) {
    mkdirSync(path.join(dir, sub), { recursive: true });
  }
  // CAR-398 — a usable-looking provider key in the throwaway .env keeps the
  // no-key warning banner out of the shot (never sent anywhere — the capture
  // never invokes an LLM).
  writeFileSync(
    path.join(dir, '.env'),
    'LLM_PROVIDER=gemini\nGEMINI_API_KEY=AIzaSyPlaceholderDemoKey0123456789abcd\n',
  );
  writeFileSync(path.join(dir, 'cv.md'), CV_MD);
  writeFileSync(path.join(dir, 'config', 'profile.yml'), PROFILE_YML);
  writeFileSync(path.join(dir, 'portals.yml'), 'tracked_companies: []\n');
  writeFileSync(path.join(dir, 'modes', 'oferta.md'), '# Evaluate the offer against your target profile.\n');
  writeFileSync(path.join(dir, 'modes', '_profile.md'), '# Career framing\n\nTarget: senior backend / platform engineering roles in the EU.\n');
  const head = '# Applications Tracker\n\n| # | Date | Company | Role | Location | Score | Status | Legitimacy | Via | PDF | Report | Notes | URL |\n|---|------|---------|------|----------|-------|--------|------------|-----|-----|--------|-------|-----|\n';
  const rows = APPLICATIONS.map(([num, date, company, role, loc, score, status, legit, via, pdf, report, notes, url]) =>
    `| ${num} | ${date} | ${company} | ${role} | ${loc} | ${score} | ${status} | ${legit} | ${via || '—'} | ${pdf} | ${report} | ${notes} | [careers.example.com](${url}) |`);
  writeFileSync(path.join(dir, 'data', 'applications.md'), head + rows.join('\n') + '\n');
  writeFileSync(
    path.join(dir, 'data', 'pipeline.md'),
    ['# Pipeline — Pending URLs', '', '## Pending', '', ...PIPELINE_ROWS.map(([url, company, title, loc]) => `- [ ] ${url} | ${company} | ${title} | ${loc}`), ''].join('\n'),
  );
  for (const [slug, company, role, date, score, url, legitimacy, body] of REPORT_ROWS) {
    writeFileSync(path.join(dir, 'reports', `${slug}.md`), [
      `# Evaluation: ${company} — ${role}`,
      '',
      `**Date:** ${date}`,
      `**Score:** ${score}`,
      `**URL:** ${url}`,
      `**Legitimacy:** ${legitimacy}`,
      '',
      '## Verdict',
      '',
      body,
      '',
    ].join('\n'));
  }
}

let server = null;
let baseUrl = EXTERNAL_URL.replace(/\/+$/, '');

if (!baseUrl) {
  const fixture = mkdtempSync(path.join(tmpdir(), 'dashboard-capture-'));
  // PATHS resolves once at the first server import — set CAREER_OPS_ROOT
  // before importing the app.
  process.env.CAREER_OPS_ROOT = fixture;
  seedDashboardFixture(fixture);
  const { createApp } = await import(path.join(WEB_UI_ROOT, 'server', 'index.mjs'));
  const app = createApp();
  server = await new Promise((resolveListen) => {
    const s = app.listen(0, '127.0.0.1', () => resolveListen(s));
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  console.log(`fixture: ${fixture}`);
  console.log(`server: ${baseUrl}`);
}

const browser = await chromium.launch({ headless: true });
try {
  const context = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 2 });
  const page = await context.newPage();
  await page.addInitScript(() => { try { localStorage.setItem('theme', 'light'); } catch {} });
  await page.goto(baseUrl + '/#/dashboard', { waitUntil: 'networkidle' });
  await page.waitForSelector('.v2-dash-hero', { timeout: 30000 });
  await page.waitForSelector('#onboarding-banner:not([hidden])', { timeout: 30000 }).catch(() => {});

  for (const loc of LOCALES) {
    process.stdout.write(`[${loc}] switching locale… `);
    // I18N-EXPAND (v1.70.0) — the picker is a <select>; drive the i18n
    // module directly (its onChange does the re-render + persists), which
    // also flips <html dir="rtl"> for Arabic.
    await page.evaluate((l) => { try { window.I18n && window.I18n.setLang(l); } catch {} }, loc);
    await page.waitForTimeout(SETTLE_MS);
    // Re-navigate just in case the lang switch redirected
    await page.evaluate(() => { location.hash = '/dashboard'; });
    await page.waitForTimeout(SETTLE_MS);
    const fileName = `dashboard-${LOCALE_TO_FILE[loc]}.png`;
    const outPath = path.join(IMAGES_DIR, fileName);
    await page.screenshot({ path: outPath, fullPage: false });
    console.log(`saved ${path.relative(WEB_UI_ROOT, outPath)}`);
  }
} finally {
  await browser.close();
  if (server) {
    try { server.closeAllConnections?.(); } catch {}
    await new Promise((r) => server.close(r));
  }
}
console.log('\\nDone. Commit the new files under web-ui/images/.');
