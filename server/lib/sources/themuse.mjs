// @ts-check
/**
 * The Muse source — the server-rendered `/search` page, 20 job cards a page.
 * Parent career-ops `providers/themuse.mjs` parity (#6887, #7011, #7149, #7384;
 * CAR-296).
 *
 * The public JSON jobs API (`https://www.themuse.com/api/public/jobs`) was
 * closed ~2026-11-09 — it answers HTTP 404 now — which made this source fail
 * on every scan and be quarantined as a permanent failure. The board is read
 * from the search page instead:
 *
 *   GET https://www.themuse.com/search?location=…&q=…&category=…&remote=1&posted=…
 *
 * The page's own RSC flight payload duplicates the markup as JSON strings
 * inside `<script>`; the parser anchors on literal `<article>` tags, which only
 * the visible HTML carries, so a card can never be counted twice.
 *
 * Optional entry keys (all become URL parameters, validated before any
 * request): `location`, `query` (→ `q`), `category` (a lowercase slug),
 * `remote` (→ `remote=1`), `posted` (1, 7 or 30) and `max_pages` (the walk's
 * ceiling, default 100, hard-capped at 1500).
 *
 * Availability note (measured upstream 2026-11-15, re-checked 2026-11-28):
 * Cloudflare challenges every page from these egresses — HTTP 403 with
 * `cf-mitigated: challenge` and a "Just a moment…" page. This source never
 * solves or routes around a challenge: a challenged page 1 THROWS with an
 * error that names it (never `[]`, which would read downstream as a healthy
 * board with no jobs). The error keeps the HTTP status so the scanner
 * classifies it from the status code, and the request URL rides `err.url`
 * rather than the message — a query like "network engineer" would otherwise
 * make the classifier read a challenged 403 as a network failure.
 *
 * Used by the themuse adapter (server/lib/portals/adapters/themuse.mjs).
 */
import {
  fetchText,
  computeRetryDelayMs,
  spentRequestTimeout,
  REDIRECT_REFUSAL_CAUSE_MESSAGE,
  isCloudflareChallenge,
  delay,
} from '../http-json.mjs';
import { decodeEntities } from '../html-entities.mjs';
import { markTruncated } from '../board-truncation.mjs';

const UA = 'career-ops-web-ui/1.0';
const TRUSTED_HOST = 'www.themuse.com';

export const SEARCH_BASE = 'https://www.themuse.com/search';

/** 20 cards per page, as the live page renders them. */
export const PAGE_SIZE = 20;

// Pagination ceiling: the page count comes from the search page's own total
// (~122,000 jobs) only through Math.min with this, so a reported total can
// never drive an unbounded walk. An entry may raise the ceiling with
// `max_pages`, hard-capped.
export const DEFAULT_MAX_PAGES = 100;
export const MAX_PAGES_CAP = 1500;

// Retry policy for transient page failures (429, 5xx, timeouts). The Muse sits
// behind Cloudflare, so it keeps the parent provider's 3-retry cadence.
const RETRY = { retries: 3, baseDelayMs: 500, maxDelayMs: 8000 };

// Delay between successive pages so a 100-page walk is not a burst.
const INTER_PAGE_DELAY_MS = 250;

// Markers only a Cloudflare challenge page carries, for an error whose
// `cf-mitigated` header was not seen (a cached or stubbed error).
const CHALLENGE_BODY_RE = /<title[^>]*>\s*Just a moment\.\.\.|_cf_chl_opt|cf-browser-verification/i;

