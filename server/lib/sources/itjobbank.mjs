/**
 * IT-jobbank source (it-jobbank.dk, Denmark) — port of the parent's
 * providers/itjobbank.mjs (upstream #9280, posted-date fix #10051).
 *
 * Computerworld's Danish IT job board, part of the Jobindex group, runs the
 * same Jobindex search engine: every search page has an RSS twin at
 * `/jobsoegning.rss` that takes the same query parameters (`q`, `geoareaid`,
 * ...). This source keeps the search URL's query, drops any `page`, and reads
 * the RSS twin. Search URLs that put filters in the path
 * (`/jobsoegning/storkoebenhavn`) have no RSS twin (measured: 404), so the
 * source refuses them with a message saying so. The bare host reads the whole
 * board, capped by max_pages.
 *
 * Wire it in with an it-jobbank search URL, copied from the browser after
 * setting the search on the site (or the bare host for the whole board):
 *
 *   tracked_companies:
 *     - name: it-jobbank — Storkøbenhavn
 *       careers_url: https://www.it-jobbank.dk/jobsoegning?geoareaid=15182
 *       provider: itjobbank       # optional; the URL alone auto-detects
 *       max_pages: 20             # optional (default 20, max 250)
 *       enabled: true
 *
 * FEED SHAPE (measured 2026-12-14). 25 items per page, `page=N` walks the
 * results; a short page ends them. Every item's card carries
 * `data-jobad-tid="h<id>"`: the `h` prefix marks ads placed on the site and
 * `r` marks postings collected from elsewhere. Only the site's own ads are its
 * listings, so the source keeps `h` cards, counts `r` cards in `collected`
 * (none were seen here), and keeps no order of its own.
 *
 * `<title>` is "<job title>, <employer>". `<description>` holds an HTML card:
 * the employer in `.job-company`, the area in `.job-location`, the job title
 * in `h3.job-title`, and a short teaser. The teaser is not the job
 * description, so it is not returned as `description`. The card's job link is
 * the it-jobbank posting page; the feed carries no employer link. The area is
 * free text, so it becomes `location` as given and is not split into
 * `locations`. Every non-ASCII character in the feed is an entity, and the card
 * HTML is entity-escaped once more inside the XML — both are decoded. The feed
 * stamps the posting's day at Danish midnight, so `postedAt` goes through
 * postedDateMs so the day never lands on the day before east of UTC.
 *
 * The XML envelope IS the shape guard: a body without an `<rss><channel>`
 * envelope, a page cut mid-item, or a page whose items none parse THROWS
 * instead of reading as an empty board.
 *
 * The row shape is web-ui's scan-row contract: `id`, `title`, `company`,
 * `url`, `salary`, `location`, `isRemote`/`workplaceType` (from the title and
 * free-text area — the feed has no work-model field), `relocates`, `date` (the
 * YYYY-MM-DD calendar day), `snippet`, `source`, plus the card's stable
 * `listingIdentity` (`h<digits>` kept whole under the it-jobbank host). The
 * parent's `providerStats` block has no web-ui consumer and is not attached.
 *
 * Used by the itjobbank adapter (server/lib/portals/adapters/itjobbank.mjs).
 */
import { fetchTextWithRetry, BROWSER_LIKE_USER_AGENT, delay } from '../http-json.mjs';
import { decodeEntities } from '../html-entities.mjs';
import { markTruncated } from '../board-truncation.mjs';
import { postedDateMs } from './_posted-date.mjs';

export const meta = {
  value: 'itjobbank',
  label: 'IT-jobbank',
  region: 'en',
};

const ORIGIN = 'https://www.it-jobbank.dk';
const FEED_PATH = '/jobsoegning.rss';
const ALLOWED_HOSTS = new Set(['www.it-jobbank.dk', 'it-jobbank.dk']);
// The bare host ('/') reads the whole board, like an empty search; max_pages
// caps it, with the usual warning.
const SEARCH_PATHS = new Set(['/', '/jobsoegning', '/jobsoegning/', '/jobsoegning.rss']);

/** Measured page size; a shorter page is the last one. */
export const PAGE_SIZE = 25;

/** 500 postings by default; a search wider than that is cut with a warning. */
export const DEFAULT_MAX_PAGES = 20;

/** Hard ceiling on a configured `max_pages`. */
export const MAX_PAGES_CAP = 250;

/** No Crawl-delay is stated; the usual spacing between pages. */
const INTER_PAGE_DELAY_MS = 250;

