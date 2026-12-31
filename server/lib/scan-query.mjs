/**
 * scan-query.mjs — server-side filter / sort / page / aggregate for
 * GET /api/scan-results (CAR-380).
 *
 * The #/scan table and #/map used to download the whole 2.8–3.4 MB snapshot
 * on every mount and filter it client-side. This module moves the SAME
 * semantics server-side (title/company/location text OR, exclusions, work
 * type, source, country, seniority, age, salary, skill facets, dynamic
 * keywords, favorites, user sort, boost-first order) so the SPA fetches one
 * page plus a small aggregate block.
 *
 * Single source of truth for the browser helpers: countries.js, skills.js and
 * job-facets.js are classic scripts that attach to `window` (or globalThis in
 * Node), so importing them here gives the server the exact same detectors the
 * client used before — no regex/data drift between the two sides.
 */
import '../../public/js/lib/countries.js';
import '../../public/js/lib/skills.js';
import '../../public/js/lib/job-facets.js';

const rootObj = (typeof globalThis.window !== 'undefined' && globalThis.window && globalThis.window.Countries)
  ? globalThis.window
  : globalThis;
const Countries = rootObj.Countries || globalThis.Countries;
const Skills = rootObj.Skills || globalThis.Skills;
const JobFacets = rootObj.JobFacets || globalThis.JobFacets;

/** Default page size for the paged mode. */
export const SCAN_PAGE_SIZE = 50;
export const SCAN_MAX_PAGE_SIZE = 500;

const qstr = (v) => (Array.isArray(v) ? String(v[0] ?? '') : (v == null ? '' : String(v)));
const csv = (v) => qstr(v).split(',').map((s) => s.trim()).filter(Boolean);
const asList = (v) => (Array.isArray(v) ? v : (v == null ? [] : [v]));

/** Normalize the query-string surface of the paged/aggregate modes. */
export function parseScanQuery(query = {}, now = Date.now()) {
  const get = (k) => qstr(query[k]);
  const scope = (get('scope').toLowerCase() === 'fresh' || get('set').toLowerCase() === 'fresh') ? 'fresh' : 'all';
  const region = get('region').toLowerCase();
  const regions = (region === 'en' || region === 'ru') ? [region] : ['en', 'ru'];
  const type = get('type').toLowerCase();
  const favOnlyRaw = get('fav').toLowerCase();
  const favOnly = favOnlyRaw === '1' || favOnlyRaw === 'true' || get('favOnly') === '1';
  const favUrls = new Set();
  for (const val of [...asList(query.favUrl), ...asList(query.favUrls)]) {
    const s = String(val);
    if (s) favUrls.add(s);
  }
  const pageRaw = parseInt(get('page'), 10);
  const sizeRaw = parseInt(get('size') || get('pageSize'), 10);
  return {
    scope,
    regions,
    q: get('q').trim(),
    exclude: get('ex'),
    type,
    source: get('src'),
    country: get('cc').toLowerCase(),
    seniority: get('sen').toLowerCase(),
    ageDays: (() => { const n = parseInt(get('age'), 10); return Number.isFinite(n) && n > 0 ? n : null; })(),
    salaryMin: parseInt(get('smin'), 10),
    salaryMax: parseInt(get('smax'), 10),
    salaryAny: get('nsal') === '1' || get('nsal') === 'true',
    tech: csv(get('tech')),
    level: csv(get('lvl')),
    dynamic: csv(get('kw')),
    favOnly,
    favUrls,
    sort: ['title', 'seniority', 'salary', 'date'].includes(get('sort')) ? get('sort') : null,
    dir: get('dir').toLowerCase() === 'asc' ? 'asc' : 'desc',
    page: Number.isFinite(pageRaw) && pageRaw >= 1 ? pageRaw : 1,
    size: Number.isFinite(sizeRaw) ? Math.min(SCAN_MAX_PAGE_SIZE, Math.max(1, sizeRaw)) : SCAN_PAGE_SIZE,
    lang: get('lang').toLowerCase(),
    now,
  };
}

/** Collect `{ r, region }` entries for the requested scope/regions. */
export function collectScanEntries(snapshot, { scope = 'all', regions = ['en', 'ru'] } = {}) {
  const entries = [];
  for (const region of regions) {
    const reg = snapshot && snapshot[region];
    if (!reg || typeof reg !== 'object') continue;
    const list = scope === 'fresh' ? reg.fresh : (reg.filtered || reg.fresh);
    for (const job of (Array.isArray(list) ? list : [])) {
      if (job && typeof job === 'object') entries.push({ r: job, region });
    }
  }
  return entries;
}

