// @ts-check
/**
 * Oracle Recruiting Cloud (ORC) source — hits the public, zero-auth
 * recruitingCEJobRequisitions REST API of Oracle Fusion Candidate Experience
 * career sites. Large employers (JPMorgan Chase, Oracle, BNY Mellon, American
 * Express, Honeywell, …) run their careers site on ORC.
 *
 * Implements the web-ui
 * source contract (rich job objects + `meta` for auto-discovery).
 *
 * Host patterns (per-tenant, dynamic):
 *   <tenant>.fa.oraclecloud.com
 *   <tenant>.fa.<region>.oraclecloud.com   (e.g. us2)
 *   <tenant>.fa.ocs.oraclecloud.com
 *
 * Career page URL:
 *   https://<host>/hcmUI/CandidateExperience/<lang>/sites/<siteNumber>/jobs
 *   siteNumber is the segment after `sites/` (usually CX_1, CX_1002, …;
 *   default CX_1).
 *
 * JSON API (GET, zero-auth, no token/cookie):
 *   https://<host>/hcmRestApi/resources/latest/recruitingCEJobRequisitions
 *     ?onlyData=true
 *     &expand=requisitionList.workLocation,requisitionList.secondaryLocations
 *     &finder=findReqs;siteNumber=<site>,facetsList=…,limit=<n>,
 *             sortBy=POSTING_DATES_DESC,offset=<n>
 *     &limit=<n>&offset=<n>   (set in BOTH finder and top-level — some tenants
 *                              only honor one)
 *   The `expand` is REQUIRED: without it the API returns TotalJobsCount but an
 *   empty/absent requisitionList (verified live upstream against JPMC).
 *   Response: items[0].requisitionList[] (jobs), items[0].TotalJobsCount
 *   (total), top-level hasMore. Per item: Id, Title, PostedDate,
 *   PrimaryLocation, WorkplaceTypeCode, ShortDescriptionStr, and (sometimes)
 *   ExternalURL.
 *
 * Pagination NOTE: `hasMore` is unreliable on some tenants (JPMC returns
 * hasMore:false on EVERY page even with 7000+ jobs), so it is NOT used to
 * stop — trusting it caps the scan at one page. The authoritative signals are
 * the returned list length and TotalJobsCount.
 *
 * Known limitation: some tenants front the API with a WAF (e.g. Imperva) that
 * 403s datacenter/cloud egress IPs. That's an environment/IP issue, not a
 * source bug — the browser-like UA reduces (not eliminates) WAF friction.
 *
 * SSRF defence: `assertOraclecloudUrl` requires HTTPS + an ORC host (regex
 * host-pinned), and every fetch uses `redirect:'error'`. An off-host
 * ExternalURL is never emitted — the parser falls back to the tenant-built
 * job URL (anti-injection, same idiom as avature). An entry that serves ORC
 * only on its own domain may name that ONE host exactly in `oracle_host:`
 * (upstream #6635); it is compared exactly, checked before every fetch, and
 * never widens the https-only rule.
 *
 * Used by the oraclecloud adapter
 * (server/lib/portals/adapters/oraclecloud.mjs).
 */
import { fetchJson, delay, BROWSER_LIKE_USER_AGENT } from '../http-json.mjs';
import { decodeEntities } from '../html-entities.mjs';
import { markTruncated } from '../board-truncation.mjs';

// `oraclecloud(?:[1-9][0-9]?)?` = the unnumbered apex plus the numbered family
// oraclecloud1.com … oraclecloud99.com (some tenants live only on a numbered
// apex, e.g. `<tenant>.fa.ocs.oraclecloud26.com`, whose unnumbered sibling does
// not resolve). No leading zero and at most two digits
// keeps this a BOUNDED host pin, never a wildcard `oraclecloud<anything>.com`.
export const ORACLE_HOST_RE = /^[a-z0-9-]+\.fa\.(?:[a-z0-9-]+\.)?(?:ocs\.)?oraclecloud(?:[1-9][0-9]?)?\.com$/i;