const POSTED_VALUES = new Set([1, 7, 30]);
// The site's category values are slugs (e.g. software-engineering).
const CATEGORY_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
// A job link is exactly /jobs/{company}/{slug}; anything else is not a posting
// link, so the card is dropped rather than followed.
const JOB_HREF_RE = /^\/jobs\/[^/?#\s]+\/[^/?#\s]+$/;
// A lone UTF-16 surrogate survives JSON/HTML transport but breaks URL handling
// downstream — a card carrying one in a host-controlled value is dropped,
// never allowed to abort the page.
const LONE_SURROGATE_RE = /[\uD800-\uDFFF]/;

// <article class="sr-tile" …> — the first card on a page also carries
// sr-tile--selected. The \b after sr-tile keeps this from matching the
// sr-tile__title / sr-tile__details class names.
const CARD_OPEN_RE = /<article\b[^>]*class="[^"]*\bsr-tile\b[^"]*"[^>]*>/g;
const JOB_ID_RE = /data-job-id="([^"]+)"/;
const TITLE_LINK_RE = /<h2\b[^>]*class="[^"]*\bsr-tile__title\b[^"]*"[^>]*>\s*<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/;
const PROFILE_LINK_RE = /<a\b[^>]*href="(\/profiles\/[^"]*)"[^>]*>([\s\S]*?)<\/a>/;
const DETAILS_RE = /<div\b[^>]*class="[^"]*\bsr-tile__details\b[^"]*"[^>]*>([\s\S]*?)<\/div>/;
const PARA_RE = /<p>([\s\S]*?)<\/p>/g;
const COUNT_RE = /<h1\b[^>]*class="[^"]*\bsr-count\b[^"]*"[^>]*>([\s\S]*?)<\/h1>/;
const POSTED_ON_RE = /Posted on\s+([A-Za-z]+)\s+(\d{1,2})/;

const MONTH_INDEX = {
  jan: 0, january: 0, feb: 1, february: 1, mar: 2, march: 2, apr: 3, april: 3,
  may: 4, jun: 5, june: 5, jul: 6, july: 6, aug: 7, august: 7, sep: 8, sept: 8,
  september: 8, oct: 9, october: 9, nov: 10, november: 10, dec: 11, december: 11,
};

export const meta = {
  value: 'themuse',
  label: 'The Muse',
  region: 'en',
};

/**
 * SSRF guard — throws unless the URL is https://www.themuse.com/…
 * @param {string} url
 * @returns {string}
 */
export function assertTheMuseUrl(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`themuse: invalid URL: ${url}`);
  }
  if (parsed.protocol !== 'https:') {
    throw new Error(`themuse: URL must use HTTPS: ${url}`);
  }
  if (parsed.hostname !== TRUSTED_HOST) {
    throw new Error(
      `themuse: untrusted hostname "${parsed.hostname}" — must be ${TRUSTED_HOST}`,
    );
  }
  return url;
}

/**
 * Remove complete HTML comments (`<!-- … -->`) in one linear pass: a comment
 * body may hold an unquoted `<`, and the lazy `<!--[\s\S]*?-->` rescans the
 * rest of the text from every `<!--` that has no `-->`. An unterminated
 * `<!--` is left in place for the tag strip below. (The shared
 * `server/lib/html-to-text.mjs` helper is owned by a separate port.)
 * @param {string} text
 */
function stripHtmlComments(text) {
  let out = '';
  let from = 0;
  for (;;) {
    const start = text.indexOf('<!--', from);
    if (start < 0) break;
    const end = text.indexOf('-->', start + 4);
    if (end < 0) break;
    out += `${text.slice(from, start)} `;
    from = end + 3;
  }
  return from === 0 ? text : out + text.slice(from);
}

/**
 * Visible text of an HTML fragment: comments and tags out, entities decoded,
 * whitespace collapsed. Linear by construction (parent #7384): the tag strip
 * ends at an unquoted `>`, and an opener with none is consumed once and kept
 * rather than rescanned from every later `<`.
 * @param {unknown} value
 */
function cleanText(value) {
  return decodeEntities(
    stripHtmlComments(String(value)).replace(/<[^>]*(>?)/g, (tag, close) => (close ? ' ' : tag)),
  ).replace(/\s+/g, ' ').trim();
}

