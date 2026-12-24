// @ts-check
/**
 * Jobindex source (CAR-315 — port of parent career-ops #7768,
 * providers/jobindex.mjs) — jobindex.dk, a Danish job board.
 *
 * There is no public JSON API: every search page has an RSS twin at
 * `/jobsoegning.rss` that takes the same query parameters (`q`, `subid`,
 * `geoareaid`, `jobage`, `lang`, …). This source keeps the search URL's query,
 * drops any `page`, and reads the RSS twin. Search URLs that put their filters
 * in the PATH (`/jobsoegning/it/storkoebenhavn`) have no RSS twin (measured:
 * 404), so they are refused with a message saying so.
 *
 * Wire it in with a Jobindex search URL, copied from the browser after setting
 * the search on the site (or the bare host for the whole board):
 *
 *   tracked_companies:
 *     - name: Jobindex — Python
 *       careers_url: https://www.jobindex.dk/jobsoegning?q=python
 *       provider: jobindex       # optional; the URL alone auto-detects
 *       max_pages: 25            # optional
 *       enabled: true
 *
 * FEED SHAPE (measured 2026-11-23). 20 items per page, `page=N` walks the
 * results, a short page ends them. The feed lists ads placed on Jobindex first
 * (card class `PaidJob`), then postings Jobindex collects from employers'
 * career sites and other boards (card class `jix_robotjob`). Only the ads
 * PLACED on Jobindex are this source's own listings; the collected ones are
 * cross-source aggregation and are left out (and counted for the empty-vs-
 * broken decision).
 *
 * `<title>` is "<job title>, <employer>"; the employer is left out when
 * Jobindex does not know it. `<description>` holds an entity-escaped HTML card:
 * the job title in `<h4>`, the area in `.jix_robotjob--area`, the employer's
 * logo with the employer name as ALT, and a short teaser. The teaser is not
 * the job description, so it is never returned as `description`. The area is
 * free text ("København og mulighed for hjemmearbejde": a place plus a work
 * model), so it becomes `location` as given and is not split.
 * Every non-ASCII character in the feed is an entity, and the card HTML is
 * entity-escaped once more inside the XML — both are decoded.
 *
 * The XML envelope IS the shape guard for this source (the shared
 * `sources/_shape.mjs` helpers check parsed JSON): a body without an
 * `<rss><channel>` envelope, a page cut mid-item, or a page whose items none
 * parse THROWS instead of reading as an empty board.
 *
 * Used by the jobindex adapter (server/lib/portals/adapters/jobindex.mjs).
 */
import { fetchTextWithRetry, BROWSER_LIKE_USER_AGENT, delay } from '../http-json.mjs';
import { decodeEntities } from '../html-entities.mjs';
import { markTruncated } from '../board-truncation.mjs';

export const meta = {
  value: 'jobindex',
  label: 'Jobindex',
  region: 'en',
};

const ORIGIN = 'https://www.jobindex.dk';
const FEED_PATH = '/jobsoegning.rss';
const ALLOWED_HOSTS = new Set(['www.jobindex.dk', 'jobindex.dk']);
// The bare host ('/') reads the whole board, like an empty search; max_pages
// caps it, with the usual warning.
const SEARCH_PATHS = new Set(['/', '/jobsoegning', '/jobsoegning/', '/jobsoegning.rss']);

/** Measured page size; a shorter page is the last one. */
const PAGE_SIZE = 20;

/** 500 postings by default; a search wider than that is cut with a warning. */
const DEFAULT_MAX_PAGES = 25;

/** Hard ceiling on a configured `max_pages`. */
const MAX_PAGES_CAP = 250;

/** No Crawl-delay is stated; the usual spacing between pages. */
const INTER_PAGE_DELAY_MS = 250;

const ITEM_RE = /<item\b[^>]*>[\s\S]*?<\/item>/gi;

// Danish and English spellings of "remote work" — the feed has no work-model
// field, so the row verdict comes from the title and the free-text area.
const REMOTE_RE = /remote|hjemmearbejde|hjemme\s*arbejde|work\s*from\s*home/i;

