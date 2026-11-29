// @ts-check
/**
 * Avature source — parses the public, no-auth Avature career-site job list at
 *   GET {origin}/careers/SearchJobs?jobOffset=N
 * (or a tenant's own list path — see resolveSearch). Avature is a per-tenant
 * ATS: every company runs its own `*.avature.net` origin (or a branded custom
 * domain that proxies Avature), so there is no single canonical endpoint — the
 * URL comes from the company entry's `api:` / `careers_url` and is host-pinned
 * to it.
 *
 * Some tenants serve no SearchJobs at all and list postings on per-country
 * opening pages (e.g. `/en_US/careers/JobOpeningsSpain`), whose rows are
 * `<div class="article article--result">` rather than `<article>`. Such a URL is
 * honoured as the list path: rewriting it to `/careers/SearchJobs` (which those
 * tenants do not serve) read the whole board as empty. A div row carries no
 * `</article>`, so it ends at its own matching `</div>` (nested divs counted)
 * and never takes in the page footer.
 *
 * Implements the web-ui source
 * contract (rich job objects + `meta` for auto-discovery). The list page is a
 * server-rendered document of result cards; each carries a title link to a
 * `JobDetail` URL and usually a "Posted DD-Mon-YYYY" subtitle. It is parsed
 * in-process with a tiny regex tag extractor (no XML/HTML dependency — the repo
 * ships none).
 *
 * A page with no rows is read as an empty board or as the end of the walk, so
 * it must be an Avature listing page first: a challenge, login or error page
 * served with HTTP 200 carries no rows either and would otherwise read as "no
 * open roles". Every real listing page — its no-results page included — carries
 * the `list-controls` toolbar, matched as a class attribute outside comments and
 * <script>/<style> blocks (a page that only names the class in its code is not
 * one). A row-less page without it throws.
 *
 * Pages are read through the shared retrying text helper. A transient failure
 * that outlasts the retries on a page past the first keeps the pages already
 * read and marks the board partial (`fetch-error`); a first-page failure, a
 * status the server sent other than 429/5xx, a non-listing page and a
 * deterministic transport failure (a spent timeout, a refused redirect, a
 * refused address) throw. A walk the `max_pages` budget stops on a FULL page is
 * marked partial (`page-cap`) too — a short page inside the budget is the real
 * end of the board.
 *
 * SSRF defence: `assertAvatureUrl` requires HTTPS + an Avature host, and the
 * fetch uses `redirect:'error'`. Off-host JobDetail anchors are dropped by the
 * parser so a hijacked page can't inject an external apply URL.
 *
 * Used by the avature adapter (server/lib/portals/adapters/avature.mjs).
 */
import { fetchTextWithRetry, spentRequestTimeout, REDIRECT_REFUSAL_CAUSE_MESSAGE } from '../http-json.mjs';
import { decodeEntities } from '../html-entities.mjs';
import { markTruncated } from '../board-truncation.mjs';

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

// The result-list toolbar (`<div class="list-controls ...">`, sort and
// pagination), rendered on every Avature listing page including one whose only
// card says "No jobs found". Matched as a class token in an attribute.
const LISTING_PAGE_RE = /\sclass\s*=\s*(?:"[^"]*?|'[^']*?)(?<![\w-])list-controls(?![\w-])/i;

/**
 * Every `</kind\s*>` (a closing tag may carry whitespace before its `>`) in
 * document order, as start/end offsets. Matched on the text itself, not on a
 * lower-cased copy: lower-casing can change the length, and every offset after
 * it would then point one character too far.
 * @param {string} text @param {string} kind
 * @returns {Array<{start: number, end: number}>}
 */
function closerSpans(text, kind) {
  const spans = [];
  for (const m of text.matchAll(new RegExp(`</${kind}\\s*>`, 'gi'))) {
    const start = /** @type {number} */ (m.index);
    spans.push({ start, end: start + m[0].length });
  }
  return spans;
}

/** The first span starting at or after `pos`, by binary search. */
function firstAtOrAfter(spans, pos) {
  let lo = 0;
  let hi = spans.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (spans[mid].start < pos) lo = mid + 1;
    else hi = mid;
  }
  return spans[lo];
}