/**
 * Parse a "Posted on Nov 10" date into epoch ms. The site gives no year: use
 * the current year, and the previous year when that date would be in the
 * future (a "Dec 30" posting seen on Jan 5 is last year's). Returns undefined
 * when the text carries no parseable date. `now` is injectable for tests; the
 * time of day is UTC midnight — the site states no time.
 *
 * @param {string} text
 * @param {number} [now] epoch ms
 * @returns {number|undefined}
 */
export function parsePostedOn(text, now = Date.now()) {
  if (typeof text !== 'string') return undefined;
  const m = POSTED_ON_RE.exec(text);
  if (!m) return undefined;
  const monthKey = m[1].toLowerCase();
  if (!Object.hasOwn(MONTH_INDEX, monthKey)) return undefined;
  const month = MONTH_INDEX[monthKey];
  const day = Number(m[2]);
  if (day < 1 || day > 31) return undefined;
  let year = new Date(now).getUTCFullYear();
  let ms = Date.UTC(year, month, day);
  if (ms > now) {
    year -= 1;
    ms = Date.UTC(year, month, day);
  }
  // Date.UTC rolls an impossible day (Feb 30 → Mar 2): reject it instead.
  const d = new Date(ms);
  if (d.getUTCMonth() !== month || d.getUTCDate() !== day) return undefined;
  return ms;
}

/**
 * Parse one job card (`<article class="sr-tile" …>`) into its posting fields,
 * or null when the card is malformed (bad/missing link, empty title). A
 * malformed card is dropped, never fatal to the page — the layout-change case
 * (no title link at all) is detected by parseSearchPage before this runs.
 *
 * @param {string} seg card HTML
 * @param {string} locationParam the entry's `location` value, or ''
 * @param {number} now epoch ms, injectable for tests
 * @returns {{ title: string, url: string, company: string, location: string,
 *             postedAt?: number, externalId?: string } | null}
 */
function parseMuseCard(seg, locationParam, now) {
  const titleMatch = TITLE_LINK_RE.exec(seg);
  if (!titleMatch) return null;
  // Attribute mode: an href may carry &amp; (the site's own links do in query
  // strings); a bare decode would leave it literal.
  const href = decodeEntities(titleMatch[1], { bareNumeric: true }).trim();
  if (!JOB_HREF_RE.test(href) || LONE_SURROGATE_RE.test(href)) return null;
  const title = cleanText(titleMatch[2]);
  if (!title) return null;
  const url = `https://${TRUSTED_HOST}${href}`;

  const profileMatch = PROFILE_LINK_RE.exec(seg);
  // '' when the card names no company: the scanner stamps the entry's name.
  const company = profileMatch ? cleanText(profileMatch[2]) : '';

  let location = '';
  let postedAt;
  const detailsMatch = DETAILS_RE.exec(seg);
  if (detailsMatch) {
    const paras = [...detailsMatch[1].matchAll(PARA_RE)].map((m) => m[1]);
    if (paras.length > 0) {
      // "At <company> - <location>": the location is the text after the LAST
      // " - " (a company name may itself contain one).
      const firstLine = cleanText(paras[0]);
      const dash = firstLine.lastIndexOf(' - ');
      location = dash === -1 ? '' : firstLine.slice(dash + 3).trim();
      // "Remote / Flexible" names no place: for a run scoped by a location
      // parameter, complete it from that parameter (e.g. "Remote / Flexible,
      // Germany") — otherwise the location filter drops these jobs.
      if (location === 'Remote / Flexible' && locationParam) {
        location = `Remote / Flexible, ${locationParam}`;
      }
    }
    const postedPara = paras.find((p) => /Posted on/.test(p));
    if (postedPara) {
      const parsed = parsePostedOn(cleanText(postedPara), now);
      if (typeof parsed === 'number' && Number.isFinite(parsed)) postedAt = parsed;
    }
  }

  const job = { title, url, company, location };
  if (postedAt !== undefined) job.postedAt = postedAt;
  const idMatch = JOB_ID_RE.exec(seg);
  if (idMatch && !LONE_SURROGATE_RE.test(idMatch[1])) job.externalId = idMatch[1];
  return job;
}

