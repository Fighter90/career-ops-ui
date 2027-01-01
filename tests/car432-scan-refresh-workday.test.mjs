/**
 * CAR-432 — #/scan refresh must not re-fetch the full /api/scan-results
 * snapshot just to render the Workday-fallback chip.
 *
 * After CAR-380, refreshResults() asks for one server-filtered/sorted/paged
 * slice (buildScanQuery always sends page+size) and dispatches 'scan:refresh'.
 * The chip listener used to call API.get('/api/scan-results') on every tick,
 * which fetched the whole multi-MB snapshot again on every filter/sort/page
 * change (and on mount), defeating the CAR-380 payload reduction.
 *
 * The paged response already carries workdayFallback (server/lib/routes/
 * scan.mjs), so the chip reads it from the latest results. Only a loaded
 * older/non-paged response that truly lacks the field falls back to one bare
 * full fetch.
 *
 * Behavioural: runs the REAL refreshResults() slice from views/scan.js wired
 * to the REAL createScanCompaniesPanel() factory from views/scan/runner.js.
 */
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const priorGlobalAPI = globalThis.API;
after(() => {
  if (priorGlobalAPI === undefined) delete globalThis.API;
  else globalThis.API = priorGlobalAPI;
});

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SCAN = readFileSync(resolve(ROOT, 'public/js/views/scan.js'), 'utf8');
const RUNNER = readFileSync(resolve(ROOT, 'public/js/views/scan/runner.js'), 'utf8');

// ── real refreshResults() slice (same anchors as scan-view-lifecycle) ───────
const RR_START = SCAN.indexOf('async function refreshResults');
const RR_END = SCAN.indexOf('// v1.30.0', RR_START);
assert.ok(RR_START >= 0 && RR_END > RR_START, 'refreshResults slice bounds');
const REFRESH_SLICE = SCAN.slice(RR_START, RR_END);

// ── minimal DOM (same shape as car115-scan-v2.test.mjs) ─────────────────────
function makeEl() {
  return (tag, attrs, children) => {
    const node = {
      tag, attrs: {}, children: [], style: {}, dataset: {}, className: '', _listeners: {},
      appendChild(ch) {
        if (ch == null || ch === false) return;
        this.children.push(ch);
      },
      removeChild(ch) {
        const i = this.children.indexOf(ch);
        if (i >= 0) this.children.splice(i, 1);
      },
      addEventListener(type, fn) {
        this._listeners[type] = this._listeners[type] || [];
        this._listeners[type].push(fn);
      },
      removeEventListener(type, fn) {
        const ls = this._listeners[type] || [];
        const i = ls.indexOf(fn);
        if (i >= 0) ls.splice(i, 1);
      },
      setAttribute(k, v) {
        this.attrs[k] = String(v);
        if (k === 'class') this.className = String(v);
        if (k === 'value') this.value = String(v);
      },
      getAttribute(k) { return (k in this.attrs) ? this.attrs[k] : null; },
      get lastChild() { return this.children[this.children.length - 1] || null; },
      get options() { return this.children; },
      querySelectorAll() { return []; },
      querySelector() { return null; },
      get textContent() {
        return this.children.map((ch) => (typeof ch === 'string' ? ch : ch.textContent)).join('');
      },
      set textContent(v) { this.children.length = 0; if (v) this.children.push(String(v)); },
      set innerHTML(_v) { this.children.length = 0; },
    };
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === 'className') node.className = v;
      else if (k === 'style') Object.assign(node.style, v);
      else if (k === 'value') node.value = v;
      else if (v !== false && v != null) node.setAttribute(k, v);
    }
    if (children != null) {
      for (const ch of [].concat(children)) {
        if (ch == null || ch === false) continue;
        node.appendChild(typeof ch === 'string' ? ch : ch);
      }
    }
    return node;
  };
}

class FakeCustomEvent {
  constructor(type, opts = {}) {
    this.type = type;
    this.detail = opts && opts.detail;
  }
}

