/**
 * Tencent careers source — hits the public careers.tencent.com JSON API.
 * Zero-auth, no browser needed.
 *
 * Implements the
 * web-ui source contract. Tencent is a single-company board, so it is
 * selected via an explicit `provider: tencent` entry or auto-detected from a
 * careers.tencent.com careers_url. Config comes from the company entry, read
 * via `opts.company`:
 *
 *   tracked_companies:
 *     - name: 腾讯
 *       careers_url: https://careers.tencent.com/search.html   # auto-detected
 *       keywords: ["AI", "大模型"]  # each keyword is queried server-side
 *                                   # separately, results deduped; omit to pull
 *                                   # the whole board (empty-keyword query)
 *       max_pages: 20               # per keyword, pageSize 100 → up to 2000 posts/keyword
 *
 * GET /tencentcareer/api/post/Query returns structured JSON with title,
 * location, BG, category, JD text and last-update time ("2026年06月23日").
 *
 * Used by the tencent adapter (server/lib/portals/adapters/tencent.mjs).
 */
import { fetchJson, delay } from '../http-json.mjs';
import { requireArray, requireContainer } from './_shape.mjs';
import { markTruncated } from '../board-truncation.mjs';

const API_HOST = 'careers.tencent.com';
const API_PATH = '/tencentcareer/api/post/Query';
export const DEFAULT_API = `https://${API_HOST}${API_PATH}`;
const PAGE_SIZE = 100;
const DEFAULT_KEYWORDS = ['']; // empty keyword = the whole board, no topical bias
export const DEFAULT_MAX_PAGES = 20;
// Hard ceiling on an explicit max_pages override: an unclamped 100_000 would
// turn one misconfigured entry into an unbounded request walk.
export const MAX_PAGES_CAP = 100;
// Every request after the first pays it — across pages and keyword switches
// (same idiom as avature/workday).
const INTER_PAGE_DELAY_MS = 250;
const SNIPPET_CAP = 500;

export const meta = {
  value: 'tencent',
  label: 'Tencent',
  region: 'en',
};

/** @param {string} url */
export function assertTencentUrl(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`tencent: invalid URL: ${url}`);
  }
  if (parsed.protocol !== 'https:') throw new Error(`tencent: URL must use HTTPS: ${url}`);
  if (parsed.hostname !== API_HOST) {
    throw new Error(`tencent: untrusted hostname "${parsed.hostname}" — must be ${API_HOST}`);
  }
  return url;
}

/** Parse "2026年06月23日" → epoch ms. NaN-safe. Exported for unit tests. */
export function parseCnDate(value) {
  if (!value) return undefined;
  const m = String(value).match(/(\d{4})年(\d{1,2})月(\d{1,2})日/);
  if (!m) return undefined;
  const ts = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(ts) ? undefined : ts;
}

function buildUrl(keyword, pageIndex) {
  const params = new URLSearchParams({
    timestamp: String(Date.now()),
    keyword,
    pageIndex: String(pageIndex),
    pageSize: String(PAGE_SIZE),
    language: 'zh-cn',
  });
  return `https://${API_HOST}${API_PATH}?${params}`;
}

/**
 * Parse one page of the careers.tencent.com Query API payload into web-ui
 * Jobs. Exported for unit tests.
 *
 * Shape contract (Phase 2): the body must carry the documented
 * `Data.Posts[]` envelope. A 200 without it THROWS — a Posts key gone or
 * retyped must never read as an empty board (that is how an envelope change
 * ships for months as "0 jobs"). An explicit empty `Posts: []` is a healthy
 * empty board. A missing/non-numeric `Data.Count` reads as an UNKNOWN total
 * (Infinity), not 0 — with 0 the paginator stopped after page 1 and silently
 * truncated full boards.
 *
 * @param {any} json
 * @param {string} companyName
 * @returns {{ jobs: object[], total: number, rawCount: number }}
 */
