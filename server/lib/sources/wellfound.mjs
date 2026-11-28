// @ts-check
/**
 * Wellfound source — the global (US-centric) startup board `wellfound.com`.
 * Ported from the parent's providers/wellfound.mjs (upstream #7353).
 *
 * One source, read in two ways:
 *
 * 1. One company in `tracked_companies:` — `careers_url` / `api:` names
 *    `https://wellfound.com/company/{slug}` (any deeper path, `/jobs` or
 *    `?page=N`, is accepted; only the slug is read):
 *
 *      - name: ExampleCo
 *        careers_url: https://wellfound.com/company/exampleco
 *
 * 2. The board — the server-rendered search pages, reached only through
 *    `provider: wellfound` plus a `wellfound:` block that narrows them (the
 *    board is global, so a block without `roles` or `locations` is refused):
 *
 *      - name: Wellfound (QA, Germany)
 *        provider: wellfound
 *        wellfound:
 *          roles: [qa-engineer]       # /role/{slug}
 *          locations: [germany]       # /location/{slug}
 *          remote: true               # adds /role/r/{role} per role
 *          max_companies: 25          # optional, see "Board completeness"
 *
 * Both page kinds are Next.js, server-rendered without a login, and carry the
 * data as a normalized Apollo cache in `__NEXT_DATA__`
 * (`props.pageProps.apolloState.data`), where objects point at each other with
 * `{"__ref": "Type:id"}`:
 *
 *   company: ROOT_QUERY['startup({"slug":"…"})'] → Startup
 *              .jobListingsConnection({…}) { totalPageCount, edges[].node → JobListing }
 *   board:   ROOT_QUERY.talent['seoLandingPageJobSearchResults({…})']
 *              { totalJobCount, pageCount, startups[] → StartupResult
 *                .highlightedJobListings[] → JobListingSearchResult }
 *
 * Jobs are read only through those links: a company page past the last one
 * answers 200 with `edges: []` while the cache still holds JobListing records
 * of other companies (recommendations), so collecting every JobListing would
 * return foreign jobs.
 *
 * Both lists paginate with `?page=N`, 20 per page. A board page past
 * `pageCount` answers 303 to page 1, so the walk stops at `pageCount`. A later
 * page is requested with `redirect: 'manual'`: that 303 means the list shrank
 * during the walk and ends it, any other redirect leaves the result partial. A
 * later page that is not a results page does too. On page 1 a 303 or a 404
 * means a slug Wellfound does not know (an unknown role or location in a
 * combined form redirects to a broader page instead of failing), so it is
 * reported as a configuration error, never read as a result.
 *
 * Board completeness: a board page shows at most HIGHLIGHT_LIMIT jobs per
 * company. When the jobs read from a board URL are fewer than its
 * `totalJobCount`, the company page of every company shown at that limit is
 * read in full; `max_companies` bounds this step.
 *
 * Deviations for the web-ui source contract: the fetch goes through the shared
 * fetchTextWithRetry (injected fetchImpl, redirect:'error' by default), rows
 * are normalized to the scanner's job shape, and a partial read is reported
 * through the canonical `markTruncated` tag. Parent fields with no web-ui
 * consumer are deliberately NOT mapped (employmentType, department/team,
 * locations[], country, providerStats, queryScope), and the health-probe
 * branch (`ctx.maxPages`) is not reachable in production, so it is not ported.
 */
import { fetchTextWithRetry, REDIRECT_REFUSAL_CAUSE_MESSAGE, delay, BROWSER_LIKE_USER_AGENT } from '../http-json.mjs';
import { requireArray, requireContainer } from './_shape.mjs';
import { markTruncated } from '../board-truncation.mjs';

export const meta = {
  value: 'wellfound',
  label: 'Wellfound',
  region: 'en',
};

export const ORIGIN = 'https://wellfound.com';
// Both hosts the site serves on; the origin above is the one every request is
// rebuilt under, so only the link's host is ever read.
const ALLOWED_HOSTS = new Set(['wellfound.com', 'www.wellfound.com']);
// Company slugs can carry underscores (`sanity_io`) and end in one.
const SLUG_RE = /^[a-z0-9_-]+$/;
const JOB_ID_RE = /^[1-9][0-9]*$/;
const PAGE_SIZE = 20;
// The most jobs one company shows on a board page, observed on every board
// page checked (role, remote, role+location and location pages).
const HIGHLIGHT_LIMIT = 3;

