// @ts-check
/**
 * Kariyer.net source — Türkiye's largest job board, read board-wide.
 *
 *   tracked_companies:
 *     - name: Kariyer.net
 *       provider: kariyer
 *       careers_url: https://www.kariyer.net/is-ilanlari   # optional
 *       max_pages: 50                                      # optional, cap 100
 *       timeout_ms: 30000                                  # optional per-request budget
 *       enabled: true
 *
 * The candidate site is a Nuxt app whose own client calls a separate, auth-free
 * JSON gateway. That gateway — not the HTML — is what this source reads:
 *
 *   POST https://candidatewebapigw.kariyer.net/search
 *        { currentPage, size, sortType, sortDirection }
 *   → { statusCode: 'Success',
 *       data: { totalJobCount, currentPage,
 *               jobs: { items: [ { id, title, companyName, jobUrl,
 *                                  locationText, allLocations, locations: […],
 *                                  postingDate, showTime, jobCode, workModel,
 *                                  isSponsored, redirectedInformation }, … ] } } }
 *
 *   GET  https://candidatewebapigw.kariyer.net/job?jobId={id}
 *   → { data: { jobGeneralInformation: { qualifications,
 *                qualificationsWithHtml, … } } }
 *
 * Zero auth: no cookie, token, `Referer` or browser-API header (sending
 * `Api-Version: 1.1` is answered with 403 — never send it). The site's HTML
 * routes (`www.kariyer.net/is-ilanlari`, the posting pages) sit behind a
 * PerimeterX bot challenge and are never fetched here; only the gateway is
 * requested, and its host is pinned (`assertKariyerUrl`, `redirect: 'error'`).
 *
 * ── Complete inventory, stable walk ─────────────────────────────────────────
 * `totalJobCount` is the whole country board, and the default view IS that
 * inventory. Two properties of the walk matter:
 *
 *   1. Sort stability. The gateway's default `SmartSort` re-ranks between
 *      requests, so a walk by page boundaries both duplicates and skips rows
 *      (the parent measured 551 of 22,930 postings lost across 12 pages).
 *      `SortByDate` + `Ascending` (oldest first) is stable for the walk's
 *      duration: new postings append at the tail and cannot shift a page
 *      already read.
 *   2. Promoted pins. Three sponsored rows are pinned to the top of every page
 *      on top of `size`, so a page returns `size + 3` rows and those three
 *      repeat on every page. They are real postings: de-duplicated by URL like
 *      any other repeat, never dropped.
 *
 * The walk stops on the board's own end (an empty or short page) and is bounded
 * by `max_pages` (default 50, capped at 100 — the gateway itself clamps
 * `currentPage` above 100). A walk cut short by the page ceiling or by a page
 * that failed marks the result array with the canonical partial-read shape
 * (`markTruncated`, `server/lib/board-truncation.mjs`) so the scanner reports
 * the board as only partly read instead of presenting it as complete. A full
 * boundary page that reaches the source's own total is complete, not truncated.
 *
 * ── Posting URL ─────────────────────────────────────────────────────────────
 * A row may carry `redirectedInformation.redirectedJobUrl` — the employer's own
 * application page. That is the emitted URL, with `utm_*` stripped; the board's
 * click tracker (`stats.the-network.com`) is placement attribution and is
 * refused. The kariyer.net posting page (`https://www.kariyer.net` + `jobUrl`)
 * is the fallback. The emitted URL is display-only and is never fetched, so only
 * the API URLs are host-locked.
 *
 * ── Fields ──────────────────────────────────────────────────────────────────
 * The row is web-ui's 12-field scan shape. Parent fields with no web-ui
 * consumer are deliberately NOT emitted: `locations[]`, `country`,
 * `department`/`team`, `employmentType`, `queryScope`, `requisitionId`,
 * `listingIdentity` (the gateway serves one country-wide namespace — there is
 * no tenant or board slug to resolve, and a made-up one would assert an
 * identity the source never issued).
 *
 *   - `postedAt` comes from `showTime` ("2026-11-16T08:40"), Turkish local
 *     wall-clock with no offset. Turkey has run on a fixed UTC+3 (TRT) with no
 *     DST since 2016, so the offset is applied explicitly; `postingDate`
 *     (date-only) is the fallback.
 *   - `workplaceType` comes from the payload's own `workModel`
 *     ("OnSite"/"Hybrid"/"Remote") — never inferred from the location text; an
 *     unmapped or absent value omits the field.
 *   - No salary: the list payload carries none.
 *   - The JD text is opt-in per entry — `kariyer: { fetchDetails: true,
 *     detailLimit: 25 }` (limit 1–100) — and enriches the NEWEST postings (the
 *     walk is oldest-first), one paced request each, best-effort: a failed
 *     detail lookup keeps its listing row.
 *
 * Ported from the parent's providers/kariyer.mjs (upstream #7164), translated to
 * the web-ui contract: `fetchJsonWithRetry` with an injected `fetchImpl`
 * instead of the parent's ctx transport, abort-aware `delay()` between pages
 * instead of ctx.sleep, and `markTruncated` instead of the parent's scan-log
 * integration. The parent's health-probe branches (`ctx.maxPages`) have no
 * web-ui counterpart and are not ported.
 */