// A bare DNS name — no scheme, port, path or wildcard; one hostname exactly.
// Same shape as upstream's providers/eightfold.mjs BRANDED_HOST_RE.
const BRANDED_HOST_RE = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

/**
 * The entry's opt-in branded ORC host (`oracle_host`), lowercased, or null.
 *
 * Some employers serve Oracle Recruiting Cloud only on their own domain behind
 * a CDN, with no *.oraclecloud.com pod host anywhere (Dell: jobs.dell.com →
 * enterpriseplatform.dell.com — Akamai DNS, a *.dell.com-only certificate, no
 * pod host in the page; the CE REST API answers there unchanged, upstream
 * #6635). Mirrors upstream's `eightfold_host` idiom: the pin stays EXACT —
 * only the one host the entry names is trusted, never a pattern.
 *
 * @param {any} entry
 * @returns {string|null}
 */
export function brandedOracleHost(entry) {
  const raw = entry && entry.oracle_host;
  if (typeof raw !== 'string') return null;
  const host = raw.trim().toLowerCase();
  return host.length <= 253 && BRANDED_HOST_RE.test(host) ? host : null;
}

/**
 * The host-pin decision shared by the guard and the resolve path: an ORC pod
 * host, or — when the entry names one — exactly that branded host.
 * @param {string} hostname
 * @param {string|null} branded
 */
export function isTrustedOracleHost(hostname, branded) {
  return ORACLE_HOST_RE.test(hostname)
    || (branded !== null && hostname.toLowerCase() === branded);
}

export const PAGE_SIZE = 200;
export const MAX_PAGES = 25; // default cap (~5000 jobs) when the entry sets no max_pages and the tenant reports no total
// Upper bound an entry may opt in to with `max_pages` (~20000 jobs, 100
// requests of 200 rows at 250ms spacing). JPMorgan Chase alone has 7000+
// postings, which the default cannot cover; the bound stays finite so a typo
// can't walk a board forever (CAR-255 parity, upstream #6690).
export const HARD_MAX_PAGES = 100;
const INTER_PAGE_DELAY_MS = 250; // WAF-aware spacing between same-host pages
const SNIPPET_CAP = 500;

// facetsList is a fixed constant on the finder; %3B is the encoded ';' separator.
const FACETS_LIST = 'LOCATIONS%3BWORK_LOCATIONS%3BWORKPLACE_TYPES%3BTITLES%3BCATEGORIES%3BORGANIZATIONS%3BPOSTING_DATES%3BFLEX_FIELDS';

export const meta = {
  value: 'oraclecloud',
  label: 'Oracle Cloud (ORC)',
  region: 'en',
};

/**
 * Defence-in-depth host guard on every URL this source touches. When the
 * entry names a branded host (`oracle_host`), that ONE host is trusted in
 * addition to the ORC pod pattern — exactly, never as a pattern.
 * @param {string} url
 * @param {string|null} [branded] the entry's exact `oracle_host` pin, when present
 */
export function assertOraclecloudUrl(url, branded = null) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`oraclecloud: invalid URL: ${url}`);
  }
  if (parsed.protocol !== 'https:') throw new Error(`oraclecloud: URL must use HTTPS: ${url}`);
  if (!isTrustedOracleHost(parsed.hostname, branded)) {
    throw new Error(`oraclecloud: untrusted hostname "${parsed.hostname}" — must match *.fa[.<region>][.ocs].oraclecloud.com or the entry's oracle_host`);
  }
  return url;
}

// Strip tags + collapse whitespace.
// CAR-325 (parent #7384): linear. `/<[^>]*>/g` rescans the rest of the text from
// every `<` of an unclosed run — quadratic, seconds per call on 40,000 of them.
// The `(>?)` form consumes such a run once and hands it back unchanged; every
// other match is the one the old pattern made, so the output is the same.
/** @param {string} s */
function clean(s) {
  return decodeEntities(s.replace(/<[^>]*(>?)/g, (tag, close) => (close ? ' ' : tag))).replace(/\s+/g, ' ').trim();
}