// Company pages, 20 jobs each.
const COMPANY_DEFAULT_MAX_PAGES = 25;
const COMPANY_MAX_PAGES_CAP = 100;
// Board pages, 20 companies each. /remote, the widest page, had 215.
const BOARD_DEFAULT_MAX_PAGES = 10;
const BOARD_MAX_PAGES_CAP = 250;
const DEFAULT_MAX_COMPANIES = 25;
const MAX_COMPANIES_CAP = 100;
// Search URLs (filter combinations) per board entry; each one is walked up to
// max_pages.
const MAX_BOARD_URLS = 20;
// No Crawl-delay in robots.txt and no throttling observed.
const INTER_REQUEST_DELAY_MS = 250;

const BOARD_KEYS = new Set(['roles', 'locations', 'remote', 'max_companies']);

// Wellfound serves the pages to a browser UA; a generic one is challenged.
const REQUEST_HEADERS = { 'User-Agent': BROWSER_LIKE_USER_AGENT };

const CURRENCY_BY_SYMBOL = /** @type {Record<string, string>} */ ({ $: 'USD', '€': 'EUR', '£': 'GBP', '₹': 'INR' });
const UNIT = /** @type {Record<string, number>} */ ({ k: 1_000, L: 100_000 });
// "$175k – $215k", "€80k – €100k", "₹10L – ₹20L", "$90k – $120k CAD", each
// optionally followed by " • 0.1% – 0.5%" or " • No equity". Anything else
// carries no salary.
const COMPENSATION_RE = /^([$€£₹])(\d+(?:\.\d+)?)([kL])\s*[–-]\s*\1(\d+(?:\.\d+)?)\3(?:\s+([A-Z]{3}))?(?:\s*•.*)?$/u;

/**
 * Defence-in-depth endpoint check: HTTPS on exactly the board host, default
 * port only. Runs on the endpoint the adapter resolved, before any request.
 * @param {string} url
 * @returns {string} the validated url
 */
export function assertWellfoundUrl(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`wellfound: invalid URL: ${url}`);
  }
  if (parsed.protocol !== 'https:') throw new Error(`wellfound: URL must use HTTPS: ${url}`);
  if (parsed.port !== '') throw new Error(`wellfound: a non-default port is not allowed: ${url}`);
  if (!ALLOWED_HOSTS.has(parsed.hostname.toLowerCase())) {
    throw new Error(`wellfound: untrusted hostname "${parsed.hostname}" — must be wellfound.com`);
  }
  return url;
}

/**
 * The company slug of a wellfound.com/company/{slug} URL, or null. Only the
 * slug is read: the original host/protocol/path is never reused.
 * @param {unknown} raw
 * @returns {string | null}
 */
export function companySlugFromUrl(raw) {
  if (typeof raw !== 'string' || !raw) return null;
  let url;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:') return null;
  if (!ALLOWED_HOSTS.has(url.hostname.toLowerCase())) return null;
  const slug = /^\/company\/([^/]+)(?:\/|$)/.exec(url.pathname)?.[1]?.toLowerCase();
  return slug && SLUG_RE.test(slug) ? slug : null;
}

/** The company jobs-page URL for one slug (the adapter's endpoint shape). */
export function companyJobsUrl(slug) {
  return `${ORIGIN}/company/${slug}/jobs`;
}

/**
 * Whether the entry is the board branch: an explicit `provider: wellfound`
 * plus a `wellfound:` block. A `wellfound.com/role/…` URL never selects it.
 * @param {any} company
 */
export function isBoardEntry(company) {
  return !!company && typeof company === 'object'
    && company.provider === 'wellfound'
    && company.wellfound !== undefined && company.wellfound !== null;
}

/**
 * `listingIdentity` for a Wellfound posting: the company slug is the board,
 * the job id the posting. A board row and the same job read from its company
 * page carry the same triple.
 * @param {unknown} companySlug
 * @param {unknown} id
 * @returns {{ats_provider: 'wellfound', board_slug: string, posting_id: string} | undefined}
 */
export function wellfoundListingIdentity(companySlug, id) {
  if (typeof companySlug !== 'string' || !SLUG_RE.test(companySlug)) return undefined;
  if (typeof id !== 'string' || !JOB_ID_RE.test(id)) return undefined;
  return { ats_provider: 'wellfound', board_slug: companySlug, posting_id: id };
}

/**
 * `{min, max, currency}` from a `compensation` string, or undefined when it is
 * empty, equity only, or not a range of one known currency.
 * @param {unknown} raw
 * @returns {{min: number, max: number, currency: string} | undefined}
 */
