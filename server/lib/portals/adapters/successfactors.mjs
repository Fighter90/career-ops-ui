/**
 * SAP SuccessFactors (RMK) adapter (registry contract).
 *
 * Matches either an explicit `provider: successfactors` OR a `careers_url`/`api:`
 * whose host is a literal *.successfactors.(eu|com) / jobs2web.com — the branded
 * RMK portals (jobs.zf.com, jobs.schaeffler.com …) carry no "successfactors"
 * string, so those are wired with an explicit `provider: successfactors`.
 *
 * A classic career site (`career<N>.successfactors.eu/career?company=<ID>`) is a
 * different app that answers 404 on this transport: those URLs belong to
 * successfactors-classic.mjs, and `matches()` leaves them to it — no URL is ever
 * claimed by two adapters.
 *
 * The endpoint is the tenant's public RMK tile-search fragment,
 * `{origin}/tile-search-results/`, with the origin taken from the entry's
 * `api:`/careers_url and host-pinned. The HTTP fetch + tile parsing lives in
 * server/lib/sources/successfactors.mjs.
 *
 *   tracked_companies:
 *     - name: ZF
 *       provider: successfactors
 *       careers_url: https://jobs.zf.com/
 *       enabled: true
 */
import { fetchSuccessfactors, SF_HOST_RE, resolveTenantBase } from '../../sources/successfactors.mjs';
import { isClassicCareerUrl } from '../../sources/successfactors-classic.mjs';

export const successfactorsAdapter = {
  id: 'successfactors',
  label: 'SAP SuccessFactors',
  matches(company) {
    // The classic career site is a different app (DWR, not RMK) that answers
    // 404 on this transport: successfactors-classic.mjs reads it. Checked before
    // the explicit-provider shortcut, so an entry wired as plain
    // `provider: successfactors` with a classic URL still lands there.
    if (isClassicCareerUrl(company?.api || company?.careers_url)) return false;
    if (company.provider === 'successfactors') return true;
    const raw = String(company.api || company.careers_url || '').trim();
    if (!raw) return false;
    try {
      return SF_HOST_RE.test(new URL(raw).hostname);
    } catch {
      return false;
    }
  },
  buildEndpoint(company) {
    // Keep a brand/tenant path prefix (multi-brand RMK
    // holdings) — resolveTenantBase strips only trailing endpoint segments.
    const base = resolveTenantBase(company);
    return base ? `${base}/tile-search-results/` : null;
  },
  fetch: fetchSuccessfactors,
};