function bootHarness(handler) {
  const calls = [];
  const api = {
    get(url) {
      calls.push(url);
      return Promise.resolve(handler(url, calls));
    },
  };

  // Fake document.body with the same body-level event bus scan.js uses.
  const listeners = new Set();
  const document = {
    body: {
      addEventListener(type, fn) { if (type === 'scan:refresh') listeners.add(fn); },
      removeEventListener(type, fn) { if (type === 'scan:refresh') listeners.delete(fn); },
      dispatchEvent(ev) {
        for (const fn of [...listeners]) fn(ev);
        return true;
      },
    },
  };

  const el = makeEl();
  const context = {
    window: { Countries: { resetCache() {} } },
    Countries: { resetCache() {} },
    API: api,
    document,
    CustomEvent: FakeCustomEvent,
    pager: { page: 0, pageSize: 50, setPage(n) { this.page = n; } },
    resultsEl: el('div', { id: 'scan-results' }),
    c: el,
    t: (k, f) => (f == null ? k : f),
    SR: { render() {} },
    setImmediate,
  };
  vm.createContext(context);
  vm.runInContext(`
    let lastResults = { en: null, ru: null };
    let refreshSeq = 0;
    let resultsEverLoaded = false;
    let lastLoadedQuery = null;
    let inFlightQuery = null;
    let inFlightPromise = null;
    let suppressQueryAutoFetch = false;
    let currentQuery = 'page=1&size=50&lang=en';
    function buildScanQuery() { return currentQuery; }
    function setQuery(q) { currentQuery = q; }
    function getLastResults() { return lastResults; }
  `, context);
  vm.runInContext(REFRESH_SLICE, context);

  // Load the real companies panel factory from views/scan/runner.js.
  globalThis.API = api; // runner.js reads the bare browser global (as in car115-scan-v2)
  const runnerWindow = { UI: { el, toast() {} } };
  new Function('window', RUNNER)(runnerWindow); // eslint-disable-line no-new-func
  const panel = runnerWindow.createScanCompaniesPanel({
    c: el,
    t: (k, f) => (f == null ? k : f),
    companies: [{ name: 'Acme' }],
    apiCompanies: [{ name: 'Acme' }],
    SR: { getRows: () => [] },
    getLastResults: context.getLastResults,
    addRefreshListener() {},
    onFilterByName() {},
  });

  // scan.js wiring: addScanRefreshListener(refreshWorkdayChip).
  document.body.addEventListener('scan:refresh', () => panel.refreshWorkdayChip());

  return { context, panel, calls, chip: panel.el.children[0], document };
}

const flush = () => new Promise((r) => setImmediate(r));

const FALLBACK = {
  apiUrl: 'https://acme.wd1.myworkdayjobs.com/wday/cxs/acme/acme/jobs',
  reason: 'CAPTCHA',
  at: '2026-12-28T10:00:00.000Z',
};

const pagedResponse = (workdayFallback) => ({
  mode: 'page', page: 1, size: 50, pages: 1, total: 0, returned: 0,
  rows: [], aggregates: { total: 0 }, summary: {},
  workdayFallback,
});

// ── static wiring ───────────────────────────────────────────────────────────

