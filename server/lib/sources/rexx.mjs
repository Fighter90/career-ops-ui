// @ts-check
/**
 * rexx Systems source (CAR-270 — port of parent career-ops PR #6946,
 * providers/rexx.mjs) — the server-rendered job portal ("Jobportal") that
 * rexx systems' recruiting suite hosts for each customer. Single-company:
 * one entry per employer, under `tracked_companies:`.
 *
 * A rexx portal runs on the employer's own branded host (jobs.<employer>.com,
 * karriere.<employer>.de, sometimes under a path such as /stellenmarkt/) that
 * is a CNAME onto rexx's cloud; the vendor tenant host behind it does not
 * serve the portal itself. So there is no URL pattern to auto-detect: the
 * adapter matches ONLY an explicit `provider: rexx` with `careers_url`
 * pointed at the job list page. Nothing else is required.
 *
 *   tracked_companies:
 *     - name: ExampleCo
 *       careers_url: https://jobs.exampleco.com/stellenangebote.html
 *       provider: rexx
 *       enabled: true
 *     # optional:
 *     #   max_pages: 30   # pages walked (default 30, hard cap 200)
 *
 * A bare host, or a path ending in "/", reads `stellenangebote.html` there
 * (the list page every portal probed serves). Query string, fragment, port
 * and credentials on the configured URL are discarded.
 *
 * The list page renders one card per posting, server-side:
 *
 *   <div id="joboffers">
 *     <article class="joboffer_container" ...>        (older skins: <div>)
 *       <div class="joboffer_title_text joboffer_box">
 *         <a href="https://jobs.exampleco.com/{Slug}-de-j{ID}.html">{Title}</a>
 *       ...
 *       <span class="job_standort">{City}</span>      (newer skins)
 *       <div class="joboffer_informations joboffer_box">{City, City}</div>
 *                                                      (older skins: plain-text
 *                                                       columns, location last)
 *
 * and pages with `?start={offset}`. The page size is the portal's own setting
 * (10, 42 and 100 observed), so the walk advances by the number of cards the
 * page actually carried and ends on an empty or short page. Newer skins also
 * state the total (`data-all-count` on #joboffer_table_container). It is
 * reported in warnings and truncation markers, but never ends the walk and
 * never proves a board complete; a "load more" button on those skins is a
 * script over the same `?start=` list, which answers without it.
 *
 * Dates: the cards carry none. Most portals advertise an Atom feed in the
 * page head (<link rel="alternate" type="application/atom+xml">, served by
 * rss_generator-rss0.php) whose <entry><updated> equals the posting's
 * JSON-LD datePosted on the detail page (checked live). When the list page
 * links one on the portal's own host, it is read once per scan, after the
 * walk, and its dates are joined onto the cards by job id. The feed carries
 * no location, which is why the list page and not the feed is the inventory.
 * A portal without a feed, or a failed feed read, yields undated postings.
 * A health probe (opts.maxPages) skips the feed.
 *
 * Not supported: an employer site that renders rexx postings client-side in
 * its own CMS (observed: a TYPO3 site loading a rexx.js widget) has no
 * server-rendered list; point careers_url at the rexx portal host instead,
 * if the employer runs one.
 *
 * SSRF: the host is the customer's own branded domain, so no vendor host
 * allowlist can be built (same shape as sources/phenom.mjs). Every request
 * passes `redirect: 'error'` through the shared guarded transport
 * (http-json.mjs, whose DNS/IP guard runs on the real network path), the
 * configured URL must be https on a public named host, every rebuilt request
 * URL is re-checked by assertRexxUrl, and the feed URL — read out of the
 * fetched page — must be an https URL on the same host (and default port)
 * as the list before it is ever requested.
 *
 * Used by the rexx adapter (server/lib/portals/adapters/rexx.mjs).
 */
