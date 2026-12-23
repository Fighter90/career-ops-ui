// @ts-check
/**
 * Dover source — single-company ATS adapter (→ tracked_companies:).
 * Auto-detects a Dover-hosted careers page,
 * `https://app.dover.com/<Company>/careers/<board-uuid>`, and reads the
 * public zero-auth list endpoint the page itself calls:
 *   GET https://app.dover.com/api/v1/careers-page/<board-uuid>/jobs?limit=300&offset=<n>
 *
 * Response: Django REST Framework pagination, `{ count, next, previous, results }`,
 * each result `{ id, title, locations: [{ location_type, location_option:
 * { display_name, location_type, city, state, country }, name, is_primary }],
 * workplace_type, is_published, is_sample }`. No posting date and no
 * description in the list payload.
 *
 * The posting URL is the apply page Dover's own careers page links to,
 * `https://app.dover.com/apply/<Company>/<job-id>`, with <Company> taken from
 * the careers_url path so the URL matches the link a user copies off the page.
 *
 * Location: Dover tags a worldwide-remote role with a REGION option whose
 * display_name is "International" and whose country is "US". Read naively
 * (city/state/country), that reads as a US role; at least one aggregator
 * re-listing turned it into "International Falls, MN, USA". This source
 * renders it the way Dover's page does, "Remote (International)".
 *
 * Ported from the parent's providers/dover.mjs (parity v1.253.0).
 */
import { fetchJsonWithRetry, delay, BROWSER_LIKE_USER_AGENT } from '../http-json.mjs';
import { safeEncodeURIComponent } from './_safe-url.mjs';
import { markTruncated } from '../board-truncation.mjs';

const UA = BROWSER_LIKE_USER_AGENT;

export const meta = {
  value: 'dover',
  label: 'Dover',
  region: 'en',
};

export const HOST = 'app.dover.com';
export const API_BASE = `https://${HOST}/api/v1/careers-page`;
export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Observed slugs look like `acme` or `acme-0ef01d90`: alphanumeric edges with
// hyphens/underscores inside, never a dot, slash or percent-escape. Checked
// before the slug is interpolated into an API path (parent #7290).
export const SLUG_RE = /^[A-Za-z0-9](?:[A-Za-z0-9_-]{0,98}[A-Za-z0-9])?$/;

// The page size Dover's own careers page requests.
export const PAGE_SIZE = 300;

// Page ceiling, independent of what `count` / `next` report. 5 * 300 = 1,500
// postings is already far beyond any Dover customer seen (startups, 1-10 roles).
export const DEFAULT_MAX_PAGES = 5;
export const MAX_PAGES_CAP = 20;

// Courtesy delay between pages — only multi-page boards pay it.
export const INTER_PAGE_DELAY_MS = 200;

// Parent retry budget (1 attempt + 2 retries on a transient failure).
const RETRY_POLICY = { retries: 2 };

const STOP_REASON = {
  COMPLETE: 'complete',
  CAP: 'cap',
  FETCH_ERROR: 'fetch-error',
};

/**
 * Defence-in-depth endpoint check: HTTPS on exactly the Dover API host.
 * @param {string} url
 * @returns {string} the validated url
 */
export function assertDoverUrl(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`dover: invalid URL: ${url}`);
  }
  if (parsed.protocol !== 'https:') throw new Error(`dover: URL must use HTTPS: ${url}`);
  if (parsed.port !== '') throw new Error(`dover: a non-default port is not allowed: ${url}`);
  if (parsed.hostname !== HOST) {
    throw new Error(`dover: untrusted hostname "${parsed.hostname}" — must be ${HOST}`);
  }
  return url;
}

/**
 * Resolve the board a careers_url names. Two forms (parent #7290):
 *   - `https://app.dover.com/<Company>/careers/<board-uuid>` →
 *     `{ company, board, slug: null }`
 *   - `https://app.dover.com/jobs/<slug>` → `{ company: <slug>, board: null, slug }`;
 *     the board uuid is resolved from the slug at fetch time.
 * Returns null for any other host, a non-https URL, or any other path.
 * @param {{careers_url?: unknown}} entry
 * @returns {{company: string, board: string, slug: null} | {company: string, board: null, slug: string} | null}
 */
