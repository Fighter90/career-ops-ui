/**
 * RemoteOK source — board-wide remote-jobs aggregator feed.
 *   GET https://remoteok.com/api
 *
 * Implements the
 * web-ui source contract (rich job objects + `meta` for auto-discovery).
 *
 * The feed is a JSON array whose first element is a `{ legal, … }` metadata
 * object (skipped). All postings are remote, so `isRemote` is always true and
 * the en-scanner's title_filter / location_filter gate the rows afterwards.
 *
 * Phase-2 URL pinning (v1.242.0 sources-6); FULL-R2 tightened the feed guard:
 * the feed URL must be https on the pinned remoteok.com host (a subdomain
 * mirror of the board itself stays allowed — an arbitrary https host does
 * not). Every job `url` is display-only but flows into scan history and
 * generated documents, so it is pinned to https on the exact remoteok.com
 * host; anything else is dropped.
 *
 * Used by the remoteok adapter (server/lib/portals/adapters/remoteok.mjs).
 */
import { fetchJson, labeledHttpError } from '../http-json.mjs';
import { htmlToText } from '../html-to-text.mjs';

const UA = 'career-ops-web-ui/1.0';

export const FEED_URL = 'https://remoteok.com/api';

// Anchored: `remoteok.com` itself or any subdomain — never a lookalike
// (`remoteok.com.evil.com`) or a substring (`evilremoteok.com`).
export const REMOTEOK_HOST_RE = /(?:^|\.)remoteok\.com$/i;

// v1.69.0 (P-14) — self-describing adapter metadata; see ashby.mjs.
export const meta = {
  value: 'remoteok',
  label: 'RemoteOK',
  region: 'en',
};

/**
 * Guard on the feed URL (the one server-fetched request): HTTPS on the pinned
 * board host — `remoteok.com` itself or a subdomain (FULL-R2: the old guard
 * accepted ANY https host, so an `api:` override pointing at an internal or
 * lookalike host was fetched with no resolve-time private-address check — a
 * live SSRF). The job-url pin below carries the exact-host rule for links.
 * @param {string} url
 */
export function assertRemoteOkUrl(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`remoteok: invalid URL: ${url}`);
  }
  if (parsed.protocol !== 'https:') throw new Error(`remoteok: URL must use HTTPS: ${url}`);
  if (!REMOTEOK_HOST_RE.test(parsed.hostname)) {
    throw new Error(`remoteok: untrusted hostname "${parsed.hostname}" — must be on remoteok.com`);
  }
  return url;
}

/** https: + the exact pinned board host — the only accepted job URL shape. */
function isTrustedJobUrl(value) {
  if (typeof value !== 'string') return false;
  let parsed;
  try {
    parsed = new URL(value.trim());
  } catch {
    return false;
  }
  return parsed.protocol === 'https:' && REMOTEOK_HOST_RE.test(parsed.hostname);
}

/**
 * `date` is ISO 8601 with an offset (2026-11-02T10:43:35+00:00). Without a
 * parseable one the client "Posted within" age filter can't judge the row, so
 * unparseable junk must not flow through as garbage: it stays '' (undated).
 * (#6274)
 * @param {unknown} value
 * @returns {string}
 */
function toIsoDate(value) {
  if (typeof value !== 'string' || !value.trim()) return '';
  const s = value.trim();
  return Number.isNaN(Date.parse(s)) ? '' : s;
}

/** tiny stable hash (djb2) → base36, for postings with no native id. */
function djb2(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h) ^ str.charCodeAt(i);
  return (h >>> 0).toString(36);
}

// K1 (parent #7605) — the feed serves some rows with UTF-8 bytes exposed as
// Latin-1 code points ("München" arrives as "MÃ¼nchen"): mojibake in titles,
// companies, locations and descriptions.
const utf8Decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });

