// @ts-check
/**
 * Google source — Google Careers is server-rendered, so the results page HTML
 * contains every job link:
 *   GET https://www.google.com/about/careers/applications/jobs/results/?q=<kw>&location=United%20States&sort_by=date
 *   -> HTML with one card per posting, closed by <a href="jobs/results/{id}-{slug}">
 * No JSON API and no XHR (data is in the document), so we run phrase queries and
 * let the scanner's title filter cut. Board-wide source wired with
 * `provider: google` (or a `google:` config block):
 *
 *   tracked_companies:
 *     - name: Google
 *       provider: google
 *       enabled: true
 *       google:
 *         location: "United States"      # optional
 *         queries: ["business strategy", "business operations", ...]
 *       max_pages: 10                     # optional, per query
 *
 * Each card carries the posting's real title (<h3>) and an "Employer | location;
 * location; +2 more" line. The EMPLOYER is not always Google: the same results
 * list YouTube, DeepMind and other Alphabet companies' postings, so the card's
 * employer is the company, not the portals.yml entry name (CodeRabbit, #4078).
 * A card without that markup falls back to the entry name, the link's
 * aria-label or slug for the title, and a blank location; a card with no
 * title anywhere (no h3, no aria-label, empty slug) is left out — not a row
 * the scan's filters can judge (#7320).
 *
 * PAGINATION (parent PR #6761 / #6694 parity; #7320 link-based novelty). The
 * results are paged with a 1-based `page` query parameter (omitted on page 1),
 * PAGE_SIZE postings per full page, newest first under `sort_by=date`. Until
 * 2026-11-08 this source read only the first page because
 * `google.com/robots.txt` disallows the `page=` results URLs; rule 6 of the
 * parent's Source Indexing Policy stopped treating robots.txt as a gate
 * (#6691, #6694), so the walk now continues page by page (upstream
 * `providers/google.mjs`). Novelty and "last page" are judged by the posting
 * LINKS a page carries (postingLinkIds / countPostingLinks), not by the
 * parsed cards: one card the parser cannot read no longer reads as "Google
 * re-served an earlier page" (an early stop — later postings never fetched)
 * nor as a short page. A query ends on the first empty page, a page that adds
 * no new posting link, or a page with fewer than PAGE_SIZE posting links, and
 * is otherwise bounded by `max_pages` per query (resolveMaxPages:
 * DEFAULT_MAX_PAGES, hard ceiling MAX_PAGES_CAP).
 *
 * PARTIAL READS. A walk stopped by the page cap or by a failed request marks
 * the returned array with the canonical partial-read shape (markTruncated,
 * board-truncation.mjs), so a scan reports the board `partial` instead of
 * presenting a cut prefix as the whole one. Two more marks (#7320): a later
 * page that still links to postings but parses no card stops the walk with
 * `unparsable-page`; postings a page linked to that no card ever returned
 * mark the result `unread-postings`. One failed query never loses the
 * queries already collected (recall-first); only a total outage — every query
 * failing on its first page — throws, and it throws the FIRST error.
 *
 * FULL BOARD (opt-in, `google: { full_board: true }`, parent #7315/#7320).
 * The query walk reads only what the queries match, and nothing reports the
 * titles the queries never matched. The same results page with NO `q` lists
 * the whole board, newest first, with the full card on every posting.
 * full_board walks that one unqueried listing instead of the queries
 * (`queries` is ignored; `location` still applies) with its own page budget
 * (FULL_BOARD_DEFAULT_MAX_PAGES, ceiling FULL_BOARD_MAX_PAGES_CAP,
 * `max_pages` overrides) — one listing of the whole board (3,127 worldwide on
 * 2026-11-19) needs far more pages than one query; hitting it marks
 * `page-cap` like any other cap.
 *
 * Deviations from the parent, per the web-ui source contract:
 *   - the parent's ctx transport (ctx.fetchText / ctx.maxPages probe seam)
 *     does not exist here; the source fetches through the shared
 *     fetchTextWithRetry (injected fetchImpl, redirect:'error', browser
 *     User-Agent). Web-ui has no probe path, so the ctx.maxPages one-query
 *     probe is deliberately not ported (the apple full_board precedent,
 *     CAR-268).
 *   - card text goes through the shared web-ui html-to-text helper (the same
 *     strip-before-decode pipeline the parent's shared helper implements).
 *   - the parent throws on a page 1 that links to postings but parses no
 *     card, per page; web-ui keeps its aggregate guard (every query answered
 *     200 and nothing parsed anywhere → throw) and is stricter for a page
 *     with no posting links and no explicit "no results" text (upstream
 *     returns []). Neither difference is part of #7320's intent to change.
 *   - the row keeps the web-ui shape: no `locations[]` array and no
 *     `queryScope` marker (scan-summary-only upstream).
 *
 * Ported from the parent's providers/google.mjs (parity v1.253.0 + PR #6761;
 * #7320 link-based walk + full_board).
 */
