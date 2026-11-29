// @ts-check
/**
 * VeloraHR source — per-company ATS hosted by Velora HR (a Spanish ATS).
 *
 * Career sites live at `https://<tenant>.career.velorahr.com/<slug>-<siteId>`
 * (e.g. `acme.career.velorahr.com/acme-123`). Auto-detects from that
 * careers_url shape; only the vendor's own hosts are read.
 *
 * The site is a Next.js page that server-renders only its first 6 offers. The
 * full list comes from the public JSON API the page itself calls for paging and
 * filters (no key, no cookie):
 *   GET https://api.velorahr.com/api/public/career-site/<siteId>/offers
 *       ?range=[0,99]&sort=["created_at","DESC"]
 *   -> { data: [offer, …], success: true } and a `Content-Range: Rest 0-99/<total>`
 *      header. <siteId> is the digit run ending the first path segment of the
 *      careers URL. The list rows already carry the full description, so no
 *      per-posting request is made.
 *
 * An unknown site id answers 200 with an empty `data` and `Content-Range: …/0`
 * — the same answer as a real board with no openings. Only the careers page
 * tells them apart (404 for an unknown id), so an empty list is checked against
 * it once: a 404 there is a loud failure, an empty board is `[]`.
 *
 * Ported from the parent's providers/velorahr.mjs (upstream #7336).
 */
import {
  fetchResponse,
  fetchTextWithRetry,
  delay,
  computeRetryDelayMs,
  spentRequestTimeout,
  REDIRECT_REFUSAL_CAUSE_MESSAGE,
  BROWSER_LIKE_USER_AGENT,
} from '../http-json.mjs';
import { requireContainer, requireArray } from './_shape.mjs';
import { countryName } from './_country.mjs';
import { htmlToText } from '../html-to-text.mjs';
import { markTruncated } from '../board-truncation.mjs';

export const TENANT_HOST_RE = /^[a-z0-9][a-z0-9-]*\.career\.velorahr\.com$/;
/** The vendor's API host — the only host the list request may target. */
export const API_HOST = 'api.velorahr.com';
/** The API root; the list URL is this root + `<siteId>/offers`. */
export const API_ROOT = `https://${API_HOST}/api/public/career-site`;

/** `<slug>-<siteId>`: the slug is whatever the tenant chose, the id the digits after its last hyphen. */
const SITE_SEGMENT_RE = /^[A-Za-z0-9_-]+-(\d{1,12})$/;
export const PAGE_SIZE = 100;
export const DEFAULT_MAX_PAGES = 20;
export const MAX_PAGES_CAP = 100;
export const INTER_PAGE_DELAY_MS = 200;

const UA = BROWSER_LIKE_USER_AGENT;

export const meta = {
  value: 'velorahr',
  label: 'VeloraHR',
  region: 'en',
};

/**
 * The parent's coerceId (providers/_ids.mjs): accept a string or a number,
 * trim it, treat empty as absent. An id that cannot be coerced returns
 * undefined rather than a placeholder, so consumers fall back to other signals
 * instead of confidently matching the wrong posting.
 * @param {unknown} raw
 * @returns {string|undefined}
 */
function coerceId(raw) {
  if (typeof raw !== 'string' && typeof raw !== 'number') return undefined;
  const s = String(raw).trim();
  return s === '' ? undefined : s;
}

/**
 * Tenant origin, careers-page path and site id from an entry's careers_url.
 * Only the hostname is trusted: the origin is rebuilt from it, and the path
 * contributes nothing but its first segment (`<slug>-<siteId>`).
 * @param {{careers_url?: unknown} | null | undefined} entry
 * @returns {{origin: string, slug: string, siteId: string} | null}
 */
export function resolveSite(entry) {
  const raw = typeof entry?.careers_url === 'string' ? entry.careers_url.trim() : '';
  if (!raw) return null;
  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' || !TENANT_HOST_RE.test(parsed.hostname)) return null;
  const slug = parsed.pathname.split('/')[1] || '';
  const m = SITE_SEGMENT_RE.exec(slug);
  if (!m) return null;
  return { origin: `https://${parsed.hostname}`, slug, siteId: m[1] };
}

/**
 * Resolve the page cap: a positive integer `max_pages` on the entry, capped at
 * MAX_PAGES_CAP. Non-integers and non-positive values are ignored.
 * @param {{max_pages?: unknown}} [entry]
 */
