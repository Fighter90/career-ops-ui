/**
 * ITJobs adapter (registry contract) — itjobs.pt, the Portuguese IT job board
 * (parent career-ops `providers/itjobs.mjs` parity, upstream #7687).
 *
 * A board-wide aggregator: ONE public RSS feed covers the whole board, so it
 * matches ONLY on an explicit `provider: itjobs` field — never on a
 * careers_url, which would silently claim every ITJobs listing page. There is
 * no per-entry URL and no override: buildEndpoint always resolves the fixed
 * feed, and the source re-pins it (assertItjobsUrl) before every request.
 *
 * Example portals.yml entry — the web-ui EN scanner walks `tracked_companies:`
 * only (`job_boards:` is a known key but is never iterated), so the explicit
 * provider field is what wires this board in:
 *
 *   tracked_companies:
 *     - name: ITJobs
 *       provider: itjobs
 *       enabled: true
 */
import { fetchItjobs, FEED_URL } from '../../sources/itjobs.mjs';

export const itjobsAdapter = {
  id: 'itjobs',
  label: 'ITJobs',
  matches(company) {
    return !!company && typeof company === 'object' && company.provider === 'itjobs';
  },
  // A fixed literal feed URL: nothing from the entry can move the endpoint.
  buildEndpoint() {
    return FEED_URL;
  },
  fetch: fetchItjobs,
};
