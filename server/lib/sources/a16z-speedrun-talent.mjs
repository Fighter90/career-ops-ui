// @ts-check
// TODO: split by concern (filters/details enrichment vs the page sweep) — over the 400-line target.
/**
 * a16z Speedrun talent-network source — board-wide, zero-auth JSON aggregator.
 * Covers the a16z speedrun cohort plus the wider a16z portfolio (~200 startups).
 *
 *   GET https://speedrun-talent-network.com/api/v1/jobs?page={n}&source=career-ops
 *   → { jobs: [ { id, title, company, url, location, remote, published_at, … } ],
 *       total, page, page_size, total_pages, facets }
 *
 * Pagination is **0-indexed** and 50/page; the response carries `total_pages`,
 * so iteration is bounded by min(total_pages, max_pages). The default cap is
 * modest — the board is several thousand roles, so raise `max_pages` on the
 * entry or narrow server-side with `q:` (the feed runs full-text search with
 * synonym expansion, e.g. "ml", "swe", "nyc"). A sweep cut by `max_pages` is
 * marked `truncated: { reason: 'page-cap' }` on the returned array, so the
 * scan reports the board partial instead of whole.
 *
 * Every request carries `source=career-ops` — the feed's documented optional
 * attribution param, echoed back; it does not change results.
 *
 * Optional per-entry settings live in the entry's `a16z_speedrun_talent`
 * block (opt-in — without one nothing changes):
 *
 *   a16z_speedrun_talent:
 *     filters: { scope: everywhere, fn: engineering, wp: remote, sen: [senior, staff, _], posted: 7d }
 *     fetchDetails: true   # one detail request per job, in batches of 5
 *     detailLimit: 25      # max detail requests per scan (default 25, max 100)
 *
 * Filters pass through to the same feed query on every page, for documented
 * parameters only; an unknown name or a bad value throws BEFORE any request,
 * so a typo cannot quietly read the whole board unfiltered. The list has no
 * apply link and no description: the optional detail reads add both, from
 * /api/v1/jobs/<id> — `description_text` becomes the row's snippet and
 * description, and for an `external` https apply the employer's own posting
 * replaces the job's url.
 *
 * Records are normalized into the SAME rich web-ui job shape the other
 * board-wide providers emit (id/title/company/url/salary/location/isRemote/
 * workplaceType/relocates/date/snippet/source). `workplaceType` comes from the
 * feed's dedicated `workplace_type` when the poster gave one, falling back to
 * the legacy `remote` boolean (web-ui keeps the field always set). `salary` is
 * the annual comp band rendered as web-ui's display string. The host is pinned
 * to speedrun-talent-network.com and every request uses `redirect:'error'`
 * (SSRF-safe).
 *
 * Config comes from the tracked-company entry via `opts.company`:
 *
 *   tracked_companies:
 *     - name: a16z Speedrun
 *       provider: a16z-speedrun-talent
 *       q: "machine learning"        # optional full-text query
 *       max_pages: 5                 # optional page cap (default 6, hard cap 1000)
 *       enabled: true
 *
 * Used by the a16z-speedrun-talent adapter
 * (server/lib/portals/adapters/a16z-speedrun-talent.mjs).
 */
import { fetchJsonWithRetry, delay, BROWSER_LIKE_USER_AGENT } from '../http-json.mjs';
import { markTruncated } from '../board-truncation.mjs';
import { DESCRIPTION_CAP } from '../html-to-text.mjs';
import { safeEncodeURIComponent } from './_safe-url.mjs';

const SITE_ORIGIN = 'https://speedrun-talent-network.com';
const TRUSTED_HOST = 'speedrun-talent-network.com';

/**
 * Exact-match host guard (no subdomains). Single source of truth shared by
 * `assertSpeedrunUrl` (fetch-time SSRF guard) and the adapter's endpoint
 * re-validation, mirroring `CRYPTOCURRENCYJOBS_HOST_RE`.
 */
export const SPEEDRUN_TALENT_HOST_RE = /^speedrun-talent-network\.com$/i;

/** Canonical API listing URL (adapter default endpoint). */
export const FEED_URL = `${SITE_ORIGIN}/api/v1/jobs`;

