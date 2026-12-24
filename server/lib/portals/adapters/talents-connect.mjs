/**
 * Talents Connect (JobShop) adapter (registry contract) — CAR-318, parent
 * career-ops PR #7811 parity (providers/talents-connect.mjs).
 *
 * Per-tenant, EXPLICIT-PIN ONLY: every employer serves its job shop on its own
 * domain (`karriere.example.de`, `jobs.example-career.de`), so there is no
 * vendor host to auto-detect and this adapter never claims an entry that did
 * not opt in. Wire it with `provider: talents-connect` and `careers_url` (or
 * `api:`) pointed at the shop:
 *
 *   tracked_companies:
 *     - name: ExampleCo
 *       provider: talents-connect
 *       careers_url: https://karriere.example.com/
 *       enabled: true
 *     # optional:
 *     #   max_pages: 20   # pages walked (default 20, hard cap 200)
 *
 * A locale path (`/en/`, `/de-at/`) picks that language's shop; a second
 * language shop is a second entry.
 *
 * buildEndpoint returns the shop base (`https://{host}{/locale}`) or null —
 * resolveAdapter skips a non-string endpoint, so an entry with no usable public
 * https URL resolves to nothing instead of aborting a scan. The HTTP fetch +
 * page walk lives in server/lib/sources/talents-connect.mjs, which re-validates
 * the entry and keeps `redirect: 'error'` on every request.
 */
import { fetchTalentsConnect, resolveShop } from '../../sources/talents-connect.mjs';

export const talentsConnectAdapter = {
  id: 'talents-connect',
  label: 'Talents Connect (JobShop)',
  matches(company) {
    return !!company && typeof company === 'object' && company.provider === 'talents-connect';
  },
  /**
   * @param {any} company
   * @returns {string|null} the shop base URL, or null when the entry names no
   *   usable public https job shop.
   */
  buildEndpoint(company) {
    const shop = resolveShop(company?.api) || resolveShop(company?.careers_url);
    return shop ? `${shop.origin}${shop.prefix}` : null;
  },
  fetch: fetchTalentsConnect,
};
