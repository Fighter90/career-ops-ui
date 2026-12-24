// @ts-check
/**
 * Taleez source (CAR-307 — port of parent career-ops PR #7060,
 * providers/taleez.mjs) — the French ATS most French startups and SMEs run
 * their careers site on.
 *
 * Per-company, single-tenant:
 *
 *   tracked_companies:
 *     - name: ExampleCo
 *       careers_url: https://exampleco.taleez.com     # or `api:`
 *       enabled: true
 *
 * Each customer gets a careers site at `https://<tenant>.taleez.com`, whose
 * front-end reads its whole configuration — open jobs included — from ONE
 * public JSON endpoint on the same host:
 *
 *   GET https://<tenant>.taleez.com/api/careez
 *
 * No auth, no pagination: the `jobs` array is the complete list of published
 * postings. Observed live (2026-11-13): animalis.taleez.com served 42 jobs in
 * one response, liberty-rider.taleez.com 1, diabeloop.taleez.com 0 (a live
 * site with `jobs: []`). A tenant that no longer exists answers 404.
 *
 * Each posting's public page is `https://taleez.com/apply/<slug>`, on the
 * VENDOR's main domain rather than the tenant's: that is the URL the careers
 * site links to, and it serves a schema.org JobPosting. It is built from the
 * payload's `slug` and never fetched here (the scanner stays zero-token).
 *
 * SSRF: tenants are subdomains, so the guard is an anchored regex on the full
 * hostname (the breezy/bamboohr approach), minus the vendor's own subdomains,
 * plus `redirect: 'error'` so a server-side redirect can never bounce the
 * request off the tenant host. Only the hostname of a configured entry is
 * read; its path, query and fragment are discarded.
 *
 * Used by the taleez adapter (server/lib/portals/adapters/taleez.mjs).
 */
import { BROWSER_LIKE_USER_AGENT, fetchJson } from '../http-json.mjs';
import { requireContainer, requireArray } from './_shape.mjs';
import { countryNameFromIso } from './_country.mjs';
import { safeEncodeURIComponent } from './_safe-url.mjs';

export const TALEEZ_HOST_RE = /^([a-z0-9][a-z0-9-]*)\.taleez\.com$/;

// The vendor's own subdomains, all seen in taleez.com's certificate
// transparency log (crt.sh, 2026-11-13): never a customer careers site.
const RESERVED_SUBDOMAINS = new Set(['www', 'app', 'api', 'blog', 'files', 'static', 'help', 'aide', 'status']);

const APPLY_BASE = 'https://taleez.com/apply/';

// A JS Date is only valid within ±8.64e15 ms of the epoch; anything past that
// would make toISOString() throw on a hostile payload rather than drop a field.
const MAX_EPOCH_MS = 8.64e15;

export const meta = {
  value: 'taleez',
  label: 'Taleez',
  region: 'en',
};

/**
 * The tenant subdomain of a Taleez careers-site hostname, or null.
 * @param {string} hostname
 * @returns {string | null}
 */
export function tenantOf(hostname) {
  const m = TALEEZ_HOST_RE.exec(String(hostname || '').toLowerCase());
  if (!m || RESERVED_SUBDOMAINS.has(m[1])) return null;
  return m[1];
}

/**
 * Resolve the tenant from an entry: an explicit `api:` URL wins, else
 * `careers_url`. Only the hostname is read; the input path is discarded.
 * Never throws — an unusable entry is simply not a Taleez board.
 * @param {any} entry
 * @returns {string | null}
 */
export function resolveTaleezTenant(entry) {
  const rawApi = typeof entry?.api === 'string' ? entry.api : '';
  const rawCareers = typeof entry?.careers_url === 'string' ? entry.careers_url : '';
  const raw = (rawApi || rawCareers).trim();
  if (!raw) return null;
  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:') return null;
  return tenantOf(parsed.hostname);
}

/** @param {string} tenant */
export function taleezApiUrlFor(tenant) {
  return `https://${tenant}.taleez.com/api/careez`;
}

/**
 * Defence-in-depth host check on the endpoint built by the adapter: https, a
 * `<tenant>.taleez.com` hostname, and not one of the vendor's own subdomains.
 * @param {string} url
 */
export function assertTaleezUrl(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`taleez: invalid URL: ${url}`);
  }
  if (parsed.protocol !== 'https:') throw new Error(`taleez: URL must use HTTPS: ${url}`);
  if (!tenantOf(parsed.hostname)) {
    throw new Error(`taleez: untrusted hostname "${parsed.hostname}" — must match <tenant>.taleez.com`);
  }
  return url;
}

/**
 * `listingIdentity` for a Taleez posting: the tenant subdomain is the board,
 * the payload's integer `id` the posting. Omitted when the id is not a
 * positive safe integer (or the tenant is unusable), so the row falls back to
 * URL dedup — Taleez re-releases a posting under a new `-N` slug suffix, which
 * URL dedup alone would treat as a new posting.
 * @param {unknown} tenant
 * @param {unknown} id
 */
export function taleezListingIdentity(tenant, id) {
  if (typeof id !== 'number' || !Number.isSafeInteger(id) || id <= 0) return undefined;
  if (typeof tenant !== 'string' || !tenant) return undefined;
  return { ats_provider: 'taleez', board_slug: tenant, posting_id: String(id) };
}