// Same-length filler over CDATA and comments, so text inside them is never
// read as an <item> tag and positions stay aligned with the real feed (as in
// germantechjobs.mjs).
function maskCdataAndComments(str) {
  // The alternation rescanned to the end of the feed from every opener with no
  // closer, so a comment-heavy body was quadratic. Each closer is looked for
  // once (a closer that is absent is absent after every later opener too) and
  // every match is overwritten with same-length filler, as the regex did.
  const src = String(str);
  const out = [];
  let from = 0;
  let cursor = 0;
  let cdataCloser = true;
  let commentCloser = true;
  for (let i = src.indexOf('<', cursor); i !== -1; i = src.indexOf('<', cursor)) {
    let closer = '';
    if (cdataCloser && src.startsWith('<![CDATA[', i)) closer = ']]>';
    else if (commentCloser && src.startsWith('<!--', i)) closer = '-->';
    if (!closer) { cursor = i + 1; continue; }
    const end = src.indexOf(closer, i + 4);
    if (end === -1) {
      if (closer === ']]>') cdataCloser = false; else commentCloser = false;
      cursor = i + 1;
      continue;
    }
    const stop = end + closer.length;
    out.push(src.slice(from, i), '#'.repeat(stop - i));
    from = stop;
    cursor = stop;
  }
  return out.length ? out.join('') + src.slice(from) : src;
}

/**
 * Parse a careers_url into a Jobindex search URL. Throws on anything else.
 * Exported for the adapter's match.
 * @param {unknown} raw
 * @returns {URL}
 */
export function parseSearchUrl(raw) {
  if (typeof raw !== 'string' || !raw.trim()) throw new Error('jobindex: careers_url is required (a Jobindex search URL)');
  let url;
  try {
    url = new URL(raw.trim());
  } catch {
    throw new Error(`jobindex: invalid URL: ${String(raw)}`);
  }
  if (url.protocol !== 'https:') throw new Error(`jobindex: URL must use HTTPS: ${String(raw)}`);
  if (!ALLOWED_HOSTS.has(url.hostname)) {
    throw new Error(`jobindex: untrusted hostname "${url.hostname}" — must be www.jobindex.dk`);
  }
  return url;
}

/**
 * Build the RSS URL for one page from the configured search URL.
 * @param {unknown} careersUrl
 * @param {number} page 1-based
 * @returns {string}
 */
export function buildFeedUrl(careersUrl, page) {
  const search = parseSearchUrl(careersUrl);
  if (!SEARCH_PATHS.has(search.pathname)) {
    throw new Error(
      `jobindex: "${search.pathname}" has no RSS feed. Use a search URL with its filters as query `
      + 'parameters, e.g. https://www.jobindex.dk/jobsoegning?q=python&geoareaid=15182',
    );
  }
  const params = new URLSearchParams(search.search);
  params.delete('page');
  if (page > 1) params.set('page', String(page));
  const query = params.toString();
  return `${ORIGIN}${FEED_PATH}${query ? `?${query}` : ''}`;
}