// Same matcher the SPA's render() used (CAR-115 semantics), compiled once
// per request. Mirrors public/js/lib/scan-results.js / scan.js field by field.
function makeMatcher(f, now) {
  const qTokens = f.q ? f.q.toLowerCase().split(',').map((s) => s.trim()).filter(Boolean) : [];
  const qTerms = qTokens.filter((s) => !s.startsWith('-'));
  const inlineEx = qTokens.filter((s) => s.startsWith('-')).map((s) => s.slice(1)).filter(Boolean);
  const exTerms = f.exclude.toLowerCase().split(',').map((s) => s.trim()).filter(Boolean).concat(inlineEx);
  const ageCutoff = f.ageDays ? now - f.ageDays * 86400000 : null;
  const tech = new Set(f.tech);
  const level = new Set(f.level);
  const dynamic = f.dynamic;
  return (r) => {
    const hay = (r.company + ' ' + r.title + ' ' + (r.location || '')).toLowerCase();
    if (qTerms.length && !qTerms.some((term) => hay.includes(term))) return false;
    if (exTerms.length && exTerms.some((term) => hay.includes(term))) return false;
    if (f.type === 'remote' && !r.isRemote) return false;
    if (f.type === 'hybrid' && !/hybrid/i.test(r.workplaceType || '')) return false;
    if (f.type === 'onsite' && (r.isRemote || /remote|hybrid/i.test(r.workplaceType || ''))) return false;
    if (f.type === 'reloc' && !r.relocates) return false;
    if (f.source && r.source !== f.source) return false;
    if (f.country && !Countries.rowInCountry(r, f.country)) return false;
    if (f.seniority && JobFacets.seniorityFromTitle(r.title) !== f.seniority) return false;
    if (ageCutoff !== null && r.date) {
      const t0 = Date.parse(r.date);
      if (Number.isFinite(t0) && t0 < ageCutoff) return false;
    }
    if (f.salaryAny) {
      const hasPay = !!Skills.parseSalaryRange(r && r.salary);
      if (hasPay && !Skills.salaryInRange(r, f.salaryMin, f.salaryMax)) return false;
    } else if (!Skills.salaryInRange(r, f.salaryMin, f.salaryMax)) return false;
    if ((tech.size || level.size) && !Skills.rowMatches(r, tech, level)) return false;
    if (dynamic.length) {
      let any = false;
      for (const k of dynamic) if (Skills.rowHasKeyword(r, k)) { any = true; break; }
      if (!any) return false;
    }
    if (f.favOnly && !f.favUrls.has(r.url)) return false;
    return true;
  };
}

const SEN_ORDER = (JobFacets && Array.isArray(JobFacets.SENIORITY_ORDER))
  ? JobFacets.SENIORITY_ORDER
  : ['lead', 'staff', 'senior', 'mid', 'junior', 'intern'];

function sortValue(r, key) {
  if (key === 'salary') {
    const pr = Skills.parseSalaryRange(r && r.salary);
    return pr ? pr.min : -1;
  }
  if (key === 'seniority') {
    const s = r && r.title ? JobFacets.seniorityFromTitle(r.title) : null;
    const i = s ? SEN_ORDER.indexOf(s) : SEN_ORDER.length;
    return SEN_ORDER.length - i;
  }
  if (key === 'date') {
    const d = Date.parse(r && r.date);
    return Number.isFinite(d) ? d : 0;
  }
  return String((r && r.title) || '').toLowerCase();
}

function sortEntries(entries, sort, dir) {
  const boosted = (a, b) => {
    const ab = a.r && a.r._boosted ? 1 : 0;
    const bb = b.r && b.r._boosted ? 1 : 0;
    return bb - ab;
  };
  const sorted = entries.slice().sort(boosted);
  if (!sort) return sorted;
  const d = dir === 'asc' ? 1 : -1;
  return sorted.sort((a, b) => {
    const av = sortValue(a.r, sort);
    const bv = sortValue(b.r, sort);
    if (av < bv) return -1 * d;
    if (av > bv) return 1 * d;
    return 0;
  });
}

/** Small aggregate block the #/scan filter chips/summary read. */
export function buildScanAggregates(scopeRows, lang = '') {
  const seniorityCounts = {};
  const sources = {};
  for (const r of scopeRows) {
    const s = JobFacets.seniorityFromTitle(r && r.title);
    if (s) seniorityCounts[s] = (seniorityCounts[s] || 0) + 1;
    if (r && r.source) sources[r.source] = (sources[r.source] || 0) + 1;
  }
  return {
    total: scopeRows.length,
    countries: Countries.countriesIn(scopeRows),
    seniority: { counts: seniorityCounts, order: SEN_ORDER.slice() },
    facets: Skills.computeFacets(scopeRows),
    keywords: Skills.extractDynamicKeywords(scopeRows, { limit: 20, script: lang === 'ru' ? 'all' : 'latin' }),
    sources,
  };
}

