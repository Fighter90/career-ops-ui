/**
 * Hacker News "Ask HN: Who is hiring?" source — no auth required.
 *
 * Two-step fetch via Algolia HN API:
 *   1. GET SEARCH_URL → find the latest monthly hiring thread objectID, filtered
 *      to stories posted by the "whoishiring" account (tags=story,author_whoishiring)
 *      rather than a free-text query. A free-text
 *      "Ask HN Who is hiring" query against search_by_date can, once enough time
 *      passes since the monthly thread posted, rank an unrelated recent story
 *      above it in the top date-sorted hits — every one fails the title regex
 *      and the provider throws "thread not found" while the real thread sits a
 *      few pages back. The account tag returns only its own threads, so
 *      date-ordering always surfaces the latest real one first.
 *   2. GET ITEMS_BASE + id → thread's top-level `children` are job posts (free-form text).
 *
 * Posts are free-form; we guarantee only:
 *   - title  : first non-empty line of the comment (HTML stripped, entities decoded)
 *   - url    : first https?:// link found anywhere in the comment text
 *
 * Children with no extractable URL are dropped. Deleted/dead children are also dropped.
 *
 * Shared HTTP context (upstream #6680): the two fetches go through the shared
 * transport — the scanner injects a timeout-wrapped fetchImpl, the shared
 * helper names the HTTP status on a non-2xx (a 503 HTML page never surfaces as
 * a JSON parse error), and the source DECLARED its own `redirect: 'error'`
 * policy on every call rather than relying on the helper's default, so a
 * server-side 3xx can never be followed.
 *
 * Used by the hackernews adapter (server/lib/portals/adapters/hackernews.mjs).
 */
import { decodeEntities } from '../html-entities.mjs';

import { fetchJson, labeledHttpError } from '../http-json.mjs';

const UA = 'career-ops-web-ui/1.0';

export const SEARCH_URL =
  'https://hn.algolia.com/api/v1/search_by_date?tags=story,author_whoishiring&hitsPerPage=5';

export const ITEMS_BASE = 'https://hn.algolia.com/api/v1/items/';

export const HN_ALGOLIA_HOST = 'hn.algolia.com';

export const meta = {
  value: 'hackernews',
  label: 'Hacker News (Who is hiring)',
  region: 'en',
};

/** tiny stable hash (djb2) → base36, for URL-derived IDs. */
function djb2(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h) ^ str.charCodeAt(i);
  return (h >>> 0).toString(36);
}

/**
 * Assert the URL uses HTTPS and points to hn.algolia.com.
 * Throws on any other host or non-HTTPS scheme.
 * @param {string} url
 * @returns {string} the url, unmodified, if valid
 */
export function assertHnUrl(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`hackernews: invalid URL: ${url}`);
  }
  if (parsed.protocol !== 'https:') {
    throw new Error(`hackernews: URL must use HTTPS: ${url}`);
  }
  if (parsed.hostname !== HN_ALGOLIA_HOST) {
    throw new Error(`hackernews: untrusted hostname "${parsed.hostname}" — expected ${HN_ALGOLIA_HOST}`);
  }
  return url;
}

/**
 * Find the objectID of the latest "Ask HN: Who is hiring?" story from Algolia search hits.
 * Picks the first hit whose title matches /who is hiring/i (Algolia returns newest first).
 * Returns null if no matching hit is found.
 *
 * @param {unknown} searchJson  Parsed Algolia search_by_date response.
 * @returns {string|null}
 */
export function findHiringThreadId(searchJson) {
  if (!searchJson || typeof searchJson !== 'object') return null;
  const hits = /** @type {any} */ (searchJson).hits;
  if (!Array.isArray(hits) || hits.length === 0) return null;
  const RE = /who\s+is\s+hiring/i;
  for (const hit of hits) {
    if (hit && typeof hit.objectID === 'string' && typeof hit.title === 'string') {
      if (RE.test(hit.title)) return hit.objectID;
    }
  }
  return null;
}

/**
 * Replace each `<a ... href="...">...</a>` anchor with its href, as the retired
 * regex `/<a\s[^>]*href="([^"]+)"[^>]*>.*?<\/a>/gi` did, in linear time.
 *
 * The regex rescanned the rest of the comment from every `<a ` opener that had
 * no closing `>` (and from every closed anchor with no `</a>` on the same
 * line), so a hostile comment stalled the scanner. Precomputing the next `>`,
 * quote, closer and newline makes each candidate O(1); the anchor shape (tag
 * attributes, ignored case, a dot run that stops at a line terminator) is kept.
 * @param {string} raw
 * @returns {string}
 */