function tagText(block, tag) {
  const m = block.match(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`, 'i'));
  return m ? m[1] : '';
}

// Strip tags to a fixed point, then drop any stray bracket (the parent's rule).
function stripTags(s) {
  let prev;
  let out = s;
  do {
    prev = out;
    out = out.replace(/<([^>]*)(>?)/g, (tag, body, close) => (close && body ? '' : tag));
  } while (out !== prev);
  return out.replace(/[<>]/g, '');
}

/** Decode, drop zero-width spaces, collapse whitespace. */
function clean(s) {
  return decodeEntities(String(s)).replace(/\u200B/g, '').replace(/\s+/g, ' ').trim();
}

function cleanUrl(value) {
  try {
    const url = new URL(clean(value));
    return url.protocol === 'https:' && ALLOWED_HOSTS.has(url.hostname) ? url.href : '';
  } catch {
    return '';
  }
}

function toEpochMs(value) {
  if (!value) return undefined;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? undefined : parsed;
}

/**
 * Parse one page of the Jobindex RSS feed. Exported for unit tests.
 *
 * Keeps ads placed on Jobindex (`PaidJob` cards); counts postings Jobindex
 * collected elsewhere in `collected`, placed ads that name no employer in
 * `noEmployer`, and items it cannot read (another card kind, or a placed ad
 * with no Jobindex link or title) in `unrecognised`. Those counts exist for
 * the empty-vs-broken decision below — the web-ui scan has no consumer for a
 * per-source stats block, so nothing is attached to the returned rows.
 *
 * Throws when the body is not a complete RSS channel, when its `<item>` tags
 * do not pair up (a page cut short), or when it has items and none is
 * recognised (neither a placed ad nor a collected posting).
 *
 * @param {unknown} xml
 * @returns {{ jobs: {title: string, url: string, company: string, location: string, postedAt?: number}[], rawCount: number, collected: number, noEmployer: number, unrecognised: number }}
 */
export function parseJobindexFeed(xml) {
  const body = String(xml ?? '');
  const masked = maskCdataAndComments(body);
  if (!/<rss\b[\s\S]*<channel\b[\s\S]*<\/channel>/i.test(masked)) {
    throw new Error(`jobindex: unexpected response — expected an RSS <channel>, got: ${JSON.stringify(body.slice(0, 80))}`);
  }
  const items = [...masked.matchAll(ITEM_RE)].map((m) => body.slice(/** @type {number} */ (m.index), /** @type {number} */ (m.index) + m[0].length));
  const opened = (masked.match(/<item\b/gi) || []).length;
  if (opened !== items.length) {
    throw new Error(`jobindex: ${opened} <item> tag(s) but ${items.length} complete item(s) — the feed page is malformed or cut short`);
  }
  const jobs = [];
  let collected = 0;
  let noEmployer = 0;
  let unrecognised = 0;
  for (const item of items) {
    // The card HTML is escaped once inside the XML: decode it once to get HTML,
    // then decode each text node again.
    const card = decodeEntities(tagText(item, 'description'));
    if (/class="jix_robotjob"/i.test(card)) {
      collected++;
      continue;
    }
    if (!/class="PaidJob"/i.test(card)) {
      unrecognised++;
      continue;
    }
    const url = cleanUrl(tagText(item, 'link'));
    if (!url) {
      unrecognised++;
      continue;
    }
    const feedTitle = clean(tagText(item, 'title'));
    const h4 = card.match(/<h4\b[^>]*>([\s\S]*?)<\/h4>/i);
    const cardTitle = h4 ? clean(stripTags(h4[1])) : '';
    const title = cardTitle || feedTitle;
    if (!title) {
      unrecognised++;
      continue;
    }
    let company = '';
    if (cardTitle && feedTitle.startsWith(`${cardTitle}, `)) company = feedTitle.slice(cardTitle.length + 2).trim();
    if (!company) {
      const alt = card.match(/<img\b[^>]*\balt\s*=\s*"([^"]*)"/i);
      if (alt) company = clean(alt[1]);
    }
    // A listing must name its employer. One that does not is counted rather
    // than kept — it is still a recognised card, so it does not signal a
    // format change.
    if (!company) {
      noEmployer++;
      continue;
    }
    const area = card.match(/class="jix_robotjob--area"[^>]*>([\s\S]*?)<\/span>/i);
    const location = area ? clean(stripTags(area[1])) : '';
    const postedAt = toEpochMs(clean(tagText(item, 'pubDate')));
    jobs.push({ title, url, company, location, ...(postedAt !== undefined ? { postedAt } : {}) });
  }
  if (items.length && !jobs.length && !collected && !noEmployer) {
    throw new Error(`jobindex: ${items.length} feed item(s) but none recognised — the feed format may have changed`);
  }
  return { jobs, rawCount: items.length, collected, noEmployer, unrecognised };
}

/** Resolve the page cap: a positive integer `max_pages` on the entry, capped. */
export function resolveMaxPages(entry) {
  const v = entry?.max_pages;
  if (Number.isInteger(v) && v > 0) return Math.min(v, MAX_PAGES_CAP);
  return DEFAULT_MAX_PAGES;
}

/** The web-ui scan-row shape for one parsed posting. */
function normalize(row) {
  const isRemote = REMOTE_RE.test(row.title) || REMOTE_RE.test(row.location);
  return {
    id: `jobindex-${row.url}`,
    title: row.title,
    company: row.company,
    url: row.url,
    salary: '',
    location: row.location,
    isRemote,
    workplaceType: isRemote ? 'Remote' : '',
    relocates: false,
    // The scan-row date is the calendar day (the web-ui row contract): the feed
    // gives a full timestamp, and only the day is meaningful to the age filter.
    date: typeof row.postedAt === 'number' ? new Date(row.postedAt).toISOString().slice(0, 10) : '',
    snippet: '',
    source: 'jobindex',
  };
}

/**
 * Fetch + normalize Jobindex postings. Port of the parent's
 * `fetch(entry, ctx)` walk onto the web-ui source contract
 * (`fetchJobindex(searchUrl, opts)` — searchUrl from the adapter's
 * buildEndpoint, the portals entry threaded as opts.company, the run's
 * fetchImpl/signal in opts).
 *
 * Pages the RSS twin until a short page; dedup by posting URL. A later-page
 * failure OR a later page that does not parse keeps the pages already read and
 * marks the board `fetch-error`; the first page failing throws, so the scan
 * records a dead board instead of "live but empty". Running out of page budget
 * on a full page marks `page-cap`.
 *
 * @param {string} searchUrl the Jobindex search URL (the entry's careers_url)
 * @param {{ fetchImpl?: Function, signal?: AbortSignal, company?: object, sleep?: (ms: number) => Promise<unknown> }} [opts]
 * @returns {Promise<Array<object>>} normalized job rows
 */
export async function fetchJobindex(searchUrl, opts = {}) {
  const { fetchImpl = fetch, signal, company = {} } = opts;
  // Config errors throw before any request.
  buildFeedUrl(searchUrl, 1);
  signal?.throwIfAborted();
  const entry = company ?? {};
  const maxPages = resolveMaxPages(entry);
  // Test seam: the default pause honours the abort signal; suites pass a no-op.
  const sleep = opts.sleep || ((ms) => delay(ms, signal));

  /** @type {Map<string, any>} */
  const byUrl = new Map();
  let stop = 'cap';
  for (let page = 1; page <= maxPages; page++) {
    if (page > 1) await sleep(INTER_PAGE_DELAY_MS);
    let parsed;
    try {
      const xml = await fetchTextWithRetry(fetchImpl, buildFeedUrl(searchUrl, page), {
        signal,
        redirect: 'error',
        headers: {
          'User-Agent': BROWSER_LIKE_USER_AGENT,
          accept: 'application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8',
        },
      });
      parsed = parseJobindexFeed(xml);
    } catch (err) {
      // The first page failing is the board's real state: propagate it unwrapped.
      if (page === 1) throw err;
      // A failed or broken later page: keep the pages already read.
      console.error(`⚠️  jobindex: ${entry.name || 'entry'} stopped on a failed or broken page; kept ${byUrl.size} posting(s) from the pages already read`);
      stop = 'fetch-error';
      break;
    }
    for (const job of parsed.jobs) if (!byUrl.has(job.url)) byUrl.set(job.url, job);
    // A short page is the last one, judged on what the SOURCE returned.
    if (parsed.rawCount < PAGE_SIZE) {
      stop = 'complete';
      break;
    }
  }

  const jobs = [...byUrl.values()].map(normalize);
  if (stop === 'fetch-error') {
    markTruncated(jobs, 'fetch-error', { fetched: jobs.length });
  } else if (stop === 'cap') {
    console.error(`⚠️  jobindex: ${entry.name || 'entry'} truncated at max_pages=${maxPages} (${jobs.length} postings) — raise max_pages on this entry or narrow the search`);
    markTruncated(jobs, 'page-cap', { fetched: jobs.length });
  }
  return jobs;
}
