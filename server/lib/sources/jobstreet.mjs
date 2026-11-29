/**
 * Jobstreet / SEEK source — hits the public SEEK v5 JobSearch JSON API.
 * Jobstreet (jobstreet.com, jobstreet.co.id, …) and SEEK (seek.com.au,
 * seek.co.nz) share the same SEEK infrastructure and expose a no-auth JSON
 * search endpoint. The old chalice-search v4 API
 * (/api/chalice-search/v4/search) was deprecated; /api/jobsearch/v5/search is
 * the current replacement, and the only one that still answers.
 *
 * Site keys by market:
 *   ID-Main  → id.jobstreet.com (Indonesia)
 *   SG-Main  → sg.jobstreet.com (Singapore)
 *   MY-Main  → my.jobstreet.com (Malaysia)
 *   PH-Main  → ph.jobstreet.com (Philippines)
 *   AU-Main  → au.seek.com      (Australia — set api: https://au.seek.com/api/jobsearch/v5/search;
 *                                www.seek.com.au now 308-redirects there, and redirects are refused)
 *   NZ-Main  → www.seek.co.nz   (New Zealand)
 *   HK-Main  → hk.jobsdb.com    (Hong Kong)
 *
 * Hong Kong runs under the JobsDB brand rather than Jobstreet, but it is the
 * same SEEK platform behind the same v5 endpoint, so it needs no separate
 * source — only its hostname in the allowlist below and siteKey: HK-Main.
 *
 * Implements the
 * web-ui source contract. Aggregator, not an ATS — selected only via explicit
 * `provider: jobstreet`. Config comes from the company entry, read via
 * `opts.company`:
 *
 *   tracked_companies:
 *     - name: Jobstreet Indonesia
 *       provider: jobstreet
 *       jobstreet:
 *         siteKey: ID-Main
 *         searchKeywords: "Data Scientist"
 *         searchLocation: "Jakarta"
 *         pageSize: 30
 *         maxPages: 3
 *         appendWorkType: false
 *       enabled: true
 *
 * `appendWorkType` (default false) suffixes the title with the listing's work
 * type(s) — "Strategy Consultant [Part time]" — so title filters and triage can
 * see employment type at scan time.
 *
 * Used by the jobstreet adapter (server/lib/portals/adapters/jobstreet.mjs).
 */
import { fetchJson, delay } from '../http-json.mjs';
import { safeEncodeURIComponent } from './_safe-url.mjs';
import { requireArray, requireContainer } from './_shape.mjs';

export const DEFAULT_API = 'https://id.jobstreet.com/api/jobsearch/v5/search';
// The v5 search path is fixed. An `api:` override selects the MARKET (its
// hostname, allowlisted below); the path is always rebuilt from this constant
// so a portals.yml still pinning the dead v4 path keeps working.
const V5_SEARCH_PATH = '/api/jobsearch/v5/search';
const DEFAULT_SITE_KEY = 'ID-Main';
const DEFAULT_PAGE_SIZE = 30;
const DEFAULT_MAX_PAGES = 3;
/** Hard bounds on a configured pageSize/maxPages — a negative or fractional
 *  `pageSize: -30` used to flow straight into the query (empty results) and a
 *  negative `maxPages: -3` silently disabled the walk entirely. */
const PAGE_SIZE_CAP = 50;
const MAX_PAGES_CAP = 20;
const REMOTE_RE = /remote|work from home|wfh|anywhere/i;

const ALLOWED_JOBSTREET_HOSTS = new Set([
  'id.jobstreet.com',
  'www.jobstreet.com',
  'www.jobstreet.co.id',
  'jobstreet.com',
  'jobstreet.co.id',
  'sg.jobstreet.com',
  'my.jobstreet.com',
  // JobStreet Philippines — same SEEK platform, same v5 search API (parent
  // #7614); PH is not in ID_LOCALE_HOSTS, so detail links use /job/<id>.
  'ph.jobstreet.com',
  // SEEK's Hong Kong property keeps the JobsDB brand; same v5 search API.
  'hk.jobsdb.com',
  'www.seek.com.au',
  'www.seek.co.nz',
  // SEEK is migrating www.seek.com.au -> au.seek.com and www.seek.co.nz ->
  // nz.seek.com: the detail pages already 301 to the new hosts (verified
  // 2026-09-22), and both hosts serve the v5 search API at 200 today. Our
  // transport refuses redirects (`redirect:'error'`, an SSRF defence), so the
  // day the API path starts redirecting too, an entry on the old host fails —
  // and without these two here nobody could migrate to the new one.
  'au.seek.com',
  'nz.seek.com',
]);