import { htmlToText } from '../html-to-text.mjs';
import { fetchTextWithRetry, delay, BROWSER_LIKE_USER_AGENT } from '../http-json.mjs';
import { markTruncated } from '../board-truncation.mjs';

const UA = BROWSER_LIKE_USER_AGENT;

export const meta = {
  value: 'google',
  label: 'Google',
  region: 'en',
};

export const BASE = 'https://www.google.com/about/careers/applications/jobs/results/';
export const ALLOWED_HOST = 'www.google.com';

export const DEFAULT_LOCATION = 'United States';
export const DEFAULT_QUERIES = [
  'business strategy', 'business operations', 'strategy and operations',
  'corporate development', 'financial planning',
];

// A full results page carries PAGE_SIZE cards; a shorter page is the last one
// for that query. Observed live upstream 2026-11-08.
export const PAGE_SIZE = 20;
export const DEFAULT_MAX_PAGES = 10; // 200 postings per query
export const MAX_PAGES_CAP = 50; // hard ceiling even for a max_pages override
// full_board walks one unqueried listing of the whole board: 200 pages is
// 4,000 postings, room over the 3,127 seen worldwide on 2026-11-19 (#7320).
export const FULL_BOARD_DEFAULT_MAX_PAGES = 200;
export const FULL_BOARD_MAX_PAGES_CAP = 300;
export const INTER_PAGE_DELAY_MS = 400;

