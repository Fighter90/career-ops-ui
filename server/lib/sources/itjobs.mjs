// @ts-check
/**
 * ITJobs source — itjobs.pt, the Portuguese IT job board (parent career-ops
 * providers/itjobs.mjs parity, upstream #7687).
 *
 * The whole board rides ONE public, no-auth RSS feed:
 *
 *   GET https://feeds.itjobs.pt/feed/emprego?limit=5000
 *
 * The feed serves the newest 30 offers by default and `limit=N` raises that;
 * measured upstream on 2026-11-23, `limit=1000` returned 714 items — the same
 * "714 ofertas" the site shows. The feed also takes the site's search filters
 * (`q`, `location`, `company`), but the whole board fits in one request, so
 * this source reads all of it and leaves filtering to the scanner
 * (`page` is ignored, there is no pagination). ITJobs also has a keyed JSON
 * API; the feed needs no key, so it is what this source reads.
 *
 * ITEM SHAPE. `<title>` is the role. `<description>` is a short CDATA block of
 * "Label: value" lines separated by `<br />`, the same on every item:
 *
 *   Função: SAS Guide Developer<br />
 *   Empresa: Acme<br />
 *   Tipo: Full-time<br />
 *   Contrato: Contrato sem termo<br />
 *   Localidade: Lisboa<br />
 *   Modelo de trabalho: Híbrido<br />
 *   Salário anual: n/d
 *
 * "n/d" means not stated. Empresa is the employer — present on all 714 items
 * upstream; a row without it is DROPPED rather than attributed to the board,
 * which would let the scanner's company+role dedup merge two different
 * employers' same-titled postings. Localidade can list several places
 * ("Lisboa, Porto") and becomes the row's `location`. "Modelo de trabalho" is
 * a dedicated work-model field (Remoto / Híbrido / Presencial) and becomes
 * `workplaceType` + `isRemote`. The block is a summary, not the job ad, so it
 * is NOT returned as a description; salary is stated on 22 of 714 offers and
 * is not read. Tipo (Full-time / Part-time) has no web-ui row field and no
 * consumer — `employmentType` is a deliberate no-port, as are `locations[]`,
 * `country` and `department`.
 *
 * Defensive parsing: CDATA sections and XML comments are masked with
 * same-length filler before any structural matching (an `<item>` inside a
 * title or a feed comment is text, not structure); an envelope that is
 * absent, not RSS, or truncated mid-item THROWS with a named error instead of
 * reading as a small board; an empty channel is the genuine empty-board case.
 * Reaching FEED_LIMIT marks the board `page-cap` via markTruncated, so a board
 * that outgrew the request is shown as partly read.
 *
 * SSRF defence: the endpoint is a fixed literal host, re-validated by
 * assertItjobsUrl before the request (HTTPS on feeds.itjobs.pt only),
 * `redirect:'error'` stops a server-side redirect, and a posting link is
 * accepted only as HTTPS on www.itjobs.pt / itjobs.pt — anything else drops
 * the row.
 *
 * robots.txt: www.itjobs.pt states `Crawl-delay: 1` and disallows search and
 * filter query strings on the site; feeds.itjobs.pt serves no robots.txt (404).
 * One request per scan.
 *
 * Wire in via a `tracked_companies:` entry with `provider: itjobs` — there is
 * one board-wide feed and no per-entry URL, so the adapter claims an entry
 * only when it names the provider. Used by the itjobs adapter
 * (server/lib/portals/adapters/itjobs.mjs).
 */
import { fetchText, BROWSER_LIKE_USER_AGENT } from '../http-json.mjs';
import { decodeEntities } from '../html-entities.mjs';
import { markTruncated } from '../board-truncation.mjs';

export const meta = {
  value: 'itjobs',
  label: 'ITJobs',
  region: 'en',
};

/** Above the whole board (714 on 2026-11-23); reaching it means the board outgrew the request. */
export const FEED_LIMIT = 5000;
export const FEED_URL = `https://feeds.itjobs.pt/feed/emprego?limit=${FEED_LIMIT}`;
export const FEED_HOST = 'feeds.itjobs.pt';
const POSTING_HOSTS = new Set(['www.itjobs.pt', 'itjobs.pt']);

/**
 * "Modelo de trabalho" → the web-ui `workplaceType` vocabulary the #/scan
 * filter reads. The accent-less "hibrido" spelling is accepted too (the feed
 * writes "Híbrido", but a form-encoding slip should not silently lose the
 * work model).
 */
