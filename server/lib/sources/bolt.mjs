// @ts-check
/**
 * Bolt source — Bolt's own careers site (bolt.eu/en/careers/positions/).
 *
 * A single-company source, like atlassian.mjs: Bolt runs no ATS widget and
 * exposes no JSON API. The page is a Next.js app-router document, and every
 * open position ships in the ONE HTML response, as the `parsedJobs` prop
 * inside the flight stream (`self.__next_f.push([1,"…"])` chunks):
 *
 *   { id, header: { roleTitle, parentTeamTitle, locations: [{ city, country, countryCode }] },
 *     body: { description, jobPostedDate: "$D2026-10-07T00:00:00.000Z", … } }
 *
 * The 20 cards on screen are a client-side paging of that array, so there is
 * nothing to page: one GET returns the whole board (187 postings on
 * 2026-11-18, about 590 KB). The flight stream is joined by `readFlightStream`
 * from deel.mjs (the same app-router stream, with the same rule: one chunk that
 * will not decode is skipped, not fatal).
 *
 * Ported from the parent's providers/bolt.mjs (parent #7337). Deviations for
 * the web-ui source contract: the fetch goes through the shared
 * fetchTextWithRetry (injected fetchImpl, `redirect: 'error'`), the endpoint is
 * read from the fixed POSITIONS_URL whatever the entry carries, and the
 * positions are normalized to the scanner's row shape — `postedAt` becomes the
 * row's `date` ('YYYY-MM-DD'), and the parent's `locations[]` / `country`
 * fields are not emitted (web-ui has neither a row field nor a consumer).
 */
import { fetchTextWithRetry, BROWSER_LIKE_USER_AGENT } from '../http-json.mjs';
import { safeEncodeURIComponent } from './_safe-url.mjs';
import { requireArray } from './_shape.mjs';
import { readFlightStream } from './deel.mjs';

export const meta = {
  value: 'bolt',
  label: 'Bolt',
  region: 'en',
};

// The listing is always read from this fixed page, whatever path or locale the
// entry carries: only the host is a trust boundary.
export const POSITIONS_URL = 'https://bolt.eu/en/careers/positions/';
export const ALLOWED_HOST = 'bolt.eu';

const JOB_ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PARSED_JOBS_KEY = '"parsedJobs":';

/**
 * Defence-in-depth endpoint check: HTTPS on exactly bolt.eu, default port only.
 * Runs on the fixed endpoint before any request — a tampered constant can
 * never point the fetch somewhere else.
 * @param {string} url
 * @returns {string} the validated url
 */
export function assertBoltUrl(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`bolt: invalid URL: ${url}`);
  }
  if (parsed.protocol !== 'https:') throw new Error(`bolt: URL must use HTTPS: ${url}`);
  if (parsed.port !== '') throw new Error(`bolt: a non-default port is not allowed: ${url}`);
  if (parsed.hostname !== ALLOWED_HOST) {
    throw new Error(`bolt: untrusted hostname "${parsed.hostname}" — must be ${ALLOWED_HOST}`);
  }
  return url;
}

/**
 * The `parsedJobs` container of the flight stream, found with a string-aware
 * bracket match. Returns undefined when the key is absent or the container
 * never closes; a present container of the wrong shape is returned as-is, so
 * requireArray names what arrived instead of the page silently reading as
 * "no jobs".
 * @param {string} flight
 * @returns {unknown}
 */
function extractParsedJobs(flight) {
  const key = flight.indexOf(PARSED_JOBS_KEY);
  if (key < 0) return undefined;
  const start = key + PARSED_JOBS_KEY.length;
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = start; i < flight.length; i++) {
    const c = flight[i];
    if (inStr) {
      if (esc) esc = false;
      else if (c === '\\') esc = true;
      else if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') inStr = true;
    else if (c === '[' || c === '{') depth++;
    else if (c === ']' || c === '}') {
      if (--depth === 0) {
        try {
          return JSON.parse(flight.slice(start, i + 1));
        } catch {
          return undefined;
        }
      }
    }
  }
  return undefined;
}

