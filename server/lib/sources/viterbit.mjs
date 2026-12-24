// @ts-check
/**
 * Viterbit source (CAR-314, ported from the parent's providers/viterbit.mjs,
 * upstream #7335) — the Spanish ATS behind the careers sites of employers such
 * as Prosegur, one `tracked_companies:` entry per site:
 *
 *   tracked_companies:
 *     - name: Acme
 *       provider: viterbit
 *       careers_url: https://careers.acme.example/
 *       enabled: true
 *
 * Explicit-only (like germantechjobs / sitemap): the sites seen run on the
 * employer's OWN domain (careers.prosegur.com, careers.viterbit.com), so the
 * adapter matches `provider: viterbit` and never claims an entry by URL. The
 * vendor-hosted `<slug>.viterbit.site` hosts answered a Cloudflare challenge
 * to a plain request on 2026-11-18 (parent measurement), so no vendor host is
 * claimed. When a site does answer with such a challenge, `fetchViterbit()`
 * says so and stops; it does not try to get past it.
 *
 * The home page is server-rendered with every posting at once (its paginator
 * runs in the browser: `data-pagination="10"` over a single response), one
 * card per posting:
 *
 *   <a href="/<slug>-<id>/" class="kt-widget4__username vb-job-title">Title</a>
 *   <p class="kt-widget4__text …"><i class="la la-map-marker"></i> City (Híbrido)</p>
 *   <p class="kt-widget4__text …"><i class="la la-clock-o"></i> hace 3 días</p>
 *
 * One request returns the whole board (176 postings on careers.prosegur.com,
 * 3 on careers.viterbit.com, measured 2026-11-18; the Prosegur page is about
 * 1 MB), so there is no pagination and nothing to truncate. The card carries
 * no absolute date, only an age in words, so the posting date is the calendar
 * day that age implies (day-accurate → the row's `date`, never a timestamp),
 * and it carries no description and no salary the source reads.
 *
 * Symmetry with the web-ui contract (`server/lib/sources/_shape.mjs`): the
 * payload is HTML, not JSON, so the malformed-200 rule is carried by
 * `parseViterbitBoard` — a page with cards that none of them could be read
 * from, or with neither cards nor Viterbit's "no offers" block, THROWS rather
 * than reading as an empty board.
 */
import { fetchTextWithRetry, BROWSER_LIKE_USER_AGENT } from '../http-json.mjs';
import { decodeEntities } from '../html-entities.mjs';

export const meta = {
  value: 'viterbit',
  label: 'Viterbit',
  region: 'en',
};

/**
 * Markers that only a challenge / block page carries (the computrabajo
 * precedent). Generic words such as "cloudflare" or "captcha" also appear in
 * normal pages (CDN assets, a login form's reCAPTCHA), so they are not used.
 *
 * web-ui's transport never attaches `cfMitigated` to an error (`loadTextBoard`
 * keeps only `status`, `location` and `retryAfter`), so the challenge a 200
 * serves is recognised from the body; an injected transport that DOES tag its
 * error is honoured too.
 */
const CHALLENGE_RE = /<title[^>]*>[^<]*(?:just a moment|attention required|access denied|acceso denegado)|cf-(?:challenge|browser-verification|error-details)|cf-mitigated/i;

const PAGE_HEADERS = { 'User-Agent': BROWSER_LIKE_USER_AGENT, Accept: 'text/html' };

/**
 * The origin to read, rebuilt from an entry's `careers_url`: only the hostname
 * is taken, so no path, port or credentials from the entry reach the request.
 * Public https hosts only — a plain-HTTP URL, an IP literal, a loopback or an
 * internal name is refused before any I/O (the resolveSitemapUrl shape; the
 * central DNS guard in http-json covers DNS-level private answers as well).
 * @param {unknown} raw
 * @returns {string | null} `https://<hostname>`, or null
 */