const PER_PAGE = 50; // feed page size — the API caps a page at 50; PER_PAGE=100 made the `rawCount < PER_PAGE` guard stop after page 1, truncating to 50 jobs
const DEFAULT_MAX_PAGES = 6; // × PER_PAGE = the 300-job default scan (sized in 50-job pages)
// Runaway bound, not a coverage target: iteration already stops at the feed's
// reported total_pages (or a short page), so on an honest feed the cap costs
// nothing and full-board sweeps keep working as the board grows. It only bites a
// misbehaving feed or an absurd max_pages entry. (The board itself was ~353
// pages / ~17.6k jobs as of 2026-08.) Same headroom policy as workday's cap.
const MAX_PAGES_CAP = 1000; // hard stop on request count regardless of max_pages
const PAGE_DELAY_MS = 0; // no documented rate limit; tunable via opts

// Detail reads (opt-in via the entry's a16z_speedrun_talent block) — parent
// #7699: read /api/v1/jobs/<id> five at a time with a pause between batches,
// bounded by detailLimit (default 25, hard cap 100).
const DETAIL_BATCH = 5;
const INTER_BATCH_DELAY_MS = 250;
const DEFAULT_DETAIL_LIMIT = 25;
const MAX_DETAIL_LIMIT = 100;
// A detail body is a whole JD (kilobytes). web-ui keeps the text whole only up
// to the shared DESCRIPTION_CAP and puts a short teaser in `snippet`, as every
// detail-enriching sibling does (jazzhr, adp-workforcenow, eploy). The bound
// matters: /api/scan-results caps `description` ALONE, so an uncapped snippet
// would ride the wire whole.
const SNIPPET_CAP = 500;

// The feed's documented filter parameters (/api/v1/openapi.json, searchJobs),
// minus `q`, `page` and `source`, which this source sets itself. An unknown
// name throws, so a typo does not read the whole board unfiltered.
//   list: comma-separated values, given as a string or an array of strings
//   flag: the feed takes only `1`; true or 1 on the entry sends it
//   int:  a non-negative integer
//   enum: one of the listed values
const LIST_FILTERS = new Set([
  'fn', 'spec', 'sen', 'lvl', 'yoe', 'eng', 'emp', 'loc', 'wp', 'metro', 'stage', 'size', 'industry', 'portfolio',
  'cohort',
]);
const FLAG_FILTERS = new Set(['founding', 'ai', 'remote', 'comp_any', 'lab', 'bigtech']);
const INT_FILTERS = new Set(['comp', 'comp_max']);
const ENUM_FILTERS = /** @type {Record<string, string[]>} */ ({
  posted: ['24h', '7d', '30d'],
  scope: ['speedrun', 'portfolio', 'everywhere'],
  sort: ['rel', 'new', 'comp'],
  stealth: ['only', 'hide'],
});
// `metro` takes at most 5 keys, per the feed's documentation.
const MAX_METROS = 5;
const SETTINGS = new Set(['filters', 'fetchDetails', 'detailLimit']);

// The web-ui row id is `a16z-speedrun-talent-<feedId>`; the suffix a feed id
// can be recovered from (see feedIdOf).
const ROW_ID_PREFIX = 'a16z-speedrun-talent-';

/** Upper bound on jobs returned across all pages — bounds memory defensively. */
export const MAX_RESULTS = MAX_PAGES_CAP * PER_PAGE;

export const meta = {
  value: 'a16z-speedrun-talent',
  label: 'a16z Speedrun',
  region: 'en',
};

/**
 * The entry's display name for diagnostics, or the default label.
 * @param {any} entry
 * @returns {string}
 */
function entryNameOf(entry) {
  return typeof entry?.name === 'string' && entry.name ? entry.name : 'a16z speedrun talent network';
}

/**
 * Assert that `url` targets speedrun-talent-network.com over HTTPS. Throws on
 * failure. Defence-in-depth host check on the endpoint built by the adapter.
 * @param {string} url
 * @returns {string} the same URL if valid
 */
