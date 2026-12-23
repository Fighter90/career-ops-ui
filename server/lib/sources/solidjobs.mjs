// @ts-check
/**
 * SolidJobs source — hits the public offers API.
 *   GET https://solid.jobs/public-api/offers/<division>
 *
 * Implements the web-ui source
 * contract. Single fixed origin, so the SSRF defence pins hostname to solid.jobs
 * AND requires the /public-api/offers/ path prefix, plus `redirect:'error'`.
 * Divisions: it, engineering, marketing, sales, hr, logistics, finances, other.
 *
 * The response carries `{ jobs, pageIndex, pageSize, totalCount, totalPages }`
 * and holds at most `pageSize` (500) offers. Every page of the division is
 * read, not just the first response (parent #8222): later pages are requested
 * with `&pageSize=<n>&pageIndex=<k>` — pageIndex is ignored unless pageSize is
 * sent too — until a short or empty page ends the walk. The reported totals
 * are not trusted, and the walk is bounded by the entry's `max_pages` (default
 * DEFAULT_MAX_PAGES, hard ceiling MAX_PAGES_CAP) with a courtesy pause between
 * pages. A board cut off by the cap is tagged `page-cap` via markTruncated so
 * the scan presents it as partial instead of whole; a later page that fails or
 * returns a malformed body keeps the pages already read and is tagged
 * `fetch-error`, while a first-page failure still throws.
 *
 * Used by the solidjobs adapter (server/lib/portals/adapters/solidjobs.mjs).
 */
import { fetchJsonWithRetry, delay } from '../http-json.mjs';
import { markTruncated } from '../board-truncation.mjs';

export const SOLIDJOBS_HOST = 'solid.jobs';
const REMOTE_RE = /remote|anywhere|home\s*office/i;

// Page-walk bounds (parent #8222): 10 pages × 500 offers covers every division
// seen live; an entry may raise `max_pages` up to MAX_PAGES_CAP.
export const DEFAULT_MAX_PAGES = 10;
export const MAX_PAGES_CAP = 50;
export const INTER_PAGE_DELAY_MS = 200;

export const meta = {
  value: 'solidjobs',
  label: 'SolidJobs',
  region: 'en',
};

/** True when `raw` is a usable SolidJobs public-api offers URL. */
export function isSolidJobsUrl(raw) {
  if (typeof raw !== 'string' || !raw) return false;
  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    return false;
  }
  return parsed.protocol === 'https:'
    && parsed.hostname === SOLIDJOBS_HOST
    && parsed.pathname.startsWith('/public-api/offers/');
}

/** Defence-in-depth check on the endpoint built by the adapter. */
export function assertSolidJobsUrl(url) {
  if (!isSolidJobsUrl(url)) {
    throw new Error(`solidjobs: untrusted or malformed offers URL (must be https://solid.jobs/public-api/offers/<division>): ${url}`);
  }
  return url;
}

/**
 * Page cap for an entry: a positive integer `max_pages` up to MAX_PAGES_CAP;
 * DEFAULT_MAX_PAGES otherwise. Read off the portals entry the scanner threads
 * in as `opts.company`, like smartrecruiters/google/ibm.
 * @param {{ max_pages?: unknown }} [company]
 * @returns {number}
 */
function resolveMaxPages(company) {
  const v = company?.max_pages;
  return Number.isInteger(v) && v > 0 ? Math.min(v, MAX_PAGES_CAP) : DEFAULT_MAX_PAGES;
}

/**
 * The documented envelope of one offers page. Throws on an unexpected shape so
 * a silent endpoint change surfaces as an error (never as an empty board).
 * @param {any} json
 * @returns {any[]} the raw offers
 */
function requireJobsArray(json) {
  if (!json || !Array.isArray(json.jobs)) {
    throw new Error(`solidjobs: unexpected API response — expected { jobs: [...] }, got keys: [${json ? Object.keys(json).join(', ') : 'null'}]`);
  }
  return json.jobs;
}

/**
 * One offer → one web-ui scan row. Exported indirectly through
 * parseSolidJobsResponse; kept as a helper so the page walk can map the
 * offers it collected after deduping them by URL.
 * @param {{ title?: string, url?: string, company?: string, locations?: string | string[] }} j
 * @param {string} companyName fallback company name
 */
