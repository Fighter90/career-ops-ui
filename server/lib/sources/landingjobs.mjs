/**
 * Landing.jobs source — board-wide tech/Europe-focused aggregator feed.
 *   GET https://landing.jobs/api/v1/jobs?offset=N → JSON array (≤ PAGE_SIZE rows)
 *
 * Implements the
 * web-ui source contract.
 *
 * v1.242.0: the fetch was a single un-parameterized GET, which the API caps
 * at the first 50 postings. The walk now pages `?offset=N` — the v1 API
 * ignores `limit`, `page` and `per_page` and always returns at most PAGE_SIZE
 * postings per request. Parent #8221 shaped the walk: each page is read
 * through fetchJsonWithRetry (a transient error on a later page is retried),
 * the walk ends on an empty page or a short page (the real end), a full page
 * that adds nothing new is NOT the end, the budget is the entry's
 * `max_pages` (default 10, hard cap 50), and a walk the budget stops on a
 * full page marks the result truncated (page-cap).
 *
 * NOTE: the v1 feed carries no company-name field — the employer slug only
 * appears in the posting URL path (`https://landing.jobs/at/<slug>/<job>`),
 * so `company` is derived best-effort from that slug (humanized) and falls
 * back to 'Landing.jobs'.
 *
 * Used by the landingjobs adapter (server/lib/portals/adapters/landingjobs.mjs).
 */
import { requireArray } from './_shape.mjs';

import { fetchJsonWithRetry, labeledHttpError, delay } from '../http-json.mjs';
import { markTruncated } from '../board-truncation.mjs';

const UA = 'career-ops-web-ui/1.0';

export const FEED_URL = 'https://landing.jobs/api/v1/jobs';

const TRUSTED_HOST = 'landing.jobs';
export const PAGE_SIZE = 50;          // the API's hard page size; a shorter page is the last one
export const DEFAULT_MAX_PAGES = 10;  // 500 postings without an explicit override
export const MAX_PAGES_CAP = 50;      // hard ceiling even for a max_pages override
export const INTER_PAGE_DELAY_MS = 200;

export const meta = {
  value: 'landingjobs',
  label: 'Landing.jobs',
  region: 'en',
};

/**
 * SSRF guard — throws unless host is landing.jobs over HTTPS.
 * @param {string} u
 * @returns {string} the same URL if valid
 */
export function assertLandingjobsUrl(u) {
  let parsed;
  try {
    parsed = new URL(u);
  } catch {
    throw new Error(`landingjobs: invalid URL: ${u}`);
  }
  if (parsed.protocol !== 'https:') {
    throw new Error(`landingjobs: URL must use HTTPS: ${u}`);
  }
  if (parsed.hostname !== TRUSTED_HOST) {
    throw new Error(
      `landingjobs: untrusted hostname "${parsed.hostname}" — must be ${TRUSTED_HOST}`,
    );
  }
  return u;
}

/**
 * Derive a best-effort company name from a Landing.jobs posting URL.
 * Posting URLs are `https://landing.jobs/at/<slug>/<job>`; the `<slug>` is
 * humanized (hyphens/underscores → spaces, title-cased).
 * Returns '' when the URL is not the expected `/at/<slug>/…` shape.
 * @param {string} url
 * @returns {string}
 */
