// @ts-check
/**
 * CareerPuck source — a single-company ATS adapter for `tracked_companies:`.
 * Ported from the parent's providers/careerpuck.mjs (upstream #7126, CAR-312).
 *
 * Every employer has a board at `https://app.careerpuck.com/job-board/<permalink>`;
 * detection claims that board and any path under it, so a posting link
 * (`/job-board/<permalink>/job/<id>`) resolves to the board it belongs to.
 *
 * Data path: the board page is a client-side app whose HTML carries no
 * postings. The app loads its list from a public, anonymous JSON endpoint,
 * `GET https://api.careerpuck.com/v1/public/job-boards/<permalink>` (no cookie,
 * token or extra header), whose envelope holds `jobs[]` next to the board's
 * `employerProfile`, `departments` and `offices`. That one response carries
 * every posting with its full description, so a scan is ONE request and needs
 * no pagination — hence no page cap and no truncation marker. Only this public
 * endpoint is read; the authenticated `/v1/employers/...` routes answer 401
 * and are never used.
 *
 * Description: `content` is HTML that has been entity-escaped, with the
 * punctuation written as named references too (`&lt;h3&gt;`, `&semi;`,
 * `&comma;`, `&lpar;`). It is decoded once with the full WHATWG table
 * (`bareNumeric` mode) and then reduced to text by the shared htmlToText.
 *
 * Posting URL: `applyUrl`, the employer's own application link on its upstream
 * ATS (iCIMS, Workday, ...), when it is an https URL (Source Indexing Policy
 * rule 2: the shortest verifiable path to the employer). It is stored and never
 * fetched by this source. Otherwise the row's `publicUrl` on
 * `app.careerpuck.com` (https host only) is the fallback.
 *
 * Failure answers: an unknown permalink answers 404, which reaches the scanner
 * as a 404 naming the board (quarantine-eligible). A board with no open roles
 * answers 200 with `jobs: []`, which is an empty board. A 200 that no longer
 * speaks the `{ jobs: [] }` envelope THROWS (phase-2 rule: never a silent
 * healthy-but-empty board). Rows whose `status` is anything but `public` are
 * skipped.
 *
 * SSRF: the API origin is a fixed literal and the permalink is validated by
 * regex, so no URL from the payload is ever requested; every request goes
 * through the shared guarded transport with `redirect: 'error'`.
 *
 * Used by the careerpuck adapter (server/lib/portals/adapters/careerpuck.mjs).
 */
import { fetchJsonWithRetry } from '../http-json.mjs';
import { decodeEntities } from '../html-entities.mjs';
import { htmlToText } from '../html-to-text.mjs';
import { requireContainer, requireArray } from './_shape.mjs';

export const CAREERPUCK_APP_HOST = 'app.careerpuck.com';
const API_HOST = 'api.careerpuck.com';
const API_ORIGIN = `https://${API_HOST}`;

// `/job-board/<permalink>` — the permalink is the only part of the path read.
const BOARD_PATH_RE = /^\/job-board\/([A-Za-z0-9][A-Za-z0-9_-]{0,99})(?:\/|$)/;
// The public API path an adapter-built endpoint carries.
const API_PATH_RE = /^\/v1\/public\/job-boards\/([A-Za-z0-9][A-Za-z0-9_-]{0,99})$/;

export const meta = {
  value: 'careerpuck',
  label: 'CareerPuck',
  region: 'en',
};

/**
 * The board permalink of a `https://app.careerpuck.com/job-board/<permalink>`
 * URL, or null for any other URL. Port, query and fragment are ignored; a
 * permalink starting with `-`, an empty one or one with an escaped slash does
 * not match.
 * @param {unknown} raw
 * @returns {string | null}
 */
