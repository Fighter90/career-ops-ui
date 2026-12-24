/**
 * InHire adapter (registry contract).
 *
 * Per-tenant ATS: detects an InHire tenant from a `careers_url`/`api:` whose
 * host is `https://<tenant>.inhire.app`, or from an explicit
 * `provider: inhire`. The API endpoint is one fixed literal for every tenant
 * (the tenant travels in the `X-Tenant` header, resolved from the entry again
 * inside the fetch), so `buildEndpoint` returns that literal — never a string
 * built from the entry, and never null-throwing. The HTTP fetch + normalization
 * lives in server/lib/sources/inhire.mjs.
 *
 *   tracked_companies:
 *     - name: Acme
 *       careers_url: https://acme.inhire.app
 *       enabled: true
 */
import { fetchInhire, resolveInhireTenant, INHIRE_API_URL } from '../../sources/inhire.mjs';

export const inhireAdapter = {
  id: 'inhire',
  label: 'InHire',
  matches(company) {
    if (!company || typeof company !== 'object') return false;
    if (company.provider === 'inhire') return true;
    return resolveInhireTenant(company) !== null;
  },
  buildEndpoint(company) {
    return resolveInhireTenant(company) ? INHIRE_API_URL : null;
  },
  fetch: fetchInhire,
};
