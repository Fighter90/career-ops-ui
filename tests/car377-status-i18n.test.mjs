/**
 * CAR-377 — canonical tracker statuses must be localized on the dashboard's
 * recent evaluations, the pipeline card/overview strip, and the statistics
 * views (all 18 non-English locales used to see the raw English stage names).
 *
 * The shared lookup lives on TrackerStages.statusLabel(raw, t, aliases); the
 * views delegate to it while comparisons and filter values stay canonical.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (...p) => readFileSync(resolve(ROOT, ...p), 'utf8');
const TS_SRC = read('public', 'js', 'lib', 'tracker-stages.js');
const DASH = read('public', 'js', 'views', 'dashboard.js');
const PIPE = read('public', 'js', 'views', 'pipeline.js');
const STATS = read('public', 'js', 'views', 'stats.js');
const TRACKER = read('public', 'js', 'views', 'tracker.js');
const KANBAN = read('public', 'js', 'lib', 'tracker-kanban.js');
const MAP = read('public', 'js', 'views', 'map.js');
const MODE_PAGE = read('public', 'js', 'views', 'mode-page.js');
const IMPORT = read('public', 'js', 'lib', 'tracker-import.js');
const RU_DICT_SRC = read('public', 'js', 'lib', 'locales', 'i18n-dict.ru.js');

function loadTrackerStages() {
  const ctx = vm.createContext({ window: {} });
  vm.runInContext(TS_SRC, ctx);
  const TS = ctx.window.TrackerStages;
  assert.ok(TS && typeof TS.statusLabel === 'function', 'TrackerStages.statusLabel must be exported');
  return TS;
}

function loadRuDict() {
  const ctx = vm.createContext({ window: {} });
  vm.runInContext(RU_DICT_SRC, ctx);
  return ctx.window.__I18N_DICT_RU;
}

test('statusLabel maps canonical statuses and aliases through track.status.*, unknown falls back raw', () => {
  const TS = loadTrackerStages();
  const dict = loadRuDict();
  // Mirror real I18n.t: an empty fallback falls back to the KEY, so an empty
  // status must return early instead of leaking "track.status." to the UI.
  const t = (k, f) => (typeof dict[k] === 'string' ? dict[k] : (f || k));
  assert.equal(TS.statusLabel('Evaluated', t), 'Оценена');
  assert.equal(TS.statusLabel('Applied', t), 'Отправлена');
  assert.equal(TS.statusLabel('Rejected', t), 'Отказ');
  assert.equal(TS.statusLabel('aplicado', t, { aplicado: 'Applied', applied: 'Applied' }), 'Отправлена');
  assert.equal(TS.statusLabel('**Applied**', t, { aplicado: 'Applied', applied: 'Applied' }), 'Отправлена');
  assert.equal(TS.statusLabel('Contractor', t), 'Contractor');
  assert.equal(TS.statusLabel('', t), '', 'empty status must not leak the raw track.status. key');
  assert.equal(TS.statusLabel(null, t), '');
  assert.equal(TS.statusLabel('   ', t, {}), '');
});

test('lifetime status counts merge raw alias keys into one folded stage', () => {
  const start = STATS.indexOf('function foldStatusCounts(');
  assert.ok(start >= 0, 'foldStatusCounts exists');
  let depth = 0;
  let end = -1;
  for (let i = STATS.indexOf('{', start); i < STATS.length; i++) {
    if (STATS[i] === '{') depth++;
    else if (STATS[i] === '}') { depth--; if (depth === 0) { end = i + 1; break; } }
  }
  const ctx = vm.createContext({ window: {} });
  vm.runInContext(TS_SRC, ctx);
  vm.runInContext(STATS.slice(start, end), ctx);
  const merged = ctx.foldStatusCounts({ Applied: 2, applied: 1, aplicado: 1, '': 5 }, { aplicado: 'Applied', applied: 'Applied' });
  assert.deepEqual(JSON.parse(JSON.stringify(merged)), { Applied: 4 });
});

function renderRecentTable() {
  const TS = loadTrackerStages();
  const dict = loadRuDict();
  const start = DASH.indexOf('function recentTable(');
  assert.ok(start >= 0, 'recentTable exists');
  let depth = 0;
  let end = -1;
  for (let i = DASH.indexOf('{', start); i < DASH.length; i++) {
    if (DASH[i] === '{') depth++;
    else if (DASH[i] === '}') { depth--; if (depth === 0) { end = i + 1; break; } }
  }
  const src = DASH.slice(start, end);
  const ctx = vm.createContext({
    window: { I18n: { t: (k, f) => (typeof dict[k] === 'string' ? dict[k] : f) } },
    UI: { el: (tag, attrs, children) => ({ tag, attrs, children }) },
    StatusClass: { of: () => 'badge' },
  });
  vm.runInContext(src, ctx);
  const statusLabel = (s) => TS.statusLabel(s, (k, f) => (typeof dict[k] === 'string' ? dict[k] : f), { aplicado: 'Applied' });
  return ctx.recentTable([{
    company: 'Acme', role: 'Dev', score: '4.2/5', scoreNum: 4.2,
    status: 'aplicado', date: '2026-10-01',
  }], () => '', statusLabel);
}

test('dashboard recent evaluations localize the status badge (and fold aliases)', () => {
  const tree = renderRecentTable();
  const text = JSON.stringify(tree);
  assert.ok(text.includes('Отправлена'), 'alias aplicado renders as the localized Applied label');
  assert.ok(!text.includes('"aplicado"'), 'raw status is not the visible badge label');
});

test('pipeline, dashboard, stats and tracker all delegate status rendering to the shared helper', () => {
  assert.match(DASH, /recentTable\(data\.recent, scoreClass, statusLabel\)/);
  assert.match(DASH, /statusLabel \? statusLabel\(r\.status\) : \(r\.status \|\| ''\)/);
  assert.match(DASH, /const statusLabel = \(s\) => \(window\.TrackerStages/);
  assert.match(PIPE, /t\('pipe\.evaluatedBadge', 'Evaluated'\) \+ \(e\.status \? ' · ' \+ statusLabel\(e\.status\) : ''\)/);
  assert.match(PIPE, /ovChip\(counts\[s\], statusLabel\(s\), '\/tracker'\)/);
  assert.match(PIPE, /TS\.statusLabel\(s, t, ALIASES\)/);
  assert.match(STATS, /const stageLabel = \(s, aliases\) => \{/);
  assert.match(STATS, /TS\.statusLabel\(s, t, aliases\)/);
  assert.doesNotMatch(STATS, /label: s, value: counts\[s\]/, 'no raw funnel status labels remain in stats');
  assert.match(TRACKER, /TS\.statusLabel\(s, t, ALIASES\)/);
  assert.match(STATS, /stageLabel\(h\.from, aliases\)} → \$\{stageLabel\(h\.to, aliases\)/);
  assert.match(KANBAN, /statusLabel\(to\)/);
  assert.match(MAP, /statusLabel\(r\.status\)/);
  assert.match(MODE_PAGE, /TrackerStages\.statusLabel\(e\.status, t, aliases\)/);
  assert.match(IMPORT, /TrackerStages\.statusLabel\(r\.status, t, aliases\)/);
});