export function assertSpeedrunUrl(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`a16z-speedrun-talent: invalid URL: ${url}`);
  }
  if (parsed.protocol !== 'https:') throw new Error(`a16z-speedrun-talent: URL must use HTTPS: ${url}`);
  if (!SPEEDRUN_TALENT_HOST_RE.test(parsed.hostname)) {
    throw new Error(`a16z-speedrun-talent: untrusted hostname "${parsed.hostname}" — must be ${TRUSTED_HOST}`);
  }
  return url;
}

/** Resolve the page cap: a positive integer `max_pages` on the entry, capped. */
function resolveMaxPages(company) {
  const v = company?.max_pages;
  if (Number.isInteger(v) && v > 0) return Math.min(v, MAX_PAGES_CAP);
  return DEFAULT_MAX_PAGES;
}

/** Optional server-side query: `q:` on the entry, else joined `keywords:`. */
function resolveQuery(company) {
  if (typeof company?.q === 'string' && company.q.trim()) return company.q.trim();
  if (Array.isArray(company?.keywords) && company.keywords.length > 0) {
    const joined = company.keywords.filter((k) => typeof k === 'string' && k.trim()).join(' ').trim();
    if (joined) return joined;
  }
  return null;
}

/**
 * The entry's `a16z_speedrun_talent` settings, or an empty object. Throws on a
 * block that is not a map or names an unknown setting (opt-in — parent #7699).
 * @param {any} entry
 * @returns {Record<string, any>}
 */
function resolveSettings(entry) {
  const cfg = entry?.a16z_speedrun_talent;
  if (cfg == null) return {};
  const name = entryNameOf(entry);
  if (typeof cfg !== 'object' || Array.isArray(cfg)) {
    throw new Error(`a16z-speedrun-talent: ${name} — a16z_speedrun_talent must be a map of settings`);
  }
  const unknown = Object.keys(cfg).find((key) => !SETTINGS.has(key));
  if (unknown) throw new Error(`a16z-speedrun-talent: ${name} — unknown setting "${unknown}" (use filters, fetchDetails or detailLimit)`);
  return cfg;
}

/**
 * The feed filters of the entry as [name, value] pairs, validated against the
 * documented parameters. Throws on an unknown name or an invalid value —
 * BEFORE any request, so the scan never reads the whole board unfiltered.
 * @param {any} entry
 * @returns {Array<[string, string]>}
 */
function resolveFilters(entry) {
  const filters = resolveSettings(entry).filters;
  if (filters == null) return [];
  const name = entryNameOf(entry);
  const bad = (key, why) => new Error(`a16z-speedrun-talent: ${name} — filters.${key} ${why}`);
  if (typeof filters !== 'object' || Array.isArray(filters)) {
    throw new Error(`a16z-speedrun-talent: ${name} — filters must be a map of feed parameters`);
  }
  /** @type {Array<[string, string]>} */
  const pairs = [];
  for (const [key, raw] of Object.entries(filters)) {
    const known = LIST_FILTERS.has(key) || FLAG_FILTERS.has(key) || INT_FILTERS.has(key)
      || Object.hasOwn(ENUM_FILTERS, key) || key === 'company';
    if (!known) {
      throw new Error(`a16z-speedrun-talent: ${name} — unknown filter "${key}" (use a parameter of the feed's searchJobs operation)`);
    }
    // A known filter with an empty/null value is simply unset; an unknown name
    // is rejected above even when its value is blank (parent #7699).
    if (raw == null || raw === '') continue;
    if (LIST_FILTERS.has(key)) {
      if (!Array.isArray(raw) && typeof raw !== 'string') throw bad(key, 'must be a string or a list of strings');
      const items = Array.isArray(raw) ? raw : raw.split(',');
      if (items.some((v) => typeof v !== 'string')) throw bad(key, 'must be a string or a list of strings');
      const values = items.map((v) => v.trim()).filter(Boolean);
      // `loc` takes city names ("San Francisco", "O'Fallon"): letters, marks,
      // digits, spaces, periods, apostrophes and hyphens; no commas or controls.
      const plain = key === 'loc' ? /^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} .'-]*$/u : /^[A-Za-z0-9_.-]+$/;
      if (!values.length || values.some((v) => !plain.test(v))) throw bad(key, 'must be a string or a list of plain values');
      if (key === 'metro' && values.length > MAX_METROS) throw bad(key, `takes at most ${MAX_METROS} values`);
      pairs.push([key, values.join(',')]);
    } else if (FLAG_FILTERS.has(key)) {
      if (raw === false || raw === 0 || raw === '0') continue;
      if (raw !== true && raw !== 1 && raw !== '1') throw bad(key, 'must be true');
      pairs.push([key, '1']);
    } else if (INT_FILTERS.has(key)) {
      if (!Number.isInteger(raw) || raw < 0) throw bad(key, 'must be a non-negative integer');
      pairs.push([key, String(raw)]);
    } else if (Object.hasOwn(ENUM_FILTERS, key)) {
      if (typeof raw !== 'string' || !ENUM_FILTERS[key].includes(raw.trim())) throw bad(key, `must be one of ${ENUM_FILTERS[key].join(', ')}`);
      pairs.push([key, raw.trim()]);
    } else if (key === 'company') {
      if (typeof raw !== 'string' || !raw.trim() || raw.trim().length > 120) throw bad(key, 'must be a company key string');
      pairs.push([key, raw.trim()]);
    }
  }
  return pairs;
}

