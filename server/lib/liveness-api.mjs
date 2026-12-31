// @ts-check
/**
 * liveness-api.mjs — zero-token, zero-browser liveness check for ATS-hosted
 * job postings.
 *
 * Many postings live on ATS platforms (Greenhouse, Lever, Ashby, Workday,
 * SmartRecruiters) that expose a public JSON endpoint. We confirm whether a
 * posting is still live by hitting that endpoint directly — no browser, no LLM
 * tokens. This is the cheap first (and, in web-ui, ONLY) rung of the liveness
 * ladder: the parent falls back to a Playwright check for non-ATS pages, but
 * Playwright is forbidden here (CLAUDE.md), so an inconclusive check simply
 * returns null → the route reports `uncertain`.
 *
 * CONSERVATIVE BY DESIGN: a false "expired" is worse than the status quo (the
 * user misses a real job). So on a definitive 404/410 we return `expired`, and
 * for anything ambiguous (unknown ATS, redirect, 429/5xx, network/timeout) we
 * return `null` (→ caller reports uncertain).
 *
 * Endpoint shapes:
 *   - Per-job (Greenhouse, Lever, Workday): the URL maps to a single-job
 *     endpoint, so a 200 is itself proof the posting is live. A company page
 *     carrying only `gh_jid` resolves its board through Greenhouse's embed
 *     redirect first, then asks the same per-job endpoint.
 *   - Per-job with a body verdict (SmartRecruiters, Arbeitsagentur): a 200 can
 *     describe a closed posting, so `interpret` reads the body.
 *   - Org-level / feed (Ashby, We Work Remotely): the URL maps to the whole
 *     board or feed. A 200 only proves it exists, so `interpret` confirms THIS
 *     posting is still listed (WWR's feed is bounded: absence stays unknown).
 *
 * SSRF-safe by construction, TWO ways:
 *   1. The request URL is built from a FIXED, hard-coded API host plus path
 *      segments extracted from the posting URL with a strict charset (no
 *      slashes / traversal).
 *   2. The outbound GET goes through this repo's DNS-pinned, redirect-
 *      revalidating `safeGet` (server/lib/safe-fetch.mjs) — NEVER a raw global
 *      `fetch` on a user-influenced URL. `safeGet` follows redirects only to
 *      public hosts (per-hop `isValidJobUrl`), and we additionally treat a
 *      cross-origin landing as inconclusive to preserve the parent's
 *      `redirect: 'error'` intent.
 */

import { safeGet } from './safe-fetch.mjs';
import { parseWwrFeed } from './sources/weworkremotely.mjs';
import { HOST_RE as ULTIPRO_HOST_RE, extractCandidateOpportunityDetail } from './sources/ultipro.mjs';
import { PATH_BREAKING_CHAR, PATH_BREAKING_CHAR_ENCODED_ONCE } from './sources/arbeitsagentur.mjs';
import { isZohoRecordClosed, parseZohoDetailPage } from './sources/zoho-recruit.mjs';
import { hireHiveTenantOf } from './sources/hirehive.mjs';
import { resolveHibobTenant } from './sources/hibob.mjs';
import { isTelegramPostPermalink } from './telegram-url.mjs';

const TIMEOUT_MS = 8_000;
// Arbeitsagentur: the hexadecimal digits of an encoded character can be in either case.
const PATH_BREAKING_CHAR_ENCODED_ONCE_RE = new RegExp(PATH_BREAKING_CHAR_ENCODED_ONCE, 'gi');
// A polite, honest UA. `safeGet` supplies its own default; we set one explicitly
// so the ATS logs attribute the request to the liveness checker.
const LIVENESS_UA = 'career-ops-ui-liveness/1.0';
// Ashby org boards can be sizeable JSON; cap generously but bound. A body that
// overruns the cap is truncated → JSON.parse fails → inconclusive (safe).
const MAX_JSON_BYTES = 2 * 1024 * 1024;
// VDAB's public frontend key (not a secret). Without it the detail endpoint
// answers 403, which falls back to the page: a rotated key costs this rung, not
// the check. The scanner resolves its own copy from the live frontend bundle;
// this rung is single-request and takes the constant.
export const VEJ_KEY_MONITOR = 'b277002f-e1fa-4fc5-868a-fdab633c3851';

// LinkedIn's posting id, from the URL shapes a person actually copies:
//   /jobs/view/{id}
//   /jobs/view/{title-slug}-{id}, when the trailing id is at least 7 digits
//     (a year at the end of a title is not that id)
//   /comm/jobs/view/{id}, the link in every LinkedIn email
//   any page carrying the posting in ?currentJobId= (search and collection views)
// @param {URL} u
// @returns {string|null}
function linkedInJobId(u) {
  if (!/(^|\.)linkedin\.com$/.test(u.hostname)) return null;
  const path = u.pathname.match(/^\/(?:jobs\/view\/((?:.*-)?)|comm\/jobs\/view\/)(\d+)\/?$/);
  if (path) {
    const slug = path[1];
    const id = path[2];
    if (!(slug && id.length < 7)) return id;
  }
  const current = u.searchParams.get('currentJobId');
  return current && /^\d+$/.test(current) ? current : null;
}

// The public guest endpoint for a posting id: the rendered posting as HTML, with
// no auth and no browser. Built from the fixed host, so only the id is supplied.
function linkedInGuestUrl(id) {
  return `https://www.linkedin.com/jobs-guest/jobs/api/jobPosting/${id}`;
}

// Reserved send times per provider, so back-to-back callers queue behind each
// other instead of all reading the same "last request" timestamp and firing
// together.
const nextRequestAt = new Map();
const defaultSleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Wait until this provider's next request slot, then reserve the one after it.
 *
 * @param {string} providerId
 * @param {number} [intervalMs] - minimum spacing; falsy means no throttling
 * @param {(ms: number) => Promise<any>} [sleep] - injectable timer (tests)
 * @returns {Promise<number>} milliseconds actually waited
 */
export async function throttleProviderRequest(providerId, intervalMs, sleep = defaultSleep) {
  if (!intervalMs) return 0;
  const now = Date.now();
  const earliest = Math.max(now, nextRequestAt.get(providerId) ?? 0);
  nextRequestAt.set(providerId, earliest + intervalMs);
  const wait = earliest - now;
  if (wait > 0) await sleep(wait);
  return wait;
}

// Strict path-segment charset. Anything with a slash, dot-dot, or other char is
// rejected before it can reach the fixed-host API URL template.
const SAFE_SEGMENT = /^[A-Za-z0-9._-]+$/;

// Most providers extract single path segments (SAFE_SEGMENT covers those directly).
// Workday's job path is genuinely multi-segment (a location slug + a title slug,
// e.g. "Toronto-ON-CAN/Agentic-AI-Engineer_R260010125"), so a `parts` value may
// itself contain slashes. This still validates every individual segment against
// the same strict charset (and rejects ".." in any of them) — it only relaxes
// "no slash at all" to "no *unsafe* content between slashes", so the traversal/
// injection guarantee is unchanged.
function isSafeValue(v) {
  if (typeof v !== 'string' || v.length === 0) return false;
  // SAFE_SEGMENT's charset includes "." (some real segments use dots), so ".."
  // alone passes that regex — same as the single-segment guard in
  // resolveAtsApi below, the explicit `!includes('..')` check per segment is
  // load-bearing, not redundant with the regex test.
  return v.split('/').every((seg) => seg.length > 0 && SAFE_SEGMENT.test(seg) && !seg.includes('..'));
}

