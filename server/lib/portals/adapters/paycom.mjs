/**
 * Paycom adapter (registry contract). Ported with the parent's
 * providers/paycom.mjs (upstream #7731).
 *
 * Paycom is a single-company ATS: every employer tenant runs its board at
 * `https://www.paycomonline.net/v4/ats/web.php/portal/<clientKey>/…` (the
 * career page, and any posting link under the same portal). Matches that exact
 * https host + portal-key path shape — `provider: paycom` is accepted as an
 * explicit override, with `client_key` when the entry's url is a branded
 * careers domain.
 *
 * Example portals.yml entry:
 *
 *   tracked_companies:
 *     - name: Acme Example
 *       careers_url: https://www.paycomonline.net/v4/ats/web.php/portal/0123456789ABCDEF0123456789ABCDEF/career-page
 *       # or, on a branded domain:
 *       # provider: paycom
 *       # client_key: 0123456789ABCDEF0123456789ABCDEF
 *       enabled: true
 *
 * buildEndpoint returns the tenant's career page (the first hop — the source
 * reads the anonymous JWT off it, then POSTs the search API on the tenant's
 * own service subdomain; that suffix check lives in the source because this
 * contract only pins the endpoint it returns). An entry that names no valid
 * client key yields null — resolveAdapter treats null as no endpoint
 * (fail-soft per company).
 */
import { fetchPaycom, resolvePaycomClientKey, careerPageUrl } from '../../sources/paycom.mjs';

export const paycomAdapter = {
  id: 'paycom',
  label: 'Paycom',
  matches(company) {
    if (!company || typeof company !== 'object') return false;
    if (company.provider === 'paycom') return true;
    return resolvePaycomClientKey(company) !== null;
  },
  /**
   * @param {any} company
   * @returns {string|null} the tenant career page, or null when the entry
   *   names no Paycom client key.
   */
  buildEndpoint(company) {
    const key = resolvePaycomClientKey(company);
    return key ? careerPageUrl(key) : null;
  },
  fetch: fetchPaycom,
};