/**
 * Whether to read each job's detail, and at most how many per scan.
 * @param {any} entry
 * @returns {{ fetchDetails: boolean, detailLimit: number }}
 */
function resolveDetails(entry) {
  const cfg = resolveSettings(entry);
  const name = entryNameOf(entry);
  const { fetchDetails, detailLimit } = cfg;
  if (fetchDetails != null && typeof fetchDetails !== 'boolean') {
    throw new Error(`a16z-speedrun-talent: ${name} — fetchDetails must be true or false`);
  }
  if (detailLimit != null && !(Number.isInteger(detailLimit) && detailLimit > 0)) {
    throw new Error(`a16z-speedrun-talent: ${name} — detailLimit must be a positive integer`);
  }
  return {
    fetchDetails: fetchDetails === true,
    detailLimit: detailLimit != null ? Math.min(detailLimit, MAX_DETAIL_LIMIT) : DEFAULT_DETAIL_LIMIT,
  };
}

/** Convert an ISO `published_at` string to 'YYYY-MM-DD'; '' when absent/invalid. */
function publishedToDate(value) {
  if (typeof value !== 'string' || !value.trim()) return '';
  const parsed = Date.parse(value);
  if (Number.isNaN(parsed)) return '';
  return new Date(parsed).toISOString().slice(0, 10);
}

// The parent's coerceId (providers/_ids.mjs): accept a string or a number,
// trim it, treat empty as absent. ABSENT BEATS WRONG — an id that cannot be
// coerced returns undefined rather than a placeholder.
/**
 * @param {unknown} raw
 * @returns {string|undefined}
 */
function coerceId(raw) {
  if (typeof raw !== 'string' && typeof raw !== 'number') return undefined;
  const s = String(raw).trim();
  return s === '' ? undefined : s;
}

/**
 * The feed's dedicated `workplace_type` ("Remote", "Hybrid", "OnSite",
 * "Onsite") as web-ui's workplaceType label, case-insensitive. Undefined when
 * the poster gave none or an unknown value — the caller then falls back to the
 * legacy `remote` boolean. (Parent #7661; web-ui labels are the capitalized
 * Remote/Hybrid/Onsite the SPA filter reads.)
 * @param {unknown} val
 * @returns {'Remote'|'Hybrid'|'Onsite'|undefined}
 */
function workplaceTypeFromFeed(val) {
  if (typeof val !== 'string') return undefined;
  const s = val.trim().toLowerCase();
  if (s === 'remote') return 'Remote';
  if (s === 'hybrid') return 'Hybrid';
  if (s === 'onsite' || s === 'on-site') return 'Onsite';
  return undefined;
}

/**
 * The pay band of a feed job rendered as web-ui's display salary string, or ''
 * (the web-ui row keeps `salary` a string for the client filter). Only an
 * ANNUAL band counts (`comp_period` is "year", or null, which the feed defines
 * as annual): an hourly or monthly one is not annual and is not converted.
 * Bounds must be numbers above 0; a one-sided band fills the other bound.
 * Currency is the feed's 3-letter code, upper-cased, omitted when the feed
 * gives none. (Parent #7699 — always on.)
 * @param {any} j
 * @returns {string}
 */
