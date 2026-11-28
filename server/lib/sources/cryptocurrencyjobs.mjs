// @ts-check
/**
 * Cryptocurrency Jobs source — curated Web3/crypto job board, board-wide RSS.
 *   GET https://cryptocurrencyjobs.co/index.xml
 *
 * Implements the
 * web-ui source contract (rich job objects + `meta` for auto-discovery).
 *
 * The feed is public, no-auth RSS 2.0, parsed in-process with a tiny tag
 * extractor (same dependency-free approach as nodesk.mjs / weworkremotely.mjs /
 * larajobs.mjs — no XML library). The feed URL is a hardcoded constant (never
 * user-supplied), so there is no SSRF surface; the fetch still uses
 * `redirect:'error'` and the host is pinned to cryptocurrencyjobs.co for
 * defence-in-depth, mirroring the other board-wide RSS sources.
 *
 * Every listing on this board used to be flagged 100% remote with an empty
 * location, so it passed any allow/block list and displayed as remote. The
 * teaser names where a posting actually is ("is based in New York NY",
 * "can be done remotely anywhere in the United States, or Canada"), so
 * `locationFromClause` maps that clause to a location_filter-readable
 * `location`, and the remote flags follow it: a `Remote…` location keeps
 * isRemote/Remote, a place-only location becomes Onsite. A clause-less item
 * keeps the remote-only reading (location ''), since "Remote" would be a
 * guess. The company is encoded in the RSS title as `Role at Company`; we
 * split on the LAST " at ".
 *
 * Used by the cryptocurrencyjobs adapter
 * (server/lib/portals/adapters/cryptocurrencyjobs.mjs).
 */
import { fetchText } from '../http-json.mjs';
import { decodeEntities } from '../html-entities.mjs';
const decodeXmlEntities = decodeEntities;

export const FEED_URL = 'https://cryptocurrencyjobs.co/index.xml';
const TRUSTED_HOST = 'cryptocurrencyjobs.co';
// Exact host match — used by the adapter's override pinning too.
export const CRYPTOCURRENCYJOBS_HOST_RE = /^cryptocurrencyjobs\.co$/i;

export const meta = {
  value: 'cryptocurrencyjobs',
  label: 'Cryptocurrency Jobs',
  region: 'en',
};

/** Defence-in-depth host check on the endpoint built by the adapter. */
export function assertCryptocurrencyJobsUrl(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`cryptocurrencyjobs: invalid URL: ${url}`);
  }
  if (parsed.protocol !== 'https:') throw new Error(`cryptocurrencyjobs: URL must use HTTPS: ${url}`);
  if (!CRYPTOCURRENCYJOBS_HOST_RE.test(parsed.hostname)) {
    throw new Error(`cryptocurrencyjobs: untrusted hostname "${parsed.hostname}" — must be ${TRUSTED_HOST}`);
  }
  return url;
}

function toIsoDate(value) {
  if (!value) return '';
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? '' : new Date(parsed).toISOString().slice(0, 10);
}

// This feed's generator double-encodes entities at the source (verified live:
// the raw XML carries e.g. `Social Media &amp;amp; Growth Lead`), so a single
// canonical pass leaves a stray `&amp;` in some titles. Exactly TWO passes —
// NOT a decode-until-stable loop, which is the js/double-escaping bug class to
// avoid — normalizes this feed's shape and stays deterministic.
const decodeFeedText = (s) => decodeXmlEntities(decodeXmlEntities(s));

/**
 * Extract the raw text of the first <tag>…</tag> in a block, handling both
 * CDATA (<tag><![CDATA[…]]></tag>) and plain text. Returns the value UNDECODED
 * so the caller can apply the exactly-two-pass `decodeFeedText` uniformly.
 */
function extractTag(block, tag) {
  const re = new RegExp(
    `<${tag}[^>]*>(?:<!\\[CDATA\\[([\\s\\S]*?)\\]\\]>|([^<]*))<\\/${tag}>`,
    'i',
  );
  const m = block.match(re);
  if (!m) return '';
  return (m[1] !== undefined ? m[1] : m[2] || '').trim();
}

// Keep only absolute HTTPS links on the exact trusted board host. Uses the same
// exact-match guard as assertCryptocurrencyJobsUrl + the adapter override, so
// the parser is never more permissive than the SSRF guard (no subdomains).
function cleanUrl(value) {
  if (!value) return '';
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'https:' && CRYPTOCURRENCYJOBS_HOST_RE.test(parsed.hostname) ? parsed.href : '';
  } catch {
    return '';
  }
}

/**
 * Split "Role at Company" on the LAST " at " occurrence. Falls back to an empty
 * company when the pattern isn't found (no default company). Exported for unit
 * tests.
 *
 * @param {string} raw
 * @returns {{ title: string; company: string }}
 */
export function splitTitle(raw) {
  const text = String(raw ?? '').trim();
  const sep = ' at ';
  const idx = text.lastIndexOf(sep);
  if (idx <= 0) return { title: text, company: '' };
  return {
    title: text.slice(0, idx).trim(),
    company: text.slice(idx + sep.length).trim(),
  };
}