import {
  fetchJsonWithRetry,
  delay,
  BROWSER_LIKE_USER_AGENT,
  DEFAULT_MAX_BODY_BYTES,
} from '../http-json.mjs';
import { htmlToText } from '../html-to-text.mjs';
import { requireArray, requireContainer } from './_shape.mjs';
import { safeEncodeURIComponent } from './_safe-url.mjs';
import { markTruncated } from '../board-truncation.mjs';

export const meta = {
  value: 'kariyer',
  label: 'Kariyer.net',
  region: 'en',
};

export const SITE_ORIGIN = 'https://www.kariyer.net';
export const BOARD_URL = `${SITE_ORIGIN}/is-ilanlari`;
export const API_ORIGIN = 'https://candidatewebapigw.kariyer.net';
export const SEARCH_URL = `${API_ORIGIN}/search`;
export const DETAIL_URL = `${API_ORIGIN}/job`;

// Rows per request. Measured 2026-11-16: 2,000 rows arrive as a ~3.4 MB body in
// ~400 ms, and the whole ~22.9k-row board is 12 pages / ~4.5 s. A single
// request large enough to hold the board (size=30000, 40 MB) was observed to
// truncate mid-body; a smaller page size multiplies requests for no gain.
export const PAGE_SIZE = 2000;
// Safety bound, not a coverage setting: 50 × 2,000 = 100,000 postings, ~4.4×
// the board measured on 2026-11-16.
export const DEFAULT_MAX_PAGES = 50;
// The gateway clamps `currentPage` above 100 server-side, so a larger
// `max_pages` on the entry cannot buy more than this.
export const MAX_PAGES_CAP = 100;
export const INTER_PAGE_DELAY_MS = 200;
export const DETAIL_PACE_MS = 250;
export const DETAIL_LIMIT_DEFAULT = 25;
export const DETAIL_LIMIT_MAX = 100;
const SNIPPET_CAP = 500;
// The board's timestamps are TRT wall-clock; `date` is formatted in TRT so a
// posting dated just after local midnight does not fall back a UTC day.
const TRT_OFFSET_MS = 3 * 60 * 60 * 1000;

/** Oldest-first, so a posting published mid-walk appends at the tail. */
const SEARCH_SORT = Object.freeze({ sortType: 'SortByDate', sortDirection: 'Ascending' });

// The board's own click trackers: placement attribution, not the employer.
const TRACKING_REDIRECT_HOSTS = new Set(['stats.the-network.com']);

/**
 * `workModel` is the source's dedicated workplace field, mapped to the SPA's
 * own vocabulary. Anything else — a value the board introduces later — maps to
 * nothing and the key is omitted rather than forced into one of the three.
 */
const WORKPLACE_TYPES = new Map([
  ['onsite', 'Onsite'],
  ['hybrid', 'Hybrid'],
  ['remote', 'Remote'],
]);

/** @param {unknown} value */
function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

