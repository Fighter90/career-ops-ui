// @ts-check
/**
 * Kula source — per-tenant public RSS 2.0 jobs feed.
 *   GET https://careers.kula.ai/<slug>/feed
 *
 * Ported from the parent's `providers/kula.mjs` (upstream #7291). Kula career
 * sites live at `https://careers.kula.ai/<slug>`; the board page is a Next.js
 * app whose job list exists only inside the RSC flight payload, but every
 * tenant also serves a zero-auth RSS 2.0 document at `/<slug>/feed`
 * (`application/rss+xml`, with a `job:` extension namespace,
 * xmlns:job="https://kula.ai/rss"). That feed is what this source reads — one
 * unpaginated request covers the whole board, the description rides in the
 * same document, and no per-posting request is ever made. An unknown tenant
 * answers 404 `{"errors":["err_account_not_found"]}`.
 *
 * One feed item is one posting OR one posting per office (two tenant variants
 * were observed live):
 *   - one item PER OFFICE: <link> is `/<slug>/<id>/apply` and
 *     <job:referencenumber> is `<id>-<officeId>` — items sharing an id are
 *     merged into one row here;
 *   - one item per posting: <link> is `/<slug>/<id>`, one <job:location> per
 *     office.
 * The row URL is always `https://careers.kula.ai/<slug>/<id>`: the posting
 * page — Kula answers it with a 308 to the canonical
 * `/<slug>/<id>-<title-slug>` form, which is NOT used because it changes
 * whenever a recruiter edits the title and the URL is the dedup key.
 *
 * The web-ui row has no `employmentType`, `locations[]`, `country`,
 * `department`, `externalId` or `listingIdentity` consumer, so none is
 * emitted (wave spec, "чего не переносить"). What IS translated:
 *   - `salary`: the parent's `{ min, max, currency }` envelope (annualised,
 *     one envelope per posting) becomes the display string the #/scan salary
 *     facet parses — `150000–200000 USD`;
 *   - `workplaceType`: the parent's lowercase `onsite`/`hybrid`/`remote`
 *     becomes the SPA filter's `Onsite` / `Hybrid` / `Remote`;
 *   - `postedAt` (epoch ms) becomes the row's ISO `date`.
 *
 * The parent's 30 s feed timeout (`ctx.timeoutMs`) has no web-ui home: the
 * scan applies its own per-entry timeout around the injected fetch, and
 * `http-json` has no per-call timeout option.
 *
 * Shape guard: this feed is TEXT, so `_shape.mjs`'s JSON container helpers do
 * not apply — the equivalent rule here is the parent's: a 200 that is empty,
 * not RSS, or cut off mid-transfer THROWS (and an item whose link is not a
 * Kula posting is dropped; a feed where NO item links to this tenant is a
 * format change and throws), so a broken board never reads as zero openings.
 *
 * SSRF: the only request goes to a URL rebuilt from the fixed literal host and
 * a slug validated against SLUG_RE; `assertKulaFeedUrl` re-checks it before the
 * fetch and `redirect: 'error'` refuses any hop. Item links are never fetched:
 * they are parsed only for the numeric id, and one that is not on
 * careers.kula.ai under this tenant's slug drops that item.
 *
 * Used by the kula adapter (server/lib/portals/adapters/kula.mjs).
 */
import { fetchTextWithRetry, BROWSER_LIKE_USER_AGENT } from '../http-json.mjs';
import { decodeEntities } from '../html-entities.mjs';
import { htmlToText } from '../html-to-text.mjs';
import { markTruncated } from '../board-truncation.mjs';

export const KULA_HOST = 'careers.kula.ai';
const KULA_ORIGIN = `https://${KULA_HOST}`;
// Tenant slugs are lowercase [a-z0-9-]. Kula resolves slugs case-insensitively,
// so a config slug is lowercased first.
const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;
// First path segments careers.kula.ai routes itself (`api`; `_next` and
// `robots.txt` serve assets and never pass SLUG_RE); only `api` survives it.
const RESERVED_SEGMENTS = new Set(['api']);
// Item link path: `/<slug>/<id>` or `/<slug>/<id>/apply`.
const JOB_PATH_RE = /^\/([^/]+)\/(\d{1,15})(?:\/apply)?\/?$/;

export const meta = {
  value: 'kula',
  label: 'Kula',
  region: 'en',
};