export function companyFromUrl(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return '';
  }
  const segs = parsed.pathname.split('/').filter(Boolean);
  if (segs[0] !== 'at' || !segs[1]) return '';
  return segs[1]
    .replace(/[-_]+/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

// NaN-safe ISO-date → 'YYYY-MM-DD' string, or '' on failure.
function toDateStr(value) {
  if (typeof value !== 'string' || !value) return '';
  const ms = Date.parse(value);
  if (Number.isNaN(ms)) return '';
  return new Date(ms).toISOString().slice(0, 10);
}

/**
 * Map a Landing.jobs posting's gross salary fields to the salary bounds
 * ({ min, max, currency }), or undefined when the posting carries no usable
 * range. Mirrors the parent's landingSalary() (#7202) and leverSalary():
 * only a real finite non-negative number counts, a one-sided range fills the
 * missing bound from the other, bounds are ordered min<=max, and the currency
 * is trimmed + uppercased (an empty string when the feed names none). No
 * annualization: the v1 feed exposes no interval field and the figures are
 * gross annual already.
 *
 * Exported for tests.
 *
 * @param {any} j - one posting from the v1 jobs list
 * @returns {{min: number, max: number, currency: string} | undefined}
 */
export function landingSalary(j) {
  if (!j || typeof j !== 'object') return undefined;
  /** @param {unknown} v */
  const num = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : undefined);
  const lowValue = num(j.gross_salary_low);
  const highValue = num(j.gross_salary_high);
  if (lowValue === undefined && highValue === undefined) return undefined;
  const resolvedMin = /** @type {number} */ (lowValue ?? highValue);
  const resolvedMax = /** @type {number} */ (highValue ?? lowValue);
  const currency = typeof j.currency_code === 'string' ? j.currency_code.trim().toUpperCase() : '';
  return {
    min: Math.min(resolvedMin, resolvedMax),
    max: Math.max(resolvedMin, resolvedMax),
    currency,
  };
}

/**
 * Render the salary bounds into the web-ui shape's STRING `salary` field
 * ('' when there is no comp data) — the same display format lever.mjs
 * `salaryText` uses, so the client salary filter reads every source alike.
 * @param {{min: number, max: number, currency: string} | undefined} salary
 */
function salaryText(salary) {
  if (!salary) return '';
  const cur = salary.currency ? ` ${salary.currency}` : '';
  return `${salary.min}–${salary.max}${cur}`;
}

/**
 * Normalize a single Landing.jobs job object to the 12-field shape.
 * Returns null for rows that are missing required fields (title, url).
 * @param {any} j
 * @returns {object|null}
 */
function normalize(j) {
  if (!j || typeof j !== 'object') return null;

  const title = typeof j.title === 'string' ? j.title.trim() : '';
  if (!title) return null;

  // Host-lock the posting URL; drop rows with missing/off-host URLs.
  let url = '';
  const rawUrl = typeof j.url === 'string' ? j.url.trim() : '';
  if (rawUrl) {
    try {
      const p = new URL(rawUrl);
      if (p.protocol === 'https:' && p.hostname === TRUSTED_HOST) url = p.href;
    } catch {
      // malformed — leave url = '' → dropped below
    }
  }
  if (!url) return null;

  const company = companyFromUrl(url) || 'Landing.jobs';

  // Build location string from first location entry + remote flag.
  const first =
    Array.isArray(j.locations) &&
    j.locations[0] &&
    typeof j.locations[0] === 'object'
      ? j.locations[0]
      : {};
  const city = typeof first.city === 'string' ? first.city.trim() : '';
  const country =
    typeof first.country_code === 'string' ? first.country_code.trim() : '';
  const base = [city, country].filter(Boolean).join(', ');
  const isRemote = j.remote === true;
  const location = [base, isRemote ? 'Remote' : ''].filter(Boolean).join(', ');

  // Salary (L1, parent #7202) — the feed publishes a gross annual range on
  // roughly a quarter of postings. One-sided ranges fill the missing bound,
  // bounds are ordered, the currency rides along, and junk gives no salary —
  // the old code required BOTH numeric bounds and dropped the currency.
  const salary = salaryText(landingSalary(j));

  return {
    id: `landingjobs-${j.id != null ? String(j.id) : url}`,
    title,
    company,
    url,
    salary,
    location,
    isRemote,
    workplaceType: isRemote ? 'Remote' : 'Onsite',
    relocates: false,
    date: toDateStr(j.published_at) || toDateStr(j.created_at),
    snippet: '',
    source: 'landingjobs',
  };
}

