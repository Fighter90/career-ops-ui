/**
 * Kula adapter (registry contract). CAR-316 (parent #7291).
 *
 * Kula is a per-company ATS: the tenant board lives at
 * `https://careers.kula.ai/<slug>`, and the whole job list is its zero-auth
 * RSS 2.0 feed at `/<slug>/feed`. The adapter claims an entry from that host
 * (the board, any page under it, or an `api:` feed URL) or from an explicit
 * `provider: kula`, and resolves the feed endpoint. The HTTP fetch + parse
 * live in server/lib/sources/kula.mjs.
 */
import { fetchKula, resolveKulaSlug, kulaFeedUrl } from '../../sources/kula.mjs';

export const kulaAdapter = {
  id: 'kula',
  label: 'Kula',
  matches(company) {
    if (company && typeof company === 'object' && company.provider === 'kula') return true;
    return resolveKulaSlug(company) !== null;
  },
  buildEndpoint(company) {
    const slug = resolveKulaSlug(company);
    return slug ? kulaFeedUrl(slug) : null;
  },
  fetch: fetchKula,
};