export function resolveBoard(entry) {
  const raw = typeof entry?.careers_url === 'string' ? entry.careers_url : '';
  if (!raw) return null;
  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' || parsed.hostname !== HOST) return null;
  const parts = parsed.pathname.split('/').filter(Boolean);
  const [company, marker, board] = parts;
  // The <Company>/careers/<uuid> route is checked first: a company literally
  // named "jobs" gives /jobs/careers/<uuid>, which must not be read as the
  // /jobs/<slug> form with slug "careers" (that would discard the board id).
  if (parts.length === 3 && company && marker === 'careers' && board && UUID_RE.test(board)) {
    let decoded;
    try {
      decoded = decodeURIComponent(company);
    } catch {
      decoded = company;
    }
    return { company: decoded, board: board.toLowerCase(), slug: null };
  }
  if (parts.length === 2 && company === 'jobs' && marker && SLUG_RE.test(marker)) {
    return { company: marker, board: null, slug: marker };
  }
  return null;
}

/**
 * The slug-lookup URL a `/jobs/<slug>` board resolves its uuid through.
 * `slug` is config-derived and already restricted to SLUG_RE.
 * @param {string} slug
 */
export function slugUrlFor(slug) {
  return `https://${HOST}/api/v1/careers-page-slug/${encodeURIComponent(slug)}`;
}

/**
 * The page-N list endpoint for one board. `board` is config-derived and
 * already restricted to UUID_RE, so the segment needs no further encoding.
 * @param {string} board
 * @param {number} page
 */
export function apiUrlFor(board, page) {
  const url = new URL(`${API_BASE}/${encodeURIComponent(board)}/jobs`);
  url.searchParams.set('limit', String(PAGE_SIZE));
  url.searchParams.set('offset', String(page * PAGE_SIZE));
  return url.href;
}

/**
 * Resolve the page cap: a positive integer `max_pages` on the entry, capped.
 * @param {{max_pages?: unknown}} entry
 */
export function resolveMaxPages(entry) {
  const v = entry?.max_pages;
  if (Number.isInteger(v) && v > 0) return Math.min(v, MAX_PAGES_CAP);
  return DEFAULT_MAX_PAGES;
}

/**
 * Render one Dover location the way Dover's careers page does:
 * REMOTE → "Remote (<place>)", HYBRID → "<place> (Hybrid)", otherwise "<place>".
 * @param {any} loc
 */
function formatLocation(loc) {
  if (!loc || typeof loc !== 'object') return '';
  const option = loc.location_option && typeof loc.location_option === 'object' ? loc.location_option : {};
  const place = [option.display_name, loc.name].find((v) => typeof v === 'string' && v.trim())?.trim() || '';
  const type = typeof loc.location_type === 'string' ? loc.location_type.toUpperCase() : '';
  if (type === 'REMOTE') return place ? `Remote (${place})` : 'Remote';
  if (type === 'HYBRID') return place ? `${place} (Hybrid)` : 'Hybrid';
  return place;
}

/**
 * Parse one page of the careers-page jobs endpoint. Exported for unit tests.
 *
 * Field mapping → the normalized job shape:
 *   - title:    `title`, trimmed (postings without one are dropped).
 *   - url:      `https://app.dover.com/apply/<Company>/<id>` — <Company> from
 *               the careers_url, <id> host-controlled and surrogate-safe encoded.
 *   - company:  the portal entry name.
 *   - location: every location rendered by formatLocation, primary first,
 *               joined with " · "; "Remote" when there are none and
 *               workplace_type is REMOTE.
 * Unpublished (`is_published: false`) and sample (`is_sample: true`) rows are
 * dropped.
 *
 * @param {any} json
 * @param {{ companyName: string, companySegment: string }} opts
 * @returns {{ jobs: Array<{title: string, url: string, company: string, location: string}>, rawCount: number, hasNext: boolean }}
 */
