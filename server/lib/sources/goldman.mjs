// @ts-check
/**
 * Goldman Sachs source (CAR-310 — port of parent career-ops #7319,
 * providers/goldman.mjs) — Goldman's careers site higher.gs.com is a Next.js
 * app whose role search calls a public, logged-out GraphQL endpoint:
 *
 *   POST https://api-higher.gs.com/gateway/api/v1/graphql   (query GetRoles)
 *
 * the same query the site's own /results page sends. No key, cookie or
 * session; measured 2026-11-18 on the parent: totalCount 744 for
 * PROFESSIONAL + EARLY_CAREER and 192 for CAMPUS. Each role's posting page is
 *
 *   https://higher.gs.com/roles/{externalSource.sourceId}
 *
 * PER-COMPANY: no ATS reads this board, so the adapter matches an explicit
 * `provider: goldman` or an https `careers_url` whose hostname is exactly
 * `higher.gs.com` (see server/lib/portals/adapters/goldman.mjs).
 *
 *   tracked_companies:
 *     - name: Goldman Sachs
 *       careers_url: https://higher.gs.com/results
 *       provider: goldman                            # optional, the URL suffices
 *       goldman:
 *         experiences: [PROFESSIONAL, EARLY_CAREER]  # optional, see below
 *       max_pages: 20                                # optional, 100 roles each
 *       enabled: true
 *
 * `experiences` is required by the API and must not be empty. The enum also
 * has INTERNAL_MOBILITY, which lists roles open to current employees only, so
 * the default reads the three public experiences. A typo throws before any
 * request — a silently dropped value would read as a smaller board.
 *
 * The payload carries NO posting date, so every row's `date` is empty (an
 * absent date reads as unknown, never stale). No description, salary or
 * workplace type either, so those stay empty and `isRemote` is a title /
 * location guess — the SPA falls back when `workplaceType` is blank.
 *
 * SSRF: the endpoint is a fixed literal, re-asserted (https + exact host)
 * before use, `redirect: 'error'` on every request, and role ids go through
 * safeEncodeURIComponent (a lone surrogate drops that row, not the page).
 * No `origin` / `referer` borrowed — the endpoint answers without them.
 */
import { fetchJsonWithRetry, delay, BROWSER_LIKE_USER_AGENT } from '../http-json.mjs';
import { requireArray, requireObject } from './_shape.mjs';
import { safeEncodeURIComponent } from './_safe-url.mjs';
import { markTruncated } from '../board-truncation.mjs';

export const meta = {
  value: 'goldman',
  label: 'Goldman Sachs',
  region: 'en',
};

export const GOLDMAN_ENDPOINT = 'https://api-higher.gs.com/gateway/api/v1/graphql';
export const GOLDMAN_ENDPOINT_HOST = 'api-higher.gs.com';
export const GOLDMAN_SITE_HOST = 'higher.gs.com';
const ROLE_BASE = `https://${GOLDMAN_SITE_HOST}/roles/`;
const PAGE_SIZE = 100;
const DEFAULT_MAX_PAGES = 20; // 2,000 roles: ~2x the whole public board (936 on 2026-11-18)
const MAX_PAGES_CAP = 100; // hard ceiling even for a max_pages override
const INTER_PAGE_DELAY_MS = 300;
const RETRY_POLICY = /** @type {const} */ ({ retries: 3 });
export const PUBLIC_EXPERIENCES = ['PROFESSIONAL', 'EARLY_CAREER', 'CAMPUS'];

// Goldman roles are US-heavy but multi-country; "Remote"/"Hybrid" appears in
// some titles, so the SPA's workplace filter has something to read. The
// payload itself carries no workplace type.
const REMOTE_RE = /remote|home\s*office|work from home|distributed/i;

const QUERY = `query GetRoles($searchQueryInput: RoleSearchQueryInput!) {
  roleSearch(searchQueryInput: $searchQueryInput) {
    totalCount
    items { roleId jobTitle locations { primary city state country } externalSource { sourceId } }
  }
}`;

/**
 * Defence-in-depth host check: HTTPS only, hostname pinned exactly to
 * api-higher.gs.com (no look-alike prefix/suffix survives `new URL`).
 * @param {string} url
 * @returns {string}
 */
export function assertGoldmanUrl(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`goldman: invalid URL: ${url}`);
  }
  if (parsed.protocol !== 'https:') throw new Error(`goldman: URL must use HTTPS: ${url}`);
  if (parsed.hostname !== GOLDMAN_ENDPOINT_HOST) {
    throw new Error(`goldman: untrusted hostname "${parsed.hostname}" — must be ${GOLDMAN_ENDPOINT_HOST}`);
  }
  return url;
}