function replaceAnchorHrefs(raw) {
  const n = raw.length;
  if (n < 6) return raw;

  // No `</a>` closer anywhere means no anchor can match — skip the arrays and
  // the scans (the hostile no-closer run is the common failing shape).
  let hasClose = false;
  for (let i = raw.indexOf('<'); i !== -1 && i + 3 < n; i = raw.indexOf('<', i + 1)) {
    if (raw.charCodeAt(i + 1) === 47
      && (raw.charCodeAt(i + 2) === 97 || raw.charCodeAt(i + 2) === 65)
      && raw.charCodeAt(i + 3) === 62) { hasClose = true; break; }
  }
  if (!hasClose) return raw;

  const nextGt = new Int32Array(n + 1);
  const nextQuote = new Int32Array(n + 1);
  const nextLineTerm = new Int32Array(n + 1);
  const nextClose = new Int32Array(n + 1);
  nextGt[n] = n;
  nextQuote[n] = n;
  nextLineTerm[n] = n;
  nextClose[n] = n;
  const eqCI = (cp, lower) => cp === lower || cp === lower - 32;
  for (let i = n - 1; i >= 0; i--) {
    const cp = raw.charCodeAt(i);
    nextGt[i] = cp === 62 ? i : nextGt[i + 1];
    nextQuote[i] = cp === 34 ? i : nextQuote[i + 1];
    nextLineTerm[i] = (cp === 10 || cp === 13 || cp === 0x2028 || cp === 0x2029) ? i : nextLineTerm[i + 1];
    const closeHere = cp === 60 && i + 3 < n
      && raw.charCodeAt(i + 1) === 47 && eqCI(raw.charCodeAt(i + 2), 97) && raw.charCodeAt(i + 3) === 62;
    nextClose[i] = closeHere ? i : nextClose[i + 1];
  }

  // Every `href="..."` that can actually close its tag and reach `</a>` on the
  // same line as the content. Sorted by position, so one binary search finds
  // the rightmost valid one before a candidate's first `>`.
  const hrefs = [];
  for (let h = 0; h + 6 <= n; h++) {
    if (!eqCI(raw.charCodeAt(h), 104) || !eqCI(raw.charCodeAt(h + 1), 114)
      || !eqCI(raw.charCodeAt(h + 2), 101) || !eqCI(raw.charCodeAt(h + 3), 102)
      || raw.charCodeAt(h + 4) !== 61 || raw.charCodeAt(h + 5) !== 34) continue;
    const valueStart = h + 6;
    const valueEnd = valueStart < n ? nextQuote[valueStart] : n;
    if (valueEnd >= n || valueEnd === valueStart) continue;
    const tagEnd = nextGt[valueEnd + 1];
    if (tagEnd >= n) continue;
    const contentStart = tagEnd + 1;
    const closeAt = nextClose[contentStart];
    if (closeAt >= n || nextLineTerm[contentStart] <= closeAt) continue;
    hrefs.push({ h, valueStart, valueEnd, end: closeAt + 4 });
  }
  if (hrefs.length === 0) return raw;

  let out = '';
  let last = 0;
  let cursor = 0;
  for (let s = 0; s + 2 < n; s++) {
    if (s < cursor || raw.charCodeAt(s) !== 60 || !eqCI(raw.charCodeAt(s + 1), 97)
      || !/\s/.test(raw[s + 2])) continue;
    const attrStart = s + 3;
    const maxHrefStart = nextGt[attrStart] - 6;
    if (maxHrefStart < attrStart) continue;
    let lo = 0;
    let hi = hrefs.length - 1;
    let found = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (hrefs[mid].h <= maxHrefStart) { found = mid; lo = mid + 1; } else hi = mid - 1;
    }
    if (found < 0 || hrefs[found].h < attrStart) continue;
    const hit = hrefs[found];
    out += raw.slice(last, s) + raw.slice(hit.valueStart, hit.valueEnd);
    last = hit.end;
    cursor = hit.end;
  }
  return last === 0 ? raw : out + raw.slice(last);
}

/** Parent test-facing name for the linear anchor pass. */
export { replaceAnchorHrefs as replaceAnchorsWithHref };

/**
 * Linear replacement for `/<([^>]*)(>?)/g` with the keep-unclosed replacer:
 * a closed tag with a non-empty body becomes one space; `<>` and a tag that
 * never closes are returned unchanged. One forward walk instead of a regex
 * match and callback per tag (40,000 tags: ~20 ms → ~2 ms).
 * @param {string} s
 * @returns {string}
 */
function stripTags(s) {
  let out = '';
  let last = 0;
  let spaces = 0;
  for (let i = 0; i < s.length;) {
    const lt = s.indexOf('<', i);
    if (lt === -1) break;
    const gt = s.indexOf('>', lt + 1);
    if (gt === -1) break;
    i = gt + 1;
    if (gt === lt + 1) continue; // `<>` is kept unchanged
    if (lt > last) {
      if (spaces) { out += ' '.repeat(spaces); spaces = 0; }
      out += s.slice(last, lt);
    }
    spaces += 1;
    last = gt + 1;
  }
  if (spaces) out += ' '.repeat(spaces);
  return out + s.slice(last);
}

