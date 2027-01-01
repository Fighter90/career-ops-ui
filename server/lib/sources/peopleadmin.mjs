// @ts-check
/**
 * PeopleAdmin source — applicant tracking system used by US and Canadian
 * universities and colleges (parent `providers/peopleadmin.mjs`, upstream
 * commit aa7c72979 / PR #10697).
 *
 * Every tenant publishes its open postings as one public Atom feed at
 * `{origin}/postings/all_jobs.atom`, linked from its search page. One request
 * returns the whole board, so there is no pagination.
 *
 * Hosts: `<tenant>.peopleadmin.com` and `<tenant>.peopleadmin.ca` are
 * auto-detected from careers_url/api. A career site on the employer's own
 * domain (jobs.example.edu) serves the same feed but cannot be recognised, so
 * set `provider: peopleadmin` and the source reads that host's feed. Only the
 * hostname is taken from the entry; the path is the source's own, and the
 * shared transport's DNS guard plus `redirect: 'error'` are the SSRF boundary.
 *
 * A site with no open postings serves one entry, "No Positions Currently
 * Open", linked to /postings/search — an empty board, not a posting. A body
 * that is not a complete Atom feed, or one whose entries/postings links no
 * longer parse, throws so a format change is not read as an empty board.
 *
 * The feed does not carry a place (the optional entry `default_location`
 * fills it) and its `<content>` is one field of the posting, so the text is
 * emitted as `snippet` (never `description`, which the parent reserves for a
 * full posting body).
 *
 * Used by the peopleadmin adapter (server/lib/portals/adapters/peopleadmin.mjs).
 */
import { fetchTextWithRetry } from '../http-json.mjs';
import { decodeEntities } from '../html-entities.mjs';
import { htmlToText } from '../html-to-text.mjs';
import { postedDateMs } from './_posted-date.mjs';
import { isPublicNamedHost } from './rexx.mjs';

const TENANT_HOST_RE = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.peopleadmin\.(?:com|ca)$/;
const FEED_PATH = '/postings/all_jobs.atom';
const POSTING_PATH_RE = /^\/postings\/\d+$/;
const NO_POSTINGS_PATH = '/postings/search';

export const meta = {
  value: 'peopleadmin',
  label: 'PeopleAdmin',
  region: 'en',
};

/** Host of the entry's https URL without trailing dots, or null. */
function hostOf(entry) {
  const raw = entry?.api || entry?.careers_url;
  if (typeof raw !== 'string') return null;
  try {
    const url = new URL(raw.trim());
    return url.protocol === 'https:' ? url.hostname.toLowerCase().replace(/\.+$/, '') : null;
  } catch {
    return null;
  }
}

/**
 * Host the entry points at when this source accepts it: a PeopleAdmin tenant
 * host, or any public named host when `provider: peopleadmin` is explicit.
 * @param {any} entry
 * @returns {string | null}
 */
export function resolveHost(entry) {
  const host = hostOf(entry);
  if (!host || !isPublicNamedHost(host)) return null;
  if (TENANT_HOST_RE.test(host) && !host.startsWith('www.')) return host;
  if (entry && entry.provider === 'peopleadmin') return host;
  return null;
}

/** Feed URL STRING for the adapter, or null when the entry is not a match. */
export function buildFeedUrl(entry) {
  const host = resolveHost(entry);
  return host ? `https://${host}${FEED_PATH}` : null;
}