/**
 * A parsed card → the web-ui scan row. Canonical enum only (Remote / Hybrid /
 * Onsite): "Flexible" counts as Remote so `isRemote` and `workplaceType` never
 * disagree. `date` is the posting date as `YYYY-MM-DD` ('' when the card states
 * none) — the shape the scan history and the SPA read.
 *
 * @param {{ title: string, url: string, company: string, location: string,
 *           postedAt?: number, externalId?: string }} job
 * @returns {object}
 */
function toScanRow(job) {
  const lowerLoc = job.location.toLowerCase();
  const isRemote = lowerLoc.includes('remote') || lowerLoc.includes('flexible');
  return {
    id: `themuse-${job.externalId || job.url}`,
    title: job.title,
    company: job.company,
    url: job.url,
    salary: '',
    location: job.location,
    isRemote,
    workplaceType: isRemote ? 'Remote' : 'Onsite',
    relocates: false,
    date: Number.isFinite(job.postedAt) ? new Date(/** @type {number} */ (job.postedAt)).toISOString().slice(0, 10) : '',
    snippet: '',
    source: 'themuse',
    ...(job.externalId ? { externalId: job.externalId } : {}),
  };
}

/**
 * Parse one `/search` HTML page into its total and job rows. Pure; exported
 * for unit tests. Never throws for a layout problem — it returns
 * `layoutError` instead, so fetchTheMuse can throw on page 1 and truncate with
 * a warning on later pages. A count of 0 with no cards is a valid empty
 * result, not a layout error.
 *
 * @param {string} html
 * @param {{ location?: string, now?: number }} [opts]
 * @returns {{ total: number, jobs: object[], layoutError: string|null }}
 */
export function parseSearchPage(html, { location = '', now = Date.now() } = {}) {
  if (typeof html !== 'string') {
    return { total: 0, jobs: [], layoutError: 'themuse: layout change — search page is not HTML text' };
  }
  const countMatch = COUNT_RE.exec(html);
  if (!countMatch) {
    return { total: 0, jobs: [], layoutError: 'themuse: layout change — no h1.sr-count on the search page' };
  }
  // "122,312 jobs" — strip the thousands separator before reading the number.
  const countDigits = cleanText(countMatch[1]).replace(/,/g, '').match(/\d+/);
  if (!countDigits) {
    return { total: 0, jobs: [], layoutError: 'themuse: layout change — h1.sr-count carries no job count' };
  }
  const total = parseInt(countDigits[0], 10);

  const starts = [...html.matchAll(CARD_OPEN_RE)].map((m) => m.index);
  if (total > 0 && starts.length === 0) {
    return { total, jobs: [], layoutError: `themuse: layout change — ${total} jobs reported but no job cards found` };
  }

  const jobs = [];
  let layoutError = null;
  for (let i = 0; i < starts.length; i++) {
    const start = starts[i];
    const next = starts[i + 1] ?? html.length;
    const close = html.indexOf('</article>', start);
    const end = close === -1 ? next : Math.min(close + '</article>'.length, next);
    const seg = html.slice(start, end);
    // A card with no title link at all is a markup change, not a bad row:
    // stop the page here and report it (page 1 throws, later pages truncate).
    // Cards before it on the page are kept.
    if (!TITLE_LINK_RE.test(seg)) {
      layoutError = 'themuse: layout change — a job card has no title link';
      break;
    }
    const job = parseMuseCard(seg, location, now);
    if (job) jobs.push(job);
  }
  return { total, jobs, layoutError };
}

/**
 * Read the optional search fields off a portals.yml entry and build the
 * `/search` query. Throws with a clear message on an invalid value — before
 * any network call — so a typo in config fails loud instead of silently
 * returning the wrong board (or the whole unfiltered feed).
 *
 * @param {any} entry
 * @returns {{ params: URLSearchParams, location: string }}
 */
