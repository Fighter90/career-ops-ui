/**
 * VeloraHR adapter (registry contract).
 *
 * Per-company ATS — matches on an explicit `provider: velorahr` OR a
 * `careers_url` on a VeloraHR tenant host naming a site:
 *   https://<tenant>.career.velorahr.com/<slug>-<siteId>
 *
 * Example portals.yml entry:
 *
 *   tracked_companies:
 *     - name: Acme
 *       provider: velorahr
 *       careers_url: https://acme.career.velorahr.com/acme-careers-123
 *       enabled: true
 *       max_pages: 20          # optional, capped at 100
 *
 * buildEndpoint resolves the site from the careers_url and returns the page-0
 * offers-API URL; a careers_url that does not name a `<slug>-<siteId>` tenant
 * page yields null, which resolveAdapter treats as no endpoint (fail-soft per
 * company). The site id is the digit run ending that first path segment.
 *
 * Ported from the parent's providers/velorahr.mjs (upstream #7336).
 */
import { fetchVelorahr, resolveSite, apiUrlFor } from '../../sources/velorahr.mjs';

export const velorahrAdapter = {
  id: 'velorahr',
  label: 'VeloraHR',
  matches(company) {
    if (!company || typeof company !== 'object') return false;
    if (company.provider === 'velorahr') return true;
    return !!resolveSite(company);
  },
  buildEndpoint(company) {
    const site = resolveSite(company);
    return site ? apiUrlFor(site, 0) : null;
  },
  fetch: fetchVelorahr,
};
