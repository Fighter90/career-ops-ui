// @ts-check
/**
 * Avature source — parses the public, no-auth Avature career-site job list at
 *   GET {origin}/careers/SearchJobs?jobOffset=N
 * (or a tenant's explicit /SearchJobs path). Avature is a per-tenant ATS: every
 * company runs its own `*.avature.net` origin (or a branded custom domain that
 * proxies Avature), so there is no single canonical endpoint — the URL comes
 * from the company entry's `api:` / `careers_url` and is host-pinned to it.
 *
 * Implements the web-ui source
 * contract (rich job objects + `meta` for auto-discovery). The list page is a
 * server-rendered document of `<article class="article article--result">`
 * blocks; each carries an `<a class="link" href=".../JobDetail/...">` title
 * link and a "Posted DD-Mon-YYYY" subtitle. It is parsed in-process with a tiny
 * regex tag extractor (no XML/HTML dependency — the repo ships none).
 *
 * SSRF defence: `assertAvatureUrl` requires HTTPS + an Avature host, and the
 * fetch uses `redirect:'error'`. Off-host JobDetail anchors are dropped by the
 * parser so a hijacked page can't inject an external apply URL.
 *
 * Used by the avature adapter (server/lib/portals/adapters/avature.mjs).
 */
import { fetchText } from '../http-json.mjs';
import { decodeEntities } from '../html-entities.mjs';

// Avature hosts: the shared `*.avature.net` cluster (per-tenant subdomain) and
// the bare apex. Branded custom domains are supported only when the entry pins
// `provider: avature` + an `api:` on the Avature origin (host-pinned there).
export const AVATURE_HOST_RE = /^(?:[a-z0-9][a-z0-9-]*\.)?avature\.net$/i;
const PAGE_SIZE = 6; // Avature serves exactly 6 results per page
const DEFAULT_MAX_PAGES = 50; // ~300 postings; override via entry.max_pages
const MAX_PAGES_CAP = 200;

const MONTHS = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };

export const meta = {
  value: 'avature',
  label: 'Avature',
  region: 'en',
};

/** Defence-in-depth host check on the endpoint built by the adapter. */
export function assertAvatureUrl(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`avature: invalid URL: ${url}`);
  }
  if (parsed.protocol !== 'https:') throw new Error(`avature: URL must use HTTPS: ${url}`);
  if (!AVATURE_HOST_RE.test(parsed.hostname)) {
    throw new Error(`avature: untrusted hostname "${parsed.hostname}" — must match (*.)avature.net`);
  }
  return url;
}

/** Strip tags + collapse whitespace. @param {string} s */
function clean(s) {
  return decodeEntities(s.replace(/<[^>]*(>?)/g, (tag, close) => (close ? ' ' : tag))).replace(/\s+/g, ' ').trim();
}

// "Posted 02-May-2026" → ISO date `YYYY-MM-DD` (UTC). '' when absent/unparseable.
/** @param {string} block */
function parsePostedIso(block) {
  const m = block.match(/Posted\s+(\d{1,2})-([A-Za-z]{3})-(\d{4})/);
  if (!m) return '';
  const mon = MONTHS[m[2].toLowerCase()];
  if (mon === undefined) return '';
  const ms = Date.UTC(Number(m[3]), mon, Number(m[1]));
  return Number.isNaN(ms) ? '' : new Date(ms).toISOString().slice(0, 10);
}

// Best-effort location: some tenants tag it with a list-item-location span or a
// map-marker glyph; most render none, so this returns ''.
/** @param {string} block */
function parseLocation(block) {
  const m =
    block.match(/list-item-location[^>]*>([\s\S]*?)<\/span>/i) ||
    block.match(/class="[^"]*\blocation\b[^"]*"[^>]*>([\s\S]*?)<\/(?:span|div|li)>/i) ||
    block.match(/glyphicon-map-marker[\s\S]{0,80}?>([^<]{2,60})</i) ||
    block.match(/icon-address[^>]*><\/span>([^<]{2,80})</i);
  return m ? clean(m[1]) : '';
}

// Tenants vary the result class: Synopsys uses `article--result`, Siemens
// appends a position index (`article--result 1`). Accept any suffix.
// careers.avature.net renders `article--jobs` cards instead (parent, 2026-09-28).
// Deloitte USI drops the leading `article` class entirely:
// `<article class="article--result ">` (parent #6593).
const ARTICLE_RE_SOURCE = '<article class="(?:article )?article--(?:result|jobs)\\b[^"]*"[\\s\\S]*?<\\/article>';

/**
 * Count the RAW result articles on a page (pre-filter). Pagination must stop
 * on this RAW length, not on the post-filter row count: a single dropped card
 * (missing title / bad link) on a full page would otherwise end the walk one
 * page early. Exported for tests.
 * @param {string} html
 */