/**
 * Repair feed text whose UTF-8 bytes arrived decoded as Latin-1 code points.
 * The heuristic: the value must contain at least one lead/continuation pair
 * shape ([\u00c2-\u00f4][\u0080-\u00bf]) and nothing above U+00FF; a value
 * that fails the strict re-decode (genuine Latin-1 content elsewhere in the
 * string) or already carries multibyte Unicode is returned as is.
 * @param {unknown} value
 * @returns {unknown}
 */
function repairFeedText(value) {
  if (typeof value !== 'string') return value;
  if (!/[\u00c2-\u00f4][\u0080-\u00bf]/u.test(value) || /[^\u0000-\u00ff]/u.test(value)) return value;
  try {
    return utf8Decoder.decode(Buffer.from(value, 'latin1'));
  } catch {
    return value;
  }
}

/**
 * A salary bound, or undefined. Only a number or a numeric string counts; a
 * boolean, array or object gives no value (and is never Number()-coerced, so
 * a throwing valueOf cannot drop the whole fetch). The feed gives 0 when the
 * poster gave no salary, and 0 is no value. (K2, parent #7660)
 * @param {unknown} value
 * @returns {number | undefined}
 */
function salaryBound(value) {
  if (typeof value !== 'number' && typeof value !== 'string') return undefined;
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

/**
 * Fetch + normalize the RemoteOK public feed.
 * @param {string} feedUrl
 * @param {{ fetchImpl?: Function, signal?: AbortSignal }} [opts]
 */
export async function fetchRemoteOk(feedUrl = FEED_URL, opts = {}) {
  const { fetchImpl = fetch, signal } = opts;
  assertRemoteOkUrl(feedUrl);
  // The guarded transport: redirect:'error' closes the SSRF-via-redirect
  // vector, and on the real network path the host is resolved and refused if
  // it points at a private/loopback address.
  const data = await fetchJson(fetchImpl, feedUrl, {
    signal,
    headers: { 'User-Agent': UA, Accept: 'application/json' },
  }).catch((e) => { throw labeledHttpError(e, 'RemoteOK'); });
  if (!Array.isArray(data)) {
    throw new Error(`RemoteOK: unexpected API response — expected a JSON array, got ${data === null ? 'null' : typeof data}`);
  }
  return data
    .filter((j) => j && typeof j === 'object'
      && typeof j.position === 'string' && j.position.trim() !== ''
      && isTrustedJobUrl(j.url))
    .map((j) => normalize(j))
    // A row whose repaired title is empty carries nothing to scan (#7605).
    .filter((job) => job.title !== '');
}

function normalize(j) {
  const url = j.url.trim();
  const native = j.id != null ? String(j.id) : (j.slug || djb2(url));
  // K1 (parent #7605): the four free-text fields are repaired BEFORE the
  // trim/strip, so a mojibake nbsp inside the HTML still becomes one space.
  // Every row carries the posting's HTML in `description`, so it costs no
  // request. The en-scanner's content_filter (`j.description ?? j.snippet`)
  // and the years_min reader match on it; empty/garbage → '' (the "no signal"
  // path both handle). (parent #6565)
  // K2 (parent #7660): `salary_min` / `salary_max` are USD per year, and 0
  // when the poster gave none; a one-sided range fills the other bound, as
  // leverSalary does. The web-ui row carries the display string the client
  // salary filter parses.
  const lo = salaryBound(j.salary_min);
  const hi = salaryBound(j.salary_max);
  const salary = lo !== undefined || hi !== undefined
    ? `${Math.min(lo ?? hi, hi ?? lo)}–${Math.max(lo ?? hi, hi ?? lo)} USD`
    : '';
  return {
    id: `remoteok-${native}`,
    title: repairFeedText(j.position).trim(),
    company: typeof j.company === 'string' ? repairFeedText(j.company).trim() : '',
    url,
    salary,
    location: typeof j.location === 'string' ? repairFeedText(j.location).trim() : '',
    isRemote: true,
    workplaceType: 'Remote',
    relocates: false,
    date: toIsoDate(j.date),
    snippet: '',
    description: htmlToText(repairFeedText(j.description)),
    source: 'remoteok',
  };
}