// The feed is one unpaginated document, so there is no page count to cap. The
// hard ceiling bounds the parse instead — items, not postings, because the
// per-office variant repeats a posting once per office. A feed cut at the
// ceiling is marked truncated (`jobs.truncated`, reason `item-cap`).
export const MAX_FEED_ITEMS = 20_000;

// <job:interval> → annual multiplier. ONE_TIME and anything unknown drop that
// range rather than guess. BI_WEEKLY and SEMI_MONTHLY are left out on purpose:
// on those, the feed's interval is the payroll frequency, not the unit of the
// amounts. In a one-off sweep of tenant boards every non-placeholder range
// filed under them carried annual figures (a BI_WEEKLY 164100–222100 for a
// posting whose JD states the same as a yearly range), so ×26 / ×24 would
// have emitted seven-figure salaries and let salary_filter drop real postings.
// With the unit unknowable, no figure is emitted: an absent salary always
// passes salary_filter, a wrong one silently drops the job.
const INTERVAL_MULTIPLIERS = /** @type {Record<string, number>} */ ({
  YEARLY: 1,
  QUARTERLY: 4,
  MONTHLY: 12,
  WEEKLY: 52,
  DAILY: 260,
  HOURLY: 2080,
});
// The same mix-up turns up, more rarely, under the intervals that are read
// (an HOURLY 80000–100000 range, which ×2080 is $166M). A sub-annual range is
// annualized only when its figures look like per-period pay: an upper bound
// under ANNUAL_SIZED_AMOUNT and an annualized upper bound of at most
// MAX_ANNUALIZED. Both are currency-blind, so they also drop some genuine
// per-period ranges in high-denomination currencies (a ₹1,00,000 monthly
// salary). That is the safe direction, for the reason above.
const ANNUAL_SIZED_AMOUNT = 20_000;
const MAX_ANNUALIZED = 2_000_000;

/**
 * Tenant slug from `entry.api` (a feed URL) or `entry.careers_url` (the board
 * or any page under it): the first path segment of an https careers.kula.ai
 * URL, lowercased. Null for any other host, a non-https or malformed URL, a
 * reserved segment, or a slug outside SLUG_RE. Never throws.
 * @param {{ api?: unknown, careers_url?: unknown }|null|undefined} entry
 * @returns {string|null}
 */
export function resolveKulaSlug(entry) {
  for (const raw of [entry?.api, entry?.careers_url]) {
    if (typeof raw !== 'string' || !raw) continue;
    let parsed;
    try {
      parsed = new URL(raw);
    } catch {
      continue;
    }
    if (parsed.protocol !== 'https:' || parsed.hostname !== KULA_HOST) continue;
    const segment = (parsed.pathname.split('/').filter(Boolean)[0] || '').toLowerCase();
    if (!SLUG_RE.test(segment) || RESERVED_SEGMENTS.has(segment)) continue;
    return segment;
  }
  return null;
}

/** Feed URL for a slug already validated by resolveKulaSlug(). */
export function kulaFeedUrl(slug) {
  return `${KULA_ORIGIN}/${slug}/feed`;
}

/**
 * Defence-in-depth endpoint check: HTTPS and the exact Kula host. Runs on the
 * URL the fetch is about to request, before it.
 * @param {string} url
 * @returns {string} the validated url
 */
export function assertKulaFeedUrl(url) {
  let parsed;
  try {
    parsed = new URL(String(url ?? ''));
  } catch {
    throw new Error(`kula: invalid URL: ${url}`);
  }
  if (parsed.protocol !== 'https:') throw new Error(`kula: URL must use HTTPS: ${url}`);
  if (parsed.hostname !== KULA_HOST) {
    throw new Error(`kula: untrusted hostname "${parsed.hostname}" — must be ${KULA_HOST}`);
  }
  return String(url);
}

/**
 * The tenant slug of a Kula board / feed / posting URL, or a throw. The
 * request URL is always rebuilt from the slug (`kulaFeedUrl`), never taken
 * from the caller, so a hostile path cannot reach the fetch.
 * @param {unknown} url
 * @returns {string}
 */
export function slugFromKulaUrl(url) {
  const raw = String(url ?? '').trim();
  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    throw new Error(`kula: invalid URL: ${url}`);
  }
  if (parsed.protocol !== 'https:') throw new Error(`kula: URL must use HTTPS: ${url}`);
  if (parsed.hostname !== KULA_HOST) {
    throw new Error(`kula: untrusted hostname "${parsed.hostname}" — must be ${KULA_HOST}`);
  }
  const segment = (parsed.pathname.split('/').filter(Boolean)[0] || '').toLowerCase();
  if (!SLUG_RE.test(segment) || RESERVED_SEGMENTS.has(segment)) {
    throw new Error(`kula: cannot derive a ${KULA_HOST}/<slug> tenant from ${url}`);
  }
  return segment;
}

