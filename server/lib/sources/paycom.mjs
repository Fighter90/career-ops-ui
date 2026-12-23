// @ts-check
/**
 * Paycom source — single-company ATS adapter for `tracked_companies:`.
 * Ported from the parent's providers/paycom.mjs (upstream #7731).
 *
 * A Paycom employer tenant runs its careers site on the vendor host:
 *   https://www.paycomonline.net/v4/ats/web.php/portal/<clientKey>/career-page
 * and the board is reached in two zero-auth steps:
 *
 *   1. GET the career page. The HTML embeds a short-lived ANONYMOUS JWT
 *      (issued to every page load) and the tenant's
 *      `atsPortalMantleServiceUrl`.
 *   2. POST <serviceUrl>api/ats/job-posting-previews/search with
 *      `Authorization: <jwt>` and `{ skip: 0, take: 200, filtersForQuery }`
 *      → { jobPostingPreviews: [{ jobId, jobTitle, locations, description,
 *           postedOn, positionType, remoteType, isHotJob }],
 *          jobPostingPreviewsCount }
 *
 * No login is involved: the token is minted client-side for any visitor, which
 * is the only reason for the two steps. The preview `description` is a
 * truncated teaser, so it is not read, and `postedOn` came back empty on every
 * posting seen, so no date is read either.
 *
 * SSRF defence: the first hop is pinned to `www.paycomonline.net` (https only,
 * `redirect:'error'`); the SECOND hop's host is a variable subdomain of
 * `paycomonline.net` decided by the page, so the suffix check lives here —
 * the adapter contract only pins the endpoint `buildEndpoint` returns.
 *
 * `meta` drives the source registry/dropdown; the fetch walk is used by the
 * paycom adapter (server/lib/portals/adapters/paycom.mjs).
 */
import { fetchJson, fetchText, BROWSER_LIKE_USER_AGENT } from '../http-json.mjs';
import { requireArray, requireObject } from './_shape.mjs';
import { safeEncodeURIComponent } from './_safe-url.mjs';
import { markTruncated } from '../board-truncation.mjs';

export const meta = {
  value: 'paycom',
  label: 'Paycom',
  region: 'en',
};

const PAYCOM_HOST = 'www.paycomonline.net';
const PAYCOM_ORIGIN = `https://${PAYCOM_HOST}`;

// The second hop answers from a per-tenant subdomain of the vendor domain; the
// apex itself is not a board service host (same rule as the parent).
const PAYCOM_SERVICE_HOST_RE = /\.paycomonline\.net$/i;

// Client keys seen live are 32 hex chars. Anything else is refused rather than
// interpolated into a URL, which also keeps a lone surrogate out.
const CLIENT_KEY_RE = /^[0-9A-Fa-f]{16,64}$/;

// One search request; the API takes skip/take and no tenant seen comes near it.
const PAGE_SIZE = 200;

const HEADERS = {
  'User-Agent': BROWSER_LIKE_USER_AGENT,
  'accept-language': 'en-US,en;q=0.9',
};

/** The tenant's career page URL for a validated client key. */
export function careerPageUrl(clientKey) {
  return `${PAYCOM_ORIGIN}/v4/ats/web.php/portal/${clientKey}/career-page`;
}

/**
 * Client key from `client_key` or the careers_url path segment after
 * `/portal/`. Null for anything that is not a https `www.paycomonline.net`
 * URL carrying a hex key — junk entries are refused, never interpolated.
 * @param {any} entry portals.yml entry
 * @returns {string|null}
 */
export function resolvePaycomClientKey(entry) {
  let key = typeof entry?.client_key === 'string' ? entry.client_key : '';
  if (!key) {
    const raw = typeof entry?.careers_url === 'string' ? entry.careers_url : '';
    if (!raw) return null;
    let parsed;
    try { parsed = new URL(raw); } catch { return null; }
    if (parsed.protocol !== 'https:') return null;
    if (parsed.hostname !== PAYCOM_HOST) return null;
    const m = parsed.pathname.match(/\/portal\/([^/]+)/);
    key = m ? m[1] : '';
  }
  return key && CLIENT_KEY_RE.test(key) ? key : null;
}

/**
 * Defence-in-depth host check on the endpoint built by the adapter (the first
 * hop). @param {string} url
 */
export function assertPaycomUrl(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`paycom: invalid URL: ${url}`);
  }
  if (parsed.protocol !== 'https:') throw new Error(`paycom: URL must use HTTPS: ${url}`);
  if (parsed.hostname !== PAYCOM_HOST) {
    throw new Error(`paycom: untrusted hostname "${parsed.hostname}" — must be ${PAYCOM_HOST}`);
  }
  return url;
}

/**
 * Pull the anonymous JWT and the mantle service URL out of the career-page
 * HTML. The values are JSON-escaped in the page (`\/`), so backslashes are
 * stripped before matching. Exported for unit tests.
 * @param {string} html
 * @returns {{jwt: string, serviceUrl: string}|null}
 */
export function extractPaycomSession(html) {
  if (typeof html !== 'string' || !html) return null;
  const jwt = (html.match(/eyJ0eXAiOiJKV1Qi[A-Za-z0-9_.-]+/) || [])[0] || '';
  const noslash = html.replace(/\\/g, '');
  const svc = (noslash.match(/atsPortalMantleServiceUrl"?:?"?(https:\/\/[a-z0-9.-]+paycomonline\.net\/?)/i) || [])[1] || '';
  if (!jwt || !svc) return null;
  const serviceUrl = svc.endsWith('/') ? svc : `${svc}/`;
  return { jwt, serviceUrl };
}

