// @ts-check
/**
 * d.vinci source — applicant tracking system by d.vinci HR-Systems GmbH
 * (parent `providers/dvinci.mjs`, upstream commit fafa70db3 / PR #8736).
 *
 * Every tenant publishes its open postings as one public, no-auth JSON array
 * at `{origin}/jobPublication/list.json`, the feed d.vinci documents for
 * embedding a job list into a careers site. The whole board arrives in one
 * response (no pagination) with the posting text, so `description` is filled
 * at no extra request.
 *
 * Hosts: tenants run on `<tenant>.dvinci-hr.com` (auto-detected) or on their
 * own domain (d.vinci's own careers site is dein-weg-zu.dvinci.de). A branded
 * host is never auto-detected: set `provider: dvinci` and the source reads
 * that host's feed, with the shared transport DNS guard (`guardResolvedHost`)
 * and `redirect: 'error'` as the SSRF protection. Either way only the
 * hostname is taken from the entry; the path is the source's own.
 *
 * Observed live 2026-12-07 upstream: hansgrohe.dvinci-hr.com (57 postings)
 * and dein-weg-zu.dvinci.de (1 posting) return the same row shape.
 *
 * Deviations from the parent provider for the web-ui source contract:
 *   - the fetch goes through the shared `fetchJsonWithRetry` (injected
 *     fetchImpl, `redirect: 'error'`, `maxBytes`); the parent's `ctx.fetchJson`
 *     and `ctx.timeoutMs` probe hooks have no web-ui counterpart (`http-json`
 *     has no per-call timeout; the scan applies its own entry timeout via
 *     `applyEntryTimeout`);
 *   - `htmlToText` caps `description` at `DESCRIPTION_CAP` (4000 chars) like
 *     every web-ui source, where the parent returns the whole text;
 *   - `parseDvinciResponse` keeps the parent's Job shape, then `normalize()`
 *     emits the web-ui scan row: `salary` as a display string, `date` as ISO,
 *     and `isRemote: false` / `workplaceType: ''` (the feed has no work-model
 *     field). Parent fields with no web-ui consumer (`locations[]`, `country`,
 *     `employmentType`, `department`, `team`) stay on the parse row and are
 *     not emitted on the scan row. `listingIdentity`, `language` and
 *     `requisitionId` ride the row like the other ATS ports.
 *
 * Used by the dvinci adapter (server/lib/portals/adapters/dvinci.mjs).
 */
import { fetchJsonWithRetry } from '../http-json.mjs';
import { htmlToText } from '../html-to-text.mjs';
import { countryNameFromIso } from './_country.mjs';
import { compensationCurrency, compensationPeriod, parseAnnualCompensation } from './_salary-text.mjs';

const DVINCI_HOST_RE = /^[a-z0-9][a-z0-9-]*\.dvinci-hr\.com$/;
const FEED_PATH = '/jobPublication/list.json';
// The feed carries every posting's full text: 1.3 MB for 57 postings (about
// 23 KB each, measured upstream 2026-12-07), so the shared 10 MB cap would
// fail a board past roughly 440 postings. 32 MB fits about 1,400.
export const DVINCI_MAX_BYTES = 32 * 1024 * 1024;
// Parity constant: web-ui's http-json has no per-call timeout option; the
// scan's per-entry timeout wraps this fetch instead.
export const DVINCI_TIMEOUT_MS = 30_000;

export const meta = {
  value: 'dvinci',
  label: 'd.vinci',
  region: 'en',
};

/**
 * The tenant origin (`https://<host>`) for an entry, or null. A
 * `*.dvinci-hr.com` host is always accepted; any other host only when the
 * entry names this source explicitly (`provider: dvinci`).
 * @param {any} entry
 * @returns {string | null}
 */
export function resolveOrigin(entry) {
  if (!entry || typeof entry !== 'object') return null;
  const rawApi = typeof entry.api === 'string' ? entry.api : '';
  const rawCareers = typeof entry.careers_url === 'string' ? entry.careers_url : '';
  const raw = (rawApi || rawCareers).trim();
  if (!raw) return null;
  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password) return null;
  const host = parsed.hostname.replace(/\.$/, '').toLowerCase();
  if (!host) return null;
  if (!DVINCI_HOST_RE.test(host) && entry.provider !== 'dvinci') return null;
  return `https://${host}`;
}