export function parseDoverPage(json, { companyName, companySegment }) {
  if (!json || typeof json !== 'object' || !Array.isArray(json.results)) {
    const got = json && typeof json === 'object' ? Object.keys(json).join(', ') : typeof json;
    throw new Error(`dover: unexpected response — expected results[], got: [${got}]`);
  }
  const rawCount = json.results.length;
  const jobs = [];
  // [spec, review round CAR-86 #18 — deliberate follow-up]: a non-string id
  // drops its row, so a Dover switch to numeric ids would empty the board
  // while rawCount > 0. Add a rawCount>0 && jobs.length===0 throw (and a
  // numeric-id fixture) when this source is next touched.
  for (const j of json.results) {
    if (!j || typeof j !== 'object') continue;
    if (j.is_published === false || j.is_sample === true) continue;
    const title = typeof j.title === 'string' ? j.title.trim() : '';
    if (!title) continue;
    const idSeg = typeof j.id === 'string' && j.id ? safeEncodeURIComponent(j.id) : null;
    if (!idSeg) continue;

    const locs = Array.isArray(j.locations) ? [...j.locations] : [];
    locs.sort((a, b) => Number(Boolean(b?.is_primary)) - Number(Boolean(a?.is_primary)));
    let location = [...new Set(locs.map(formatLocation).filter(Boolean))].join(' · ');
    if (!location && typeof j.workplace_type === 'string' && j.workplace_type.toUpperCase() === 'REMOTE') {
      location = 'Remote';
    }

    jobs.push({
      title,
      url: `https://${HOST}/apply/${companySegment}/${idSeg}`,
      company: companyName,
      location,
    });
  }
  return { jobs, rawCount, hasNext: typeof json.next === 'string' && json.next !== '' };
}

function normalize(row, entry) {
  return {
    id: `dover-${row.url}`,
    title: row.title,
    company: row.company || String(entry?.name ?? ''),
    url: row.url,
    salary: '',
    location: row.location || '',
    isRemote: /remote|удал[её]н/i.test(row.title),
    workplaceType: '',
    relocates: false,
    date: '',
    snippet: '',
    source: 'dover',
  };
}

/**
 * Fetch + normalize the Dover careers-page jobs for one board (paginated).
 * Mirrors the parent's fetch(): stop on a short page (raw count, before row
 * filtering) or a missing `next`, keep the partials on a later-page fetch
 * error, and mark the result `truncated` (canonical partial-read shape,
 * board-truncation.mjs) when a page cap or a fetch error — not the feed —
 * stopped the sweep.
 *
 * The parent also accepted a ctx.maxPages probe budget; web-ui's scanner has
 * no probe path, so the entry's own max_pages is the only cap here.
 *
 * @param {string} endpoint - a page-0 API URL (asserted here).
 * @param {{ fetchImpl?: Function, signal?: AbortSignal, company?: object, delayMs?: number }} [opts]
 * @returns {Promise<Array<object>>} normalized job rows
 */