const WORK_MODELS = { remoto: 'Remote', 'híbrido': 'Hybrid', hibrido: 'Hybrid', presencial: 'Onsite' };

/**
 * Defence-in-depth endpoint check: HTTPS on the feed host only. The endpoint
 * is a module constant, so this is the belt to `redirect:'error'`'s braces —
 * it runs before any request, so an endpoint that reached here some other way
 * (a future override) can never turn the source into a generic fetcher.
 * @param {string} url
 * @returns {string} the validated url
 */
export function assertItjobsUrl(url) {
  let parsed;
  try {
    parsed = new URL(String(url));
  } catch {
    throw new Error(`itjobs: invalid URL: ${url}`);
  }
  if (parsed.protocol !== 'https:') throw new Error(`itjobs: URL must use HTTPS: ${url}`);
  if (parsed.hostname !== FEED_HOST) throw new Error(`itjobs: untrusted hostname "${parsed.hostname}" — must be ${FEED_HOST}`);
  return url;
}

// Resolve a tag's inner text: unwrap a CDATA section, else decode entities.
function extractText(inner) {
  const cdata = inner.match(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/);
  if (cdata) return cdata[1].trim();
  return decodeEntities(inner).trim();
}

// Same-length filler keeps positions aligned with the original string.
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

function tagText(block, tag) {
  const m = block.match(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`, 'i'));
  return m ? extractText(m[1]) : '';
}

/** Collapse whitespace (including no-break spaces) after decoding entities. */
function clean(value) {
  return decodeEntities(String(value)).replace(/\s+/g, ' ').trim();
}

// NaN-safe Date.parse — `|| undefined` would also coerce a valid epoch 0.
function toEpochMs(value) {
  if (typeof value !== 'string' || !value.trim()) return undefined;
  const ms = Date.parse(value.trim());
  return Number.isFinite(ms) ? ms : undefined;
}

/**
 * Only https: links to an ITJobs offer page are accepted (the query — the
 * feed's utm_* tail — is dropped). Anything else is unusable ('') and drops
 * the row. Exported for tests.
 * @param {unknown} value
 * @returns {string}
 */
export function cleanUrl(value) {
  if (!value) return '';
  try {
    const parsed = new URL(String(value).trim());
    if (parsed.protocol !== 'https:' || !POSTING_HOSTS.has(parsed.hostname.toLowerCase())) return '';
    return `https://${parsed.hostname}${parsed.pathname}`;
  } catch {
    return '';
  }
}

/**
 * Read the "Label: value" lines of an item's description. The label is
 * lower-cased and the FIRST value wins; "n/d" counts as absent. Exported for
 * tests.
 * @param {unknown} html
 * @returns {Map<string, string>} lower-cased label → value
 */
export function parseFields(html) {
  const fields = new Map();
  for (const line of String(html ?? '').split(/<br\s*\/?>/i)) {
    // Linear tag strip: an unclosed "<" is kept as text rather than scanned again.
    const text = clean(line.replace(/<[^>]*(>?)/g, (tag, close) => (close ? ' ' : tag)));
    const colon = text.indexOf(':');
    if (colon <= 0) continue;
    const label = text.slice(0, colon).trim().toLowerCase();
    const value = text.slice(colon + 1).trim();
    if (value && value.toLowerCase() !== 'n/d' && !fields.has(label)) fields.set(label, value);
  }
  return fields;
}

/**
 * Parse the ITJobs RSS feed into parse-level rows. Exported for tests.
 *
 * - throws — a non-string body, an HTML error page, or a feed cut short
 *   mid-item (open/close `<item>` counts that differ), each with a named
 *   error so a broken fetch never reads as "zero jobs";
 * - throws — items present but none usable (the feed format may have changed);
 * - `{ jobs: [], rawCount: 0 }` — the envelope is valid and the channel is
 *   genuinely empty.
 *
 * @param {unknown} xml raw RSS body
 * @returns {{ jobs: Array<{title: string, company: string, location: string,
 *   url: string, workplaceType?: string, isRemote: boolean, postedAt?: number}>,
 *   rawCount: number }}
 */