/**
 * Drop HTML comments and complete <script>/<style> blocks in linear time, so a
 * `list-controls` class NAMED in code or a comment never reads as the toolbar.
 * Stands in for the parent's `stripHtmlComments` + `replaceScriptStyleBlocks`
 * (neither is exported by web-ui's html-to-text.mjs) and gives their result: a
 * block runs from a `<script`/`<style` prefix to the first closer of its kind,
 * whitespace allowed before the closer's `>`.
 * indexOf and pre-collected closer spans rather than a lazy regex: every
 * unmatched opener of a `…[\s\S]*?…` form rescans the rest of the page.
 * @param {string} text
 * @returns {string}
 */
function stripCodeAndComments(text) {
  let uncommented = '';
  let from = 0;
  for (;;) {
    const start = text.indexOf('<!--', from);
    if (start < 0) break;
    const end = text.indexOf('-->', start + 4);
    if (end < 0) break; // unterminated: left in place, as the parent's stripHtmlComments leaves it (still scanned below)
    uncommented += `${text.slice(from, start)} `;
    from = end + 3;
  }
  const markup = from === 0 ? text : uncommented + text.slice(from);

  const closers = { script: closerSpans(markup, 'script'), style: closerSpans(markup, 'style') };
  // No word boundary after the name, as in the parent: a tag whose name merely
  // starts with "script" / "style" opens a block too, up to the next closer.
  const opener = /<(script|style)/gi;
  let out = '';
  let pos = 0;
  let gt = -2; // -2 = not scanned yet, -1 = no `>` left in the text
  for (let m = opener.exec(markup); m; m = opener.exec(markup)) {
    const afterName = m.index + m[0].length;
    if (gt === -2 || (gt !== -1 && gt < afterName)) gt = markup.indexOf('>', afterName);
    if (gt === -1) break;
    const close = firstAtOrAfter(closers[m[1].toLowerCase()], gt + 1);
    if (!close) {
      opener.lastIndex = m.index + 1; // no block opens here, as the regex would
      continue;
    }
    out += `${markup.slice(pos, m.index)} `;
    pos = close.end;
    opener.lastIndex = close.end;
  }
  return pos === 0 ? markup : out + markup.slice(pos);
}

/**
 * Whether a fetched page is an Avature listing page (see the file header).
 * @param {unknown} html
 */
function isListingPage(html) {
  return LISTING_PAGE_RE.test(stripCodeAndComments(String(html ?? '')));
}

/** Strip tags + collapse whitespace, decoded afterwards (linear tag matcher). @param {string} s */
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

/**
 * Posting id of an absolute JobDetail URL: `/JobDetail/<slug>/<id>` or
 * `/JobDetail/<id>`, read from the PATH only, or `?jobId=<id>` from the QUERY
 * only — so an id inside another parameter (`returnUrl=/JobDetail/123`) is
 * never taken. The old regexes read the whole URL string, so such a parameter
 * handed the walk duplicate/foreign ids for `seen` and the row id.
 * @param {string} url
 * @returns {string|null}
 */
function postingId(url) {
  let u;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  const pathM = u.pathname.match(/\/JobDetail\/[^/]*\/(\d+)/) || u.pathname.match(/\/JobDetail\/(\d+)\/?$/);
  if (pathM) return pathM[1];
  const q = u.searchParams.get('jobId');
  return /\/JobDetail\/?$/.test(u.pathname) && q && /^\d+$/.test(q) ? q : null;
}

// Best-effort location: some tenants tag it with a list-item-location span
// (preferred), an opening page's subtitle--location span, or a map-marker
// glyph; most render none, so this returns ''.
/** @param {string} block */
function parseLocation(block) {
  const m =
    block.match(/list-item-location[^>]*>([\s\S]*?)<\/span>/i) ||
    block.match(/subtitle--location[^>]*>([\s\S]*?)<\/span>/i) ||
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
// Enel's opening pages use `<div class="article article--result">` rows with no
// closing `</article>` (parent #7339).
const CARD_START = /<(article|div) class="(?:article )?article--(?:result|jobs)\b[^"]*"/g;

/**
 * Index just past the `</div>` that closes a div card whose class attribute
 * ends at `from`, counting nested `<div>` / `</div>` tags; null when the markup
 * never closes it.
 * @param {string} text @param {number} from @returns {number | null}
 */
function divCardEnd(text, from) {
  const tag = /<div(?![A-Za-z0-9_-])|<[/]div[^>]*>/gi;
  tag.lastIndex = from;
  let depth = 1;
  for (let m = tag.exec(text); m; m = tag.exec(text)) {
    depth += m[0][1] === '/' ? -1 : 1;
    if (depth === 0) return m.index + m[0].length;
  }
  return null;
}