// Blank every CDATA section (keeping the string length) so structural scans
// see markup only: a JD's literal `<item>`, `</item>`, `<description>` etc.
// inside CDATA must never be read as feed structure. Offsets stay valid for
// slicing the original block.
function blankCdata(s) {
  let out = '';
  let from = 0;
  for (;;) {
    const start = s.indexOf('<![CDATA[', from);
    if (start < 0) break;
    const end = s.indexOf(']]>', start + 9);
    if (end < 0) break;
    const stop = end + 3;
    out += s.slice(from, start) + ' '.repeat(stop - start);
    from = stop;
  }
  return from === 0 ? s : out + s.slice(from);
}

// Drop each closed `<![CDATA[` / `]]>` wrapper and keep its body — the linear
// form of `s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')` (parent #7384).
function unwrapCdata(s) {
  let out = '';
  let from = 0;
  for (;;) {
    const start = s.indexOf('<![CDATA[', from);
    if (start < 0) break;
    const end = s.indexOf(']]>', start + 9);
    if (end < 0) break;
    out += s.slice(from, start) + s.slice(start + 9, end);
    from = end + 3;
  }
  return from === 0 ? s : out + s.slice(from);
}

// Inner markup of the first <tag>…</tag> in a block, or null when absent.
// Tag names may carry a namespace prefix (job:city).
function tagInner(block, tag) {
  const esc = tag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = blankCdata(block).match(new RegExp(`<${esc}\\b[^>]*>[\\s\\S]*?</${esc}>`, 'i'));
  if (!m) return null;
  const index = /** @type {number} */ (m.index);
  const innerStart = index + m[0].indexOf('>') + 1;
  const innerEnd = index + m[0].lastIndexOf('</');
  return block.slice(innerStart, innerEnd);
}

// Every <tag>…</tag> inner in a block, in document order.
function tagInners(block, tag) {
  const esc = tag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const masked = blankCdata(block);
  const re = new RegExp(`<${esc}\\b[^>]*>[\\s\\S]*?</${esc}>`, 'gi');
  return [...masked.matchAll(re)].map((m) => {
    const innerStart = m.index + m[0].indexOf('>') + 1;
    const innerEnd = m.index + m[0].lastIndexOf('</');
    return block.slice(innerStart, innerEnd);
  });
}

// Text of the first <tag>: a CDATA section is unwrapped as-is, anything else
// is entity-decoded (`Research &amp; Development` → `Research & Development`).
// '' when absent.
function tagText(block, tag) {
  const inner = tagInner(block, tag);
  if (inner === null) return '';
  const cdata = inner.match(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/);
  return (cdata ? cdata[1] : decodeEntities(inner)).trim();
}

// NaN-safe Date.parse — `|| undefined` would also coerce a valid epoch 0.
function toEpochMs(value) {
  if (!value) return undefined;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? undefined : parsed;
}

/**
 * Numeric job id from an item's <link> (falling back to <guid>), or null when
 * neither is an https careers.kula.ai URL under `slug`.
 * @param {string} meta - item markup with <description> removed
 * @param {string} slug
 */
function jobIdFromItem(meta, slug) {
  for (const tag of ['link', 'guid']) {
    const raw = tagText(meta, tag);
    if (!raw) continue;
    let parsed;
    try {
      parsed = new URL(raw);
    } catch {
      continue;
    }
    if (parsed.protocol !== 'https:' || parsed.hostname !== KULA_HOST) continue;
    const m = parsed.pathname.match(JOB_PATH_RE);
    if (m && m[1].toLowerCase() === slug) return m[2];
  }
  return null;
}

/**
 * One office as a plain place. Kula geocodes offices into city / state /
 * country, which reads better for the location filter than the free-text
 * office name ("Headquarters", "Bengaluru Main"), so those win when present,
 * with repeats dropped ("Jakarta, Jakarta, Indonesia" → "Jakarta, Indonesia");
 * the office name is the fallback.
 * @param {string} block - inner of one <job:location>
 */
