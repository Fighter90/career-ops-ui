/**
 * CAR-405 — simplify first run and calm the onboarding banner.
 *
 * 1. New-user dashboard: one primary next-step button (Upload CV), dense
 *    sections (funnel, metrics, quick actions, tables, system status) hidden.
 * 2. Returning users keep the full dashboard; the status funnel groups
 *    active stages and collapses rare/zero/terminal stages into <details>.
 * 3. The 0-key onboarding banner is a calm neutral hint with one ghost CTA —
 *    no alarming red fill at a normal first launch.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { runInNewContext } from 'node:vm';
import { loadAssembledDict, I18N_LANGS } from './helpers/i18n-vm.mjs';

const __d = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__d, '..');
const DASH = readFileSync(resolve(ROOT, 'public/js/views/dashboard.js'), 'utf8');
const APP = readFileSync(resolve(ROOT, 'public/js/app.js'), 'utf8');
const COMPONENTS = readFileSync(resolve(ROOT, 'public/css/components.css'), 'utf8');

function makeEl(tag, attrs, children, state) {
  const node = {
    tag,
    attrs: attrs || {},
    className: (attrs && attrs.className) || '',
    children: [],
    textContent: '',
    classList: {
      add(...cls) { node.className = [node.className, ...cls].filter(Boolean).join(' '); },
      remove() {},
    },
    setAttribute() {},
    appendChild() {},
    addEventListener() {},
    querySelectorAll() { return []; },
    getBoundingClientRect() { return { left: 0, top: 0, width: 100, height: 100 }; },
  };
  for (const c of [].concat(children == null ? [] : children)) {
    if (c == null || c === false) continue;
    if (typeof c === 'string') node.children.push(c);
    else node.children.push(c);
  }
  if (state) state.nodes.push(node);
  return node;
}

function textOf(node) {
  if (node == null) return '';
  if (typeof node === 'string') return node;
  let out = node.textContent || '';
  for (const c of node.children || []) out += ' ' + textOf(c);
  return out;
}

function allNodes(node, out = []) {
  if (!node || typeof node === 'string') return out;
  out.push(node);
  for (const c of node.children || []) allNodes(c, out);
  return out;
}

const STAGES = ['Evaluated', 'Applied', 'Responded', 'Assessment', 'Interview', 'Offer', 'Hired', 'Rejected', 'Timeout', 'Offline', 'Discarded', 'SKIP'];
const ALIASES = Object.fromEntries(STAGES.map((s) => [s.toLowerCase(), s]));

function loadDash(stubs = {}) {
  const store = new Map();
  const state = { tKeys: [], nodes: [], handler: null, data: stubs.data, health: stubs.health || { checks: [], warnings: 0 } };
  const sandbox = {
    Router: {
      register(_name, fn) { state.handler = fn; },
      go(route) { state.gone = route; },
      render() {},
    },
    TrackerStages: {
      statusLabel: (s) => s,
      foldStatus: (s, aliases) => (aliases && aliases[String(s).toLowerCase()]) || String(s),
    },
    StatusClass: { of: () => 'badge' },
    HelpHint: { title: (label) => ({ tag: 'h1', children: [label] }) },
    I18n: {
      t: (k, f) => { state.tKeys.push(k); return f || k; },
      getLang: () => 'en',
    },
    UI: { el: (tag, attrs, children) => makeEl(tag, attrs, children, state) },
    API: {
      get: async (path) => {
        if (path === '/api/dashboard') return state.data;
        if (path === '/api/health') return state.health;
        if (path === '/api/tracker/stages') return { stages: STAGES, aliases: ALIASES };
        throw new Error('unexpected ' + path);
      },
    },
    document: { getElementById: () => null },
    Intl, Math, Date, JSON, Set, Object, Array, String, Number, Boolean, isFinite, console,
    performance: { now: () => 0 },
    requestAnimationFrame: () => 1,
    cancelAnimationFrame: () => {},
    location: { hash: '#/dashboard' },
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
    },
    matchMedia: () => ({ matches: true }),
  };
  sandbox.window = sandbox;
  runInNewContext(DASH, sandbox);
  state.sandbox = sandbox;
  return state;
}

const EMPTY_DATA = {
  counts: { applications: 0, pipeline: 0, reports: 0 },
  avgScore: null,
  byStatus: {},
  recent: [],
  pipeline: [],
  lastReport: null,
};

const RETURNING_DATA = {
  counts: { applications: 4, pipeline: 1, reports: 3 },
  avgScore: 4.2,
  byStatus: { Evaluated: 4, Rejected: 2 },
  recent: [],
  pipeline: [],
  lastReport: null,
};

test('isFirstRunDashboard: true only when every activity counter is zero', () => {
  const s = loadDash();
  assert.equal(typeof s.sandbox.isFirstRunDashboard, 'function');
  assert.equal(s.sandbox.isFirstRunDashboard(EMPTY_DATA), true);
  assert.equal(s.sandbox.isFirstRunDashboard({ ...EMPTY_DATA, counts: { applications: 1, pipeline: 0, reports: 0 } }), false);
  assert.equal(s.sandbox.isFirstRunDashboard({ ...EMPTY_DATA, counts: { applications: 0, pipeline: 1, reports: 0 } }), false);
  assert.equal(s.sandbox.isFirstRunDashboard({ ...EMPTY_DATA, counts: { applications: 0, pipeline: 0, reports: 1 } }), false);
  assert.equal(s.sandbox.isFirstRunDashboard({ ...EMPTY_DATA, byStatus: { Applied: 1 } }), false);
});

test('funnelGroups: keeps active stages + inbox in main, collapses zero and terminal stages', () => {
  const s = loadDash();
  assert.equal(typeof s.sandbox.funnelGroups, 'function');
  const steps = [
    { key: 'inbox', n: 0, inbox: true },
    { key: 'Evaluated', n: 4, terminal: false },
    { key: 'Applied', n: 0, terminal: false },
    { key: 'Rejected', n: 2, terminal: true },
  ];
  const groups = s.sandbox.funnelGroups(steps);
  const keyList = (arr) => JSON.parse(JSON.stringify(arr.map((x) => x.key)));
  assert.deepEqual(keyList(groups.main), ['inbox', 'Evaluated']);
  assert.deepEqual(keyList(groups.rare), ['Applied', 'Rejected']);
});

test('first-run dashboard renders one primary next-step CTA and hides dense sections', async () => {
  const s = loadDash({ data: EMPTY_DATA });
  await s.handler();
  const root = s.nodes[s.nodes.length - 1];
  const nodes = allNodes(root);
  const text = textOf(root);
  const primary = nodes.filter((n) => n.tag === 'button' && /\bbtn-primary\b/.test(n.className));
  assert.equal(primary.length, 1, 'first-run dashboard must have exactly one primary button');
  assert.match(textOf(primary[0]), /Upload CV/);
  assert.ok(s.tKeys.includes('dash.firstRun.greeting'));
  assert.ok(s.tKeys.includes('dash.firstRun.body'));
  assert.ok(s.tKeys.includes('dash.firstRun.uploadCv'));
  // Dense sections stay hidden until the user has activity.
  assert.ok(!s.tKeys.includes('dash.quick.title'), 'quick actions hidden on first run');
  assert.ok(!s.tKeys.includes('dash.statuses'), 'status funnel hidden on first run');
  assert.ok(!s.tKeys.includes('dash.recent'), 'recent applications hidden on first run');
  assert.ok(!s.tKeys.includes('dash.system.title'), 'system status hidden on first run');
  // The ghost Auto-pipeline entry stays reachable (smoke clicks it on the empty fixture).
  assert.match(text, /Auto-pipeline a URL/);
});

test('returning dashboard renders funnel with rare statuses collapsed in a details element', async () => {
  const s = loadDash({ data: RETURNING_DATA });
  await s.handler();
  const root = s.nodes[s.nodes.length - 1];
  const nodes = allNodes(root);
  const rare = nodes.find((n) => n.tag === 'details' && /\bv2-dash-rare\b/.test(n.className));
  assert.ok(rare, 'rare funnel statuses must live in a collapsed <details class="v2-dash-rare">');
  assert.match(textOf(rare), /Rare statuses/);
  const rareText = textOf(rare);
  assert.match(rareText, /Rejected/);
  assert.match(rareText, /Applied/);
  assert.ok(s.tKeys.includes('dash.funnel.rare'));
  assert.ok(s.tKeys.includes('dash.quick.title'));
  assert.ok(s.tKeys.includes('dash.statuses'));
  // Active evaluator count stays in the main strip, outside the collapsed details.
  const mainOl = nodes.find((n) => n.tag === 'ol' && /\bv2-dash-funnel\b/.test(n.className));
  assert.ok(mainOl && /Evaluated/.test(textOf(mainOl)));
});

test('zero-key onboarding hint is calm neutral with one ghost CTA (no red banner)', () => {
  // app.js: the 0-key CTA is a ghost button, not btn-dark
  const noKeyBlock = APP.slice(APP.indexOf('onboarding.noKey.title'), APP.indexOf('onboarding.noKey.cta') + 300);
  assert.match(noKeyBlock, /btn btn-sm btn-ghost/);
  assert.doesNotMatch(APP, /onboarding\.noKey[\s\S]{0,400}btn-dark/);
  // components.css: onboarding-warn uses neutral surface/text tokens, no rausch fill
  const block = COMPONENTS.match(/#onboarding-banner\.onboarding-warn\s*\{([^}]*)\}/);
  assert.ok(block, '#onboarding-banner.onboarding-warn rule must exist');
  assert.match(block[1], /background:\s*var\(--elev\)/);
  assert.match(block[1], /color:\s*var\(--hof\)/);
  assert.doesNotMatch(block[1], /rausch/);
  assert.doesNotMatch(COMPONENTS, /#onboarding-banner\.onboarding-warn\s+\.btn-dark/);
});

test('new CAR-405 i18n keys exist in all 18 locales', () => {
  const dict = loadAssembledDict();
  for (const key of ['dash.firstRun.greeting', 'dash.firstRun.body', 'dash.firstRun.uploadCv', 'dash.funnel.rare']) {
    assert.ok(dict[key], `missing key ${key}`);
    for (const lang of I18N_LANGS) {
      assert.ok(typeof dict[key][lang] === 'string' && dict[key][lang].length > 0,
        `${key} missing locale ${lang}`);
    }
  }
});
