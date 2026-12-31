// @ts-check
/**
 * Teamtailor source — per-tenant career site, public RSS feed.
 *   GET https://<slug>.teamtailor.com/jobs.rss
 *
 * Every Teamtailor career site exposes a no-auth XML jobs feed, parsed
 * in-process with a tiny tag extractor rather than adding an XML dependency.
 * `/jobs.rss` serves only a tenant's FIRST 100 postings, so the feed is walked
 * with `?offset=` in steps of that page size until a page comes back short
 * (`?page=` is ignored by the server, and how far a larger `?per_page=` is
 * honoured is unknown — `offset` keeps every request at the size the feed
 * serves by default, so a short page is a trustworthy end-of-feed signal).
 * The walk is bounded by `max_pages` on the entry (default 20 pages, hard cap
 * 100); the entry's own `timeout_ms`/response budget still applies per request
 * via the scanner's wrapped fetch (applyEntryTimeout), so the walk carries no
 * wall-clock budget of its own.
 *
 * Each item states its places in a `tt:`-namespaced block
 * (`<tt:locations><tt:location><tt:city>…</tt:city><tt:country>…</tt:country>
 * </tt:location></tt:locations>`) and its work model in `<remoteStatus>`. A
 * place is read from its own block, so an empty self-closing `<tt:city/>`
 * cannot pull the next place's markup in; a fully/temporarily remote posting
 * gets "Remote" appended to its places. The feed host is pinned to
 * `<slug>.teamtailor.com` and every page request uses `redirect:'error'`
 * (SSRF-safe). The per-job `<link>` is on the tenant (or its custom) domain,
 * so it is NOT host-locked — display-only, never server-fetched.
 *
 * Used by the teamtailor adapter (server/lib/portals/adapters/teamtailor.mjs).
 */
import { fetchTextWithRetry, delay } from '../http-json.mjs';
import { markTruncated } from '../board-truncation.mjs';
import { decodeEntities } from '../html-entities.mjs';
const decodeXmlEntities = decodeEntities;

export const TEAMTAILOR_HOST_RE = /^[a-z0-9][a-z0-9-]*\.teamtailor\.com$/;
// Explicit remote-work markers only. "Distributed" is NOT one — it flags
// "Distributed Systems Engineer", a role with no remote signal at all.
const REMOTE_RE = /remote|anywhere|home\s*office/i;

// `/jobs.rss` serves a tenant's postings 100 at a time; the walk steps by it.
const PAGE_SIZE = 100;
// 20 pages = 2,000 postings when the entry sets no max_pages.
const DEFAULT_MAX_PAGES = 20;
// Hard ceiling even for a user override (10,000 postings).
const MAX_PAGES_CAP = 100;
// A courtesy pause between page requests to one public host.
const INTER_PAGE_DELAY_MS = 250;

export const meta = {
  value: 'teamtailor',
  label: 'Teamtailor',
  region: 'en',
};

/** Defence-in-depth host check on the feed URL built by the adapter. */
export function assertTeamtailorUrl(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`teamtailor: invalid URL: ${url}`);
  }
  if (parsed.protocol !== 'https:') throw new Error(`teamtailor: URL must use HTTPS: ${url}`);
  if (!TEAMTAILOR_HOST_RE.test(parsed.hostname)) {
    throw new Error(`teamtailor: untrusted hostname "${parsed.hostname}" — must match <slug>.teamtailor.com`);
  }
  return url;
}

/** Entry `max_pages` → page ceiling: a positive integer clamped to the hard cap. */
function resolveMaxPages(entry) {
  const v = entry?.max_pages;
  if (Number.isInteger(v) && v > 0) return Math.min(v, MAX_PAGES_CAP);
  return DEFAULT_MAX_PAGES;
}

function toIsoDate(value) {
  if (!value) return '';
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? '' : new Date(parsed).toISOString().slice(0, 10);
}

function extractText(inner) {
  const cdata = inner.match(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/);
  if (cdata) return cdata[1].trim();
  return decodeXmlEntities(inner).trim();
}

// Extract the first <tag>…</tag> (tag may contain a namespace colon, e.g.
// "tt:city"). Returns '' when absent.
function tagText(block, tag) {
  const esc = tag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = block.match(new RegExp(`<${esc}\\b[^>]*>([\\s\\S]*?)</${esc}>`, 'i'));
  return m ? extractText(m[1]) : '';
}

function cleanUrl(value) {
  if (!value) return '';
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'https:' ? parsed.href : '';
  } catch {
    return '';
  }
}

