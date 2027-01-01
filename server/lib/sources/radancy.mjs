// @ts-check
/**
 * Radancy (TalentBrew) source — the career sites Radancy hosts for large
 * employers (careers.munichre.com and its ERGO brands, plus many others). The
 * search-results page is SERVER-rendered and paginates over bare HTTP:
 *
 *   GET {origin}/{lang}/search-jobs?p={N}      # 1-based; past-the-end → empty
 *
 * Each posting is one <li class="search-results-list__item …"> holding:
 *   <a class="search-results-list__job-link …" href="/{lang}/job/{city}/{slug}/{cat}/{id}"
 *      data-job-id="{id}">{Title}</a>
 *   <li class="…__job-info--location"><i></i><span>{City, Country}</span></li>
 * The generic `search-results-list__` class prefix is the stable TalentBrew
 * markup (a second, module-numbered `job-list-NN-list__` prefix rides
 * alongside it and varies per site) — we anchor on the generic one.
 *
 * Implements the web-ui source
 * contract (rich job objects + `meta`). The list carries no posting date, so
 * `date` is always ''. Branded hosts carry no stable Radancy token, so there
 * is NO host regex / auto-detection — tenants are wired with an explicit
 * `provider: radancy` and a search-jobs `api:`/careers_url; the endpoint is
 * then pinned to the tenant host the adapter derived from the entry (same
 * model as successfactors), enforced HTTPS + `redirect:'error'` and a
 * /search-jobs path shape via assertRadancyUrl. Safety caps: MAX_PAGES=200,
 * DEFAULT_MAX_JOBS=2000 (overridable per-entry via
 * `max_pages` / `max_jobs`).
 *
 * Two markup generations, two transports:
 *   (a) MODERN markup — <li class="search-results-list__item"> with a
 *       `search-results-list__job-link` anchor. Parsed by parseModernResults().
 *   (b) LEGACY markup — a bare <li> holding the anchor itself, no list-item
 *       class to split on (careers.unitedhealthgroup.com, kaiserpermanentejobs.org).
 *       Parsed by parseLegacyResults(); parseResults() tries modern first, then
 *       falls back to legacy. search.jobs.barclays is the same family in a
 *       card layout: the title sits in <strong> inside the anchor and the
 *       location is a SIBLING <div class="job-location"> after </a>, so the
 *       legacy parser also looks between one anchor and the next, and accepts
 *       span, p or div as the location element (the class is the stable part).
 *       On legacy tenants the ?p=N page is catastrophically
 *       heavy (a facet blob repeated per page), so fetchRadancy prefers the JSON
 *       results-fragment endpoint (buildFragmentUrl/readFragmentTotals) when the
 *       caller supplies a `fetchJson` capability, and falls back to ?p=N otherwise.
 *
 * Used by the radancy adapter (server/lib/portals/adapters/radancy.mjs).
 */
import { randomUUID } from 'node:crypto';
import { fetchJson, fetchText, delay } from '../http-json.mjs';
import { decodeEntities } from '../html-entities.mjs';
import { markTruncated } from '../board-truncation.mjs';

export const meta = {
  value: 'radancy',
  label: 'Radancy',
  region: 'en',
};

// Endpoint path shape the fetcher accepts (defence in depth — radancy has no
// pinnable vendor host, so we pin the URL SHAPE instead). resolveListUrl()
// hands back a list URL with NO language segment (`/search-jobs`), a regional
// one (`/en-us/search-jobs`) or a derived `/{lang}/search-jobs` — so the shape
// is "ends in /search-jobs". The resolver and this guard MUST stay consistent,
// or every scan of such a tenant dies at the guard (v1.242.0 sources-6).
export const RADANCY_LIST_RE = /\/search-jobs\/?$/i;

const MAX_PAGES = 200; // safety cap (~15/page ⇒ up to ~3000 postings)
const DEFAULT_MAX_JOBS = 2000; // default cap on total postings pulled
const PAGE_DELAY_MS = 150; // polite pacing — full walks are >100 sequential requests