function officePlace(block) {
  /** @type {string[]} */
  const parts = [];
  for (const tag of ['job:city', 'job:state', 'job:country']) {
    const v = tagText(block, tag);
    if (v && !parts.some((p) => p.toLowerCase() === v.toLowerCase())) parts.push(v);
  }
  const place = parts.length ? parts.join(', ') : tagText(block, 'job:officeName');
  // An office literally named "Remote" is a work model, not a place.
  return /^remote$/i.test(place) ? '' : place;
}

/**
 * One office as a location label: officePlace(), with " (Remote)" appended for
 * a remote office or a REMOTE posting — the same "United Kingdom (Remote)"
 * Kula's board prints.
 * @param {string} block - inner of one <job:location>
 * @param {boolean} postingIsRemote
 */
function officeLabel(block, postingIsRemote) {
  const place = officePlace(block);
  const remote = postingIsRemote || tagText(block, 'job:remote').toLowerCase() === 'true';
  if (!remote) return place;
  if (!place) return 'Remote';
  return /\bremote\b/i.test(place) ? place : `${place} (Remote)`;
}

/**
 * Annualized ranges from an item's <job:salary> blocks. Skipped, never
 * guessed: non-BASE pay; an interval not in INTERVAL_MULTIPLIERS;
 * non-positive bounds (a 0 would read as the floor of the row's salary);
 * the "0.0–1.0" placeholder tenants file to hide the pay (an upper bound ≤ 1,
 * which ×2080 would read as a $2,080 job); and a sub-annual range whose
 * figures are annual-sized (see ANNUAL_SIZED_AMOUNT).
 * @param {string} meta
 * @returns {Array<{lo: number, hi: number, currency: string}>}
 */
function salaryRanges(meta) {
  /** @param {string} v */
  const positive = (v) => {
    if (!v) return null;
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? n : null;
  };
  const out = [];
  for (const block of tagInners(meta, 'job:salary')) {
    const type = tagText(block, 'job:type').toUpperCase();
    if (type && type !== 'BASE') continue;
    const interval = tagText(block, 'job:interval').toUpperCase();
    if (!Object.hasOwn(INTERVAL_MULTIPLIERS, interval)) continue;
    const multiplier = INTERVAL_MULTIPLIERS[interval];
    const min = positive(tagText(block, 'job:minAmount'));
    const max = positive(tagText(block, 'job:maxAmount'));
    if (min === null && max === null) continue;
    const a = /** @type {number} */ (min ?? max);
    const b = /** @type {number} */ (max ?? min);
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    if (hi <= 1) continue;
    if (multiplier !== 1 && (hi >= ANNUAL_SIZED_AMOUNT || hi * multiplier > MAX_ANNUALIZED)) continue;
    out.push({
      lo: lo * multiplier,
      hi: hi * multiplier,
      currency: tagText(block, 'job:currency').toUpperCase(),
    });
  }
  return out;
}

/**
 * The row's salary display string from the annualized envelope, or '' when the
 * ranges do not share one currency. The #/scan salary facet's tokenizer reads
 * `min–max CUR` (no period word: the figures are already annualised, and the
 * client filter compares magnitudes only).
 * @param {string} min
 * @param {string} max
 * @param {string} currency
 */
export function formatKulaSalary(min, max, currency) {
  const cur = currency ? ` ${currency}` : '';
  return min === max ? `${min}${cur}` : `${min}–${max}${cur}`;
}

/**
 * `<job:workplace>` → the SPA filter's workplaceType label. OFFICE is the
 * feed's word for on-site; anything else (ELSEWHERE, blank) is not a value
 * this facet knows, so it is omitted rather than guessed.
 * @param {string} raw
 */
function workplaceLabel(raw) {
  const value = raw.toUpperCase();
  if (value === 'OFFICE' || value === 'ONSITE' || value === 'ON_SITE') return 'Onsite';
  if (value === 'HYBRID') return 'Hybrid';
  if (value === 'REMOTE') return 'Remote';
  return '';
}

/**
 * Parse a Kula `/<slug>/feed` RSS document into web-ui scan rows. Exported for
 * unit tests.
 *
 * Items sharing a job id (the per-office variant) merge into one row: the
 * first title wins, the EARLIEST <pubDate> wins, every office of the posting
 * is joined with '; ' (see officeLabel), the first description is kept, and
 * the salary ranges merge into one annualized envelope when they share one
 * currency.
 *
 * A body that is empty, not a string, or not RSS, or a feed whose items all
 * lack a recognisable job link (a format change), or whose envelope is
 * incomplete (no closing </channel> / </rss>, or an <item> never closed: a
 * body cut off mid-transfer), throws — so the board fails loud instead of
 * reading 0 forever. A complete RSS channel with no items is an honest empty
 * board and returns []. An item with no title is skipped (and, being dropped
 * before the per-id aggregate, contributes nothing to a later valid item with
 * the same id). A feed cut at the item ceiling returns the rows read with
 * `rows.truncated` set.
 *
 * @param {unknown} xml - raw feed body
 * @param {string} slug - validated tenant slug
 * @param {string} [companyName]
 * @param {{maxItems?: number}} [opts] - test hook; clamped to MAX_FEED_ITEMS
 * @returns {Array<object>}
 */