test('CAR-432 (static): scan.js hands the latest results payload to the companies panel', () => {
  assert.ok(/window\.createScanCompaniesPanel\(\{[\s\S]*?getLastResults:\s*\(\)\s*=>\s*lastResults/.test(SCAN),
    'createScanCompaniesPanel must receive the latest results via getLastResults');
});

// ── behavioural ─────────────────────────────────────────────────────────────

test('CAR-432: paged filter/sort/page refreshes use workdayFallback from the paged response — no bare full fetch', async () => {
  const queue = [
    pagedResponse(FALLBACK),
    pagedResponse(null),
    pagedResponse({ ...FALLBACK, reason: 'HTTP 429' }),
  ];
  const env = bootHarness((url) => {
    if (url === '/api/scan-results') return { en: {}, ru: {}, workdayFallback: FALLBACK };
    if (url.startsWith('/api/scan-results?')) return queue.shift();
    return {};
  });

  // Initial mount: panel refresh must not fire a bare snapshot request.
  await flush();
  assert.equal(env.calls.filter((u) => u === '/api/scan-results').length, 0,
    'panel mount must not fetch the bare full snapshot: ' + env.calls.join(', '));
  assert.equal(env.chip.style.display, 'none', 'chip starts hidden while results are loading');

  // First paged load (the view's initial refreshResults()).
  await env.context.refreshResults();
  assert.deepEqual(env.calls, ['/api/scan-results?page=1&size=50&lang=en']);
  assert.equal(env.chip.style.display, '', 'chip shown from the paged response');
  assert.match(env.chip.textContent, /acme/);
  assert.match(env.chip.textContent, /CAPTCHA/);

  // Filter change → another paged refresh.
  env.context.setQuery('page=1&size=50&q=engineer&lang=en');
  await env.context.refreshResults();
  assert.equal(env.chip.style.display, 'none', 'null workdayFallback hides the chip');
  assert.ok(env.calls.every((u) => u !== '/api/scan-results'),
    'no bare full /api/scan-results fetch on filter refresh: ' + env.calls.join(', '));
  assert.deepEqual(env.calls, [
    '/api/scan-results?page=1&size=50&lang=en',
    '/api/scan-results?page=1&size=50&q=engineer&lang=en',
  ]);

  // Page change → paged refresh again.
  env.context.setQuery('page=2&size=50&q=engineer&lang=en');
  await env.context.refreshResults();
  assert.equal(env.chip.style.display, '', 'chip updates from the new paged response');
  assert.match(env.chip.textContent, /HTTP 429/);
  assert.ok(!env.calls.includes('/api/scan-results'),
    'no bare full /api/scan-results fetch across the whole paged session: ' + env.calls.join(', '));
});

test('CAR-432: non-paged legacy response that truly lacks workdayFallback fetches the full snapshot once', async () => {
  const legacy = {
    en: { kind: 'en', when: '', fresh: [], filtered: [] },
    ru: { kind: 'ru', when: '', fresh: [], filtered: [] },
  };
  const env = bootHarness((url) => {
    if (url === '/api/scan-results') return { workdayFallback: FALLBACK };
    if (url.startsWith('/api/scan-results?')) return legacy;
    return {};
  });

  await env.context.refreshResults();
  await flush();
  await flush();

  const bare = () => env.calls.filter((u) => u === '/api/scan-results');
  assert.equal(bare().length, 1, 'exactly one compatibility full fetch after a legacy response');
  assert.equal(env.chip.style.display, '', 'chip rendered from the fallback snapshot');
  assert.match(env.chip.textContent, /acme/);
  assert.match(env.chip.textContent, /CAPTCHA/);

  // A later filter refresh with the same legacy shape must not re-fetch.
  env.context.setQuery('page=1&size=50&q=engineer&lang=en');
  await env.context.refreshResults();
  await flush();
  assert.equal(bare().length, 1, 'full fetch is a one-time fallback, not per refresh');
  assert.equal(env.chip.style.display, '', 'chip stays rendered');
});

test('CAR-432: non-paged response carrying workdayFallback is honoured without any bare fetch', async () => {
  const snapshot = {
    en: { kind: 'en', when: '', fresh: [], filtered: [] },
    ru: { kind: 'ru', when: '', fresh: [], filtered: [] },
    workdayFallback: FALLBACK,
  };
  const env = bootHarness((url) => (url.startsWith('/api/scan-results?') ? snapshot : {}));

  await env.context.refreshResults();
  await flush();

  assert.ok(env.calls.every((u) => u !== '/api/scan-results'),
    'an older/non-paged response that carries workdayFallback needs no second fetch: ' + env.calls.join(', '));
  assert.equal(env.chip.style.display, '', 'chip rendered from the snapshot response');
  assert.match(env.chip.textContent, /acme/);
});