// Every place a posting is open in, each once, in the feed's order: the
// <tt:city> and <tt:country> of each <tt:location> in its <tt:locations> block
// (one block per place on the feeds read on 2026-11-23). Each block is read on
// its own, so a city or country always comes from its own place: the feed
// writes an empty tag self-closing (`<tt:name/>`), and over the whole item a
// `<tt:city/>` would read on to the next place's `</tt:city>`.
function resolvePlaces(item) {
  const places = [];
  for (const [, block] of item.matchAll(/<tt:location\b[^>]*>([\s\S]*?)<\/tt:location>/gi)) {
    const place = [tagText(block, 'tt:city'), tagText(block, 'tt:country')].filter(Boolean).join(', ');
    if (place && !places.includes(place)) places.push(place);
  }
  return places;
}

// The posting's places joined with " · ", the separator the sources share for
// a multi-place posting, then "Remote" when its remoteStatus is remote (`fully`
// or `temporary`) and no place already says so, whether or not it names a
// place: on the feeds read on 2026-11-23, fully remote postings named an
// office city.
function resolveLocation(item, places) {
  const status = tagText(item, 'remoteStatus').toLowerCase();
  const remote = (status === 'fully' || status === 'temporary') && !places.some((p) => /\bremote\b/i.test(p));
  return [...places, remote ? 'Remote' : ''].filter(Boolean).join(' · ');
}

// The posting's work arrangement from <remoteStatus> (parent #10482 / #10517):
// hybrid/onsite/fully state the type directly. `none` may only mean the
// employer left the field unset, and `temporary` does not say what the role
// becomes afterwards, so neither states a type and the field stays unknown.
// An absent status keeps web-ui's remote inference.
function resolveWorkplace(item, isRemote) {
  const status = tagText(item, 'remoteStatus').toLowerCase();
  if (status === 'hybrid') return 'Hybrid';
  if (status === 'onsite') return 'Onsite';
  if (status === 'fully') return 'Remote';
  if (status === 'none' || status === 'temporary') return '';
  return isRemote ? 'Remote' : 'Onsite';
}

/**
 * Parse a Teamtailor `/jobs.rss` feed page into the web-ui rich job shape.
 * Exported for unit tests. The `<link>` is the dedup key; items without a
 * usable https URL or a title are dropped.
 *
 * Shape contract (Phase 2): the body must carry the documented container — an
 * <rss> or <channel> root. A 200 that is not an RSS document (a challenge
 * page, an HTML error template) THROWS instead of parsing as an empty board;
 * a real feed with zero items still parses to [].
 *
 * No fabrication: a remote-sounding TITLE sets isRemote, but never invents a
 * place — `location` is only ever what the feed itself says: every
 * <tt:location> block of the item, joined with " · ", plus "Remote" when the
 * item's remoteStatus is fully/temporary and no place already says so.
 *
 * @param {string} xml raw RSS body
 * @param {string} companyName fallback company name
 */
export function parseTeamtailorFeed(xml, companyName = '') {
  if (typeof xml !== 'string' || !/<(?:rss|channel)[\s>]/i.test(xml)) {
    throw new TypeError('teamtailor: response is not an RSS feed (no <rss>/<channel> document found)');
  }
  const jobs = [];
  const blocks = xml.match(/<item\b[^>]*>[\s\S]*?<\/item>/gi) || [];
  for (const item of blocks) {
    const url = cleanUrl(tagText(item, 'link'));
    if (!url) continue;
    const title = tagText(item, 'title');
    if (!title) continue;
    const places = resolvePlaces(item);
    const location = resolveLocation(item, places);
    const isRemote = REMOTE_RE.test(location) || REMOTE_RE.test(title);
    const dept = tagText(item, 'tt:department') || tagText(item, 'teamtailor:department') || tagText(item, 'category');
    jobs.push({
      id: `teamtailor-${url}`,
      title,
      company: companyName || '',
      url,
      salary: '',
      location,
      isRemote,
      workplaceType: resolveWorkplace(item, isRemote),
      relocates: false,
      date: toIsoDate(tagText(item, 'pubDate')),
      snippet: dept || '',
      source: 'teamtailor',
    });
  }
  return jobs;
}

/**
 * Fetch + normalize a Teamtailor tenant's RSS feed, walking `?offset=` pages
 * until a short page.
 * @param {string} feedUrl `https://<slug>.teamtailor.com/jobs.rss` (from buildEndpoint)
 * @param {{ fetchImpl?: Function, signal?: AbortSignal, company?: object,
 *           sleep?: (ms: number, signal?: AbortSignal) => Promise<void> }} [opts]
 */