/**
 * Page cap for an entry: a positive integer `max_pages` up to the hard
 * ceiling, else the default. Exported for unit tests.
 * @param {any} entry
 * @returns {number}
 */
export function resolveMaxPages(entry) {
  const v = entry?.max_pages;
  return Number.isInteger(v) && v > 0 ? Math.min(v, MAX_PAGES_CAP) : DEFAULT_MAX_PAGES;
}

/**
 * The experiences to request: the entry's `goldman.experiences` when it lists
 * only known public values, else all public ones. A typo throws, since a
 * silently dropped value would read as a smaller board. Exported for tests.
 * @param {any} entry
 * @returns {string[]}
 */
export function resolveExperiences(entry) {
  const raw = entry?.goldman?.experiences;
  if (raw === undefined || raw === null) return [...PUBLIC_EXPERIENCES];
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new Error('goldman: goldman.experiences must be a non-empty list');
  }
  /** @type {string[]} */
  const out = [];
  for (const v of raw) {
    const up = String(v).trim().toUpperCase();
    if (!PUBLIC_EXPERIENCES.includes(up)) {
      throw new Error(`goldman: unknown experience "${v}" (use ${PUBLIC_EXPERIENCES.join(', ')})`);
    }
    if (!out.includes(up)) out.push(up);
  }
  return out;
}

/**
 * "City, State, Country" for one locations[] entry, dropping absent parts.
 * @param {any} loc
 * @returns {string}
 */
function formatLocation(loc) {
  if (!loc || typeof loc !== 'object') return '';
  const parts = [loc.city, loc.state, loc.country]
    .filter((p) => typeof p === 'string' && p.trim())
    .map((p) => p.trim());
  return parts.join(', ');
}

/**
 * The posting id as a listingIdentity part, or null when it is unusable there:
 * missing, empty, padded or carrying a control character. Never trimmed, so a
 * padded id falls back to URL dedup instead of becoming a different key.
 * @param {unknown} raw
 * @returns {string|null}
 */
function identityId(raw) {
  if (typeof raw === 'number') return Number.isSafeInteger(raw) && raw >= 0 ? String(raw) : null;
  if (typeof raw !== 'string' || raw === '' || raw !== raw.trim()) return null;
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f-\u009f]/.test(raw)) return null;
  return raw;
}

/**
 * Map one roleSearch item to a web-ui scan row, or null when it lacks a title
 * or an id that forms a role URL. Exported for tests.
 * @param {any} it
 * @param {string} companyName
 * @returns {any|null}
 */
export function toGoldmanRow(it, companyName) {
  if (!it || typeof it !== 'object') return null;
  const title = typeof it.jobTitle === 'string' ? it.jobTitle.trim() : '';
  const rawId = it.externalSource?.sourceId;
  const id = typeof rawId === 'string' || typeof rawId === 'number' ? String(rawId) : '';
  if (!title || !id) return null;
  const encoded = safeEncodeURIComponent(id);
  // `.` and `..` survive encoding unchanged and resolve /roles/.. to the
  // careers home page, not a posting.
  if (encoded === null || encoded === '.' || encoded === '..') return null;
  const locs = Array.isArray(it.locations) ? it.locations.filter((l) => l && typeof l === 'object') : [];
  const ordered = [...locs.filter((l) => l.primary), ...locs.filter((l) => !l.primary)];
  const locations = [...new Set(ordered.map(formatLocation).filter(Boolean))];
  const location = locations.join('; ');
  const isRemote = REMOTE_RE.test(title) || REMOTE_RE.test(location);
  const postingId = identityId(rawId);
  return {
    // The ENCODED id, not the raw one: a padded or control-character sourceId
    // keeps its row but must not leak whitespace / control bytes into a row id
    // the SPA carries through the snapshot.
    id: `goldman-${encoded}`,
    title,
    company: companyName,
    url: `${ROLE_BASE}${encoded}`,
    salary: '',
    location,
    isRemote,
    // The payload carries NO workplace type, so it is never invented: blank
    // means "unknown" and the SPA falls back to isRemote (atlassian's stance).
    workplaceType: '',
    relocates: false,
    date: '',
    snippet: '',
    source: 'goldman',
    externalId: id,
    ...(postingId === null ? {} : {
      listingIdentity: { ats_provider: 'goldman', board_slug: GOLDMAN_SITE_HOST, posting_id: postingId },
    }),
  };
}

/**
 * Read one page's roleSearch envelope, throwing a named error on anything that
 * is not it — a changed GraphQL shape must never read as an empty board.
 * @param {any} res
 * @returns {{ totalCount: number|null, items: any[] }}
 */