function salaryOf(j) {
  const period = j.comp_period;
  if (period != null && period !== 'year') return '';
  const bound = (v) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : undefined);
  const lo = bound(j.comp_min);
  const hi = bound(j.comp_max);
  if (lo === undefined && hi === undefined) return '';
  const min = Math.min(lo ?? hi, hi ?? lo);
  const max = Math.max(lo ?? hi, hi ?? lo);
  const code = typeof j.comp_currency === 'string' ? j.comp_currency.trim().toUpperCase() : '';
  const currency = /^[A-Z]{3}$/.test(code) ? code : '';
  const span = min !== max ? `${min} - ${max}` : String(min);
  return currency ? `${span} ${currency}` : span;
}

/**
 * The employer's own posting from a job detail: its `apply.url` when the apply
 * is `external`, https, and not on speedrun's own host (its subdomains count
 * as the feed host). Null otherwise (`onsite` means the candidate applies on
 * the job page itself).
 * @param {any} detail
 * @returns {string | null}
 */
export function applyUrlOf(detail) {
  const apply = detail?.apply;
  if (apply?.kind !== 'external' || typeof apply.url !== 'string') return null;
  try {
    const parsed = new URL(apply.url.trim());
    const onFeedHost = parsed.hostname === TRUSTED_HOST || parsed.hostname.endsWith(`.${TRUSTED_HOST}`);
    return parsed.protocol === 'https:' && !onFeedHost ? parsed.href : null;
  } catch {
    return null;
  }
}

/**
 * Normalize one raw speedrun-talent-network job into the rich web-ui job shape,
 * or null when a required field is missing. Field mapping:
 *   - title:    `title`, trimmed (postings without one are dropped).
 *   - url:      `url` — host-locked to speedrun-talent-network.com over HTTPS
 *               (the dedup key). An off-host / non-HTTPS / malformed url drops
 *               the posting.
 *   - company:  `company`, falling back to the entry name, then a constant.
 *   - location: `location`; "Remote" appended when `remote` is true.
 *   - workplaceType: the feed's dedicated `workplace_type` ("Remote", "Hybrid",
 *               "OnSite", "Onsite") case-insensitive; the legacy `remote`
 *               boolean is the fallback (web-ui keeps the field always set,
 *               unlike the parent, which omits it for null — parent #7661).
 *   - isRemote: workplaceType === 'Remote' (so workplace_type outranks the
 *               legacy boolean).
 *   - salary:   the ANNUAL comp band from comp_min / comp_max / comp_currency
 *               as web-ui's display string ('150000 - 200000 USD'), or ''
 *               (parent #7699 — always on).
 *   - date:     `published_at` ISO → 'YYYY-MM-DD' ('' when absent/unparseable).
 *   - id:       'a16z-speedrun-talent-' + the feed's own posting id, falling
 *               back to the url; the detail reader recovers the feed id from
 *               it.
 *
 * Exported for unit tests.
 * @param {any} j
 * @param {string} [fallbackCompany]
 * @returns {object|null}
 */
export function normalizeSpeedrunJob(j, fallbackCompany = '') {
  if (!j || typeof j !== 'object') return null;

  const title = typeof j.title === 'string' ? j.title.trim() : '';
  if (!title) return null;

  let url = '';
  const rawUrl = typeof j.url === 'string' ? j.url.trim() : '';
  if (rawUrl) {
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol === 'https:' && parsed.hostname === TRUSTED_HOST) url = parsed.href;
    } catch {
      // malformed URL → leave url = '' → dropped below
    }
  }
  if (!url) return null;

  const company =
    typeof j.company === 'string' && j.company.trim()
      ? j.company.trim()
      : typeof fallbackCompany === 'string' && fallbackCompany.trim()
        ? fallbackCompany.trim()
        : 'a16z speedrun talent network';

  const workplaceType = workplaceTypeFromFeed(j.workplace_type) ?? (j.remote === true ? 'Remote' : 'Onsite');
  const isRemote = workplaceType === 'Remote';
  const base = typeof j.location === 'string' ? j.location.trim() : '';
  const location = [base, j.remote === true ? 'Remote' : ''].filter(Boolean).join(', ');

  return {
    id: `a16z-speedrun-talent-${coerceId(j.id) || url}`,
    title,
    company,
    url,
    salary: salaryOf(j),
    location,
    isRemote,
    workplaceType,
    relocates: false,
    date: publishedToDate(j.published_at),
    snippet: '',
    source: 'a16z-speedrun-talent',
  };
}