export function parseItjobsFeed(xml) {
  const body = typeof xml === 'string' ? xml : '';
  if (!/<rss\b[\s\S]*<channel\b[\s\S]*<\/channel>/i.test(body)) {
    const got = typeof xml === 'string' ? `${xml.length}-char body` : typeof xml;
    throw new Error(`itjobs: unexpected feed response — expected an <rss><channel> envelope, got: ${got}`);
  }
  // Item tags are found in a copy with CDATA and comments masked (as in
  // germantechjobs), so a title like "XML <item> Developer" is not structure;
  // each block is then sliced from the real body to keep its CDATA text.
  const masked = maskCdataAndComments(body);
  const items = [...masked.matchAll(/<item\b[^>]*>[\s\S]*?<\/item>/gi)].map((m) => body.slice(m.index, m.index + m[0].length));
  // An <item> that never closes would otherwise drop out silently (or turn a
  // whole board into an empty one), so the item tags must pair up.
  const opened = (masked.match(/<item\b/gi) || []).length;
  if (opened !== items.length) {
    throw new Error(`itjobs: ${opened} <item> tag(s) but ${items.length} complete item(s) — the feed is malformed or cut short`);
  }
  const jobs = [];
  for (const item of items) {
    const url = cleanUrl(tagText(item, 'link') || tagText(item, 'guid'));
    if (!url) continue;
    const title = clean(tagText(item, 'title'));
    if (!title) continue;
    const fields = parseFields(tagText(item, 'description'));
    const company = fields.get('empresa') || '';
    if (!company) continue; // no identifiable employer — never attributed to the board
    const places = (fields.get('localidade') || '').split(',').map((s) => s.trim()).filter(Boolean);
    const workplaceType = WORK_MODELS[(fields.get('modelo de trabalho') || '').toLowerCase()];
    // The scanner's location_filter matches the English word, so a remote row
    // says "Remote" in `location` even when a place already reads "Remoto".
    const shown = [...places];
    if (workplaceType === 'Remote' && !shown.some((p) => /remote/i.test(p))) shown.push('Remote');
    const job = {
      title,
      company,
      location: shown.join(', '),
      url,
      isRemote: workplaceType === 'Remote',
      ...(workplaceType ? { workplaceType } : {}),
    };
    const postedAt = toEpochMs(tagText(item, 'pubDate'));
    if (postedAt !== undefined) job.postedAt = postedAt;
    jobs.push(job);
  }
  if (items.length && !jobs.length) {
    throw new Error(`itjobs: ${items.length} feed item(s) but none parsed — the feed format may have changed`);
  }
  return { jobs, rawCount: items.length };
}

/** Scanner job-row shape for one parsed posting. */
function normalize(row) {
  return {
    id: `itjobs-${row.url}`,
    title: row.title,
    company: row.company,
    url: row.url,
    // Stated on 22 of 714 offers upstream and not read (see the header): no
    // salary may be invented from the summary block.
    salary: '',
    location: row.location,
    isRemote: row.isRemote === true,
    workplaceType: row.workplaceType || '',
    relocates: false,
    date: typeof row.postedAt === 'number' ? new Date(row.postedAt).toISOString().slice(0, 10) : '',
    // The CDATA block is a "Label: value" summary, not the job ad — it is not
    // passed off as a description (a no-port, see the header).
    snippet: '',
    source: 'itjobs',
  };
}

/**
 * Fetch + parse the board-wide feed (one request). The endpoint is re-validated
 * against the pinned host before any request (assertItjobsUrl); `redirect:
 * 'error'` prevents SSRF via server-side redirects. A failed request rejects
 * unwrapped (the scanner records the error), and a body that is not the feed
 * throws — a broken fetch never reads as an empty board.
 *
 * @param {string} endpoint - the feed URL from the adapter's buildEndpoint
 *   (FEED_URL; the board has no per-entry URL).
 * @param {{ fetchImpl?: Function, signal?: AbortSignal, company?: object }} [opts]
 * @returns {Promise<Array<object>>} normalized job rows
 */
export async function fetchItjobs(endpoint, opts = {}) {
  const { fetchImpl = fetch, signal } = opts;
  const feedUrl = endpoint && String(endpoint).trim()
    ? assertItjobsUrl(String(endpoint).trim())
    : assertItjobsUrl(FEED_URL);
  signal?.throwIfAborted();
  const xml = await fetchText(fetchImpl, feedUrl, {
    signal,
    redirect: 'error',
    headers: {
      'User-Agent': BROWSER_LIKE_USER_AGENT,
      accept: 'application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8',
    },
  });
  const { jobs, rawCount } = parseItjobsFeed(xml);
  const rows = jobs.map(normalize);
  // The request asked for the whole board; a full read of the limit means the
  // board may have more, so the rows say so instead of looking complete.
  if (rawCount >= FEED_LIMIT) markTruncated(rows, 'page-cap', { fetched: rows.length });
  return rows;
}