export function boardPermalinkOf(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  let parsed;
  try {
    parsed = new URL(raw.trim());
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' || parsed.hostname.toLowerCase() !== CAREERPUCK_APP_HOST) return null;
  const m = parsed.pathname.match(BOARD_PATH_RE);
  return m ? m[1] : null;
}

/**
 * The board permalink from the entry's `api` or `careers_url` — `api` first,
 * so an entry whose careers_url is a branded page can still pin the board.
 * @param {any} entry
 * @returns {string | null}
 */
export function resolvePermalink(entry) {
  for (const raw of [entry?.api, entry?.careers_url]) {
    const permalink = boardPermalinkOf(raw);
    if (permalink) return permalink;
  }
  return null;
}

/**
 * The public board API URL for a permalink. The origin is the fixed literal and
 * the permalink is percent-encoded, so nothing from the payload can move the
 * request off `api.careerpuck.com`.
 * @param {string} permalink
 */
export function careerpuckApiUrl(permalink) {
  return `${API_ORIGIN}/v1/public/job-boards/${encodeURIComponent(permalink)}`;
}

/**
 * Defence-in-depth check on the endpoint this source fetches: HTTPS, exactly
 * `api.careerpuck.com`, default port only.
 * @param {string} url
 */
export function assertCareerPuckUrl(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`careerpuck: invalid URL: ${url}`);
  }
  if (parsed.protocol !== 'https:') throw new Error(`careerpuck: URL must use HTTPS: ${url}`);
  if (parsed.hostname.toLowerCase() !== API_HOST) {
    throw new Error(`careerpuck: untrusted hostname "${parsed.hostname}" — must be ${API_HOST}`);
  }
  if (parsed.port !== '') throw new Error(`careerpuck: a non-default port is not allowed: ${url}`);
  return url;
}

/**
 * The permalink an adapter-built endpoint names, or null. Only the documented
 * public path counts, so an `/employers/` route can never be read even if a
 * caller hand-builds one.
 * @param {unknown} endpoint
 * @returns {string | null}
 */