import { fetchTextWithRetry, delay } from '../http-json.mjs';
import { decodeEntities } from '../html-entities.mjs';
import { stripHtmlComments } from '../html-to-text.mjs';
import { markTruncated } from '../board-truncation.mjs';

export const meta = {
  value: 'rexx',
  label: 'Rexx Systems',
  region: 'en',
};

const DEFAULT_LIST_PAGE = 'stellenangebote.html';

// Smallest page size observed is 10, so 30 pages covers 300+ postings on the
// most finely paged portal; the largest probed portal (278 postings, 100 per
// page) needs 3.
const DEFAULT_MAX_PAGES = 30;
const MAX_PAGES_CAP = 200;
const INTER_PAGE_DELAY_MS = 250;

const CARD_START_RE = /<(?:article|div)\b[^>]*\bclass=["'][^"']*\bjoboffer_container\b[^"']*["'][^>]*>/gi;
const ANCHOR_RE = /<a\b[^>]*\bhref=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
// A rexx posting page path: "...-j{ID}.html" (tested on the URL's pathname,
// so a query string such as ?agid=7 does not get in the way).
const DETAIL_PATH_RE = /-j(\d+)\.html$/i;
// Listing signal for the empty-vs-broken split: posting-shaped hrefs.
const DETAIL_HREF_SIGNAL_RE = /href=["'][^"']*-j\d+\.html/i;
const JOBOFFERS_CONTAINER_RE = /\bid=["']joboffers["']/i;
const STANDORT_RE = /<span\b[^>]*\bclass=["'][^"']*\bjob_standort\b[^"']*["'][^>]*>([\s\S]*?)<\/span>/i;
const INFO_BOX_RE = /<div\b[^>]*\bclass=["'][^"']*\bjoboffer_informations\b[^"']*["'][^>]*>([^<]*)<\/div>/gi;
const ALL_COUNT_RE = /\bdata-all-count=["'](\d+)["']/i;
const LINK_TAG_RE = /<link\b[^>]*>/gi;

// A German-language portal's own wording for remote work, over title and
// location — the shared row-shape contract (personio's REMOTE_RE) needs a
// verdict for every row.
const REMOTE_RE = /remote|homeoffice|home\s*office|ortsunabh|deutschlandweit|bundesweit/i;

/**
 * Text of one markup fragment: comments and tags replaced by spaces, entities
 * decoded, whitespace collapsed. Mirrors the parent's visibleText
 * (providers/_html-to-text.mjs), with the tag strip looped to a fixed point
 * (the personio idiom) so a removal that reveals another tag cannot leave a
 * `<`-fragment behind.
 *
 * Both strips are linear (parent #7384). Comments go through
 * stripHtmlComments: the lazy `<!--[\s\S]*?-->` rescanned the rest of the
 * card from every `<!--` with no `-->`. A tag is replaced only when it closed,
 * so a run of `<` with no `>` is consumed once and handed back instead of being
 * rescanned to the end of the fragment from every `<`; the loop still ends on
 * the first pass that changes nothing, as before.
 * @param {unknown} fragment
 */
function visibleText(fragment) {
  let s = stripHtmlComments(String(fragment ?? ''));
  let prev;
  do {
    prev = s;
    s = s.replace(/<[^>]*(>?)/g, (tag, close) => (close ? ' ' : tag));
  } while (s !== prev);
  return decodeEntities(s).replace(/\s+/g, ' ').trim();
}

/**
 * Defence-in-depth host check on EVERY request URL this source fetches.
 * A rexx portal is a public https site on the employer's named domain; the
 * check is the one providers/successfactors.mjs applies to branded RMK
 * domains (via {@link isPublicNamedHost}): no single-label name, no IP
 * literal in any spelling, no localhost/internal-style suffix. Private
 * resolved addresses remain the shared transport guard's job; this refuses
 * the obvious ones before any request, without DNS.
 * @param {string} url
 */
export function assertRexxUrl(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`rexx: invalid URL: ${url}`);
  }
  if (parsed.protocol !== 'https:') throw new Error(`rexx: URL must use HTTPS: ${url}`);
  const host = parsed.hostname.toLowerCase();
  if (!isPublicNamedHost(host)) {
    throw new Error(`rexx: untrusted hostname "${parsed.hostname}" — not a public named host`);
  }
  return url;
}

/**
 * Resolve the job list URL from the entry. Only the hostname and the path are
 * kept; the origin is rebuilt as https://{hostname}, so a port, credentials,
 * query string or fragment on the configured URL never reach a request.
 *
 * @param {any} entry - The portals.yml company entry (opts.company).
 * @returns {{ host: string, listUrl: string } | null}
 */
export function resolveListUrl(entry) {
  const raw = entry?.api || entry?.careers_url;
  if (typeof raw !== 'string' || !raw.trim()) return null;
  let u;
  try {
    u = new URL(raw.trim());
  } catch {
    return null;
  }
  if (u.protocol !== 'https:') return null;
  const host = u.hostname.toLowerCase().replace(/\.$/, '');
  if (!isPublicNamedHost(host)) return null;
  let path = u.pathname || '/';
  if (path.endsWith('/')) path += DEFAULT_LIST_PAGE;
  return { host, listUrl: `https://${host}${path}` };
}

/**
 * A rexx portal is a public https site on the employer's named domain.
 * Branded hosts cannot be allowlisted — see {@link assertRexxUrl}.
 * @param {string} host - lowercased, trailing dot removed
 */
export function isPublicNamedHost(host) {
  if (!host || !host.includes('.') || host.startsWith('[')) return false; // single-label or IPv6 literal
  if (/^\d+(?:\.\d+){0,3}$/.test(host) || /^0x[0-9a-f]+$/i.test(host)) return false; // IPv4 in any spelling
  if (/(^|\.)(localhost|local|internal|localdomain|home\.arpa|lan)$/.test(host)) return false;
  return true;
}

/** Page URL for a 0-based posting offset, re-checked by the host gate. */
function pageUrl(listUrl, start) {
  const url = start > 0 ? `${listUrl}?start=${start}` : listUrl;
  return assertRexxUrl(url);
}

/** Positive integer `max_pages` on the entry, capped; else the default. */
export function resolveMaxPages(entry) {
  const v = entry?.max_pages;
  if (Number.isInteger(v) && v > 0) return Math.min(v, MAX_PAGES_CAP);
  return DEFAULT_MAX_PAGES;
}

// NaN-safe: `Date.parse(s) || undefined` would also drop a valid epoch 0.
/** @param {string | undefined} value */
// NaN-safe Date.parse → epoch ms (undefined when unparseable; epoch 0 kept).
/** @param {string | undefined} value */
export function toEpochMs(value) {
  if (!value) return undefined;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? undefined : parsed;
}

/**
 * Resolve a scraped href against the page and keep it only when it is an
 * https posting page on the portal's own host. Returns { id, url } or null.
 * The id comes out of an existing URL's pathname (-j{digits}.html), so no URL
 * is ever BUILT from scraped data here — hence no URL-encoding helper.
 * @param {string} rawHref @param {string} baseUrl @param {string} host
 */
function postingLink(rawHref, baseUrl, host) {
  let u;
  try {
    u = new URL(decodeEntities(rawHref).trim(), baseUrl);
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' || u.hostname.toLowerCase() !== host) return null;
  const m = u.pathname.match(DETAIL_PATH_RE);
  if (!m) return null;
  u.hash = '';
  return { id: m[1], url: u.href };
}

/**
 * Parse one list page.
 *
 * `rawCount` is the number of cards the SOURCE rendered (the pagination step
 * and short-page test read it), `rows` the cards that parsed into a posting.
 * `hasContainer` / `hasDetailLinks` feed the empty-vs-broken decision.
 *
 * @param {string} html @param {string} baseUrl @param {string} host
 */
export function parseListPage(html, baseUrl, host) {
  const text = typeof html === 'string' ? html : '';
  const starts = [...text.matchAll(CARD_START_RE)].map((m) => /** @type {number} */ (m.index));
  const rows = [];
  for (let i = 0; i < starts.length; i++) {
    const card = text.slice(starts[i], i + 1 < starts.length ? starts[i + 1] : undefined);
    let link = null;
    let title = '';
    for (const a of card.matchAll(ANCHOR_RE)) {
      link = postingLink(a[1], baseUrl, host);
      if (link) {
        title = visibleText(a[2]);
        break;
      }
    }
    if (!link || !title) continue;

    let location = '';
    const standort = card.match(STANDORT_RE);
    if (standort) location = visibleText(standort[1]);
    if (!location) {
      // Older skins: plain-text information columns, the location last.
      const boxes = [...card.matchAll(INFO_BOX_RE)].map((m) => visibleText(m[1])).filter(Boolean);
      if (boxes.length) location = boxes[boxes.length - 1];
    }
    rows.push({ id: link.id, url: link.url, title, location });
  }
  const allCount = text.match(ALL_COUNT_RE);
  return {
    rows,
    rawCount: starts.length,
    total: allCount ? Number(allCount[1]) : null,
    hasContainer: JOBOFFERS_CONTAINER_RE.test(text),
    hasDetailLinks: DETAIL_HREF_SIGNAL_RE.test(text),
  };
}

/**
 * First-page sanity (the page-1 shape guard of this source): a page that
 * carries postings but parsed to none is a markup change, and a page with
 * neither cards nor the #joboffers container is not a rexx list page at all.
 * Both throw; a container with no cards and no posting links is an empty
 * board.
 * @param {ReturnType<typeof parseListPage>} page @param {string} url
 */
export function assertListPage(page, url) {
  if (page.rows.length > 0) return;
  if (page.hasDetailLinks || page.rawCount > 0) {
    throw new Error(`rexx: ${url} contains job postings but none could be parsed — the list markup changed`);
  }
  if (!page.hasContainer) {
    throw new Error(`rexx: ${url} is not a rexx job list (no #joboffers container) — check careers_url`);
  }
}

/**
 * The Atom/RSS feed the list page advertises, when it is an https URL on the
 * portal's own host and default port (the list URL is rebuilt without a port,
 * so the feed must match that origin). Anything else is ignored and never
 * fetched.
 * @param {string} html @param {string} baseUrl @param {string} host
 * @returns {string | null}
 */
export function findFeedUrl(html, baseUrl, host) {
  for (const m of String(html ?? '').matchAll(LINK_TAG_RE)) {
    const tag = m[0];
    if (!/\brel=["']alternate["']/i.test(tag)) continue;
    if (!/\btype=["']application\/(?:atom|rss)\+xml["']/i.test(tag)) continue;
    const href = tag.match(/\bhref=["']([^"']+)["']/i);
    if (!href) continue;
    let u;
    try {
      u = new URL(decodeEntities(href[1]).trim(), baseUrl);
    } catch {
      continue;
    }
    if (u.protocol !== 'https:' || u.hostname.toLowerCase() !== host || u.port !== '') continue;
    u.hash = '';
    return u.href;
  }
  return null;
}

/**
 * Map rexx job id → posting date from the portal's Atom feed (<entry> with
 * <link href> and <updated>/<published>); RSS 2.0 <item> with <link> and
 * <pubDate> is read the same way. The first of an entry's links that is a
 * posting link counts (an Atom rel="self" link before it is skipped), and
 * <updated> wins over <published> whatever their order, because <updated> is
 * the value that matches the detail page's datePosted. Entries without a
 * posting link or a parseable date are skipped.
 * @param {string} xml @param {string} baseUrl @param {string} host
 * @returns {Map<string, number>}
 */
export function parseFeedDates(xml, baseUrl, host) {
  const dates = new Map();
  const text = typeof xml === 'string' ? xml : '';
  const blocks = text.match(/<(entry|item)\b[^>]*>[\s\S]*?<\/\1>/gi) || [];
  for (const block of blocks) {
    const candidates = [
      ...[...block.matchAll(/<link\b[^>]*\bhref=["']([^"']+)["']/gi)].map((m) => m[1]),
      ...[...block.matchAll(/<link\b[^>]*>([^<]+)<\/link>/gi)].map((m) => m[1]),
    ];
    let link = null;
    for (const href of candidates) {
      link = postingLink(href, baseUrl, host);
      if (link) break;
    }
    if (!link) continue;
    const dateText = (tag) => block.match(new RegExp(`<${tag}\\b[^>]*>([^<]+)</${tag}>`, 'i'))?.[1].trim();
    const postedAt = toEpochMs(dateText('updated') ?? dateText('published') ?? dateText('pubDate'));
    if (postedAt === undefined || dates.has(link.id)) continue;
    dates.set(link.id, postedAt);
  }
  return dates;
}

/**
 * Fetch + normalize one rexx portal's postings. Port of the parent's
 * `fetch(entry, ctx)` walk onto the web-ui source contract
 * (`fetchRexx(apiUrl, opts)` — apiUrl from the adapter's buildEndpoint, the
 * portals entry threaded as opts.company, the run's fetchImpl/signal in
 * opts).
 *
 * The walk pages the list with `?start=`, advancing by the number of cards
 * the page actually carried, and ends on an empty or short page; dedup is by
 * job id. A later-page transport failure keeps the pages already read (marked
 * `fetch-error`); the first page failing throws so the scan records a dead
 * board instead of "live but empty". Posting dates come from the advertised
 * same-host feed, read once after the walk (skipped under a probe) and joined
 * by job id — a failed feed read keeps the postings undated.
 *
 * @param {string} apiUrl the resolved list URL (from buildEndpoint); the
 *   entry's own careers_url is what actually configures the walk and must be
 *   usable even when apiUrl is supplied
 * @param {{ fetchImpl?: Function, signal?: AbortSignal, company?: object,
 *   maxPages?: number }} [opts]
 */
export async function fetchRexx(apiUrl, opts = {}) {
  const { fetchImpl = fetch, signal, company = {} } = opts;
  if (typeof apiUrl === 'string' && apiUrl) assertRexxUrl(apiUrl);
  const entry = company ?? {};
  const cfg = resolveListUrl(entry);
  if (!cfg) {
    throw new Error(`rexx: ${entry?.name ?? 'entry'} needs an https careers_url pointing at the rexx job list page`);
  }

  const entryMaxPages = resolveMaxPages(entry);
  // A health probe sets opts.maxPages (1): one list request, no feed read,
  // and a transport rejection propagates unwrapped.
  const probing = Number.isInteger(opts.maxPages) && opts.maxPages > 0;
  const pagesToFetch = probing ? Math.min(entryMaxPages, opts.maxPages) : entryMaxPages;

  /** @type {Array<{ row: any, id: string, date?: number }>} */
  const collected = [];
  const seen = new Set();
  let feedUrl = null;
  let pageSize = 0;
  let total = null;
  let offset = 0;
  // Why the walk stopped; drives both the warning and the truncation marker.
  /** @type {'complete' | 'cap' | 'probe-cap' | 'fetch-error' | 'repeat-page'} */
  let stopReason = 'complete';
  let walkEnded = false;

  for (let page = 0; page < pagesToFetch; page++) {
    if (page > 0) await delay(INTER_PAGE_DELAY_MS, signal);
    const url = pageUrl(cfg.listUrl, offset);
    let html;
    try {
      html = await fetchTextWithRetry(fetchImpl, url, {
        signal,
        redirect: 'error',
        headers: { accept: 'text/html' },
      });
    } catch (err) {
      // The first page, or any page while probing, propagates unwrapped. A
      // later page in a real scan keeps what was read and says so.
      if (page === 0 || probing) throw err;
      console.error(`⚠️  rexx: ${entry.name} stopped at page ${page + 1} (${collected.length} jobs kept): ${err.message}`);
      stopReason = 'fetch-error';
      walkEnded = true;
      break;
    }

    const parsed = parseListPage(html, url, cfg.host);
    if (page === 0) {
      assertListPage(parsed, url);
      feedUrl = findFeedUrl(html, url, cfg.host);
      pageSize = parsed.rawCount;
    }
    if (total === null) total = parsed.total;

    let fresh = 0;
    for (const row of parsed.rows) {
      if (seen.has(row.id)) continue;
      seen.add(row.id);
      fresh++;
      collected.push({ row, id: row.id });
    }
    offset += parsed.rawCount;

    // Natural end, judged on the cards the SOURCE rendered: an empty or
    // short page. The stated total never ends the walk on its own.
    if (parsed.rawCount === 0 || parsed.rawCount < pageSize) {
      walkEnded = true;
      break;
    }
    // A full page that brought nothing new: the portal ignored ?start=.
    // Stop, since another request would repeat it, but this is not a
    // natural end. When the portal states more postings than were read,
    // the board is marked incomplete.
    if (fresh === 0) {
      walkEnded = true;
      if (total !== null && total > collected.length) stopReason = 'repeat-page';
      break;
    }
  }

  // Out of page budget with the last page full: truncated. Only an empty
  // or short page proves the end; a stated total that the boundary page
  // reaches is not proof, because the count can be wrong.
  if (!walkEnded) {
    stopReason = probing && pagesToFetch < entryMaxPages ? 'probe-cap' : 'cap';
  }
  if (stopReason === 'cap') {
    console.error(`⚠️  rexx: ${entry.name} truncated at max_pages=${entryMaxPages} (${collected.length}${total !== null ? ` of ${total}` : ''} jobs) — raise max_pages on this entry for more`);
  } else if (stopReason === 'repeat-page') {
    console.error(`⚠️  rexx: ${entry.name} repeated a page at ?start=${offset - pageSize} (${collected.length} of ${total} jobs read) — the portal may not page this list`);
  }

  // Posting dates from the advertised feed: one request, real scans only.
  /** @type {Map<string, number>} */
  let dates = new Map();
  if (feedUrl && !probing && collected.length > 0) {
    try {
      await delay(INTER_PAGE_DELAY_MS, signal);
      const xml = await fetchTextWithRetry(fetchImpl, assertRexxUrl(feedUrl), {
        signal,
        redirect: 'error',
        headers: { accept: 'application/atom+xml, application/rss+xml, application/xml;q=0.9' },
      });
      dates = parseFeedDates(xml, feedUrl, cfg.host);
    } catch (err) {
      console.error(`⚠️  rexx: ${entry.name} feed unreadable, postings kept without dates: ${err.message}`);
    }
  }

  const jobs = collected.map(({ row, id }) => {
    const isRemote = REMOTE_RE.test(row.title) || REMOTE_RE.test(row.location);
    return {
      id: `rexx-${id}`,
      title: row.title,
      company: entry.name || '',
      url: row.url,
      salary: '',
      location: row.location,
      isRemote,
      workplaceType: isRemote ? 'Remote' : 'Onsite',
      relocates: false,
      date: dates.has(id) ? new Date(dates.get(id)).toISOString() : '',
      snippet: '',
      source: 'rexx',
    };
  });

  if (stopReason === 'cap') {
    markTruncated(jobs, 'page-cap', total !== null ? { fetched: jobs.length, total } : { fetched: jobs.length });
  } else if (stopReason === 'fetch-error') {
    markTruncated(jobs, 'fetch-error', { fetched: jobs.length });
  } else if (stopReason === 'repeat-page') {
    markTruncated(jobs, 'repeat-page', { fetched: jobs.length, total: /** @type {number} */ (total) });
  }
  return jobs;
}
