/**
 * Bizneo HR adapter (registry contract) — CAR-313, parent career-ops PR #7334
 * parity (providers/bizneo.mjs).
 *
 * Per-company, EXPLICIT-PIN ONLY: Bizneo career sites run on the employer's
 * OWN domain (`empleo.<company>.com`, `jobs.<company>.com`), so there is no
 * URL pattern to auto-detect and this adapter never claims an entry that did
 * not opt in. `*.bizneo.com` is Bizneo's HR application (it redirects to a
 * sign-in page), not a careers site, so it is not claimed either.
 *
 * Wire it with `provider: bizneo` and `careers_url` pointed at the board:
 *
 *   tracked_companies:
 *     - name: Example Bizneo Co
 *       careers_url: https://empleo.exampleco.com/jobs
 *       provider: bizneo
 *       enabled: true
 *     # optional:
 *     #   max_pages: 30   # pages walked (default 30, hard cap 100)
 *
 * buildEndpoint rebuilds `https://<host>/jobs` through the source's
 * `boardHost` guard (https, public named host: no credentials, port, IP
 * literal or local name) and returns a STRING or null — resolveAdapter treats
 * a non-string endpoint as no endpoint (fail-soft per company), and the
 * source re-validates the entry before any request. The HTTP fetch + HTML
 * walk lives in server/lib/sources/bizneo.mjs.
 */
import { fetchBizneo, resolveBoardUrl } from '../../sources/bizneo.mjs';

export const bizneoAdapter = {
  id: 'bizneo',
  label: 'Bizneo HR',
  matches(company) {
    return !!company && typeof company === 'object' && company.provider === 'bizneo';
  },
  /**
   * @param {any} company
   * @returns {string|null} the board URL, or null when the entry names no
   *   usable public https careers_url.
   */
  buildEndpoint(company) {
    return resolveBoardUrl(company);
  },
  fetch: fetchBizneo,
};