/** @param {unknown} raw @returns {string|undefined} */
function coerceId(raw) {
  if (typeof raw !== 'string' && typeof raw !== 'number') return undefined;
  const s = String(raw).trim();
  return s === '' ? undefined : s;
}

/** Clamp to an integer in [min, max], using `def` when the value is not numeric. */
function intInRange(val, def, min, max) {
  if (val === undefined || val === null || val === '') return def;
  const n = Number(val);
  if (!Number.isFinite(n)) return def;
  return Math.min(max, Math.max(min, Math.trunc(n)));
}

/**
 * SSRF guard: every request this source issues goes to a fixed literal host, so
 * this only asserts that the endpoint has not been reshaped.
 * @param {string} url
 * @returns {string} the validated url
 */
export function assertKariyerUrl(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`kariyer: invalid URL: ${url}`);
  }
  if (parsed.protocol !== 'https:') throw new Error(`kariyer: URL must use HTTPS: ${url}`);
  if (parsed.hostname !== 'candidatewebapigw.kariyer.net') {
    throw new Error(`kariyer: untrusted hostname "${parsed.hostname}" — must be candidatewebapigw.kariyer.net`);
  }
  return url;
}

/**
 * True only for the board's own listing paths on its own host: HTTPS
 * `www.kariyer.net` / `kariyer.net` with a pathname under `/is-ilanlari`. The
 * same host serves employer profile pages (`/firma-profil/…`) and single
 * postings (`/is-ilani/…`), which the country-wide board source must not claim.
 * @param {unknown} raw
 * @returns {boolean}
 */
export function isKariyerListingUrl(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return false;
  let parsed;
  try {
    parsed = new URL(raw.trim());
  } catch {
    return false;
  }
  if (parsed.protocol !== 'https:') return false;
  const host = parsed.hostname.toLowerCase();
  if (host !== 'www.kariyer.net' && host !== 'kariyer.net') return false;
  return /^\/is-ilanlari(?:\/|$)/.test(parsed.pathname);
}

/** Resolve the page cap: a positive integer `max_pages` on the entry, capped. */
export function resolveMaxPages(entry) {
  const v = entry?.max_pages;
  if (Number.isInteger(v) && v > 0) return Math.min(v, MAX_PAGES_CAP);
  return DEFAULT_MAX_PAGES;
}

/**
 * The entry's optional `kariyer:` block. `fetchDetails` is strictly boolean
 * (a string "true" is not a request to spend requests) and `detailLimit` is
 * clamped to 1–100.
 * @param {any} entry
 */
export function parseKariyerConfig(entry) {
  const cfg = (entry && entry.kariyer) || {};
  return {
    fetchDetails: cfg.fetchDetails === true,
    detailLimit: intInRange(cfg.detailLimit, DETAIL_LIMIT_DEFAULT, 1, DETAIL_LIMIT_MAX),
  };
}

/**
 * The board's timestamps are Turkish local wall-clock with no offset.
 * `showTime` is "YYYY-MM-DDTHH:mm"; `postingDate` is a date-only fallback.
 * @param {any} item
 * @returns {number|undefined} epoch ms
 */
export function kariyerPostedAt(item) {
  const showTime = text(item?.showTime);
  const withTime = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/.exec(showTime);
  if (withTime) {
    const parsed = Date.parse(`${withTime[1]}T${withTime[2]}:00+03:00`);
    if (!Number.isNaN(parsed)) return parsed;
  }
  const date = text(item?.postingDate);
  if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    const parsed = Date.parse(`${date}T00:00:00+03:00`);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return undefined;
}

/**
 * The payload's own workplace model in the SPA's vocabulary. Undefined when
 * the field is absent or carries a value this source does not know.
 * @param {any} item
 * @returns {'Onsite'|'Hybrid'|'Remote'|undefined}
 */
export function kariyerWorkplaceType(item) {
  return WORKPLACE_TYPES.get(text(item?.workModel).toLowerCase());
}

