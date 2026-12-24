// @ts-check
/**
 * Getro source — VC "talent network" portfolio job boards (jobs at a fund's
 * portfolio companies). Powers b2venture, Earlybird, Point Nine, Speedinvest,
 * Cherry, HV Capital, Atomico, and many other VC boards.
 *
 * Built to the web-ui source contract (rich job objects + `meta` for
 * auto-discovery). The public search API is:
 *   POST https://api.getro.com/api/v2/collections/{collection_id}/search/jobs
 *   body: {"hitsPerPage":N,"page":P}
 *   -> { results: { jobs: [ {title,url,organization:{name},locations[],created_at} ], count } }
 *
 * A board's numeric collection_id is the `network.id` embedded in the board
 * page's __NEXT_DATA__. Set it explicitly on the portal entry, OR leave it out
 * and give the board's own `careers_url` — the id then auto-resolves from a
 * single SSRF-safe GET of that page, so a board can be tracked by URL alone
 * with no manual id lookup (read here via `opts.company`, like tencent.mjs):
 *
 *   tracked_companies:
 *     - name: b2venture (portfolio)
 *       provider: getro
 *       getro_collection: 4283                    # explicit id (skips the GET)
 *       careers_url: https://jobs.b2venture.vc
 *       enabled: true
 *     - name: earlybird (portfolio)
 *       provider: getro
 *       careers_url: https://jobs.earlybird.com   # id auto-resolves from here
 *       enabled: true
 *
 * These boards are large (1000-2000 jobs) but the API returns them
 * created_at-DESCENDING (newest first), so we paginate newest-first and STOP
 * once postings fall older than `getro_max_age_days` (a pinned `featured`
 * posting sits above that order and does not count). That is a PAGINATION BOUND
 * for efficiency (don't page through 2000 stale jobs); each job still carries a
 * `date` for downstream freshness handling. The bound default (90d) is
 * deliberately wide. `getro_max_pages` (default 40, hard cap 200) is a request
 * safety cap; a walk that reaches it with postings left warns, naming the
 * entry (parent #6433). Jobs with no created_at are kept ("missing data = pass").
 *
 * Host-pinned to api.getro.com + HTTPS + `redirect:'error'` (SSRF-safe). Used by
 * the getro adapter (server/lib/portals/adapters/getro.mjs).
 */
import { fetchJsonWithRetry, delay } from '../http-json.mjs';
import { safeGet } from '../safe-fetch.mjs';
import { withTimeout } from '../fetch-timeout.mjs';
import { requireArray } from './_shape.mjs';
import { markTruncated } from '../board-truncation.mjs';

export const API_BASE = 'https://api.getro.com/api/v2/collections';
const TRUSTED_HOST = 'api.getro.com';
const HITS_PER_PAGE = 20;        // the API hard-caps page size at 20
const DEFAULT_MAX_PAGES = 40;    // safety cap: 40 x 20 = 800 newest jobs/board
// Ceiling on the per-entry `getro_max_pages` override. Without it a typo'd or
// hostile portals.yml value (getro_max_pages: 10000) turns one board into
// 10k sequential API calls against a third party.
const HARD_MAX_PAGES = 200;      // 200 x 20 = 4000 newest jobs/board
const DEFAULT_MAX_AGE_DAYS = 90; // pagination bound only; the global filter does the real cut
// ECMA-262 max representable Date (±8.64e15 ms). Beyond it toISOString()
// throws RangeError — one garbage created_at must drop one row's date, not
// abort the whole board.
const MAX_EPOCH_MS = 8_640_000_000_000_000;

export const meta = {
  value: 'getro',
  label: 'Getro',
  region: 'en',
};

/**
 * Getro returns `created_at` as Unix seconds, but older boards have been seen
 * emitting ISO strings, so both shapes are handled. Non-positive values return
 * null: the pagination cutoff treats null as "undated, keep", whereas a 0 would
 * read as 1970 and stop the walk on the first malformed row. Exported for tests.
 * @param {unknown} value
 * @returns {number|null} epoch milliseconds, or null when unusable
 */
