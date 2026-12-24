// @ts-check
/**
 * Rippling source — the tenant's public v2 board JSON API (parent #4353 parity).
 *
 * Detection: careers_url host is `ats.rippling.com`; the slug is the first
 * path segment (e.g. `https://ats.rippling.com/acme-jobs/jobs` → `acme-jobs`).
 *
 * Board API — same origin as the careers pages (the old
 * `api.rippling.com/platform/api/ats/v1/board/<slug>/jobs` host is retired):
 *   GET https://ats.rippling.com/api/v2/board/<slug>/jobs?page=<n>&pageSize=1000
 * Response: `{ items: [...], page, pageSize, totalItems, totalPages }`, each item
 *   `{ id, name, url, department: { name }, locations: [{ name, ... }], language }`.
 *
 * The API fans ONE multi-location posting out into separate items[] entries
 * sharing the same id and url (parent #7478); rows are folded by posting URL
 * within a page and across pages, the siblings' locations unioned
 * (case-insensitive, feed order) into one row's `location`, with the country
 * appended to the formatted place names. `rawCount` stays the page's raw row
 * count, so pagination is unchanged.
 *
 * pageSize 1000 (the client's own cap) returns any realistic board in one
 * request; the walk still paginates for the rare larger tenant, bounded by its
 * own page ceiling (`max_pages`, never the source's `totalPages` alone).
 *
 * Used by the rippling adapter (server/lib/portals/adapters/rippling.mjs).
 */
import { fetchJsonWithRetry, delay } from '../http-json.mjs';

const UA = 'Mozilla/5.0 (compatible; career-ops/1.3)';

export const RIPPLING_CAREERS_HOST_RE = /(^|\.)ats\.rippling\.com$/i;
/** The board API is same-origin with the careers pages. */
export const RIPPLING_API_HOST = 'ats.rippling.com';
export const API_BASE = 'https://ats.rippling.com/api/v2/board';

/** Largest pageSize the client requests. */
export const PAGE_SIZE = 1000;
// Page ceiling independent of `totalPages`: 10 × 1000 = 10,000 postings is
// already implausible for one company; MAX_PAGES_CAP bounds an explicit override.
export const DEFAULT_MAX_PAGES = 10;
const MAX_PAGES_CAP = 50;
const INTER_PAGE_DELAY_MS = 200;
const RETRIES = 2;

export const meta = { value: 'rippling', label: 'Rippling', region: 'en' };

/**
 * Extract the tenant slug from a Rippling careers URL.
 * Accepts `https://ats.rippling.com/<slug>/jobs` or `https://ats.rippling.com/<slug>`.
 * Returns the slug string, or null when the URL is not a valid Rippling careers URL.
 *
 * @param {string} raw
 * @returns {string|null}
 */
// Parent parity: an unsafe or empty first segment never becomes a slug.
const SLUG_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/;

export function ripplingSlugFromCareersUrl(raw) {
  if (!raw) return null;
  let u;
  try {
    u = new URL(raw);
  } catch {
    return null;
  }
  if (u.protocol !== 'https:') return null;
  if (!RIPPLING_CAREERS_HOST_RE.test(u.hostname)) return null;
  const parts = u.pathname.split('/').filter(Boolean);
  // The v2 board API shares this host, so a pasted API URL
  // (`/api/v2/board/<slug>/jobs`) must yield <slug>, not `api`.
  const segment = (parts[0] === 'api' ? (parts[1] === 'v2' && parts[2] === 'board' ? parts[3] : '') : parts[0]) || '';
  return SLUG_RE.test(segment) ? segment : null;
}

/**
 * Build one page's board API URL for a validated slug.
 * @param {string} slug
 * @param {number} [page]
 * @returns {string}
 */
export function buildRipplingEndpoint(slug, page = 0) {
  const u = new URL(`${API_BASE}/${encodeURIComponent(slug)}/jobs`);
  u.searchParams.set('page', String(page));
  u.searchParams.set('pageSize', String(PAGE_SIZE));
  return u.href;
}

/**
 * Defence-in-depth: assert the endpoint is an ats.rippling.com HTTPS URL.
 * @param {string} url
 */
