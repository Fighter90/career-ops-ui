/**
 * IT-jobbank adapter (registry contract) — parent career-ops #9280 parity
 * (providers/itjobbank.mjs).
 *
 * it-jobbank.dk is a job-board-style source: the entry's `careers_url` is the
 * search the user built on the site (or the bare host for the whole board),
 * and the source reads the RSS twin of that search:
 *
 *   tracked_companies:
 *     - name: it-jobbank — Storkøbenhavn
 *       careers_url: https://www.it-jobbank.dk/jobsoegning?geoareaid=15182
 *       provider: itjobbank       # optional; the URL alone auto-detects
 *       max_pages: 20            # optional
 *       enabled: true
 *
 * `provider: itjobbank` selects explicitly; a `careers_url`/`api:` on the
 * pinned hosts (`www.it-jobbank.dk`, `it-jobbank.dk`) auto-detects.
 * buildEndpoint returns the search URL STRING (the source rebuilds the feed
 * URL and pages it itself) or null — resolveAdapter skips a non-string
 * endpoint, so an unusable URL resolves to nothing instead of aborting a scan.
 * The HTTP fetch + RSS walk lives in server/lib/sources/itjobbank.mjs, which
 * re-validates the host before any request.
 */
import { fetchItjobbank, parseSearchUrl } from '../../sources/itjobbank.mjs';

export const itjobbankAdapter = {
  id: 'itjobbank',
  label: 'IT-jobbank',
  matches(company) {
    if (!company || typeof company !== 'object') return false;
    if (company.provider === 'itjobbank') return true;
    try {
      parseSearchUrl(company.careers_url || company.api);
      return true;
    } catch {
      return false;
    }
  },
  buildEndpoint(company) {
    try {
      return parseSearchUrl(company?.careers_url || company?.api).href;
    } catch {
      return null;
    }
  },
  fetch: fetchItjobbank,
};