export function toEpochMs(value) {
  if (value == null || value === '') return null;
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || value <= 0) return null;
    // Values below 1e12 are Unix seconds; at or above, already ms. An epoch
    // past the max date must return null (row keeps its date empty) rather
    // than survive into new Date(ms).toISOString() and RangeError the board.
    const ms = value < 1_000_000_000_000 ? value * 1000 : value;
    return ms <= MAX_EPOCH_MS ? ms : null;
  }
  if (typeof value !== 'string') return null;
  const ms = Date.parse(value);
  return Number.isNaN(ms) || ms <= 0 || ms > MAX_EPOCH_MS ? null : ms;
}

/**
 * Resolve a board's numeric collection id from the portal entry. The id is
 * interpolated straight into the API URL, so anything non-numeric is rejected
 * (an injection-ish value like "4283/../x" must never build a URL). Exported
 * for tests.
 * @param {{ getro_collection?: unknown }} [entry]
 * @returns {string|null}
 */
export function resolveCollection(entry) {
  const id = entry?.getro_collection;
  if (id == null) return null;
  const s = String(id).trim();
  if (!/^\d+$/.test(s)) return null;
  return s;
}

/**
 * The board's own careers page URL from the portal entry, validated to be
 * HTTPS. This is the page auto-resolution GETs to read the embedded collection
 * id. HTTP / other schemes and unparseable values return null (HTTPS is
 * required so the fetch can't be downgraded and can't reach a bare-scheme
 * target). Exported for tests.
 * @param {{ careers_url?: unknown }} [entry]
 * @returns {string|null} the normalized https URL, or null
 */
export function httpsCareersUrl(entry) {
  const raw = entry?.careers_url;
  if (typeof raw !== 'string' || !raw.trim()) return null;
  let u;
  try { u = new URL(raw.trim()); } catch { return null; }
  return u.protocol === 'https:' ? u.href : null;
}

/**
 * Extract a board's numeric collection id (`network.id`) from the `__NEXT_DATA__`
 * blob embedded in a Getro board page. Getro boards are Next.js apps that
 * serialize the board's network — including its numeric id — into a
 * `<script id="__NEXT_DATA__" type="application/json">…</script>` tag. Returns
 * an all-digit string, or null when the page doesn't carry the expected shape
 * (a truncated/blocked page, a redesign, or a non-Getro page). Exported for tests.
 * @param {unknown} html
 * @returns {string|null}
 */