/**
 * Canonical URL for a posting — the shortest verifiable path to the employer
 * the source exposes.
 *
 * Prefers `redirectedInformation.redirectedJobUrl` (the employer's own
 * application page), with `utm_*` parameters stripped. Accepts any https:
 * origin except the board's click trackers — the value is display-only and is
 * never fetched. Falls back to the kariyer.net posting page. Returns '' when
 * neither is usable, and the caller drops the row.
 *
 * `jobUrl` must be site-root-relative: "//evil.example/x" resolves away from
 * SITE_ORIGIN under the WHATWG URL parser (as does a leading "/\"), so those
 * shapes are rejected before parsing rather than after.
 *
 * @param {any} item
 * @returns {string}
 */
export function resolveKariyerUrl(item) {
  const upstream = text(item?.redirectedInformation?.redirectedJobUrl);
  if (upstream) {
    try {
      const parsed = new URL(upstream);
      if (parsed.protocol === 'https:' && !TRACKING_REDIRECT_HOSTS.has(parsed.hostname.toLowerCase())) {
        for (const key of [...parsed.searchParams.keys()]) {
          if (key.toLowerCase().startsWith('utm_')) parsed.searchParams.delete(key);
        }
        return parsed.href;
      }
    } catch {
      // malformed — fall through to the board page
    }
  }

  const rawPath = text(item?.jobUrl);
  if (!rawPath.startsWith('/') || rawPath.startsWith('//') || rawPath.startsWith('/\\')) return '';
  try {
    const parsed = new URL(rawPath, SITE_ORIGIN);
    if (parsed.protocol === 'https:' && parsed.hostname === 'www.kariyer.net') return parsed.href;
  } catch {
    // malformed path → unusable
  }
  return '';
}

/**
 * A normalized search row, before it is projected onto the scanner's shape.
 * `description` is attached later by the opt-in detail enrichment.
 * @typedef {{ title: string, url: string, company: string, location: string,
 *             workplaceType?: string, postedAt?: number, externalId?: string,
 *             description?: string }} KariyerRow
 */

/**
 * Normalize a single search row into the source's intermediate shape, or null
 * when it must be dropped (non-object, no title, no usable URL). Exported for
 * unit tests; `toScanRow` below turns this into the scanner's row.
 *
 * @param {any} item
 * @param {string} [fallbackCompany]
 * @returns {KariyerRow | null}
 */
export function normalizeKariyerJob(item, fallbackCompany) {
  if (!item || typeof item !== 'object') return null;

  const title = text(item.title);
  if (!title) return null;

  const url = resolveKariyerUrl(item);
  if (!url) return null;

  const company = text(item.companyName) || text(fallbackCompany) || 'kariyer.net';
  const location = text(item.locationText) || text(item.allLocations);
  const workplaceType = kariyerWorkplaceType(item);
  const postedAt = kariyerPostedAt(item);
  const externalId = coerceId(item.id);

  return {
    title,
    url,
    company,
    location,
    ...(workplaceType === undefined ? {} : { workplaceType }),
    ...(postedAt === undefined ? {} : { postedAt }),
    ...(externalId === undefined ? {} : { externalId }),
  };
}

/**
 * The scanner row. `date` is the day the SPA shows; `postedAt` is the epoch the
 * source derived it from. Nothing without a consumer is emitted.
 * @param {KariyerRow} row
 */
function toScanRow(row) {
  const postedAt = typeof row.postedAt === 'number' ? row.postedAt : undefined;
  const description = typeof row.description === 'string' ? row.description : '';
  return {
    // The board's own posting id — stable across title edits, unlike the URL
    // slug. Falls back to the URL when the payload carried no id.
    id: row.externalId ? `kariyer-${row.externalId}` : `kariyer-${row.url}`,
    title: row.title,
    company: row.company,
    url: row.url,
    salary: '',
    location: row.location || '',
    isRemote: row.workplaceType === 'Remote',
    workplaceType: row.workplaceType || '',
    relocates: false,
    date: postedAt === undefined ? '' : new Date(postedAt + TRT_OFFSET_MS).toISOString().slice(0, 10),
    snippet: description.slice(0, SNIPPET_CAP),
    ...(description ? { description } : {}),
    ...(postedAt === undefined ? {} : { postedAt }),
    source: 'kariyer',
  };
}