/**
 * Parse a single HN comment child into { title, url } or null.
 *
 * - Strips HTML tags (anchors: href value replaces the tag so URL extraction works).
 * - Decodes named HTML entities.
 * - title = first non-empty line, truncated to 200 chars, URL-stripped.
 * - url   = first https?:// link found anywhere in the text.
 * - Returns null when there is no extractable URL or no non-empty line.
 *
 * @param {{ text?: string, deleted?: boolean, dead?: boolean }} child
 * @returns {{ title: string, url: string, rawText: string } | null}
 */
export function extractPost(child) {
  if (!child || child.deleted || child.dead) return null;
  const raw = typeof child.text === 'string' ? child.text : '';
  if (!raw.trim()) return null;

  // Anchors: replace with href so the URL survives tag stripping. Shared
  // decoder (not a 7-form local map) so numeric and other named entities —
  // &#8211;, &#232;, &uuml; — decode too instead of surviving into the title.
  const plain = decodeEntities(stripTags(replaceAnchorHrefs(raw)
    .replace(/<\/?(?:p|br|div|li|h[1-6])\b[^>]*(>?)/gi, (tag, close) => (close ? '\n' : tag))))
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n');

  // First non-empty line → title (strip any embedded URL, collapse spaces, cap at 200).
  const lines = plain.split('\n').map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) return null;

  const rawTitle = lines[0]
    .replace(/https?:\/\/[^\s]+/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .slice(0, 200);
  if (!rawTitle) return null;

  // First https?:// link anywhere in the plain text.
  const urlMatch = plain.match(/https?:\/\/[^\s<>"')]+/);
  if (!urlMatch) return null;
  const url = urlMatch[0].replace(/[.,;!?)]+$/, '');

  return { title: rawTitle, url, rawText: plain };
}

/**
 * Fetch and normalize jobs from HN "Who is hiring?" thread.
 *
 * @param {string} _url  Nominal URL (ignored — SEARCH_URL is always used).
 * @param {{ fetchImpl?: Function, signal?: AbortSignal }} [opts]
 * @returns {Promise<Array<object>>}
 */
export async function fetchHackerNews(_url, opts = {}) {
  const { fetchImpl = fetch, signal } = opts;

  // Step 1 — find the latest monthly hiring thread.
  assertHnUrl(SEARCH_URL);
  const searchJson = await fetchJson(fetchImpl, SEARCH_URL, {
    signal,
    // Declared redirect policy (upstream #6680): refuse to follow server-side
    // redirects — this source's own contract, not a reliance on the helper's
    // default. Identical behavior today; explicit so the policy survives a
    // helper-default change.
    redirect: 'error',
    headers: { 'User-Agent': UA, Accept: 'application/json' },
  }).catch((e) => { throw labeledHttpError(e, 'hackernews: search'); });
  const threadId = findHiringThreadId(searchJson);
  if (!threadId) {
    // The parent career-ops source throws here: a search that names no
    // "Who is hiring?" thread means the API changed or the account vanished.
    // Returning [] made the source look healthy-but-empty and the scan
    // "succeed" with zero postings.
    throw new Error('hackernews: no "Ask HN: Who is hiring?" thread found in search hits');
  }

  // Step 2 — fetch the thread item.
  const itemUrl = `${ITEMS_BASE}${threadId}`;
  assertHnUrl(itemUrl);
  const itemJson = await fetchJson(fetchImpl, itemUrl, {
    signal,
    redirect: 'error', // same declared policy as the search hop
    headers: { 'User-Agent': UA, Accept: 'application/json' },
  }).catch((e) => { throw labeledHttpError(e, `hackernews: items (thread ${threadId})`); });
  const item = itemJson;
  if (!item || !Array.isArray(item.children)) {
    // Same contract: an item without its children array is a broken thread
    // payload, not a thread with zero comments.
    throw new Error(`hackernews: thread item ${threadId} carries no children array`);
  }
  const children = item.children;

  const jobs = [];
  for (const child of children) {
    const post = extractPost(child);
    if (!post) continue;
    jobs.push(normalize(post));
  }
  return jobs;
}

/**
 * Detect "remote" in a title/text (case-insensitive).
 * @param {string} text
 */
function isRemotePost(text) {
  return /\bremote\b/i.test(text);
}

function normalize({ title, url, rawText }) {
  const remote = isRemotePost(title) || isRemotePost(rawText);
  // First ~160 chars of raw text as snippet (single-line).
  const snippet = rawText.replace(/\s+/g, ' ').trim().slice(0, 160);
  return {
    id: `hackernews-${djb2(url)}`,
    title,
    company: '',
    url,
    salary: '',
    location: '',
    isRemote: remote,
    workplaceType: remote ? 'Remote' : 'Onsite',
    relocates: false,
    date: '',
    snippet,
    source: 'hackernews',
  };
}