function assertRipplingApiUrl(url) {
  let u;
  try {
    u = new URL(url);
  } catch {
    throw new Error(`rippling: invalid URL: ${url}`);
  }
  if (u.protocol !== 'https:') throw new Error(`rippling: URL must use HTTPS: ${url}`);
  if (u.hostname !== RIPPLING_API_HOST) {
    throw new Error(`rippling: untrusted hostname "${u.hostname}" — must be ${RIPPLING_API_HOST}`);
  }
}

function toIsoDate(value) {
  if (!value) return '';
  const ms = Date.parse(value);
  return Number.isNaN(ms) ? '' : new Date(ms).toISOString().slice(0, 10);
}

/**
 * The posting's ATS-native identity (parent #6958): the board slug the page was
 * fetched at and the posting's own `id` from the payload, never parsed out of a
 * URL. Rippling ids are opaque strings (UUIDs on live boards), kept exactly as
 * the payload typed them; identity ids are never coerced, so a non-string id
 * gets none. An empty, padded or control-character slug or id gives no
 * identity, so that row falls back to URL dedup. Exported for unit tests.
 *
 * @param {string | null | undefined} slug
 * @param {unknown} id
 * @returns {{ats_provider: 'rippling', board_slug: string, posting_id: string} | undefined}
 */
export function ripplingListingIdentity(slug, id) {
  const clean = (v) => typeof v === 'string' && v !== '' && v === v.trim() && !/[\u0000-\u001f\u007f]/u.test(v);
  if (!clean(slug) || !clean(id)) return undefined;
  return { ats_provider: 'rippling', board_slug: /** @type {string} */ (slug), posting_id: /** @type {string} */ (id) };
}

// Explicit remote-work markers only. "Distributed" is NOT one — it flags
// "Distributed Systems Engineer", a role with no remote signal at all.
const REMOTE_RE = /remote|anywhere|home\s*office/i;

function containsWholeWord(text, word) {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, 'iu').test(text);
}

/**
 * Parent #7478 parity: one `locations[]` entry formats to `name` with the
 * country appended only when the name does not already say it whole-word
 * (Rippling emits `name` as "New York, NY" / "Remote, US" and the country
 * separately), else `city, state, country` when there is no name at all.
 * A REMOTE workplaceType appends ", Remote" unless the text already says so.
 * @param {any} l
 * @returns {string}
 */
function formatLocation(l) {
  if (!l || typeof l !== 'object') return '';
  const name = typeof l.name === 'string' ? l.name.trim() : '';
  const country = typeof l.country === 'string' ? l.country.trim() : '';
  const assembled = [l.city, l.state, country]
    .map((v) => (typeof v === 'string' ? v.trim() : ''))
    .filter(Boolean)
    .join(', ');
  const base = name
    ? (country && !containsWholeWord(name, country) ? `${name}, ${country}` : name)
    : assembled;
  const remote = typeof l.workplaceType === 'string' && l.workplaceType.trim().toUpperCase() === 'REMOTE';
  return remote && !containsWholeWord(base, 'remote') ? (base ? `${base}, Remote` : 'Remote') : base;
}

/**
 * Normalize one raw v2 board item into the web-ui job row sans location:
 * `location` / `isRemote` / `workplaceType` are filled by
 * `finalizeRipplingJobs` from the URL-folded location union (parent #7478).
 * Postings without a title, or whose url is not an absolute https URL on
 * ats.rippling.com (Rippling always serves postings there), are dropped.
 * @param {any} j raw posting object
 * @param {string} companyName
 * @param {string} [slug] the board slug the page was fetched at
 */