// Danish and English spellings of "remote work" — the feed has no work-model
// field, so the row verdict comes from the title and the free-text area.
const REMOTE_RE = /remote|hjemmearbejde|hjemme\s*arbejde|work\s*from\s*home/i;

const ITEM_RE = /<item\b[^>]*>[\s\S]*?<\/item>/gi;

// Same-length filler over CDATA and comments, so text inside them is never
// read as an <item> tag and positions stay aligned with the real feed. Each
// closer is looked for once: the lazy alternation rescanned to the end of the
// feed from every opener with no closer, so a comment-heavy body was
// quadratic (CAR-326, as in jobindex.mjs / germantechjobs.mjs).
function maskCdataAndComments(str) {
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
 * Parse a careers_url into an it-jobbank search URL. Throws on anything else.
 * Exported for the adapter's match.
 * @param {unknown} raw
 * @returns {URL}
 */
export function parseSearchUrl(raw) {
  if (typeof raw !== 'string' || !raw.trim()) throw new Error('itjobbank: careers_url is required (an it-jobbank search URL)');
  let url;
  try {
    url = new URL(raw.trim());
  } catch {
    throw new Error(`itjobbank: invalid URL: ${String(raw)}`);
  }
  if (url.protocol !== 'https:') throw new Error(`itjobbank: URL must use HTTPS: ${String(raw)}`);
  if (!ALLOWED_HOSTS.has(url.hostname)) {
    throw new Error(`itjobbank: untrusted hostname "${url.hostname}" — must be www.it-jobbank.dk`);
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
      `itjobbank: "${search.pathname}" has no RSS feed. Use a search URL with its filters as query `
      + 'parameters, e.g. https://www.it-jobbank.dk/jobsoegning?q=python&geoareaid=15182',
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

/**
 * The text of the first element whose class list holds `cls`, tags stripped.
 * It ends at the first closing tag of the same name: the card's employer,
 * area and title elements hold no nested element of their own kind.
 */
function classText(card, cls) {
  const m = card.match(new RegExp(`<(\\w+)\\b[^>]*\\bclass="(?:[^"]*\\s)?${cls}(?:\\s[^"]*)?"[^>]*>([\\s\\S]*?)</\\1>`, 'i'));
  return m ? clean(stripTags(m[2])) : '';
}

/**
 * Parse one page of the it-jobbank RSS feed. Exported for unit tests.
 * Keeps the site's own ads (`data-jobad-tid="h<id>"`); counts collected
 * postings (`r<id>`) in `collected`, own ads that name no employer in
 * `noEmployer`, and items it cannot read (another card kind, or an ad with no
 * it-jobbank link or title) in `unrecognised`.
 * Throws when the body is not a complete RSS channel, when its <item> tags do
 * not pair up (a page cut short), or when it has items and none is recognised
 * (neither an own ad nor a collected posting).
 * @param {unknown} xml
 * @returns {{ jobs: {title: string, url: string, company: string, location: string, postedAt?: number, listingIdentity: object}[], rawCount: number, collected: number, noEmployer: number, unrecognised: number }}
 */
export function parseItJobbankFeed(xml) {
  const body = String(xml ?? '');
  const masked = maskCdataAndComments(body);
  if (!/<rss\b[\s\S]*<channel\b[\s\S]*<\/channel>/i.test(masked)) {
    throw new Error(`itjobbank: unexpected response — expected an RSS <channel>, got: ${JSON.stringify(body.slice(0, 80))}`);
  }
  const items = [...masked.matchAll(ITEM_RE)].map((m) => body.slice(m.index, m.index + m[0].length));
  const opened = (masked.match(/<item\b/gi) || []).length;
  if (opened !== items.length) {
    throw new Error(`itjobbank: ${opened} <item> tag(s) but ${items.length} complete item(s) — the feed page is malformed or cut short`);
  }
  const jobs = [];
  let collected = 0;
  let noEmployer = 0;
  let unrecognised = 0;
  for (const item of items) {
    // The card HTML is escaped once inside the XML: decode it once to get HTML,
    // then decode each text node again.
    const card = decodeEntities(tagText(item, 'description'));
    const tidValue = card.match(/\bdata-jobad-tid="([a-z]\d+)"/i)?.[1];
    const tid = tidValue?.[0].toLowerCase();
    if (tid === 'r') {
      collected++;
      continue;
    }
    if (tid !== 'h') {
      unrecognised++;
      continue;
    }
    const url = cleanUrl(tagText(item, 'link'));
    if (!url) {
      unrecognised++;
      continue;
    }
    const feedTitle = clean(tagText(item, 'title'));
    const cardTitle = classText(card, 'job-title');
    const title = cardTitle || feedTitle;
    if (!title) {
      unrecognised++;
      continue;
    }
    let company = classText(card, 'job-company');
    if (!company && cardTitle && feedTitle.startsWith(`${cardTitle}, `)) company = feedTitle.slice(cardTitle.length + 2).trim();
    // Rule 1: a listing must name its employer. None was missing on the live
    // feed (2026-12-14), so one without is counted rather than kept. It is
    // still a recognised card, so it does not count as a format change.
    if (!company) {
      noEmployer++;
      continue;
    }
    const location = classText(card, 'job-location');
    // The feed stamps the posting's day at Danish midnight.
    const postedAt = postedDateMs(clean(tagText(item, 'pubDate')));
    jobs.push({
      title,
      url,
      company,
      location,
      ...(postedAt !== undefined ? { postedAt } : {}),
      // The card's own id, kept whole (h<digits>), so one posting reached at two
      // URLs is one row. The board is the one site, so its host is the namespace.
      listingIdentity: { ats_provider: 'itjobbank', board_slug: 'it-jobbank.dk', posting_id: tidValue },
    });
  }
  if (items.length && !jobs.length && !collected && !noEmployer) {
    throw new Error(`itjobbank: ${items.length} feed item(s) but none recognised — the feed format may have changed`);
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
    id: `itjobbank-${row.url}`,
    title: row.title,
    company: row.company,
    url: row.url,
    salary: '',
    location: row.location,
    isRemote,
    workplaceType: isRemote ? 'Remote' : '',
    relocates: false,
    // The scan-row date is the calendar day (the web-ui row contract).
    date: typeof row.postedAt === 'number' ? new Date(row.postedAt).toISOString().slice(0, 10) : '',
    snippet: '',
    source: 'itjobbank',
    listingIdentity: row.listingIdentity,
  };
}

/**
 * Fetch + normalize it-jobbank postings. Port of the parent's
 * `fetch(entry, ctx)` walk onto the web-ui source contract
 * (`fetchItjobbank(searchUrl, opts)` — searchUrl from the adapter's
 * buildEndpoint, the portals entry threaded as opts.company, the run's
 * fetchImpl/signal in opts).
 *
 * Pages the RSS twin until a short page; dedup by posting URL. A later-page
 * failure OR a later page that does not parse keeps the pages already read and
 * marks the board `fetch-error`; the first page failing throws, so the scan
 * records a dead board instead of "live but empty". Running out of page budget
 * on a full page marks `page-cap`. A positive integer opts.maxPages is the
 * parent's probe budget: at most that many pages, errors propagate and nothing
 * is marked truncated.
 *
 * @param {unknown} searchUrl the it-jobbank search URL (the entry's careers_url)
 * @param {{ fetchImpl?: Function, signal?: AbortSignal, company?: object, sleep?: (ms: number) => Promise<unknown>, maxPages?: number }} [opts]
 * @returns {Promise<Array<object>>} normalized job rows
 */
export async function fetchItjobbank(searchUrl, opts = {}) {
  const { fetchImpl = fetch, signal, company = {}, maxPages: rawMaxPages } = opts;
  // Config errors throw before any request.
  buildFeedUrl(searchUrl, 1);
  signal?.throwIfAborted();
  const entry = company ?? {};
  const probing = Number.isInteger(rawMaxPages) && rawMaxPages > 0;
  const entryMax = resolveMaxPages(entry);
  const maxPages = Math.min(entryMax, probing ? rawMaxPages : Infinity);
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
      parsed = parseItJobbankFeed(xml);
    } catch (err) {
      // The first page failing is the board's real state: propagate it unwrapped.
      if (page === 1 || probing) throw err;
      // A failed or broken later page: keep the pages already read.
      console.error(`⚠️  itjobbank: ${entry.name || 'entry'} stopped on a failed or broken page; kept ${byUrl.size} posting(s) from the pages already read`);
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
  } else if (stop === 'cap' && !probing) {
    console.error(`⚠️  itjobbank: ${entry.name || 'entry'} truncated at max_pages=${entryMax} (${jobs.length} postings) — raise max_pages on this entry or narrow the search`);
    markTruncated(jobs, 'page-cap', { fetched: jobs.length });
  }
  return jobs;
}