// NaN-safe Date.parse — `|| undefined` would also coerce a valid epoch 0.
// (shared with greenhouse.mjs)
function toEpochMs(value) {
  if (!value) return undefined;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? undefined : parsed;
}

/**
 * Resolve ORC coordinates from a careers/api URL (+ optional company-entry
 * overrides). The URL is the host-pinned endpoint the adapter derived from the
 * entry's `api:`/careers_url. Honors optional `entry.siteNumber` /
 * `entry.locationId` overrides.
 *
 * @param {string} rawUrl host-pinned ORC careers URL (pod host, or a branded
 *   host named exactly in `entry.oracle_host`)
 * @param {{ siteNumber?: string, locationId?: string|number, oracle_host?: string }} [entry]
 * @returns {{host:string, lang:string, siteNumber:string, locationId:(string|null)}|null}
 */
export function resolveSite(rawUrl, entry = {}) {
  if (typeof rawUrl !== 'string' || !rawUrl) return null;
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:') return null;
  if (!isTrustedOracleHost(parsed.hostname, brandedOracleHost(entry))) return null;

  const segs = parsed.pathname.split('/').filter(Boolean);
  // Path shape: /hcmUI/CandidateExperience/<lang>/sites/<siteNumber>/...
  const ceIdx = segs.findIndex((s) => s === 'CandidateExperience');
  const lang = ceIdx !== -1 && segs[ceIdx + 1] ? segs[ceIdx + 1] : 'en';
  const sitesIdx = segs.indexOf('sites');
  const siteFromUrl = sitesIdx !== -1 && segs[sitesIdx + 1] ? segs[sitesIdx + 1] : null;

  const overrideSite = typeof entry.siteNumber === 'string' && entry.siteNumber ? entry.siteNumber : null;
  const siteNumber = overrideSite || siteFromUrl || 'CX_1';
  const locationId = entry.locationId != null && `${entry.locationId}` !== ''
    ? `${entry.locationId}`
    : null;

  return { host: parsed.hostname, lang, siteNumber, locationId };
}

/**
 * Build the requisitions API URL. Params are set in BOTH the finder segment
 * and top-level (some tenants only honor one). facetsList uses %3B-encoded ';'.
 * Finder grammar: `findReqs;key=val,key=val,…` — a ';' after the finder name,
 * then comma-separated pairs. (A comma after findReqs 400s.)
 *
 * @param {{host:string, siteNumber:string, locationId?:(string|null)}} site
 * @param {number} [offset]
 * @param {number} [limit]
 */
export function buildApiUrl(site, offset = 0, limit = PAGE_SIZE) {
  const finderParams = [
    `siteNumber=${site.siteNumber}`,
    `facetsList=${FACETS_LIST}`,
    `limit=${limit}`,
    'sortBy=POSTING_DATES_DESC',
    `offset=${offset}`,
  ];
  if (site.locationId) finderParams.push(`locationId=${site.locationId}`);
  const finder = `findReqs;${finderParams.join(',')}`;
  const expand = 'requisitionList.workLocation,requisitionList.secondaryLocations';
  return `https://${site.host}/hcmRestApi/resources/latest/recruitingCEJobRequisitions`
    + `?onlyData=true`
    + `&expand=${encodeURIComponent(expand)}`
    + `&finder=${finder}`
    + `&limit=${limit}&offset=${offset}`;
}

/**
 * Build the public posting URL for a requisition Id.
 * @param {{host:string, lang:string, siteNumber:string}} site
 * @param {string} id
 */
export function buildJobUrl(site, id) {
  return `https://${site.host}/hcmUI/CandidateExperience/${site.lang}/sites/${site.siteNumber}/job/${id}`;
}

