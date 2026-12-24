/**
 * Jobindex adapter (registry contract) — CAR-315, parent career-ops #7768
 * parity (providers/jobindex.mjs).
 *
 * jobindex.dk is a job-board-style source: the entry's `careers_url` is the
 * search the user built on the site (or the bare host for the whole board),
 * and the source reads the RSS twin of that search:
 *
 *   tracked_companies:
 *     - name: Jobindex — Python
 *       careers_url: https://www.jobindex.dk/jobsoegning?q=python
 *       provider: jobindex       # optional; the URL alone auto-detects
 *       max_pages: 25            # optional
 *       enabled: true
 *
 * `provider: jobindex` selects explicitly; a `careers_url`/`api:` on the
 * pinned hosts (`www.jobindex.dk`, `jobindex.dk`) auto-detects. buildEndpoint
 * returns the search URL STRING (the source rebuilds the feed URL and pages it
 * itself) or null — resolveAdapter skips a non-string endpoint, so an
 * unusable URL resolves to nothing instead of aborting a scan. The HTTP fetch
 * + RSS walk lives in server/lib/sources/jobindex.mjs, which re-validates the
 * host before any request.
 */
import { fetchJobindex, parseSearchUrl } from '../../sources/jobindex.mjs';

export const jobindexAdapter = {
  id: 'jobindex',
  label: 'Jobindex',
  matches(company) {
    if (!company || typeof company !== 'object') return false;
    if (company.provider === 'jobindex') return true;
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
  fetch: fetchJobindex,
};