// "$D2026-10-07T00:00:00.000Z" is a Next.js date marker.
/** @param {unknown} value @returns {number | undefined} */
function toEpochMs(value) {
  if (typeof value !== 'string' || !value) return undefined;
  const parsed = Date.parse(value.replace(/^\$D/, ''));
  return Number.isNaN(parsed) ? undefined : parsed;
}

/**
 * Parse the careers page HTML into web-ui job rows. Throws when the page
 * carries no `parsedJobs` array, or carries positions of which none parses (a
 * markup change); an empty array is an empty board.
 *
 * @param {string} html
 * @param {string} [entryName]
 * @returns {Array<object>} scanner job rows
 */
export function parsePositions(html, entryName) {
  const flight = typeof html === 'string' ? readFlightStream(html) : '';
  const container = extractParsedJobs(flight);
  if (container === undefined) {
    throw new Error('bolt: job data (parsedJobs) not found in the careers page — markup changed?');
  }
  const rows = requireArray(container, 'bolt parsedJobs');

  const company = String(entryName ?? '').trim() || 'Bolt';
  const jobs = [];
  const seen = new Set();
  for (const row of rows) {
    const r = /** @type {any} */ (row);
    const id = typeof r?.id === 'string' ? r.id : '';
    const title = typeof r?.header?.roleTitle === 'string' ? r.header.roleTitle.trim() : '';
    if (!JOB_ID_RE.test(id) || !title || seen.has(id)) continue;
    const seg = safeEncodeURIComponent(id);
    if (seg === null) continue;
    seen.add(id);

    const locs = Array.isArray(r.header.locations) ? r.header.locations : [];
    const places = locs
      .map((/** @type {any} */ l) => [l?.city, l?.country]
        .filter((p) => typeof p === 'string' && p.trim())
        .map((p) => String(p).trim())
        .join(', '))
      .filter(Boolean);
    const location = places.join('; ');

    const url = `${POSITIONS_URL}${seg}/`;
    const postedAt = toEpochMs(r.body?.jobPostedDate);
    jobs.push({
      id: `bolt-${id}`,
      title,
      company,
      url,
      salary: '',
      location,
      isRemote: /remote|удал[её]н/i.test(`${title} ${location}`),
      workplaceType: '',
      relocates: false,
      date: postedAt === undefined ? '' : new Date(postedAt).toISOString().slice(0, 10),
      snippet: '',
      source: 'bolt',
      listingIdentity: { ats_provider: 'bolt', board_slug: 'bolt', posting_id: id },
    });
  }

  // Positions present but none parsed: the row layout changed.
  if (rows.length > 0 && jobs.length === 0) {
    throw new Error('bolt: positions present but none parsed — markup changed?');
  }
  return jobs;
}

/**
 * Fetch + normalize the whole Bolt board (single request to the fixed page).
 *
 * The entry's own `careers_url` / locale is never read: the request always
 * targets POSITIONS_URL, re-validated against the pinned host first.
 *
 * @param {string} _endpoint the adapter-built endpoint (fixed; not read)
 * @param {{ fetchImpl?: Function, signal?: AbortSignal, company?: object }} [opts]
 * @returns {Promise<Array<object>>} normalized job rows
 */
export async function fetchBolt(_endpoint, opts = {}) {
  const { fetchImpl = fetch, signal, company } = opts;
  const url = assertBoltUrl(POSITIONS_URL);
  // A scan aborted before the first request fails loud, not as an empty board.
  signal?.throwIfAborted();
  // redirect:'error' blocks SSRF via server-side redirects; the endpoint is a
  // fixed, host-pinned literal, so the final host can only stay bolt.eu.
  const html = await fetchTextWithRetry(fetchImpl, url, {
    signal,
    redirect: 'error',
    headers: {
      accept: 'text/html',
      'accept-language': 'en-US,en;q=0.9',
      'User-Agent': BROWSER_LIKE_USER_AGENT,
    },
  });
  return parsePositions(html, String(company?.name ?? ''));
}