/**
 * Every place a requisition is open in, each once, in the API's order:
 * PrimaryLocation (else built from the expanded workLocation object), then the
 * Name of each expanded secondaryLocations entry, which is where a
 * multi-location requisition lists its other places (parent #7583). No
 * work-model hint — web-ui carries the remote/hybrid signal in workplaceType.
 * @param {any} req
 * @returns {string[]}
 */
function resolvePlaces(req) {
  let primary = typeof req.PrimaryLocation === 'string' ? req.PrimaryLocation.trim() : '';
  if (!primary && Array.isArray(req.workLocation) && req.workLocation.length) {
    const wl = req.workLocation[0] || {};
    primary = [wl.TownOrCity, wl.Region, wl.Country]
      .filter((v) => typeof v === 'string' && v.trim())
      .join(', ');
  }
  const places = primary ? [primary] : [];
  for (const loc of Array.isArray(req.secondaryLocations) ? req.secondaryLocations : []) {
    const name = typeof loc?.Name === 'string' ? loc.Name.trim() : '';
    if (name && !places.includes(name)) places.push(name);
  }
  return places;
}

/**
 * Assemble a location string for a requisition: its places joined with " · ",
 * the multi-place separator greenhouse/lever share, so a location_filter
 * naming any one of them sees the posting. Returns "" when nothing is
 * available. The remote/hybrid signal goes into workplaceType, not location.
 * @param {string[]} places - from resolvePlaces(req)
 */
function assembleLocation(places) {
  return places.join(' · ');
}

/** ORC WorkplaceTypeCode → web-ui workplaceType. @param {any} code */
function workplaceTypeOf(code) {
  if (code === 'ORA_REMOTE') return 'Remote';
  if (code === 'ORA_HYBRID') return 'Hybrid';
  if (code === 'ORA_ON_SITE' || code === 'ORA_ONSITE') return 'Onsite';
  return '';
}

/**
 * Pure normalizer for an ORC requisitions response page. Exported for unit
 * tests. Reads items[0].requisitionList[], maps each to the web-ui job shape,
 * drops rows with no resolvable URL. An ExternalURL is preferred, but only
 * when it stays on the tenant host — an off-host value falls back to the
 * built job URL (anti-injection). Returns { jobs: [], total, listLen } for
 * null / {} / non-array / {items:null}.
 *
 * @param {any} json
 * @param {{host:string, lang:string, siteNumber:string}} site
 * @param {string} companyName
 * @returns {{ jobs: object[], total: (number|null), listLen: number }}
 */
export function parseOraclecloud(json, site, companyName) {
  const item = Array.isArray(json?.items) ? json.items[0] : null;
  const list = item && Array.isArray(item.requisitionList) ? item.requisitionList : null;
  const total = item && typeof item.TotalJobsCount === 'number' ? item.TotalJobsCount : null;
  if (!list) return { jobs: [], total, listLen: 0 };

  const jobs = [];
  for (const req of list) {
    if (!req || typeof req !== 'object') continue;
    const id = req.Id != null ? String(req.Id)
      : (req.RequisitionNumber != null ? String(req.RequisitionNumber) : '');
    const builtUrl = id ? buildJobUrl(site, id) : '';

    // Prefer ExternalURL, but host-pin it: only an https URL landing on the
    // tenant host is accepted — an off-host value, an http: downgrade, or a
    // `javascript://tenant.host/…` payload (which parses WITH the trusted
    // hostname) falls back to the built job URL (anti-injection).
    let url = builtUrl;
    const externalUrl = typeof req.ExternalURL === 'string' ? req.ExternalURL.trim() : '';
    if (externalUrl) {
      try {
        const external = new URL(externalUrl);
        if (external.protocol === 'https:' && external.hostname === site.host) url = externalUrl;
      } catch { /* malformed ExternalURL → keep builtUrl */ }
    }
    if (!url) continue; // dedup key — drop rows we can't link to

    const title = typeof req.Title === 'string' ? clean(req.Title) : '';
    const postedAt = toEpochMs(req.PostedDate);
    const workplaceType = workplaceTypeOf(req.WorkplaceTypeCode);
    const places = resolvePlaces(req);
    jobs.push({
      id: `oraclecloud-${id || url}`,
      title,
      company: companyName,
      url,
      salary: '',
      location: assembleLocation(places),
      isRemote: workplaceType === 'Remote',
      workplaceType,
      relocates: false,
      date: postedAt !== undefined ? new Date(postedAt).toISOString() : '',
      snippet: typeof req.ShortDescriptionStr === 'string'
        ? clean(req.ShortDescriptionStr).slice(0, SNIPPET_CAP)
        : '',
      source: 'oraclecloud',
    });
  }
  return { jobs, total, listLen: list.length };
}