/**
 * Map one page's API JSON (`{ jobs: [...] }`) into deduped web-ui jobs (dedup
 * key: url). Tolerates a missing/non-array `jobs` by returning []. Exported for
 * tests. The fetch loop performs its own cross-page dedup and its own explicit
 * response-shape check (so a malformed first page fails loudly).
 * @param {any} json parsed API response for a single page
 * @param {number} [maxResults] cap on returned jobs
 * @param {string} [fallbackCompany] company name used when a row omits `company`
 */
export function parseSpeedrunJobs(json, maxResults = MAX_RESULTS, fallbackCompany = '') {
  const records = Array.isArray(json?.jobs) ? json.jobs : [];
  const out = [];
  const seen = new Set();
  for (const rec of records) {
    if (out.length >= maxResults) break;
    const job = normalizeSpeedrunJob(rec, fallbackCompany);
    if (job && !seen.has(job.url)) {
      seen.add(job.url);
      out.push(job);
    }
  }
  return out;
}

/**
 * The feed id a row carries: the row id is `a16z-speedrun-talent-<feedId>` and
 * falls back to the posting url when the feed gave no id, so a suffix equal to
 * the row's own url means "no feed id". (The web-ui row shape has no
 * externalId field — the feed id is recoverable from the row id instead.)
 * @param {any} job
 * @returns {string|undefined}
 */
function feedIdOf(job) {
  const id = typeof job?.id === 'string' ? job.id : '';
  if (!id.startsWith(ROW_ID_PREFIX)) return undefined;
  const rest = id.slice(ROW_ID_PREFIX.length);
  return rest && rest !== job.url ? rest : undefined;
}

/**
 * The detail endpoint for one feed id: the listing base's origin + path with
 * the encoded id appended and the same source tag. The host is re-checked by
 * assertSpeedrunUrl before the request.
 * @param {string} feedUrl
 * @param {string} encodedId already URI-encoded feed id
 * @returns {string}
 */
function detailUrlFor(feedUrl, encodedId) {
  const base = new URL(feedUrl);
  return `${base.origin}${base.pathname.replace(/\/+$/, '')}/${encodedId}?source=career-ops`;
}

/**
 * Read the detail of the first `limit` listed jobs, five at a time with a
 * pause between batches (parent #7699, opt-in): `description_text` becomes the
 * row's description (bounded at DESCRIPTION_CAP) and snippet (a short teaser,
 * SNIPPET_CAP), and an external https apply url that is not on the feed host
 * replaces the job's url. A detail that fails keeps the job as listed; the
 * failures are counted in one warning.
 * @param {any[]} jobs
 * @param {number} limit
 * @param {{ feedUrl: string, fetchImpl: Function, signal?: AbortSignal,
 *           sleep: (ms: number, signal?: AbortSignal) => Promise<void>,
 *           fallbackCompany: string }} env
 */