const SEARCH_BODY = {
  skip: 0,
  take: PAGE_SIZE,
  filtersForQuery: {
    distanceFrom: 0,
    workEnvironments: [], positionTypes: [], educationLevels: [],
    categories: [], travelTypes: [], shiftTypes: [], otherFilters: [],
    keywordSearchText: '', location: '', sortOption: '',
  },
};

/** @returns {{ats_provider: string, board_slug: string, posting_id: string}|undefined} */
function paycomListingIdentity(clientKey, jobId) {
  let postingId;
  if (typeof jobId === 'number') {
    if (!Number.isSafeInteger(jobId) || jobId <= 0) return undefined;
    postingId = String(jobId);
  } else if (typeof jobId === 'string' && jobId !== '' && jobId === jobId.trim() && !/[\u0000-\u001f\u007f]/u.test(jobId)) {
    postingId = jobId;
  } else {
    return undefined;
  }
  return { ats_provider: 'paycom', board_slug: clientKey, posting_id: postingId };
}

/**
 * Map job-posting previews to scan rows. Exported for unit tests.
 *
 * A 200 without `jobPostingPreviews[]` throws (the CANONICAL partial-board
 * rule: a changed API must not read as an empty board).
 *
 * @param {any} payload parsed JSON body of the search endpoint
 * @param {string} clientKey tenant client key, already checked against CLIENT_KEY_RE
 * @param {string} companyName value written into job.company
 */
export function parsePaycom(payload, clientKey, companyName) {
  const body = requireObject(payload, 'Paycom jobPostingPreviews');
  const previews = requireArray(body.jobPostingPreviews, 'Paycom jobPostingPreviews');
  const jobs = [];
  const seen = new Set();
  for (const p of previews) {
    const title = typeof p?.jobTitle === 'string' ? p.jobTitle.trim() : '';
    if (!title) continue;
    const jobId = p?.jobId;
    if (typeof jobId !== 'string' && typeof jobId !== 'number') continue;
    if (jobId === '') continue;
    const seg = safeEncodeURIComponent(String(jobId));
    if (seg === null) continue;
    const url = `${PAYCOM_ORIGIN}/v4/ats/web.php/portal/${clientKey}/jobs/${seg}`;
    if (seen.has(url)) continue;
    seen.add(url);

    const location = typeof p?.locations === 'string' ? p.locations.trim() : '';
    const listingIdentity = paycomListingIdentity(clientKey, jobId);
    jobs.push({
      id: `paycom-${seg}`,
      title,
      company: companyName,
      url,
      salary: '',
      location,
      isRemote: false,
      workplaceType: '',
      relocates: false,
      date: '',
      snippet: '',
      source: 'paycom',
      ...(listingIdentity ? { listingIdentity } : {}),
    });
  }
  return jobs;
}

/**
 * Fetch + normalize a Paycom tenant's postings: the anonymous token from the
 * career page, then one search POST. A missing key, a bad service host or a
 * page without a token is a hard error (never a silent empty scan).
 *
 * @param {string} endpoint career page URL (from buildEndpoint, host-pinned)
 * @param {{ fetchImpl?: Function, signal?: AbortSignal, company?: object }} [opts]
 */
export async function fetchPaycom(endpoint, opts = {}) {
  const { fetchImpl = fetch, signal, company = {} } = opts;
  assertPaycomUrl(endpoint);
  const companyName = (company && typeof company.name === 'string' && company.name.trim()) ? company.name.trim() : '';
  const key = resolvePaycomClientKey(company) || resolvePaycomClientKey({ careers_url: endpoint });
  if (!key) throw new Error(`paycom: cannot derive client key for ${companyName || endpoint}`);

  const html = await fetchText(fetchImpl, careerPageUrl(key), { headers: HEADERS, signal, redirect: 'error' });
  const session = extractPaycomSession(html);
  if (!session) throw new Error(`paycom: no anonymous token or service url in the career page for ${companyName || key}`);

  // The service URL comes from the page: keep it on paycomonline.net.
  let svcHost;
  try { svcHost = new URL(session.serviceUrl).hostname; } catch { throw new Error('paycom: bad service url'); }
  if (!PAYCOM_SERVICE_HOST_RE.test(svcHost)) throw new Error(`paycom: untrusted service host ${svcHost}`);

  const payload = await fetchJson(fetchImpl, `${session.serviceUrl}api/ats/job-posting-previews/search`, {
    method: 'POST',
    headers: {
      ...HEADERS,
      authorization: session.jwt,
      'content-type': 'application/json',
      accept: 'application/json',
    },
    body: JSON.stringify(SEARCH_BODY),
    signal,
    redirect: 'error',
  });
  const jobs = parsePaycom(payload, key, companyName);
  const total = payload.jobPostingPreviewsCount;
  if (typeof total === 'number' && total > payload.jobPostingPreviews.length) {
    console.warn(`paycom: ${companyName || key} reports ${total} postings, read ${payload.jobPostingPreviews.length}`);
    markTruncated(jobs, 'page-cap', { fetched: payload.jobPostingPreviews.length, total });
  }
  return jobs;
}
