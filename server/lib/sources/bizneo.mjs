// @ts-check
/**
 * Bizneo HR source (CAR-313 — port of parent career-ops #7334,
 * providers/bizneo.mjs). Per-company ATS, EXPLICIT-PIN ONLY.
 *
 * Bizneo HR is a Spanish recruiting suite; each employer's career site runs on
 * the employer's OWN domain (`empleo.<company>.com`, `jobs.<company>.com`),
 * so there is no vendor host to recognise and the adapter matches only an
 * explicit `provider: bizneo` entry. `*.bizneo.com` is Bizneo's HR
 * application (it redirects to a sign-in page), not a careers site, so it is
 * never claimed.
 *
 *   tracked_companies:
 *     - name: Example Bizneo Co
 *       careers_url: https://empleo.exampleco.com/jobs
 *       provider: bizneo
 *       enabled: true
 *     # optional:
 *     #   max_pages: 30   # pages walked (default 30, hard cap 100)
 *
 * The board is server-rendered HTML with one card per posting, anchored on the
 * `job-card` class of the `<a>` that wraps it:
 *
 *   <a class="job-card" href="https://empleo.exampleco.com/jobs/<slug>">
 *     <div class="title">…</div>
 *     <div class="details"><span>Madrid</span><span>Presencial</span></div>
 *   </a>
 *
 * The first `<span>` is the place; a second one carries the work model
 * (Presencial / Híbrido / Teletrabajo·Remoto). The card holds no company name,
 * date or id (the slug in the URL is not a stable id), so `company` is the
 * entry name and the row is deliberately undated.
 *
 * Pagination is `/jobs?page=N`. A page past the end answers 200 with no cards,
 * which is where the walk stops — as does a page that serves the same
 * postings as the one before it, in case a board ignores `page`. The stop is
 * decided from what the page returned, never from how many of its postings are
 * new. Every page must look like a Bizneo career site (`career-site` body
 * class; a page past the end still carries it): one that does not, such as an
 * error or maintenance page answered with 200, throws instead of ending the
 * walk as if the board were complete. On every page, cards of which none
 * parse, or `/jobs/<slug>` links with no card at all, mean the markup changed
 * and this throws instead of reading as an empty board.
 *
 * SSRF: the host is the employer's own branded domain, so no vendor allowlist
 * can be built (the rexx/sitemap shape). `boardHost` validates the hostname
 * only (https, public named host, no credentials, port, IP literal in any
 * spelling or local name) before any request, and every request goes through
 * `fetchTextWithRetry` on the shared transport, whose DNS guard refuses
 * private resolved addresses on the real network path.
 *
 * Used by the bizneo adapter (server/lib/portals/adapters/bizneo.mjs).
 */
import { fetchTextWithRetry, delay, BROWSER_LIKE_USER_AGENT } from '../http-json.mjs';
import { htmlToText } from '../html-to-text.mjs';
import { markTruncated } from '../board-truncation.mjs';

export const meta = {
  value: 'bizneo',
  label: 'Bizneo HR',
  region: 'en',
};

const DEFAULT_MAX_PAGES = 30;
const MAX_PAGES_CAP = 100;
const INTER_PAGE_DELAY_MS = 250;

/** Any link to a single posting page (`/jobs/<slug>`), a card or not. */
const POSTING_LINK_RE = /\bhref="(?:https?:\/\/[^/"]+)?\/jobs\/[^/"?#][^"]*"/i;

/** An opening `<a>` whose class list contains `job-card`, and everything up to its `</a>`. */
const CARD_RE = /<a\b([^>]*\bclass="[^"]*\bjob-card\b[^"]*"[^>]*)>([\s\S]*?)<\/a>/gi;
const HREF_RE = /\bhref="([^"]*)"/i;
const TITLE_RE = /<div\b[^>]*\bclass="[^"]*\btitle\b[^"]*"[^>]*>([\s\S]*?)<\/div>/i;
const DETAILS_RE = /<div\b[^>]*\bclass="[^"]*\bdetails\b[^"]*"[^>]*>([\s\S]*?)<\/div>/i;
const SPAN_RE = /<span\b[^>]*>([\s\S]*?)<\/span>/gi;
const CAREER_SITE_RE = /<body\b[^>]*\bclass="[^"]*\bcareer-site\b/i;