export function readSearchParams(entry) {
  const params = new URLSearchParams();
  let location = '';

  const rawLocation = entry?.location;
  if (rawLocation !== undefined) {
    if (typeof rawLocation !== 'string' || !rawLocation.trim()) {
      throw new Error('themuse: `location` must be a non-empty string');
    }
    location = rawLocation.trim();
    params.set('location', location);
  }
  const rawQuery = entry?.query;
  if (rawQuery !== undefined) {
    if (typeof rawQuery !== 'string' || !rawQuery.trim()) {
      throw new Error('themuse: `query` must be a non-empty string');
    }
    params.set('q', rawQuery.trim());
  }
  const rawCategory = entry?.category;
  if (rawCategory !== undefined) {
    if (typeof rawCategory !== 'string' || !CATEGORY_RE.test(rawCategory)) {
      throw new Error('themuse: `category` must be a lowercase slug like `software-engineering`');
    }
    params.set('category', rawCategory);
  }
  const rawRemote = entry?.remote;
  if (rawRemote !== undefined) {
    if (typeof rawRemote !== 'boolean') {
      throw new Error('themuse: `remote` must be true or false');
    }
    if (rawRemote) params.set('remote', '1');
  }
  const rawPosted = entry?.posted;
  if (rawPosted !== undefined) {
    const n = typeof rawPosted === 'string' ? Number(rawPosted) : rawPosted;
    if (!POSTED_VALUES.has(n)) {
      throw new Error('themuse: `posted` must be 1, 7 or 30');
    }
    params.set('posted', String(n));
  }
  return { params, location };
}

/**
 * One page's request URL. Page 1 carries no `page` parameter (the site treats
 * page=0, page=1 and no page identically, so sending one would just re-read
 * page 1); a `page` already on the base URL is dropped for page 1.
 *
 * @param {string} base search URL (the adapter's endpoint, or an override)
 * @param {URLSearchParams|string|null|undefined} params
 * @param {number} page 1-based
 * @returns {string}
 */
export function buildSearchUrl(base, params, page) {
  const url = new URL(base);
  for (const [key, value] of new URLSearchParams(params || undefined)) url.searchParams.set(key, value);
  if (page > 1) url.searchParams.set('page', String(page));
  else url.searchParams.delete('page');
  return url.toString();
}

/**
 * The walk's ceiling: the entry's `max_pages` (hard-capped), else the default.
 * @param {any} entry
 */
function resolveMaxPages(entry) {
  const value = entry?.max_pages;
  if (Number.isInteger(value) && value > 0) return Math.min(value, MAX_PAGES_CAP);
  return DEFAULT_MAX_PAGES;
}

/** Whether an error body carries the challenge page's own markers. */
function hasChallengeBody(err) {
  const anyErr = /** @type {any} */ (err);
  return CHALLENGE_BODY_RE.test(typeof anyErr?.body === 'string' ? anyErr.body : '');
}

/**
 * Whether a failed response is a Cloudflare challenge, by the transport's
 * `cf-mitigated` header or the interstitial's body markers. A challenge is
 * never retried — even as a 429/503 (#7195 in http-json.mjs).
 * @param {unknown} err
 */
function isChallengeResponse(err) {
  return isCloudflareChallenge(err)
    || (typeof (/** @type {any} */ (err)?.status) === 'number' && hasChallengeBody(err));
}

/**
 * A Cloudflare challenge rethrown as an error that NAMES it, because the bare
 * "HTTP 403" the transport throws says nothing about the cause. The challenge
 * is recognised from the response's `cf-mitigated: challenge` header, or else
 * from the challenge page's own markers in the error body. Any other error is
 * rethrown as is, so a plain 403 stays a plain 403.
 *
 * @param {unknown} err
 * @param {string} url the request URL
 * @returns {unknown}
 */
