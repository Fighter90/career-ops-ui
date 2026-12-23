/**
 * SAP SuccessFactors "classic" career site adapter (registry contract).
 * Per-company ATS.
 *
 * Detects the plain SAP-hosted board — `https://career<N>.successfactors.(eu|com)`
 * with the `/career` path and a `company` id — either from that `careers_url`/
 * `api:` or from an explicit `provider: successfactors-classic`. The endpoint is
 * the tenant's public search page (`{origin}/career?company=<ID>&navBarLevel=JOB_SEARCH`);
 * the cookie + CSRF bootstrap and the DWR search walk live in
 * server/lib/sources/successfactors-classic.mjs.
 *
 * This is NOT the Recruiting Marketing site `successfactors.mjs` reads: the RMK
 * source leaves these URLs to this adapter (its `matches()` excludes them), so
 * no URL is claimed by both. Wire a classic board either by its URL or with the
 * explicit provider.
 *
 *   tracked_companies:
 *     - name: Naturgy
 *       careers_url: https://career5.successfactors.eu/career?company=NATURGY
 *       enabled: true
 *     # optional:
 *     #   max_pages: 5   # pages of 50 postings (default 20, hard cap 100)
 *
 * Ported from the parent's providers/successfactors-classic.mjs (upstream #7341).
 */
import { fetchSuccessfactorsClassic, resolveConfig } from '../../sources/successfactors-classic.mjs';

export const successfactorsClassicAdapter = {
  id: 'successfactors-classic',
  label: 'SAP SuccessFactors (classic career site)',
  matches(company) {
    if (!company || typeof company !== 'object') return false;
    if (company.provider === 'successfactors-classic') return true;
    return resolveConfig(company) !== null;
  },
  buildEndpoint(company) {
    // resolveConfig is the guard: it wraps the URL parse and every read of the
    // entry, so it returns null instead of throwing — this never throws either.
    const cfg = resolveConfig(company);
    return cfg ? `${cfg.origin}${cfg.searchPage}` : null;
  },
  fetch: fetchSuccessfactorsClassic,
};