/** Work-model labels a card can carry, matched whole so a place is never taken for one. */
const WORK_MODELS = /** @type {const} */ ([
  [/^(?:teletrabajo(?:\s*\/\s*remoto)?|remoto|remote)$/i, 'remote'],
  [/^(?:h[ií]brido|hybrid)$/i, 'hybrid'],
  [/^(?:presencial|on-?site)$/i, 'onsite'],
]);

/** The web-ui row's workplace labels (the SPA's scan filter reads these). */
const WORKPLACE_LABEL = { remote: 'Remote', hybrid: 'Hybrid', onsite: 'Onsite' };

/** @param {unknown} value */
function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * Hostname of a careers URL, validated before any request: a public named
 * https host, with no credentials, port, bare IP (any spelling), IPv6 literal
 * or localhost/.internal-style name. The origin is rebuilt from the hostname,
 * so a path in the entry never reaches the request. The check does not
 * resolve DNS: private resolved addresses are blocked by the shared transport
 * guard.
 *
 * Exported for the adapter (which calls it through `resolveBoardUrl`, never
 * letting the throw escape).
 * @param {unknown} raw
 * @returns {string} the normalized hostname
 */
export function boardHost(raw) {
  let parsed;
  try {
    parsed = new URL(text(raw));
  } catch {
    throw new Error(`bizneo: invalid careers_url: ${raw}`);
  }
  if (parsed.protocol !== 'https:') throw new Error(`bizneo: careers_url must use HTTPS: ${raw}`);
  const h = parsed.hostname.toLowerCase().replace(/\.$/, '');
  if (
    parsed.username || parsed.password || parsed.port ||
    !h.includes('.') || h.startsWith('[') ||
    /^\d+(?:\.\d+){0,3}$/.test(h) || /^0x[0-9a-f]+$/i.test(h) ||
    /(^|\.)(localhost|local|internal|localdomain|home\.arpa|lan)$/.test(h)
  ) {
    throw new Error(`bizneo: careers_url must be a public named https host (no credentials, port, IP address or local name): ${raw}`);
  }
  return h;
}

/**
 * The board URL an entry resolves to (`https://<host>/jobs`), or null when the
 * entry names no usable host. Never throws — the adapter contract treats null
 * as "no endpoint" and skips the entry (fail-soft per company).
 * @param {any} entry
 * @returns {string|null}
 */
export function resolveBoardUrl(entry) {
  try {
    return `https://${boardHost(entry?.careers_url)}/jobs`;
  } catch {
    return null;
  }
}

/** Positive integer `max_pages` on the entry, capped; else the default. */
function resolveMaxPages(entry) {
  const v = entry?.max_pages;
  return Number.isInteger(v) && v > 0 ? Math.min(v, MAX_PAGES_CAP) : DEFAULT_MAX_PAGES;
}

/**
 * Parse one listing page. Cards without a title or a same-host https link are
 * dropped; the rest of the board stands.
 *
 * @param {unknown} html
 * @param {string} host - Board hostname; cards linking elsewhere are not postings of this board.
 * @param {string} company
 * @returns {{ jobs: any[], cards: number }} `cards` counts the cards seen, parsed or not.
 */
export function parseListingPage(html, host, company) {
  const source = typeof html === 'string' ? html : '';
  const jobs = [];
  let cards = 0;
  CARD_RE.lastIndex = 0;
  let m;
  while ((m = CARD_RE.exec(source)) !== null) {
    cards += 1;
    const href = HREF_RE.exec(m[1]);
    const titleHtml = TITLE_RE.exec(m[2]);
    if (!href || !titleHtml) continue;
    const hrefText = htmlToText(href[1]);
    if (!hrefText) continue; // a blank href would resolve to the board's own page
    const title = htmlToText(titleHtml[1]);
    let url;
    try {
      const u = new URL(hrefText, `https://${host}/`);
      if (u.protocol !== 'https:' || u.hostname.toLowerCase() !== host) continue;
      u.hash = '';
      url = u.href;
    } catch {
      continue;
    }
    if (!title) continue;

    /** @type {string[]} */
    const places = [];
    /** @type {'remote' | 'hybrid' | 'onsite' | undefined} */
    let model;
    const details = DETAILS_RE.exec(m[2]);
    if (details) {
      SPAN_RE.lastIndex = 0;
      let s;
      while ((s = SPAN_RE.exec(details[1])) !== null) {
        const label = htmlToText(s[1]);
        if (!label) continue;
        const found = WORK_MODELS.find(([re]) => re.test(label));
        if (found) model = model ?? found[1];
        else places.push(label);
      }
    }
    const base = places.join(', ');
    const isRemote = model === 'remote';
    jobs.push({
      title,
      url,
      company,
      location: isRemote ? [base, 'Remote'].filter(Boolean).join(', ') : base,
      isRemote,
      workplaceType: model ? WORKPLACE_LABEL[model] : '',
    });
  }
  return { jobs, cards };
}