export function resolveMaxPages(entry) {
  const v = entry?.max_pages;
  if (Number.isInteger(v) && /** @type {number} */ (v) > 0) return Math.min(/** @type {number} */ (v), MAX_PAGES_CAP);
  return DEFAULT_MAX_PAGES;
}

/**
 * Page-N list endpoint for one site. `siteId` is config-derived and already
 * restricted to 1–12 digits, so the segment needs no further encoding.
 * @param {{siteId: string}} site
 * @param {number} offset
 */
export function apiUrlFor(site, offset) {
  const url = new URL(`${API_ROOT}/${site.siteId}/offers`);
  url.searchParams.set('range', `[${offset},${offset + PAGE_SIZE - 1}]`);
  url.searchParams.set('sort', JSON.stringify(['created_at', 'DESC']));
  return url.href;
}

/**
 * Defence-in-depth endpoint check: HTTPS on exactly the VeloraHR API host.
 * @param {string} url
 * @returns {string} the validated url
 */
export function assertVelorahrUrl(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`velorahr: invalid URL: ${url}`);
  }
  if (parsed.protocol !== 'https:') throw new Error(`velorahr: URL must use HTTPS: ${url}`);
  if (parsed.port !== '') throw new Error(`velorahr: a non-default port is not allowed: ${url}`);
  if (parsed.hostname !== API_HOST) {
    throw new Error(`velorahr: untrusted hostname "${parsed.hostname}" — must be ${API_HOST}`);
  }
  return url;
}

/** `work_mode` as the API states it (Spanish), accent-stripped and lowercased. */
const WORK_MODE = /** @type {Record<string, string>} */ ({
  remoto: 'Remote',
  hibrido: 'Hybrid',
  presencial: 'Onsite',
});