/**
 * The feed URL for one page. The first page requests the bare feed URL; later
 * pages add `?offset=N` alone — the v1 API ignores `limit`, `page` and
 * `per_page` and always returns at most PAGE_SIZE postings per request.
 * URLSearchParams keeps an adapter endpoint override's own query intact.
 * @param {string} feedUrl
 * @param {number} offset
 */
export function buildFeedPageUrl(feedUrl, offset = 0) {
  const base = assertLandingjobsUrl(feedUrl);
  if (!(offset > 0)) return base;
  const parsed = new URL(base);
  parsed.searchParams.set('offset', String(offset));
  return parsed.href;
}

/**
 * Resolve the walk's page cap: a positive integer `max_pages` on the entry,
 * capped at MAX_PAGES_CAP; the default otherwise. Exported for tests
 * (parent parity — #8221, the google.mjs resolveMaxPages shape).
 * @param {any} entry
 * @returns {number}
 */
export function resolveMaxPages(entry) {
  const v = entry?.max_pages;
  if (Number.isInteger(v) && v > 0) return Math.min(v, MAX_PAGES_CAP);
  return DEFAULT_MAX_PAGES;
}

/**
 * Fetch + normalize the Landing.jobs public feed, walking ?offset= until an
 * empty page or a short page (the real end of the feed). A full page that
 * adds nothing new is NOT the end (#8221): the offsets can overlap mid-feed,
 * so the walk keeps going and dedupes each posting by its raw id (or URL when
 * the id is absent) instead. Each page is
 * read through fetchJsonWithRetry, so a transient error on a later page is
 * retried instead of failing the whole board; retries exhausted, the board
 * throws (the scanner's transient sweep then retries it whole). A walk the
 * page budget stops on a full page marks the result truncated (page-cap).
 *
 * @param {string} feedUrl
 * @param {{ fetchImpl?: Function, signal?: AbortSignal, company?: object,
 *           sleep?: (ms: number) => Promise<void> }} [opts]
 */
export async function fetchLandingjobs(feedUrl = FEED_URL, opts = {}) {
  const { fetchImpl = fetch, signal } = opts;
  assertLandingjobsUrl(feedUrl);
  const maxPages = resolveMaxPages(opts.company);
  // Test seam; the default honors the abort signal while pacing between pages.
  const sleep = opts.sleep || ((ms) => delay(ms, signal));

  /** @type {Set<unknown>} */
  const seen = new Set();
  const jobs = [];
  let offset = 0;
  for (let page = 0; page < maxPages; page += 1) {
    if (page > 0) await sleep(INTER_PAGE_DELAY_MS);
    const url = buildFeedPageUrl(feedUrl, offset);
    const rowsJson = await fetchJsonWithRetry(fetchImpl, url, {
      signal,
      redirect: 'error',
      headers: { 'User-Agent': UA, Accept: 'application/json' },
      sleep,
    }).catch((e) => { throw labeledHttpError(e, 'landingjobs'); });
    const rows = requireArray(rowsJson, 'Landing.jobs jobs');

    // An empty page is the end of the feed.
    if (rows.length === 0) return jobs;
    for (const j of rows) {
      // An id seen on an earlier page means the offsets overlapped (#8221).
      const key = j && typeof j === 'object' ? (j.id ?? j.url) : undefined;
      if (key !== undefined) {
        if (seen.has(key)) continue;
        seen.add(key);
      }
      const job = normalize(j);
      if (job) jobs.push(job);
    }
    // A short page is the real end of the feed, so nothing was cut off.
    if (rows.length < PAGE_SIZE) return jobs;
    offset += rows.length;
  }
  // Every page came back full when the budget ran out: the board goes on
  // past what was read, so the result is a cut prefix, not the whole board.
  return markTruncated(jobs, 'page-cap', { fetched: jobs.length });
}