export function parseKulaFeed(xml, slug, companyName = '', opts = {}) {
  const label = companyName || slug;
  if (typeof xml !== 'string' || !xml.trim()) {
    throw new Error(`kula: ${label}: empty or non-text feed body (got ${xml === null ? 'null' : typeof xml})`);
  }
  if (!/<rss\b/i.test(xml) || !/<channel\b/i.test(xml)) {
    throw new Error(`kula: ${label}: feed is not RSS (body starts ${JSON.stringify(xml.trim().slice(0, 80))})`);
  }
  // A body cut off mid-transfer keeps its opening tags but loses the closing
  // ones, and would otherwise match no item and read as an empty board. The
  // envelope must be complete, and every <item> opened must be closed. CDATA
  // is blanked first so a JD that mentions `<item>` cannot unbalance the
  // count.
  const outside = blankCdata(xml);
  const opened = (outside.match(/<item\b/gi) || []).length;
  const closed = (outside.match(/<\/item\s*>/gi) || []).length;
  if (!/<\/channel\s*>/i.test(outside) || !/<\/rss\s*>\s*$/i.test(outside) || opened !== closed) {
    throw new Error(`kula: ${label}: feed is incomplete or truncated (${opened} <item> opened, ${closed} closed; ends ${JSON.stringify(xml.trim().slice(-60))})`);
  }
  // The channel header runs up to the first <item>; its first <title> is the
  // tenant's display name (the <image> block repeats it further down).
  const firstItem = outside.search(/<item\b/i);
  const company = companyName || tagText(firstItem === -1 ? xml : xml.slice(0, firstItem), 'title');

  const allItems = [...outside.matchAll(/<item\b[^>]*>[\s\S]*?<\/item>/gi)]
    .map((m) => xml.slice(m.index, m.index + m[0].length));
  const cap = Number.isInteger(opts?.maxItems) && /** @type {number} */ (opts.maxItems) > 0
    ? Math.min(/** @type {number} */ (opts.maxItems), MAX_FEED_ITEMS)
    : MAX_FEED_ITEMS;
  const items = allItems.slice(0, cap);
  const itemsCut = allItems.length > items.length;
  if (itemsCut) {
    console.warn(`kula: ${label}: feed has ${allItems.length} items; parsed the first ${items.length} (MAX_FEED_ITEMS)`);
  }

  /** @type {Map<string, {title: string, postedAt?: number, description: string, workplaces: Set<string>, locations: string[], salaries: ReturnType<typeof salaryRanges>}>} */
  const byId = new Map();
  let linked = 0;
  for (const item of items) {
    // Read the metadata with the (large, free-form) description cut out, so
    // markup inside the JD can never shadow an item-level tag. Find the
    // boundaries on CDATA-blanked markup: a JD's literal `<description>` /
    // `</description>` inside CDATA must not end the field or leak markup.
    const maskedItem = blankCdata(item);
    const desc = maskedItem.match(/<description\b[^>]*>[\s\S]*?<\/description>/i);
    let descRaw = null;
    let metaBlock = item;
    if (desc) {
      const start = /** @type {number} */ (desc.index);
      const end = start + desc[0].length;
      descRaw = item.slice(start + desc[0].indexOf('>') + 1, start + desc[0].lastIndexOf('</'));
      metaBlock = item.slice(0, start) + item.slice(end);
    }

    const id = jobIdFromItem(metaBlock, slug);
    if (!id) continue;
    linked++;
    // An untitled item is malformed: it is dropped before it can create the
    // per-id aggregate, so its description, offices and salary never reach a
    // later valid item for the same job id.
    const title = tagText(metaBlock, 'title');
    if (!title) continue;

    let agg = byId.get(id);
    if (!agg) {
      agg = { title: '', description: '', workplaces: new Set(), locations: [], salaries: [] };
      byId.set(id, agg);
    }
    if (!agg.title) agg.title = title;
    const postedAt = toEpochMs(tagText(metaBlock, 'pubDate'));
    if (postedAt !== undefined && (agg.postedAt === undefined || postedAt < agg.postedAt)) agg.postedAt = postedAt;
    if (!agg.description && descRaw !== null) {
      // CDATA unwrapped in place (a body split into several sections to escape
      // `]]>` rejoins), then the shared two-pass decode + strip. Kept whole
      // (`cap: Infinity`, as the parent does): the scan's content_filter and
      // years_min read the END of a JD too, so the shared 4000-char default
      // would silently drop a posting whose gating line sits past it.
      agg.description = htmlToText(unwrapCdata(descRaw), { cap: Infinity });
    }
    const workplace = tagText(metaBlock, 'job:workplace').toUpperCase();
    if (workplace) agg.workplaces.add(workplace);
    const postingIsRemote = workplace === 'REMOTE';
    const offices = tagInners(metaBlock, 'job:location');
    const labels = offices.length ? offices.map((o) => officeLabel(o, postingIsRemote)) : [postingIsRemote ? 'Remote' : ''];
    for (const l of labels) {
      if (l && !agg.locations.some((x) => x.toLowerCase() === l.toLowerCase())) agg.locations.push(l);
    }
    agg.salaries.push(...salaryRanges(metaBlock));
  }

  if (items.length > 0 && linked === 0) {
    const sample = tagText(items[0], 'link') || tagText(items[0], 'guid');
    throw new Error(`kula: ${label}: ${items.length} feed item(s) but none links to ${KULA_HOST}/${slug}/<id> (first link: ${JSON.stringify(sample)}) — feed format changed?`);
  }

  const rows = [];
  for (const [id, agg] of byId) {
    const url = `${KULA_ORIGIN}/${slug}/${id}`;
    const location = agg.locations.join('; ');
    const isRemote = agg.workplaces.has('REMOTE')
      || agg.locations.some((l) => /\(remote\)$/i.test(l) || /^remote$/i.test(l));
    /** @type {any} */
    const row = {
      id: `kula-${slug}-${id}`,
      title: agg.title,
      company,
      url,
      salary: '',
      location,
      isRemote,
      workplaceType: agg.workplaces.size === 1 ? workplaceLabel([...agg.workplaces][0]) : '',
      relocates: false,
      date: agg.postedAt === undefined ? '' : new Date(agg.postedAt).toISOString().slice(0, 10),
      snippet: '',
    };
    if (agg.description) row.description = agg.description;
    const currencies = new Set(agg.salaries.map((s) => s.currency));
    if (agg.salaries.length && currencies.size === 1) {
      row.salary = formatKulaSalary(
        Math.min(...agg.salaries.map((s) => s.lo)),
        Math.max(...agg.salaries.map((s) => s.hi)),
        [...currencies][0],
      );
    }
    row.source = 'kula';
    rows.push(row);
  }
  if (itemsCut) markTruncated(rows, 'item-cap', { fetched: items.length, total: allItems.length });
  return rows;
}

