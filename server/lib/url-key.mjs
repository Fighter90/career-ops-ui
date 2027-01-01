/**
 * url-key.mjs — canonical posting-URL key for deterministic dedup.
 *
 * Two URLs that point to the same job posting must collapse to the same key, so
 * the scanner and the pipeline can recognise a re-listing instead of recording
 * it as a brand-new job (a duplicate scan-history row, a duplicate pipeline
 * line, and a wasted evaluation).
 *
 * UNDER-STRIP ON PURPOSE — the two failure modes are asymmetric:
 *   - over-normalizing merges two genuinely different postings into one key
 *     → a SILENT loss (the bug this fixes, in reverse);
 *   - under-normalizing leaves two spellings of the SAME posting as two keys
 *     → a VISIBLE duplicate you can see and clean up.
 * So we only: force https (http vs https is the same posting), lowercase the
 * host, drop NON-IDENTITY fragments and a single trailing slash, remove a narrow denylist
 * of click/campaign params, and sort the rest for order-independence. Every
 * FUNCTIONAL query param is kept (e.g. gh_jid, the canonical posting id on some
 * corporate Greenhouse boards). Generic names (ref/source/src) are deliberately
 * NOT stripped — they are functional on some boards, and stripping them would
 * merge two distinct postings.
 *
 * NO KEY IS NOT A KEY. An input that is not a usable http(s) URL returns '' —
 * never a lowercased-string stand-in. A placeholder ("N/A", "TBD", "—") is a
 * MISSING value; returning a shared key for all of them would make unrelated
 * rows compare equal. Callers must treat '' as "unknown", never as a value that
 * can match another ''.
 */

// Query params that identify a click/campaign, never the posting itself. Keep
// this list literal and narrow — see the module note on why generic names are
// absent.
const TRACKING_PARAMS = [
  /^utm_/i, /^gh_src$/i, /^fbclid$/i, /^gclid$/i,
  /^mc_cid$/i, /^mc_eid$/i, /^igshid$/i, /^_hsenc$/i, /^_hsmi$/i, /^trk$/i, /^trackingid$/i,
  /^msclkid$/i, /^gbraid$/i, /^wbraid$/i, /^yclid$/i, /^ttclid$/i, /^twclid$/i, /^li_fat_id$/i, /^mkt_tok$/i,
];

// CAR-223 (#4789) — query params naming the language a page renders in
// (`?language=de`, `?lang=en-GB`, `?locale=fr`). One posting served in several
// languages at one URL must collapse to ONE key, so these params carry no
// identity and are stripped like the tracking params above — the same allowlist
// discipline as the parent's DEDUP_STRIP_PARAMS. Exact names only (`language`
// is functional on some boards, so no regex-y `^lang` strip); the stored URL is
// untouched — language-preferences.mjs reads the param back
// (languageFormsFromUrl) to tell the versions apart again behind
// scan_history.dedup_include_language.
const LANGUAGE_PARAMS = ['language', 'lang', 'locale'];

/**
 * `decodeURIComponent` throws `URIError` on a malformed percent-escape, and the
 * id here comes straight off a scraped URL. A bad escape means "no usable id",
 * not "abort the key" — mirrors the null-returning shape of `_safe-url.mjs`.
 * @param {string} raw
 * @returns {string|null}
 */
function safeDecode(raw) {
  try { return decodeURIComponent(raw) || null; } catch { return null; }
}

/**
 * Promote a known identity-bearing SPA fragment into a functional query key
 * before generic normalization drops the fragment.
 *
 * Most fragments are presentation-only (`#apply`, `#section-2`) and must
 * collapse. `#/job/{id}` and `#/jobs/{id}` are the narrow exception: on these
 * boards every posting shares the tenant path and the id exists ONLY in the
 * fragment, so dropping it made every job on a tenant compare equal — the
 * silent over-merge this module's header calls the worse failure mode. MokaHR
 * is the case in our own registry (`…/social-recruitment/{tenant}/{id}#/job/{n}`).
 *
 * The recognized route also accepts a hashbang (`#!`) prefix and a trailing
 * slash (parent #7140): `…/careers#!/job/111` and `…/careers#!/job/222` are
 * two postings, and without the recognition they collapsed to one shared key.
 * A `?query` after the route is ignored (it never carried an id).
 * MokaHR keeps its established board-specific key so previously-written keys
 * stay comparable; every other host gets the internal `_career_ops_*` name.
 * `append`, not `set`: a URL that already carries the comparison param holds a
 * different posting's id, and overwriting it would merge the two.
 *
 * The emitted/displayed URL is untouched — this mutates only the URL object
 * used to build the comparison key.
 * @param {URL} url
 */