/**
 * The feed URL for a portal entry, or null when the entry names no d.vinci
 * board. Exported for the adapter.
 * @param {any} entry
 * @returns {string | null}
 */
export function buildFeedUrl(entry) {
  const origin = resolveOrigin(entry);
  return origin ? `${origin}${FEED_PATH}` : null;
}

/**
 * The normalized URL when `value` is an https URL without credentials, else ''.
 * @param {unknown} value
 */
function httpsUrl(value) {
  if (typeof value !== 'string') return '';
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' && !parsed.username && !parsed.password ? parsed.href : '';
  } catch {
    return '';
  }
}

/** @param {unknown} value @returns {number | undefined} */
function toEpochMs(value) {
  if (typeof value !== 'string' || !value) return undefined;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? undefined : parsed;
}

/** @param {unknown} raw @returns {string | undefined} */
function coerceId(raw) {
  if (typeof raw !== 'string' && typeof raw !== 'number') return undefined;
  const s = String(raw).trim();
  return s === '' ? undefined : s;
}

/** @param {unknown} raw @returns {string | undefined} */
function sourceLabel(raw) {
  if (typeof raw !== 'string') return undefined;
  const label = raw.replace(/[\s\p{Cc}]+/gu, ' ').trim();
  return label || undefined;
}

/**
 * Department/team fields (parent `_department-team.mjs` subset: this source
 * passes no team).
 * @param {unknown} department
 * @param {unknown} team
 */
function departmentTeamFields(department, team) {
  const departmentLabel = sourceLabel(department);
  const teamLabel = sourceLabel(team);
  return {
    ...(departmentLabel ? { department: departmentLabel } : {}),
    ...(teamLabel ? { team: teamLabel } : {}),
  };
}

// d.vinci's `workingTimes[].internalName` values map onto schema.org-style
// employment types (parent `_employment-type.mjs` subset used here).
const EMPLOYMENT_TYPES = /** @type {const} */ (['full_time', 'part_time', 'contract', 'temporary', 'internship']);
/**
 * @param {unknown} raw
 * @returns {{ employmentType?: string }}
 */
function employmentTypeField(raw) {
  if (typeof raw !== 'string') return {};
  const folded = raw
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  if (!folded) return {};
  if (EMPLOYMENT_TYPES.includes(/** @type {any} */ (raw.trim().toLowerCase()))) {
    return { employmentType: raw.trim().toLowerCase() };
  }
  const type = folded === 'full time' || folded === 'vollzeit' ? 'full_time'
    : folded === 'part time' || folded === 'teilzeit' ? 'part_time'
      : folded === 'contract' || folded === 'contractor' || folded === 'freelance' || folded === 'freelancer' ? 'contract'
        : folded === 'temporary' || folded === 'temp' || folded === 'fixed term' ? 'temporary'
          : folded === 'intern' || folded === 'internship' || folded === 'praktikum' ? 'internship'
            : undefined;
  return type ? { employmentType: type } : {};
}

