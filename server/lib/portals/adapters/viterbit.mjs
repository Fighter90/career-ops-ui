/**
 * Viterbit adapter (registry contract). Ported from the parent's
 * providers/viterbit.mjs (upstream #7335, CAR-314).
 *
 * The Spanish ATS behind employers' own careers sites (careers.prosegur.com,
 * careers.viterbit.com): one `tracked_companies:` entry per site, each read
 * from its own domain. Explicit-only — the adapter matches `provider:
 * viterbit` and nothing else, because the home page is ordinary server-
 * rendered HTML and a URL pattern would claim every employer site.
 *
 *   tracked_companies:
 *     - name: Prosegur
 *       provider: viterbit
 *       careers_url: https://careers.prosegur.com/
 *       enabled: true
 *
 * buildEndpoint rebuilds the origin from `careers_url` (only the hostname is
 * taken; a non-https or non-public host yields null, which resolveAdapter
 * treats as no endpoint — fail-soft per company, never a throw). The source
 * re-derives the same origin before any I/O.
 */
import { fetchViterbit, resolveViterbitOrigin } from '../../sources/viterbit.mjs';

export const viterbitAdapter = {
  id: 'viterbit',
  label: 'Viterbit',
  matches(company) {
    return !!company && typeof company === 'object' && company.provider === 'viterbit';
  },
  /**
   * @param {any} company
   * @returns {string|null} the entry's origin, or null when it names no usable
   *   public https careers_url. `resolveViterbitOrigin` is total — it returns
   *   null for every unusable input and never throws — so the adapter's
   *   never-throw contract holds without a guard here.
   */
  buildEndpoint(company) {
    return resolveViterbitOrigin(company?.careers_url);
  },
  fetch: fetchViterbit,
};