function roleSearchOf(res) {
  if (!res || typeof res !== 'object' || Array.isArray(res)) {
    throw new Error(`goldman: GraphQL response is not an object (got ${Array.isArray(res) ? 'an array' : typeof res})`);
  }
  if (Array.isArray(res.errors) && res.errors.length > 0) {
    throw new Error(`goldman: GraphQL error: ${String(res.errors[0]?.message || 'unknown')}`);
  }
  const data = requireObject(res.data, 'goldman GraphQL data');
  const rs = requireObject(data.roleSearch, 'goldman GraphQL data.roleSearch');
  const items = requireArray(rs.items, 'goldman GraphQL data.roleSearch.items');
  return { totalCount: Number.isInteger(rs.totalCount) ? rs.totalCount : null, items };
}

/**
 * Fetch + normalize the whole Goldman board.
 *
 * The walk pages 0..N-1 at 100 roles each (`pageNumber` is 0-based) and ends
 * ONLY on a natural end of the board: an empty page, a short page, or a
 * repeated page (the API ignoring pageNumber). `totalCount` is reported in the
 * truncation marker but never ends the walk — an understated count must not cut
 * a real board short.
 *
 * @param {string} endpoint the fixed GraphQL endpoint (from buildEndpoint)
 * @param {{ fetchImpl?: Function, signal?: AbortSignal, company?: object,
 *           sleep?: (ms: number, signal?: AbortSignal) => Promise<void> }} [opts]
 * @returns {Promise<any[]>} normalized job rows
 */
export async function fetchGoldman(endpoint, opts = {}) {
  const { fetchImpl = fetch, signal, company = {}, sleep = delay } = opts;
  assertGoldmanUrl(endpoint);
  const experiences = resolveExperiences(company);
  const maxPages = resolveMaxPages(company);
  const companyName = typeof company?.name === 'string' ? company.name : '';

  /** @type {Map<string, any>} */
  const out = new Map();
  /** @type {number|null} */
  let total = null;
  let ended = false; // set only by a natural end of the board
  /** @type {Set<string>} */
  const seenPages = new Set();
  /** @type {Set<string>} */
  const seenRawIds = new Set();

  for (let page = 0; page < maxPages; page++) {
    if (page > 0) await sleep(INTER_PAGE_DELAY_MS, signal);
    const body = JSON.stringify({
      operationName: 'GetRoles',
      query: QUERY,
      variables: {
        searchQueryInput: {
          page: { pageSize: PAGE_SIZE, pageNumber: page },
          sort: { sortStrategy: 'RELEVANCE', sortOrder: 'DESC' },
          filters: [],
          experiences,
          searchTerm: '',
        },
      },
    });
    // No auth, no cookie and deliberately no origin/referer header — the
    // endpoint answers without them. redirect:'error' + the endpoint assertion
    // keep every request on api-higher.gs.com.
    const res = await fetchJsonWithRetry(fetchImpl, endpoint, {
      method: 'POST',
      redirect: 'error',
      body,
      headers: {
        'content-type': 'application/json',
        accept: 'application/json',
        'user-agent': BROWSER_LIKE_USER_AGENT,
      },
      signal,
      sleep,
      ...RETRY_POLICY,
    });
    const rs = roleSearchOf(res);
    if (total === null && rs.totalCount !== null) total = rs.totalCount;
    for (const it of rs.items) {
      const row = toGoldmanRow(it, companyName);
      if (row && !out.has(row.url)) out.set(row.url, row);
    }
    // Only the board itself ends the walk: an empty page, a short page, or a
    // repeated page. A repeat is judged on the raw page, not on what survived
    // toGoldmanRow(): a full page of malformed rows is still a distinct page,
    // and the next one can hold valid roles.
    if (rs.items.length === 0 || rs.items.length < PAGE_SIZE) { ended = true; break; }
    const pageSig = JSON.stringify(rs.items);
    const rawIds = rs.items
      .map((it) => it?.externalSource?.sourceId)
      .filter((v) => typeof v === 'string' || typeof v === 'number')
      .map(String);
    const repeated = seenPages.has(pageSig)
      || (rawIds.length > 0 && rawIds.every((v) => seenRawIds.has(v)));
    if (repeated) { ended = true; break; }
    seenPages.add(pageSig);
    for (const v of rawIds) seenRawIds.add(v);
  }

  const jobs = [...out.values()];
  if (!ended) {
    const counts = total === null ? `${jobs.length} roles, total unknown` : `${jobs.length} of ${total} roles`;
    console.error(`⚠️  goldman: ${companyName || 'board'} stopped at max_pages=${maxPages} (${counts}) — raise max_pages on this entry for more (up to ${MAX_PAGES_CAP})`);
    markTruncated(jobs, 'page-cap', { fetched: jobs.length, ...(total === null ? {} : { total }) });
  }
  return jobs;
}
