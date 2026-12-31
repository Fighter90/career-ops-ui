// @ts-check
/**
 * Breezy HR source — hits the public per-tenant board feed.
 *   GET https://<tenant>.breezy.hr/json
 *
 * Implements the web-ui
 * source contract. Per-tenant subdomains vary, so the SSRF defence is an
 * anchored host regex (same approach as bamboohr/personio) plus `redirect:'error'`.
 * Only the public board feed is used; the authenticated REST API is never touched.
 *
 * Used by the breezy adapter (server/lib/portals/adapters/breezy.mjs).
 */
import { fetchJson } from '../http-json.mjs';
import { requireArray } from './_shape.mjs';
import { compensationCurrency, compensationPeriod, parseAnnualCompensation } from './_salary-text.mjs';

export const BREEZY_HOST_RE = /^[a-z0-9][a-z0-9-]*\.breezy\.hr$/;

export const meta = {
  value: 'breezy',
  label: 'Breezy HR',
  region: 'en',
};

/** Defence-in-depth host check on the endpoint built by the adapter. */
export function assertBreezyUrl(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`breezy: invalid URL: ${url}`);
  }
  if (parsed.protocol !== 'https:') throw new Error(`breezy: URL must use HTTPS: ${url}`);
  if (!BREEZY_HOST_RE.test(parsed.hostname)) {
    throw new Error(`breezy: untrusted hostname "${parsed.hostname}" — must match <tenant>.breezy.hr`);
  }
  return url;
}

function containsWholeWord(text, word) {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, 'iu').test(text);
}

// Parent parity (v1.239.0): `location.name` is often just "Seattle, WA" while
// `country.name` carries the country; fold it in so location_filter sees it.
function withCountry(name, country) {
  const c = typeof country === 'string' ? country.trim() : '';
  return c && !containsWholeWord(name, c) ? `${name}, ${c}` : name;
}

/**
 * The display salary string for a Breezy posting's free-text `salary` field
 * (parent #10520). The same field carries annual, monthly and hourly pay, so
 * only an explicitly annual amount is kept; the annual-bonus wording is
 * neutralized first (in "Monthly salary: USD 10,000 (plus annual bonus)" only
 * the bonus is annual) and a trailing non-numeric note is dropped before
 * parsing (the parent's parseAmount rule). '' when the period is not annual or
 * no amount reads; a bare "$" never becomes a guessed currency.
 * @param {unknown} raw
 * @returns {string}
 */
function salaryText(raw) {
  const text = typeof raw === 'string'
    ? raw.replace(/\b(?:annual|yearly)\s+(?:performance\s+)?bonus(?:es)?\b/gi, 'bonus')
    : '';
  if (!text || compensationPeriod(text) !== 'annual') return '';
  const cleaned = text.replace(/\s*\([^()\d]*\)\s*$/, '').trim();
  const amount = parseAnnualCompensation(cleaned);
  if (!amount || !(amount.max > 0)) return '';
  const lo = amount.min > 0 ? amount.min : amount.max;
  const range = lo === amount.max ? String(amount.max) : `${lo}–${amount.max}`;
  const currency = compensationCurrency(cleaned);
  return currency ? `${range} ${currency}` : range;
}

/**
 * Parse a Breezy `<tenant>.breezy.hr/json` response. Exported for unit tests.
 *
 * Breezy returns a top-level array: `[{ name, url, published_date?,
 *   location: { name?, city?, state?, country?: { name }, is_remote?,
 *               remote_details?: { value, label } } }]`. The
 * per-offer `url` is the dedup key — display-only, never server-fetched, so it is
 * not host-locked, only required to be a well-formed https URL (else dropped).
 *
 * The work model is `location.remote_details.value` (parent #7838): live
 * boards set `is_remote` on a HYBRID position too, and give the model in
 * `value` — "hybrid", "remote" or "remote-location" — with a free-text
 * `label` in the position's language. "Hybrid" is appended to the place
 * unless it already says it, and `workplaceType` follows the model, so a
 * hybrid position reads Hybrid instead of passing every `allow: [Remote]`
 * list.
 *
 * @param {any} json
 * @param {string} companyName
 */
export function parseBreezyResponse(json, companyName) {
  // The documented container is a top-level array. Anything else is a changed
  // API or a challenge page and must throw, not read as an empty board
  // (v1.242.0 Phase-2 rule).
  const rows = requireArray(json, 'Breezy positions');
  const out = [];
  for (const j of rows) {
    if (!j || !j.name) continue;

    let url = '';
    const rawUrl = typeof j.url === 'string' ? j.url : '';
    if (rawUrl) {
      try {
        const parsed = new URL(rawUrl);
        if (parsed.protocol === 'https:') url = parsed.href;
      } catch { /* malformed → drop */ }
    }
    if (!url) continue;

    const loc = j.location || {};
    // The work model comes from `remote_details.value`, not its free-text
    // label (parent #7838): "hybrid" → Hybrid, else the `is_remote` flag →
    // Remote. Live boards set `is_remote` on a hybrid position too.
    const workModel = loc.remote_details?.value === 'hybrid' ? 'Hybrid' : loc.is_remote ? 'Remote' : '';
    const assembled = [loc.city, loc.state, loc.country?.name].filter(Boolean).join(', ');
    const base = (typeof loc.name === 'string' && loc.name.trim())
      ? withCountry(loc.name.trim(), loc.country?.name)
      : assembled;
    const location = workModel && !base.toLowerCase().includes(workModel.toLowerCase())
      ? [base, workModel].filter(Boolean).join(', ')
      : base;
    const isRemote = workModel === 'Remote' || (workModel !== 'Hybrid' && /remote/i.test(location));

    const job = {
      id: `breezy-${url}`,
      title: String(j.name),
      company: companyName,
      url,
      salary: salaryText(j.salary),
      location,
      isRemote,
      workplaceType: workModel === 'Hybrid' ? 'Hybrid' : isRemote ? 'Remote' : 'Onsite',
      relocates: false,
      date: '',
      snippet: '',
      source: 'breezy',
    };
    const ts = Date.parse(j.published_date);
    if (!Number.isNaN(ts)) job.date = new Date(ts).toISOString();

    out.push(job);
  }
  if (rows.length > 0 && out.length === 0) {
    // Raw rows arrived but none produced a usable title + https url — that is
    // an envelope/field drift, not an empty board. Fail loudly instead of
    // reporting "live but empty".
    throw new Error(`breezy: ${rows.length} position(s) returned but none parsed (name/https-url missing)`);
  }
  return out;
}

/**
 * Fetch + normalize a Breezy tenant board.
 * @param {string} apiUrl `https://<tenant>.breezy.hr/json` (from buildEndpoint)
 * @param {{ fetchImpl?: Function, signal?: AbortSignal, company?: object }} [opts]
 */
export async function fetchBreezy(apiUrl, opts = {}) {
  const { fetchImpl = fetch, signal, company = {} } = opts;
  assertBreezyUrl(apiUrl);
  const json = await fetchJson(fetchImpl, apiUrl, {
    signal,
    headers: { accept: 'application/json' },
  });
  return parseBreezyResponse(json, company.name || '');
}