/** @param {unknown} v */
function workplaceOf(v) {
  if (typeof v !== 'string') return '';
  return WORK_MODE[v.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')] || '';
}

/** @param {unknown} value @returns {string} */
function isoDate(value) {
  if (typeof value !== 'string' || !value.trim()) return '';
  return Number.isNaN(Date.parse(value)) ? '' : value.trim();
}

/**
 * The API's own offer id as a canonical decimal string: a positive integer
 * (number or decimal string), nothing else.
 * @param {unknown} id
 * @returns {string | undefined}
 */
function offerId(id) {
  const s = coerceId(id);
  return s !== undefined && /^[1-9][0-9]{0,15}$/.test(s) ? s : undefined;
}

/**
 * Parse one page of the offers API into normalized web-ui scan rows.
 * Exported for unit tests.
 *
 *   { data: [{ id, clean_title, title, city, province, country, work_mode,
 *              description_html, requirements_html, created_at, … }] }
 *
 * - A 200 that no longer speaks this envelope THROWS (a malformed 200 must
 *   never read as a healthy-but-empty board).
 * - url: `<origin>/<slug>/offers/<id>` — built from the payload `id`, which
 *   must be a positive integer (so it needs no escaping, as the slug,
 *   restricted by SITE_SEGMENT_RE, does not either). A row without one, or
 *   without a title, is dropped.
 * - title: `clean_title`, or `title` when `clean_title` is blank (`title`
 *   carries the tenant's internal requisition code in brackets). Each
 *   candidate is trimmed on its own, so a blank `clean_title` does not shadow
 *   a usable `title`.
 * - location: `City, Province, Country-name`, the province omitted when it
 *   merely repeats the city; an unresolvable country code stays as given.
 * - listingIdentity: `velorahr` / site id / payload `id`, omitted when the raw
 *   `id` is a string with surrounding whitespace (identity ids are never
 *   trimmed; the row keeps its URL and falls back to URL dedup).
 *
 * @param {any} json
 * @param {{companyName: string, origin: string, slug: string, siteId: string}} site
 * @returns {{jobs: Array<Record<string, any>>, rawCount: number}}
 */
export function parseVeloraHrPage(json, site) {
  const label = `velorahr: unexpected response for ${site.companyName}`;
  requireContainer(json, label, 'data');
  const rows = requireArray(json.data, label);
  const jobs = [];
  for (const o of rows) {
    if (!o || typeof o !== 'object') continue;
    const title = [o.clean_title, o.title].map((t) => (typeof t === 'string' ? t.trim() : '')).find(Boolean) || '';
    const id = offerId(o.id);
    const padded = typeof o.id === 'string' && o.id !== o.id.trim();
    if (!title || !id) continue;

    const country = typeof o.country === 'string' && o.country.trim() ? o.country.trim() : '';
    const province = typeof o.province === 'string' ? o.province.trim() : '';
    const city = typeof o.city === 'string' ? o.city.trim() : '';
    // `province` repeats `city` in the common case (Madrid, Madrid).
    const location = [
      city,
      province.toLowerCase() !== city.toLowerCase() ? province : '',
      country ? countryName(country) || country : '',
    ].filter(Boolean).join(', ');

    const workplaceType = workplaceOf(o.work_mode);
    const description = htmlToText([o.description_html, o.requirements_html]
      .filter((s) => typeof s === 'string').join(' '));
    const listingIdentity = padded
      ? undefined
      : { ats_provider: 'velorahr', board_slug: site.siteId, posting_id: id };

    jobs.push({
      id: `velorahr-${id}`,
      title,
      company: site.companyName,
      url: `${site.origin}/${site.slug}/offers/${id}`,
      salary: '',
      location,
      isRemote: workplaceType === 'Remote',
      workplaceType,
      relocates: false,
      date: isoDate(o.created_at),
      snippet: '',
      description,
      source: 'velorahr',
      ...(listingIdentity ? { listingIdentity } : {}),
    });
  }
  return { jobs, rawCount: rows.length };
}

/**
 * Whether a failed list/text request is transient — the same policy
 * `fetchJsonWithRetry`/`fetchTextWithRetry` apply (429, any 5xx, or a
 * status-less network/timeout error; a refused redirect, an SSRF-guard refusal
 * and a spent scan timeout are deterministic and never retried).
 * @param {any} err
 */
function isTransient(err) {
  const status = err && typeof err.status === 'number' ? err.status : undefined;
  const redirectRefusal = status === undefined
    && err instanceof TypeError
    && err?.cause?.message === REDIRECT_REFUSAL_CAUSE_MESSAGE;
  const ssrfRefusal = status === undefined && err?.ssrfRefused === true;
  const spentTimeout = spentRequestTimeout(err);
  return !redirectRefusal && !ssrfRefusal && !spentTimeout
    && (status === undefined || status === 429 || status >= 500);
}

/**
 * Response-returning fetch with the shared transient-retry policy. web-ui's
 * `fetchResponse` (http-json.mjs) hands back `{ status, headers, text() }` but
 * has no retrying sibling, and this source needs the `Content-Range` header on
 * every page, so the loop is written here on top of the guarded transport.
 * @param {typeof fetch} fetchImpl
 * @param {string} url
 * @param {{ retries?: number, retryDelayMs?: number, maxDelayMs?: number,
 *           sleep?: (ms: number, signal?: AbortSignal) => Promise<void>,
 *           signal?: AbortSignal, headers?: Record<string,string>,
 *           redirect?: 'error'|'follow'|'manual' }} [opts]
 */
async function fetchResponseWithRetry(fetchImpl, url, opts = {}) {
  const {
    retries = 2, retryDelayMs = 500, maxDelayMs = 8000,
    sleep = delay, signal, ...rest
  } = opts;
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      return await fetchResponse(fetchImpl, url, { ...rest, signal });
    } catch (err) {
      lastErr = err;
      if (err !== null && (typeof err === 'object' || typeof err === 'function')) {
        /** @type {any} */ (err).attempts = attempt + 1;
      }
      if (!isTransient(err) || attempt === retries || signal?.aborted) throw err;
      await sleep(computeRetryDelayMs({
        attempt,
        baseDelayMs: retryDelayMs,
        maxDelayMs,
        retryAfter: /** @type {any} */ (err)?.retryAfter,
      }), signal);
    }
  }
  throw lastErr;
}