export async function fetchDover(endpoint, opts = {}) {
  const { fetchImpl = fetch, signal, company, delayMs = INTER_PAGE_DELAY_MS, retries = RETRY_POLICY.retries } = opts;
  assertDoverUrl(endpoint);
  const entry = company ?? {};
  const board = resolveBoard(entry);
  if (!board) throw new Error(`dover: cannot derive the ${HOST} board for ${entry.name || endpoint}`);
  // A /jobs/<slug> URL names the board by slug; resolve it to the board uuid
  // and the company name first (parent #7290). Any failure here (404 for an
  // unknown slug, a body without a board uuid) throws: a board that cannot be
  // resolved is broken, not empty.
  let boardId = board.board;
  let companySegmentValue = board.company;
  if (board.slug) {
    const lookupUrl = slugUrlFor(board.slug);
    assertDoverUrl(lookupUrl); // SSRF guard before the lookup fetch too
    const lookup = await fetchJsonWithRetry(fetchImpl, lookupUrl, {
      signal,
      redirect: 'error',
      headers: { 'User-Agent': UA, Accept: 'application/json' },
      retries,
    });
    const id = lookup && typeof lookup === 'object' && typeof lookup.id === 'string' ? lookup.id.trim() : '';
    if (!UUID_RE.test(id)) {
      const got = lookup && typeof lookup === 'object' ? Object.keys(lookup).join(', ') : typeof lookup;
      throw new Error(`dover: unexpected slug lookup response for "${board.slug}" — expected an id (uuid), got: [${got}]`);
    }
    boardId = id.toLowerCase();
    const name = typeof lookup.name === 'string' ? lookup.name.trim() : '';
    if (name) companySegmentValue = name;
  }
  // The segment may come from the external slug-lookup `name`: route it
  // through the lone-surrogate-safe encoder (a bare encodeURIComponent would
  // throw and abort the whole board) and fall back to the SLUG_RE-checked slug
  // when the name cannot be encoded. Encoded once, outside the row loop.
  let companySegment = safeEncodeURIComponent(companySegmentValue);
  if (companySegment === null) {
    if (!board.slug) throw new Error(`dover: cannot encode the apply-URL company segment for ${entry.name || endpoint}`);
    companySegmentValue = board.slug;
    companySegment = safeEncodeURIComponent(board.slug);
  }
  const companyName = entry.name || companySegmentValue;

  const maxPages = resolveMaxPages(entry);
  const jobs = [];
  // Why pagination stopped. Only 'cap' earns the truncation flag.
  let stopReason = STOP_REASON.COMPLETE;
  let page = 0;
  for (; page < maxPages; page++) {
    if (page > 0 && delayMs > 0) await delay(delayMs, signal);
    let parsed;
    try {
      const json = await fetchJsonWithRetry(fetchImpl, apiUrlFor(boardId, page), {
        signal,
        redirect: 'error',
        headers: { 'User-Agent': UA, Accept: 'application/json' },
        retries,
      });
      // Parse INSIDE the try: a later-page shape throw keeps the pages already
      // collected (partials, the later-page invariant); on page 0 the throw
      // propagates — the first page failing means there is no board.
      parsed = parseDoverPage(json, { companyName, companySegment });
    } catch (err) {
      // The first page failing means there is no board to report on.
      if (page === 0) throw err;
      console.error(`⚠️  dover: ${entry.name} truncated at page ${page + 1} of ${maxPages} (${jobs.length} jobs): ${err.message}`);
      stopReason = STOP_REASON.FETCH_ERROR;
      break;
    }
    const { jobs: pageJobs, rawCount, hasNext } = parsed;
    for (const row of pageJobs) jobs.push(normalize(row, entry));
    // Natural end: a short page (raw count, before row filtering) or no `next`.
    // Break WITHOUT incrementing page so a short last-allowed page is not
    // mistaken for a ceiling stop below.
    if (rawCount < PAGE_SIZE || !hasNext) break;
  }

  if (stopReason === STOP_REASON.COMPLETE && page === maxPages) {
    stopReason = STOP_REASON.CAP;
    console.error(`⚠️  dover: ${entry.name} truncated at max_pages=${maxPages} (${jobs.length} jobs) — raise max_pages on this entry for more`);
  }

  if (stopReason === STOP_REASON.CAP || stopReason === STOP_REASON.FETCH_ERROR) {
    // CAR-255 parity (upstream dover) — the canonical partial-read signal
    // (board-truncation.mjs): the scan reports this board `partial`, not
    // `reachable`. Both a page cap and a mid-walk fetch error leave the
    // board partly read.
    markTruncated(jobs, stopReason === STOP_REASON.CAP ? 'page-cap' : 'fetch-error', { fetched: jobs.length });
  }
  return jobs;
}