function solidJobsRow(j, companyName) {
  const url = j.url.trim();
  const location = Array.isArray(j.locations)
    ? j.locations.join(', ')
    : (typeof j.locations === 'string' ? j.locations : '');
  const isRemote = REMOTE_RE.test(location) || REMOTE_RE.test(j.title || '');
  return {
    id: `solidjobs-${url}`,
    title: j.title || '',
    company: j.company || companyName || '',
    url,
    salary: '',
    location,
    isRemote,
    workplaceType: isRemote ? 'Remote' : 'Onsite',
    relocates: false,
    date: '',
    snippet: '',
    source: 'solidjobs',
  };
}

/**
 * Parse a SolidJobs `/public-api/offers/<division>` response (one page).
 * Exported for tests. Shape: `{ jobs: [{ title, url, company?, locations?: string|string[] }] }`.
 *
 * @param {any} json
 * @param {string} companyName fallback company name
 */
export function parseSolidJobsResponse(json, companyName) {
  return requireJobsArray(json)
    .filter((j) => j && typeof j === 'object' && typeof j.url === 'string' && j.url.trim() !== '')
    .map((j) => solidJobsRow(j, companyName));
}

/**
 * Fetch + normalize EVERY page of a SolidJobs division feed (parent #8222).
 * @param {string} apiUrl `https://solid.jobs/public-api/offers/<division>` (from buildEndpoint)
 * @param {{ fetchImpl?: Function, signal?: AbortSignal, sleep?: Function,
 *           company?: { name?: string, max_pages?: number } }} [opts]
 */
export async function fetchSolidJobs(apiUrl, opts = {}) {
  const { fetchImpl = fetch, signal, sleep = delay, company = {} } = opts;
  assertSolidJobsUrl(apiUrl);
  const maxPages = resolveMaxPages(company);

  /** @type {Array<{ title?: string, url?: string, company?: string, locations?: string | string[] }>} */
  const offers = [];
  const seen = new Set();
  let pageSize = null;
  let stopReason = 'cap';
  for (let page = 0; page < maxPages; page++) {
    let pageUrl = apiUrl;
    if (page > 0) {
      // Many list requests to one public API host: space the pages out. The
      // same injectable sleep also drives the retry backoff below.
      await sleep(INTER_PAGE_DELAY_MS, signal);
      const next = new URL(apiUrl);
      next.searchParams.set('pageSize', String(pageSize));
      next.searchParams.set('pageIndex', String(page));
      pageUrl = assertSolidJobsUrl(next.href);
    }
    // redirect:'error' prevents SSRF via server-side redirects; a failed page
    // is retried inside the wrapper instead of dropping the whole board.
    let json;
    let pageJobs;
    try {
      json = await fetchJsonWithRetry(fetchImpl, pageUrl, {
        signal,
        headers: { accept: 'application/json' },
        redirect: 'error',
        sleep,
      });
      pageJobs = requireJobsArray(json);
    } catch (err) {
      // The first page failing is the board's real state: propagate it so the
      // scan records a dead board instead of "live but empty". An abort always
      // propagates. A failed or broken later page keeps the pages already read.
      if (page === 0 || signal?.aborted) throw err;
      console.error(`⚠️  solidjobs: ${company.name || 'board'} stopped at page ${page} (${offers.length} offers so far): ${err?.message ?? err}`);
      stopReason = 'fetch-error';
      break;
    }
    for (const j of pageJobs) {
      const key = j && typeof j === 'object' && typeof j.url === 'string' ? j.url.trim() : '';
      if (key && seen.has(key)) continue;
      if (key) seen.add(key);
      offers.push(j);
    }
    if (page === 0) pageSize = Number.isInteger(json.pageSize) && json.pageSize > 0 ? json.pageSize : pageJobs.length;
    // Stop on the offers that actually arrive: an empty or short page is the
    // end. The reported totals are not trusted, and maxPages bounds the loop.
    if (pageJobs.length === 0 || pageJobs.length < pageSize) {
      stopReason = 'complete';
      break;
    }
  }
  if (stopReason === 'cap') {
    console.error(`⚠️  solidjobs: ${company.name || 'board'} truncated at max_pages=${maxPages} (${offers.length} offers)`);
  }

  const result = offers
    .filter((j) => j && typeof j === 'object' && typeof j.url === 'string' && j.url.trim() !== '')
    .map((j) => solidJobsRow(j, company.name || ''));
  if (stopReason === 'cap') markTruncated(result, 'page-cap', { fetched: result.length });
  else if (stopReason === 'fetch-error') markTruncated(result, 'fetch-error', { fetched: result.length });
  return result;
}