/** Per-region summary counts (fresh/filtered sizes + timestamps). */
export function buildScanSummary(snapshot) {
  const out = {};
  for (const region of ['en', 'ru']) {
    const reg = snapshot && snapshot[region];
    if (!reg || typeof reg !== 'object') { out[region] = null; continue; }
    out[region] = {
      kind: reg.kind || region,
      when: reg.when || null,
      fresh: Array.isArray(reg.fresh) ? reg.fresh.length : 0,
      filtered: Array.isArray(reg.filtered) ? reg.filtered.length : 0,
    };
  }
  return out;
}

function freshUrlSet(snapshot) {
  const set = new Set();
  for (const region of ['en', 'ru']) {
    const fresh = snapshot && snapshot[region] && snapshot[region].fresh;
    if (!Array.isArray(fresh)) continue;
    for (const r of fresh) if (r && r.url) set.add(r.url);
  }
  return set;
}

// The aggregate block depends only on (snapshot object, scope, regions, lang)
// — not on the active filters/page — so cache it per served snapshot: page
// and filter clicks reuse the same facets instead of recomputing over 3k rows.
const aggregatesCache = new WeakMap();
function cachedAggregates(snapshot, scope, regions, lang) {
  if (!snapshot || typeof snapshot !== 'object') return buildScanAggregates([], lang);
  const key = `${scope}|${regions.join(',')}|${lang}`;
  let byKey = aggregatesCache.get(snapshot);
  if (!byKey) { byKey = new Map(); aggregatesCache.set(snapshot, byKey); }
  if (byKey.has(key)) return byKey.get(key);
  const rows = collectScanEntries(snapshot, { scope, regions }).map((e) => e.r);
  const agg = buildScanAggregates(rows, lang);
  byKey.set(key, agg);
  return agg;
}

/**
 * Paged/filtered response for the SPA (#/scan).
 * Query: page, size, scope, q, ex, type, src, cc, sen, age, smin, smax, nsal,
 * tech, lvl, kw, fav=1 + repeated favUrl, sort, dir, lang, region.
 */
export function buildPagedScanResults(snapshot, query = {}, opts = {}) {
  const now = Number.isFinite(opts.now) ? opts.now : Date.now();
  const filters = parseScanQuery(query, now);
  const entries = collectScanEntries(snapshot, { scope: filters.scope, regions: filters.regions });
  const aggregates = cachedAggregates(snapshot, filters.scope, filters.regions, filters.lang);
  const match = makeMatcher(filters, now);
  const matched = entries.filter((e) => match(e.r));
  const sortedAll = sortEntries(matched, filters.sort, filters.dir);
  const total = sortedAll.length;
  const pages = Math.max(1, Math.ceil(total / filters.size));
  const page = Math.min(Math.max(1, filters.page), pages);
  const fresh = freshUrlSet(snapshot);
  const rows = sortedAll.slice((page - 1) * filters.size, page * filters.size).map(({ r, region }) => {
    const out = { ...r, region };
    if (r.url && fresh.has(r.url)) out._fresh = true;
    return out;
  });
  return {
    mode: 'page',
    page,
    size: filters.size,
    pageSize: filters.size,
    pages,
    total,
    returned: rows.length,
    hasMore: page < pages,
    scope: filters.scope,
    rows,
    aggregates,
    summary: buildScanSummary(snapshot),
  };
}

/** Standalone aggregates endpoint payload (filter chips without any rows). */
export function buildScanAggregatesResult(snapshot, query = {}) {
  const filters = parseScanQuery(query);
  return {
    mode: 'aggregates',
    scope: filters.scope,
    lang: filters.lang,
    aggregates: cachedAggregates(snapshot, filters.scope, filters.regions, filters.lang),
    summary: buildScanSummary(snapshot),
  };
}

// Fields #/map and #/stats actually read — no description/snippet bodies.
const LITE_FIELDS = [
  'title', 'company', 'location', 'url', 'salary', 'source', 'date',
  'workplaceType', 'isRemote', 'relocates', 'fit',
];
function liteRow(r) {
  const out = {};
  for (const k of LITE_FIELDS) if (r && r[k] !== undefined) out[k] = r[k];
  return out;
}

/** Lightweight snapshot for #/map and #/stats: same region keys, no bodies. */
export function buildLiteScanResults(snapshot) {
  const out = { view: 'lite' };
  for (const region of ['en', 'ru']) {
    const reg = snapshot && snapshot[region];
    if (!reg || typeof reg !== 'object') { out[region] = null; continue; }
    const list = Array.isArray(reg.filtered) ? reg.filtered : (Array.isArray(reg.fresh) ? reg.fresh : []);
    out[region] = {
      kind: reg.kind || region,
      when: reg.when || null,
      filtered: list.map(liteRow),
    };
  }
  return out;
}

export { LITE_FIELDS };
