/**
 * Bolt adapter (registry contract).
 *
 * Bolt runs its own careers site — a Next.js page that ships the whole board
 * in one HTML response, so the endpoint is fixed. Matches ONLY on
 * `provider: bolt` (provider-selected like the parent: bolt.eu is a branded
 * domain, never auto-detected from a careers_url, and whatever locale or path
 * the entry carries never decides where the request goes):
 *
 *   tracked_companies:
 *     - name: Bolt
 *       provider: bolt
 *       enabled: true
 *
 * Ported from the parent's providers/bolt.mjs (parent #7337).
 */
import {
  fetchBolt,
  assertBoltUrl,
  POSITIONS_URL,
} from '../../sources/bolt.mjs';

export const boltAdapter = {
  id: 'bolt',
  label: 'Bolt',
  matches(company) {
    if (!company || typeof company !== 'object') return false;
    return company.provider === 'bolt';
  },
  // One fixed, host-pinned endpoint: the whole board arrives in a single
  // request. The assert is defence-in-depth — it can only fail if the
  // POSITIONS_URL constant itself is edited to an off-host value, and the
  // adapter contract is that buildEndpoint never throws (fail-soft).
  buildEndpoint() {
    try {
      return assertBoltUrl(POSITIONS_URL);
    } catch {
      return null;
    }
  },
  fetch: fetchBolt,
};