// The anchor that closes each card; the markup since the previous anchor is that
// card. Google serves the href relative ("jobs/results/…"); a path prefix is
// tolerated, and the URL is rebuilt from BASE either way. It accepts the same
// quoting as POSTING_LINK_RE (double/single/unquoted), and the slug is
// optional, so every posting link the page is counted for is one the parser
// can read (#7320).
// [spec, review round CAR-86 #20] ANCHOR_RE is O(k·n) backtracking (no
// catastrophic case found — bounded input, one page per request); cap the HTML
// length here if a live page ever grows past the scanner's sanity size.
const ANCHOR_RE = /<a\b[^>]*?\bhref\s*=\s*["']?(?:[^"'\s>]*\/)?jobs\/results\/(\d+)(?:-([^"'\s>?#/]*))?[^>]*>/gi;
const H3_RE = /<h3\b[^>]*>([^<]+)<\/h3>/g;
const EMPLOYER_LINE_RE = /<p class="l103df">([\s\S]*?)<\/p>/g;
const ARIA_TITLE_RE = /\baria-label="Learn more about ([^"]+)"/;
// "+2 more" is Google collapsing the rest of the list, not a place.
const MORE_RE = /^\+\d+ more$/;
// Parent #7789 — posted date: the same document carries an inline
//   AF_initDataCallback({key: 'ds:N', hash: '…', data: <JSON>, sideChannel: {}});
// block whose data is [jobs[], <unused>, total, pageSize], each job an array
// with [0] the numeric id (the one in the card's link) and [12]
// [postedEpochSeconds, nanos]. Found by SHAPE, not by key; only a date
// lookup, so a missing/changed block leaves the card undated.
const CALLBACK_START_RE = /AF_initDataCallback\(\{key:\s*'[^']*',\s*hash:\s*'[^']*',\s*data:/g;
const SIDE_CHANNEL_RE = /,\s*sideChannel:/g;
const MAX_BLOCK_END_TRIES = 20;
const MIN_POSTED_EPOCH_S = 946684800;
const MAX_POSTED_SKEW_S = 86_400;

// Any numeric posting link the page still carries, however the markup shifted
// — the "this is a results page" signal when zero cards parsed (kept from the
// pre-#7320 parser; the walk itself counts links through POSTING_LINK_RE).
const RESULTS_PAGE_RE = /jobs\/results\/\d+/;
// Any link to a posting under jobs/results/, whatever its quoting or ID shape
// (double/single/unquoted, numeric or not). It counts the postings a page
// links to BEFORE card parsing, so a card the parser cannot read still counts
// toward a full page (#7320). The bare listing link ("jobs/results/?…") has
// no path segment and is skipped.
const POSTING_LINK_RE = /\bhref\s*=\s*["']?(?:[^"'\s>]*\/)?jobs\/results\/([^"'\s>?#/]+)/gi;
// Google's own empty-state copy. Only this explicit marker keeps a zero-card
// board quiet (see fetchGoogle): every other zero-card answer is a markup
// change worth failing on.
const NO_RESULTS_RE = /\b0 results\b|no (?:matching )?(?:results|jobs|positions|openings)\b/i;

/**
 * Defence-in-depth endpoint check: HTTPS on exactly the results host.
 * @param {string} url
 * @returns {string} the validated url
 */
export function assertGoogleUrl(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`google: invalid URL: ${url}`);
  }
  if (parsed.protocol !== 'https:') throw new Error(`google: URL must use HTTPS: ${url}`);
  if (parsed.port !== '') throw new Error(`google: a non-default port is not allowed: ${url}`);
  if (parsed.hostname !== ALLOWED_HOST)
    throw new Error(`google: untrusted hostname "${parsed.hostname}" — must be ${ALLOWED_HOST}`);
  return url;
}

/**
 * Read the `google:` block of an entry: the phrase queries, the location and
 * the opt-in full-board mode. Empty or non-string queries are dropped; a block
 * with none falls back to DEFAULT_QUERIES (so `provider: google` alone still
 * scans). full_board replaces the queries with one unqueried walk of the
 * whole listing (#7320).
 * @param {any} entry
 * @returns {{ queries: string[], location: string, fullBoard: boolean }}
 */
export function parseGoogleConfig(entry) {
  const c = (entry && entry.google) || {};
  const queries = (Array.isArray(c.queries) ? c.queries : [])
    .map((q) => (typeof q === 'string' ? q.trim() : ''))
    .filter(Boolean);
  return {
    queries: queries.length ? queries : [...DEFAULT_QUERIES],
    location: typeof c.location === 'string' && c.location.trim() ? c.location.trim() : DEFAULT_LOCATION,
    fullBoard: c.full_board === true,
  };
}

/**
 * Resolve the per-walk page cap: a positive integer `max_pages` on the entry,
 * capped at the mode's hard ceiling; the mode's default otherwise. full_board
 * gets its own, much larger budget — one listing of the whole board needs far
 * more pages than one query (#7320). Exported for unit tests (parent parity —
 * PR #6761 / #6694; full_board #7320).
 * @param {any} entry
 * @returns {number}
 */
export function resolveMaxPages(entry) {
  const full = parseGoogleConfig(entry).fullBoard;
  const v = entry?.max_pages;
  if (Number.isInteger(v) && v > 0) {
    return Math.min(v, full ? FULL_BOARD_MAX_PAGES_CAP : MAX_PAGES_CAP);
  }
  return full ? FULL_BOARD_DEFAULT_MAX_PAGES : DEFAULT_MAX_PAGES;
}

/**
 * The URL of one results page. Page 1 is the param-less URL (the shape the
 * robots file historically served, and what the adapter's endpoint uses);
 * later pages carry the 1-based `page` parameter. An empty query omits `q` —
 * that is the full-board listing: the whole board, newest first (#7320).
 * URLSearchParams, not hand-built encodeURIComponent: q and location come
 * from portals.yml, and URLSearchParams never throws on a malformed string.
 * @param {string} query
 * @param {string} location
 * @param {number} [page] 1-based; 1 (or anything below 2) omits the param
 * @returns {string}
 */
export function buildQueryUrl(query, location, page = 1) {
  // The query-mode URL keeps its historical shape (?q=… first — the adapter's
  // provenance endpoint pins it); the full-board listing omits q entirely.
  const params = query !== ''
    ? new URLSearchParams({ q: String(query), location: String(location), sort_by: 'date' })
    : new URLSearchParams({ location: String(location), sort_by: 'date' });
  if (page > 1) params.set('page', String(page));
  return `${BASE}?${params}`;
}

/** @param {string} slug */
function titleFromSlug(slug) {
  return slug.replace(/-/g, ' ').replace(/\s+/g, ' ').trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

// Card text goes through the shared pipeline, never a local strip-then-decode:
// stripping tags before decoding lets "&lt;script&gt;" come back out as a live
// "<script>" (CodeQL js/incomplete-multi-character-sanitization on #4078).
const text = (/** @type {string} */ s) => htmlToText(s);

/** Last match of a global regex in `s`, or null. */
function lastMatch(/** @type {RegExp} */ re, /** @type {string} */ s) {
  let last = null;
  for (const m of s.matchAll(re)) last = m;
  return last;
}

/**
 * Parse one results page into its cards. Exported for unit tests.
 *
 * @param {string} html
 * @returns {{id: string, slug: string, title: string, employer: string, locations: string[]}[]}
 */
export function parseResultsPage(html) {
  const cards = [];
  let prevEnd = 0;
  for (const a of String(html).matchAll(ANCHOR_RE)) {
    const [tag, id, slug = ''] = a;
    const card = html.slice(prevEnd, a.index);
    prevEnd = /** @type {number} */ (a.index) + tag.length;
    const h3 = lastMatch(H3_RE, card);
    const aria = tag.match(ARIA_TITLE_RE);
    const title = (h3 && text(h3[1])) || (aria && text(aria[1])) || titleFromSlug(slug);
    // No title anywhere (no h3, no aria-label, empty slug): not a row the
    // scan's filters can judge. Leave it out, and the walk counts it as an
    // unread posting (#7320).
    if (!title) continue;
    const line = lastMatch(EMPLOYER_LINE_RE, card);
    let employer = '';
    let locations = [];
    if (line) {
      const sep = line[1].indexOf('|');
      if (sep !== -1) {
        employer = text(line[1].slice(0, sep));
        locations = text(line[1].slice(sep + 1)).split(';').map((l) => l.trim()).filter((l) => l && !MORE_RE.test(l));
      }
    }
    cards.push({ id, slug, title, employer, locations });
  }
  return cards;
}

/**
 * The distinct postings a results page links to, before card parsing drops
 * any. Keyed by the numeric ID when the path starts with one — the same key
 * the parsed cards use, so the two can be compared (#7320).
 *
 * @param {string} html
 * @returns {Set<string>}
 */
export function postingLinkIds(html) {
  const ids = new Set();
  for (const m of String(html).matchAll(POSTING_LINK_RE)) {
    ids.add(/^\d+/.exec(m[1])?.[0] ?? m[1]);
  }
  return ids;
}

/**
 * Count the distinct postings a results page links to, before card parsing.
 *
 * @param {string} html
 * @returns {number}
 */
export function countPostingLinks(html) {
  return postingLinkIds(html).size;
}

/**
 * Map each job id on a results page to its posted date (epoch ms), read from
 * the page's inline AF_initDataCallback data block. Never throws: a page
 * without a recognizable block, or a row without a usable date, contributes
 * nothing (#7789).
 * @param {string} html
 * @param {number} [nowMs] clock for the future-date bound (tests pin it)
 * @returns {Map<string, number>}
 */
export function parsePostedDates(html, nowMs = Date.now()) {
  const page = String(html);
  const maxEpochS = nowMs / 1000 + MAX_POSTED_SKEW_S;
  const dates = new Map();
  for (const start of page.matchAll(CALLBACK_START_RE)) {
    const from = start.index + start[0].length;
    const ends = new RegExp(SIDE_CHANNEL_RE.source, 'g');
    ends.lastIndex = from;
    let data;
    for (let tries = 0, end; tries < MAX_BLOCK_END_TRIES && (end = ends.exec(page)); tries++) {
      try { data = JSON.parse(page.slice(from, end.index)); break; } catch { /* next end */ }
    }
    if (!Array.isArray(data) || !Array.isArray(data[0]) || typeof data[2] !== 'number') continue;
    for (const row of data[0]) {
      if (!Array.isArray(row) || typeof row[0] !== 'string' || !/^\d+$/.test(row[0])) continue;
      const raw = Array.isArray(row[12]) ? row[12][0] : undefined;
      const posted = typeof raw === 'string' && /^\d+$/.test(raw) ? Number(raw) : raw;
      if (typeof posted !== 'number' || !Number.isFinite(posted)) continue;
      if (posted < MIN_POSTED_EPOCH_S || posted > maxEpochS) continue;
      dates.set(row[0], Math.round(posted * 1000));
    }
    if (dates.size > 0) break;
  }
  return dates;
}

function isoDateFromMs(ms) {
  return new Date(ms).toISOString().slice(0, 10);
}

function normalize(card, entry) {
  return {
    id: `google-${card.id}`,
    title: card.title,
    // The card's employer is the posting's real Alphabet company (YouTube,
    // DeepMind, …); the entry name is only the fallback for a card whose
    // markup carries none.
    company: card.employer || String(entry?.name ?? ''),
    // A link without a slug is still a working posting URL (#7320).
    url: card.slug ? `${BASE}${card.id}-${card.slug}` : `${BASE}${card.id}`,
    salary: '',
    location: card.locations.join('; '),
    isRemote: /remote|удал[её]н/i.test(card.title),
    workplaceType: '',
    relocates: false,
    date: card.date || '',
    snippet: '',
    source: 'google',
  };
}

/**
 * Fetch + normalize the Google Careers results. Mirrors the parent's fetch()
 * (PR #6761; #7320): postings are deduplicated by id across queries AND within
 * one query's walk, a card's employer wins over the entry name, and novelty /
 * "last page" are judged by the posting LINKS a page carries, not the parsed
 * cards — one unreadable card no longer ends the walk early. A failed page
 * keeps everything collected so far (marking the result partial) rather than
 * losing it; only a total outage (every query failing on its first page)
 * throws the first error. Partial reads surface through the canonical marks:
 * `page-cap`, `fetch-error`, `unparsable-page` (a later page links to
 * postings but no card parses) and `unread-postings` (a linked posting no
 * card ever returned). With `google: { full_board: true }` the walk runs once
 * over the unqueried listing (q omitted) with its own page budget.
 *
 * @param {string} endpoint - a results URL on www.google.com (asserted here;
 *   the query actually fetched is rebuilt per query, the endpoint only pins
 *   the host).
 * @param {{ fetchImpl?: Function, signal?: AbortSignal, company?: object,
 *           sleep?: (ms: number) => Promise<void> }} [opts]
 * @returns {Promise<Array<object>>} normalized job rows
 */
export async function fetchGoogle(endpoint, opts = {}) {
  const { fetchImpl = fetch, signal, company = {} } = opts;
  const entry = company ?? {};
  // Host pin before any request (SSRF guard): the adapter derived this
  // endpoint from the fixed BASE; re-validate it here.
  assertGoogleUrl(endpoint);
  const { queries: configured, location, fullBoard } = parseGoogleConfig(entry);
  // full_board: one unqueried walk of the whole listing (q omitted, `queries`
  // ignored) — every row carries the real card title/employer/locations the
  // scan's filters need, which keyword queries cannot promise (#7315/#7320).
  const queries = fullBoard ? [''] : configured;
  const maxPages = resolveMaxPages(entry);
  const name = String(entry?.name ?? 'Google');
  // Test seam; the default honors the abort signal while pacing between pages.
  const sleep = opts.sleep || ((ms) => delay(ms, signal));

  const byId = new Map();
  // Posting IDs a page linked to that no card has returned yet. A later page
  // or query that returns one takes it off; any left at the end are missing
  // (#7320).
  const unreadIds = new Set();
  let requestsMade = 0;
  let succeeded = 0; // queries whose first page answered (i.e. the source answered)
  let sawNoResults = false; // a page said outright it has no results
  let truncated = false; // a walk ran out of pages on a full, fresh page
  let fetchFailed = false; // a walk stopped on a failed request
  let unparsablePage = false; // a later page linked to postings but parsed none
  let firstPageFailures = 0;
  let firstPageError;
  for (const [qi, q] of queries.entries()) {
    // A scan aborted before the first query must fail loud, not report an
    // empty board; past the first query a break keeps the partials.
    if (qi === 0) signal?.throwIfAborted();
    else if (signal?.aborted) break;
    // IDs seen in THIS query's walk: a page that adds none is Google
    // re-serving an earlier page past the end, so the walk for this query
    // stops — but a later query whose first page overlaps an earlier query
    // still walks its own deeper pages (parent parity).
    const seenThisQuery = new Set();
    let queryAnswered = false;
    for (let page = 1; page <= maxPages; page++) {
      if (requestsMade > 0) await sleep(INTER_PAGE_DELAY_MS);
      const url = buildQueryUrl(q, location, page);
      assertGoogleUrl(url);
      let html;
      try {
        html = await fetchTextWithRetry(fetchImpl, url, {
          signal,
          redirect: 'error',
          headers: { 'User-Agent': UA, Accept: 'text/html' },
        });
      } catch (err) {
        // Recall-first: tolerate a failed query (or page) and keep going. A
        // page-1 failure counts toward the total-outage check below; a later
        // failure marks the board partial instead of a cap stop.
        if (signal?.aborted) break;
        fetchFailed = true;
        if (page === 1) {
          if (firstPageFailures === 0) firstPageError = err;
          firstPageFailures += 1;
        }
        const cause = err instanceof Error ? err.message : String(err);
        console.error(`⚠️  google: ${name} stopped ${q === '' ? 'the full board' : `"${q}"`} at page ${page} (${byId.size} jobs so far): ${cause}`);
        break;
      }
      requestsMade += 1;
      queryAnswered = true;
      if (!RESULTS_PAGE_RE.test(html) && NO_RESULTS_RE.test(html)) {
        sawNoResults = true;
      }
      const cards = parseResultsPage(html);
      const postedDates = parsePostedDates(html);
      const linkIds = postingLinkIds(html);
      const postingLinks = linkIds.size;
      // A later page that still links to postings but parses no card is a
      // markup failure, not the end of the board: stop, and mark the result
      // partial so an early stop is not read as the whole board (#7320).
      // Page 1 is judged by the aggregate check below — a markup change must
      // not read as an empty board.
      if (page > 1 && cards.length === 0 && postingLinks > 0) {
        unparsablePage = true;
        console.error(`⚠️  google: ${name} stopped ${q === '' ? 'the full board' : `"${q}"`} at page ${page}: it links to ${postingLinks} posting(s) but no card could be parsed (${byId.size} jobs so far)`);
        break;
      }
      // Novelty is read from every posting the page links to, not only the
      // parsed cards, so a page whose one new posting failed to parse is not
      // mistaken for Google re-serving an earlier page (#7320).
      let newThisQuery = 0;
      for (const id of linkIds) {
        if (!seenThisQuery.has(id)) { seenThisQuery.add(id); newThisQuery += 1; }
      }
      for (const c of cards) {
        const known = byId.get(c.id);
        if (known) {
          // Kept from an earlier query; a date this page has fills one it lacked.
          if (!known.date && postedDates.has(c.id)) known.date = isoDateFromMs(postedDates.get(c.id));
          continue;
        }
        byId.set(c.id, {
          ...c,
          ...(postedDates.has(c.id) ? { date: isoDateFromMs(postedDates.get(c.id)) } : {}),
        });
      }
      for (const id of unreadIds) if (byId.has(id)) unreadIds.delete(id);
      for (const id of linkIds) if (!byId.has(id)) unreadIds.add(id);
      // Stop at this query's last page: empty, re-served (no new posting
      // links), or short. "Short" counts every posting link on the page, not
      // the parsed cards, so one unparsable card on a full page does not end
      // the walk (#7320).
      if (cards.length === 0 || newThisQuery === 0 || postingLinks < PAGE_SIZE) break;
      if (page === maxPages) truncated = true;
    }
    if (queryAnswered) succeeded += 1;
  }

  // Total outage = every query failed on its first page: throw the FIRST
  // error (parent PR #6761 — an empty board would read as "no postings").
  if (firstPageFailures === queries.length && firstPageError) {
    throw firstPageError;
  }

  // Every query answered 200 but not a single card parsed anywhere: a markup
  // change (ANCHOR_RE no longer matching) would read as an empty board
  // forever. Only a page that says outright it has no results may stay quiet.
  if (succeeded > 0 && byId.size === 0 && !sawNoResults) {
    throw new Error(`google: ${succeeded} query page(s) answered 200 but parsed 0 postings across ${queries.length} quer${queries.length === 1 ? 'y' : 'ies'} — results markup changed?`);
  }

  let jobs = [...byId.values()].map((card) => normalize(card, entry));
  // Cards but not one date: the inline data block moved or changed shape, so
  // dates stopped arriving. Say so once (#7789).
  if (jobs.length > 0 && !jobs.some((j) => j.date)) {
    console.error(`⚠️  google: ${name} returned ${jobs.length} jobs but no posting dates — the results page's data block may have changed`);
  }
  if (truncated) {
    console.error(fullBoard
      ? `⚠️  google: ${name} hit the ${maxPages}-page cap on the full board (${jobs.length} postings read) — raise max_pages on this entry for more (up to ${FULL_BOARD_MAX_PAGES_CAP})`
      : `⚠️  google: ${name} hit the ${maxPages}-page cap on at least one query — raise max_pages on this entry for more`);
    jobs = markTruncated(jobs, 'page-cap', { fetched: jobs.length });
  }
  if (unparsablePage) {
    jobs = markTruncated(jobs, 'unparsable-page', { fetched: jobs.length });
  }
  if (unreadIds.size > 0) {
    // Linked on a page, but no card on any page returned it: the walk went
    // on, but the result is not the whole board (#7320).
    console.error(`⚠️  google: ${name} could not read ${unreadIds.size} linked posting(s) (${jobs.length} read)`);
    jobs = markTruncated(jobs, 'unread-postings', { fetched: jobs.length });
  }
  if (fetchFailed) {
    jobs = markTruncated(jobs, 'fetch-error', { fetched: jobs.length });
  }
  return jobs;
}