/**
 * Fetch + normalize one VeloraHR board (paginated over the public offers API).
 *
 * The walk reads the offered page size (100) and the total from THIS page's
 * `Content-Range` header — a page without a usable header must not keep driving
 * the stop from an earlier page's number. It ends on an empty page or when the
 * offset reaches the reported total (a short page when none is reported). An
 * empty page short of the reported total is an incomplete read (`short-page`),
 * a stop at the page ceiling is `page-cap` — both marked through the canonical
 * partial-read shape (board-truncation.mjs). A page that fails after retry
 * fails the whole board: a partial list would read as a complete one.
 *
 * @param {string | null} endpoint - the page-0 API URL from the adapter (asserted here).
 * @param {{ fetchImpl?: typeof fetch, signal?: AbortSignal, company?: object,
 *           delayMs?: number, sleep?: (ms: number, signal?: AbortSignal) => Promise<void>,
 *           retries?: number, retryDelayMs?: number }} [opts]
 * @returns {Promise<Array<Record<string, any>>>} normalized scan rows
 */
export async function fetchVelorahr(endpoint, opts = {}) {
  const {
    fetchImpl = fetch,
    signal,
    company,
    delayMs = INTER_PAGE_DELAY_MS,
    // Injectable so the inter-page pacing is testable without a real wait
    // (the smartrecruiters source takes the same option).
    sleep = delay,
    retries = 2,
    retryDelayMs = 500,
  } = opts;
  const entry = /** @type {any} */ (company) ?? {};
  const site = resolveSite(entry);
  if (!site) {
    throw new Error(`velorahr: cannot derive the site from careers_url for ${entry.name} — expected https://<tenant>.career.velorahr.com/<slug>-<siteId>`);
  }
  if (endpoint) assertVelorahrUrl(endpoint);

  const parseSite = { companyName: entry.name || site.slug, ...site };
  const maxPages = resolveMaxPages(entry);
  const headers = { 'User-Agent': UA, Accept: 'application/json' };
  const requestOpts = { signal, redirect: /** @type {'error'} */ ('error'), headers, retries, retryDelayMs };

  const jobs = [];
  const seen = new Set();
  let offset = 0;
  let total = null;
  let hitCap = false;
  let rawTotal = 0; // rows the source returned, before filtering
  let shortRead = false;
  for (let page = 0; page < maxPages; page++) {
    if (page > 0 && delayMs > 0) await sleep(delayMs, signal);
    const res = await fetchResponseWithRetry(fetchImpl, apiUrlFor(site, offset), requestOpts);
    let json;
    try {
      json = JSON.parse(await res.text());
    } catch {
      throw new Error(`velorahr: ${entry.name} returned a body that is not JSON`);
    }
    const { jobs: pageJobs, rawCount } = parseVeloraHrPage(json, parseSite);
    // The total is this page's own: a page without a usable header must not
    // keep driving the stop from an earlier page's number.
    const reported = /\/(\d+)\s*$/.exec(res.headers?.get?.('content-range') ?? '');
    total = reported ? Number(reported[1]) : null;
    for (const job of pageJobs) {
      if (seen.has(job.url)) continue;
      seen.add(job.url);
      jobs.push(job);
    }
    offset += rawCount;
    rawTotal += rawCount;
    if (rawCount === 0 && total !== null && offset < total) shortRead = true;
    const done = rawCount === 0 || (total !== null ? offset >= total : rawCount < PAGE_SIZE);
    if (done) break;
    // Reaching the last allowed page without a natural end is a ceiling stop.
    if (page === maxPages - 1) hitCap = true;
  }

  if (hitCap) {
    console.error(`⚠️  velorahr: ${entry.name} truncated at max_pages=${maxPages} (${jobs.length}${total !== null ? ` of ${total}` : ''} offers) — raise max_pages on this entry for more`);
    markTruncated(jobs, 'page-cap', total !== null ? { fetched: jobs.length, total } : { fetched: jobs.length });
  }

  if (shortRead) {
    console.error(`⚠️  velorahr: ${entry.name} returned an empty page at offset ${offset} of ${total} reported offers — the list is incomplete`);
    markTruncated(jobs, 'short-page', { fetched: jobs.length, total: /** @type {number} */ (total) });
  }

  // Total 0 is also the answer for an unknown site id: only the careers page
  // (404 when the id is wrong) tells a real empty board from a typo. Decided on
  // the rows the source returned — rows that all failed to parse are not an
  // empty answer.
  if (rawTotal === 0) {
    await fetchTextWithRetry(fetchImpl, `${site.origin}/${site.slug}`, {
      signal,
      redirect: 'error',
      headers: { 'User-Agent': UA },
      retries,
      retryDelayMs,
    });
  }
  return jobs;
}
