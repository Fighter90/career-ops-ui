// @ts-check
/**
 * InHire source — the public per-tenant job list of InHire, a Brazilian ATS.
 *   GET https://api.inhire.app/job-posts/public/pages   header X-Tenant: <tenant>
 *   -> { tenantName, about, logo, …, jobsPage: [ { jobId, displayName,
 *        status, workplaceType, location, careerPageId, careerPageIds } ] }
 *
 * Per-company ATS: one `tracked_companies:` entry per employer, auto-detected
 * from the employer's career page `https://<tenant>.inhire.app[/…]`. The API
 * host is a fixed literal; the tenant is the only config-derived value, read
 * from the URL's hostname (anchored to `<tenant>.inhire.app`), so it is
 * validated before any request. `redirect: 'error'` closes the redirect
 * vector on top of the host pin.
 *
 * List only. The list carries the title, location, workplace type and status,
 * but neither a publish date nor a description — those live behind one request
 * per posting, which this source does not make, so the scan stays one request
 * per tenant (same choice as bamboohr.mjs). `date` and `snippet` stay empty.
 *
 * Response cases:
 *   - jobsPage: []                 -> live tenant with nothing open, returns [].
 *   - jobsPage missing / not array -> changed API, descriptive throw (never a
 *                                     silent healthy-but-empty board).
 *   - HTTP 404 {"message":"Tenant not found"} -> unknown tenant, or an
 *     employer that left InHire; rethrown as a named error that keeps
 *     status 404, so scan-quarantine treats the board as dead.
 *
 * The posting URL slug follows the title, so a retitled posting is a new URL
 * for the same job: the row carries the ATS-native `listingIdentity`
 * (inhire / tenant / jobId) to join the two.
 *
 * Observed live 2026-11-17 across five tenants (808 postings): every posting
 * arrived in a single response (no pagination), every row had status
 * "published", workplaceType was one of Hybrid / Remote / On-site, and some
 * titles carry leading or trailing spaces.
 *
 * Used by the inhire adapter (server/lib/portals/adapters/inhire.mjs).
 */
import { fetchJson, BROWSER_LIKE_USER_AGENT } from '../http-json.mjs';
import { requireContainer, requireArray } from './_shape.mjs';
import { safeEncodeURIComponent } from './_safe-url.mjs';

export const meta = {
  value: 'inhire',
  label: 'InHire',
  region: 'en',
};

export const INHIRE_API_URL = 'https://api.inhire.app/job-posts/public/pages';

/** `<tenant>.inhire.app` — one dot-bounded label, never a look-alike suffix. */
export const INHIRE_HOST_RE = /^([a-z0-9][a-z0-9-]*)\.inhire\.app$/;

/** Subdomains InHire uses for itself, not career pages. */
const NON_TENANT_SUBDOMAINS = new Set(['api', 'www', 'files']);

/**
 * Defence-in-depth check on the endpoint: HTTPS on the pinned API literal.
 * The adapter always resolves exactly this URL, so this only ever rejects a
 * caller that hand-built something else.
 * @param {string} url
 * @returns {string} the validated url
 */
export function assertInhireApiUrl(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`inhire: invalid URL: ${url}`);
  }
  if (parsed.protocol !== 'https:') throw new Error(`inhire: URL must use HTTPS: ${url}`);
  if (parsed.origin !== 'https://api.inhire.app' || parsed.pathname !== '/job-posts/public/pages') {
    throw new Error(`inhire: untrusted endpoint "${url}" — must be the pinned ${INHIRE_API_URL}`);
  }
  return url;
}

/**
 * The tenant from an entry's api/careers_url hostname, or null when the URL is
 * not `https://<tenant>.inhire.app`. Only the hostname is read; path, query and
 * port are discarded. Exported for unit tests (the adapter reuses it).
 *
 * @param {{ api?: unknown, careers_url?: unknown } | null | undefined} entry
 * @returns {string | null}
 */
export function resolveInhireTenant(entry) {
  const raw = (typeof entry?.api === 'string' && entry.api.trim())
    || (typeof entry?.careers_url === 'string' && entry.careers_url.trim())
    || '';
  if (!raw) return null;
  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:') return null;
  const tenant = INHIRE_HOST_RE.exec(parsed.hostname)?.[1];
  if (!tenant || NON_TENANT_SUBDOMAINS.has(tenant)) return null;
  return tenant;
}

/**
 * The posting path segment: NFD-folded, combining marks stripped, lower-case,
 * every non-`[a-z0-9]` run collapsed to `-`; `vaga` when nothing remains.
 * @param {string} title
 */
function slugify(title) {
  return title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'vaga';
}

/**
 * The payload's workplace type, in the capitalized form the #/scan filter
 * reads (`Remote` / `Hybrid` / `Onsite`). `Unspecified`, blank and unknown
 * values are omitted rather than guessed.
 * @param {unknown} val
 * @returns {'Remote' | 'Hybrid' | 'Onsite' | undefined}
 */