function nameChallengeError(err, url) {
  const status = typeof (/** @type {any} */ (err)?.status) === 'number' ? /** @type {any} */ (err).status : undefined;
  if (status === undefined) return err;
  const anyErr = /** @type {any} */ (err);
  const cfMitigated = typeof anyErr.cfMitigated === 'string' ? anyErr.cfMitigated : '';
  const byHeader = isCloudflareChallenge(err);
  const byBody = hasChallengeBody(err);
  if (!byHeader && !byBody) return err;
  const signal = byHeader ? `cf-mitigated: ${cfMitigated}` : 'challenge page';
  const named = new Error(
    `themuse: Cloudflare challenge (HTTP ${status}, ${signal}) on the /search page. The Muse is challenging non-browser requests from this IP address, and career-ops-ui does not solve challenges.`,
    { cause: err },
  );
  // The URL goes on its own field, not in the message: it carries the entry's
  // search terms, and a query such as "network engineer" would make the
  // fetch-error classifier read a challenged 403 as a network failure.
  Object.assign(named, { status, challenge: true, url });
  if (Number.isInteger(anyErr.attempts)) Object.assign(named, { attempts: anyErr.attempts });
  return named;
}

/**
 * Fetch one `/search` page, retrying transient failures (429, 5xx, network) and
 * naming a Cloudflare challenge. `err.attempts` is the real request count.
 *
 * @param {typeof fetch} fetchImpl
 * @param {string} url
 * @param {{ signal?: AbortSignal, sleep: Function, retries: number,
 *           retryDelayMs: number, maxDelayMs: number }} io
 * @returns {Promise<string>}
 */
async function fetchSearchPage(fetchImpl, url, io) {
  let lastErr;
  for (let attempt = 0; attempt <= io.retries; attempt += 1) {
    try {
      return await fetchText(fetchImpl, url, {
        signal: io.signal,
        // redirect:'error' so a 3xx from the board host can never be followed
        // to a private/metadata address.
        redirect: 'error',
        headers: { 'User-Agent': UA, Accept: 'text/html' },
        // The challenge fallback reads the interstitial's own markers.
        errorBody: true,
      });
    } catch (err) {
      lastErr = err;
      if (err !== null && (typeof err === 'object' || typeof err === 'function')) {
        /** @type {any} */ (err).attempts = attempt + 1;
      }
      const anyErr = /** @type {any} */ (err);
      const status = typeof anyErr?.status === 'number' ? anyErr.status : undefined;
      // Deterministic refusals never retry: a refused redirect, a blocked
      // address, a spent request timeout, an over-cap body.
      const redirectRefusal = status === undefined
        && err instanceof TypeError
        && anyErr?.cause?.message === REDIRECT_REFUSAL_CAUSE_MESSAGE;
      const deterministic = isChallengeResponse(err)
        || redirectRefusal
        || (status === undefined && anyErr?.ssrfRefused === true)
        || spentRequestTimeout(err)
        || anyErr?.code === 'response_too_large';
      const transient = !deterministic && (status === undefined || status === 429 || status >= 500);
      if (!transient || attempt === io.retries || io.signal?.aborted) break;
      await io.sleep(
        computeRetryDelayMs({
          attempt,
          baseDelayMs: io.retryDelayMs,
          maxDelayMs: io.maxDelayMs,
          retryAfter: anyErr?.retryAfter,
        }),
        io.signal,
      );
    }
  }
  throw nameChallengeError(lastErr, url);
}

/**
 * Fetch + normalize The Muse `/search` board (paginated HTML).
 *
 * Page 1 failing THROWS (a dead board is never `[]`, which reads downstream as
 * a healthy "no jobs today" result); a later page that exhausts its retries or
 * changes layout keeps the pages already read, warns, and tags the result with
 * the canonical partial-read shape. `opts.sleep` / `opts.retryDelayMs` /
 * `opts.maxDelayMs` / `opts.now` are injectable for tests.
 *
 * @param {string} endpoint the /search URL built by the adapter
 * @param {{ fetchImpl?: Function, signal?: AbortSignal, company?: any,
 *           sleep?: Function, retries?: number, retryDelayMs?: number,
 *           maxDelayMs?: number, now?: number }} [opts]
 * @returns {Promise<object[]>}
 */