// Each ATS: detect its posting URL, then map to a public JSON API URL.
// `match` returns the extracted path params (or null); `api` builds the FIXED-host URL.
// Optional per-provider fields:
//   `timeoutMs`  — override the default fetch timeout (slow/rate-limited APIs).
//   `throttleMs` — minimum interval between our requests to this provider.
//   `accept`     — override the Accept header (providers that answer in HTML).
//   `headers`    — extra request headers, or a function of the extracted
//                  params that returns them (see the `hibob` entry).
//   `interpret`  — read the 200 response body to decide liveness (org-level
//                  APIs where a 200 alone doesn't prove THIS posting is live,
//                  and per-job APIs that answer 200 for a closed posting).
//   `interpretStatuses` — the statuses whose body `interpret` reads; defaults
//                  to [200]. A provider that answers a closed posting with an
//                  error status carrying a recognisable body lists that status
//                  here instead (see the `workday` entry); a 200 it leaves out
//                  takes the default per-job reading, proof the posting is
//                  live. A 404 or 410 listed here is read the same way, in
//                  place of the 404 rule below (see the `nofluffjobs` entry).
//   `acceptsHttp` — the provider's posting URL may arrive as plain http while
//                  every API host it derives stays a fixed https literal (see
//                  the `tencent` entry).
//   `api404Authoritative` — defaults to true (a 404/410 means gone). Set to
//                  false when the provider's public API can 404 a posting that
//                  is still genuinely live elsewhere (see the `lever` entry).
//   `rawBody`    — `interpret` receives the response TEXT instead of parsed
//                  JSON (RSS feeds and HTML pages).
//   `followEmbed` — two-step lookup: map the FIRST response (after safeGet's
//                  redirect-revalidated chain) to a per-job API URL, or null.
//
// Parent parity, career-ops @ 4bc53fce (#4444): greenhouse-embedded,
// SmartRecruiters active flag, Arbeitsagentur and We Work Remotely rungs.

// Greenhouse's four board hosts — exactly the hosts that serve either
// `/{board}/jobs/{id}` or `/embed/job_app?for={board}&token={id}`. Shared by
// the greenhouse-embedded rung (which declines a board host it cannot read)
// and the greenhouse rung (which reads the two board URL shapes on them).
const GREENHOUSE_BOARD_HOSTS = new Set([
  'boards.greenhouse.io',
  'boards.eu.greenhouse.io',
  'job-boards.greenhouse.io',
  'job-boards.eu.greenhouse.io',
]);

// A SmartRecruiters posting URL carries the id as a UUID, or as the leading
// alphanumeric run of the second path segment (the trailing title slug is
// cosmetic — SmartRecruiters resolves the page by id alone).
const SR_POSTING_PATH_RE = /^\/([^/]+)\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|[A-Za-z0-9]+)(?:-[^/]*)?\/?$/i;

// A Zoho Recruit tenant host, as the parent's rung guards it: the tenant label
// (captured), then the vendor's regional domains. sources/zoho-recruit.mjs
// names only `.zohorecruit.com` — the one board it scans — so the rung carries
// the parent's guard here rather than narrowing the check to that board.
const ZOHO_RECRUIT_HOST_RE = /^([a-z0-9][a-z0-9-]*)\.zohorecruit\.(?:com|ca|eu|in|com\.au|jp|sa|com\.cn)$/;

const hostIs = (host, suffix) => host === suffix || host.endsWith(`.${suffix}`);

// Boards whose own link names the posting, so a gh_jid in the query is a
// leftover (ids from the parent ats-vendor.mjs, mirrored as host checks).
// Not every such board is here. A site that can front another ATS, such as
// CareerPuck, must stay off the list.
function ownsPostingId(host) {
  return hostIs(host, 'lever.co')
    || hostIs(host, 'ashbyhq.com')
    || host === 'apply.workable.com' || host === 'jobs.workable.com'
    || hostIs(host, 'myworkdayjobs.com') || hostIs(host, 'myworkdaysite.com')
    || hostIs(host, 'smartrecruiters.com')
    || host === 'jobs.jobvite.com' || host === 'app.jobvite.com'
    || hostIs(host, 'teamtailor.com')
    || hostIs(host, 'recruitee.com')
    || hostIs(host, 'icims.com')
    || hostIs(host, 'jobs.personio.de') || hostIs(host, 'jobs.personio.com')
    || hostIs(host, 'breezy.hr')
    || hostIs(host, 'bamboohr.com')
    || host === 'ats.rippling.com'
    || hostIs(host, 'hirehive.com')
    || /(^|\.)zohorecruit\.(?:com|ca|eu|in|com\.au|jp|sa|com\.cn)$/.test(host)
    || hostIs(host, 'ultipro.com') || hostIs(host, 'ultipro.ca')
    || hostIs(host, 'careers.hibob.com');
}