export function extractCollectionId(html) {
  if (typeof html !== 'string') return null;
  // Match on the id attribute alone — tolerant of attribute reordering, extra
  // attributes (e.g. a CSP nonce), whitespace around '=', and either quote
  // style. A literal space before `id` stops a `data-id="__NEXT_DATA__"`
  // attribute from false-matching (a bare \b also fires on the `-`→`i` seam).
  const m = html.match(/<script\b[^>]*\sid\s*=\s*["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/);
  if (!m) return null;
  let data;
  try { data = JSON.parse(m[1]); } catch { return null; }
  const id = data?.props?.pageProps?.network?.id;
  if (typeof id === 'string' && /^\d+$/.test(id) && /[1-9]/.test(id)) return id;
  if (typeof id === 'number' && Number.isInteger(id) && id > 0) return String(id);
  return null;
}

// Bounds on the careers-page HTML read to auto-resolve a collection id. Getro
// board HTML embeds every listing in __NEXT_DATA__, so a big board's page can
// run to a few MB; 6 MB comfortably covers real boards while keeping the read
// bounded (safeGet also caps memory this way). 15s bounds the whole GET.
const CAREERS_HTML_MAX_BYTES = 6_000_000;
const CAREERS_FETCH_TIMEOUT_MS = 15_000;

/**
 * Resolve the numeric collection id for a Getro entry. An explicit numeric
 * `getro_collection` always wins with no network call. Otherwise, when the
 * entry carries an HTTPS `careers_url`, the board page is fetched through the
 * SSRF-safe `safeGet` (DNS-pinned, redirect-validated, size-capped) and its
 * embedded `network.id` is used — so a board can be tracked by URL alone. Any
 * failure (non-https url, non-200, blocked/absent __NEXT_DATA__, network error)
 * resolves to null; the caller turns null into a helpful, actionable error.
 * Exported for tests; `opts.safeGetImpl` is injectable (defaults to safeGet),
 * `opts.timeoutMs` overrides the 15s deadline (test hook).
 * @param {any} entry
 * @param {{ safeGetImpl?: Function, signal?: AbortSignal, timeoutMs?: number }} [opts]
 * @returns {Promise<string|null>}
 */
export async function resolveCollectionId(entry, opts = {}) {
  const explicit = resolveCollection(entry);
  if (explicit) return explicit;

  const careersUrl = httpsCareersUrl(entry);
  if (!careersUrl) return null;

  const get = opts.safeGetImpl || safeGet;
  // safeGet ignores `timeoutMs` whenever a `signal` is present — and the
  // scanner always passes one — so the 15s bound below was DEAD and a stalled
  // careers_url held the worker until the scanner's own (much longer) signal
  // fired, or forever. Combine the caller's signal with a hard deadline
  // instead: withTimeout always returns a set signal, so the deadline always
  // applies, and an upstream abort still cancels immediately.
  const timeoutMs = Number.isFinite(opts.timeoutMs) && opts.timeoutMs > 0
    ? opts.timeoutMs
    : CAREERS_FETCH_TIMEOUT_MS;
  const deadline = withTimeout(opts.signal, timeoutMs);
  let res;
  try {
    res = await get(careersUrl, {
      signal: deadline.signal,
      timeoutMs,
      maxBytes: CAREERS_HTML_MAX_BYTES,
      headers: { accept: 'text/html' },
    });
  } catch {
    return null; // fail-soft: unreachable/blocked board → caller decides it's fatal
  } finally {
    deadline.clear();
  }
  if (!res || res.status !== 200 || typeof res.text !== 'string') return null;
  return extractCollectionId(res.text);
}

/**
 * Defence-in-depth host guard on the search URL. The collection id is validated
 * by resolveCollection before it reaches here; this pins the host + scheme so a
 * built URL can never point off api.getro.com. Throws on failure. Exported for
 * tests.
 * @param {string} url
 * @returns {string} the same URL if valid
 */
export function assertGetroUrl(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`getro: invalid URL: ${url}`);
  }
  if (parsed.protocol !== 'https:') throw new Error(`getro: URL must use HTTPS: ${url}`);
  if (parsed.hostname !== TRUSTED_HOST) {
    throw new Error(`getro: untrusted hostname "${parsed.hostname}" — must be ${TRUSTED_HOST}`);
  }
  return url;
}

// Stable, dependency-free 32-bit hash (djb2/xor) → base36. Only needs to be
// stable for a given url; dedup is done on the url itself, so the id is a
// convenience handle, not the identity key.
/** @param {string} s */
function hashUrl(s) {
  let h = 5381;
  for (let i = 0; i < s.length; i += 1) {
    h = (Math.imul(h, 33) ^ s.charCodeAt(i)) >>> 0;
  }
  return h.toString(36);
}

/**
 * Derive the workplace signal for a Getro job. Getro exposes remoteness as a
 * boolean `remote` flag, a `work_mode: 'remote'` field, or purely in the
 * location text ("Remote - US"), so all are honoured; on-site
 * is only asserted when there is a location to assert it about (an empty
 * location stays unknown, "missing = pass"). Exported for tests.
 * @param {any} job
 * @param {string} [location]
 * @returns {{ isRemote: boolean, workplaceType: string }}
 */
export function deriveWorkplace(job, location = '') {
  const flag = Boolean(
    job && (job.remote === true || job.remote === 'true'
      || job.workplace_type === 'remote' || job.workplaceType === 'remote'
      || job.work_mode === 'remote'),
  );
  const loc = String(location || '');
  const isRemote = flag || /\bremote\b/i.test(loc);
  const workplaceType = isRemote ? 'Remote' : (loc ? 'Onsite' : '');
  return { isRemote, workplaceType };
}

