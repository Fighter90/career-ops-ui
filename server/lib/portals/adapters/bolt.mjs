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
import { fetchBolt, POSITIONS_URL } from '../../sources/bolt.mjs';

export const boltAdapter = {
  id: 'bolt',
  label: 'Bolt',
  matches(company) {
    if (!company || typeof company !== 'object') return false;
    return company.provider === 'bolt';
  },
  // One fixed, host-pinned endpoint: the whole board arrives in a single
  // request, and nothing in the entry can move it. The literal is always a
  // string, so the adapter contract (buildEndpoint returns a string or null
  // and never throws) holds without a fail-soft catch that no entry can
  // reach; fetchBolt re-validates the same constant with assertBoltUrl before
  // any request, which is where the SSRF boundary lives.
  buildEndpoint() {
    return POSITIONS_URL;
  },
  fetch: fetchBolt,
};
