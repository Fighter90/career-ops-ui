/**
 * Taleez adapter (registry contract) — CAR-307, parent career-ops PR #7060
 * parity (providers/taleez.mjs).
 *
 * Per-tenant ATS: a French company's careers site lives at
 * `https://<tenant>.taleez.com`, auto-detected from `careers_url` (or an
 * explicit `api:`, which wins), or from an explicit `provider: taleez`. Only
 * the hostname is read — the input path is discarded, and the vendor's own
 * subdomains (www/app/api/…) never count as tenants.
 *
 *   tracked_companies:
 *     - name: ExampleCo
 *       careers_url: https://exampleco.taleez.com
 *       enabled: true
 *
 * buildEndpoint returns a STRING or null (never throws, so a misconfigured
 * entry cannot abort a scan); the HTTP fetch + normalization live in
 * server/lib/sources/taleez.mjs, which re-resolves the tenant and re-checks
 * every endpoint against the pinned host before any request.
 */
import { fetchTaleez, resolveTaleezTenant, taleezApiUrlFor } from '../../sources/taleez.mjs';

export const taleezAdapter = {
  id: 'taleez',
  label: 'Taleez',
  matches(company) {
    if (!company || typeof company !== 'object') return false;
    if (company.provider === 'taleez') return true;
    return resolveTaleezTenant(company) !== null;
  },
  buildEndpoint(company) {
    const tenant = resolveTaleezTenant(company);
    return tenant ? taleezApiUrlFor(tenant) : null;
  },
  fetch: fetchTaleez,
};