function workplaceTypeOf(val) {
  if (typeof val !== 'string') return undefined;
  const s = val.trim().toLowerCase();
  if (s === 'remote') return 'Remote';
  if (s === 'hybrid') return 'Hybrid';
  if (s === 'onsite' || s === 'on-site') return 'Onsite';
  return undefined;
}

/**
 * The posting's ATS-native identity: the tenant and the payload's jobId (a
 * UUID string), never parsed out of the URL, whose slug follows the title.
 * Undefined for an id that is not a non-empty string, is padded, or carries a
 * control character — and for a tenant that is not a real `<tenant>.inhire.app`
 * label — so that row falls back to URL dedup. Exported for tests.
 *
 * @param {string} tenant
 * @param {unknown} id
 * @returns {{ats_provider: 'inhire', board_slug: string, posting_id: string} | undefined}
 */
export function inhireListingIdentity(tenant, id) {
  const label = typeof tenant === 'string' ? INHIRE_HOST_RE.exec(`${tenant}.inhire.app`)?.[1] : undefined;
  if (!label || NON_TENANT_SUBDOMAINS.has(label)) return undefined;
  if (typeof id !== 'string' || id === '' || id !== id.trim() || /[\u0000-\u001f\u007f]/.test(id)) {
    return undefined;
  }
  return { ats_provider: 'inhire', board_slug: label, posting_id: id };
}

/**
 * Parse the list response. Exported for unit tests.
 *
 * A 200 that no longer speaks `{ jobsPage: [...] }` is a shape change and
 * THROWS (phase-2 rule: never a silent healthy-but-empty board; a live-but-empty
 * board is `{jobsPage: []}`). Rows are dropped, never thrown on, when they are
 * not objects, are not "published", or lack a usable jobId or title.
 *
 * @param {any} json
 * @param {string} companyName
 * @param {string} tenant
 */
export function parseInhireResponse(json, companyName, tenant) {
  requireContainer(json, 'InHire job list', 'jobsPage');
  const rows = requireArray(json.jobsPage, 'InHire jobsPage');
  const company = companyName
    || (typeof json.tenantName === 'string' ? json.tenantName.trim() : '');
  const jobs = [];
  for (const row of rows) {
    if (!row || typeof row !== 'object' || row.status !== 'published') continue;
    const title = typeof row.displayName === 'string' ? row.displayName.trim() : '';
    const id = typeof row.jobId === 'string' ? row.jobId.trim() : '';
    if (!title || !id) continue;
    // A lone surrogate in the id would throw URIError out of encodeURIComponent
    // and abort the whole list — drop this row on a null instead.
    const segment = safeEncodeURIComponent(id);
    if (segment === null) continue;
    const listingIdentity = inhireListingIdentity(tenant, row.jobId);
    const workplaceType = workplaceTypeOf(row.workplaceType);
    jobs.push({
      id: `inhire-${tenant}-${id}`,
      title,
      company,
      url: `https://${tenant}.inhire.app/vagas/${segment}/${slugify(title)}`,
      salary: '',
      location: typeof row.location === 'string' ? row.location.trim() : '',
      isRemote: workplaceType === 'Remote',
      ...(workplaceType ? { workplaceType } : {}),
      relocates: false,
      // List only: the list carries neither a publish date nor a description.
      date: '',
      snippet: '',
      source: 'inhire',
      ...(listingIdentity ? { listingIdentity } : {}),
    });
  }
  return jobs;
}

/**
 * Fetch + normalize one InHire tenant board. One request; no pagination.
 * @param {string} endpoint the pinned API URL from the adapter's buildEndpoint
 * @param {{ fetchImpl?: Function, signal?: AbortSignal, company?: object }} [opts]
 */
export async function fetchInhire(endpoint, opts = {}) {
  const { fetchImpl = fetch, signal, company = {} } = opts;
  const apiUrl = assertInhireApiUrl(
    endpoint && String(endpoint).trim() ? String(endpoint).trim() : INHIRE_API_URL,
  );
  const tenant = resolveInhireTenant(company);
  if (!tenant) {
    throw new Error(
      `inhire: cannot derive tenant for ${company?.name || '(unknown)'} — careers_url must be https://<tenant>.inhire.app`,
    );
  }
  signal?.throwIfAborted();
  let json;
  try {
    json = await fetchJson(fetchImpl, apiUrl, {
      signal,
      redirect: 'error',
      headers: { accept: 'application/json', 'user-agent': BROWSER_LIKE_USER_AGENT, 'X-Tenant': tenant },
    });
  } catch (err) {
    if (err?.status === 404) {
      const dead = new Error(`inhire: tenant "${tenant}" not found (404) — wrong careers_url, or the employer left InHire`);
      /** @type {any} */ (dead).status = 404;
      throw dead;
    }
    throw err;
  }
  return parseInhireResponse(json, company.name || '', tenant);
}