export function promoteKnownFragmentIdentity(url) {
  const match = /^#!?\/jobs?\/([^\/?#]+)\/?(?:\?([^#]*))?$/i.exec(url.hash);
  if (!match) return;
  const jobId = safeDecode(match[1]);
  if (!jobId) return;
  if (url.hostname.toLowerCase() === 'app.mokahr.com') {
    url.searchParams.append('mokahr_job_id', jobId);
    return;
  }
  url.searchParams.append('_career_ops_fragment_job_id', jobId);
}

/**
 * Fold a hostname to its comparison form: lowercase, with one explicit DNS
 * root label (a trailing dot) dropped.
 *
 * `example.com.` and `example.com` are the same name — the terminal dot is the
 * root label written explicitly — but WHATWG URL preserves it verbatim, so
 * without one shared fold the same posting yields two keys. Exactly one dot is
 * stripped: `example.com..` is not a valid host, so it is left alone rather
 * than silently repaired into a key that would match a real posting, and a
 * bare root host is left as-is — rejecting it is a separate decision this does
 * not make. (Parent #7292's canonicalizeKnownPostingUrl reads the folded host.)
 *
 * @param {string} host - A hostname from a parsed URL.
 * @returns {string} The folded hostname.
 */
function foldHostname(host) {
  const h = String(host).toLowerCase();
  return h.length > 1 && h.endsWith('.') && !h.endsWith('..') ? h.slice(0, -1) : h;
}

/**
 * Give one Microsoft requisition one URL shape.
 *
 * Microsoft's careers site (Eightfold) serves a posting at
 * `/careers/job/{pid}` and at `/careers?pid={pid}&domain=microsoft.com`; the
 * scanner writes the second and pasted or older rows carry the first. Keyed on
 * the full URL the two spellings are two postings, so a role already in the
 * tracker in one shape is added again from the feed in the other. (Parent
 * #7292.)
 *
 * The pid is the posting's own id, so everything else in the query (`hl`,
 * `start`, `sort_by`, ...) is dropped. Only the `apply.careers.microsoft.com`
 * host is read, and a `/careers` URL with no pid (a results page) is left
 * alone. Mutates the URL used for the comparison key only. The hostname is
 * folded here (a trailing dot, `apply.careers.microsoft.com.`), so a caller
 * that keys on the parsed URL without folding it first still gets the same
 * key.
 *
 * @param {URL} url - A parsed posting URL.
 */
function canonicalizeKnownPostingUrl(url) {
  const host = foldHostname(url.hostname);
  if (host !== 'apply.careers.microsoft.com') return;
  const match = /^\/careers(?:\/job\/(\d+))?\/?$/i.exec(url.pathname);
  if (!match) return;
  const pid = match[1] ?? url.searchParams.get('pid');
  if (!pid || !/^\d+$/.test(pid)) return;
  url.hostname = host;
  url.pathname = '/careers';
  url.search = '';
  url.searchParams.set('pid', pid);
  url.searchParams.set('domain', 'microsoft.com');
}

// Parent #8337 — iCIMS renders the same posting inside an iframe with layout
// chrome in the query; those params never name a different requisition.
const ICIMS_LAYOUT_PARAMS = /^(?:in_iframe|mobile|width|height|bga|wga|needsRedirect|jan1offset|jun1offset|hashed)$/i;

// Parent #8337 — a Google Careers posting is addressed at
// `/about/careers/applications/jobs/results/{id}` with an optional cosmetic
// title slug (`-{slug}`) that the page itself rewrites.
const GOOGLE_CAREERS_RESULTS_RE = /^\/about\/careers\/applications\/jobs\/results\/(\d+)(?:-[^/]*)?$/i;