/**
 * Build the salary DISPLAY STRING from a Getro job's compensation fields.
 * web-ui's job shape carries salary as a string that the client
 * `Skills.parseSalaryRange` re-parses, so this follows the same remotli/lever
 * string convention. Only an ANNUAL figure is emitted: an hourly/monthly
 * `compensation_period` would read as a wildly-off yearly number in the filter,
 * so those return '' ("missing = pass"). Amounts are cents → whole units.
 * Exported for tests.
 * @param {any} job
 * @returns {string}
 */
export function getroSalary(job) {
  const period = typeof job?.compensation_period === 'string' ? job.compensation_period.trim().toLowerCase() : '';
  if (period && period !== 'year') return '';
  const minCents = Number(job?.compensation_amount_min_cents);
  const maxCents = Number(job?.compensation_amount_max_cents);
  const min = Number.isFinite(minCents) && minCents > 0 ? Math.round(minCents / 100) : null;
  const max = Number.isFinite(maxCents) && maxCents > 0 ? Math.round(maxCents / 100) : null;
  if (min == null && max == null) return '';
  const currency = typeof job?.compensation_currency === 'string' ? job.compensation_currency.trim().toUpperCase() : '';
  const cur = currency ? ` ${currency}` : '';
  if (min != null && max != null) return `${Math.min(min, max)}–${Math.max(min, max)}${cur}`;
  if (min != null) return `≥ ${min}${cur}`;
  return `≤ ${max}${cur}`;
}

/**
 * All known locations joined (not just the first). Getro boards commonly list
 * several offices for one role; showing only `locations[0]`
 * dropped the rest. Falls back to `searchable_locations` when `locations` is
 * empty. Remoteness is carried separately by deriveWorkplace/workplaceType, so
 * the location string stays the real places only. Exported for tests.
 * @param {any} job
 * @returns {string}
 */
export function getroLocation(job) {
  const fromArray = (arr) => (Array.isArray(arr)
    ? arr.filter((l) => typeof l === 'string' && l.trim()).map((l) => l.trim())
    : []);
  const parts = fromArray(job?.locations);
  return (parts.length > 0 ? parts : fromArray(job?.searchable_locations)).join(', ');
}

/**
 * Normalize a single Getro job row into the web-ui rich job shape, or null when
 * it is not ingestible (no url — url is the dedup key). Exported for tests.
 *
 * Field mapping:
 *   - company:  the PORTFOLIO employer (`organization.name`), NOT the fund —
 *               falls back to `organization_name`, then the portal entry name.
 *   - location: ALL of `locations` (or `searchable_locations`), comma-joined.
 *   - salary:   annual `compensation_amount_min/max_cents` → display string.
 *   - date:     `created_at` (Unix seconds or ISO) → ISO string, else ''.
 *
 * @param {any} job
 * @param {string} [fallbackCompany] the portal entry name (opts.company.name)
 * @param {number|null} [createdMs] pre-computed epoch ms (avoids re-parsing)
 */
export function normalizeGetroJob(job, fallbackCompany = '', createdMs) {
  if (!job || typeof job !== 'object') return null;
  const rawUrl = typeof job.url === 'string' ? job.url.trim() : '';
  if (!rawUrl) return null;
  // The url is the dedup key and the only apply target — anything that does
  // not parse as an https URL (http downgrade, javascript:, junk) is never a
  // posting. Drop the row rather than ship the scheme unchecked.
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:') return null;
  const url = parsed.href;

  const title = typeof job.title === 'string' ? job.title.trim() : '';
  const ms = createdMs === undefined ? toEpochMs(job.created_at) : createdMs;

  const orgName = job.organization && typeof job.organization.name === 'string'
    ? job.organization.name.trim() : '';
  const orgNameFlat = typeof job.organization_name === 'string' ? job.organization_name.trim() : '';
  const company = orgName
    || orgNameFlat
    || (typeof fallbackCompany === 'string' ? fallbackCompany.trim() : '')
    || '';

  const location = getroLocation(job);

  const { isRemote, workplaceType } = deriveWorkplace(job, location);

  return {
    id: `getro-${hashUrl(url)}`,
    title,
    company,
    url,
    salary: getroSalary(job),
    location,
    isRemote,
    workplaceType,
    relocates: false,
    // Guarded again here (not only in toEpochMs) because createdMs can arrive
    // pre-computed from the caller — an out-of-range value stays ''.
    date: ms != null && ms <= MAX_EPOCH_MS ? new Date(ms).toISOString() : '',
    snippet: '',
    source: 'getro',
  };
}