export function parseTencentResponse(json, companyName) {
  requireContainer(json, 'Tencent Query', 'Data.Posts');
  const posts = requireArray(json.Data.Posts, 'Tencent Data.Posts');
  const rawCount = Number(json.Data?.Count);
  const total = Number.isFinite(rawCount) ? rawCount : Infinity;

  const jobs = [];
  for (const p of posts) {
    const title = p.RecruitPostName || '';
    const url = p.PostURL || (p.PostId
      ? `https://careers.tencent.com/jobdesc.html?postId=${p.PostId}`
      : '');
    if (!title || !url) continue;
    const postedAt = parseCnDate(p.LastUpdateTime);
    const snippet = [
      p.BGName && `BG: ${p.BGName}`,
      p.CategoryName && `类别: ${p.CategoryName}`,
      p.RequireWorkYearsName && `经验: ${p.RequireWorkYearsName}`,
      p.Responsibility,
    ].filter(Boolean).join('\n').slice(0, SNIPPET_CAP);
    jobs.push({
      id: `tencent-${p.PostId != null ? String(p.PostId) : url}`,
      title,
      company: companyName,
      url,
      salary: '',
      location: [p.CountryName, p.LocationName].filter(Boolean).join('-'),
      isRemote: false,
      workplaceType: 'Onsite',
      relocates: false,
      date: postedAt != null ? new Date(postedAt).toISOString() : '',
      snippet,
      source: 'tencent',
    });
  }
  return { jobs, total, rawCount: posts.length };
}

/**
 * Fetch + normalize Tencent postings, paginating per keyword.
 * @param {string} apiUrl API endpoint base (from buildEndpoint)
 * @param {{ fetchImpl?: Function, signal?: AbortSignal, company?: object }} [opts]
 */
export async function fetchTencent(apiUrl = DEFAULT_API, opts = {}) {
  const { fetchImpl = fetch, signal, company = {} } = opts;
  assertTencentUrl(apiUrl);

  const keywords = Array.isArray(company.keywords) && company.keywords.length
    ? company.keywords
    : DEFAULT_KEYWORDS;
  // max_pages is clamped: a sub-1 value (0.5 — the bug class here) used to
  // drive the `page <= maxPages` loop to ZERO requests, reading as a healthy
  // empty board. Anything below 1 or non-numeric falls back to the default;
  // an override above MAX_PAGES_CAP is bounded.
  const rawMaxPages = Number(company.max_pages);
  const maxPages = Number.isFinite(rawMaxPages) && rawMaxPages >= 1
    ? Math.min(Math.floor(rawMaxPages), MAX_PAGES_CAP)
    : DEFAULT_MAX_PAGES;
  const companyName = company.name || '腾讯';

  /** @type {Map<string, object>} */
  const seen = new Map();
  let firstRequest = true;
  let succeededOnce = false;
  // Why part of the board went unread, first cause first; null while it is whole.
  /** @type {'page-cap' | 'fetch-error' | null} */
  let partialReason = null;

  for (const keyword of keywords) {
    for (let page = 1; page <= maxPages; page++) {
      if (firstRequest) firstRequest = false;
      else await delay(INTER_PAGE_DELAY_MS, signal);

      let json;
      try {
        json = await fetchJson(fetchImpl, buildUrl(keyword, page), { signal });
      } catch (err) {
        // A dead board should still read as a failure, but a mid-run blip
        // must not discard what's already collected (same idiom as
        // workday/jobstreet/glints). Track successes directly — a keyword
        // can legitimately match 0 jobs, so seen.size is not the signal.
        if (!succeededOnce) throw err;
        console.error(`  ⚠ tencent: keyword "${keyword}" page ${page} failed (${err.message}) — keeping the ${seen.size} jobs collected so far`);
        // The rest of the board was never read: the result says so, so the
        // scan logs it partial instead of reachable (parent #7040).
        return markTruncated([...seen.values()], partialReason ?? 'fetch-error', { fetched: seen.size });
      }
      succeededOnce = true;
      const { jobs, total, rawCount } = parseTencentResponse(json, companyName);
      if (jobs.length === 0) break;

      for (const job of jobs) {
        if (!seen.has(job.url)) seen.set(job.url, job);
      }

      // Stop on an empty page, or once the reported total is reached. A
      // missing Count reads as an unknown total (Infinity) — never 0, which
      // used to stop the walk after page 1 — and a short page is still not
      // an end signal on its own.
      if (page * PAGE_SIZE >= total) break;

      // The page cap, not the board, ended this keyword: a SHORT page is the
      // board's natural end even at the cap, so the cut needs a full page by
      // the source's own row count, not the filtered jobs (parent #7129).
      if (page === maxPages && rawCount >= PAGE_SIZE) {
        console.error(`  ⚠ tencent: keyword "${keyword}" truncated at ${page * PAGE_SIZE}${total > 0 && Number.isFinite(total) ? ` of ${total}` : ''} postings — raise max_pages on this entry for complete coverage`);
        partialReason ??= 'page-cap';
      }
    }
  }

  const result = [...seen.values()];
  // A keyword max_pages cut is a page-cap stop: the warning above says so, and
  // the result does too, so the scan logs the board partial instead of
  // reachable (lib/board-truncation.mjs).
  if (partialReason) markTruncated(result, partialReason, { fetched: result.length });
  return result;
}