// Page size for the JSON results-fragment transport. 100 is honored live by the
// known legacy tenants (UHG, Kaiser); the plain ?p=N HTML page hard-codes 15.
const FRAGMENT_RECORDS_PER_PAGE = 100;
// The HTML ?p=N page size the site hard-codes. A page with fewer cards is the
// board's natural end, even at the max_pages boundary.
const HTML_RECORDS_PER_PAGE = 15;

const REMOTE_RE = /remote|anywhere|distributed|home\s*office/i;

// The documented TalentBrew envelope (v1.242.0 Phase 2): the search-results
// section renders on every results page — even when the board is empty. A
// page-1 200 whose document lacks it is a Cloudflare challenge / interstitial
// or a markup change, never an empty board. Exported for tests.
export const RADANCY_RESULTS_ENVELOPE_RE = /id=["']search-results["']/i;

function clean(s) {
  // Linear tag strip (parent #7384): a generic /<[^>]*>/g is quadratic on text
  // with many `<` and no closing `>` — each opener rescans to the end before
  // failing. Matching the optional `>` consumes an unclosed run once and hands
  // it back unchanged, so the output is identical and the time is linear.
  return decodeEntities(s.replace(/<[^>]*(>?)/g, (tag, close) => (close ? ' ' : tag))).replace(/\s+/g, ' ').trim();
}

/**
 * Content of the element whose opening tag ends at `from`, up to its matching
 * closing tag: same-named elements nested inside are counted, so
 * `<div>a<div>b</div>c</div>` reads as `a<div>b</div>c`, not `a<div>b`. An
 * unclosed element runs to the end of the string.
 * @param {string} html @param {string} tag @param {number} from
 * @returns {string}
 */
function elementContent(html, tag, from) {
  const re = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'gi');
  re.lastIndex = from;
  let depth = 1;
  for (let m; (m = re.exec(html));) {
    depth += m[1] ? -1 : 1;
    if (depth === 0) return html.slice(from, m.index);
  }
  return html.slice(from);
}

// A whole class token, plain or BEM-namespaced: `jobtitle`, `job-title`,
// `search-results-list__job-title`. `job-title-label` and the like are not titles.
const TITLE_CLASS_RE = /^(?:[\w-]*__)?job-?title$/i;

/** Whether an opening tag's attributes carry a title class token. @param {string} attrs */
function hasTitleClass(attrs) {
  const cls = attrs.match(/(?:^|\s)class="([^"]*)"/i);
  return !!cls && cls[1].split(/\s+/).some((token) => TITLE_CLASS_RE.test(token));
}

/**
 * The title element inside a result anchor: a heading, else an element with a
 * `job-title` or `jobtitle` class token (`<span class="jobtitle">` on
 * www.ccep.jobs, `<h3 class="search-results-list__job-title">` on
 * careers.loreal.com). Null when the anchor has neither, so the caller can fall
 * back to the anchor's own text.
 * @param {string} inner
 * @returns {string|null}
 */
function titleElementText(inner) {
  const head = inner.match(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/i);
  const el = head ? null : [...inner.matchAll(/<(\w+)\b([^>]*)>/g)].find((m) => hasTitleClass(m[2]));
  const text = head ? head[1] : (el ? elementContent(inner, el[1], el.index + el[0].length) : '');
  return clean(text) || null;
}

/**
 * Resolve one page-controlled href to the job URL, or null. The href is page
 * content, not a trusted field: it must become an https: URL ON THE TENANT
 * ORIGIN the endpoint was pinned to — a `javascript:`/`data:` href, a
 * scheme-relative `//evil.com/…` or an absolute link to another host can never
 * become the job URL (Phase-2, sources-6).
 *
 * An ABSOLUTE `http:` href keeps its own scheme through `new URL(href, origin)`,
 * so the origin upgrade in resolveListUrl() never reaches it. Such a link on
 * the tenant's own host is upgraded to https instead of dropping the posting
 * (parent #7709); the same-origin pin (host+port) stays web-ui's hardening.
 * @param {string} href @param {string} origin
 */
function resolveJobUrl(href, origin) {
  let resolved;
  let base;
  try {
    resolved = new URL(href, origin);
    base = new URL(origin);
  } catch {
    return null;
  }
  if (resolved.protocol !== 'https:' && resolved.protocol !== 'http:') return null;
  resolved.protocol = 'https:';
  return resolved.origin === base.origin ? resolved.href : null;
}

