/**
 * CAR-380 — ScanResults consumes the server-paged shape
 * ({mode:'page', rows, total, page, size, aggregates, summary}) while the
 * legacy {en,ru} snapshot path keeps working (covered by the existing
 * scan-results-state / car115 suites).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function matchesSel(node, sel) {
  const parts = sel.split('.');
  const tag = (parts[0] || '').toLowerCase();
  if (tag && String(node.tag).toLowerCase() !== tag) return false;
  return parts.slice(1).every((cls) => String(node.className || '').split(/\s+/).includes(cls));
}
function walk(node, fn) {
  fn(node);
  for (const ch of node.children) if (typeof ch !== 'string') walk(ch, fn);
}
function makeEl() {
  return (tag, attrs, children) => {
    const node = {
      tag, attrs: {}, children: [], style: {}, value: '', checked: false,
      className: '', open: false, scrollTop: 0, scrollHeight: 0, dataset: {},
      _listeners: {},
      get classList() {
        const self = this;
        return {
          contains: (c) => String(self.className).split(/\s+/).includes(c),
          add: (c) => { if (!self.classList.contains(c)) self.className = (self.className + ' ' + c).trim(); },
          remove: (c) => { self.className = String(self.className).split(/\s+/).filter((x) => x !== c).join(' '); },
        };
      },
      appendChild(ch) {
        if (ch == null || ch === false) return;
        this.children.push(typeof ch === 'string' ? ch : ch);
        if (ch && typeof ch === 'object') ch.parentNode = this;
      },
      removeChild(ch) {
        const i = this.children.indexOf(ch);
        if (i >= 0) this.children.splice(i, 1);
      },
      setAttribute(k, v) {
        this.attrs[k] = String(v);
        if (k === 'class') this.className = String(v);
        if (k === 'value') this.value = String(v);
      },
      getAttribute(k) { return (k in this.attrs) ? this.attrs[k] : null; },
      focus() {},
      click() { if (this._listeners.click) this._listeners.click(); },
      contains() { return false; },
      querySelector(sel) { return this.querySelectorAll(sel)[0] || null; },
      querySelectorAll(sel) {
        const out = [];
        walk(this, (n) => { if (n !== this && matchesSel(n, sel)) out.push(n); });
        return out;
      },
      get childNodes() { return this.children; },
      get lastChild() { return this.children[this.children.length - 1] || null; },
      get options() { return this.children; },
      get textContent() {
        return this.children.map((ch) => (typeof ch === 'string' ? ch : ch.textContent)).join('');
      },
      set textContent(v) { this.children.length = 0; if (v) this.children.push(String(v)); },
      set innerHTML(_v) { this.children.length = 0; },
    };
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === 'className') node.className = v;
      else if (k === 'style') Object.assign(node.style, v);
      else if (k.startsWith('on') && typeof v === 'function') node._listeners[k.slice(2).toLowerCase()] = v;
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

function boot(pagedResult) {
  globalThis.document = { activeElement: null };
  const w = { UI: { el: makeEl() }, Skills: null };
  new Function('window', readFileSync(resolve(ROOT, 'public/js/lib/skills.js'), 'utf8'))(w);
  new Function('window', readFileSync(resolve(ROOT, 'public/js/lib/job-facets.js'), 'utf8'))(w);
  new Function('window', readFileSync(resolve(ROOT, 'public/js/lib/scan-results.js'), 'utf8'))(w);
  w.Countries = {
    countriesIn: () => { throw new Error('paged mode must use server aggregates, not recompute countries'); },
    rowInCountry: () => { throw new Error('paged mode must not filter rows client-side'); },
  };
  w.ScanPrefs = { listFavorites: () => [], isFavorite: () => false, toggleFavorite() {} };
  w.I18n = { getLang: () => 'en' };
  globalThis.I18n = w.I18n;
  const el = w.UI.el;
  const input = (v = '') => { const n = el('input'); n.value = v; return n; };
  const select = (v = '') => { const n = el('select'); n.value = v; n.appendChild(el('option', { value: '' }, 'All')); return n; };
  const pagerCalls = [];
  const pager = {
    page: 0, pageSize: 50,
    reset() { this.page = 0; },
    slice() { throw new Error('paged mode must not slice server rows locally'); },
    controls(visible, total) { pagerCalls.push([visible, total]); return el('div', { className: 'paginator' }, ''); },
  };
  const resultsEl = el('div', { id: 'results' });
  let queryCalls = 0;
  const ctx = {
    t: (k, f) => f ?? ({ 'scan.noResults': 'No results', 'track.noMatch': 'No matches' }[k] ?? k),
    resultsEl, pager,
    filterScope: select(''), filterText: input(''), filterExclude: input(''), filterRemote: select(''),
    filterSource: select(''), filterCountry: select(''), filterSeniority: select(''), filterAge: input(''),
    favOnly: input(''), filterSalaryMin: input(''), filterSalaryMax: input(''), filterSalaryAny: input(''),
    activeTech: new Set(), activeLevel: new Set(), activeDynamic: new Set(),
    twoPagerData: null,
    onPagedQuery: () => { queryCalls++; },
    getLastResults: () => pagedResult,
  };
  const SR = w.ScanResults.create(ctx);
  return { SR, ctx, resultsEl, pagerCalls, el, w, queryCalls: () => queryCalls };
}

const PAGED = {
  mode: 'page', page: 0, size: 1, pages: 2, total: 2, returned: 1, scope: 'all',
  rows: [{
    title: 'Senior Backend Engineer', company: 'Acme', location: 'Berlin, Germany', url: 'https://x/1',
    salary: '90000 EUR', source: 'greenhouse', date: '2026-10-08', _fresh: true,
  }],
  aggregates: {
    total: 3,
    countries: [{ code: 'de', name: 'Germany', flag: 'DE', count: 2 }],
    seniority: { counts: { senior: 1 }, order: ['lead', 'staff', 'senior', 'mid', 'junior', 'intern'] },
    facets: { tech: { Backend: 1 }, level: { Senior: 1 } },
    keywords: [['Backend', 2]],
    sources: { greenhouse: 2, lever: 1 },
  },
  summary: {
    en: { kind: 'en', when: '2026-10-08T10:00:00Z', fresh: 2, filtered: 3 },
    ru: null,
  },
};

test('paged response: renders server rows, aggregates, summary and total', () => {
  const env = boot(PAGED);
  env.SR.render();
  assert.equal(env.queryCalls(), 1, 'render asks the view to sync the server query');
  // paged rows render straight from the server page; no local filter except
  // the same live predicate (empty here) so the page shows as served.
  const rows = env.resultsEl.querySelectorAll('tr.scan-row');
  assert.equal(rows.length, 1);
  assert.match(rows[0].textContent, /Senior Backend Engineer/);
  // paginator receives server total (2), not local row count (1)
  assert.deepEqual(env.pagerCalls.at(-1), [1, 2]);
  // summary uses summary.fresh/filtered counts, not rows.length
  const text = env.resultsEl.textContent;
  assert.match(text, /2 new \/ 3 matching/);
  // country + seniority selects come from aggregates
  const countryOpts = env.ctx.filterCountry.children.map((n) => n.textContent);
  assert.ok(countryOpts.some((s) => /Germany \(2\)/.test(s)), 'country option from aggregates: ' + countryOpts.join('|'));
  const senOpts = env.ctx.filterSeniority.children.map((n) => n.textContent);
  assert.ok(senOpts.some((s) => /Senior \(1\)/.test(s)), 'seniority option from aggregates: ' + senOpts.join('|'));
  // facet chips use aggregate counts (Backend tech chip + dynamic keyword chip)
  const chips = env.resultsEl.querySelectorAll('.chip').map((n) => n.textContent);
  assert.ok(chips.some((s) => /Backend\s*1/.test(s)), 'tech facet chip: ' + chips.join('|'));
  assert.ok(chips.some((s) => /Backend\s*2/.test(s)), 'dynamic keyword chip: ' + chips.join('|'));
  assert.equal(env.SR.getRows().length, 1, 'getRows reads the paged rows');
});

test('paged response: zero filtered rows with a non-empty corpus shows the no-match state, not empty scan', () => {
  const env = boot({ ...PAGED, rows: [], total: 0, pages: 1, aggregates: { ...PAGED.aggregates, total: 3 } });
  env.SR.render();
  assert.match(env.resultsEl.textContent, /No matches/);
  assert.doesNotMatch(env.resultsEl.textContent, /No results/);
});