/**
 * Return the location clause of a feed teaser: the text after "This is a
 * {full-time|part-time|contract} position that", without its final period.
 * Live shapes (2026-11-09): "is 100% remote with no geographical
 * restrictions. Work remotely from anywhere", "is based in New York NY",
 * "can be done remotely anywhere in the United States, or Canada". Returns
 * '' when the teaser has no such clause (8 of 54 live items end at
 * "This is a full-time position").
 *
 * CAR-268 parity (upstream #6765+#6747). Exported for unit tests.
 *
 * @param {string} teaser
 * @returns {string}
 */
export function teaserLocationClause(teaser) {
  const m = String(teaser ?? '').match(/\bThis is an? [\w-]+(?: [\w-]+)? position that\s+([\s\S]+?)\s*\.?\s*$/i);
  return m ? m[1].replace(/\s+/g, ' ').trim() : '';
}

// "the United States, or Canada" → ['United States', 'Canada'];
// "APAC, Asia, EMEA or the United Kingdom" → four entries.
const splitPlaces = (s) => s
  .split(/\s*,\s*(?:or\s+)?|\s+or\s+/i)
  .map((p) => p.trim().replace(/^the\s+/i, ''))
  .filter(Boolean);

// The teaser writes a US state or Canadian province without a comma ("New
// York NY", "Montreal QC"). location_filter reads the US state code in its
// comma form (", NY"), so add the comma.
const cityRegion = (place) => place.replace(/^(.*\S)\s+([A-Z]{2})$/, '$1, $2');

/**
 * Map a teaser location clause (from teaserLocationClause) to a `location` in
 * the shapes location-filter.mjs's matcher reads (parent #6999):
 *
 *   is 100% remote with no geographical restrictions  → "Remote (worldwide)"
 *   is based in New York NY                            → "New York, NY"
 *   can be based in London, or New York NY             → "London; New York, NY"
 *   is remote or can be based in Palo Alto CA          → "Remote; Palo Alto, CA"
 *   can be done remotely anywhere in the United States, or Canada
 *                                                      → "Remote (United States, Canada)"
 *   can be done remotely anywhere in North America or on-site in Chicago
 *                                                      → "Remote (North America); Chicago"
 *
 * "Remote (worldwide)" is one of the whole labels a country-only allow list
 * accepts as worldwide (location-filter.mjs WORLDWIDE_LOCATION_LABELS), so a
 * country-only list keeps accepting it. Places are joined with "; ", the
 * separator the US state check splits on. The output never contains
 * "on-site": a workplace-policy reader takes that word as an office role,
 * which would hide the remote option of a mixed listing.
 *
 * Returns '' for an empty or unrecognised clause. Job.location may be empty,
 * and location_filter passes an empty location unless `strict` is set.
 * 'Remote' would be a guess: a clause-less live item is titled "Product
 * Designer (New York only)".
 * @param {string} clause
 * @returns {string}
 */
export function locationFromClause(clause) {
  const c = String(clause ?? '').replace(/\.\s*Work remotely from anywhere\.?$/i, '').trim();
  if (/^is 100% remote with no geographical restrictions$/i.test(c)) return 'Remote (worldwide)';

  // "is remote or can be based in Palo Alto CA": remote with no region named,
  // or one of the cities.
  const based = c.match(/^(is remote or )?(?:is |can be )?based in (.+)$/i);
  if (based) {
    const places = splitPlaces(based[2]).map(cityRegion);
    return (based[1] ? ['Remote', ...places] : places).join('; ');
  }

  const remote = c.match(/^can be done remotely anywhere in (.+?)(?: or on-site in (.+))?$/i);
  if (remote) {
    const regions = splitPlaces(remote[1]);
    if (regions.length === 0) return '';
    const onsite = remote[2] ? splitPlaces(remote[2]).map(cityRegion) : [];
    return [`Remote (${regions.join(', ')})`, ...onsite].join('; ');
  }
  return '';
}

/**
 * Parse a Cryptocurrency Jobs RSS document into the web-ui rich job shape.
 * Exported for unit tests; `fetchCryptocurrencyJobs()` wraps it around an HTTP
 * fetch. Items without a usable https cryptocurrencyjobs.co URL (link, falling
 * back to guid) or without a title are dropped. Empty/malformed input yields []
 * (fail-soft — a scan must never abort on one bad feed).
 *
 * @param {string} xml raw RSS body
 * @param {number} [maxResults] optional cap on the number of jobs returned
 * @returns {import('../../../types.mjs').Job[]}
 */