function normalize(j, companyName, slug) {
  const title = (typeof j?.name === 'string' ? j.name : typeof j?.title === 'string' ? j.title : '').trim();
  if (!title) return null;

  // URL: absolute https, host-locked; display-only, never server-fetched here.
  let url = '';
  const rawUrl = typeof j?.url === 'string' ? j.url.trim() : '';
  if (rawUrl) {
    try {
      const p = new URL(rawUrl);
      if (p.protocol === 'https:' && p.hostname === RIPPLING_API_HOST) url = p.href;
    } catch { /* drop */ }
  }
  if (!url) return null;

  const company =
    typeof j?.company === 'string' && j.company.trim() ? j.company.trim() : companyName;

  const rawId = j?.id || j?.uuid || '';
  const id = `rippling-${rawId || url}`;

  const date = toIsoDate(j?.created || j?.published || j?.created_at || '');

  const listingIdentity = ripplingListingIdentity(slug, j?.id);

  return {
    id,
    title,
    url,
    company,
    salary: '',
    date,
    snippet: '',
    relocates: false,
    source: 'rippling',
    // Parent #6958: the posting's ATS-native identity rides the row; the scan
    // still dedups by URL key for now.
    ...(listingIdentity ? { listingIdentity } : {}),
  };
}

/**
 * Fold one page's raw items into `byUrl` (parent #7478): the v2 board API fans
 * ONE multi-location posting out into separate items[] entries sharing the
 * same id and url — one row per item would emit duplicate postings. Rows are
 * keyed by the validated posting URL (within this page AND, via the same map,
 * across pages in fetchRippling); sibling locations union case-insensitively
 * in feed order. Returns the page's RAW row count (json.items.length) so
 * pagination is unchanged by the fold.
 * @param {any} json
 * @param {string} companyName
 * @param {Map<string, { job: object, locs: string[], seenLocs: Set<string> }>} byUrl
 * @returns {number}
 */
function parseRipplingPageInto(json, companyName, byUrl, slug) {
  if (!json || typeof json !== 'object' || !Array.isArray(json.items)) {
    const got = json && typeof json === 'object' ? Object.keys(json).join(', ') : typeof json;
    throw new Error(`rippling: unexpected response — expected items[], got: [${got}]`);
  }
  for (const j of json.items) {
    const row = normalize(j, companyName, slug);
    if (!row) continue;
    let entry = byUrl.get(row.url);
    if (!entry) {
      entry = { job: row, locs: [], seenLocs: new Set() };
      byUrl.set(row.url, entry);
    }
    const locs = Array.isArray(j?.locations) ? j.locations.map(formatLocation).filter(Boolean) : [];
    for (const loc of locs) {
      const key = loc.toLowerCase();
      if (!entry.seenLocs.has(key)) {
        entry.seenLocs.add(key);
        entry.locs.push(loc);
      }
    }
  }
  return json.items.length;
}

/**
 * Materialize the folded rows: the location union joined with ` · `, and the
 * remote flags recomputed from the merged text (the `, Remote` suffix carried
 * by REMOTE workplaceType entries makes REMOTE_RE see them).
 * @param {Map<string, { job: object, locs: string[], seenLocs: Set<string> }>} byUrl
 * @returns {object[]}
 */
function finalizeRipplingJobs(byUrl) {
  const jobs = [];
  for (const { job, locs } of byUrl.values()) {
    job.location = locs.join(' · ');
    job.isRemote = REMOTE_RE.test(job.location) || REMOTE_RE.test(job.title);
    job.workplaceType = job.isRemote ? 'Remote' : 'Onsite';
    jobs.push(job);
  }
  return jobs;
}

/**
 * Parse one page of the v2 board response. Exported for unit tests.
 * A present-and-empty `items: []` is an empty board; any other envelope throws
 * a descriptive error instead of silently reading as "0 jobs forever".
 * @param {any} json
 * @param {string} companyName
 * @param {string} [slug] the board slug the page was fetched at (no slug = no identity)
 * @returns {{ jobs: object[], rawCount: number }}
 */
export function parseRipplingPage(json, companyName, slug) {
  const byUrl = new Map();
  const rawCount = parseRipplingPageInto(json, companyName, byUrl, slug);
  return { jobs: finalizeRipplingJobs(byUrl), rawCount };
}

/** Resolve the page cap: a positive integer `max_pages` on the entry, capped. */
function resolveMaxPages(company) {
  const v = company && company.max_pages;
  if (Number.isInteger(v) && v > 0) return Math.min(v, MAX_PAGES_CAP);
  return DEFAULT_MAX_PAGES;
}

