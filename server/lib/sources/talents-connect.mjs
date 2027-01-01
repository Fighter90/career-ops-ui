// @ts-check
/**
 * Talents Connect (JobShop) source (CAR-318 — port of parent career-ops
 * PR #7811, providers/talents-connect.mjs) — the job shop Talents Connect
 * hosts for each employer ("powered by Talents Connect"). Single-company,
 * under `tracked_companies:`, EXPLICIT-PIN ONLY.
 *
 * Every tenant serves its job shop on its own domain (`karriere.example.de`,
 * `jobs.example-career.de`), so there is no vendor host to detect: an entry
 * names the provider explicitly (`provider: talents-connect`) and points
 * `careers_url` (or `api:`) at the shop. A site can run one shop per language
 * under a path prefix (`/`, `/en/`, `/de-at/`), each with its own shop id, key
 * and posting URLs; the entry's URL picks the shop by its first path segment
 * when that segment is a locale. A second language shop is a second entry —
 * no field names a posting's language, so the versions cannot be linked.
 *
 *   tracked_companies:
 *     - name: ExampleCo
 *       provider: talents-connect
 *       careers_url: https://karriere.example.com/
 *       enabled: true
 *     # optional:
 *     #   max_pages: 20   # pages walked (default 20, hard cap 200)
 *
 * The shop's search page is a Nuxt app. Its `__NUXT_DATA__` payload carries the
 * headers the page's own script sends to the search API, and a search key
 * scoped to the shop's active postings that expires about an hour after the
 * page was rendered — so the page is read on every run, then the API is paged:
 *
 *   GET  https://{site}{/locale}/search        (falls back to {/locale}/ on 404)
 *        → __NUXT_DATA__: queryHeaders {tenantId, jobShopId, acceptLanguage},
 *          and the key under `typesenseApiKey-{jobShopId}`
 *   POST https://api.my-job-shop.com/api/typesense/multi_search
 *        headers X-Tenant-Id, X-JobShop-Id, X-Typesense-Api-Key
 *        body {"searches":[{"collection":"offers","q":"*","per_page":250,
 *              "page":N,"include_fields":"…"}]}
 *        → {results: [{found, hits: [{document}]}]}, or {results: [{code, error}]}
 *
 * The request names the fields it reads (`include_fields`): a document also
 * carries contact persons, with names, e-mail addresses and phone numbers,
 * which a scan has no use for.
 *
 * Row mapping (web-ui contract). `url` is the posting link the site itself
 * uses, on the site's own host (`/jobs/{slug}/{id}`, or
 * `/offer-redirect/?offerApiId=…`, which the site answers with a 301), taken
 * as given, never rebuilt; a row whose link is not https on the shop's host is
 * dropped. `location[]` / `country[]` are parallel lists. `external_id` is the
 * employer's requisition number, `create_date_timestamp` (seconds) the posting
 * date, and `offer_uuid` the posting's identity for `listingIdentity`.
 * `work_mode` / `location_types` were empty on every tenant read, so no remote
 * marker is derived; `employmentType` has no web-ui row field and is not
 * carried.
 *
 * SSRF: the first request goes to the USER-CONFIGURED host, so `resolveShop`
 * refuses anything that can never be a public careers site (non-https, IP
 * literals, localhost / .local / .internal, single-label names) — the sitemap
 * guard — and every request keeps `redirect: 'error'` through the shared
 * guarded transport (http-json.mjs, whose DNS/IP guard runs on the real
 * network path). The API host is a fixed literal.
 *
 * Pagination: PAGE_SIZE (Typesense's own maximum) rows per request,
 * DEFAULT_MAX_PAGES unless the entry sets `max_pages` (capped at
 * MAX_PAGES_CAP). A short page, or reaching `found`, ends the walk. A walk
 * stopped by the page cap or by a failed later page marks the returned array
 * (`jobs.truncated`) and says so, so the scan reports the board `partial`.
 *
 * Used by the talents-connect adapter
 * (server/lib/portals/adapters/talents-connect.mjs).
 */
import { fetchJsonWithRetry, fetchTextWithRetry, delay, BROWSER_LIKE_USER_AGENT } from '../http-json.mjs';
import { requireContainer, requireArray } from './_shape.mjs';
import { decodeEntities } from '../html-entities.mjs';
import { htmlToText, DESCRIPTION_CAP } from '../html-to-text.mjs';
import { markTruncated } from '../board-truncation.mjs';