export function parseCompensation(raw) {
  if (typeof raw !== 'string') return undefined;
  const m = COMPENSATION_RE.exec(raw.trim());
  if (!m) return undefined;
  const [, symbol, lo, unit, hi, code] = m;
  const min = Number(lo) * UNIT[unit];
  const max = Number(hi) * UNIT[unit];
  if (!(min > 0) || !(max >= min)) return undefined;
  // A trailing code names the currency the symbol leaves open ("$… CAD").
  return { min, max, currency: code || CURRENCY_BY_SYMBOL[symbol] };
}

/** Display string for the scanner's salary field (justjoin convention). */
function salaryString(salary) {
  if (!salary) return '';
  const currency = salary.currency || '';
  const min = salary.min != null ? String(salary.min) : '';
  const max = salary.max != null ? String(salary.max) : '';
  if (min && max) return `${min}–${max} ${currency}`.trim();
  if (min) return `≥ ${min} ${currency}`.trim();
  if (max) return `≤ ${max} ${currency}`.trim();
  return '';
}

/** @param {unknown} list @returns {string[]} */
function cleanNames(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const v of list) {
    if (typeof v !== 'string') continue;
    const s = v.trim();
    if (s && !out.includes(s)) out.push(s);
  }
  return out;
}

/**
 * The location string and the listed places of one job.
 *
 * A remote-only job (remoteConfig.kind REMOTE) can list the company's legal
 * seat in `locationNames` ("Delaware") next to the regions it hires from
 * (`acceptedRemoteLocationNames: ["Europe"]`). For such a job the accepted
 * regions are where the work is done, so they alone form the location.
 * Otherwise the places come first and a remote job adds "Remote" with its
 * accepted regions. Segments are joined with "; ", the separator
 * location_filter splits on.
 *
 * @param {any} raw  JobListing or JobListingSearchResult
 * @param {unknown} remoteKind  remoteConfig.kind
 * @returns {{location: string, locations: string[]}}
 */
export function formatLocation(raw, remoteKind) {
  const places = cleanNames(raw?.locationNames);
  const accepted = cleanNames(raw?.acceptedRemoteLocationNames);
  const remote = raw?.remote === true;
  const parts = remote && remoteKind === 'REMOTE' && accepted.length > 0 ? [] : [...places];
  if (remote) parts.push(accepted.length > 0 ? `Remote (${accepted.join(', ')})` : 'Remote');
  return { location: parts.join('; '), locations: places };
}

/**
 * `workplaceType` from `remoteConfig.kind`, when `remote` agrees with it.
 * ONSITE_OR_REMOTE lets the candidate choose either, which is not hybrid work,
 * so it has no value; neither has a kind that `remote` contradicts.
 * @param {unknown} kind
 * @param {unknown} remote
 * @returns {'remote' | 'onsite' | undefined}
 */
export function workplaceTypeOf(kind, remote) {
  if (kind === 'REMOTE' && remote === true) return 'remote';
  if (kind === 'ONSITE' && remote !== true) return 'onsite';
  return undefined;
}

/**
 * The Apollo cache of a Wellfound page. Throws when the page carries none:
 * that is a markup change, not an empty list.
 * @param {string} html
 * @param {string} label
 * @returns {Record<string, any>}
 */