async function enrichFromDetails(jobs, limit, env) {
  const { feedUrl, fetchImpl, signal, sleep, fallbackCompany } = env;
  // A job with no feed id, or whose id cannot be encoded (a lone surrogate),
  // keeps the list's fields.
  const due = jobs
    .filter((job) => {
      const id = feedIdOf(job);
      return id !== undefined && safeEncodeURIComponent(id) !== null;
    })
    .slice(0, limit);
  let failed = 0;
  for (let i = 0; i < due.length; i += DETAIL_BATCH) {
    if (i > 0) await sleep(INTER_BATCH_DELAY_MS, signal);
    await Promise.all(due.slice(i, i + DETAIL_BATCH).map(async (job) => {
      try {
        const id = /** @type {string} */ (feedIdOf(job));
        const url = assertSpeedrunUrl(detailUrlFor(feedUrl, /** @type {string} */ (safeEncodeURIComponent(id))));
        const json = await fetchJsonWithRetry(fetchImpl, url, {
          signal,
          redirect: 'error',
          headers: { accept: 'application/json', 'user-agent': BROWSER_LIKE_USER_AGENT },
          sleep,
        });
        const detail = json?.job;
        if (!detail || typeof detail !== 'object' || detail.status === 'closed') return;
        const text = typeof detail.description_text === 'string' ? detail.description_text.trim() : '';
        if (text) {
          // Cap-only, like ashby's plain-text body: description_text is plain
          // already, so htmlToText would only eat legitimate `<…>`. The text
          // lands in `snippet` (the client's keyword haystack) and
          // `description` (what the scanner's content filter reads) alike.
          job.description = text.slice(0, DESCRIPTION_CAP);
          job.snippet = text.slice(0, SNIPPET_CAP);
        }
        const apply = applyUrlOf(detail);
        if (apply) job.url = apply;
      } catch {
        failed++;
      }
    }));
  }
  if (failed) {
    const label = fallbackCompany || 'a16z speedrun talent network';
    console.error(`⚠️  a16z-speedrun-talent: ${label} — ${failed} of ${due.length} job details not read; those jobs keep the list's fields`);
  }
}

/**
 * Build the `?page=N&source=career-ops[&q=...][&filters…]` URL for a page off
 * the base endpoint, robust to a base that already carries query params (e.g.
 * an override). Pagination is 0-indexed; validated filter pairs ride every
 * page (parent #7699).
 * @param {string} base
 * @param {number} page
 * @param {string|null} q
 * @param {Array<[string, string]>} [filters]
 */
function pageUrl(base, page, q, filters = []) {
  const u = new URL(base);
  u.searchParams.set('page', String(page));
  u.searchParams.set('source', 'career-ops');
  if (q) u.searchParams.set('q', q);
  for (const [key, value] of filters) u.searchParams.set(key, value);
  return u.toString();
}

/**
 * Fetch + normalize the a16z speedrun talent-network listing from the REST API.
 * Pages through `{base}?page=N` (0-indexed), dedups across pages, and stops at
 * the last page (short page or `total_pages` reached). Iteration is bounded by
 * min(total_pages, max_pages), with max_pages hard-capped at 1000. The first
 * page is a shape-change canary (missing/non-array `jobs` throws); a later page
 * that fails or is malformed is fail-soft (returns whatever was collected).
 * A sweep cut by max_pages is marked `truncated: { reason: 'page-cap' }` on the
 * RETURNED array (parent #7133). The opt-in settings are read before any
 * request, so a bad filter/detail setting fails the scan up front; with
 * `fetchDetails: true` the first `detailLimit` jobs are enriched from their
 * detail endpoint, five at a time (parent #7699).
 *
 * @param {string} feedUrl base jobs endpoint (adapter default: FEED_URL)
 * @param {{ fetchImpl?: Function, signal?: AbortSignal, company?: object,
 *           pageDelayMs?: number,
 *           sleep?: (ms: number, signal?: AbortSignal) => Promise<void> }} [opts]
 * @returns {Promise<object[]>}
 */
