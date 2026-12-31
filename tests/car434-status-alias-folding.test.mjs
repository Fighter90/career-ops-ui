/**
 * CAR-434 — status surfaces must fold tracker aliases (e.g. "aplicado")
 * through GET /api/tracker/stages before localizing, so alias statuses do
 * not leak raw into the follow-up cadence board, the CSV import preview, the
 * kanban move toast, or the stats funnel velocity table. The stages fetch is
 * fail-soft: without it canonical statuses still localize.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import vm from 'node:vm';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (...p) => readFileSync(resolve(ROOT, ...p), 'utf8');
const TS_SRC = read('public', 'js', 'lib', 'tracker-stages.js');
const KANBAN_SRC = read('public', 'js', 'lib', 'tracker-kanban.js');
const IMPORT_SRC = read('public', 'js', 'lib', 'tracker-import.js');
const MODE_PAGE_SRC = read('public', 'js', 'views', 'mode-page.js');
const STATS_SRC = read('public', 'js', 'views', 'stats.js');
const RU_DICT_SRC = read('public', 'js', 'lib', 'locales', 'i18n-dict.ru.js');

function loadRuDict() {
  const ctx = vm.createContext({ window: {} });
  vm.runInContext(RU_DICT_SRC, ctx);
  return ctx.window.__I18N_DICT_RU;
}

function loadTrackerStages() {
  const ctx = vm.createContext({ window: {} });
  vm.runInContext(TS_SRC, ctx);
  assert.ok(ctx.window.TrackerStages, 'TrackerStages must load');
  return ctx.window.TrackerStages;
}

const dict = loadRuDict();
const t = (k, f) => (typeof dict[k] === 'string' ? dict[k] : (f === undefined ? k : f));

function makeElement(tag, ns) {
  const el = {
    tagName: String(tag || 'div').toUpperCase(),
    namespaceURI: ns || null,
    children: [],
    attrs: {},
    style: {},
    listeners: {},
    parentNode: null,
    _classes: new Set(),
    _text: '',
    value: '',
    disabled: false,
    checked: false,
    removeChild(child) {
      const i = this.children.indexOf(child);
      if (i >= 0) this.children.splice(i, 1);
      return child;
    },
    remove() {
      if (this.parentNode && this.parentNode.removeChild) this.parentNode.removeChild(this);
    },
    replaceChildren(...nodes) {
      this.children = [];
      this._text = '';
      for (const n of nodes) this.appendChild(n);
    },
    setAttribute(k, v) {
      this.attrs[k] = String(v);
      if (k === 'id') this.id = String(v);
    },
    getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; },
    removeAttribute(k) { delete this.attrs[k]; },
    addEventListener(type, fn) { (this.listeners[type] = this.listeners[type] || []).push(fn); },
    removeEventListener() {},
    click() { for (const fn of this.listeners.click || []) fn({ currentTarget: this, preventDefault() {} }); },
    querySelectorAll() { return []; },
    querySelector() { return null; },
    getBoundingClientRect() { return { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 }; },
    scrollIntoView() {},
    focus() {},
    contains() { return false; },
  };
  el.appendChild = function appendChild(child) {
    if (child == null) return child;
    if (typeof child === 'string' || typeof child === 'number') {
      child = { tagName: '#TEXT', children: [], textContent: String(child) };
    }
    child.parentNode = el;
    el.children.push(child);
    return child;
  };
  el.append = (...nodes) => { for (const n of nodes) el.appendChild(n); };
  el.insertBefore = (newNode, ref) => {
    newNode.parentNode = el;
    const i = el.children.indexOf(ref);
    if (i >= 0) el.children.splice(i, 0, newNode); else el.children.push(newNode);
    return newNode;
  };
  Object.defineProperty(el, 'className', {
    get: () => [...el._classes].join(' '),
    set: (v) => { el._classes = new Set(String(v).split(/\s+/).filter(Boolean)); },
  });
  Object.defineProperty(el, 'textContent', {
    get: () => el._text,
    set: (v) => { el._text = v == null ? '' : String(v); el.children = []; },
  });
  el.classList = {
    add: (...cls) => cls.forEach((c) => el._classes.add(c)),
    remove: (...cls) => cls.forEach((c) => el._classes.delete(c)),
    contains: (c) => el._classes.has(c),
  };
  return el;
}

function uiEl(doc) {
  const textNode = (s) => ({ tagName: '#TEXT', children: [], textContent: String(s) });
  return function el(tag, attrs, children) {
    const node = doc.createElement(tag);
    if (attrs && typeof attrs === 'object') {
      for (const [k, v] of Object.entries(attrs)) {
        if (v == null) continue;
        if (k === 'className') node.className = v;
        else if (k === 'style') Object.assign(node.style, v);
        else if (k === 'html') continue;
        else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v);
        else {
          node.setAttribute(k, v);
          if (k === 'value') node.value = v;
        }
      }
    }
    const add = (child) => {
      if (child == null || child === false) return;
      if (Array.isArray(child)) { child.forEach(add); return; }
      if (typeof child === 'string' || typeof child === 'number') { node.appendChild(textNode(child)); return; }
      node.appendChild(child);
    };
    if (children != null) add(children);
    return node;
  };
}

function textOf(node) {
  if (node == null) return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  let out = node.textContent ? String(node.textContent) : '';
  for (const ch of node.children || []) out += textOf(ch);
  return out;
}

function walk(el, fn) {
  if (!el) return;
  fn(el);
  for (const ch of el.children || []) walk(ch, fn);
}

// ── mode-page.js — follow-up cadence status column ───────────────────────────

async function renderFollowupCadence({ stagesError = false, entries }) {
  const doc = { createElement: (tag) => makeElement(tag) };
  const w = {};
  const routes = {};
  const calls = [];
  const ui = uiEl(doc);
  w.TrackerStages = loadTrackerStages();
  w.ProviderStatus = { live: async () => ({ available: false, engine: '' }) };
  w.LlmPageKit = {
    layout: ({ form, result }) => {
      const root = ui('div', null, [form, result]);
      return { root, show() {} };
    },
    jobPicker: () => null,
  };
  const API = {
    get: async (url) => {
      calls.push(url);
      if (url === '/api/followup') return entries;
      if (url === '/api/tracker/stages') {
        if (stagesError) throw new Error('stages unavailable');
        return { aliases: { aplicado: 'Applied' } };
      }
      return {};
    },
    post: async () => ({}),
  };
  const UI = {
    el: ui,
    toast() {},
    modal() {},
    closeModal() {},
    confirm: async () => true,
    pageMeta: (tt, ...nodes) => ui('div', null, nodes.filter(Boolean)),
    providerCostHint: () => ui('span', null, ''),
    withSpinner: async (btn, fn) => fn(),
    escapeHtml: (s) => String(s),
    md: (s) => String(s || ''),
  };
  const Router = { register: (id, fn) => { routes[id] = fn; }, go() {} };
  const I18n = { t, getLang: () => 'ru' };
  const HelpHint = { title: (label) => ui('h1', { className: 'page-title' }, [label]) };
  // eslint-disable-next-line no-new-func
  new Function('window', 'document', 'Router', 'API', 'UI', 'I18n', 'HelpHint', MODE_PAGE_SRC)(
    w, doc, Router, API, UI, I18n, HelpHint,
  );
  const root = await routes.followup();
  for (let i = 0; i < 20 && !textOf(root).includes('Acme'); i++) {
    await new Promise((r) => setTimeout(r, 5));
  }
  return { root, calls };
}

function cadencePayload(status) {
  return {
    available: true,
    metadata: { urgent: 1, overdue: 0, waiting: 0, cold: 0 },
    entries: [{ num: 7, company: 'Acme', role: 'Dev', status, urgency: 'urgent', daysUntilNext: 2 }],
  };
}

test('mode-page follow-up cadence fetches stage aliases and folds an alias status', async () => {
  const { root, calls } = await renderFollowupCadence({ entries: cadencePayload('aplicado') });
  const text = textOf(root);
  assert.ok(calls.includes('/api/tracker/stages'), 'cadence board loads the alias map');
  assert.ok(text.includes('Отправлена'), 'aplicado renders as the localized Applied label');
  assert.ok(!text.includes('aplicado'), 'raw alias status is not shown');
});

test('mode-page follow-up cadence stays fail-soft when the stages fetch fails', async () => {
  const { root } = await renderFollowupCadence({ stagesError: true, entries: cadencePayload('Applied') });
  const text = textOf(root);
  assert.ok(text.includes('Отправлена'), 'canonical Applied still localizes without the alias map');
});

// ── tracker-import.js — CSV import preview status cell ───────────────────────

async function renderImportPreview({ stagesError = false, status }) {
  const body = {
    children: [],
    appendChild(node) { this.children.push(node); node.parentNode = this; return node; },
    removeChild(node) { const i = this.children.indexOf(node); if (i >= 0) this.children.splice(i, 1); return node; },
  };
  const doc = { body, createElement: (tag) => makeElement(tag) };
  const ui = uiEl(doc);
  const w = {};
  const calls = [];
  let modal = null;
  w.TrackerStages = loadTrackerStages();
  w.UI = {
    el: ui,
    modal: (title, content, onClose) => { modal = { title, content, onClose }; },
    toast() {},
    closeModal() {},
  };
  w.TrackerModalNavGuard = () => () => {};
  w.Router = { render() {}, go() {} };
  w.API = {
    post: async () => ({
      imported: 1,
      duplicates: [],
      skipped: 0,
      rows: [{ company: 'Acme', role: 'Dev', status, date: '2026-10-01', outcome: 'import' }],
    }),
    get: async (url) => {
      calls.push(url);
      if (stagesError) throw new Error('stages unavailable');
      return { aliases: { aplicado: 'Applied' } };
    },
  };
  // eslint-disable-next-line no-new-func
  new Function('window', 'document', IMPORT_SRC)(w, doc);
  const btn = { disabled: false };
  w.TrackerImport.pick(btn, t);
  const input = body.children[0];
  assert.ok(input && (input.listeners.change || []).length === 1, 'file input is wired');
  input.files = [{ size: 120, name: 'export.csv', text: async () => 'Company,Status' }];
  await input.listeners.change[0]();
  assert.ok(modal, 'preview modal opened');
  return { modalText: textOf(modal.content), calls };
}

test('CSV import preview fetches stage aliases and folds an alias status', async () => {
  const { modalText, calls } = await renderImportPreview({ status: 'aplicado' });
  assert.ok(calls.includes('/api/tracker/stages'), 'preview loads the alias map');
  assert.ok(modalText.includes('Отправлена'), 'aplicado renders as the localized Applied label');
  assert.ok(!modalText.includes('aplicado'), 'raw alias status is not shown');
});

test('CSV import preview stays fail-soft when the stages fetch fails', async () => {
  const { modalText } = await renderImportPreview({ stagesError: true, status: 'Applied' });
  assert.ok(modalText.includes('Отправлена'), 'canonical Applied still localizes without the alias map');
});

// ── tracker-kanban.js — standalone moveRow alias fallback ────────────────────

test('moveRow fallback statusLabel accepts opts.aliases and folds the alias', async () => {
  const w = {};
  const toasts = [];
  const ctx = vm.createContext({
    window: w,
    UI: { toast: (msg, type) => toasts.push({ msg, type }) },
  });
  vm.runInContext(RU_DICT_SRC, ctx);
  vm.runInContext(TS_SRC, ctx);
  vm.runInContext(KANBAN_SRC, ctx);
  const ru = ctx.window.__I18N_DICT_RU;
  const tr = (k, f) => (typeof ru[k] === 'string' ? ru[k] : (f === undefined ? k : f));
  const ok = await w.TrackerKanban.moveRow({
    row: { num: 3, status: 'Evaluated' },
    to: 'aplicado',
    post: async () => ({ ok: true }),
    t: tr,
    aliases: { aplicado: 'Applied' },
  });
  assert.equal(ok, true);
  assert.equal(toasts.length, 1);
  assert.ok(toasts[0].msg.includes('Отправлена'), `toast localizes the folded target: ${toasts[0].msg}`);
  assert.ok(!toasts[0].msg.includes('aplicado'), 'raw alias target is not shown in the toast');
});

// ── stats.js — Funnel & velocity table status hops ───────────────────────────

function clone(v) { return JSON.parse(JSON.stringify(v)); }

async function renderStatsFunnelTab({ funnel, stages, stagesError = false }) {
  const doc = {
    createElement: (tag) => makeElement(tag),
    createElementNS: (ns, tag) => makeElement(tag, ns),
  };
  const registered = {};
  const calls = [];
  let ruDict = null;
  const sandbox = {
    document: doc,
    console,
    Intl,
    Router: { register: (id, fn) => { registered[id] = fn; }, go() {} },
    API: {
      get: async (url) => {
        calls.push(url);
        if (url === '/api/stats/funnel') return clone(funnel);
        if (url === '/api/tracker/stages') {
          if (stagesError) throw new Error('stages unavailable');
          return clone(stages);
        }
        return {};
      },
    },
    UI: { el: uiEl(doc) },
    I18n: {
      t: (k, f) => (ruDict && typeof ruDict[k] === 'string' ? ruDict[k] : (f === undefined ? k : f)),
      getLang: () => 'ru',
    },
    setTimeout,
    clearTimeout,
  };
  const ctx = vm.createContext(sandbox);
  vm.runInContext('var window = globalThis;', ctx);
  vm.runInContext(RU_DICT_SRC, ctx);
  ruDict = ctx.window.__I18N_DICT_RU;
  vm.runInContext(TS_SRC, ctx);
  vm.runInContext(STATS_SRC, ctx);
  assert.ok(registered.stats, 'stats route registered');
  const root = await registered.stats();
  calls.length = 0;
  let funnelBtn = null;
  walk(root, (el) => {
    if (el.tagName === 'BUTTON' && textOf(el).includes('Воронка и скорость')) funnelBtn = el;
  });
  assert.ok(funnelBtn, 'Funnel & velocity tab button exists');
  const pending = [];
  for (const fn of funnelBtn.listeners.click || []) pending.push(fn({ currentTarget: funnelBtn, preventDefault() {} }));
  await Promise.all(pending);
  return { root, calls };
}

test('stats Funnel & velocity table fetches stage aliases and folds hop statuses', async () => {
  const { root, calls } = await renderStatsFunnelTab({
    funnel: {
      available: true,
      velocity: {
        appliedToResponded: { from: 'aplicado', to: 'Interview', median: 5, p75: 9, n: 2, censored: 1 },
      },
    },
    stages: { aliases: { aplicado: 'Applied' } },
  });
  const text = textOf(root);
  assert.ok(calls.includes('/api/stats/funnel'), 'funnel relay is fetched');
  assert.ok(calls.includes('/api/tracker/stages'), 'alias map is fetched in parallel');
  assert.ok(text.includes('Отправлена → Собеседование'), 'hop statuses fold and localize');
  assert.ok(!text.includes('aplicado'), 'raw alias hop is not shown');
});

test('stats Funnel & velocity table stays fail-soft when the stages fetch fails', async () => {
  const { root } = await renderStatsFunnelTab({
    funnel: {
      available: true,
      velocity: {
        appliedToResponded: { from: 'Applied', to: 'Responded', median: 3, p75: 6, n: 1, censored: 0 },
      },
    },
    stages: {},
    stagesError: true,
  });
  const text = textOf(root);
  assert.ok(text.includes('Отправлена → Получен ответ'), 'canonical statuses still localize without the alias map');
});