/**
 * Split a page into its result cards. An `<article>` card ends at its own
 * `</article>` (or the next card / the end of the page when it never closes); a
 * `<div>` card ends at its own matching `</div>`, so the LAST row of an opening
 * page does not swallow the footer's links.
 * @param {string} htmlText @returns {string[]}
 */
function splitCards(htmlText) {
  const text = String(htmlText ?? '');
  const starts = [...text.matchAll(CARD_START)];
  return starts.map((m, i) => {
    const end = i + 1 < starts.length ? starts[i + 1].index : text.length;
    if (m[1] !== 'article') {
      const own = divCardEnd(text, m.index + m[0].length);
      return text.slice(m.index, Math.min(end, own ?? end));
    }
    const block = text.slice(m.index, end);
    const close = block.indexOf('</article>');
    return close === -1 ? block : block.slice(0, close + '</article>'.length);
  });
}

/**
 * Count the RAW result cards on a page (pre-filter). Pagination must stop on
 * this RAW length, not on the post-filter row count: a single dropped card
 * (missing title / bad link) on a full page would otherwise end the walk one
 * page early. Exported for tests.
 * @param {string} html
 */
export function countAvatureArticles(html) {
  if (typeof html !== 'string') return 0;
  return splitCards(html).length;
}

/**
 * Parse an Avature list page into web-ui job objects. Exported for tests. Rows
 * without a title or a JobDetail URL are dropped; a JobDetail anchor that
 * resolves off the tenant origin is dropped (anti-injection).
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
  for (const block of splitCards(html)) {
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

    const id = postingId(url);
    out.push({
      id: `avature-${id ?? url}`,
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

/** Resolve the origin + list URL from a host-pinned endpoint. */
function resolveSearch(endpoint) {
  const u = new URL(endpoint); // already asserted by fetchAvature
  // Honour an explicit list path: a SearchJobs path (branded tenants may prefix
  // a locale, e.g. /en_US/searchjobs/SearchJobs), or a per-country opening page
  // (/careers/JobOpeningsSpain — the only listing some tenants have). Anything
  // else defaults to the classic path.
  const searchPath = /\/(?:SearchJobs\b|JobOpenings[^/]*\/?$)/i.test(u.pathname)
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

/**
 * Resolve the page cap: `max_pages` on the entry, as a whole number of pages
 * (a fractional value like 2.5 is 2 pages, never the 50-page default), at
 * least one, capped at MAX_PAGES_CAP.
 * @param {{ max_pages?: unknown } | null | undefined} company
 */
function resolveMaxPages(company) {
  const v = company && /** @type {any} */ (company).max_pages;
  if (Number.isFinite(v) && Number(v) > 0) {
    return Math.min(Math.max(1, Math.floor(Number(v))), MAX_PAGES_CAP);
  }
  return DEFAULT_MAX_PAGES;
}

/**
 * Whether a page fetch that outlasted its retries is worth keeping the
 * collected pages for — the parent's rule (`isRetryableError`). A status the
 * server actually sent decides first and ALONE: 429 and any 5xx are transient,
 * every other status is not, and the message is never consulted for it —
 * `fetchText` words an HTTP failure `HTTP <status> (<url>)`, and a tenant URL
 * may well contain a word the shared classifier reads as a network error. A
 * transport failure (no status) is transient unless it is deterministic: a
 * request that already spent its whole timeout, a refused redirect
 * (`redirect:'error'` meeting a 3xx), a body refused for exceeding the size
 * cap (the same response would be refused again) or the SSRF guard refusing a
 * non-public address. Those throw, as the retry helper refused to retry them.
 * @param {unknown} err
 */
function isTolerablePageError(err) {
  const anyErr = /** @type {any} */ (err);
  if (!anyErr || anyErr.notListingPage) return false;
  if (anyErr.status === 429) return true;
  if (typeof anyErr.status === 'number' && anyErr.status >= 500) return true;
  if (anyErr.status !== undefined) return false;
  if (spentRequestTimeout(err)) return false;
  if (err instanceof TypeError && anyErr.cause?.message === REDIRECT_REFUSAL_CAUSE_MESSAGE) return false;
  if (anyErr.code === 'response_too_large') return false;
  return anyErr.code !== 'ECAREEROPS_BLOCKED_ADDRESS';
}

/**
 * Fetch + normalize an Avature tenant's list (paginated by jobOffset in steps
 * of 6). Stops on an empty page (no result cards), a repeated page (rows parsed
 * but all already seen — offset ignored / looped), a RAW-short page, or the
 * page cap. A full page whose rows the parser dropped (non-http scheme, no
 * title) still advanced, so the walk goes on.
 *
 * Exhaustion policy: a fetch that still fails transiently on a page past the
 * first keeps the pages collected and marks the board partial (`fetch-error`);
 * a first-page failure, a status other than 429/5xx, a deterministic transport
 * failure (see isTolerablePageError) and a page that is not an Avature listing
 * page throw, so a challenge/login/error page never reads as an empty board. A
 * full page cut by the `max_pages` budget marks it `page-cap`.
 *
 * @param {string} endpoint host-pinned Avature URL (from buildEndpoint)
 * @param {{ fetchImpl?: Function, signal?: AbortSignal, company?: object,
 *           retryDelayMs?: number }} [opts]
 *   `retryDelayMs` is a test seam for the retry backoff (the helper's own
 *   default otherwise), like the sibling sources'.
 */
export async function fetchAvature(endpoint, opts = {}) {
  const { fetchImpl = fetch, signal, company = {} } = opts;
  assertAvatureUrl(endpoint);
  const { origin, searchUrl, facets } = resolveSearch(endpoint);
  const maxPages = resolveMaxPages(/** @type {any} */ (company));
  const fallbackCompany = (company && typeof company.name === 'string') ? company.name : '';
  const pageOpts = {
    signal,
    redirect: 'error',
    headers: { accept: 'text/html' },
    ...(Number.isFinite(opts.retryDelayMs) ? { retryDelayMs: opts.retryDelayMs } : {}),
  };

  const out = [];
  const seen = new Set();
  let fetchError = null;
  let capped = false;

  const getPage = async (page) => {
    const url = pageUrl(searchUrl, facets, page * PAGE_SIZE);
    const html = await fetchTextWithRetry(fetchImpl, url, pageOpts);
    const rows = parseAvature(html, { origin, fallbackCompany });
    // Rows prove a listing page; without any, the page must still be one (see
    // the file header) or it is a challenge / login / error page.
    if (rows.length === 0 && !isListingPage(html)) {
      throw Object.assign(
        new Error(`avature: ${url} does not look like an Avature listing page (a challenge, login or error page?)`),
        { notListingPage: true },
      );
    }
    return { rows, raw: countAvatureArticles(html) };
  };

  for (let page = 0; page < maxPages; page += 1) {
    let result;
    try {
      result = await getPage(page);
    } catch (err) {
      if (page === 0 || !isTolerablePageError(err)) throw err;
      fetchError = err;
      break;
    }
    // A page is stalled when it has no cards (empty) or every parsed row was
    // already seen (the offset repeated a page). Zero fresh rows alone is
    // not enough: a page of cards whose links the parser dropped (non-http
    // scheme, no title) still advanced, so the walk goes on (parent #6971).
    if (result.raw === 0) break; // truly empty page

    let fresh = 0;
    for (const row of result.rows) {
      if (seen.has(row.id)) continue;
      seen.add(row.id);
      fresh += 1;
      out.push(row);
    }
    // Stop only on a repeated page (rows parsed, all already seen). A page
    // of cards whose links were all dropped still advanced — the walk
    // continues and the RAW-short check below ends the real board.
    if (fresh === 0 && result.rows.length > 0) break; // offset ignored / looped
    // RAW page length — one unparseable card on a full page must not end the
    // walk (the old FILTERED-vs-PAGE_SIZE test stopped it a page early).
    if (result.raw < PAGE_SIZE) break; // last page
    // A FULL page with the budget spent is a cut board, not the end of one.
    if (page === maxPages - 1) capped = true;
  }

  if (fetchError) {
    console.error(`  ⚠ avature: stopped after a fetch error (${fetchError.message}) — keeping the ${out.length} jobs collected so far`);
    markTruncated(out, 'fetch-error', { fetched: out.length });
  } else if (capped) {
    const advice = maxPages < MAX_PAGES_CAP
      ? 'raise max_pages on this entry for more'
      : `the hard ceiling of ${MAX_PAGES_CAP} pages was reached`;
    console.error(`  ⚠ avature: truncated at max_pages=${maxPages} (${out.length} jobs): ${advice}`);
    markTruncated(out, 'page-cap', { fetched: out.length });
  }
  return out;
}