/**
 * The detail endpoint's JD text. `qualifications` is already plain text;
 * `qualificationsWithHtml` is the same content marked up and is only used when
 * the plain field comes back empty. Nothing is invented.
 * @param {any} json
 * @returns {string}
 */
export function parseKariyerDetail(json) {
  const general = json?.data?.jobGeneralInformation;
  if (!general || typeof general !== 'object') return '';
  const plain = text(general.qualifications);
  if (plain) return plain;
  return htmlToText(text(general.qualificationsWithHtml));
}

/**
 * Parse one search page's envelope. A 200 that is not
 * `{ data: { jobs: { items: [...] } } }` THROWS (the page-1 strictness rule):
 * on a board of tens of thousands, an unparseable body is a shape change, never
 * "nothing matched". `totalJobCount` is carried when present.
 * @param {any} json
 * @param {number} [page]
 * @returns {{ items: any[], total: number|null }}
 */
export function parseKariyerPage(json, page = 1) {
  const label = `kariyer page ${page}`;
  requireContainer(json, label, 'data.jobs.items');
  const items = requireArray(json.data.jobs.items, `${label} jobs`);
  const totalJobCount = json.data.totalJobCount;
  const total = Number.isFinite(totalJobCount) ? totalJobCount : null;
  return { items, total };
}

/**
 * Fetch + normalize the whole Kariyer.net board.
 *
 * A first page that cannot be fetched or parsed fails loud (a broken board is
 * not an empty one); a later page keeps the pages already read and marks the
 * result `fetch-error`. A stop at the page ceiling with postings still on the
 * board marks `page-cap`. Both marks go through `markTruncated`, so the scanner
 * reports the board as partial.
 *
 * @param {string} [endpoint] the search API URL (asserted here)
 * @param {{ fetchImpl?: Function, signal?: AbortSignal, company?: any,
 *           sleep?: (ms: number) => Promise<void>, delayMs?: number,
 *           retries?: number }} [opts]
 * @returns {Promise<Array<object>>} normalized scanner rows
 */