/**
 * Resolve the search-jobs list URL from api:/careers_url; default /en.
 * @param {any} company portals.yml entry
 */
export function resolveListUrl(company) {
  const raw = String(company.api || company.careers_url || '').trim();
  let u;
  try {
    u = new URL(raw);
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
  // An `http:` entry is upgraded, not fetched in the clear (parent #7709): this
  // list page is what the whole board is read from, and every sibling adapter
  // treats its board URL as https. The origin the fragment and posting URLs are
  // built from follows.
  u.protocol = 'https:';
  if (/\/search-jobs\/?$/.test(u.pathname)) return `${u.origin}${u.pathname.replace(/\/$/, '')}`;
  // Accept regional locales (`/en-us/careers` → `/en-us/search-jobs`) — a bare
  // 2-letter capture would drop the region and land on the wrong locale board.
  const lang = (u.pathname.match(/^\/([a-z]{2}(?:-[a-z]{2})?)(?:\/|$)/i) || [])[1] || 'en';
  return `${u.origin}/${lang.toLowerCase()}/search-jobs`;
}

/**
 * Defence-in-depth guard on the endpoint built by the adapter: HTTPS, a real
 * host, and the /{lang}/search-jobs list-path shape.
 * @param {string} url
 */
export function assertRadancyUrl(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`radancy: invalid URL: ${url}`);
  }
  if (parsed.protocol !== 'https:') throw new Error(`radancy: URL must use HTTPS: ${url}`);
  if (!parsed.hostname) throw new Error(`radancy: URL has no hostname: ${url}`);
  if (!RADANCY_LIST_RE.test(parsed.pathname)) {
    throw new Error(`radancy: endpoint must be a /{lang}/search-jobs list URL: ${url}`);
  }
  return url;
}

/**
 * Build one rich job object from parsed fields — the shared shape BOTH the
 * modern and legacy parsers emit, so the emitted contract stays identical
 * regardless of which markup generation a tenant serves.
 * @param {string} id @param {string} title @param {string} url
 * @param {string} location @param {string} companyName
 * @param {string} [requisitionId] Parent #7684 — the employer's requisition
 *   number, present on some tenants' `span.job-id`; omitted when absent so
 *   rows on tenants without the markup keep their exact shape.
 */
function makeJob(id, title, url, location, companyName, requisitionId = '') {
  const isRemote = REMOTE_RE.test(title) || REMOTE_RE.test(location);
  return {
    id: `radancy-${id}`,
    title,
    company: companyName,
    url,
    salary: '',
    location,
    isRemote,
    workplaceType: isRemote ? 'Remote' : '',
    relocates: false,
    date: '', // the SSR list carries no posting date
    snippet: '',
    ...(requisitionId ? { requisitionId } : {}),
    source: 'radancy',
  };
}