export function parseCryptocurrencyJobsRss(xml, maxResults) {
  if (typeof xml !== 'string' || !xml) return [];
  const cap = Number.isFinite(maxResults) && maxResults > 0 ? Math.floor(maxResults) : Infinity;
  const jobs = [];
  const blocks = xml.match(/<item\b[^>]*>[\s\S]*?<\/item>/gi) || [];
  for (const item of blocks) {
    if (jobs.length >= cap) break;
    try {
      const rawTitle = decodeFeedText(extractTag(item, 'title'));
      // link is the dedup key; it falls back to <guid> when <link> is
      // absent, both host-pinned to cryptocurrencyjobs.co for SSRF safety.
      const url = cleanUrl(extractTag(item, 'link')) || cleanUrl(extractTag(item, 'guid'));
      if (!rawTitle || !url) continue;

      const { title, company } = splitTitle(rawTitle);
      if (!title) continue;

      // CAR-257 (parent parity, upstream #6746) — NO snippet/description: the
      // feed's <description> is not the job description. Every item carries the
      // same one-sentence teaser template ("{Company} is looking to hire a
      // {Role} to join their team. This is a full-time position that …",
      // verified upstream 2026-11-09: 54 of 54 live items, 96-253 characters)
      // and never names a stack. The en-scanner's content filter reads
      // `description ?? snippet`, so the teaser would drop EVERY posting from
      // this board for a user with `content_filter.positive` set. Same
      // decision as the parent's _wp-job-feed.mjs, which refuses WordPress's
      // excerpt. The title filter is untouched by this — the teaser only
      // ever repeated the title it already matched.
      //
      // CAR-268 parity (upstream #6747) — the teaser's location clause ("can
      // be done remotely anywhere in the United States, or Canada") is the
      // feed's only country signal, so it survives as `eligibilityText`
      // below, which no description-like consumer reads (web-ui has no
      // country_eligibility_filter — the field rides the job object for
      // consumers that do). Only the clause goes there: the rest of the
      // teaser names the company, and a company called "Canada Crypto"
      // would pass a candidate-country check.
      //
      // Location stays '' (the remote signal lives in isRemote/workplaceType),
      // although some teasers name an on-site city ("is based in New York
      // NY") — that clause now travels via eligibilityText instead.
      // Location comes from the same clause (parent #6999); the remote flags
      // follow it — a `Remote…` location keeps the remote reading (a mixed
      // "Remote (…); Chicago" keeps its remote option), a place-only location
      // is onsite, and a clause-less item keeps today's remote-only reading.
      const eligibilityText = teaserLocationClause(decodeFeedText(extractTag(item, 'description')));
      const location = locationFromClause(eligibilityText);
      const remoteLoc = location === '' || location.startsWith('Remote');

      jobs.push({
        id: `cryptocurrencyjobs-${url}`,
        title,
        company,
        url,
        salary: '',
        location,
        isRemote: remoteLoc,
        workplaceType: remoteLoc ? 'Remote' : 'Onsite',
        relocates: false,
        date: toIsoDate(extractTag(item, 'pubDate')),
        snippet: '',
        source: 'cryptocurrencyjobs',
        ...(eligibilityText ? { eligibilityText } : {}),
      });
    } catch {
      // Malformed item — skip, don't abort the whole feed.
    }
  }
  return jobs;
}

/**
 * Fetch + normalize the Cryptocurrency Jobs feed. A single fetch, so a failed
 * fetch must THROW, not be swallowed into []: a dead board is UNREACHABLE, not
 * empty. Swallowing it makes a dead board read as "live but empty", so
 * portal-health never escalates and coverage decays silently (same contract as
 * meituan/tencent). The transport error propagates to the caller (the
 * en-scanner catches per-source throws and records a failure).
 *
 * @param {string} feedUrl
 * @param {{ fetchImpl?: Function, signal?: AbortSignal, maxResults?: number, company?: object }} [opts]
 */
export async function fetchCryptocurrencyJobs(feedUrl = FEED_URL, opts = {}) {
  const { fetchImpl = fetch, signal, maxResults } = opts;
  assertCryptocurrencyJobsUrl(feedUrl);
  const xml = await fetchText(fetchImpl, feedUrl, {
    signal,
    redirect: 'error',
    headers: { accept: 'application/rss+xml, application/xml, text/xml' },
  });

  // One fetch, so the Phase-2 rule applies at full strength: a 200 that is not
  // this feed's document must THROW, not read as an empty board.
  if (typeof xml !== 'string' || !xml.trim()) {
    throw new Error('cryptocurrencyjobs: empty feed body (challenge page or board outage)');
  }
  const hasItems = /<item[\s>]/i.test(xml);
  if (!hasItems && !/<rss[\s>]|<channel[\s>]|<\?xml/i.test(xml)) {
    throw new Error('cryptocurrencyjobs: response is not an RSS document (no <rss>/<channel>/<item>)');
  }

  const jobs = parseCryptocurrencyJobsRss(xml, maxResults);
  if (hasItems && jobs.length === 0) {
    // Items arrived but every one failed normalization (title/https-url
    // missing) — envelope drift, not an empty board.
    throw new Error('cryptocurrencyjobs: feed carries <item> entries but none parsed into a posting');
  }
  return jobs;
}