export async function fetchKariyer(endpoint = SEARCH_URL, opts = {}) {
  const {
    fetchImpl = fetch,
    signal,
    company = {},
    sleep: sleepFn,
    delayMs = INTER_PAGE_DELAY_MS,
    retries,
  } = opts;
  const entry = company ?? {};
  // Host allowlist before any request (SSRF guard): the adapter resolved this
  // endpoint; re-validate it here.
  const api = assertKariyerUrl(endpoint);
  const maxPages = resolveMaxPages(entry);
  const label = text(entry.name) || 'kariyer.net';
  const pause = sleepFn || ((ms) => delay(ms, signal));

  /** @type {KariyerRow[]} */
  const rows = [];
  const seen = new Set();
  let stopReason = 'complete';
  /** @type {number|undefined} */
  let reportedTotal;

  for (let page = 1; page <= maxPages; page++) {
    // A scan aborted before page 1 must fail loud, not report an empty board;
    // past page 1 a break keeps the partials.
    if (page === 1) signal?.throwIfAborted();
    else {
      if (signal?.aborted) break;
      await pause(delayMs);
    }

    let parsed;
    try {
      const json = await fetchJsonWithRetry(fetchImpl, api, {
        method: 'POST',
        headers: {
          'User-Agent': BROWSER_LIKE_USER_AGENT,
          'content-type': 'application/json',
          accept: 'application/json',
        },
        body: JSON.stringify({ currentPage: page, size: PAGE_SIZE, ...SEARCH_SORT }),
        redirect: 'error',
        // The measured page is ~3.4 MB; the shared 10 MB ceiling leaves room
        // for a board that grows before it fails as a memory incident.
        maxBytes: DEFAULT_MAX_BODY_BYTES,
        ...(signal ? { signal } : {}),
        ...(sleepFn ? { sleep: sleepFn } : {}),
        ...(retries !== undefined ? { retries } : {}),
      });
      // Parse INSIDE the try so a later-page shape change keeps the pages
      // already collected; on page 1 the throw propagates.
      parsed = parseKariyerPage(json, page);
    } catch (err) {
      // A first page that cannot be fetched or parsed has nothing to keep, and
      // returning [] would read as a live but empty board: fail loud.
      if (page === 1) throw err;
      stopReason = 'fetch-error';
      console.error(`⚠️  kariyer: ${label} — page ${page} failed after retries (${/** @type {any} */ (err)?.message}); keeping ${rows.length} postings`);
      break;
    }

    const { items, total } = parsed;
    // The source's own board size, carried into the truncation marker so a
    // partial read says how much of the board it reached.
    if (total !== null) reportedTotal = total;

    for (const item of items) {
      const row = normalizeKariyerJob(item, label);
      if (!row) continue;
      if (seen.has(row.url)) continue; // the promoted pins repeat on every page
      seen.add(row.url);
      rows.push(row);
    }

    // The stop conditions read the row count the SOURCE returned for this page,
    // before de-duplication and before malformed rows are dropped.
    if (items.length === 0) break; // natural end of the board
    if (items.length < PAGE_SIZE) break; // short final page wins over the ceiling
    if (page === maxPages) {
      // A full page at the ceiling is only a truncation when the source's own
      // total says more postings exist. Reaching that total means the whole
      // board was read and the boundary page merely happened to be full.
      if (!(reportedTotal !== undefined && rows.length >= reportedTotal)) stopReason = 'cap';
    }
  }

  if (stopReason === 'cap') {
    // Past MAX_PAGES_CAP the gateway clamps `currentPage` anyway, so the "raise
    // max_pages" advice would be a dead end there.
    const advice = maxPages < MAX_PAGES_CAP
      ? 'raise max_pages on this entry for more'
      : `the gateway clamps currentPage at ${MAX_PAGES_CAP}, so a higher max_pages cannot help — raise PAGE_SIZE in the source instead`;
    console.error(`⚠️  kariyer: ${label} truncated at max_pages=${maxPages} (${rows.length} postings) — ${advice}`);
  }

  // Canonical partial-read signal: a board cut short by the page ceiling or by
  // a page that failed is reported `partial` by the scanner instead of as the
  // whole board. A naturally-ended walk is never marked.
  const { fetchDetails, detailLimit } = parseKariyerConfig(entry);
  if (fetchDetails) {
    // The walk is oldest-first, so enrichment takes the newest postings — the
    // ones a candidate can still act on.
    const candidates = rows.slice(-detailLimit);
    for (let i = 0; i < candidates.length; i++) {
      const row = candidates[i];
      // A row whose id will not encode (a lone surrogate survives JSON.parse)
      // is skipped rather than fetched; an absent id is no request at all.
      const jobId = safeEncodeURIComponent(row.externalId ?? '');
      if (!jobId) continue;
      await pause(DETAIL_PACE_MS);
      try {
        const detail = await fetchJsonWithRetry(fetchImpl, `${DETAIL_URL}?jobId=${jobId}`, {
          headers: { 'User-Agent': BROWSER_LIKE_USER_AGENT, accept: 'application/json' },
          redirect: 'error',
          maxBytes: DEFAULT_MAX_BODY_BYTES,
          ...(signal ? { signal } : {}),
          ...(sleepFn ? { sleep: sleepFn } : {}),
          ...(retries !== undefined ? { retries } : {}),
        });
        const description = parseKariyerDetail(detail);
        if (description) row.description = description;
      } catch {
        // Detail lookup is opt-in enrichment: keep the listing row on failure.
      }
    }
  }

  // The marker lives on the array the scanner receives, so it is stamped on the
  // mapped rows — never on the intermediate ones.
  const out = rows.map(toScanRow);
  if (stopReason === 'cap' || stopReason === 'fetch-error') {
    markTruncated(out, stopReason === 'cap' ? 'page-cap' : 'fetch-error', {
      fetched: out.length,
      ...(reportedTotal === undefined ? {} : { total: reportedTotal }),
    });
  }
  return out;
}