/** Resolve the page cap: a positive integer `max_pages` on the entry, capped
 * at HARD_MAX_PAGES. Exported for unit tests. */
export function resolveMaxPages(company) {
  const v = company && company.max_pages;
  if (Number.isInteger(v) && v > 0) return Math.min(v, HARD_MAX_PAGES);
  return MAX_PAGES;
}

/**
 * Fetch + normalize an ORC tenant's requisitions (paginated by offset in steps
 * of PAGE_SIZE). Stops on an empty page, once past TotalJobsCount, or at the
 * page cap; a short page ends the walk only when the tenant reports no total
 * — `hasMore` is deliberately ignored (unreliable, see header).
 * A first-page failure throws (dead board); a mid-run blip keeps what's
 * already collected (same idiom as tencent/workday).
 *
 * @param {string} endpoint host-pinned ORC careers URL (from buildEndpoint)
 * @param {{ fetchImpl?: Function, signal?: AbortSignal, company?: object }} [opts]
 */
export async function fetchOraclecloud(endpoint, opts = {}) {
  const { fetchImpl = fetch, signal, company = {}, sleep: sleepOpt } = opts;
  // Test seam (mirrors apple.mjs): an injectable sleep keeps a long-walk test
  // instant; the default stays the signal-aware delay.
  const sleep = sleepOpt || ((ms) => delay(ms, signal));
  // The entry's exact branded-host pin (`oracle_host`, upstream #6635) —
  // honored by every guard below.
  const branded = brandedOracleHost(company);
  assertOraclecloudUrl(endpoint, branded);
  const site = resolveSite(endpoint, company);
  if (!site) throw new Error(`oraclecloud: cannot derive API URL from ${endpoint}`);
  // CAR-255 parity (upstream) — `opts.maxPages` is the liveness-probe budget:
  // honor it as a ceiling so a probe costs one request instead of the whole
  // board, and never let a probe read as a cap stop below.
  const probeBudget = Number(opts.maxPages);
  const probing = Number.isInteger(probeBudget) && probeBudget > 0;
  let entryMaxPages = resolveMaxPages(company);
  // An entry's own max_pages is the user's choice and is kept as set. Without
  // one, a tenant that reports TotalJobsCount already bounds the walk, so the
  // default rises to cover that total, up to HARD_MAX_PAGES: a fixed 25 pages
  // read 5000 of JPMorgan's 7118 postings. MAX_PAGES stays the cap only for a
  // tenant that reports no total, where nothing else ends the walk.
  const autoRaise = !(Number.isInteger(company?.max_pages) && company.max_pages > 0);
  let maxPages = Math.min(entryMaxPages, probing ? probeBudget : Infinity);
  const companyName = (company && typeof company.name === 'string') ? company.name : '';

  /** @type {Map<string, object>} */
  const seen = new Map();
  let total = null;
  // Set when the loop's own bound ended the walk on the last allowed page —
  // the tenant still reported more (or reports no total at all), so the board
  // is only partly read.
  let capped = false;
  for (let page = 0; page < maxPages; page += 1) {
    const offset = page * PAGE_SIZE;
    const apiUrl = buildApiUrl(site, offset, PAGE_SIZE);
    assertOraclecloudUrl(apiUrl, branded); // SSRF guard before every fetch
    if (page > 0) await sleep(INTER_PAGE_DELAY_MS);

    let json;
    try {
      json = await fetchJson(fetchImpl, apiUrl, {
        signal,
        redirect: 'error',
        headers: { 'User-Agent': BROWSER_LIKE_USER_AGENT, Accept: 'application/json' },
      });
    } catch (err) {
      // A dead board should still read as a failure, but a mid-run blip must
      // not discard what's already collected.
      if (page === 0) throw err;
      console.error(`  ⚠ oraclecloud: page ${page} failed (${err.message}) — keeping the ${seen.size} jobs collected so far`);
      return [...seen.values()];
    }

    const { jobs, total: pageTotal, listLen } = parseOraclecloud(json, site, companyName);
    let fresh = 0;
    for (const job of jobs) {
      if (!seen.has(job.url)) {
        seen.set(job.url, job);
        fresh += 1;
      }
    }
    if (total === null && pageTotal !== null) {
      total = pageTotal;
      // Without an explicit max_pages, a tenant that reports its total sizes
      // the page budget (up to HARD_MAX_PAGES); an entry's own max_pages is
      // kept as set. A probe budget (opts.maxPages) still wins.
      if (autoRaise) {
        entryMaxPages = Math.max(entryMaxPages, Math.min(Math.ceil(total / PAGE_SIZE), HARD_MAX_PAGES));
        maxPages = Math.min(entryMaxPages, probing ? probeBudget : Infinity);
      }
    }

    // Dead-board guard: a page-0 response that reports a nonzero board (or no
    // count at all) but ships NO requisitionList is not an empty board — it is
    // a shape break (the expand= clause dropped, a WAF interstitial parsed as
    // JSON) that would read as a healthy-but-empty tenant forever. A board
    // with TotalJobsCount=0 and no list is genuinely empty and stays [].
    if (page === 0 && listLen === 0 && (total === null || total > 0)) {
      throw new Error(total === null
        ? `oraclecloud: page 0 carried no TotalJobsCount and no requisitionList — response shape changed (${apiUrl})`
        : `oraclecloud: page 0 reported TotalJobsCount=${total} but no requisitionList — response shape changed (expand lost?) (${apiUrl})`);
    }

    // Stop conditions — hasMore is NOT consulted (see module header).
    //
    // A page that adds no fresh URL is the end: an empty page, or a tenant
    // that ignores `offset` and re-serves the first page forever (counting
    // served rows instead would loop to the cap re-collecting nothing). A
    // SHORT page is not by itself: ORC serves fewer rows than the limit
    // mid-list (American Express reports TotalJobsCount 454 and serves 200,
    // 199, 54 — one row is filtered server-side), and treating that 199 as
    // the end dropped the last 54 postings, 12% of the board. Matching the
    // wider convention: "the API may return fewer results than the number
    // requested … even if not at the end of the collection" (Google AIP-158).
    // So a short page only ends the walk when the tenant reports no total to
    // check it against.
    if (fresh === 0) break;
    if (total !== null) {
      if (offset + PAGE_SIZE >= total) break;
    } else if (listLen < PAGE_SIZE) break;
    if (page === maxPages - 1 && !probing) capped = true;
  }
  const all = [...seen.values()];
  if (capped) {
    // Walked every allowed page and the tenant still reports more: say so
    // (canonical partial-read shape, board-truncation.mjs) instead of
    // returning a silent prefix, and tell the operator what to do next
    // (upstream #6690's advice, naming the opt-in ceiling).
    const advice = maxPages < HARD_MAX_PAGES
      ? `raise max_pages on this entry for more (up to ${HARD_MAX_PAGES})`
      : `max_pages is already at the ${HARD_MAX_PAGES}-page ceiling`;
    console.error(`⚠️  oraclecloud: ${companyName || endpoint} stopped at max_pages=${maxPages} (${all.length}${total === null ? '' : ` of ${total}`} jobs) — the board is partial (${advice})`);
    markTruncated(all, 'page-cap', { fetched: all.length, ...(total !== null ? { total } : {}) });
  }
  return all;
}