export function resolveViterbitOrigin(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  let parsed;
  try {
    parsed = new URL(raw.trim());
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:') return null;
  let host = parsed.hostname.toLowerCase();
  if (host.endsWith('.')) host = host.slice(0, -1);
  if (!host || host.startsWith('[') || host.includes(':')) return null;
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(host)) return null;
  if (host === 'localhost' || host === 'localhost.localdomain') return null;
  if (host.endsWith('.local') || host.endsWith('.internal')) return null;
  if (!host.includes('.')) return null;
  return `https://${host}`;
}

/** Whether a fetched page is a Cloudflare/WAF challenge, not a board. */
export function isViterbitChallenge(body) {
  return CHALLENGE_RE.test(String(body ?? ''));
}

/** A transport error that itself reports a challenge (`cf-mitigated`). */
function isChallengeError(err) {
  return typeof err?.cfMitigated === 'string' && /challenge/i.test(err.cfMitigated);
}

/** @param {string} origin @param {unknown} [err] */
function challengeError(origin, err) {
  const detail = err instanceof Error && err.message ? ` (${err.message})` : '';
  return new Error(`viterbit: ${origin} answered with a Cloudflare challenge; not bypassed${detail}`);
}

/**
 * Classes that only a posting's card carries, independent of the title
 * anchor's class: the title link's `kt-widget4__username` and the apply
 * button's `vb-label-custom`. `vb-jobs-tab` is also the list container and
 * sits inside the "no offers" block, and `vb-job-title` is in the page's
 * inline CSS, so neither counts.
 */
const CARD_ONLY_CLASSES = new Set(['kt-widget4__username', 'vb-label-custom']);
/** An element's `class` attribute (whitespace before the name, so `data-class` is not one). */
const CLASS_ATTR = /\sclass\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/gi;

/**
 * Remove `<style>…</style>` / `<script>…</script>` blocks in linear time —
 * the linear form of `/<(style|script)\b[^>]*>[\s\S]*?<\/\1\s*>/gi`
 * (parent #7384). The lazy regex rescanned the rest of the page from every
 * opener that had no closer, so a hostile page of `<style ` openers stalled
 * the event loop. Each opener pairs with the first matching closer after its
 * `>`; a tag kind with no closer can have none later, so it is marked dead.
 * @param {string} page
 */
function stripStyleScriptBlocks(page) {
  const opener = /<(style|script)\b/gi;
  const closer = { style: /<\/style\s*>/gi, script: /<\/script\s*>/gi };
  const dead = new Set();
  let out = '';
  let from = 0;
  for (let m = opener.exec(page); m; m = opener.exec(page)) {
    const name = m[1].toLowerCase();
    if (dead.has(name)) continue;
    const gt = page.indexOf('>', m.index + m[0].length);
    if (gt === -1) break; // no `>` after this opener — none after any later one either
    const closeRe = name === 'style' ? closer.style : closer.script;
    closeRe.lastIndex = gt + 1;
    const close = closeRe.exec(page);
    if (!close) {
      dead.add(name);
      continue;
    }
    out += page.slice(from, m.index) + ' ';
    from = close.index + close[0].length;
    opener.lastIndex = from;
  }
  return from === 0 ? page : out + page.slice(from);
}

/**
 * Whether any element outside <style> and <script> has a card-only class as
 * one whole token of its class attribute (`hover:vb-label-custom` is another
 * class, and a stylesheet or script that names one is not a card).
 * @param {string} page
 */
function hasCardMarkup(page) {
  for (const m of stripStyleScriptBlocks(page).matchAll(CLASS_ATTR)) {
    if ((m[1] ?? m[2] ?? m[3]).split(/\s+/).some((token) => CARD_ONLY_CLASSES.has(token))) return true;
  }
  return false;
}

/** @param {string} html */
function text(html) {
  return decodeEntities(html.replace(/<[^>]*(>?)/g, (tag, close) => (close ? ' ' : tag))).replace(/\s+/g, ' ').trim();
}

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;