export async function fetchTeamtailor(feedUrl, opts = {}) {
  const { fetchImpl = fetch, signal, company = {}, sleep = delay } = opts;
  assertTeamtailorUrl(feedUrl);
  const companyName = company?.name || '';
  const label = companyName || 'Teamtailor';
  const maxPages = resolveMaxPages(company);

  const jobs = [];
  const seen = new Set();
  const seenItems = new Set(); // raw item identities, before any row is dropped
  // Why the walk stopped: 'complete' (short or empty page), 'page-cap' (the
  // page budget ran out on a full page), 'offset-ignored' (a full page made
  // only of postings already read: the server did not honour `?offset=`, so
  // the rest of the board is out of reach) or 'fetch-error' (a later page
  // failed). Drives both the warning and the truncation marker.
  let stopReason = 'complete';
  let page = 0;
  for (; page < maxPages; page++) {
    if (page > 0) await sleep(INTER_PAGE_DELAY_MS, signal);
    const pageUrl = page === 0 ? feedUrl : `${feedUrl}?offset=${page * PAGE_SIZE}`;
    let text;
    try {
      // Every page request carries redirect:'error' (SSRF guard); combined
      // with assertTeamtailorUrl above it keeps the walk pinned to the
      // trusted host. Two retries on a transient failure, like the parent.
      text = await fetchTextWithRetry(fetchImpl, pageUrl, {
        signal,
        redirect: 'error',
        headers: { accept: 'application/rss+xml, application/xml, text/xml' },
      });
      if (!isWholeChannel(text)) {
        throw new Error(`teamtailor: ${pageUrl} is not a complete RSS feed (no closed <channel> in the response)`);
      }
    } catch (err) {
      // The first page failing is a broken board: throw, unwrapped. A later
      // page failing keeps what was read so far, says so, and marks the board
      // partial.
      if (page === 0) throw err;
      console.error(`⚠️  teamtailor: ${label} truncated at page ${page + 1} of ${maxPages} (${jobs.length} jobs): ${err.message}`);
      stopReason = 'fetch-error';
      break;
    }
    // Raw item count, before malformed rows are dropped: a short page is the
    // feed's own end, whatever the parser kept.
    const items = rawItems(text);
    for (const job of parseTeamtailorFeed(text, companyName)) {
      // The feed can shift while it is walked: skip a posting seen on an
      // earlier page.
      if (seen.has(job.url)) continue;
      seen.add(job.url);
      jobs.push(job);
    }
    if (items.length < PAGE_SIZE) break;
    // A full page made only of items already read means the server ignored
    // `?offset=`. Judged on the raw items, so a page whose rows the parser
    // drops (no link, no title) is not mistaken for a repeat.
    const repeated = items.every((item) => seenItems.has(item));
    for (const item of items) seenItems.add(item);
    if (repeated) {
      stopReason = 'offset-ignored';
      break;
    }
  }
  // The page budget ran out on a full page that still added postings.
  if (page === maxPages) stopReason = 'cap';

  if (stopReason === 'cap') {
    const advice = maxPages < MAX_PAGES_CAP
      ? 'raise max_pages on this entry for more'
      : `the hard ceiling of ${MAX_PAGES_CAP} pages was reached`;
    console.error(`⚠️  teamtailor: ${label} truncated at max_pages=${maxPages} (${jobs.length} jobs) — ${advice}`);
    markTruncated(jobs, 'page-cap', { fetched: jobs.length });
  } else if (stopReason === 'fetch-error') {
    markTruncated(jobs, 'fetch-error', { fetched: jobs.length });
  } else if (stopReason === 'offset-ignored') {
    console.error(`⚠️  teamtailor: ${label} ignored ?offset= (page ${page + 1} repeated earlier postings), so only the first ${jobs.length} jobs were read`);
    markTruncated(jobs, 'offset-ignored', { fetched: jobs.length });
  }
  return jobs;
}

// Whether a feed page is a whole RSS channel: `<channel>…</channel>`, or a
// self-closing `<channel/>`. The opening and closing tags are tested apart,
// not with one regex spanning the body, so the check stays linear on a large
// page.
function isWholeChannel(xml) {
  if (typeof xml !== 'string') return false;
  return /<channel\b[^>]*\/>/i.test(xml) || (/<channel\b/i.test(xml) && /<\/channel\s*>/i.test(xml));
}

// The raw items of a feed page, one identity string each: the link text, or the
// whole block when the item has none. Counted before the parser drops anything,
// so an empty or malformed `<item/>` still counts toward a full page.
function rawItems(xml) {
  if (typeof xml !== 'string') return [];
  const out = [];
  for (const m of xml.matchAll(/<item\b[^>]*?(?:\/>|>[\s\S]*?<\/item>)/gi)) {
    out.push(tagText(m[0], 'link') || m[0]);
  }
  return out;
}