const ATS_PROVIDERS = [
  {
    id: 'greenhouse',
    // boards[.eu].greenhouse.io and job-boards[.eu].greenhouse.io:
    // /{board}/jobs/{id} or /embed/job_app?for={board}&token={id} (#7526).
    match(u) {
      if (!GREENHOUSE_BOARD_HOSTS.has(u.hostname)) return null;
      const m = u.pathname.match(/^\/([^/]+)\/jobs\/(\d+)\/?$/);
      if (m && m[1].toLowerCase() !== 'embed') return { board: m[1], id: m[2] };
      if (!/^\/embed\/job_app\/?$/.test(u.pathname)) return null;
      const board = u.searchParams.get('for');
      const id = u.searchParams.get('token');
      return board && !board.includes('/') && id && /^\d+$/.test(id) ? { board, id } : null;
    },
    api: ({ board, id }) => `https://boards-api.greenhouse.io/v1/boards/${board}/jobs/${id}`,
  },
  {
    id: 'lever',
    // jobs.(eu.)?lever.co/{slug}/{id}[/apply] — the /apply suffix is the same
    // posting's apply tab (#7526), not a second id segment.
    match(u) {
      const host = u.hostname.match(/^jobs\.((?:eu\.)?lever\.co)$/);
      if (!host) return null;
      const m = u.pathname.match(/^\/([^/]+)\/([^/?#]+)(?:\/apply)?\/?$/);
      if (!m || m[2].toLowerCase() === 'apply') return null;
      return { apiHost: `api.${host[1]}`, slug: m[1], id: m[2] };
    },
    api: ({ apiHost, slug, id }) => `https://${apiHost}/v0/postings/${slug}/${id}`,
    // Lever's Confidential/Internal Postings feature explicitly excludes some
    // live postings from the public v0/postings API while the direct
    // jobs.lever.co page keeps serving them normally. A 404 here is NOT proof of
    // removal — report inconclusive (uncertain) instead of expired.
    api404Authoritative: false,
  },
  {
    id: 'workable',
    // apply.workable.com/{account}/j/{shortcode}[/apply] or /{account}/jobs/view/{shortcode}
    match(u) {
      if (u.hostname !== 'apply.workable.com') return null;
      const m = u.pathname.match(/^\/([^/]+)\/(?:j\/([A-Za-z0-9_-]+)(?:\/apply)?|jobs\/view\/([A-Za-z0-9_-]+))\/?$/);
      if (!m) return null;
      const lower = m[1].toLowerCase();
      if (lower === 'j' || lower === 'api') return null;
      const shortcode = m[2] || m[3];
      if (shortcode.toLowerCase() === 'apply') return null;
      return { account: m[1], shortcode };
    },
    api: ({ account, shortcode }) => `https://apply.workable.com/api/v2/accounts/${account}/jobs/${shortcode}`,
    // Workable's posting pages render client-side, so a browser read of a
    // not-yet-painted live posting sees nav/footer only (insufficient_content).
    // The v2 JSON endpoint is per-job and needs no browser. Measured live: 200
    // with state "published" is the live shape and 404 ("Job not found") is the
    // removed shape, so a 404 is authoritative here and any other readable
    // state stays uncertain.
    interpret(json) {
      return classifyWorkablePosting(json);
    },
  },
  {
    id: 'workable-short',
    // apply.workable.com/j/{shortcode}[/apply] is the share link, and it carries
    // no account. Following its own redirect yields /{account}/j/{shortcode},
    // which names the account the v2 endpoint needs.
    match(u) {
      if (u.hostname !== 'apply.workable.com') return null;
      const m = u.pathname.match(/^\/j\/([A-Za-z0-9_-]+)(?:\/apply)?\/?$/);
      if (!m || m[1].toLowerCase() === 'apply') return null;
      return { shortcode: m[1] };
    },
    api: ({ shortcode }) => `https://apply.workable.com/j/${shortcode}`,
    // web-ui adaptation: safeGet follows the redirect itself and reports the
    // landing as `finalUrl`, so the share link's own redirect names the account.
    followEmbed(res, { shortcode }) {
      let target;
      try { target = new URL(res.finalUrl); } catch { return null; }
      if (target.protocol !== 'https:' || target.hostname !== 'apply.workable.com') return null;
      const m = target.pathname.match(/^\/([^/]+)\/j\/([A-Za-z0-9_-]+)\/?$/);
      if (!m || m[2] !== shortcode || !isSafeValue(m[1])) return null;
      return `https://apply.workable.com/api/v2/accounts/${m[1]}/jobs/${m[2]}`;
    },
    interpret(json) {
      return classifyWorkablePosting(json);
    },
  },
  {
    id: 'ashby',
    // jobs.ashbyhq.com/{org}/{jobId}[/application]. Ashby's public posting API is
    // ORG-level (the whole job board), not per-job — so `api` maps to the board and
    // `interpret` confirms this {jobId} is still listed. Only {org} reaches the
    // fixed-host URL; {jobId} is used solely to filter the parsed board (SAFE_SEGMENT
    // still validates both).
    match(u) {
      if (u.hostname !== 'jobs.ashbyhq.com') return null;
      const m = u.pathname.match(/^\/([^/]+)\/([^/]+)(?:\/application)?\/?$/);
      return m ? { org: m[1], jobId: m[2] } : null;
    },
    api: ({ org }) => `https://api.ashbyhq.com/posting-api/job-board/${org}`,
    // Ashby's posting-api has a server-side latency floor and rate-limits repeated
    // unauthenticated hits. Give it more room than the ATS default so a
    // slow-but-live board doesn't time out into an uncertain result.
    timeoutMs: 20_000,
    // web-ui adaptation: interpret receives the PARSED JSON body (safeGet returns
    // text, not a Response with .json()). classifyAshbyBoard already null-guards
    // an unexpected shape.
    interpret(json, { jobId }) {
      return classifyAshbyBoard(json, jobId);
    },
  },
  {
    id: 'workday',
    // {tenant}.{shard}.myworkdayjobs.com[/{xx-XX}]/{site}/job/{jobPath...} or
    // {shard}.myworkdaysite.com[/{xx-XX}]/recruiting/{tenant}/{site}/job/{jobPath...}
    // (#7476) — the tenant lives in the PATH on myworkdaysite.com, and the
    // source workday.mjs already emits such boards.
    // Workday's per-job CXS endpoint (`/wday/cxs/{tenant}/{site}/job/{jobPath}`)
    // is a genuinely PER-JOB API like Greenhouse/Lever — a 200 is itself proof
    // the posting is live; a garbage job id returns 404.
    //
    // jobPath is intentionally multi-segment (Workday encodes a location slug and
    // a title slug as separate path parts, e.g.
    // "Toronto-ON-CAN/Agentic-AI-Engineer_R260010125") — isSafeValue (not the
    // single-segment SAFE_SEGMENT check other providers use directly) validates
    // it component-by-component.
    match(u) {
      const jobs = `${u.hostname}${u.pathname}`.match(
        /^([\w-]+)\.(wd[\w-]*)\.myworkdayjobs\.com\/(?:[a-z]{2}-[A-Z]{2}\/)?([^/?#]+)\/job\/(.+?)\/?$/
      );
      if (jobs) {
        const [, tenant, shard, site, rawPath] = jobs;
        // The apply flow lives UNDER the posting (`…/job/<path>/apply`,
        // `…/apply/autofillWithResume`); the CXS API knows the posting path only,
        // so the suffix made it 404 — read as an authoritative "expired".
        const jobPath = rawPath.replace(/(?:^|\/)apply(?:\/.*)?$/i, '');
        if (!jobPath) return null;
        return { hostKind: 'jobs', tenant, shard, site, jobPath };
      }
      const siteMatch = `${u.hostname}${u.pathname}`.match(
        /^(wd[\w-]*)\.myworkdaysite\.com\/(?:[a-z]{2}-[A-Z]{2}\/)?recruiting\/([\w-]+)\/([^/?#]+)\/job\/(.+?)\/?$/
      );
      if (!siteMatch) return null;
      const [, shard, tenant, site, rawPath] = siteMatch;
      // Same apply-flow suffix as the jobs host (web-ui adaptation: the parent
      // has no equivalent here — the source of truth for the strip is this rung).
      const jobPath = rawPath.replace(/(?:^|\/)apply(?:\/.*)?$/i, '');
      if (!jobPath) return null;
      return { hostKind: 'site', tenant: tenant.toLowerCase(), shard, site, jobPath };
    },
    api: ({ hostKind, tenant, shard, site, jobPath }) => hostKind === 'site'
      ? `https://${shard}.myworkdaysite.com/wday/cxs/${tenant}/${site}/job/${jobPath}`
      : `https://${tenant}.${shard}.myworkdayjobs.com/wday/cxs/${tenant}/${site}/job/${jobPath}`,
    // A withdrawn posting answers a structured 403 whose body says why; the 200
    // takes the generic per-job reading, proof the posting is live.
    // A throttled or failing CXS API says nothing about the posting (#8425).
    apiUnavailableUncertain: true,
    interpretStatuses: [403],
    interpret: (json) => classifyWorkday403(json),
  },
  {
    id: 'smartrecruiters',
    // jobs.smartrecruiters.com/{company}/{id}[-{title-slug}] — the id is a UUID
    // or the leading alphanumeric run of the second path segment (the trailing
    // title slug is cosmetic — SmartRecruiters resolves the page by id alone).
    // A UUID is kept whole (#7526) and lowercased: the API addresses a posting
    // by its UUID as well, and `interpret` below matches either field. The API
    // answers 200 for a CLOSED posting too, so liveness is read from its
    // `active` flag, never from status 200 alone (parent 4bc53fce).
    match(u) {
      if (u.hostname !== 'jobs.smartrecruiters.com') return null;
      const m = u.pathname.match(SR_POSTING_PATH_RE);
      if (!m) return null;
      const id = m[2].includes('-') ? m[2].toLowerCase() : m[2];
      return { company: m[1], id };
    },
    api: ({ company, id }) => `https://api.smartrecruiters.com/v1/companies/${company}/postings/${id}`,
    api404Authoritative: false, // the API also uses 400 for unknown IDs
    // web-ui adaptation: interpret receives the PARSED JSON body (safeGet
    // returns text, not a Response with .json()).
    interpret(posting, { id }) {
      // A dash-bearing request id is a UUID: it may be echoed as the posting's
      // `uuid` or as its `id`. Compare either, lowercased. A plain alphanumeric
      // id must match `id` exactly.
      const postingId = posting?.id == null ? '' : String(posting.id);
      const postingUuid = posting?.uuid == null ? '' : String(posting.uuid);
      const sameId = id.includes('-')
        ? postingUuid.toLowerCase() === id || postingId.toLowerCase() === id
        : postingId === id;
      if (!sameId || typeof posting.active !== 'boolean') return null;
      return posting.active
        ? { result: 'active', code: 'smartrecruiters_api_active', reason: 'SmartRecruiters marks the posting active' }
        : { result: 'expired', code: 'smartrecruiters_api_inactive', reason: 'SmartRecruiters marks the posting inactive' };
    },
  },
  {
    id: 'zoho-recruit',
    // {tenant}.zohorecruit.<regional tld>/jobs/{portal}/{id}[/{slug}]. Zoho Recruit
    // has no JSON endpoint; the posting page itself embeds the record (see
    // sources/zoho-recruit.mjs), so `api` is that page and `interpret` reads it.
    // Zoho answers 200 for a removed posting too, so liveness comes from the
    // body, never from the status.
    match(u) {
      const host = u.hostname.match(ZOHO_RECRUIT_HOST_RE);
      if (!host) return null;
      const m = u.pathname.match(/^\/jobs\/([^/]+)\/(\d+)(?:\/[^/]*)?\/?$/);
      return m ? { tenant: host[1], host: u.hostname, portal: m[1], id: m[2] } : null;
    },
    api: ({ host, portal, id }) => `https://${host}/jobs/${portal}/${id}`,
    accept: 'text/html',
    rawBody: true,
    interpret: (html, parts) => classifyZohoPostingPage(html, parts.id),
  },
  {
    id: 'hirehive',
    // <tenant>.hirehive.com/<title-slug>-<shortid> reads the tenant's per-posting
    // v2 API (`job_<shortid>`); /job/<number>[/<title-slug>] reads the v1 API by
    // that number. Both answer 200 with the posting and 404 with a JSON
    // `message`. The posting page says "This job is no longer available." for
    // an unpublished posting, which is the API's "Job is not published"; the
    // other messages ("Job not found", "Company not found", "Job does not match
    // company") do not prove a posting closed, so they stay inconclusive.
    match(u) {
      const tenant = hireHiveTenantOf(u.hostname);
      if (!tenant) return null;
      const host = `${tenant}.hirehive.com`;
      const byNumber = u.pathname.match(/^\/job\/(\d+)(?:\/[^/]*)?\/?$/);
      if (byNumber) return { host, version: 'v1', id: byNumber[1] };
      const bySlug = u.pathname.match(/^\/[^/]*-([A-Za-z0-9]+)\/?$/);
      return bySlug ? { host, version: 'v2', id: `job_${bySlug[1]}` } : null;
    },
    api: ({ host, version, id }) => `https://${host}/api/${version}/jobs/${id}`,
    interpretStatuses: [200, 404],
    api404Authoritative: false,
    interpret: (json, parts, status) => classifyHireHivePosting(json, parts.id, status),
  },
  {
    id: 'arbeitsagentur',
    match(u) {
      if (u.hostname !== 'www.arbeitsagentur.de') return null;
      const m = u.pathname.match(/^\/jobsuche\/jobdetail\/([^/]+)\/?$/);
      if (!m) return null;
      // The path holds the reference number encoded once, except a slash, which
      // is encoded once or twice (%2F or %252F). Decoding once keeps a literal
      // percent sign, and leaves only a twice-encoded slash still encoded.
      // The API takes the base64url of the real number. Only that form is passed
      // on: the real number can hold characters the safe-value check refuses
      // (parent #6499).
      try {
        const refnr = decodeURIComponent(m[1]).replace(PATH_BREAKING_CHAR_ENCODED_ONCE_RE, PATH_BREAKING_CHAR);
        return { refnrBase64: Buffer.from(refnr).toString('base64url') };
      } catch {
        return null;
      }
    },
    api: ({ refnrBase64 }) => `https://rest.arbeitsagentur.de/jobboerse/jobsuche-service/pc/v4/jobdetails/${refnrBase64}`,
    headers: { 'X-API-Key': 'jobboerse-jobsuche' },
    api404Authoritative: false, // no expired real-job control; absence stays unknown
    // Synchronous: web-ui's dispatch does not await interpret, and the
    // base64url round-trip cannot throw.
    interpret(posting, { refnrBase64 }) {
      const decoded = Buffer.from(String(refnrBase64), 'base64url').toString();
      return posting?.referenznummer === decoded && posting?.stellenangebotsTitel
        ? { result: 'active', code: 'arbeitsagentur_api_active', reason: 'Arbeitsagentur returns the matching job detail' }
        : null;
    },
  },
  {
    id: 'weworkremotely',
    match(u) {
      if (u.hostname !== 'weworkremotely.com' || !/^\/remote-jobs\/[^/]+\/?$/.test(u.pathname)) return null;
      return { slug: u.pathname.split('/')[2] };
    },
    api: () => 'https://weworkremotely.com/remote-jobs.rss',
    accept: 'application/rss+xml',
    rawBody: true,
    api404Authoritative: false,
    interpret(feed, { slug }) {
      if (typeof feed !== 'string' || !/<rss\b/i.test(feed)) return null;
      const listed = parseWwrFeed(feed).some((job) => {
        try { return new URL(job.url).pathname.replace(/\/$/, '') === `/remote-jobs/${slug}`; } catch { return false; }
      });
      return listed
        ? { result: 'active', code: 'weworkremotely_feed_listed', reason: 'Posting is listed in the current RSS feed' }
        : null; // feed is bounded; absence cannot prove expiry
    },
  },
  {
    id: 'ultipro',
    // {host}/{tenant}/JobBoard/{boardId}/OpportunityDetail?opportunityId={id}, the
    // URL sources/ultipro.mjs writes. Like Zoho Recruit, UKG has no per-posting
    // JSON endpoint: the detail page embeds the record (see sources/ultipro.mjs)
    // and answers 200 for a closed posting too, so `interpret` reads the body.
    //
    // The browser reads a closed posting here as uncertain: it either keeps its
    // page without an Apply control or gets the board's near-empty page, and on
    // 2026-10-28 all 57 closed postings read uncertain. Measured that day on 156
    // postings across 24 tenants, against each board's own listing: 99 listed
    // postings carried an open record, 14 unlisted ones a closed record and 42
    // the empty page's notice; the last, an internal-only posting, stays with
    // the browser. (Parent #6090.)
    match(u) {
      if (!ULTIPRO_HOST_RE.test(u.hostname)) return null;
      const m = u.pathname.match(/^\/([^/]+)\/JobBoard\/([^/]+)\/OpportunityDetail\/?$/);
      const id = u.searchParams.get('opportunityId');
      if (!m || !id || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return null;
      // UKG reads the id in any case and answers with the record's own lower-case id.
      return { host: u.hostname, tenant: m[1], boardId: m[2], id: id.toLowerCase() };
    },
    api: ({ host, tenant, boardId, id }) => `https://${host}/${tenant}/JobBoard/${boardId}/OpportunityDetail?opportunityId=${id}`,
    accept: 'text/html',
    rawBody: true,
    interpret: (html, parts) => classifyUltiproDetailPage(html, parts.id),
  },
  {
    id: 'hibob',
    // {tenant}.careers.hibob.com/jobs/{uuid}[/apply], the URL sources/hibob.mjs
    // writes. The posting page reads only this per-posting endpoint and, when it
    // answers 404, shows "No job openings match this URL" in place of the
    // posting; a 200 is a live posting. A label with no careers site answers 404
    // with the same body on its board endpoint too, so a 404 closes the posting
    // only when the tenant's board answers 200; otherwise it stays inconclusive.
    // The `companyidentifier` header names the tenant; without it, or for a
    // label that is not a tenant, the answer is 401, also inconclusive.
    match(u) {
      const tenant = resolveHibobTenant(u.href);
      if (!tenant) return null;
      const m = u.pathname.match(/^\/jobs\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(?:\/apply)?\/?$/i);
      return m ? { tenant, jobId: m[1] } : null;
    },
    api: ({ tenant, jobId }) => `https://${tenant}.careers.hibob.com/api/job-ad/${jobId}/application-form`,
    headers: ({ tenant }) => ({ companyidentifier: tenant }),
    interpretStatuses: [404],
    api404Authoritative: false,
    // The parent never reads the 404 body (it cancels it): a 404 counts
    // whatever it says, and only the tenant board's answer decides. So the
    // body arrives here as TEXT — the generic JSON parse would turn an empty
    // or HTML 404 into an inconclusive null before the board is ever asked.
    rawBody: true,
    // web-ui adaptation: the second request (the tenant board) goes through the
    // same injected SSRF-safe GET as the first, so `interpret` receives it as
    // `ctx`.
    async interpret(_body, { tenant }, _status, ctx) {
      const board = await ctx.get(`https://${tenant}.careers.hibob.com/api/job-ad`,
        ctx.fetchOpts('application/json', { companyidentifier: tenant }));
      return board?.status === 200
        ? { result: 'expired', code: 'hibob_api_gone', reason: 'HiBob answers 404 for the posting while the tenant board answers 200' }
        : null;
    },
  },
  {
    id: 'linkedin',
    // linkedin.com/jobs/view/{id} · .../jobs/view/{title-slug}-{id} · any page that
    // carries the posting in ?currentJobId= (search and collection views).
    //
    // A browser read of /jobs/view/{id} lands on a generic search page, so no
    // verdict from it can be trusted. The guest endpoint below returns the
    // rendered posting as HTML with no auth and no browser, and it answers 200
    // for closed postings as well as live ones, so liveness has to come from the
    // body (`interpret`), never from the status code alone.
    match(u) {
      const id = linkedInJobId(u);
      return id ? { id } : null;
    },
    api: ({ id }) => linkedInGuestUrl(id),
    // The endpoint is unauthenticated and rate-limited. Space our calls; the
    // interval sits on the provider so it holds for every caller.
    throttleMs: 3_500,
    // We parse HTML here, so ask for it: a request that misdescribes what it
    // wants is one content-negotiation change away from breaking silently.
    accept: 'text/html',
    rawBody: true,
    interpret: (html) => classifyLinkedInPosting(html),
  },
  {
    id: 'nofluffjobs',
    // nofluffjobs.com/pl/job/{slug}, the URL sources/nofluffjobs.mjs writes, and
    // the same posting under /job/{slug} or another language prefix.
    //
    // A browser reads this board backwards: a live posting puts "Aplikuj" inside
    // a <header> (the posting's own apply block), which a control walk skips as
    // page chrome, and a closed posting answers 200 and then moves to a search
    // page, where an "APLIKUJ ›" promo link reads as an Apply control. The
    // board's public per-posting API needs no browser and says which it is.
    match(u) {
      if (u.hostname !== 'nofluffjobs.com' && u.hostname !== 'www.nofluffjobs.com') return null;
      const m = u.pathname.match(/^\/(?:[a-z]{2}\/)?job\/([A-Za-z0-9-]+)\/?$/);
      return m ? { slug: m[1] } : null;
    },
    api: ({ slug }) => `https://nofluffjobs.com/api/posting/${slug}`,
    // A live posting answers 200 with status "PUBLISHED", a closed one 200 with
    // status "EXPIRED" (and expiredBeforeDays), and a slug the board does not
    // have 404 {"status":"DOES_NOT_EXIST"}. The 404 body is read too, so only
    // that answer closes a posting: a 404 saying anything else falls back to the
    // page.
    interpretStatuses: [200, 404],
    api404Authoritative: false,
    interpret: (json, _parts, status) => classifyNoFluffJobsPosting(json, status),
  },
  {
    id: 'tencent',
    // careers.tencent.com/jobdesc.html?postId={id}, the URL sources/tencent.mjs
    // writes. It usually copies the API's own PostURL, which is plain http. The
    // API host is fixed, so the page's scheme is accepted, as for a gh_jid page.
    //
    // A browser reads this board wrong both ways: a live posting's 申请岗位 is not
    // an Apply label it knows, and a closed posting moves to /404.html served
    // with a 200. The per-posting endpoint the page itself calls tells the two
    // apart.
    acceptsHttp: true,
    match(u) {
      if (u.hostname !== 'careers.tencent.com' || u.pathname !== '/jobdesc.html') return null;
      const id = u.searchParams.get('postId');
      return id && /^\d+$/.test(id) ? { id } : null;
    },
    api: ({ id }) => `https://careers.tencent.com/tencentcareer/api/post/ByPostId?postId=${id}&language=zh-cn`,
    // A live posting answers 200 {"Code":200,"Data":{…}}, a closed one HTTP 500
    // {"Code":500,"Data":"E1005"}.
    interpretStatuses: [200, 500],
    api404Authoritative: false, // a closed posting has its own answer
    throttleMs: 1_000,
    interpret: (json, parts) => classifyTencentPost(json, parts.id),
  },
  {
    id: 'vdab',
    // www.vdab.be/vindeenjob/vacatures/{id}, the URL sources/vdab.mjs writes;
    // older links add a title slug after the id.
    //
    // A closed vacancy keeps its page and its "Solliciteer nu" button, and only
    // a banner says it is closed, "Deze vacature is niet meer gepubliceerd". A
    // browser reads the page while it renders, so a closed vacancy can read
    // active (the button rendered, the banner not yet). The detail endpoint the
    // page itself calls has no render to wait for.
    match(u) {
      if (u.hostname !== 'www.vdab.be' && u.hostname !== 'vdab.be') return null;
      const m = u.pathname.match(/^\/vindeenjob\/vacatures\/(\d+)(?:\/[^/]+)?\/?$/);
      return m ? { id: m[1] } : null;
    },
    api: ({ id }) => `https://www.vdab.be/rest/vindeenjob/v4/vacatures/${id}?preview=false`,
    // Without the key the endpoint answers 403, which falls back to the page, so
    // a rotated key costs this rung, not the check.
    headers: { 'vej-key-monitor': VEJ_KEY_MONITOR },
    // A published vacancy answers 200 with gepubliceerd true, an unpublished one
    // 200 with gepubliceerd false and a status, and an id VDAB never had 404
    // {"code":"NOT_FOUND"}. The 404 body is read too, so a 404 saying anything
    // else falls back to the page instead of closing the vacancy for good.
    interpretStatuses: [200, 404],
    api404Authoritative: false,
    interpret: (json, parts, status) => classifyVdabVacancy(json, parts.id, status),
  },
  {
    id: 'greenhouse-embedded',
    // Last in the list, so a board with its own entry answers for its own links.
    // Company careers pages can expose only gh_jid, with no Greenhouse board.
    // The embed redirect supplies the board; a second per-job API request is
    // still required because even closed jobs can have an embed redirect.
    // An already-redirected embed URL on a board host (`…/embed/job_app?token=N`,
    // no `for`) is the same posting — read its token as the id and let the
    // followEmbed supply the board. #7526
    // Scanners often record these pages as plain http (http://block.xyz/careers/
    // jobs/N?gh_jid=N); only the gh_jid matters and both API hosts are fixed, so
    // the page's scheme is accepted.
    acceptsHttp: true,
    match(u) {
      if (GREENHOUSE_BOARD_HOSTS.has(u.hostname)) {
        if (u.protocol !== 'https:' || !/^\/embed\/job_app\/?$/.test(u.pathname) || u.searchParams.has('for')) return null;
        const id = u.searchParams.get('token');
        return id && /^\d+$/.test(id) ? { id } : null;
      }
      if (/(^|\.)greenhouse\.io$/.test(u.hostname)) return null;
      // On these boards the link's path is the posting; a gh_jid in the query is a leftover.
      if (ownsPostingId(u.hostname.toLowerCase())) return null;
      const id = u.searchParams.get('gh_jid');
      if (!id || !/^\d+$/.test(id)) return null;
      // The careers domain's name (block.xyz, careers.stripe.com) is the usual
      // board slug. It is only a guess, so followEmbed uses it only after the
      // embed endpoint has no public job under this id, and only when that
      // board exists.
      const labels = u.hostname.toLowerCase().split('.');
      const boardHint = labels.length >= 2 ? labels[labels.length - 2] : '';
      return /^[a-z0-9-]+$/.test(boardHint) ? { id, boardHint } : { id };
    },
    api: ({ id }) => `https://boards.greenhouse.io/embed/job_app?token=${id}`,
    // web-ui adaptation: the parent fetches with `redirect: 'manual'` and reads
    // the Location header. safeGet instead follows the chain itself (each hop
    // isValidJobUrl-revalidated), so the redirect target is `res.finalUrl`. No
    // redirect at all → finalUrl is the embed URL, which carries no `for` → null.
    // A closed job answers the embed with 404 and no board, so the per-job API
    // is asked on the board the careers domain names (#9143).
    async followEmbed(res, { id, boardHint }, ctx = {}) {
      if (res.status === 404 && boardHint && ctx.get) {
        const board = await ctx.get(`https://boards-api.greenhouse.io/v1/boards/${boardHint}`, ctx.fetchOpts('application/json'));
        if (!board || board.status !== 200) return null;
        return `https://boards-api.greenhouse.io/v1/boards/${boardHint}/jobs/${id}`;
      }
      let target;
      try { target = new URL(res.finalUrl); } catch { return null; }
      if (target.protocol !== 'https:' || !/(^|\.)greenhouse\.io$/.test(target.hostname)) return null;
      const board = target.searchParams.get('for');
      // The board is one URL path segment. isSafeValue also accepts Workday's
      // multi-segment paths, so reject a decoded slash here explicitly.
      if (!isSafeValue(board) || board.includes('/') || target.searchParams.get('token') !== id) return null;
      return `https://boards-api.greenhouse.io/v1/boards/${board}/jobs/${id}`;
    },
  },
];

/**
 * Decide liveness for one Ashby posting from its org's job-board API payload.
 * Pure + deterministic (no I/O), mirroring classifyLiveness in liveness-core.mjs.
 *
 * A present, listed posting → active. A posting the board does not list, absent
 * or explicitly `isListed: false`, → uncertain: Ashby keeps an unlisted posting
 * live behind its direct link, so absence from the public board is not proof it
 * closed (#9093). An unexpected shape → null (inconclusive), so a future API
 * change degrades to an uncertain result rather than a false "expired".
 *
 * @param {any} json - parsed job-board response, expected shape `{ jobs: [...] }`
 * @param {string} jobId - the {jobId} from jobs.ashbyhq.com/{org}/{jobId}
 * @returns {{ result: 'active' | 'uncertain', code: string, reason: string } | null}
 */
export function classifyAshbyBoard(json, jobId) {
  if (!json || !Array.isArray(json.jobs)) return null; // unexpected shape → fall back
  const target = String(jobId).toLowerCase();
  const job = json.jobs.find((j) => typeof j?.id === 'string' && j.id.toLowerCase() === target);
  if (job && job.isListed !== false) {
    return { result: 'active', code: 'ashby_api_ok', reason: 'Ashby posting is listed on the board (live)' };
  }
  return { result: 'uncertain', code: 'ashby_api_unlisted', reason: 'Ashby posting not listed on the public board (removed, or unlisted but live)' };
}

/**
 * The notice on UKG's empty detail page, the one the browser shows as "This
 * opportunity is currently not available." An internal-only posting's page has
 * no record either, but carries a sign-in notice instead, so it does not match.
 */
const ULTIPRO_UNAVAILABLE_NOTICE = 'data-i18n="Opportunity.OpportunityError.OpportunityUnavailableMessage"';

/**
 * Decide liveness for one UltiPro (UKG Pro Recruiting) posting from its own
 * detail page. Pure + deterministic (no I/O).
 *
 * A posting's page embeds its record, and the record for THIS id says whether
 * it is closed: `OpportunityIsClosed` false is live, true is closed (a closed
 * posting can keep its whole page, only without an Apply control). A posting
 * UKG no longer shows gets the board's empty page: no record, and the
 * "opportunity unavailable" notice. Anything else (a record for another id or
 * without the flag, an internal-only notice, an error page, a markup change)
 * returns null so the browser rung decides. (Parent #6090.)
 *
 * @param {any} html - the detail page's body
 * @param {string} id - the opportunityId from the posting URL
 * @returns {{ result: 'active' | 'expired', code: string, reason: string } | null}
 */
export function classifyUltiproDetailPage(html, id) {
  if (typeof html !== 'string' || !html) return null;
  let page;
  try {
    page = extractCandidateOpportunityDetail(html, id);
  } catch {
    return null; // a record for another id, or one that no longer parses
  }
  if (page.status === 'ok') {
    const closed = page.detail.OpportunityIsClosed;
    if (typeof closed !== 'boolean') return null;
    return closed
      ? { result: 'expired', code: 'ultipro_api_closed', reason: 'UKG marks the opportunity closed (OpportunityIsClosed)' }
      : { result: 'active', code: 'ultipro_api_open', reason: 'UKG marks the opportunity open (live)' };
  }
  return html.includes(ULTIPRO_UNAVAILABLE_NOTICE)
    ? { result: 'expired', code: 'ultipro_api_unavailable', reason: 'UKG shows "This opportunity is currently not available."' }
    : null;
}

/**
 * Decide liveness for one Workable posting from its v2 endpoint JSON.
 * Pure + deterministic (no I/O), mirroring classifyLiveness in liveness-core.mjs.
 *
 * The live shape is `state: "published"`; every other readable state stays
 * `uncertain` rather than expired, because the endpoint is authoritative in the
 * removed direction through its 404 alone, and a state this rung does not
 * recognise is exactly the case a page read cannot improve on: Workable pages
 * render client-side, so the fallback would call a live posting expired. An
 * unreadable body returns null.
 *
 * @param {any} posting - the parsed v2 endpoint response
 * @returns {{ result: 'active' | 'uncertain', code: string, reason: string } | null}
 */
export function classifyWorkablePosting(posting) {
  if (!posting || typeof posting !== 'object') return null;
  if (posting.state === 'published') {
    return { result: 'active', code: 'workable_api_published', reason: 'Workable reports the posting published (live)' };
  }
  return {
    result: 'uncertain',
    code: 'workable_state_unrecognised',
    reason: `Workable reports state ${String(posting.state)}; not a verdict this rung can make`,
  };
}

/**
 * Decide liveness for one No Fluff Jobs posting from its /api/posting/{slug} answer.
 * Pure + deterministic (no I/O), mirroring classifyWorkablePosting.
 *
 * "PUBLISHED" is live and "EXPIRED" is the board's own word for closed; on a 404,
 * only "DOES_NOT_EXIST" says the posting is gone. Any other status on a 200 is
 * one this rung has not seen, so it stays uncertain rather than falling to the
 * page, which reads most closed postings on this board as active. A body with no
 * status, and a 404 saying anything else, return null.
 *
 * @param {any} posting - the parsed per-posting API response
 * @param {number} [httpStatus=200] - the response's HTTP status (200 or 404)
 * @returns {{ result: 'active' | 'expired' | 'uncertain', code: string, reason: string } | null}
 */
export function classifyNoFluffJobsPosting(posting, httpStatus = 200) {
  if (!posting || typeof posting !== 'object' || typeof posting.status !== 'string' || !posting.status) return null;
  if (httpStatus === 404) {
    return posting.status === 'DOES_NOT_EXIST'
      ? { result: 'expired', code: 'nofluffjobs_api_gone', reason: 'No Fluff Jobs has no posting under this slug (404 DOES_NOT_EXIST)' }
      : null;
  }
  if (posting.status === 'PUBLISHED') {
    return { result: 'active', code: 'nofluffjobs_api_published', reason: 'No Fluff Jobs reports the posting published (live)' };
  }
  if (posting.status === 'EXPIRED') {
    const days = Number.isFinite(posting.expiredBeforeDays) ? ` ${posting.expiredBeforeDays} day(s) ago` : '';
    return { result: 'expired', code: 'nofluffjobs_api_expired', reason: `No Fluff Jobs reports the posting expired${days}` };
  }
  return {
    result: 'uncertain',
    code: 'nofluffjobs_status_unrecognised',
    reason: `No Fluff Jobs reports status ${String(posting.status)}; not a verdict this rung can make`,
  };
}

// True when an id read from a board's answer is THIS posting's id: the same
// string, or a safe integer that prints as it. An array, an object, or a number
// too large to be exact (a 19-digit Tencent id parsed as a number) never matches.
function isSameId(value, id) {
  if (typeof value === 'string') return value === id;
  return Number.isSafeInteger(value) && String(value) === id;
}

/**
 * Decide liveness for one Tencent posting from its ByPostId answer (HTTP 200 or
 * 500). Pure + deterministic (no I/O), mirroring classifyNoFluffJobsPosting.
 *
 * `Code 200` carrying THIS PostId is live. `Code 500` with `Data: "E1005"` is
 * the board's answer for a posting it no longer has; an id that never existed
 * gets it too, and neither belongs in the pipeline. Any other readable answer,
 * a Code 200 for another PostId included, stays uncertain rather than falling
 * to the page, which misreads this board both ways. An unreadable body returns
 * null.
 *
 * @param {any} json - parsed ByPostId body
 * @param {string} postId - the postId query parameter of the posting URL
 * @returns {{ result: 'active' | 'expired' | 'uncertain', code: string, reason: string } | null}
 */
export function classifyTencentPost(json, postId) {
  if (!json || typeof json !== 'object') return null;
  if (json.Code === 200 && isSameId(json.Data?.PostId, postId)) {
    return { result: 'active', code: 'tencent_api_active', reason: 'Tencent returns the posting (live)' };
  }
  if (json.Code === 500 && json.Data === 'E1005') {
    return { result: 'expired', code: 'tencent_api_e1005', reason: 'Tencent answers E1005: posting closed or removed' };
  }
  // Data is a string on every non-200 answer seen; name anything else by its type.
  const data = typeof json.Data === 'string' ? json.Data.slice(0, 80) : json.Data === null ? 'null' : typeof json.Data;
  return {
    result: 'uncertain',
    code: 'tencent_answer_unrecognised',
    reason: json.Code === 200
      ? 'Tencent answers Code 200 without this PostId; not a verdict this rung can make'
      : `Tencent answers Code ${String(json.Code)}, Data ${data}; not a verdict this rung can make`,
  };
}

/**
 * Decide liveness for one VDAB vacancy from its detail answer (HTTP 200 or 404).
 * Pure + deterministic (no I/O), mirroring classifyNoFluffJobsPosting.
 *
 * `gepubliceerd` is what the page's closed banner reports ("Deze vacature is
 * niet meer gepubliceerd"): true is live. An unpublished vacancy's `status` says
 * why. PASSIEF is closed. HANGEND (pending) also covers vacancies VDAB has not
 * published yet, so it stays uncertain: an expired verdict is one scan --verify
 * records for good. An unpublished status this rung has not seen stays
 * uncertain too. On a 404, only NOT_FOUND says the id is gone. A record for
 * another vacancy, or one without the flag, returns null.
 *
 * @param {any} json - the parsed detail response
 * @param {string} id - the vacancy id from the posting URL
 * @param {number} [httpStatus=200] - the response's HTTP status (200 or 404)
 * @returns {{ result: 'active' | 'expired' | 'uncertain', code: string, reason: string } | null}
 */
export function classifyVdabVacancy(json, id, httpStatus = 200) {
  if (!json || typeof json !== 'object') return null;
  if (httpStatus === 404) {
    return json.code === 'NOT_FOUND'
      ? { result: 'expired', code: 'vdab_api_gone', reason: 'VDAB has no vacancy under this id (404 NOT_FOUND)' }
      : null;
  }
  if (!isSameId(json.referentie?.id, id) || typeof json.gepubliceerd !== 'boolean') return null;
  if (json.gepubliceerd) {
    return { result: 'active', code: 'vdab_api_published', reason: 'VDAB reports the vacancy published (live)' };
  }
  if (json.status === 'PASSIEF') {
    return { result: 'expired', code: 'vdab_api_closed', reason: 'VDAB reports the vacancy no longer published (PASSIEF)' };
  }
  if (json.status === 'HANGEND') {
    return { result: 'uncertain', code: 'vdab_api_pending', reason: 'VDAB reports the vacancy pending (HANGEND): not published, and not closed' };
  }
  return {
    result: 'uncertain',
    code: 'vdab_status_unrecognised',
    reason: `VDAB reports the vacancy unpublished with status ${String(json.status)}; not a verdict this rung can make`,
  };
}

/**
 * Classify one HireHive per-posting API answer (see the `hirehive` entry).
 * A 200 counts only when the body is the posting the URL names.
 * @param {any} json
 * @param {string} id - `job_<shortid>` (v2) or the posting number (v1)
 * @param {number} httpStatus
 * @returns {{ result: 'active' | 'expired', code: string, reason: string } | null}
 */
export function classifyHireHivePosting(json, id, httpStatus = 200) {
  if (httpStatus === 404) {
    return json?.message === 'Job is not published'
      ? { result: 'expired', code: 'hirehive_unpublished', reason: 'HireHive API: "Job is not published" (the posting page says the job is no longer available)' }
      : null;
  }
  if (httpStatus !== 200 || !json || String(json.id) !== String(id) || typeof json.title !== 'string' || !json.title.trim()) return null;
  return { result: 'active', code: 'hirehive_api_ok', reason: 'HireHive API returns the published posting (live)' };
}

/**
 * Decide liveness for one Zoho Recruit posting from its own page.
 * Pure + deterministic (no I/O), mirroring classifyAshbyBoard.
 *
 * A live posting page embeds its record; a record for THIS id marked `Is_Locked`
 * or unpublished is a posting the career site shows as filled (expired), any
 * other record for it is live. A removed posting is a 200 page with no record
 * and Zoho's "This job posting is no longer available." notice. Anything else (a
 * record for another id, an error page, a markup change) returns null.
 *
 * @param {any} html - the posting page's body
 * @param {string} id - the {id} path segment from the posting URL
 * @returns {{ result: 'active' | 'expired', code: string, reason: string } | null}
 */
export function classifyZohoPostingPage(html, id) {
  if (typeof html !== 'string' || !html) return null;
  const record = parseZohoDetailPage(html);
  if (record) {
    if (String(record.id) !== String(id)) return null;
    return isZohoRecordClosed(record)
      ? { result: 'expired', code: 'zoho_recruit_filled', reason: 'Zoho Recruit marks the posting locked or unpublished (filled)' }
      : { result: 'active', code: 'zoho_recruit_page_ok', reason: 'Zoho Recruit posting page carries the open posting (live)' };
  }
  return /This job posting is no longer available/i.test(html)
    ? { result: 'expired', code: 'zoho_recruit_unavailable', reason: 'Zoho Recruit shows "This job posting is no longer available."' }
    : null;
}

// LinkedIn renders a closed posting with an explicit banner and drops the apply
// control. A live posting shows one of two apply controls: the on-site button,
// or the off-site sign-in modal.
const LINKEDIN_CLOSED_MARKER = /No longer accepting applications/i;
const LINKEDIN_APPLY_CONTROL = /public_jobs_apply-link-onsite|job-details-topcard-apply-modal/;

/**
 * Decide liveness for one LinkedIn posting from its guest-endpoint HTML.
 * Pure + deterministic (no I/O), mirroring classifyLiveness in liveness-core.mjs.
 *
 * The two signals are read independently and must agree before this concludes
 * anything. A body carrying the closed banner AND an apply control, or neither,
 * is a page this rung does not recognise — a layout change, a partial render, an
 * interstitial — and it answers `uncertain` rather than picking the likelier
 * answer. A wrong `expired` costs a real job the user never sees again, while a
 * wrong `uncertain` costs one re-check.
 *
 * @param {any} html - the guest endpoint's response body
 * @returns {{ result: 'active' | 'expired' | 'uncertain', code: string, reason: string } | null}
 *   null = nothing to read (empty or non-string body) → caller falls back.
 */
export function classifyLinkedInPosting(html) {
  if (typeof html !== 'string' || html.length === 0) return null;
  const closed = LINKEDIN_CLOSED_MARKER.test(html);
  const apply = LINKEDIN_APPLY_CONTROL.test(html);
  if (closed && !apply) {
    return {
      result: 'expired',
      code: 'linkedin_closed_marker',
      reason: 'LinkedIn shows "No longer accepting applications" and no apply control',
    };
  }
  if (apply && !closed) {
    return {
      result: 'active',
      code: 'linkedin_apply_control',
      reason: 'LinkedIn shows an apply control and no closure banner (live)',
    };
  }
  return {
    result: 'uncertain',
    code: 'linkedin_signals_disagree',
    reason: closed
      ? 'LinkedIn shows both a closure banner and an apply control — unrecognised page'
      : 'LinkedIn shows neither a closure banner nor an apply control — unrecognised page',
  };
}

/**
 * Decide liveness for one Workday posting from the body of a 403 on its per-job
 * CXS endpoint. Pure + deterministic (no I/O), mirroring classifyAshbyBoard.
 *
 * On this endpoint a live posting is a 200 and a missing one is a 404, both
 * concluded from the status alone by the generic path. A withdrawn posting is a
 * 403 whose JSON body carries `errorCode: "S22"`, "permission denied" — the only
 * case where the body decides. Only that exact S22 shape reads as expired; any
 * other 403 body — a WAF or bot-wall page, or a Workday error with a different
 * code — stays inconclusive.
 *
 * @param {any} json - parsed body of a 403 from the CXS per-job endpoint
 * @returns {{ result: 'expired', code: string, reason: string } | null}
 */
export function classifyWorkday403(json) {
  return json?.httpStatus === 403 && json?.errorCode === 'S22'
    ? { result: 'expired', code: 'workday_api_withdrawn', reason: 'Workday CXS answers 403 S22 — posting withdrawn' }
    : null;
}

/**
 * Map a posting URL to its ATS API URL, or null if it isn't a known ATS posting
 * (or any extracted segment fails the strict charset). Pure + deterministic.
 * @param {string} rawUrl
 * @returns {{ ats: string, apiUrl: string, parts: Record<string, string>, timeoutMs?: number, throttleMs?: number, interpret?: Function, interpretStatuses?: number[], api404Authoritative: boolean } | null}
 */
export function resolveAtsApi(rawUrl) {
  let u;
  try {
    u = new URL(rawUrl);
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
  const plainHttp = u.protocol === 'http:';
  for (const provider of ATS_PROVIDERS) {
    // Plain http resolves only for a provider that opts in: one whose API host is
    // fixed and never derived from the page URL, so the page's scheme is
    // irrelevant (Tencent writes its own PostURL as http).
    if (plainHttp && !provider.acceptsHttp) continue;
    const parts = provider.match(u);
    if (!parts) continue;
    // SSRF guard: every derived value must be safe — a single path segment for
    // most providers, or (Workday) a slash-separated sequence of safe segments.
    // isSafeValue enforces the same charset + no-".." rule either way.
    if (!Object.values(parts).every(isSafeValue)) return null;
    return {
      ats: provider.id,
      apiUrl: provider.api(parts),
      parts,
      timeoutMs: provider.timeoutMs,
      throttleMs: provider.throttleMs,
      accept: provider.accept,
      headers: typeof provider.headers === 'function' ? provider.headers(parts) : provider.headers,
      rawBody: provider.rawBody === true,
      followEmbed: provider.followEmbed,
      interpret: provider.interpret,
      interpretStatuses: provider.interpretStatuses,
      api404Authoritative: provider.api404Authoritative !== false,
      apiUnavailableUncertain: provider.apiUnavailableUncertain === true,
    };
  }
  return null;
}

/** True if `url` is an ATS posting we can check via API (lets callers stay lazy about the browser). */
export function isAtsPosting(url) {
  return resolveAtsApi(url) !== null;
}

// Test seam: swap the SSRF-safe GET so the route's success/expired/uncertain
// paths are exercisable without live DNS/network (same pattern as
// safe-fetch `_setTransport` / logos `_setFaviconFetcher`).
let _get = safeGet;
export function _setSafeGet(fn) { _get = fn || safeGet; }

/**
 * Zero-token liveness check via the posting's ATS API.
 * @param {string} url
 * @param {{ safeGet?: typeof safeGet, sleep?: (ms: number) => Promise<any> }} [deps]
 *   safeGet: the SSRF-safe GET seam (tests). sleep: the provider-throttle timer
 *   seam (tests), so a 3.5 s LinkedIn slot does not slow the suite.
 * @returns {Promise<{ result: 'active' | 'expired' | 'uncertain', code: string, reason: string, provider: string } | null>}
 *   null = not a known ATS posting, or inconclusive → caller reports `uncertain`.
 */
export async function checkLivenessViaApi(url, deps = {}) {
  const get = deps.safeGet || _get;
  const sleep = deps.sleep || defaultSleep;
  // A Telegram channel post permalink is a message page, not an employer
  // posting: no ATS API can confirm it, and its 404/410 must not close the
  // vacancy (#9690).
  if (isTelegramPostPermalink(url)) {
    return { result: 'uncertain', code: 'non_employer_post_url', reason: 'Telegram post permalink — a channel message, not an employer posting page' };
  }
  const resolved = resolveAtsApi(url);
  if (!resolved) return null;
  const { ats, parts, interpret, interpretStatuses, timeoutMs, throttleMs, accept, headers, rawBody, followEmbed, api404Authoritative, apiUnavailableUncertain } = resolved;
  let { apiUrl } = resolved;
  const withProvider = (r) => (r ? { ...r, provider: ats } : r);
  const fetchOpts = (acceptHeader, extra) => ({
    timeoutMs: timeoutMs || TIMEOUT_MS,
    maxBytes: MAX_JSON_BYTES,
    userAgent: LIVENESS_UA,
    headers: { Accept: acceptHeader || 'application/json', ...(extra || {}) },
  });
  // The statuses whose body `interpret` reads. A 404/410 outside this list keeps
  // the generic rule below; one inside it is handed to `interpret` instead.
  const readStatuses = interpretStatuses || [200];
  // Handed to `interpret` so a provider that needs one more request can make it
  // through the same seam (HiBob asks the tenant board before closing).
  const interpretCtx = { get, fetchOpts };

  // Wait out any provider rate limit BEFORE arming the timeout, so the spacing
  // does not eat the budget the request itself needs.
  await throttleProviderRequest(ats, throttleMs, sleep);

  let res;
  try {
    res = await get(apiUrl, fetchOpts(accept, headers));
    if (res && followEmbed) {
      // Two-step (greenhouse-embedded, workable-short): the first response only
      // names the board/account; the per-job API on the fixed host decides.
      const jobApiUrl = await followEmbed(res, parts, { get, fetchOpts });
      if (!jobApiUrl) return null;
      apiUrl = jobApiUrl;
      res = await get(apiUrl, fetchOpts('application/json'));
    }
  } catch {
    return null; // network / timeout / SSRF-block / unsafe redirect → inconclusive
  }
  if (!res) return null;

  // safeGet follows redirects (per-hop isValidJobUrl-validated) and returns the
  // FINAL response. The parent refused server-side redirects outright
  // (`redirect: 'error'`) as an SSRF + ambiguity guard; preserve that intent by
  // treating a landing on a DIFFERENT origin than the fixed API host as
  // inconclusive (a same-host trailing-slash 301 is fine and kept).
  try {
    if (res.finalUrl && new URL(res.finalUrl).origin !== new URL(apiUrl).origin) {
      return null;
    }
  } catch {
    return null;
  }

  if ((res.status === 404 || res.status === 410) && !readStatuses.includes(res.status)) {
    if (!api404Authoritative) return null; // inconclusive → report uncertain
    return withProvider({ result: 'expired', code: `${ats}_api_gone`, reason: `ATS API ${res.status} — posting removed` });
  }
  // Providers with an `interpret` step read the body of the statuses they list
  // (by default the 200: org-level boards, and per-job APIs whose 200 can still
  // describe a closed posting, plus the error statuses above). Any other 200 is
  // proof the posting is live.
  if (interpret && readStatuses.includes(res.status)) {
    try {
      if (rawBody) return withProvider(await interpret(res.text || '', parts, res.status, interpretCtx));
      let json;
      try {
        json = JSON.parse(res.text || '');
      } catch {
        return null; // unparseable body → inconclusive
      }
      return withProvider(await interpret(json, parts, res.status, interpretCtx));
    } catch {
      return null; // an interpret step that failed is inconclusive, never a verdict
    }
  }
  if (res.status === 200) {
    return withProvider({ result: 'active', code: `${ats}_api_ok`, reason: 'ATS API returns the posting (live)' });
  }
  // Workday only: a throttled or failing CXS API says nothing about the posting
  // (#8425). Report uncertain so a later scan retries.
  if (apiUnavailableUncertain && (res.status === 429 || res.status >= 500)) {
    return withProvider({ result: 'uncertain', code: `${ats}_api_unavailable`, reason: `ATS API answered ${res.status} — inconclusive, retry later` });
  }
  return null; // 429 / 5xx / other → inconclusive
}