/**
 * "City, Region, Country" from a Taleez location object. The country comes as
 * an ISO code ("FR") and is spelled out, so a location_filter written as
 * "France" can match it.
 * @param {any} loc
 */
function formatLocation(loc) {
  if (!loc || typeof loc !== 'object') return '';
  const str = (v) => (typeof v === 'string' ? v.trim() : '');
  const parts = [str(loc.city), str(loc.region), countryNameFromIso(loc.country) || str(loc.country)];
  /** @type {string[]} */
  const out = [];
  for (const p of parts) if (p && !out.includes(p)) out.push(p);
  return out.join(', ');
}

/** A Taleez epoch-ms timestamp, or undefined (NaN / non-number / out of range). */
function toEpochMs(value) {
  if (typeof value !== 'number' || !Number.isFinite(value) || Math.abs(value) > MAX_EPOCH_MS) return undefined;
  return value;
}

/**
 * Parse a `<tenant>.taleez.com/api/careez` response into web-ui scan rows.
 * Exported for unit tests.
 *
 * The site object carries the posting list as `jobs`:
 *   { name, url, ..., jobs: [{ id, label, slug, contract, lang, remote,
 *     creationDate, publishDate, location: { city, region, country, ... } }] }
 *
 * - `jobs: []` is a live site with no open posting → [].
 * - A body without a `jobs` array is not the documented shape → throw, naming
 *   the keys (or the type) received (phase-2 rule: never a silent healthy-but-
 *   empty board).
 * - A row without a usable `label` or `slug` is dropped, not fatal.
 * - `remote: true` appends "Remote" to the location string; `workplaceType` is
 *   deliberately NOT inferred from it (the payload states no work model), and
 *   the payload's own `remote` boolean is transcribed as `isRemote`.
 * - `date` is `creationDate`, falling back to `publishDate`. Taleez bumps
 *   `publishDate` every time a posting is re-published (observed live: 10 of
 *   42 postings on one board more than a day apart, the widest 377 days),
 *   while the posting page's own JSON-LD `datePosted` is `creationDate`.
 *
 * @param {any} json
 * @param {string} companyName
 * @param {string} tenant
 */
export function parseTaleezResponse(json, companyName = '', tenant) {
  const label = `Taleez site${companyName ? ` for ${companyName}` : ''}`;
  const body = requireContainer(json, label, 'jobs');
  const rows = requireArray(body.jobs, `${label} jobs`);
  const out = [];
  for (const j of rows) {
    if (!j || typeof j !== 'object') continue;
    const title = typeof j.label === 'string' ? j.label.trim() : '';
    if (!title) continue;
    const slug = typeof j.slug === 'string' ? j.slug.trim() : '';
    // A lone surrogate makes encodeURIComponent throw and would abort the
    // loop; drop just this posting instead (safeEncodeURIComponent → null).
    const seg = slug ? safeEncodeURIComponent(slug) : null;
    if (!seg) continue;

    const base = formatLocation(j.location);
    const isRemote = j.remote === true;
    const location = isRemote && !/\bremote\b/i.test(base) ? [base, 'Remote'].filter(Boolean).join(', ') : base;

    const postedAt = toEpochMs(j.creationDate) ?? toEpochMs(j.publishDate);
    const identity = taleezListingIdentity(tenant, j.id);

    /** @type {Record<string, any>} */
    const job = {
      id: `taleez-${tenant}-${seg}`,
      title,
      company: companyName,
      url: APPLY_BASE + seg,
      salary: '',
      location,
      isRemote,
      workplaceType: '',
      relocates: false,
      date: postedAt !== undefined ? new Date(postedAt).toISOString() : '',
      snippet: '',
      source: 'taleez',
    };
    if (typeof j.lang === 'string' && j.lang.trim()) job.language = j.lang.trim();
    if (identity) {
      job.listingIdentity = identity;
      job.externalId = identity.posting_id;
    }
    out.push(job);
  }
  return out;
}

/**
 * Fetch + normalize one Taleez tenant board.
 *
 * The endpoint is host-checked before any request (assertTaleezUrl), then the
 * tenant is re-resolved from the entry: a configured-but-unusable
 * `api:`/`careers_url` is refused before the network (parent parity), while an
 * entry carrying neither field relies on the endpoint, which is already
 * pinned.
 *
 * @param {string} apiUrl `https://<tenant>.taleez.com/api/careez` (from buildEndpoint)
 * @param {{ fetchImpl?: Function, signal?: AbortSignal, company?: object }} [opts]
 */
export async function fetchTaleez(apiUrl, opts = {}) {
  const { fetchImpl = fetch, signal, company = {} } = opts;
  assertTaleezUrl(apiUrl);
  const configured = [company?.api, company?.careers_url].some((v) => typeof v === 'string' && v.trim());
  const tenant = configured
    ? resolveTaleezTenant(company)
    : tenantOf(new URL(apiUrl).hostname);
  if (!tenant) {
    throw new Error(`taleez: cannot derive a <tenant>.taleez.com careers site for ${company?.name}`);
  }
  // redirect: 'error' keeps the request pinned to the tenant host (SSRF).
  const json = await fetchJson(fetchImpl, apiUrl, {
    signal,
    redirect: 'error',
    headers: { accept: 'application/json', 'User-Agent': BROWSER_LIKE_USER_AGENT },
  });
  return parseTaleezResponse(json, company?.name || '', tenant);
}