// Job-detail path by market. Only the Indonesian sites carry the `/id/` locale
// prefix (https://id.jobstreet.com/id/job/<id>). Every other SEEK-platform host
// — my/sg.jobstreet.com, hk.jobsdb.com, www.seek.com.au, www.seek.co.nz —
// serves /job/<id> and answers 404 on /id/job/<id> (verified against live ids,
// 2026-08-28). A global switch either way breaks one market, which is why this
// is keyed on the host.
const ID_LOCALE_HOSTS = new Set(['id.jobstreet.com', 'www.jobstreet.co.id', 'jobstreet.co.id']);

// Configs that still name the old AU API host are sent to the new one: the
// old host answers 308 and requests refuse redirects (#6854).
const API_ORIGIN_ALIASES = new Map([['https://www.seek.com.au', 'https://au.seek.com']]);

// Job-detail links stay on the legacy host so scan-history and tracker URLs
// keep deduplicating against listings recorded before the move (#6854).
const JOB_URL_ORIGIN = new Map([['https://au.seek.com', 'https://www.seek.com.au']]);

/** @param {string} origin — scheme + hostname */
function jobDetailPath(origin) {
  let host = '';
  try { host = new URL(origin).hostname; } catch { /* fall through to the common path */ }
  return ID_LOCALE_HOSTS.has(host) ? '/id/job/' : '/job/';
}

export const meta = {
  value: 'jobstreet',
  label: 'Jobstreet / SEEK',
  region: 'en',
};

/** tiny stable hash (djb2) → base36. */
function djb2(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h) ^ str.charCodeAt(i);
  return (h >>> 0).toString(36);
}

/** @param {string} url */
export function assertJobstreetUrl(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`jobstreet: invalid URL: ${url}`);
  }
  if (parsed.protocol !== 'https:') throw new Error(`jobstreet: URL must use HTTPS: ${url}`);
  if (!ALLOWED_JOBSTREET_HOSTS.has(parsed.hostname)) {
    throw new Error(`jobstreet: untrusted hostname "${parsed.hostname}" — must be one of: ${[...ALLOWED_JOBSTREET_HOSTS].join(', ')}`);
  }
  return url;
}

function deriveBaseUrl(apiUrl) {
  try {
    const parsed = new URL(apiUrl);
    return `${parsed.protocol}//${parsed.hostname}`;
  } catch {
    return 'https://id.jobstreet.com';
  }
}

function toEpochMs(value) {
  if (!value) return undefined;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? undefined : parsed;
}

/**
 * Parse one raw v5 search result into a rich Job. Validates the resolved URL
 * hostname against the Jobstreet/SEEK allowlist. Exported for unit tests.
 *
 * v5 result items look like:
 *   { id: "92996157", title: "Facility Engineer",
 *     advertiser: { description: "PT YOFC International Indonesia" },
 *     companyName: "YOFC International",
 *     locations: [{ label: "Karawang, West Java", countryCode: "ID" }],
 *     listingDate: "2026-06-29T02:53:00Z", salaryLabel: "", … }
 *
 * The v4 field names (`jobUrl`, `location`, `branding.companyName`, `salary`)
 * are still read as a secondary fallback. v5 never emits them, so those reads
 * are inert against the live API — they only keep a hand-written fixture or a
 * cached v4 payload from parsing to null.
 *
 * @param {any} item
 * @param {string} baseUrl origin (scheme + hostname) for building detail URLs
 * @param {string} fallbackCompany
 * @param {{appendWorkType?: boolean}} [options] — appendWorkType: suffix the
 *   title with the listing's `workTypes` (e.g. "[Part time]"); off by default
 */
export function parseJobstreetItem(item, baseUrl, fallbackCompany, options = {}) {
  if (!item || typeof item !== 'object') return null;
  let title = (item.title || '').trim();
  if (!title) return null;

  if (options.appendWorkType) {
    const types = Array.isArray(item.workTypes)
      ? item.workTypes.map((t) => String(t ?? '').trim()).filter(Boolean)
      : [];
    if (types.length) title = `${title} [${types.join(', ')}]`;
  }

  // v5 carries no absolute job URL — the detail page is built from the id.
  // The path prefix depends on the market host (see jobDetailPath above).
  let url = '';
  const jobId = item.id != null ? String(item.id).trim() : '';
  // A lone surrogate in id throws URIError out of encodeURIComponent and
  // aborts the caller's loop over the page. Leave `url` empty on a null so the
  // posting falls through to its own jobUrl, or is dropped below like any
  // posting without a usable URL.
  if (jobId) {
    const encodedId = safeEncodeURIComponent(jobId);
    if (encodedId !== null) url = `${baseUrl}${jobDetailPath(baseUrl)}${encodedId}`;
  }
  const rawUrl = !url ? (item.jobUrl || '') : '';
  if (rawUrl) {
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') url = parsed.href;
    } catch {
      if (rawUrl.startsWith('/')) url = `${baseUrl}${rawUrl}`;
    }
  }
  if (!url) return null;

  try {
    const parsed = new URL(url);
    if (!ALLOWED_JOBSTREET_HOSTS.has(parsed.hostname)) return null;
    url = parsed.href;
  } catch {
    return null;
  }

  // Prefer advertiser.description for the branded employer name; companyName
  // can be shorter/less specific. branding.companyName is the dead v4 field.
  const company = (item.advertiser?.description || item.companyName || item.branding?.companyName || fallbackCompany || '').trim();
  const location = (item.locations?.[0]?.label || item.location || '').trim();
  const postedAt = toEpochMs(item.listingDate);
  const isRemote = REMOTE_RE.test(`${title} ${location}`);

  return {
    id: `jobstreet-${item.id != null ? String(item.id) : djb2(url)}`,
    title,
    company,
    url,
    salary: typeof item.salaryLabel === 'string' ? item.salaryLabel.trim()
      : (typeof item.salary === 'string' ? item.salary.trim() : ''),
    location,
    isRemote,
    workplaceType: isRemote ? 'Remote' : 'Onsite',
    relocates: false,
    date: postedAt != null ? new Date(postedAt).toISOString() : '',
    snippet: '',
    source: 'jobstreet',
  };
}