export async function fetchSpeedrunTalent(feedUrl = FEED_URL, opts = {}) {
  const { fetchImpl = fetch, signal, company = {}, pageDelayMs = PAGE_DELAY_MS, sleep = delay } = opts;
  assertSpeedrunUrl(feedUrl);

  const maxPages = resolveMaxPages(company);
  const q = resolveQuery(company);
  const fallbackCompany = typeof company.name === 'string' ? company.name : '';
  // Opt-in settings (parent #7699) are read BEFORE any request: an unknown
  // filter name or a bad detail setting must fail the scan up front, never
  // after it has already read pages of the unfiltered board.
  const filters = resolveFilters(company);
  const { fetchDetails, detailLimit } = resolveDetails(company);

  const jobs = [];
  const seen = new Set();
  let capCut = false;

  for (let page = 0; page < maxPages; page++) {
    if (page > 0 && pageDelayMs > 0) await delay(pageDelayMs, signal);
    const url = assertSpeedrunUrl(pageUrl(feedUrl, page, q, filters));

    let json;
    try {
      // This board paginates into the hundreds of pages, so a single transient
      // upstream blip mid-sweep used to abort the whole provider and return
      // NOTHING. Retry transient failures (429/5xx/timeout);
      // a permanent 4xx is not retried. Once retries are exhausted the error
      // propagates here and the page-0-throw / later-page-keep-partials rule
      // below decides the outcome (web-ui dead-board contract).
      json = await fetchJsonWithRetry(fetchImpl, url, {
        signal,
        redirect: 'error',
        headers: { accept: 'application/json', 'user-agent': BROWSER_LIKE_USER_AGENT },
        retryDelayMs: pageDelayMs > 0 ? pageDelayMs : 500,
      });
    } catch (err) {
      if (page === 0) throw err;
      break; // later-page failure is non-fatal (per-page fail-soft)
    }

    if (!json || !Array.isArray(json.jobs)) {
      // First page: a missing/non-array `jobs` is a response-shape change — fail
      // loudly. A later page failing the same way is fail-soft: keep what we have.
      if (page === 0) {
        throw new Error(
          `a16z-speedrun-talent: unexpected API response on page ${page} — expected { jobs: [...] }, got keys: [${json ? Object.keys(json).join(', ') : 'null'}]`,
        );
      }
      break;
    }

    const rawCount = json.jobs.length;
    for (const job of parseSpeedrunJobs(json, MAX_RESULTS, fallbackCompany)) {
      if (!seen.has(job.url)) {
        seen.add(job.url);
        jobs.push(job);
      }
    }

    // Stop at the last page. Termination priority (#2547):
    //   1. An empty page always ends iteration — nothing left, and it bounds a
    //      feed that over-reports total_pages instead of burning requests.
    //   2. The feed's own total_pages when present and positive. A 49/50 page
    //      from a board that rotated a listing mid-sweep is NOT the last page;
    //      treating a short page as terminal ended the sweep silently. A
    //      non-positive total_pages counts as absent (a feed reporting 0
    //      alongside real rows contradicts itself; the rows win).
    //   3. A short page, only as the fallback when total_pages is absent/≤0.
    if (rawCount === 0) break;
    if (Number.isInteger(json.total_pages) && json.total_pages > 0) {
      if (page + 1 >= json.total_pages) break;
    } else if (rawCount < PER_PAGE) {
      break;
    }
    // Cap warning: the feed had more pages than we were allowed to read — surface
    // it with the fix (same pattern as jibeapply/workday). Either hard bound
    // (max_pages or the defensive MAX_RESULTS job ceiling) can stop the sweep
    // here; the MAX_RESULTS break must not skip the mark when it coincides with
    // the last allowed page.
    const hitPageCap = page + 1 >= maxPages;
    const hitResultCap = jobs.length >= MAX_RESULTS;
    if ((hitPageCap || hitResultCap) && Number.isInteger(json.total_pages) && json.total_pages > page + 1) {
      const name = fallbackCompany || 'a16z speedrun talent network';
      const where = hitPageCap ? `max_pages=${maxPages}` : `the ${MAX_RESULTS}-job ceiling`;
      console.error(
        `⚠️  a16z-speedrun-talent: ${name} truncated at ${where} (${jobs.length} of ${Number.isInteger(json.total) ? json.total : 'many'} jobs) — raise max_pages on this entry or narrow with q: for more`,
      );
      // The same cut marks the result, so the scan logs the board partial
      // instead of whole (parent #7133). The tag lands on the RETURNED array —
      // jobs.slice below creates a new one, so a tag set on `jobs` here would
      // be lost; capCut carries it past the slice.
      capCut = true;
    }
    if (hitResultCap) break;
  }

  const out = jobs.slice(0, MAX_RESULTS);
  if (capCut) markTruncated(out, 'page-cap', { fetched: out.length });
  // Detail enrichment (parent #7699) mutates the listed rows in place — after
  // the slice, so only rows that survive the defensive MAX_RESULTS bound are
  // read.
  if (fetchDetails) {
    await enrichFromDetails(out, detailLimit, { feedUrl, fetchImpl, signal, sleep, fallbackCompany });
  }
  return out;
}