/**
 * Fold vendor apply-form / iframe / id spellings of one posting onto the
 * posting's own path (parent #8337). Every fold is host-guarded to the vendor
 * ATS it belongs to, so a generic site whose pages differ by these path
 * suffixes still keys apart. Runs on the comparison URL only, after the
 * trailing-slash trim — the parent applies the same folds last, on the trimmed
 * path. The `/en-US/`-style locale prefixes on the Workday hosts are part of
 * the posting's spelling, not its identity (parent #7148/#7502): without the
 * strip an apply form opened under a locale prefix would not fold onto the
 * bare posting.
 * @param {URL} url - Hostname already folded, trailing slash already trimmed.
 */
function foldVendorPostingShapes(url) {
  const host = url.hostname;
  if (host === 'www.google.com' || host === 'google.com') {
    const match = GOOGLE_CAREERS_RESULTS_RE.exec(url.pathname);
    if (!match) return;
    url.hostname = 'www.google.com';
    url.pathname = `/about/careers/applications/jobs/results/${match[1]}`;
    url.search = ''; // the id is the posting; result-page filters are not
    return;
  }
  if (/^[\w-]+\.wd[\w-]*\.myworkdayjobs\.com$/.test(host)) {
    url.pathname = url.pathname.replace(/^\/[a-z]{2}-[a-z]{2}(?=\/[^/]+\/job\/)/i, '');
    url.pathname = url.pathname.replace(/^(\/[^/]+\/job\/.+?)\/apply(?:\/[^/]+)?$/i, '$1');
  } else if (/^wd[\w-]*\.myworkdaysite\.com$/.test(host)) {
    url.pathname = url.pathname.replace(/^\/[a-z]{2}-[a-z]{2}(?=\/recruiting\/[^/]+\/[^/]+\/job\/)/i, '');
    url.pathname = url.pathname.replace(/^(\/recruiting\/[^/]+\/[^/]+\/job\/.+?)\/apply(?:\/[^/]+)?$/i, '$1');
  } else if (host === 'jobs.jobvite.com') {
    url.pathname = url.pathname.replace(/^(\/[^/]+\/job\/[^/]+)\/apply$/i, '$1');
  } else if (/\.recruitee\.com$/.test(host)) {
    url.pathname = url.pathname.replace(/^((?:\/[a-z]{2}(?:-[a-z]{2})?)?\/o\/[^/]+)\/c\/new$/i, '$1');
  } else if (/\.teamtailor\.com$/.test(host)) {
    url.pathname = url.pathname.replace(/^((?:\/[a-z]{2}(?:-[a-z]{2})?)?\/jobs\/\d+[^/]*)\/applications\/new$/i, '$1');
  }
}

/**
 * Reduce a posting URL to a stable comparison key.
 * @param {unknown} raw
 * @returns {string} the canonical key, or '' when there is nothing to key on.
 */
export function normalizeUrl(raw) {
  if (typeof raw !== 'string') return '';
  const s = raw.trim();
  if (!s) return '';

  let u;
  try {
    u = new URL(s);
  } catch {
    return ''; // placeholder / free text / non-absolute → no key
  }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return '';

  u.protocol = 'https:';
  u.hostname = foldHostname(u.hostname);
  promoteKnownFragmentIdentity(u);
  canonicalizeKnownPostingUrl(u);
  u.hash = '';                      // an unrecognized fragment does not identify it

  const keep = [];
  const icimsHost = /\.icims\.com$/.test(u.hostname);
  for (const [k, v] of u.searchParams.entries()) {
    if (TRACKING_PARAMS.some((re) => re.test(k))) continue;
    if (icimsHost && ICIMS_LAYOUT_PARAMS.test(k)) continue;
    if (LANGUAGE_PARAMS.includes(k.toLowerCase())) continue;
    keep.push([k, v]);
  }
  keep.sort((x, y) => (x[0] !== y[0] ? (x[0] < y[0] ? -1 : 1) : (x[1] < y[1] ? -1 : x[1] > y[1] ? 1 : 0)));
  u.search = '';
  for (const [k, v] of keep) u.searchParams.append(k, v);

  if (u.pathname.length > 1 && u.pathname.endsWith('/')) {
    u.pathname = u.pathname.slice(0, -1);
  }

  foldVendorPostingShapes(u);

  return u.toString();
}

export default normalizeUrl;