/**
 * Fetch + normalize a Rippling tenant's board, walking pages until a short page
 * (the source's raw row count < PAGE_SIZE) or the page ceiling. A failure on
 * page 0 throws (a dead board must read as a failure); a later page's failure
 * keeps what was collected. `opts.maxPages` (health probe) caps the walk too.
 * Rows are folded by posting URL across the whole walk (parent #7478): the
 * board API fans one multi-location posting out into separate items[] entries
 * sharing the same id and url, which collapse into one row whose location is
 * the case-insensitive union of the siblings' formatted locations.
 *
 * @param {string} endpoint  `https://ats.rippling.com/api/v2/board/<slug>/jobs?page=0&pageSize=1000`
 * @param {{ fetchImpl?: typeof fetch, signal?: AbortSignal, company?: any,
 *           maxPages?: number, retryDelayMs?: number, interPageDelayMs?: number }} [opts]
 * @returns {Promise<object[]>}
 */
export async function fetchRippling(endpoint, opts = {}) {
  const { fetchImpl = fetch, signal, company = {} } = opts;
  assertRipplingApiUrl(endpoint);

  // Path: /api/v2/board/<slug>/jobs
  const segs = new URL(endpoint).pathname.split('/').filter(Boolean);
  if (segs[0] !== 'api' || segs[1] !== 'v2' || segs[2] !== 'board' || !segs[3] || segs[4] !== 'jobs') {
    throw new Error(`rippling: not a v2 board endpoint: ${endpoint}`);
  }
  const slug = decodeURIComponent(segs[3]);
  const companyName =
    (typeof company?.name === 'string' && company.name.trim()) ||
    slug.charAt(0).toUpperCase() + slug.slice(1);

  const maxPages = resolveMaxPages(company);
  const probeCap = Number.isInteger(opts.maxPages) && opts.maxPages > 0 ? opts.maxPages : Infinity;
  const pagesToFetch = Math.min(maxPages, probeCap);
  const interPageDelayMs = opts.interPageDelayMs ?? INTER_PAGE_DELAY_MS;

  const byUrl = new Map();
  let page = 0;
  let stoppedOnError = false;
  for (; page < pagesToFetch; page++) {
    if (page > 0) await delay(interPageDelayMs, signal);
    const url = buildRipplingEndpoint(slug, page);
    assertRipplingApiUrl(url);

    // Parse lives INSIDE the try: a wrong-shape 200 (parseRipplingPageInto
    // throws) is a page failure like any other. On page 0 it throws (dead
    // board reads as failure); on a later page the partials already
    // collected survive — a shape blip on page N must not discard page 1.
    let rawCount;
    try {
      const json = await fetchJsonWithRetry(fetchImpl, url, {
        signal,
        redirect: 'error',
        headers: { 'User-Agent': UA, Accept: 'application/json' },
        retries: RETRIES,
        ...(opts.retryDelayMs !== undefined ? { retryDelayMs: opts.retryDelayMs } : {}),
      });
      rawCount = parseRipplingPageInto(json, companyName, byUrl, slug);
    } catch (err) {
      if (page === 0) throw err;
      console.error(`  ⚠ rippling: ${companyName} truncated at page ${page + 1} of ${pagesToFetch} (${byUrl.size} jobs): ${err.message}`);
      stoppedOnError = true;
      break;
    }

    // Natural end — break WITHOUT incrementing, so a short page that is also
    // the last allowed page is not misreported as a cap stop below.
    if (rawCount < PAGE_SIZE) break;
  }

  const jobs = finalizeRipplingJobs(byUrl);

  // Only a healthy walk that exhausted its OWN max_pages budget is a cap stop —
  // never a probe cap and never a fetch-error stop.
  if (!stoppedOnError && page === pagesToFetch && pagesToFetch === maxPages) {
    console.error(`  ⚠ rippling: ${companyName} truncated at max_pages=${maxPages} (${jobs.length} jobs) — raise max_pages on this entry for more`);
  }

  return jobs;
}