/** Age units in the Spanish and English the sites render, in milliseconds. */
const UNIT_MS = [
  [/^(segundo|second)/i, 1000],
  [/^(minuto|minute)/i, 60_000],
  [/^(hora|hour)/i, HOUR_MS],
  [/^(d[ií]a|day)/i, DAY_MS],
  [/^(semana|week)/i, 7 * DAY_MS],
  [/^(mes|month)/i, 30 * DAY_MS],
  [/^(a[nñ]o|year)/i, 365 * DAY_MS],
];

/**
 * "hace 3 días", "hace 19 horas", "2 days ago", "hoy": the UTC midnight of the
 * calendar day that age implies (the elapsed time is subtracted from `nowMs`
 * first, so "19 hours ago" at 15:30 UTC is the day before), so the same
 * posting keeps the same date from one run to the next. Undefined when the
 * text says nothing parseable.
 * @param {string} label
 * @param {number} [nowMs]
 * @returns {number | undefined}
 */
export function parsePostedAt(label, nowMs = Date.now()) {
  let ageMs;
  if (/\b(hoy|today)\b/i.test(label)) ageMs = 0;
  else if (/\b(ayer|yesterday)\b/i.test(label)) ageMs = DAY_MS;
  else {
    const m = /(\d+)\s*([a-zñáíé]+)/i.exec(label);
    const unit = m && UNIT_MS.find(([re]) => re.test(m[2]));
    if (m && unit) ageMs = Number(m[1]) * unit[1];
  }
  if (ageMs === undefined) return undefined;
  const then = new Date(nowMs - ageMs);
  return Date.UTC(then.getUTCFullYear(), then.getUTCMonth(), then.getUTCDate());
}

/** The work model the card puts in brackets after the city (the scan row's spelling). */
const WORKPLACE = [
  [/remot|remote/i, 'Remote'],
  [/h[ií]brid|hybrid/i, 'Hybrid'],
  [/presencial|on-?site/i, 'Onsite'],
];

/** `YYYY-MM-DD` — the posting date is day-accurate, never a timestamp. */
function isoDay(ms) {
  return new Date(ms).toISOString().slice(0, 10);
}

/** A stable per-posting id for scan history: `viterbit-<slug>`. */
function idFor(href) {
  try {
    const segments = new URL(href).pathname.split('/').filter(Boolean);
    return `viterbit-${segments.pop() || href}`;
  } catch {
    return `viterbit-${href}`;
  }
}

/** The web-ui scan row for one parsed card. */
function normalize(card) {
  return {
    id: idFor(card.url),
    title: card.title,
    company: card.company,
    url: card.url,
    salary: '',
    location: card.location,
    isRemote: card.workplaceType === 'Remote',
    workplaceType: card.workplaceType,
    relocates: false,
    date: card.postedAt === undefined ? '' : isoDay(card.postedAt),
    snippet: '',
    source: 'viterbit',
  };
}

/**
 * Parses a site's home page. Exported for unit tests.
 *
 * Throws when the page has job cards but none could be read, and when it has
 * neither cards nor Viterbit's "no offers" block (`id="empty-jobs"`), which
 * means this is not a Viterbit careers page or its markup changed. The "no
 * offers" block is also on pages that list postings, so it only counts when
 * nothing else on the page looks like a listing (the title link's or the apply
 * button's card-only class, as a whole token of a class attribute; text in a
 * <style> or <script> never counts): a page with the block and either of those
 * but no readable card throws. A page with the block and no such evidence is
 * an empty board.
 *
 * @param {string} html
 * @param {string} origin - the origin the page was read from
 * @param {string} company
 * @param {number} [nowMs] - clock for the card ages (tests)
 * @returns {Array<object>} scan rows
 */