export function permalinkOfEndpoint(endpoint) {
  if (typeof endpoint !== 'string' || !endpoint.trim()) return null;
  let parsed;
  try {
    parsed = new URL(endpoint.trim());
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' || parsed.hostname.toLowerCase() !== API_HOST) return null;
  const m = parsed.pathname.match(API_PATH_RE);
  return m ? m[1] : null;
}

/** @param {unknown} value */
function toEpochMs(value) {
  if (!value || typeof value !== 'string') return undefined;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? undefined : parsed;
}

/** @param {unknown} v */
function str(v) {
  return typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '';
}

/** "ABSENT BEATS WRONG" id coercion (parent _ids.mjs): a string or a number,
 *  trimmed, empty treated as absent. Private copy, as in turbohire/ashby. */
function coerceId(raw) {
  if (typeof raw !== 'string' && typeof raw !== 'number') return undefined;
  const s = String(raw).trim();
  return s === '' ? undefined : s;
}

/** Dedicated workplaceType field → 'remote' | 'hybrid' | 'onsite' | undefined
 *  (parent _workplace-type.mjs; private copy — web-ui has no shared helper). */
function workplaceField(val) {
  if (typeof val !== 'string') return {};
  const s = val.trim().toLowerCase();
  if (s === 'remote') return { workplaceType: 'remote' };
  if (s === 'hybrid') return { workplaceType: 'hybrid' };
  if (s === 'onsite' || s === 'on-site') return { workplaceType: 'onsite' };
  return {};
}

/** @param {unknown} raw */
function httpsUrl(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  try {
    const u = new URL(raw.trim());
    return u.protocol === 'https:' && u.hostname ? u.href : null;
  } catch {
    return null;
  }
}

/**
 * The posting URL: the employer's https `applyUrl`, else the row's `publicUrl`
 * (accepted only on an https `app.careerpuck.com` host), else null.
 * @param {any} row
 * @returns {string | null}
 */
export function postingUrl(row) {
  const apply = httpsUrl(row?.applyUrl);
  if (apply) return apply;
  const page = httpsUrl(row?.publicUrl);
  return page && new URL(page).hostname.toLowerCase() === CAREERPUCK_APP_HOST ? page : null;
}

/**
 * Plain text of the entity-escaped `content` HTML.
 * @param {unknown} content
 * @returns {string}
 */
export function descriptionText(content) {
  if (typeof content !== 'string' || !content) return '';
  return htmlToText(decodeEntities(content, { bareNumeric: true }));
}

/**
 * Map one API row to a parent-shaped posting, or null when it is not public or
 * lacks a title or a usable posting URL. `listingIdentity` is the posting's
 * ATS-native identity, present only for a usable payload permalink.
 * @param {any} row
 * @param {string} companyName
 * @param {string} permalink board permalink, for `listingIdentity`
 */
export function parseCareerPuckJob(row, companyName, permalink) {
  if (!row || typeof row !== 'object') return null;
  if (row.status !== 'public') return null;
  const title = str(row.title);
  const url = postingUrl(row);
  if (!title || !url) return null;
  /** @type {Record<string, any>} */
  const job = { title, url, company: companyName, location: str(row.location) };
  const postedAt = toEpochMs(row.postedAt);
  if (postedAt !== undefined) job.postedAt = postedAt;
  const description = descriptionText(row.content);
  if (description) job.description = description;
  const requisitionId = coerceId(row.requisitionId);
  if (requisitionId) job.requisitionId = requisitionId;
  const language = str(row.language);
  if (language) job.language = language;
  Object.assign(job, workplaceField(row.workplaceType));
  const postingId = typeof row.permalink === 'string' && row.permalink && row.permalink === row.permalink.trim()
    ? row.permalink
    : '';
  if (postingId && !/[\u0000-\u001f\u007f]/.test(postingId)) {
    job.listingIdentity = { ats_provider: 'careerpuck', board_slug: permalink, posting_id: postingId };
  }
  return job;
}

/**
 * Read the board response. Returns `[]` for a present, empty `jobs` array and
 * THROWS when the body is not the documented `{ jobs: [] }` envelope — naming
 * the keys it got, so a shape change never reads as an empty board.
 * @param {any} json
 * @param {string} companyName
 * @param {string} permalink
 * @returns {Array<Record<string, any>>}
 */
export function parseCareerPuckBoard(json, companyName, permalink) {
  const label = 'careerpuck: unexpected response — expected jobs[]';
  requireContainer(json, label, 'jobs');
  const rows = requireArray(json.jobs, label);
  const company = str(companyName) || str(json.employerProfile?.name);
  /** @type {Array<Record<string, any>>} */
  const jobs = [];
  const seen = new Set();
  for (const row of rows) {
    const job = parseCareerPuckJob(row, company, permalink);
    if (!job || seen.has(job.url)) continue;
    seen.add(job.url);
    jobs.push(job);
  }
  return jobs;
}

// The scanner row's workplace label is capitalized (the SPA filter reads it as
// a place of work, not an employment type).
const WORKPLACE_LABEL = /** @type {const} */ ({ remote: 'Remote', hybrid: 'Hybrid', onsite: 'Onsite' });

/**
 * The web-ui scan row for one parsed posting. `workplaceType` is capitalized
 * and absent becomes '', `date` is ISO (or ''), and `isRemote` follows the
 * workplaceType (or a location that says remote).
 * @param {Record<string, any>} row
 */
function normalize(row) {
  const workplaceType = WORKPLACE_LABEL[/** @type {'remote'|'hybrid'|'onsite'} */ (row.workplaceType)] || '';
  const isRemote = workplaceType === 'Remote' || /remote/i.test(row.location);
  return {
    id: `careerpuck-${row.url}`,
    title: row.title,
    company: row.company,
    url: row.url,
    salary: '',
    location: row.location || '',
    isRemote,
    workplaceType,
    relocates: false,
    date: typeof row.postedAt === 'number' ? new Date(row.postedAt).toISOString() : '',
    snippet: row.description || '',
    ...(row.description ? { description: row.description } : {}),
    ...(row.requisitionId !== undefined ? { requisitionId: row.requisitionId } : {}),
    ...(row.language !== undefined ? { language: row.language } : {}),
    ...(row.listingIdentity ? { listingIdentity: row.listingIdentity } : {}),
    source: 'careerpuck',
  };
}

/**
 * Fetch + normalize one CareerPuck board: one request to the public endpoint,
 * built from the permalink the endpoint or the entry names.
 *
 * @param {string} endpoint the API URL from buildEndpoint (re-derived here, so
 *   a hand-built URL cannot move the request)
 * @param {{ fetchImpl?: Function, signal?: AbortSignal, company?: any,
 *           sleep?: (ms: number) => Promise<void> }} [opts]
 * @returns {Promise<Array<object>>} normalized job rows
 */
export async function fetchCareerPuck(endpoint, opts = {}) {
  const { fetchImpl = fetch, signal, company = {}, sleep } = opts;
  const permalink = permalinkOfEndpoint(endpoint) ?? resolvePermalink(company);
  if (!permalink) {
    throw new Error(`careerpuck: no app.careerpuck.com/job-board/<permalink> in careers_url/api for ${company?.name}`);
  }
  const url = assertCareerPuckUrl(careerpuckApiUrl(permalink));
  let json;
  try {
    json = await fetchJsonWithRetry(fetchImpl, url, {
      redirect: 'error',
      headers: { accept: 'application/json' },
      ...(signal ? { signal } : {}),
      ...(sleep ? { sleep } : {}),
    });
  } catch (err) {
    if (/** @type {any} */ (err)?.status === 404) {
      const gone = new Error(`careerpuck: board "${permalink}" answered 404 — no such CareerPuck job board`);
      /** @type {any} */ (gone).status = 404;
      throw gone;
    }
    throw err;
  }
  return parseCareerPuckBoard(json, company?.name, permalink).map(normalize);
}