// Build the v5 search URL. The path comes from V5_SEARCH_PATH rather than from
// `apiUrl`, so an entry still pinning the dead v4 path is silently upgraded
// instead of querying an endpoint that no longer answers. `solrFields` was a
// v4-only projection parameter and is gone: v5 returns the full item.
function buildSearchUrl(apiUrl, params) {
  const configured = deriveBaseUrl(apiUrl);
  // A config still naming the old AU host is sent to the new one (see
  // API_ORIGIN_ALIASES above) — the old host answers 308 and the guarded
  // transport refuses redirects, so without the alias the entry would be dead.
  const url = new URL(V5_SEARCH_PATH, API_ORIGIN_ALIASES.get(configured) || configured);
  const { siteKey, keywords, location, pageSize, page } = params;
  if (siteKey) url.searchParams.set('siteKey', siteKey);
  if (keywords) url.searchParams.set('keywords', keywords);
  if (location) url.searchParams.set('where', location);
  url.searchParams.set('pageSize', String(pageSize || DEFAULT_PAGE_SIZE));
  url.searchParams.set('page', String(page || 1));
  return url.href;
}

/** Positive-integer config value with a hard cap; anything else → the default. */
function clampConfigInt(value, fallback, cap) {
  if (Number.isInteger(value) && value > 0) return Math.min(value, cap);
  return fallback;
}

/**
 * Fetch + normalize Jobstreet/SEEK postings.
 * @param {string} apiUrl base search endpoint (from buildEndpoint)
 * @param {{ fetchImpl?: Function, signal?: AbortSignal, company?: object }} [opts]
 */
export async function fetchJobstreet(apiUrl = DEFAULT_API, opts = {}) {
  const { fetchImpl = fetch, signal, company = {} } = opts;
  assertJobstreetUrl(apiUrl);
  const configuredOrigin = deriveBaseUrl(apiUrl);
  const origin = API_ORIGIN_ALIASES.get(configuredOrigin) || configuredOrigin;
  // Job-detail links stay on the legacy host (see JOB_URL_ORIGIN above) so
  // scan-history and tracker URLs keep deduplicating against listings
  // recorded before SEEK's move.
  const linkOrigin = JOB_URL_ORIGIN.get(origin) || origin;
  const cfg = company.jobstreet || {};

  const siteKey = cfg.siteKey || DEFAULT_SITE_KEY;
  const keywords = cfg.searchKeywords || '';
  const searchLocation = cfg.searchLocation || '';
  const pageSize = clampConfigInt(cfg.pageSize, DEFAULT_PAGE_SIZE, PAGE_SIZE_CAP);
  const maxPages = clampConfigInt(cfg.maxPages, DEFAULT_MAX_PAGES, MAX_PAGES_CAP);
  const fallbackCompany = company.name || '';
  const appendWorkType = cfg.appendWorkType === true;

  const allJobs = [];

  for (let page = 1; page <= maxPages; page++) {
    const searchUrl = buildSearchUrl(apiUrl, { siteKey, keywords, location: searchLocation, pageSize, page });

    let data;
    try {
      const json = await fetchJson(fetchImpl, searchUrl, { signal });
      // A 200 without the documented `data` array is a broken board, not an
      // empty one: page 1 must throw; a later page keeps the partials.
      data = requireArray(requireContainer(json, 'Jobstreet search', 'data').data, 'Jobstreet results');
    } catch (err) {
      if (page === 1) throw err;
      console.warn(`jobstreet: page ${page} failed — ${err.message} (keeping ${allJobs.length} jobs fetched so far)`);
      break; // later-page failure is non-fatal
    }

    for (const item of data) {
      const job = parseJobstreetItem(item, linkOrigin, fallbackCompany, { appendWorkType });
      if (job) allJobs.push(job);
    }

    if (data.length < pageSize) break; // raw page length — end of the results
    await delay(200, signal); // rate-limit courtesy; abort-aware
  }

  return allJobs;
}