/** Scanner job-row shape for one parsed card. */
function normalize(row) {
  return {
    id: `bizneo-${row.url}`,
    title: row.title,
    company: row.company,
    url: row.url,
    salary: '',
    location: row.location || '',
    isRemote: row.isRemote === true,
    workplaceType: row.workplaceType || '',
    relocates: false,
    // The card carries no date; the slug is not a stable id.
    date: '',
    snippet: '',
    source: 'bizneo',
  };
}

/**
 * Fetch + normalize one employer's Bizneo career site.
 *
 * @param {string} endpoint - the board URL from the adapter (`https://<host>/jobs`).
 * @param {{ fetchImpl?: Function, signal?: AbortSignal, company?: any,
 *           sleep?: (ms: number) => Promise<void> }} [opts] `sleep` is a
 *   test-only injection so a capped walk does not wait on real timers.
 * @returns {Promise<Array<object>>} normalized job rows
 */
export async function fetchBizneo(endpoint, opts = {}) {
  const { fetchImpl = fetch, signal, sleep: sleepFn, company = {} } = opts;
  const pause = typeof sleepFn === 'function' ? sleepFn : (ms) => delay(ms, signal);
  const name = text(company?.name);
  // The entry's own careers_url configures the walk; a supplied endpoint must
  // agree with it so an off-host value never reaches the fetch slot.
  const host = boardHost(company?.careers_url);
  if (typeof endpoint === 'string' && endpoint) {
    if (boardHost(endpoint) !== host) {
      throw new Error(`bizneo: endpoint ${endpoint} does not match the entry's careers_url host ${host}`);
    }
  }
  const maxPages = resolveMaxPages(company);

  /** @type {any[]} */
  const parsed = [];
  const seen = new Set();
  let lastUrls = '';
  let walkEnded = false;

  for (let page = 1; page <= maxPages; page += 1) {
    if (page > 1) await pause(INTER_PAGE_DELAY_MS);
    const url = `https://${host}/jobs${page > 1 ? `?page=${page}` : ''}`;
    const html = await fetchTextWithRetry(fetchImpl, url, {
      signal,
      redirect: 'error',
      headers: {
        'User-Agent': BROWSER_LIKE_USER_AGENT,
        'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8',
      },
    });

    // Every page is checked: an error page answered with 200 has no cards
    // either, and must not read as the end of the board.
    if (!CAREER_SITE_RE.test(html)) {
      throw new Error(`bizneo: ${url} does not look like a Bizneo career site (no career-site page)`);
    }
    const { jobs, cards } = parseListingPage(html, host, name);
    // A markup change can start on a later page too.
    if (cards > 0 && jobs.length === 0) {
      throw new Error(`bizneo: ${url} has job cards but none could be parsed — the listing markup changed`);
    }
    if (cards === 0) {
      if (POSTING_LINK_RE.test(html)) {
        throw new Error(`bizneo: ${url} links to postings but has no job cards — the listing markup changed`);
      }
      walkEnded = true;
      break; // a page past the end
    }

    for (const job of jobs) {
      if (seen.has(job.url)) continue;
      seen.add(job.url);
      parsed.push(job);
    }
    // A board that ignores `page` serves the same list again: that page is the end.
    const urls = jobs.map((j) => j.url).join('\n');
    if (urls === lastUrls) {
      walkEnded = true;
      break;
    }
    lastUrls = urls;
  }

  const rows = parsed.map(normalize);
  // Out of page budget with postings still arriving: plainly truncated.
  if (!walkEnded) {
    console.warn(`bizneo: ${name || host}: stopped at max_pages (${maxPages}) with more pages possible; raise max_pages on this entry`);
    markTruncated(rows, 'page-cap', { fetched: rows.length });
  }
  return rows;
}