// Parent #7684 — a tenant may print the requisition number in a whole-token
// `job-id` span inside the result card (UHG: `<span class="job-id job-info">`),
// distinct from the data-job-id used for the posting link. Whole class token
// only: `job-id-label` is not it.
const REQUISITION_SPAN_RE = /<span\b[^>]*class="(?:[^"]*\s)?job-id(?:\s[^"]*)?"[^>]*>([\s\S]*?)<\/span>/i;
function readRequisitionId(scope) {
  const m = scope.match(REQUISITION_SPAN_RE);
  return m ? clean(m[1]) : '';
}

/**
 * How many result cards a results page carries as the source sent it, before
 * parseResults drops malformed or repeated ones: the modern list items, or the
 * distinct job ids the legacy layouts put on their links. Page fullness is read
 * from this, so one malformed card does not make a full page look short.
 * @param {string} html
 * @returns {number}
 */
export function countResultCards(html) {
  if (typeof html !== 'string') return 0;
  const modern = html.split(/<li class="search-results-list__item/).length - 1;
  const ids = new Set([...html.matchAll(/data-job-id="([^"]+)"/gi)].map((m) => m[1]));
  return Math.max(modern, ids.size);
}

/**
 * Parse one search-results page (or results fragment) into rich job objects.
 * Radancy tenants serve two markup generations, so we try the MODERN
 * `search-results-list__item` markup first (existing tenants keep their exact
 * behavior) and fall back to the LEGACY bare-anchor markup only when the modern
 * parser finds nothing. Exported for unit tests.
 * @param {string} html @param {string} origin @param {string} [companyName]
 */
export function parseResults(html, origin, companyName = '') {
  const modern = parseModernResults(html, origin, companyName);
  return modern.length ? modern : parseLegacyResults(html, origin, companyName);
}

/**
 * Parse the MODERN `search-results-list__item` markup. Anchors on the stable
 * generic `search-results-list__` class prefix, reads title + location within
 * one <li>, resolves the relative href against the tenant origin. Rows without
 * a title or a resolvable URL are dropped; ids dedup within the page.
 * @param {string} html @param {string} origin @param {string} [companyName]
 */
export function parseModernResults(html, origin, companyName = '') {
  if (typeof html !== 'string') return [];
  const out = [];
  const seen = new Set();
  // Split on the stable generic list-item class; slice(0) is the page head.
  const blocks = html.split(/<li class="search-results-list__item/).slice(1);
  for (const raw of blocks) {
    // The split leaves everything after this item in its block, so cut it at the
    // item's own </li>: the location fallback below must not read the next markup.
    const block = elementContent(raw, 'li', raw.indexOf('>') + 1);
    const link = block.match(/search-results-list__job-link[^"]*"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/);
    if (!link) continue;
    const href = decodeEntities(link[1]);
    const dataIdM = block.match(/data-job-id="([^"]+)"/);
    const hrefIds = [...href.matchAll(/\/(\d+)(?=[/?#]|$)/g)];
    const id = dataIdM ? dataIdM[1] : (hrefIds.length ? hrefIds[hrefIds.length - 1][1] : href);
    if (seen.has(id)) continue;
    // A title element inside the link keeps the location span beside it
    // (careers.loreal.com) out of the title.
    const title = titleElementText(link[2]) ?? clean(link[2]);
    if (!title) continue;
    const url = resolveJobUrl(href, origin);
    if (!url) continue;
    // `__job-info--location` is the classic markup; careers.loreal.com puts the
    // location in `<span class="… job-location">` instead.
    const locM = block.match(/__job-info--location[\s\S]*?<span>([\s\S]*?)<\/span>/)
      || block.match(LEGACY_LOCATION_RE);
    seen.add(id);
    out.push(makeJob(id, title, url, locM ? clean(locM[1]) : '', companyName, readRequisitionId(block)));
  }
  return out;
}

// The element carrying the location varies per tenant (span on UHG/KP, div on
// Barclays); the class is the stable part.
const LEGACY_LOCATION_RE = /class="[^"]*\bjob-location\b[^"]*"[^>]*>([\s\S]*?)<\/(?:span|p|div)>/i;

/**
 * Remove `<span>…</span>` blocks in linear time — the linear form of
 * `/<span[\s\S]*?<\/span>/gi` (parent #7384). The lazy regex rescanned the
 * rest of the anchor from every opener that had no closer, so an anchor full
 * of unclosed `<span` stalled the event loop. Each opener pairs with the
 * first closer after it; no closer after an opener means none after any later
 * one either.
 * @param {string} html
 */
function stripSpanBlocks(html) {
  const opener = /<span/gi;
  const closer = /<\/span>/gi;
  let out = '';
  let from = 0;
  for (let m = opener.exec(html); m; m = opener.exec(html)) {
    closer.lastIndex = m.index + m[0].length;
    const close = closer.exec(html);
    if (!close) break;
    out += html.slice(from, m.index) + ' ';
    from = close.index + close[0].length;
    opener.lastIndex = from;
  }
  return from === 0 ? html : out + html.slice(from);
}

/**
 * Parse the LEGACY markup, seen live on careers.unitedhealthgroup.com,
 * www.kaiserpermanentejobs.org and search.jobs.barclays: the anchor IS the row,
 * with no list-item class to split on —
 *   <li><a href="/job/{city}/{slug}/{org}/{id}" data-job-id="{id}">
 *        <h2>{Title}</h2>
 *        <span class="job-id job-info">{reqNo}</span>      (UHG only)
 *        <span class="job-location">{City, State}</span>
 *      </a>
 *      <button class="js-save-job-btn" data-job-id="{id}">…</button></li>
 * Anchored on <a> carrying BOTH data-job-id and a /job/ href, so the sibling
 * save-job <button> (which repeats data-job-id) can't produce a phantom row.
 * Attribute order is not assumed; ids dedup within the page.
 * @param {string} html @param {string} origin @param {string} [companyName]
 */
export function parseLegacyResults(html, origin, companyName = '') {
  if (typeof html !== 'string') return [];
  const out = [];
  const seen = new Set();
  // Anchors never nest, so a non-greedy run to </a> is a safe row boundary.
  const anchors = [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)];
  for (const [n, a] of anchors.entries()) {
    const attrs = a[1];
    const inner = a[2];
    const idM = attrs.match(/data-job-id="([^"]+)"/i);
    if (!idM) continue;
    const hrefM = attrs.match(/href="([^"]+)"/i);
    if (!hrefM) continue;
    const href = decodeEntities(hrefM[1]);
    if (!/\/job\//.test(href)) continue;
    const id = idM[1];
    if (seen.has(id)) continue;

    // Title lives in the heading, else in an element carrying a `jobtitle` /
    // `job-title` class token (parent #7338). Falling back to the anchor's full
    // text would swallow the req-number and location spans (UHG renders both
    // inside the anchor), so strip element content first and only then accept
    // bare text.
    const title = titleElementText(inner) ?? clean(stripSpanBlocks(inner));
    if (!title) continue;

    const url = resolveJobUrl(href, origin);
    if (!url) continue;
    // Barclays puts job-location AFTER the anchor rather than inside it, so
    // fall back to the markup up to the next anchor (to the end of the page for
    // the last row — the results fragment carries nothing else after it).
    const locM = inner.match(LEGACY_LOCATION_RE)
      || html.slice(a.index + a[0].length, anchors[n + 1]?.index ?? html.length).match(LEGACY_LOCATION_RE);
    const location = locM ? clean(locM[1]) : '';
    seen.add(id);
    out.push(makeJob(id, title, url, location, companyName, readRequisitionId(inner)));
  }
  return out;
}

/**
 * Build the JSON results-fragment URL for a given 1-based page.
 *
 * SearchResultsModuleName MUST be sent — without it the server returns an empty
 * result set (silent, not an error). SearchFiltersModuleName is deliberately
 * ABSENT — sending it re-attaches a multi-megabyte facet blob to every page.
 *
 * `_` is a random cache-buster, not a documented TalentBrew parameter. A caching
 * layer in front of the JSON route replays stale responses on some tenants: the
 * same posting comes back several pages later while another is never served at
 * all. The parent reproduced it 9 runs out of 9 on careers.munichre.com, found
 * `Cache-Control`/`Pragma` request headers made no difference, and a random
 * per-request parameter — forcing a cache-key miss — fixed it. It must be unique
 * per CALL, never derived from `page`: a deterministic extra parameter still
 * gives the cache a stable key and therefore a stable, wrong mapping.
 * Ported from parent career-ops #3839.
 * @param {string} listUrl Base search-jobs URL (no trailing slash).
 * @param {number} page 1-based page number.
 * @param {number} [recordsPerPage]
 */
export function buildFragmentUrl(listUrl, page, recordsPerPage = FRAGMENT_RECORDS_PER_PAGE) {
  const q = new URLSearchParams({
    ActiveFacetID: '0',
    CurrentPage: String(page),
    RecordsPerPage: String(recordsPerPage),
    Distance: '50',
    RadiusUnitType: '0',
    Keywords: '',
    Location: '',
    ShowRadius: 'False',
    IsPagination: 'True',
    CustomFacetName: '',
    FacetTerm: '',
    FacetType: '0',
    SearchResultsModuleName: 'Search Results',
    SortCriteria: '0',
    SortDirection: '0',
    SearchType: '5',
    _: randomUUID(),
  });
  return `${listUrl}/results?${q.toString()}`;
}

/**
 * Read the server's own result/page totals out of a results fragment. The
 * fragment re-embeds <section id="search-results" data-total-results
 * data-total-pages …>, so pagination can be bounded by the server's own count.
 * @param {string} html
 * @returns {{totalResults: number|null, totalPages: number|null}}
 */
export function readFragmentTotals(html) {
  if (typeof html !== 'string') return { totalResults: null, totalPages: null };
  const num = (re) => {
    const m = html.match(re);
    if (!m) return null;
    const n = Number(m[1]);
    return Number.isInteger(n) && n >= 0 ? n : null;
  };
  return {
    totalResults: num(/data-total-results="(\d+)"/),
    totalPages: num(/data-total-pages="(\d+)"/),
  };
}

/** Resolve the page cap: positive integer `max_pages`, else default. */
function resolveMaxPages(company) {
  const v = company && company.max_pages;
  if (Number.isInteger(v) && v > 0) return Math.min(v, MAX_PAGES);
  return MAX_PAGES;
}

/** Resolve the total-postings cap: positive integer `max_jobs`, else default. */
function resolveMaxJobs(company) {
  const v = company && company.max_jobs;
  if (Number.isInteger(v) && v > 0) return v;
  return DEFAULT_MAX_JOBS;
}

/**
 * Fetch + normalize a Radancy tenant's postings.
 *
 * Preferred transport: the JSON results fragment (buildFragmentUrl) — on the
 * legacy-markup tenants the plain ?p=N HTML page carries a multi-megabyte facet
 * blob per page, so the fragment is dramatically cheaper. It is attempted BY
 * DEFAULT (v1.242.0 sources-6); `opts.fetchJson` still overrides the transport
 * for tests. Any failure — non-JSON, no results, endpoint absent —
 * falls through to the ?p=N walk below, so tenants without the fragment
 * endpoint are unaffected.
 *
 * Fallback transport: walk ?p=N (1-based) until an empty page, a no-fresh-ids
 * page (server clamped ?p= to the last page, or looped), or maxJobs. A page-1
 * 200 that cannot speak the search-results envelope THROWS (a challenge is
 * not an empty board); a transient mid-scan failure keeps the jobs collected
 * so far — it never discards earlier pages.
 * @param {string} endpoint search-jobs list URL (from buildEndpoint)
 * @param {{ fetchImpl?: Function, fetchJson?: Function, signal?: AbortSignal, company?: object }} [opts]
 */
export async function fetchRadancy(endpoint, opts = {}) {
  const { fetchImpl = fetch, signal, company = {} } = opts;
  assertRadancyUrl(endpoint);
  const origin = new URL(endpoint).origin;
  const name = (company && typeof company.name === 'string' && company.name.trim()) ? company.name.trim() : 'Radancy';

  const maxPages = resolveMaxPages(company);
  const maxJobs = resolveMaxJobs(company);
  const jobs = [];
  const seen = new Set();

  // Dedupe-and-append helper shared by both transports. Returns the count of
  // rows that were fresh (not previously seen) this call.
  const push = (rows) => {
    let fresh = 0;
    for (const row of rows) {
      if (seen.has(row.id)) continue;
      seen.add(row.id);
      fresh++;
      jobs.push(row);
    }
    return fresh;
  };

  // Proof of life across BOTH transports: any resolved request — including a
  // fragment 200 that parses to zero rows — proves the tenant is reachable, so
  // a later HTML page-1 failure must not read as "unreachable". Only when NO
  // request on either transport ever resolved does a page-1 failure THROW, so
  // scan/portal-health record a failure instead of "live but empty"
  // (meituan/tencent idiom).
  let succeededOnce = false;

  // ── Preferred transport: the JSON results fragment ─────────────────────────
  // The fragment transport is the DEFAULT (v1.242.0 sources-6): no production
  // caller passes fetchJson, so gating it on the option kept the preferred,
  // dramatically cheaper transport dead in prod. Any failure — non-JSON, HTTP
  // error, endpoint absent — still falls through to the ?p=N walk below.
  const fetchJsonImpl = typeof opts.fetchJson === 'function'
    ? opts.fetchJson
    : (url, init) => fetchJson(fetchImpl, url, init);
  if (fetchJsonImpl) {
    const fragHeaders = { accept: 'application/json', 'x-requested-with': 'XMLHttpRequest' };
    try {
      const first = await fetchJsonImpl(buildFragmentUrl(endpoint, 1), { signal, redirect: 'error', headers: fragHeaders });
      // Proof of life only for a WELL-FORMED fragment response: a string
      // `results` — even "" (zero rows) — counts, but a missing/non-string
      // `results` or a response that crashes parsing leaves this false, so a
      // failing HTML fallback still surfaces the malformed initial response
      // instead of returning [].
      const firstIsString = typeof first?.results === 'string';
      const firstHtml = firstIsString ? first.results : '';
      const firstRows = firstHtml ? parseResults(firstHtml, origin, name) : [];
      if (firstIsString) succeededOnce = true;
      if (firstRows.length) {
        const { totalResults, totalPages } = readFragmentTotals(firstHtml);
        // Bound by the server's own page count when it gives one; the local caps
        // still apply so a bogus total can't drive an unbounded walk.
        const lastPage = Math.min(totalPages ?? maxPages, maxPages);
        // A short last page is the board's natural end and takes precedence over
        // our caps: fullness counts the cards the source sent (100 requested).
        let lastFragmentFull = countResultCards(firstHtml) >= FRAGMENT_RECORDS_PER_PAGE;
        push(firstRows);

        // Why the walk stopped, so the truncation warning can be honest about
        // whose limit was reached. 'complete' means the tenant ran out of
        // postings; 'cap' means OUR max_jobs/max_pages did; 'error' means a
        // later page failed. Only 'complete' is the whole board.
        let stopReason = 'complete';
        let page = 2;
        for (; page <= lastPage && jobs.length < maxJobs; page++) {
          await delay(PAGE_DELAY_MS, signal);
          let rows;
          try {
            const json = await fetchJsonImpl(buildFragmentUrl(endpoint, page), { signal, redirect: 'error', headers: fragHeaders });
            // A STRING `results` — even one that parses to zero rows — is the only
            // form the documented "no more jobs" signal takes. Anything else is a
            // malformed page, not an empty one: coerced to '' it would end the
            // walk as 'complete' and report a partly-read board as the whole one.
            if (typeof json?.results !== 'string') {
              throw new Error(`radancy: unexpected fragment response shape at page ${page} (results is not a string)`);
            }
            const frag = json.results;
            lastFragmentFull = countResultCards(frag) >= FRAGMENT_RECORDS_PER_PAGE;
            rows = frag ? parseResults(frag, origin, name) : [];
          } catch (err) {
            // Log why pagination stopped, distinct from — and without — cap
            // advice: a fetch error is not something a higher cap fixes.
            console.error(
              `⚠️  radancy: ${name} truncated at page ${page} of ${lastPage}`
              + ` (${jobs.length} postings): ${err.message}`,
            );
            stopReason = 'error';
            break; // a mid-walk blip shouldn't discard earlier pages
          }
          if (rows.length === 0) break; // source ran out on its own — complete
          if (push(rows) === 0) break; // server clamped the page — complete
        }
        // The loop only reaches here without an early break when it walked every
        // page up to `lastPage`. That is only OUR cap when `lastPage` is our own
        // max_pages and the source either gave no page count or claimed more.
        if (stopReason === 'complete' && page > lastPage && lastPage === maxPages
          && (totalPages == null || totalPages > maxPages) && lastFragmentFull) {
          stopReason = 'cap';
        }
        // `jobs.length >= maxJobs` alone isn't enough: a tenant whose real total
        // exactly fills the pages already walked is a natural end. Only the
        // overshoot (a page pushed the buffer strictly past maxJobs) is
        // unconditionally a cap; an exact match only counts when the loop
        // stopped with page budget still available.
        if (stopReason === 'complete'
          && (jobs.length > maxJobs || (jobs.length === maxJobs && page <= lastPage && lastFragmentFull))) {
          stopReason = 'cap';
        }

        // Never truncate silently on OUR OWN limit — report the count actually
        // RETURNED. `jobs.length` is the pre-slice buffer: the page loop only
        // checks `jobs.length < maxJobs` BEFORE fetching, so the final page can
        // push it past the cap; logging the pre-slice length would overstate
        // delivery in the one message whose whole job is to be accurate about
        // what the caller did not get.
        //
        // `totalResults` is CONTEXT ONLY and never decides whether to warn.
        // The parent checked `data-total-results` against 9 live tenants: 5
        // matched, but 4 — a small one and a huge one both — fell short of the
        // banner by 10-56% with no duplicate rows anywhere. The banner
        // overstates what the tenant's own search index serves, so comparing
        // the accumulated count against it false-positived on a majority of
        // tenants. Ported from parent career-ops #3839.
        const returned = Math.min(jobs.length, maxJobs);
        if (stopReason === 'cap') {
          console.error(
            `⚠️  radancy: ${name} truncated at ${returned}${totalResults ? ` of ${totalResults}` : ''} postings`
            + ' (max_jobs/max_pages reached) — raise max_jobs/max_pages on this entry for more',
          );
        }
        const result = jobs.slice(0, maxJobs);
        // A partly read board says so in the return value, so the scan reports it
        // partial instead of as the whole board (server/lib/board-truncation.mjs).
        if (stopReason !== 'complete') {
          markTruncated(result, stopReason === 'cap' ? 'page-cap' : 'fetch-error', { fetched: result.length });
        }
        return result;
      }
    } catch {
      // fall through to the HTML transport
    }
  }

  // ── Fallback transport: the ?p=N HTML walk ─────────────────────────────────
  // A page-1 failure here — when NO request on either transport ever resolved
  // (no fragment endpoint / it threw) — means the board is unreachable, not
  // empty: THROW. A resolved fragment request above, or a mid-scan failure
  // here, keeps the partials collected so far instead.
  let stoppedOnError = false;
  let lastPageFull = false;
  let pageCards = 0;
  let page = 1;
  for (; page <= maxPages; page++) {
    if (page > 1) await delay(PAGE_DELAY_MS, signal);
    let rows;
    try {
      const html = await fetchText(fetchImpl, `${endpoint}?p=${page}`, {
        signal,
        redirect: 'error',
        headers: { accept: 'text/html' },
      });
      pageCards = countResultCards(html);
      rows = parseResults(html, origin, name);
      // Phase-2: a page-1 200 with zero cards is only "empty" when the page
      // still carries the documented search-results envelope (it renders even
      // on an empty board). Without it this is a Cloudflare challenge or a
      // markup change — never an empty board — so it must throw. Only when
      // nothing on either transport has resolved yet: a well-formed fragment
      // response is already authoritative about the board being empty.
      if (page === 1 && rows.length === 0 && !succeededOnce && !RADANCY_RESULTS_ENVELOPE_RE.test(html)) {
        throw new TypeError(`radancy: page 1 of ${endpoint} has no search-results container — challenge/interstitial or markup change, not an empty board`);
      }
    } catch (err) {
      if (!succeededOnce) throw err;
      console.warn(`  ⚠ radancy: ${name} — page ${page} failed after ${jobs.length} postings; keeping partials (${err.message})`);
      stoppedOnError = true;
      break; // keep jobs collected so far — a transient mid-scan failure shouldn't discard earlier pages
    }
    succeededOnce = true;
    if (rows.length === 0) break; // past the last page
    // The cards the source sent, before parseResults drops any: a short page is
    // the board's natural end, even at the max_pages boundary.
    lastPageFull = pageCards >= HTML_RECORDS_PER_PAGE;

    // No new ids → the server clamped ?p= to the last page (or looped). Stop.
    if (push(rows) === 0) break;
    if (jobs.length >= maxJobs) break;
  }
  const result = jobs.slice(0, maxJobs);
  if (stoppedOnError) {
    // The pages after the failure were never read: marked, as on the fragment path.
    markTruncated(result, 'fetch-error', { fetched: result.length });
  } else if (jobs.length > maxJobs || (page > maxPages && lastPageFull)) {
    // Our own limit ended the walk with pages possibly left: a page pushed the
    // buffer past max_jobs (the slice drops the overshoot), or max_pages ran out
    // on a full page. A short last page at the max_pages boundary is the board's
    // natural end, and an exact max_jobs match cannot be told from one (this
    // path has no reported total), so neither is a cap.
    console.error(
      `⚠️  radancy: ${name} truncated at ${result.length} postings`
      + ' (max_jobs/max_pages reached) — raise max_jobs/max_pages on this entry for more',
    );
    markTruncated(result, 'page-cap', { fetched: result.length });
  }
  return result;
}