export async function fetchTheMuse(endpoint = SEARCH_BASE, opts = {}) {
  const {
    fetchImpl = fetch,
    signal,
    company = /** @type {any} */ ({}),
    sleep: sleepOpt,
    retries = RETRY.retries,
    retryDelayMs = RETRY.baseDelayMs,
    maxDelayMs = RETRY.maxDelayMs,
    now = Date.now(),
  } = opts;
  const sleep = sleepOpt || ((ms) => delay(ms, signal));
  const name = company?.name || 'The Muse';
  const io = { signal, sleep, retries, retryDelayMs, maxDelayMs };

  // The SSRF guard runs first, on the only page-1 target there is.
  const base = assertTheMuseUrl(
    typeof endpoint === 'string' && endpoint ? endpoint : SEARCH_BASE,
  );
  // The entry's fields are validated before any request: a typo in portals.yml
  // must fail loud, never silently read the unfiltered feed. The adapter
  // already put them on the endpoint; applying them again is idempotent, so a
  // bare endpoint called directly still honours the entry.
  const { params, location } = readSearchParams(company);
  const maxPages = resolveMaxPages(company);
  const firstUrl = assertTheMuseUrl(buildSearchUrl(base, params, 1));

  const first = parseSearchPage(await fetchSearchPage(fetchImpl, firstUrl, io), { location, now });
  if (first.layoutError) throw new Error(first.layoutError);
  const jobs = [...first.jobs];

  // The source-reported total enters only through Math.min with the entry's
  // own ceiling — it can never drive an unbounded walk.
  const rawPageCount = Math.max(1, Math.ceil(first.total / PAGE_SIZE));
  const pageCount = Math.min(rawPageCount, maxPages);
  /** @type {'complete'|'cap'|'fetch-error'|'layout-change'} */
  let stopReason = 'complete';

  for (let page = 2; page <= pageCount; page += 1) {
    await sleep(INTER_PAGE_DELAY_MS, signal);
    const url = assertTheMuseUrl(buildSearchUrl(firstUrl, null, page));
    let html;
    try {
      html = await fetchSearchPage(fetchImpl, url, io);
    } catch (err) {
      const attempts = Number.isInteger(/** @type {any} */ (err)?.attempts) ? /** @type {any} */ (err).attempts : 1;
      console.error(`⚠️  themuse: ${name} truncated at page ${page} of ${pageCount} after ${attempts} attempt${attempts === 1 ? '' : 's'} (${jobs.length} jobs gathered so far): ${/** @type {Error} */ (err).message}`);
      stopReason = 'fetch-error';
      break;
    }
    const parsed = parseSearchPage(html, { location, now });
    jobs.push(...parsed.jobs);
    if (parsed.layoutError) {
      console.error(`⚠️  themuse: ${parsed.layoutError} on page ${page} — keeping the ${jobs.length} jobs gathered so far`);
      stopReason = 'layout-change';
      break;
    }
  }

  if (stopReason === 'complete' && rawPageCount > maxPages) {
    stopReason = 'cap';
    console.error(`⚠️  themuse: ${name} stopped at the ${maxPages}-page cap (${jobs.length} of ${first.total} jobs) — raise max_pages on this entry to fetch more, or narrow the search with location, query or posted`);
  }
  // The parsed cards → the web-ui scan rows (see toScanRow); the partial-read
  // mark rides the returned array, so it is applied after the mapping.
  const rows = jobs.map(toScanRow);
  if (stopReason !== 'complete') {
    markTruncated(rows, stopReason === 'cap' ? 'page-cap' : stopReason, { fetched: rows.length, total: first.total });
  }
  return rows;
}
