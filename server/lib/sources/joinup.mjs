// @ts-check
/**
 * joinup.ch source — Swiss startup job platform.
 *
 * Implements the web-ui source contract (rich job objects + `meta` for
 * auto-discovery). Detected from a `careers_url` whose host is joinup.ch.
 *
 * https://joinup.ch/jobs server-renders the newest page of postings into the
 * React Server Components payload (`self.__next_f.push([1, "..."])` script
 * chunks) as a dehydrated query: `"pages":[[ {job}, {job}, ... ]]`. Each job:
 *   { id, title, locationLabel, workMode, publishedAt, company,
 *     startupSlug, ... }
 * Public posting URL: https://joinup.ch/jobs/{id}
 *
 * The old /browse/jobs page (Typesense results in __NEXT_DATA__) now answers
 * 404 (parent career-ops #8273). Results come newest-first, so the SSR page
 * reliably holds the latest postings, which is what a periodic scan needs.
 * Older joinup roles are typically also tracked directly via their company's
 * ATS (Getro / Personio / Ashby / …).
 *
 * Only that first page is read, so a full page is reported as partial
 * (`truncated.reason = 'first-page-only'` via markTruncated) and the scanner
 * does not log the board as completely read.
 *
 * SINGLE-request board — no pagination. So the dead-board contract collapses
 * to its simplest form (parity with manfred): the sole request IS "page 1",
 * and because nothing has succeeded before it, a fetch failure OR a missing/
 * unparseable payload THROWS rather than being swallowed into an empty
 * result. A scraper break is not an empty board — failing closed lets scan/
 * portal-health record a real failure instead of quietly dropping the source
 * with a silent zero.
 *
 * Host-pinned + `redirect:'error'` (SSRF-safe): the URL fetched is always the
 * constant BROWSE_URL, never a caller-supplied endpoint. Used by the joinup
 * adapter (server/lib/portals/adapters/joinup.mjs).
 */
import { fetchText } from '../http-json.mjs';
import { markTruncated } from '../board-truncation.mjs';

export const BROWSE_URL = 'https://joinup.ch/jobs';

// Postings the server renders on the first page.
const FIRST_PAGE_SIZE = 20;

// A joinup payload job id is a uuid; rows without one are not ingestible.
const JOB_ID_RE = /^[0-9a-f-]{36}$/i;

// Host detect()/matches() anchor. Matches joinup.ch and any subdomain, and
// rejects path-spoofed / look-alike hosts (evil.example/joinup.ch, notjoinup.ch).
export const JOINUP_HOST_RE = /(^|\.)joinup\.ch$/i;

export const meta = {
  value: 'joinup',
  label: 'JOINUP',
  region: 'en',
};

/**
 * Defence-in-depth host guard: HTTPS + a joinup.ch host. Throws on failure,
 * returns the same URL when valid. The fetch always targets BROWSE_URL, so this
 * is belt-and-suspenders. Exported for tests.
 * @param {string} url
 * @returns {string}
 */
export function assertJoinupUrl(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`joinup: invalid URL: ${url}`);
  }
  if (parsed.protocol !== 'https:') throw new Error(`joinup: URL must use HTTPS: ${url}`);
  if (!JOINUP_HOST_RE.test(parsed.hostname)) {
    throw new Error(`joinup: untrusted hostname "${parsed.hostname}" — must be joinup.ch`);
  }
  return url;
}

/**
 * Coerce joinup's `publishedAt` into epoch ms. The payload carries an ISO
 * string, with numeric epochs on a few older records; both shapes are handled.
 * Non-positive / unparseable values are treated as MISSING (null) rather than
 * dating the posting to 1970. Exported for tests.
 * @param {unknown} value
 * @returns {number|null}
 */
export function toEpochMs(value) {
  if (value == null || value === '') return null;
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || value <= 0) return null;
    // Values below 1e12 are Unix seconds; at or above, already ms.
    return value < 1_000_000_000_000 ? value * 1000 : value;
  }
  const ms = Date.parse(String(value));
  return Number.isNaN(ms) || ms <= 0 ? null : ms;
}

// The RSC payload is a list of script chunks, each holding one JSON string
// literal. Unescape them and join, since a job object can straddle two chunks.
/** @param {string} html */
function flightPayload(html) {
  let out = '';
  for (const m of html.matchAll(/self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)/g)) {
    try { out += JSON.parse(m[1]); } catch (err) {
      // A dropped chunk could hide a job or corrupt the list, so fail closed.
      throw new Error(`joinup: a payload chunk is not a valid string literal (structure changed?) — ${/** @type {Error} */ (err).message}`);
    }
  }
  return out;
}

// Slice the balanced [...] that starts at `start`, honouring JSON strings.
/** @param {string} text @param {number} start */
function balancedArray(text, start) {
  let depth = 0;
  let inString = false;
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (inString) {
      if (c === '\\') i++;
      else if (c === '"') inString = false;
    } else if (c === '"') inString = true;
    else if (c === '[') depth++;
    else if (c === ']' && --depth === 0) return text.slice(start, i + 1);
  }
  return null;
}

/**
 * Read the first page of jobs out of the /jobs HTML. Throws when the payload
 * or the jobs list is missing or unparseable: that is a scraper break, not an
 * empty board.
 * @param {string} html
 * @returns {any[]}
 */