export function parseViterbitBoard(html, origin, company, nowMs = Date.now()) {
  const page = String(html ?? '');
  const anchors = [...page.matchAll(/<a\b([^>]*\bvb-job-title\b[^>]*)>([\s\S]*?)<\/a>/g)];
  /** @type {Map<string, object>} */
  const byUrl = new Map();
  anchors.forEach((a, i) => {
    const href = /\bhref=(?:"([^"]*)"|'([^']*)')/.exec(a[1]);
    const title = text(a[2]);
    const hrefText = href ? decodeEntities(href[1] ?? href[2] ?? '').trim() : '';
    if (!hrefText || !title) return; // a blank href would resolve to the board's home page
    let url;
    try {
      url = new URL(hrefText, `${origin}/`);
    } catch {
      return;
    }
    if (url.origin !== origin || byUrl.has(url.href)) return;
    // The card's own <p>s sit between its title and the next card's title.
    const from = (a.index ?? 0) + a[0].length;
    const paras = [...page.slice(from, anchors[i + 1]?.index ?? from + 3000).matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)].map((m) => m[1]);
    const place = text(paras.find((p) => /map-marker/.test(p)) ?? '');
    const age = text(paras.find((p) => /la-clock/.test(p)) ?? '');
    const withModel = /^(.*?)\s*\(([^)]+)\)$/.exec(place); // "Madrid (Híbrido)"
    const city = (withModel ? withModel[1] : place).trim();
    const workplaceType = withModel ? (WORKPLACE.find(([re]) => re.test(withModel[2]))?.[1] ?? '') : '';
    const postedAt = parsePostedAt(age, nowMs);
    byUrl.set(url.href, {
      title,
      url: url.href,
      company,
      location: workplaceType === 'Remote' && !/remot|remote/i.test(city)
        ? [city, 'Remote'].filter(Boolean).join(' · ')
        : city,
      workplaceType,
      ...(postedAt === undefined ? {} : { postedAt }),
    });
  });
  if (byUrl.size === 0) {
    if (anchors.length > 0) {
      throw new Error(`viterbit: ${origin} has job cards but none could be parsed — the board markup changed`);
    }
    if (!/id=["']empty-jobs["']/.test(page)) {
      throw new Error(`viterbit: no job list found at ${origin} — not a Viterbit careers site, or its markup changed`);
    }
    if (hasCardMarkup(page)) {
      throw new Error(`viterbit: ${origin} shows the "no offers" block but its page still carries job card markup — the board markup changed`);
    }
  }
  return [...byUrl.values()].map(normalize);
}

/**
 * Fetch + normalize one employer's Viterbit board: ONE request for the whole
 * board. The origin is rebuilt from the entry's `careers_url`; a Cloudflare
 * challenge or any other HTTP error is a failure for this entry, never worked
 * around.
 *
 * @param {string} endpoint - the origin from the adapter (re-validated here
 *   against the entry's own config before any request)
 * @param {{ fetchImpl?: Function, signal?: AbortSignal, company?: object,
 *           retries?: number, retryDelayMs?: number }} [opts]
 * @returns {Promise<Array<object>>} normalized scan rows
 */
export async function fetchViterbit(endpoint, opts = {}) {
  const { fetchImpl = fetch, signal, company = {}, retries, retryDelayMs } = opts;
  const entry = company ?? {};
  const origin = resolveViterbitOrigin(entry?.careers_url ?? endpoint);
  if (!origin) {
    throw new Error(`viterbit: ${entry?.name ?? 'entry'} needs an https careers_url on a public host, e.g. https://careers.acme.example/`);
  }
  /** @type {Record<string, unknown>} */
  const requestOpts = { signal, redirect: 'error', headers: PAGE_HEADERS };
  if (retries !== undefined) requestOpts.retries = retries;
  if (retryDelayMs !== undefined) requestOpts.retryDelayMs = retryDelayMs;
  let html;
  try {
    html = await fetchTextWithRetry(fetchImpl, `${origin}/`, requestOpts);
  } catch (err) {
    if (isChallengeError(err)) throw challengeError(origin, err);
    throw err;
  }
  if (isViterbitChallenge(html)) throw challengeError(origin);
  return parseViterbitBoard(html, origin, String(entry?.name ?? ''));
}