/**
 * Fetch + normalize a Getro collection's jobs, paginating newest-first.
 *
 * Config is read from `opts.company`: `getro_collection` (numeric id) OR an
 * https `careers_url` the id auto-resolves from (one of the two is required),
 * `getro_max_pages` (default 40, hard cap 200), `getro_max_age_days`
 * (default 90, pagination bound; 0 disables the cutoff).
 *
 * Dead-board contract: the first (page 0) request failing THROWS — an
 * unreachable board is unreachable, not empty, so scan/portal-health record a
 * real failure. A later page failing after ≥1 successful page keeps the
 * partials already collected (a transient page-N blip must not discard them nor
 * quarantine a live board). An empty jobs array ends the walk normally.
 *
 * `endpoint` is accepted for the adapter contract; the fetch URL is
 * (re)built from the validated collection id so the host-pin is enforced at the
 * fetch boundary regardless of caller.
 *
 * @param {string} endpoint search endpoint from buildEndpoint (informational)
 * @param {{ fetchImpl?: Function, signal?: AbortSignal, company?: any }} [opts]
 */
export async function fetchGetro(endpoint, opts = {}) {
  const { fetchImpl = fetch, signal, company = {}, safeGetImpl, sleep = delay } = opts;
  const id = await resolveCollectionId(company, { safeGetImpl, signal });
  if (!id) {
    throw new Error(
      `getro: ${company?.name || 'entry'} needs a numeric 'getro_collection' or a resolvable https 'careers_url' to scan a Getro board`,
    );
  }
  const apiUrl = assertGetroUrl(`${API_BASE}/${id}/search/jobs`);

  const rawMaxPages = company?.getro_max_pages;
  const maxPages = Number.isInteger(rawMaxPages) && rawMaxPages > 0
    ? Math.min(rawMaxPages, HARD_MAX_PAGES)
    : DEFAULT_MAX_PAGES;
  const rawMaxAge = company?.getro_max_age_days;
  const maxAgeDays = Number.isFinite(rawMaxAge) && rawMaxAge >= 0 ? rawMaxAge : DEFAULT_MAX_AGE_DAYS;
  const cutoffMs = maxAgeDays > 0 ? Date.now() - maxAgeDays * 86_400_000 : 0;

  const fallbackCompany = (company && typeof company.name === 'string') ? company.name : '';

  const out = [];
  const seen = new Set();
  let total = Infinity;
  let succeededOnce = false;
  // Declared outside the loop so the cap check below can tell a walk that
  // used every page it was allowed from one that ended on its own: every
  // `break` leaves `page` below `maxPages` (parent #6433).
  let page = 0;
  // Rows the API returned on the last page read, before any is dropped: a
  // short last page means the board ended there, whatever the cap.
  let lastPageRows = 0;
  // Why the walk stopped before the board's end, if it did; null otherwise.
  /** @type {'page-cap' | 'fetch-error' | 'unrecognised-page' | null} */
  let partialReason = null;
  for (; page < maxPages && page * HITS_PER_PAGE < total; page += 1) {
    let json;
    try {
      // Transient per-page failures (429/5xx/network) retry through the shared
      // helper; the sleep is injectable so tests run without backoff waits.
      json = await fetchJsonWithRetry(fetchImpl, apiUrl, {
        method: 'POST',
        // apiUrl is pinned to api.getro.com (https); redirect:'error' refuses a
        // 3xx to a private/metadata IP (matches every other source).
        redirect: 'error',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ hitsPerPage: HITS_PER_PAGE, page }),
        signal,
        sleep,
      });
    } catch (err) {
      // Dead-board contract: page 0 failing (nothing collected) propagates; a
      // later page failing after ≥1 success keeps the partials already gathered.
      if (!succeededOnce) throw err;
      // The truncation warning names the failed page in 1-based numbering, the
      // pages the walk planned to read, and the requests really made for that
      // page (#6465). err.attempts is the real request count: a non-retryable
      // error ends the retry loop after one attempt. A rejection that is not an
      // object cannot carry the count, so the warning says it is unknown.
      const attempts = err?.attempts;
      const attemptsText = attempts === undefined
        ? 'an unknown number of attempts'
        : `${attempts} attempt${attempts === 1 ? '' : 's'}`;
      const pagesToFetch = Math.min(maxPages, Math.ceil(total / HITS_PER_PAGE));
      console.error(`⚠️  getro: ${company?.name || id} truncated at page ${page + 1} of ${pagesToFetch} after ${attemptsText} (${out.length} jobs): ${err?.cause || err?.message || err}`);
      partialReason ??= 'fetch-error';
      break;
    }
    succeededOnce = true;

    // Page-1 shape guard (FULL-M3): a 200 without a results.jobs array is a
    // dead API reading as "0 postings", not an empty board. Later pages keep
    // the partials (same idiom as the catch below).
    const results = json?.results || {};
    let jobs;
    if (page === 0) {
      jobs = requireArray(results.jobs, 'Getro results.jobs');
    } else if (Array.isArray(results.jobs)) {
      jobs = results.jobs;
    } else {
      console.error(`⚠️  getro: ${company?.name || id} truncated at page ${page + 1} (${out.length} jobs kept): response lost the results.jobs array`);
      partialReason ??= 'unrecognised-page';
      break;
    }
    if (typeof results.count === 'number') total = results.count;
    lastPageRows = jobs.length;
    if (jobs.length === 0) break;

    let reachedOld = false;
    for (const j of jobs) {
      const url = typeof j?.url === 'string' ? j.url.trim() : '';
      if (!url) continue;
      // Jobs are newest-first; a dated posting older than the cutoff (and
      // everything after it) is stale. Keep undated jobs (missing = pass).
      // A board can pin `featured` postings above that order: Earlybird's
      // first page opened with pins 10, 91 and 152 days old over postings
      // two days old (2026-11-02). An old pin is dropped like any old posting,
      // but it says nothing about the pages after it, so it does not stop
      // the walk.
      const createdMs = toEpochMs(j.created_at);
      if (cutoffMs > 0 && createdMs != null && createdMs < cutoffMs) {
        if (j.featured !== true) reachedOld = true;
        continue;
      }
      if (seen.has(url)) continue;
      seen.add(url);
      const normalized = normalizeGetroJob(j, fallbackCompany, createdMs);
      if (normalized) out.push(normalized);
    }
    // Once we've crossed the age cutoff, all later pages are older still.
    if (reachedOld) break;
  }

  // The page cap ended the walk while the board still had postings left, so
  // the list is partial: every allowed page was read, the last one was full,
  // and the board's count (when it gives one) says more remain (parent
  // #6433). A short last page means the board ended there, with or without a
  // count. (The parent also stays silent when a ctx.maxPages health-probe cap
  // cut the walk; web-ui has no probe path through the source, so there is
  // nothing to exempt here.)
  if (page >= maxPages && lastPageRows >= HITS_PER_PAGE && page * HITS_PER_PAGE < total) {
    const of = Number.isFinite(total) ? ` of ${total}` : '';
    // At the hard ceiling a higher getro_max_pages is clamped back to it, so
    // raising the entry's value would read nothing more: say so instead.
    const advice = Number.isInteger(rawMaxPages) && rawMaxPages > 0 && rawMaxPages >= HARD_MAX_PAGES
      ? `the ${HARD_MAX_PAGES}-page hard cap, so raising getro_max_pages reads no more`
      : 'raise getro_max_pages on this entry for more';
    console.error(`⚠️  getro: ${company?.name || id} truncated at getro_max_pages=${maxPages} (${out.length}${of} jobs) — ${advice}`);
    partialReason ??= 'page-cap';
  }

  // A partly read board says so in the return value, so the scan logs it
  // partial instead of reachable (board-truncation.mjs).
  if (partialReason) markTruncated(out, partialReason, { fetched: out.length });
  return out;
}