/** Attributes of one start tag, tokenised sequentially (quoted values are not re-scanned). */
function attrsOf(tag) {
  const attrs = {};
  const re = /([a-zA-Z_:][-\w:.]*)\s*=\s*(["'])((?:(?!\2)[\s\S])*)\2/g;
  let m;
  while ((m = re.exec(tag))) attrs[m[1].toLowerCase()] = m[3];
  return attrs;
}

/** Text of the first `<tag>` in an entry. */
function tagText(entry, tag) {
  const open = `<${tag}>`;
  const start = entry.indexOf(open);
  const end = start < 0 ? -1 : entry.indexOf(`</${tag}>`, start);
  return end < 0 ? '' : decodeEntities(entry.slice(start + open.length, end)).trim();
}

/** Path of the entry's page, or '' when it is not an https page of this host. */
function pagePath(entry, host) {
  const link = (entry.match(/<link\s[^<>]*>/g) ?? []).map(attrsOf).find((a) => a.rel === 'alternate');
  try {
    const url = new URL(decodeEntities(link?.href ?? ''));
    return url.protocol === 'https:' && url.host === host ? url.pathname : '';
  } catch {
    return '';
  }
}

/**
 * Parse a PeopleAdmin Atom feed. Exported for unit tests.
 *
 * Throws when the body is not a complete Atom feed, and when it has entries or
 * posting links but no entry is a posting or the "no positions" notice. A
 * single entry without a title or a posting link is skipped.
 *
 * @param {unknown} xml
 * @param {{host: string, company?: string, defaultLocation?: unknown}} options
 */
export function parsePeopleAdminFeed(xml, { host, company, defaultLocation }) {
  const feed = typeof xml === 'string' ? xml.trim() : '';
  if (!/<feed[\s>]/.test(feed) || !feed.endsWith('</feed>')) {
    throw new Error(`peopleadmin: ${host}${FEED_PATH} did not return a complete Atom feed (got ${typeof xml === 'string' ? `${xml.length} characters` : typeof xml})`);
  }
  const location = typeof defaultLocation === 'string' ? defaultLocation.trim() : '';
  const entries = feed.split(/<entry(?=[\s>])/).slice(1);
  const jobs = [];
  // Without entries, a posting link means they are marked up in a way the split does not know.
  let empty = entries.length === 0 && !/\/postings\/\d/.test(feed);
  for (const entry of entries) {
    const path = pagePath(entry, host);
    if (path === NO_POSTINGS_PATH) empty = true;
    const title = tagText(entry, 'title');
    if (!title || !POSTING_PATH_RE.test(path)) continue;
    const postedAt = postedDateMs(tagText(entry, 'published'));
    const visaText = htmlToText(tagText(entry, 'content'));
    const department = tagText(entry, 'name');
    jobs.push({
      title,
      url: `https://${host}${path}`,
      company: company ?? '',
      location,
      ...(department ? { department } : {}),
      ...(postedAt !== undefined ? { postedAt } : {}),
      ...(visaText ? { visaText } : {}),
    });
  }
  if (jobs.length === 0 && !empty) {
    throw new Error(`peopleadmin: none of the ${entries.length} entries in ${host}${FEED_PATH} is a posting; the feed format changed`);
  }
  return jobs;
}

/** The web-ui scan row for one parsed posting. */
function normalize(row) {
  return {
    id: `peopleadmin-${row.url}`,
    title: row.title,
    company: row.company || '',
    url: row.url,
    salary: '',
    location: row.location || '',
    isRemote: false,
    workplaceType: '',
    relocates: false,
    date: typeof row.postedAt === 'number' ? new Date(row.postedAt).toISOString() : '',
    snippet: row.visaText || '',
    ...(row.department ? { department: row.department } : {}),
    source: 'peopleadmin',
  };
}

/**
 * Fetch + normalize one PeopleAdmin board feed. One request covers the whole board.
 *
 * @param {string} endpoint the feed URL from buildEndpoint
 * @param {{ fetchImpl?: Function, signal?: AbortSignal, company?: any, sleep?: Function }} [opts]
 * @returns {Promise<Array<object>>} normalized job rows
 */
export async function fetchPeopleAdmin(endpoint, opts = {}) {
  const { fetchImpl = fetch, signal, company = {} } = opts;
  const entry = company && typeof company === 'object' ? company : {};
  let host = resolveHost(entry);
  // The endpoint fallback serves a direct call with no entry URL at all; an
  // entry that DOES name a URL is held to the host gate (never silently
  // replaced by the endpoint).
  if (!host && !hostOf(entry) && typeof endpoint === 'string') {
    try {
      const u = new URL(endpoint);
      if (u.protocol === 'https:') {
        const h = u.hostname.toLowerCase().replace(/\.+$/, '');
        if (TENANT_HOST_RE.test(h) && !h.startsWith('www.') && isPublicNamedHost(h)) host = h;
      }
    } catch {
      // fall through to the guard error
    }
  }
  if (!host) {
    throw new Error(`peopleadmin: careers_url must be an https URL on a public named host for ${entry?.name ?? 'entry'}`);
  }
  const xml = await fetchTextWithRetry(fetchImpl, `https://${host}${FEED_PATH}`, {
    redirect: 'error',
    ...(signal ? { signal } : {}),
  });
  return parsePeopleAdminFeed(xml, { host, company: entry.name, defaultLocation: entry.default_location }).map(normalize);
}
