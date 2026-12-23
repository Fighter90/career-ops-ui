/**
 * Goldman Sachs adapter (registry contract) — CAR-310, parent career-ops
 * PR #7319 parity (providers/goldman.mjs).
 *
 * PER-COMPANY: Goldman's careers site (higher.gs.com) is its own Next.js app,
 * so no ATS reads the board. An entry is claimed by an explicit
 * `provider: goldman`, or by an https `careers_url` whose hostname is exactly
 * `higher.gs.com` (case-insensitive, any path) — look-alike hosts, `http:`,
 * malformed and non-string URLs are refused:
 *
 *   tracked_companies:
 *     - name: Goldman Sachs
 *       careers_url: https://higher.gs.com/results
 *       provider: goldman                            # optional, the URL suffices
 *       goldman:
 *         experiences: [PROFESSIONAL, EARLY_CAREER]  # optional
 *       max_pages: 20                                # optional, 100 roles each
 *       enabled: true
 *
 * The endpoint is the fixed public GraphQL API the site's own /results page
 * posts to; `buildEndpoint` returns that constant (re-asserted https +
 * exact host) and NEVER throws — an unusable entry resolves to nothing, which
 * resolveAdapter skips, instead of aborting a scan. The fetch + paged walk
 * lives in server/lib/sources/goldman.mjs.
 */
import {
  fetchGoldman,
  assertGoldmanUrl,
  GOLDMAN_ENDPOINT,
  GOLDMAN_SITE_HOST,
} from '../../sources/goldman.mjs';

/**
 * The detection rule, shared by matches() and buildEndpoint() so a standalone
 * call can never build an endpoint for an entry matches() would refuse.
 * @param {any} company
 * @returns {boolean}
 */
function matchesGoldman(company) {
  if (!company || typeof company !== 'object') return false;
  if (company.provider === 'goldman') return true;
  const raw = company.careers_url;
  if (typeof raw !== 'string' || !raw) return false;
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' && u.hostname.toLowerCase() === GOLDMAN_SITE_HOST;
  } catch {
    return false;
  }
}

export const goldmanAdapter = {
  id: 'goldman',
  label: 'Goldman Sachs',
  matches: matchesGoldman,
  buildEndpoint(company) {
    if (!matchesGoldman(company)) return null;
    try {
      // Re-assert the literal endpoint (https + exact host). This can only
      // fail if the constant itself were edited off-host; a null then reads
      // as "no endpoint" rather than throwing out of resolveAdapter.
      return assertGoldmanUrl(GOLDMAN_ENDPOINT);
    } catch {
      return null;
    }
  },
  fetch: fetchGoldman,
};