export function countAvatureArticles(html) {
  if (typeof html !== 'string') return 0;
  const re = new RegExp(ARTICLE_RE_SOURCE, 'g'); // fresh lastIndex per call
  let n = 0;
  while (re.exec(html) !== null) n += 1;
  return n;
}

/**
 * Parse an Avature SearchJobs list page into web-ui job objects. Exported for
 * tests. Rows without a title or a JobDetail URL are dropped; a JobDetail
 * anchor that resolves off the tenant origin is dropped (anti-injection).
 *
 * @param {string} html raw page body
 * @param {{ origin: string, fallbackCompany?: string }} ctx
 *   `origin` is the validated tenant origin (e.g. `https://acme.avature.net`);
 *   relative hrefs resolve against it and off-origin absolute hrefs are dropped.
 */
export function parseAvature(html, ctx = /** @type {any} */ ({})) {
  if (typeof html !== 'string') return [];
  const origin = typeof ctx.origin === 'string' ? ctx.origin : '';
  const company = (typeof ctx.fallbackCompany === 'string' && ctx.fallbackCompany.trim())
    ? ctx.fallbackCompany.trim()
    : '';
  let originHost = '';
  try {
    originHost = origin ? new URL(origin).hostname.toLowerCase() : '';
  } catch { /* origin unusable → all absolute urls treated as off-host */ }

  const out = [];
  const re = new RegExp(ARTICLE_RE_SOURCE, 'g');  let a;
  while ((a = re.exec(html)) !== null) {
    const block = a[0];
    // JobDetail path may or may not sit under /careers/ (branded tenants vary),
    // so anchor on JobDetail itself rather than a fixed prefix. Prefer the
    // `class="link"` title anchor (most tenants); fall back to any JobDetail
    // anchor for tenants (e.g. Rohde & Schwarz) whose title link carries no
    // class. Links are path-style `/JobDetail/<slug>/<id>` or query-style
    // `/JobDetail?jobId=<id>` (e.g. Macquarie, parent #6477). Share/mailto
    // buttons url-encode the path (%2FJobDetail%2F / %3F) so they never match
    // and can't be mistaken for the title. An `article--jobs` card's
    // class="link" anchor is a "View more" button, so its h3 header title
    // anchor is tried first.
    const urlM =
      block.match(/article__header__text__title[^>]*>\s*<a[^>]*href="([^"]*\/JobDetail[/?][^"]+)"[^>]*>([\s\S]*?)<\/a>/) ||
      block.match(/<a[^>]*class="link"[^>]*href="([^"]*\/JobDetail[/?][^"]+)"[^>]*>([\s\S]*?)<\/a>/) ||
      block.match(/<a[^>]*href="([^"]*\/JobDetail[/?][^"]+)"[^>]*>([\s\S]*?)<\/a>/);
    if (!urlM) continue;
    const title = clean(urlM[2]);
    if (!title) continue;

    let url = decodeEntities(urlM[1]);
    if (!/^https?:\/\//i.test(url)) {
      if (!origin) continue; // no base to resolve a relative href against
      // new URL resolves root-relative, path-relative and protocol-relative
      // (//host/...) hrefs the way a browser would; string concatenation would
      // turn the protocol-relative form into origin + "//host/...". A href it
      // cannot resolve is dropped rather than emitted as a broken URL
      // (parent #6477).
      try {
        url = new URL(url, origin).href;
      } catch {
        continue;
      }
      // A href with its own scheme (javascript:, data:, mailto:) is absolute,
      // so new URL keeps it as it is: only http(s) is a job link. Defence in
      // depth over the origin-host check below, which would drop these
      // anyway (a scheme'd URL has no hostname) — but only http(s) may
      // proceed to it (parent #6971).
      if (!/^https?:\/\//i.test(url)) continue;
    }
    {
      // `url` is absolute here (it started http(s) or resolved above) — keep
      // it only if it lands on the tenant origin.
      let host = '';
      try {
        host = new URL(url).hostname.toLowerCase();
      } catch {
        continue;
      }
      if (!originHost || host !== originHost) continue;
    }

    const idM = url.match(/\/JobDetail\/[^/]*\/(\d+)/) || url.match(/\/JobDetail\?(?:[^#]*&)?jobId=(\d+)/i);
    out.push({
      id: `avature-${idM ? idM[1] : url}`,
      title,
      company,
      url,
      salary: '',
      location: parseLocation(block),
      isRemote: false,
      workplaceType: '',
      relocates: false,
      date: parsePostedIso(block),
      snippet: '',
      source: 'avature',
    });
  }
  return out;
}

// The pagination key we control. Stripped out of any facet query string on the
// entry, so a stray same-named facet can never collide with (or silently
// overwrite) our own offset.
const OFFSET_PARAM = 'jobOffset';

/** Resolve the origin + SearchJobs URL from a host-pinned endpoint. */
function resolveSearch(endpoint) {
  const u = new URL(endpoint); // already asserted by fetchAvature
  // Honour an explicit SearchJobs path (branded tenants may prefix a locale,
  // e.g. /en_US/searchjobs/SearchJobs); otherwise default to the classic path.
  const searchPath = /\/SearchJobs\b/i.test(u.pathname)
    ? u.pathname.replace(/\/+$/, '')
    : '/careers/SearchJobs';
  // Carry over the facet/filter params the entry pinned (Avature's search UI
  // generates opaque ones — `?42386=[812132]` is a country filter). Dropping
  // them walked the tenant's entire global board instead of the narrowed one
  // the operator configured: more pages, more requests, and postings they had
  // deliberately filtered out.
  const facets = new URLSearchParams(u.search);
  for (const key of [...facets.keys()]) {
    if (key.toLowerCase() === OFFSET_PARAM.toLowerCase()) facets.delete(key);
  }
  return { origin: u.origin, searchUrl: `${u.origin}${searchPath}`, facets };
}

/**
 * The URL for one page: the entry's facets plus our own offset, which is
 * applied last so it always wins.
 * @param {string} searchUrl @param {URLSearchParams} facets @param {number} offset
 */
function pageUrl(searchUrl, facets, offset) {
  const qs = new URLSearchParams(facets);
  qs.set(OFFSET_PARAM, String(offset));
  return `${searchUrl}?${qs.toString()}`;
}

/** Resolve the page cap: a positive integer `max_pages` on the entry, capped. */
function resolveMaxPages(company) {
  const v = company && company.max_pages;
  if (Number.isInteger(v) && v > 0) return Math.min(v, MAX_PAGES_CAP);
  return DEFAULT_MAX_PAGES;
}

/**
 * Fetch + normalize an Avature tenant's SearchJobs list (paginated by jobOffset
 * in steps of 6). Stops on an empty page (no result cards), a repeated page
 * (rows parsed but all already seen — offset ignored / looped), a RAW-short
 * page, or the page cap. A full page whose rows the parser dropped (non-http
 * scheme, no title) still advanced, so the walk goes on. A page-1 failure
 * throws; a later-page failure keeps the collected partials and logs.
 *
 * @param {string} endpoint host-pinned Avature URL (from buildEndpoint)
 * @param {{ fetchImpl?: Function, signal?: AbortSignal, company?: object }} [opts]
 */
export async function fetchAvature(endpoint, opts = {}) {
  const { fetchImpl = fetch, signal, company = {} } = opts;
  assertAvatureUrl(endpoint);
  const { origin, searchUrl, facets } = resolveSearch(endpoint);
  const maxPages = resolveMaxPages(company);
  const fallbackCompany = (company && typeof company.name === 'string') ? company.name : '';

  const out = [];
  const seen = new Set();
  for (let page = 0; page < maxPages; page += 1) {
    let rows;
    let raw;
    try {
      const html = await fetchText(fetchImpl, pageUrl(searchUrl, facets, page * PAGE_SIZE), {
        signal,
        redirect: 'error',
        headers: { accept: 'text/html' },
      });
      rows = parseAvature(html, { origin, fallbackCompany });
      raw = countAvatureArticles(html);
    } catch (err) {
      if (page === 0) throw err;
      console.error(`  ⚠ avature: page ${page + 1} failed (${err.message}) — keeping the ${out.length} jobs collected so far`);
      break;
    }
    // A page is stalled when it has no cards (empty) or every parsed row was
    // already seen (the offset repeated a page). Zero fresh rows alone is
    // not enough: a page of cards whose links the parser dropped (non-http
    // scheme, no title) still advanced, so the walk goes on (parent #6971).
    if (raw === 0) break; // truly empty page

    let fresh = 0;
    for (const row of rows) {
      if (seen.has(row.id)) continue;
      seen.add(row.id);
      fresh += 1;
      out.push(row);
    }
    // Stop only on a repeated page (rows parsed, all already seen). A page
    // of cards whose links were all dropped still advanced — the walk
    // continues and the RAW-short check below ends the real board.
    if (fresh === 0 && rows.length > 0) break; // offset ignored / looped
    // RAW page length — one unparseable card on a full page must not end the
    // walk (the old FILTERED-vs-PAGE_SIZE test stopped it a page early).
    if (raw < PAGE_SIZE) break; // last page
  }
  return out;
}