/**
 * Fetch + parse a Kula tenant's feed. The endpoint comes from the adapter's
 * buildEndpoint (the board URL or the feed URL — only the tenant slug is read
 * from it), and the request URL is rebuilt from the fixed literal host, so no
 * caller-supplied path reaches the fetch. One GET, `redirect: 'error'`, and no
 * pagination: the document is the whole board.
 *
 * @param {string} endpoint a careers.kula.ai board / feed URL (from buildEndpoint)
 * @param {{ fetchImpl?: Function, signal?: AbortSignal, company?: object,
 *           retries?: number, retryDelayMs?: number }} [opts]
 * @returns {Promise<Array<object>>} normalized scan rows
 */
export async function fetchKula(endpoint, opts = {}) {
  const { fetchImpl = fetch, signal, company = {}, retries, retryDelayMs } = opts;
  const slug = slugFromKulaUrl(endpoint);
  const feedUrl = assertKulaFeedUrl(kulaFeedUrl(slug));
  signal?.throwIfAborted();
  const xml = await fetchTextWithRetry(fetchImpl, feedUrl, {
    signal,
    redirect: 'error',
    retries,
    retryDelayMs,
    headers: {
      'User-Agent': BROWSER_LIKE_USER_AGENT,
      accept: 'application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8',
    },
  });
  const name = typeof company?.name === 'string' ? company.name.trim() : '';
  return parseKulaFeed(xml, slug, name);
}