export function extractApolloState(html, label) {
  const m = typeof html === 'string'
    ? html.match(/<script\b[^>]*\sid\s*=\s*["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/)
    : null;
  if (!m) throw new Error(`wellfound: ${label} has no __NEXT_DATA__ (page structure changed?)`);
  let next;
  try {
    next = JSON.parse(m[1]);
  } catch (err) {
    throw new Error(`wellfound: ${label} has unparseable __NEXT_DATA__: ${err instanceof Error ? err.message : String(err)}`);
  }
  const data = next?.props?.pageProps?.apolloState?.data;
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error(`wellfound: ${label} has no apolloState.data in __NEXT_DATA__ (page structure changed?)`);
  }
  return data;
}

/** Follow one {"__ref": "Type:id"} link; an inline object is returned as is. */
function deref(data, value) {
  if (value && typeof value === 'object' && typeof value.__ref === 'string') return data[value.__ref] ?? null;
  return value && typeof value === 'object' ? value : null;
}

/**
 * Map one job record to a parent-shaped posting, or null for a row that cannot
 * be one.
 * @param {Record<string, any>} data  the Apollo cache, to resolve remoteConfig
 * @param {any} raw  JobListing (company page) or JobListingSearchResult (board)
 * @param {{name: string, slug: string}} company
 * @param {boolean} withDescription  board rows carry the full description
 */
function mapJob(data, raw, company, withDescription) {
  if (!raw || typeof raw !== 'object' || raw.public === false) return null;
  const id = typeof raw.id === 'number' && Number.isSafeInteger(raw.id) ? String(raw.id) : raw.id;
  if (typeof id !== 'string' || !JOB_ID_RE.test(id)) return null;
  // Restricted to safe characters, so the slug goes into the URL as it is.
  if (typeof raw.slug !== 'string' || !SLUG_RE.test(raw.slug)) return null;
  const title = typeof raw.title === 'string' ? raw.title.trim() : '';
  if (!title) return null;

  const remoteKind = deref(data, raw.remoteConfig)?.kind;
  const { location, locations } = formatLocation(raw, remoteKind);
  /** @type {Record<string, any>} */
  const job = {
    title,
    url: `${ORIGIN}/jobs/${id}-${raw.slug}`,
    company: company.name,
    location,
    externalId: id,
  };
  if (locations.length > 0) job.locations = locations;
  const workplaceType = workplaceTypeOf(remoteKind, raw.remote);
  if (workplaceType) job.workplaceType = workplaceType;
  if (typeof raw.liveStartAt === 'number' && Number.isFinite(raw.liveStartAt) && raw.liveStartAt > 0) {
    job.postedAt = raw.liveStartAt * 1000;
  }
  // `descriptionSnippet` on a company page is a teaser, never a description.
  if (withDescription && typeof raw.description === 'string' && raw.description.trim()) {
    job.description = raw.description.trim();
  }
  const salary = parseCompensation(raw.compensation);
  if (salary) job.salary = salary;
  const listingIdentity = wellfoundListingIdentity(company.slug, id);
  if (listingIdentity) job.listingIdentity = listingIdentity;
  return job;
}

/**
 * Parse one company jobs page.
 * @param {string} html
 * @param {string} slug  the company slug the page was requested for
 * @param {string} fallbackName  company name when the record has none
 * @returns {{name: string, liveCount: number | null, totalPageCount: number | null, rawCount: number, jobs: any[]}}
 */
export function parseCompanyPage(html, slug, fallbackName) {
  const label = `company page "${slug}"`;
  const data = extractApolloState(html, label);
  requireContainer(data, `wellfound: ${label}`, 'ROOT_QUERY');
  const startup = deref(data, data.ROOT_QUERY?.[`startup(${JSON.stringify({ slug })})`]);
  if (!startup) throw new Error(`wellfound: ${label} has no startup record for "${slug}" (page structure changed?)`);
  const connKeys = Object.keys(startup).filter((k) => k.startsWith('jobListingsConnection('));
  const conn = connKeys.length === 1 ? startup[connKeys[0]] : null;
  if (!conn || !Array.isArray(conn.edges)) {
    throw new Error(`wellfound: ${label} has no jobListingsConnection.edges[] (found ${connKeys.length} connections; page structure changed?)`);
  }
  requireArray(conn.edges, `wellfound: ${label} jobListingsConnection.edges`);
  const name = typeof startup.name === 'string' && startup.name.trim() ? startup.name.trim() : fallbackName;
  const company = { name, slug };
  const jobs = [];
  for (const edge of conn.edges) {
    const job = mapJob(data, deref(data, edge?.node), company, false);
    if (job) jobs.push(job);
  }
  return {
    name,
    liveCount: Number.isInteger(startup.liveJobListingsCount) ? startup.liveJobListingsCount : null,
    totalPageCount: Number.isInteger(conn.totalPageCount) ? conn.totalPageCount : null,
    rawCount: conn.edges.length,
    jobs,
  };
}

/**
 * Parse one board page.
 * @param {string} html
 * @param {string} label
 * @returns {{totalJobCount: number | null, pageCount: number | null, rawCompanies: number, rawShown: number, jobs: any[], atLimit: Array<{name: string, slug: string}>}}
 */
export function parseBoardPage(html, label) {
  const data = extractApolloState(html, label);
  requireContainer(data, `wellfound: ${label}`, 'ROOT_QUERY');
  const talent = data.ROOT_QUERY?.talent;
  const keys = talent && typeof talent === 'object'
    ? Object.keys(talent).filter((k) => k.startsWith('seoLandingPageJobSearchResults('))
    : [];
  const results = keys.length === 1 ? deref(data, talent[keys[0]]) : null;
  if (!results || !Array.isArray(results.startups)) {
    throw new Error(`wellfound: ${label} has no seoLandingPageJobSearchResults.startups[] (found ${keys.length} result sets; page structure changed?)`);
  }
  requireArray(results.startups, `wellfound: ${label} seoLandingPageJobSearchResults.startups`);
  const jobs = [];
  const atLimit = [];
  let rawShown = 0;
  for (const ref of results.startups) {
    const startup = deref(data, ref);
    const highlighted = Array.isArray(startup?.highlightedJobListings) ? startup.highlightedJobListings : [];
    rawShown += highlighted.length;
    const slug = typeof startup?.slug === 'string' ? startup.slug : '';
    const name = typeof startup?.name === 'string' ? startup.name.trim() : '';
    if (!SLUG_RE.test(slug) || !name) continue;
    const company = { name, slug };
    if (highlighted.length >= HIGHLIGHT_LIMIT) atLimit.push(company);
    for (const jobRef of highlighted) {
      const job = mapJob(data, deref(data, jobRef), company, true);
      if (job) jobs.push(job);
    }
  }
  return {
    totalJobCount: Number.isInteger(results.totalJobCount) ? results.totalJobCount : null,
    pageCount: Number.isInteger(results.pageCount) ? results.pageCount : null,
    rawCompanies: results.startups.length,
    rawShown,
    jobs,
    atLimit,
  };
}

/** @param {unknown} v @param {string} key @param {string} name */
function slugList(v, key, name) {
  if (v === undefined || v === null) return [];
  if (!Array.isArray(v)) throw new Error(`wellfound: ${name} — wellfound.${key} must be a list of slugs`);
  const out = [];
  for (const s of v) {
    if (typeof s !== 'string' || !SLUG_RE.test(s)) {
      throw new Error(`wellfound: ${name} — wellfound.${key} has ${JSON.stringify(s)}; use the lowercase slug from the Wellfound URL (e.g. qa-engineer, germany)`);
    }
    if (!out.includes(s)) out.push(s);
  }
  return out;
}

/**
 * Validate a `wellfound:` block and list the board URLs it reads.
 * @param {any} entry
 * @returns {{urls: Array<{path: string, label: string}>, maxCompanies: number}}
 */
export function resolveBoardConfig(entry) {
  const name = entry?.name || 'Wellfound';
  const cfg = entry?.wellfound;
  if (!cfg || typeof cfg !== 'object' || Array.isArray(cfg)) {
    throw new Error(`wellfound: ${name} — the board needs a wellfound: block with roles and/or locations`);
  }
  for (const key of Object.keys(cfg)) {
    if (!BOARD_KEYS.has(key)) throw new Error(`wellfound: ${name} — unknown key wellfound.${key} (expected ${[...BOARD_KEYS].join(', ')})`);
  }
  const roles = slugList(cfg.roles, 'roles', name);
  const locations = slugList(cfg.locations, 'locations', name);
  if (roles.length === 0 && locations.length === 0) {
    throw new Error(`wellfound: ${name} — the Wellfound board is global; narrow it with wellfound.roles and/or wellfound.locations`);
  }
  if (cfg.remote !== undefined && typeof cfg.remote !== 'boolean') {
    throw new Error(`wellfound: ${name} — wellfound.remote must be true or false`);
  }
  if (cfg.remote === true && roles.length === 0) {
    throw new Error(`wellfound: ${name} — wellfound.remote adds /role/r/{role} pages, so it needs wellfound.roles`);
  }
  let maxCompanies = DEFAULT_MAX_COMPANIES;
  if (cfg.max_companies !== undefined) {
    if (!Number.isInteger(cfg.max_companies) || cfg.max_companies < 0) {
      throw new Error(`wellfound: ${name} — wellfound.max_companies must be a whole number, 0 or more`);
    }
    maxCompanies = Math.min(cfg.max_companies, MAX_COMPANIES_CAP);
  }

  // Config slugs are encoded once here, outside any row loop.
  const enc = (s) => encodeURIComponent(s);
  const urls = [];
  if (roles.length > 0 && locations.length > 0) {
    for (const r of roles) for (const l of locations) urls.push({ path: `/role/l/${enc(r)}/${enc(l)}`, label: `role "${r}" in location "${l}"` });
  } else if (roles.length > 0) {
    for (const r of roles) urls.push({ path: `/role/${enc(r)}`, label: `role "${r}"` });
  } else {
    for (const l of locations) urls.push({ path: `/location/${enc(l)}`, label: `location "${l}"` });
  }
  if (cfg.remote === true) {
    for (const r of roles) urls.push({ path: `/role/r/${enc(r)}`, label: `remote role "${r}"` });
  }
  if (urls.length > MAX_BOARD_URLS) {
    throw new Error(`wellfound: ${name} — ${urls.length} search URLs; at most ${MAX_BOARD_URLS} (fewer roles x locations, or split the entry)`);
  }
  return { urls, maxCompanies };
}

/** @param {any} entry @param {number} def @param {number} cap */
function resolveMaxPages(entry, def, cap) {
  const v = entry?.max_pages;
  if (Number.isInteger(v) && v > 0) return Math.min(v, cap);
  return def;
}

/** @param {unknown} err */
function errText(err) {
  return err instanceof Error ? err.message : String(err);
}

/**
 * undici reports a refused redirect (`redirect: 'error'` meeting a 3xx) as a
 * bare TypeError whose cause names it — deterministic, never a network flake.
 * @param {unknown} err
 */
function isRefusedRedirectError(err) {
  return err instanceof TypeError && /** @type {any} */ (err)?.cause?.message === REDIRECT_REFUSAL_CAUSE_MESSAGE;
}

/**
 * A page-1 failure that names a wrong slug rather than a broken source.
 * @param {unknown} err
 */
function isSlugError(err) {
  return isRefusedRedirectError(err) || /** @type {any} */ (err)?.status === 404;
}

/** @typedef {'complete' | 'cap' | 'fetch-error' | 'unrecognised-page'} StopReason */

/**
 * Whether a refused redirect on a later board page is the 303 a page past the
 * end answers: back to page 1 of the same search, with no query.
 * @param {unknown} err  a fetchText rejection under redirect: 'manual'
 * @param {string} path  the search path the page belongs to
 */
export function isPastEndRedirect(err, path) {
  const e = /** @type {any} */ (err);
  if (e?.status !== 303 || typeof e.location !== 'string') return false;
  let target;
  try {
    target = new URL(e.location, ORIGIN);
  } catch {
    return false;
  }
  return target.origin === ORIGIN && target.pathname === path && target.search === '';
}

/**
 * A configuration error for a wrong slug, keeping the HTTP status for
 * verify-portals.
 * @param {string} message
 * @param {unknown} err
 */
function slugError(message, err) {
  const how = isRefusedRedirectError(err) ? 'it redirects to another page' : errText(err);
  const e = /** @type {any} */ (new Error(`${message} (${how})`, { cause: err }));
  const status = /** @type {any} */ (err)?.status;
  if (status) e.status = status;
  return e;
}

/**
 * Walk one company's jobs pages.
 * @param {{fetchImpl: Function, signal?: AbortSignal}} ctx
 * @param {() => Promise<void>} pace
 * @param {string} slug
 * @param {string} name  the entry name, for messages and as fallback company name
 * @param {number} maxPages  entry page budget
 * @returns {Promise<{jobs: any[], stopReason: StopReason, liveCount: number | null, rawTotal: number}>}
 */
async function walkCompany(ctx, pace, slug, name, maxPages) {
  const jobs = [];
  let liveCount = null;
  let rawTotal = 0;
  let lastRaw = 0;
  let total = null;
  let page = 1;
  /** @type {StopReason} */
  let stopReason = 'complete';
  for (; page <= maxPages; page++) {
    // The slug matches SLUG_RE (safe path characters), so it needs no encoding.
    const url = `${ORIGIN}/company/${slug}/jobs${page > 1 ? `?page=${page}` : ''}`;
    await pace();
    let html;
    try {
      html = await fetchTextWithRetry(ctx.fetchImpl, url, { redirect: 'error', signal: ctx.signal, headers: REQUEST_HEADERS });
    } catch (err) {
      if (page === 1) {
        if (!isSlugError(err)) throw err;
        throw slugError(`wellfound: ${name} — company "${slug}" not found on Wellfound`, err);
      }
      console.error(`⚠️  wellfound: ${name} — company "${slug}" truncated at page ${page} (${jobs.length} jobs): ${errText(err)}`);
      stopReason = 'fetch-error';
      break;
    }
    let parsed;
    try {
      parsed = parseCompanyPage(html, slug, name);
    } catch (err) {
      // Page 1 in that shape is a markup change; a later page in it (a
      // challenge or error page answered with 200) ends the walk with the
      // pages already read.
      if (page === 1) throw err;
      console.error(`⚠️  wellfound: ${name} — company "${slug}" truncated at page ${page} (${jobs.length} jobs): ${errText(err)}`);
      stopReason = 'unrecognised-page';
      break;
    }
    if (page === 1) {
      liveCount = parsed.liveCount;
      total = parsed.totalPageCount;
    }
    rawTotal += parsed.rawCount;
    lastRaw = parsed.rawCount;
    jobs.push(...parsed.jobs);
    if (parsed.rawCount < PAGE_SIZE || (total !== null && page >= total)) break;
  }
  // Out of page budget on a full page with more pages reported: a cap stop.
  if (stopReason === 'complete' && page > maxPages
      && lastRaw >= PAGE_SIZE && (total === null || total > maxPages)) {
    stopReason = 'cap';
  }
  return { jobs, stopReason, liveCount, rawTotal };
}

/** The company branch: one tracked company. */
async function fetchCompany(entry, ctx, slug, pace) {
  const name = entry?.name || slug;
  const maxPages = resolveMaxPages(entry, COMPANY_DEFAULT_MAX_PAGES, COMPANY_MAX_PAGES_CAP);
  const { jobs, stopReason, liveCount, rawTotal } = await walkCompany(ctx, pace, slug, name, maxPages);
  if (stopReason === 'cap') {
    console.error(`⚠️  wellfound: ${name} truncated at max_pages=${maxPages} (${jobs.length}${liveCount !== null ? ` of ${liveCount}` : ''} jobs) — raise max_pages on this entry for more`);
    markTruncated(jobs, 'page-cap', { fetched: jobs.length, ...(liveCount !== null ? { total: liveCount } : {}) });
  } else if (stopReason !== 'complete') {
    markTruncated(jobs, stopReason, { fetched: jobs.length });
  } else if (liveCount !== null && rawTotal < liveCount) {
    console.error(`⚠️  wellfound: ${name} — read ${rawTotal} of the ${liveCount} jobs the company page counts`);
  }
  return jobs;
}

/** The board branch: one filtered board entry. */
async function fetchBoard(entry, ctx, pace) {
  const name = entry?.name || 'Wellfound';
  const { urls, maxCompanies } = resolveBoardConfig(entry);
  const maxPages = resolveMaxPages(entry, BOARD_DEFAULT_MAX_PAGES, BOARD_MAX_PAGES_CAP);

  const jobs = [];
  const seenIds = new Set();
  const add = (job) => {
    const id = job.listingIdentity?.posting_id ?? job.url;
    if (seenIds.has(id)) return;
    seenIds.add(id);
    jobs.push(job);
  };
  /** @type {Map<string, {name: string, slug: string}>} */
  const expand = new Map();
  /** @type {string | null} */
  let partialReason = null;

  for (const { path, label } of urls) {
    let total = null;
    let pageCount = null;
    let shown = 0;
    let lastRawCompanies = 0;
    const atLimit = [];
    let page = 1;
    /** @type {StopReason} */
    let stopped = 'complete';
    for (; page <= maxPages; page++) {
      const url = `${ORIGIN}${path}${page > 1 ? `?page=${page}` : ''}`;
      await pace();
      let html;
      try {
        // Past page 1 the redirect is inspected, never followed: the 303 a
        // page past the end answers must be told apart from any other one.
        html = await fetchTextWithRetry(ctx.fetchImpl, url, { redirect: page > 1 ? 'manual' : 'error', signal: ctx.signal, headers: REQUEST_HEADERS });
      } catch (err) {
        if (page === 1 && isSlugError(err)) {
          throw slugError(`wellfound: ${name} — ${path} (${label}) is not a Wellfound search page; check the slugs`, err);
        }
        // The list shrank while it was read: this page is past its end now.
        if (page > 1 && isPastEndRedirect(err, path)) break;
        if (jobs.length === 0) throw err;
        console.error(`⚠️  wellfound: ${name} — ${label} truncated at page ${page} (${jobs.length} jobs so far): ${errText(err)}`);
        stopped = 'fetch-error';
        break;
      }
      let parsed;
      try {
        parsed = parseBoardPage(html, `${name} ${path}`);
      } catch (err) {
        // Page 1 in that shape is a markup change; a later page in it ends
        // the walk with the pages already read.
        if (page === 1) throw err;
        console.error(`⚠️  wellfound: ${name} — ${label} truncated at page ${page} (${jobs.length} jobs so far): ${errText(err)}`);
        stopped = 'unrecognised-page';
        break;
      }
      if (page === 1) {
        total = parsed.totalJobCount;
        pageCount = parsed.pageCount;
      }
      shown += parsed.rawShown;
      lastRawCompanies = parsed.rawCompanies;
      atLimit.push(...parsed.atLimit);
      for (const job of parsed.jobs) add(job);
      if (parsed.rawCompanies < PAGE_SIZE || (pageCount !== null && page >= pageCount)) break;
    }
    if (stopped === 'complete' && page > maxPages && lastRawCompanies >= PAGE_SIZE
        && (pageCount === null || pageCount > maxPages)) {
      stopped = 'cap';
      console.error(`⚠️  wellfound: ${name} — ${label} truncated at max_pages=${maxPages}${pageCount !== null ? ` of ${pageCount} pages` : ''} — raise max_pages on this entry, or narrow the roles and locations`);
    }
    if (stopped !== 'complete') partialReason ??= stopped === 'cap' ? 'page-cap' : stopped;
    if (total !== null && shown < total) {
      for (const c of atLimit) if (!expand.has(c.slug)) expand.set(c.slug, c);
    }
  }

  // Board completeness: read the companies the board showed at its limit.
  const companies = [...expand.values()];
  if (companies.length > maxCompanies) {
    console.error(`⚠️  wellfound: ${name} — ${companies.length} companies show ${HIGHLIGHT_LIMIT} jobs on the board; reading all jobs of the first ${maxCompanies} (raise wellfound.max_companies for more)`);
    partialReason ??= 'company-cap';
  }
  for (const company of companies.slice(0, maxCompanies)) {
    let result;
    try {
      result = await walkCompany(ctx, pace, company.slug, company.name, COMPANY_DEFAULT_MAX_PAGES);
    } catch (err) {
      console.error(`⚠️  wellfound: ${name} — could not read all jobs of ${company.name}: ${errText(err)}`);
      partialReason ??= 'fetch-error';
      continue;
    }
    if (result.stopReason !== 'complete') partialReason ??= result.stopReason === 'cap' ? 'page-cap' : result.stopReason;
    for (const job of result.jobs) add(job);
  }

  if (partialReason) markTruncated(jobs, partialReason, { fetched: jobs.length });
  return jobs;
}

/** One parsed posting → the scanner's job row. */
function normalize(row) {
  const location = row.location || '';
  const wt = row.workplaceType; // parent shape: 'remote' | 'onsite' | undefined
  return {
    id: `wellfound-${row.externalId}`,
    title: row.title,
    company: row.company,
    url: row.url,
    salary: salaryString(row.salary),
    location,
    isRemote: wt === 'remote' || /\bremote\b/i.test(location),
    workplaceType: wt === 'remote' ? 'Remote' : wt === 'onsite' ? 'Onsite' : '',
    relocates: false,
    date: typeof row.postedAt === 'number' ? new Date(row.postedAt).toISOString() : '',
    snippet: '',
    source: 'wellfound',
    ...(row.description ? { description: row.description } : {}),
    ...(row.listingIdentity ? { listingIdentity: row.listingIdentity } : {}),
  };
}

/**
 * Normalize every posting IN PLACE: the result array keeps the canonical
 * `truncated` tag markTruncated set on it (`Array#map` would return a new
 * array and silently drop the partial-read marker).
 * @param {any[]} jobs
 * @returns {object[]}
 */
function normalizeAll(jobs) {
  for (let i = 0; i < jobs.length; i++) jobs[i] = normalize(jobs[i]);
  return jobs;
}

/**
 * Fetch + normalize Wellfound postings.
 *
 * `endpoint` is the board root (`https://wellfound.com`, the `wellfound:`
 * branch) or a company jobs URL; the branch is chosen by the entry shape, as
 * in the parent's detect(). The endpoint is re-validated against the pinned
 * host before any request (SSRF guard).
 *
 * @param {string} endpoint
 * @param {{ fetchImpl?: Function, signal?: AbortSignal, company?: object, sleep?: (ms: number) => Promise<void> }} [opts]
 */
export async function fetchWellfound(endpoint, opts = {}) {
  const { fetchImpl = fetch, signal, company, sleep } = opts;
  assertWellfoundUrl(endpoint);
  // A scan aborted before the first request must fail loud, not report an
  // empty board.
  signal?.throwIfAborted();

  const nap = sleep || ((ms) => delay(ms, signal));
  let requests = 0;
  const pace = async () => {
    if (requests++ > 0) await nap(INTER_REQUEST_DELAY_MS);
  };
  const ctx = { fetchImpl, signal };

  if (isBoardEntry(company)) {
    return normalizeAll(await fetchBoard(company, ctx, pace));
  }
  const slug = companySlugFromUrl(company?.careers_url) ?? companySlugFromUrl(company?.api) ?? companySlugFromUrl(endpoint);
  if (!slug) {
    throw new Error(`wellfound: ${company?.name || 'entry'} needs careers_url https://wellfound.com/company/{slug} (tracked_companies) or a wellfound: block (job_boards)`);
  }
  return normalizeAll(await fetchCompany(company, ctx, slug, pace));
}