export const meta = {
  value: 'talents-connect',
  label: 'Talents Connect (JobShop)',
  region: 'en',
};

/** The vendor's search API — a fixed literal; nothing here is user-supplied. */
export const API_URL = 'https://api.my-job-shop.com/api/typesense/multi_search';
/** Typesense's own per-request maximum. */
export const PAGE_SIZE = 250;
const DEFAULT_MAX_PAGES = 20; // 5000 postings; the largest tenant read had 349
const MAX_PAGES_CAP = 200;
const INTER_PAGE_DELAY_MS = 250;
const LOCALE_SEGMENT_RE = /^[a-z]{2}(?:-[a-z]{2,4})?$/i;
const TENANT_RE = /^[a-z0-9](?:[a-z0-9_-]{0,62}[a-z0-9])?$/i;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const KEY_RE = /^[A-Za-z0-9+/]{40,4096}={0,2}$/;
const ACCEPT_LANGUAGE_RE = /^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8})?$/;
const TEXT_FIELDS = ['introduction', 'description', 'expectation', 'offering', 'benefits', 'additional', 'about'];
const INCLUDE_FIELDS = [
  'title', 'url', 'offer_uuid', 'location', 'country', 'external_id',
  'create_date_timestamp', 'schema_values', ...TEXT_FIELDS,
].join(',');

/**
 * A job shop lives on the employer's own public domain. This is the sitemap
 * guard (sources/sitemap.mjs::resolveSitemapUrl): no single-label name, no IP
 * literal in any spelling, no localhost / internal suffix. Private resolved
 * addresses remain the shared transport's DNS guard's job — this refuses the
 * obvious ones before any request, without DNS.
 * @param {unknown} host - lowercased hostname
 * @returns {boolean}
 */
export function isPublicShopHost(host) {
  if (typeof host !== 'string' || !host || host.startsWith('[') || host.includes(':')) return false;
  if (!host.includes('.')) return false;
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(host)) return false;
  if (host === 'localhost' || host === 'localhost.localdomain') return false;
  if (host.endsWith('.local') || host.endsWith('.internal')) return false;
  return true;
}

/**
 * The shop for an entry: the site origin, rebuilt from the hostname alone, and
 * the locale prefix when the URL's first path segment is a locale. The rest of
 * the path, the query, the port and the fragment are dropped.
 * @param {unknown} raw
 * @returns {{origin: string, prefix: string} | null}
 */