function parseJoinupJobs(html) {
  const flight = flightPayload(String(html ?? ''));
  const marker = '"pages":[[';
  const at = flight.indexOf(marker);
  if (at === -1) throw new Error('joinup: jobs page carries no "pages" list in its payload (structure changed?)');
  const raw = balancedArray(flight, at + marker.length - 1);
  if (raw === null) throw new Error('joinup: jobs list in the page payload is cut off (structure changed?)');
  let jobs;
  try { jobs = JSON.parse(raw); } catch (err) {
    throw new Error(`joinup: failed to parse the jobs list — ${/** @type {Error} */ (err).message}`);
  }
  return Array.isArray(jobs) ? jobs : [];
}

/**
 * Normalize one joinup /jobs payload job into the web-ui rich job shape, or
 * null when it is not ingestible (id not a uuid, or no non-blank title).
 * Exported for tests.
 *
 * The payload job carries NO workplace/remote signal, so isRemote/workplaceType/
 * relocates take the neutral values: isRemote false, workplaceType '' (unknown —
 * not "Onsite"), relocates false.
 *
 * @param {any} hit
 * @param {string} [fallbackCompany] used when the payload job has no company
 * @returns {object|null}
 */
export function normalizeJoinupHit(hit, fallbackCompany = '') {
  if (!hit || typeof hit !== 'object') return null;
  const { id, title } = hit;
  if (typeof id !== 'string' || !JOB_ID_RE.test(id)) return null;
  if (typeof title !== 'string' || !title.trim()) return null;

  const location = typeof hit.locationLabel === 'string' ? hit.locationLabel : '';
  const ms = toEpochMs(hit.publishedAt);
  const company = (typeof hit.company === 'string' && hit.company.trim()) || fallbackCompany || '';

  return {
    id: `joinup-${id}`,
    title: title.trim(),
    company,
    url: `https://joinup.ch/jobs/${id}`,
    salary: '',
    location,
    isRemote: false,
    workplaceType: '',
    relocates: false,
    date: ms != null ? new Date(ms).toISOString() : '',
    snippet: '',
    source: 'joinup',
  };
}

/**
 * Parse a joinup /jobs page's HTML into web-ui job objects. Joins the RSC
 * payload chunks, reads the dehydrated `"pages":[[ ... ]]` job list, keeps
 * only jobs with a uuid id AND a title, and dedupes by url. Exported for
 * tests.
 *
 * FAILS CLOSED: a missing payload, a malformed payload chunk or a truncated/
 * unparseable jobs list THROWS — a silent zero would look like an empty board
 * and quietly drop the source from every scan. A structurally valid payload
 * with no jobs is a genuinely empty board → [].
 *
 * Only the first page is read, so a full page is marked partial:
 * `truncated.reason = 'first-page-only'`, `fetched` = the raw page size
 * (before filtering).
 *
 * @param {string} html raw /jobs-page HTML
 * @param {{ company?: object }} [opts]
 * @returns {object[]}
 */
export function parseJoinupHtml(html, opts = {}) {
  const { company } = opts;
  const fallbackCompany = (company && typeof company.name === 'string' && company.name.trim())
    ? company.name.trim()
    : '';

  let hits;
  try {
    hits = parseJoinupJobs(html);
  } catch (err) {
    // Name the entry, fall back without one (parent contract). A FUNCTION
    // replacer keeps "$" in a name literal (no $& / $` expansion).
    const label = fallbackCompany ? `joinup: ${fallbackCompany}: ` : 'joinup: ';
    throw new Error(/** @type {Error} */ (err).message.replace(/^joinup: /, () => label));
  }

  const out = [];
  const seen = new Set();
  for (const hit of hits) {
    const job = normalizeJoinupHit(hit, fallbackCompany);
    if (job && !seen.has(job.url)) {
      seen.add(job.url);
      out.push(job);
    }
  }
  // A full first page is the only sign there may be more.
  if (hits.length >= FIRST_PAGE_SIZE) markTruncated(out, 'first-page-only', { fetched: hits.length });
  return out;
}

/**
 * Fetch + normalize the joinup board. A SINGLE host-pinned request to the
 * constant BROWSE_URL (joinup.ch, HTTPS), `redirect:'error'`. A transport
 * failure (fetchText throws on non-2xx) or a missing/unparseable payload
 * propagates — the dead-board contract for a single-request board.
 *
 * @param {string} [endpoint] adapter-built endpoint (always BROWSE_URL); the
 *   fetch is host-pinned to BROWSE_URL regardless, so this is accepted for the
 *   registry contract but never used as the fetch target.
 * @param {{ fetchImpl?: Function, signal?: AbortSignal, company?: object }} [opts]
 * @returns {Promise<object[]>}
 */
export async function fetchJoinup(endpoint = BROWSE_URL, opts = {}) {
  const { fetchImpl = fetch, signal, company } = opts;
  // Host-pinned: fetch the constant BROWSE_URL, never a caller-supplied value.
  assertJoinupUrl(BROWSE_URL);
  const html = await fetchText(fetchImpl, BROWSE_URL, { signal, redirect: 'error' });
  return parseJoinupHtml(html, { company });
}
