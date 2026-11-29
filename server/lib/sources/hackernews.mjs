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
 * `text.replace(/<a\s[^>]*href="([^"]+)"[^>]*>.*?<\/a>/gi, (_, href) => href)`
 * in O(n log n), with the same result on every input. Exported for tests.
 *
 * At an `<a` plus one whitespace character, the pattern reads up to the first
 * `>` (g1) and backtracks from there for `href="`; then the value up to the
 * next `"`, everything up to the next `>`, and the shortest run with no line
 * terminator in it up to the first `</a>`. Once `href="` is placed each of
 * those parts has one way to match, so whether an `href="` completes depends
 * on its own position alone, and the pattern takes the rightmost one between
 * the opener and g1 that does. The regex worked that out again from every
 * opener, rescanning the rest of the text when none completed; here each
 * `href="` is tried once and every lookup is a binary search.
 *
 * Ported from parent career-ops (#7384). The input is third-party HN comment
 * text: one malformed or hostile comment must not stall the scan.
 *
 * @param {string} text
 * @returns {string}
 */
export function replaceAnchorsWithHref(text) {
  const positions = (re) => [...text.matchAll(re)].map((m) => m.index);
  const gts = positions(/>/g);
  const quotes = positions(/"/g);
  const closers = positions(/<\/a>/gi);
  const lineEnds = positions(/[\n\r\u2028\u2029]/g);
  const hrefs = positions(/href="/gi);
  // Index of the first element >= pos (list.length when there is none).
  const firstAtOrAfter = (list, pos) => {
    let lo = 0;
    let hi = list.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (list[mid] < pos) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  };
  const next = (list, pos) => {
    const i = firstAtOrAfter(list, pos);
    return i < list.length ? list[i] : -1;
  };
  /** @type {Map<number, {end: number, href: string} | null>} */
  const completions = new Map();
  const completion = (h) => {
    if (completions.has(h)) return completions.get(h);
    let result = null;
    const quote = next(quotes, h + 6);
    if (quote > h + 6) {
      const gt = next(gts, quote + 1);
      const closer = gt === -1 ? -1 : next(closers, gt + 1);
      const lineEnd = gt === -1 ? -1 : next(lineEnds, gt + 1);
      if (closer !== -1 && (lineEnd === -1 || lineEnd > closer)) {
        result = { end: closer + 4, href: text.slice(h + 6, quote) };
      }
    }
    completions.set(h, result);
    return result;
  };
  // For the `>` at g1: the rightmost completing `href="` after the previous
  // `>` and ending before g1.
  /** @type {Map<number, {h: number, end: number, href: string} | null>} */
  const rightmost = new Map();
  const rightmostBefore = (g1) => {
    if (rightmost.has(g1)) return rightmost.get(g1);
    const g1Index = firstAtOrAfter(gts, g1);
    const previousGt = g1Index > 0 ? gts[g1Index - 1] : -1;
    let found = null;
    for (let i = firstAtOrAfter(hrefs, g1 - 5) - 1; i >= 0 && hrefs[i] > previousGt; i--) {
      const done = completion(hrefs[i]);
      if (done) {
        found = { h: hrefs[i], ...done };
        break;
      }
    }
    rightmost.set(g1, found);
    return found;
  };
  const opener = /<a\s/gi;
  let out = '';
  let from = 0;
  for (let m = opener.exec(text); m; m = opener.exec(text)) {
    const bodyStart = m.index + 3;
    const g1 = next(gts, bodyStart);
    // No `>` after this opener: none after any later one either.
    if (g1 === -1) break;
    const found = rightmostBefore(g1);
    if (found && found.h >= bodyStart) {
      out += text.slice(from, m.index) + found.href;
      from = found.end;
      opener.lastIndex = found.end;
    } else {
      opener.lastIndex = m.index + 1;
    }
  }
  return from === 0 ? text : out + text.slice(from);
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
  //
  // All three passes are linear (parent #7384). Each used to rescan the rest
  // of the comment from every opener that never completed — an `<a` with no
  // `>` or no `</a>`, a `<p` with no `>`, an unclosed `<` — which is quadratic
  // on a malformed or hostile comment. replaceAnchorsWithHref() is the anchor
  // pass; the other two replace a match only when the tag closed and hand an
  // unclosed run back once, as it was. The output is the same on every input.
  const plain = decodeEntities(replaceAnchorsWithHref(raw)
    .replace(/<\/?(?:p|br|div|li|h[1-6])\b[^>]*(>?)/gi, (tag, close) => (close ? '\n' : tag))
    .replace(/<([^>]*)(>?)/g, (tag, body, close) => (close && body ? ' ' : tag)))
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