export function resolveShop(raw) {
  if (typeof raw !== 'string' || !raw) return null;
  let u;
  try {
    u = new URL(raw);
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' || !u.hostname) return null;
  const host = u.hostname.toLowerCase().replace(/\.$/, '');
  if (!isPublicShopHost(host)) return null;
  const first = u.pathname.split('/').filter(Boolean)[0] || '';
  const prefix = LOCALE_SEGMENT_RE.test(first) ? `/${first.toLowerCase()}` : '';
  return { origin: `https://${host}`, prefix };
}

/**
 * The shop the entry configures: the first of `api` / `careers_url` that
 * resolves to a public https shop.
 * @param {any} entry
 * @returns {{origin: string, prefix: string} | null}
 */
function shopForEntry(entry) {
  for (const raw of [entry?.api, entry?.careers_url]) {
    const shop = resolveShop(raw);
    if (shop) return shop;
  }
  return null;
}

/**
 * A value in a Nuxt (devalue) payload: an index into the payload array, which
 * may point at a `["Reactive", index]`-style wrapper.
 * @param {unknown[]} arr
 * @param {unknown} ref
 * @returns {unknown}
 */
function deref(arr, ref) {
  let value = ref;
  for (let depth = 0; depth < 4; depth++) {
    if (!Number.isInteger(value) || /** @type {number} */ (value) < 0 || /** @type {number} */ (value) >= arr.length) return undefined;
    value = arr[/** @type {number} */ (value)];
    if (Array.isArray(value) && value.length === 2 && typeof value[0] === 'string' && /Reactive|Ref$/.test(value[0])) {
      value = value[1];
      continue;
    }
    return value;
  }
  return undefined;
}

/**
 * Read the API headers and the search key from a job shop page.
 * @param {string} html
 * @returns {{tenantId: string, jobShopId: string, apiKey: string, acceptLanguage?: string}}
 */
export function parseShopPage(html) {
  const text = typeof html === 'string' ? html : '';
  const m = text.match(/<script\b[^>]*\bid="__NUXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) throw new Error('talents-connect: no __NUXT_DATA__ payload on the page (not a JobShop page?)');
  let arr;
  try {
    arr = JSON.parse(m[1]);
  } catch {
    throw new Error('talents-connect: __NUXT_DATA__ payload is not valid JSON');
  }
  if (!Array.isArray(arr)) throw new Error('talents-connect: __NUXT_DATA__ payload is not an array');
  const objects = arr.filter((v) => v && typeof v === 'object' && !Array.isArray(v));
  const headers = objects.find((o) => 'tenantId' in o && 'jobShopId' in o);
  if (!headers) throw new Error('talents-connect: no tenantId / jobShopId in the page payload');
  const tenantId = deref(arr, headers.tenantId);
  const jobShopId = deref(arr, headers.jobShopId);
  if (typeof tenantId !== 'string' || !TENANT_RE.test(tenantId)) throw new Error('talents-connect: tenant id on the page has an unexpected format');
  if (typeof jobShopId !== 'string' || !UUID_RE.test(jobShopId)) throw new Error('talents-connect: job shop id on the page has an unexpected format');
  const keyName = `typesenseApiKey-${jobShopId}`;
  let apiKey;
  for (const o of objects) {
    if (!(keyName in o)) continue;
    const v = deref(arr, o[keyName]);
    if (typeof v === 'string' && KEY_RE.test(v)) {
      apiKey = v;
      break;
    }
  }
  if (!apiKey) throw new Error('talents-connect: no search key for the job shop in the page payload');
  /** @type {{tenantId: string, jobShopId: string, apiKey: string, acceptLanguage?: string}} */
  const out = { tenantId, jobShopId, apiKey };
  const lang = deref(arr, headers.acceptLanguage);
  if (typeof lang === 'string' && ACCEPT_LANGUAGE_RE.test(lang)) out.acceptLanguage = lang;
  return out;
}

/** @param {unknown} s */
function clean(s) {
  return typeof s === 'string' ? decodeEntities(s).replace(/\s+/g, ' ').trim() : '';
}

/** @param {unknown} v */
function stringList(v) {
  return Array.isArray(v) ? v.map(clean) : [];
}

/**
 * "City, Country" per place when the two lists pair up, otherwise the places
 * and then the countries.
 * @param {unknown} cities
 * @param {unknown} countries
 * @returns {{location: string, locations: string[]}}
 */
export function buildLocation(cities, countries) {
  const c = stringList(cities);
  const k = stringList(countries);
  const unique = (/** @type {string[]} */ list) => [...new Set(list.filter(Boolean))];
  const locations = unique(c);
  let parts;
  if (c.length && c.length === k.length) {
    parts = unique(c.map((city, i) => [city, k[i]].filter(Boolean).join(', ')));
  } else {
    parts = [...locations, ...unique(k)];
  }
  return { location: parts.join(' / '), locations };
}

/** @param {Record<string, any>} doc */
function descriptionOf(doc) {
  const parts = [];
  for (const field of TEXT_FIELDS) {
    const v = doc[field];
    const html = Array.isArray(v) ? v.filter((x) => typeof x === 'string').join('\n') : v;
    const body = htmlToText(html, { cap: Infinity });
    if (body) parts.push(body);
  }
  const text = parts.join(' ').slice(0, DESCRIPTION_CAP).trim();
  return text || undefined;
}

// ABSENT BEATS WRONG (parent _ids.mjs semantics): a string or a number,
// trimmed; an empty one is no id at all.
/** @param {unknown} raw @returns {string | undefined} */
function coerceId(raw) {
  if (typeof raw !== 'string' && typeof raw !== 'number') return undefined;
  const s = String(raw).trim();
  return s === '' ? undefined : s;
}

/**
 * The posting link, accepted only as https on the shop's own host.
 * @param {unknown} raw
 * @param {string} origin
 */
function postingUrl(raw, origin) {
  if (typeof raw !== 'string' || !raw) return null;
  let u;
  try {
    u = new URL(raw);
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' || `https://${u.hostname.toLowerCase()}` !== origin || u.port) return null;
  u.hash = '';
  return u.href;
}

/** @param {unknown} v */
function isIdentityPart(v) {
  return typeof v === 'string' && v !== '' && v === v.trim() && !/[\u0000-\u001f\u007f]/.test(v);
}

/**
 * Normalize one page of the multi_search response into web-ui scanner rows.
 * A 200 that no longer speaks the envelope THROWS (phase-2 rule: never a
 * silent healthy-but-empty board; a live-but-empty board is `hits: []`).
 * Exported for tests.
 *
 * @param {any} json
 * @param {{origin: string, company: string, tenantId: string, jobShopId: string}} opts
 * @returns {{jobs: any[], rawCount: number, total: number | undefined}}
 */
export function parseSearchResponse(json, { origin, company, tenantId, jobShopId }) {
  requireContainer(json, 'talents-connect multi_search', 'results');
  const result = Array.isArray(json.results) ? json.results[0] : undefined;
  if (result && typeof result === 'object' && typeof result.error === 'string') {
    const e = /** @type {any} */ (new Error(`talents-connect: search refused (${result.code ?? 'no code'}): ${result.error}`));
    if (Number.isInteger(result.code)) e.status = result.code;
    throw e;
  }
  const rows = requireArray(result && typeof result === 'object' ? result.hits : undefined, 'talents-connect results[0].hits');
  const total = result && Number.isInteger(result.found) && result.found >= 0 ? result.found : undefined;
  const board = `${tenantId}/${jobShopId}`;
  const jobs = [];
  for (const hit of rows) {
    const doc = hit && typeof hit === 'object' ? hit.document : null;
    if (!doc || typeof doc !== 'object') continue;
    const title = clean(doc.title);
    const url = postingUrl(doc.url, origin);
    if (!title || !url) continue;
    const { location } = buildLocation(doc.location, doc.country);
    const ts = doc.create_date_timestamp;
    const postedAt = Number.isFinite(ts) && ts > 0 ? ts * 1000 : undefined;
    const description = descriptionOf(doc);
    const requisitionId = coerceId(doc.external_id);
    const postingId = isIdentityPart(doc.offer_uuid) ? doc.offer_uuid : undefined;
    /** @type {Record<string, any>} */
    const job = {
      id: `talents-connect-${postingId || url}`,
      title,
      company,
      url,
      salary: '',
      location,
      isRemote: false,
      workplaceType: '',
      relocates: false,
      date: postedAt !== undefined ? new Date(postedAt).toISOString() : '',
      snippet: description || '',
      ...(description ? { description } : {}),
      ...(requisitionId ? { requisitionId } : {}),
      ...(postingId
        ? { listingIdentity: { ats_provider: 'talents-connect', board_slug: board, posting_id: postingId } }
        : {}),
      source: 'talents-connect',
    };
    jobs.push(job);
  }
  return { jobs, rawCount: rows.length, total };
}

/**
 * Positive integer `max_pages` on the entry, capped; else the default.
 * @param {any} entry
 */
export function resolveMaxPages(entry) {
  const v = entry?.max_pages;
  if (Number.isInteger(v) && v > 0) return Math.min(v, MAX_PAGES_CAP);
  return DEFAULT_MAX_PAGES;
}

/**
 * Fetch + normalize one Talents Connect JobShop. Port of the parent's
 * `fetch(entry, ctx)` onto the web-ui source contract
 * (`fetchTalentsConnect(endpoint, opts)` — the shop base from the adapter's
 * buildEndpoint, the portals entry threaded as `opts.company`, the run's
 * fetchImpl/signal in `opts`).
 *
 * The shop page is read on every run (its search key expires about an hour
 * after the page was rendered), then the API is paged. A failed first page
 * fails the target; a failed later page keeps the pages already read and
 * marks the board `fetch-error`.
 *
 * @param {string} endpoint the shop base URL from buildEndpoint (re-resolved
 *   from the entry, which is what actually configures the walk)
 * @param {{ fetchImpl?: Function, signal?: AbortSignal, company?: any }} [opts]
 * @returns {Promise<Array<object>>} normalized web-ui job rows
 */
export async function fetchTalentsConnect(endpoint, opts = {}) {
  const { fetchImpl = fetch, signal, company = {} } = opts;
  const shop = shopForEntry(company);
  if (!shop) throw new Error(`talents-connect: no https job shop URL for ${company?.name}`);
  // Defence in depth: an endpoint handed in must still resolve to a public
  // https shop (buildEndpoint already returns null otherwise).
  if (typeof endpoint === 'string' && endpoint && !resolveShop(endpoint)) {
    throw new Error(`talents-connect: endpoint is not a public https job shop URL: ${endpoint}`);
  }

  const pageOpts = {
    redirect: /** @type {const} */ ('error'),
    headers: { accept: 'text/html', 'User-Agent': BROWSER_LIKE_USER_AGENT },
    ...(signal ? { signal } : {}),
  };
  let html;
  try {
    html = await fetchTextWithRetry(fetchImpl, `${shop.origin}${shop.prefix}/search`, pageOpts);
  } catch (err) {
    // A shop without /search serves its home page instead; only a 404 falls back.
    if (/** @type {any} */ (err)?.status !== 404) throw err;
    html = await fetchTextWithRetry(fetchImpl, `${shop.origin}${shop.prefix}/`, pageOpts);
  }

  const { tenantId, jobShopId, apiKey, acceptLanguage } = parseShopPage(html);
  /** @type {Record<string, string>} */
  const headers = {
    accept: 'application/json',
    'content-type': 'application/json',
    'x-tenant-id': tenantId,
    'x-jobshop-id': jobShopId,
    'x-typesense-api-key': apiKey,
  };
  if (acceptLanguage) headers['accept-language'] = acceptLanguage;

  const maxPages = resolveMaxPages(company);
  const parseOpts = { origin: shop.origin, company: company?.name || '', tenantId, jobShopId };

  const jobs = [];
  const seen = new Set();
  /** @type {'complete'|'cap'|'fetch-error'} */
  let stopReason = 'complete';
  let lastRaw = 0;
  let total;
  let page = 0;
  for (; page < maxPages; page++) {
    if (page > 0) await delay(INTER_PAGE_DELAY_MS, signal);
    const body = JSON.stringify({
      searches: [{ collection: 'offers', q: '*', per_page: PAGE_SIZE, page: page + 1, include_fields: INCLUDE_FIELDS }],
    });
    let parsed;
    try {
      const json = await fetchJsonWithRetry(fetchImpl, API_URL, {
        method: 'POST', body, redirect: 'error', headers, ...(signal ? { signal } : {}),
      });
      parsed = parseSearchResponse(json, parseOpts);
    } catch (err) {
      if (page === 0) throw err;
      console.error(`⚠️  talents-connect: page ${page + 1} failed for ${company?.name} — keeping ${jobs.length} postings from earlier pages (${/** @type {any} */ (err)?.message})`);
      stopReason = 'fetch-error';
      break;
    }
    // The latest `found` decides the stop: postings added during the walk are still read.
    if (parsed.total !== undefined) total = parsed.total;
    lastRaw = parsed.rawCount;
    for (const job of parsed.jobs) {
      if (seen.has(job.url)) continue;
      seen.add(job.url);
      jobs.push(job);
    }
    if (parsed.rawCount < PAGE_SIZE) break;
    if (total !== undefined && (page + 1) * PAGE_SIZE >= total) break;
  }
  if (stopReason === 'complete' && page >= maxPages && lastRaw >= PAGE_SIZE && (total === undefined || maxPages * PAGE_SIZE < total)) {
    stopReason = 'cap';
  }
  if (stopReason === 'cap') {
    console.error(`⚠️  talents-connect: stopped at ${maxPages} pages for ${company?.name}${total !== undefined ? ` (${total} postings listed)` : ''} — raise max_pages on this entry`);
  }
  // A partly read board says so in the return value, so the scan logs it
  // `partial` instead of `reachable` (lib/board-truncation.mjs).
  if (stopReason !== 'complete') {
    markTruncated(jobs, stopReason === 'cap' ? 'page-cap' : 'fetch-error', { fetched: jobs.length, ...(total !== undefined ? { total } : {}) });
  }
  return jobs;
}