// d.vinci's preformatted salaryRange is written in the tenant's language:
// "88,000.00 to 102,000.00 EUR gross per year" or "50.000,00 bis 65.000,00
// EUR brutto pro Jahr". Rewrite the range/period/gross words into the form
// the shared salary-text parser reads (web-ui's copy knows English pay
// periods only), then require an annual period.
function normalizeSalaryText(text) {
  return String(text)
    .replace(/\s+(?:to|bis|à|a|tot|till|do)\s+(?=\d)/i, ' - ')
    .replace(/\b(?:gross|brutto|brut|bruto|lordo)\b/gi, ' ')
    .replace(/\b(?:pro\s+jahr|im\s+jahr|j[äa]hrlich|per\s+annum|annual(?:ly)?|yearly)\b/gi, ' per year ')
    .replace(/\b(?:pro\s+monat|im\s+monat|monatlich|monthly)\b/gi, ' per month ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Annual salary from d.vinci's preformatted range ("88,000.00 to 102,000.00
 * EUR gross per year", "50.000,00 bis 65.000,00 EUR brutto pro Jahr").
 * Undefined for any other period or text without two figures.
 * @param {unknown} text
 */
export function parseDvinciSalary(text) {
  if (typeof text !== 'string' || !text.trim()) return undefined;
  const normalized = normalizeSalaryText(text);
  if (compensationPeriod(normalized) !== 'annual') return undefined;
  const amount = parseAnnualCompensation(normalized);
  if (!amount || !(amount.max > 0)) return undefined;
  const currency = compensationCurrency(text);
  return { min: amount.min, max: amount.max, ...(currency ? { currency } : {}) };
}

/**
 * Parse a d.vinci `jobPublication/list.json` response. Exported for unit tests.
 *
 * Shape (one row per publication):
 *   [{ id, language, position, jobPublicationURL, applicationFormURL?, startDate?,
 *      introduction?, tasks?, profile?, weOffer?,
 *      jobOpening: { reference?, department?, salaryRange?,
 *                    workingTimes?: [{ internalName }],
 *                    locations?: [{ name, country?: { name, isoA2 } }], location? } }]
 *
 * - url: the absolute `jobPublicationURL`, https only; when it is null, the
 *   `applicationFormURL` without its `/apply` suffix.
 * - postedAt: the publication's `startDate` when set. `jobOpening.createdDate`
 *   is when the requisition was opened, often months before publication, so it
 *   is not used.
 * - listingIdentity: the publication `id`; `requisitionId`: the employer's
 *   `jobOpening.reference`.
 *
 * @param {any} json
 * @param {string} companyName
 * @param {string} host  The tenant hostname, the board namespace of listingIdentity.
 */
export function parseDvinciResponse(json, companyName, host) {
  // [] is an empty board. Any other body is a changed or failing feed and must
  // not read as a board with no open roles.
  if (!Array.isArray(json)) {
    const got = json && typeof json === 'object' ? Object.keys(json).join(', ') : json === null ? 'null' : typeof json;
    throw new Error(`dvinci: unexpected response for ${companyName} — expected an array of publications, got: [${got}]`);
  }
  const out = [];
  for (const j of json) {
    if (!j || typeof j !== 'object') continue;
    const title = typeof j.position === 'string' ? j.position.trim() : '';
    if (!title) continue;

    // A tenant that turns off d.vinci's posting pages sends jobPublicationURL
    // null (heo-jobs.dvinci-hr.com, all 36 postings, 2026-12-07). The form URL
    // without `/apply` is then the posting's address, which d.vinci forwards to
    // its application entry page.
    const formUrl = httpsUrl(j.applicationFormURL);
    const url = httpsUrl(j.jobPublicationURL)
      || (/\/jobs\/\d+\/apply$/.test(formUrl) ? formUrl.slice(0, -'/apply'.length) : '');
    if (!url) continue;

    const opening = j.jobOpening && typeof j.jobOpening === 'object' ? j.jobOpening : {};
    const places = Array.isArray(opening.locations) ? opening.locations : [];
    const locations = places
      .map((l) => (l && typeof l.name === 'string' ? l.name.trim() : ''))
      .filter(Boolean);
    // The places carry only city names; the country name lets location_filter
    // admit them. The feed localizes `country.name` per request ("Germany" to
    // curl, "Deutschland" to Node's fetch, observed upstream 2026-12-07), so the
    // English name comes from the ISO code, the localized one only when the code
    // is unusable.
    const codes = [...new Set(places
      .map((l) => (l && countryNameFromIso(l.country?.isoA2) ? l.country.isoA2.trim().toUpperCase() : ''))
      .filter(Boolean))];
    const countries = [...new Set(places
      .map((l) => (l ? countryNameFromIso(l.country?.isoA2)
        || (typeof l.country?.name === 'string' ? l.country.name.trim() : '') : ''))
      .filter(Boolean))];
    const cityText = locations.length ? locations.join(', ')
      : typeof opening.location === 'string' ? opening.location.trim() : '';
    const location = [cityText, ...countries].filter(Boolean).join(', ');

    const description = htmlToText(
      [j.introduction, j.tasks, j.profile, j.weOffer].filter((s) => typeof s === 'string' && s.trim()).join('\n'),
    );
    // d.vinci publication ids are positive integers; anything else gets no identity.
    const postingId = Number.isSafeInteger(j.id) && j.id > 0 ? String(j.id) : undefined;
    const requisitionId = coerceId(opening.reference);
    const workingTimes = Array.isArray(opening.workingTimes)
      ? opening.workingTimes.map((w) => w?.internalName).filter((v) => typeof v === 'string')
      : [];
    const postedAt = toEpochMs(j.startDate);
    const salary = parseDvinciSalary(opening.salaryRange);

    out.push({
      title,
      url,
      company: companyName,
      location,
      ...(locations.length ? { locations } : {}),
      ...(codes.length === 1 ? { country: codes[0] } : {}),
      ...(description ? { description } : {}),
      ...(postedAt !== undefined ? { postedAt } : {}),
      ...(salary ? { salary } : {}),
      ...(typeof j.language === 'string' && j.language.trim() ? { language: j.language.trim() } : {}),
      ...(requisitionId ? { requisitionId } : {}),
      ...(postingId ? { listingIdentity: { ats_provider: 'dvinci', board_slug: host, posting_id: postingId } } : {}),
      // A posting offered "full or part time" lists both; that names no single type.
      ...(workingTimes.length === 1 ? employmentTypeField(workingTimes[0]) : {}),
      ...departmentTeamFields(opening.department, undefined),
    });
  }
  return out;
}

/** Display string for the scanner's salary field (`88000 - 102000 EUR`). */
function salaryString(salary) {
  if (!salary || typeof salary !== 'object') return '';
  const min = Number.isFinite(salary.min) ? salary.min : undefined;
  const max = Number.isFinite(salary.max) ? salary.max : undefined;
  if (min === undefined && max === undefined) return '';
  const span = min !== undefined && max !== undefined && min !== max
    ? `${min} - ${max}`
    : String(min ?? max);
  return salary.currency ? `${span} ${salary.currency}` : span;
}

/** The web-ui scan row for one parsed posting. */
function normalize(row) {
  const postingId = row.listingIdentity?.posting_id;
  return {
    id: `dvinci-${postingId || row.url}`,
    title: row.title,
    company: row.company || '',
    url: row.url,
    salary: salaryString(row.salary),
    location: row.location || '',
    // The feed carries no work-model field.
    isRemote: false,
    workplaceType: '',
    relocates: false,
    date: typeof row.postedAt === 'number' ? new Date(row.postedAt).toISOString() : '',
    snippet: row.description || '',
    ...(row.description ? { description: row.description } : {}),
    ...(row.language !== undefined ? { language: row.language } : {}),
    ...(row.requisitionId !== undefined ? { requisitionId: row.requisitionId } : {}),
    ...(row.listingIdentity ? { listingIdentity: row.listingIdentity } : {}),
    source: 'dvinci',
  };
}

/**
 * Fetch + normalize one d.vinci board feed. One request covers the whole board.
 *
 * @param {string} endpoint the feed URL from buildEndpoint (re-derived here from
 *   the portal entry or the vendor host; any other path is ignored).
 * @param {{ fetchImpl?: Function, signal?: AbortSignal, company?: any,
 *           sleep?: (ms: number, signal?: AbortSignal) => Promise<unknown> }} [opts]
 * @returns {Promise<Array<object>>} normalized job rows
 */
export async function fetchDvinci(endpoint, opts = {}) {
  const { fetchImpl = fetch, signal, company = {}, sleep } = opts;
  const entry = company && typeof company === 'object' ? company : {};
  let origin = resolveOrigin(entry);
  if (!origin && typeof endpoint === 'string') {
    // The adapter has already validated the vendor host; a direct call with a
    // tenant feed URL is still held to the tenant host pattern.
    try {
      const parsed = new URL(endpoint);
      if (parsed.protocol === 'https:' && !parsed.username && !parsed.password) {
        const host = parsed.hostname.replace(/\.$/, '').toLowerCase();
        if (DVINCI_HOST_RE.test(host)) origin = `https://${host}`;
      }
    } catch {
      // fall through to the guard error
    }
  }
  if (!origin) {
    throw new Error(`dvinci: cannot derive the feed URL for ${entry.name ?? 'entry'} — use an https <tenant>.dvinci-hr.com URL, or set provider: dvinci for a branded host`);
  }
  const feedUrl = `${origin}${FEED_PATH}`;
  // redirections stay on the resolved host (SSRF). The one request is the
  // whole board, so a transient 429/5xx is retried by fetchJsonWithRetry
  // rather than losing the board for the run.
  const json = await fetchJsonWithRetry(fetchImpl, feedUrl, {
    redirect: 'error',
    maxBytes: DVINCI_MAX_BYTES,
    ...(signal ? { signal } : {}),
    ...(sleep ? { sleep } : {}),
  });
  return parseDvinciResponse(json, entry.name, new URL(origin).hostname).map(normalize);
}
