/**
 * CareerPuck adapter (registry contract) — CAR-312, parent career-ops
 * #7126 parity (providers/careerpuck.mjs).
 *
 * A single-company ATS: every employer has a board at
 * `https://app.careerpuck.com/job-board/<permalink>`. The adapter claims such a
 * board URL (and any path under it, so a posting link resolves to its board)
 * and also honours an explicit `provider: careerpuck` — the board field that
 * lets an entry pin CareerPuck while its careers_url is a branded page:
 *
 *   tracked_companies:
 *     - name: Acme
 *       careers_url: https://app.careerpuck.com/job-board/acmeco
 *       enabled: true
 *     # or, with a branded careers page:
 *     #   careers_url: https://careers.acme.com/
 *     #   provider: careerpuck
 *     #   api: https://app.careerpuck.com/job-board/acmeco
 *
 * buildEndpoint returns the public board API URL as a STRING, or null when the
 * entry names no usable board — resolveAdapter skips a non-string endpoint, so
 * a bad entry resolves to nothing instead of aborting a scan, and
 * buildEndpoint never throws. The HTTP fetch + normalization lives in
 * server/lib/sources/careerpuck.mjs, which re-derives the permalink and
 * re-validates the endpoint before any request.
 */
import { fetchCareerPuck, resolvePermalink, careerpuckApiUrl } from '../../sources/careerpuck.mjs';

export const careerpuckAdapter = {
  id: 'careerpuck',
  label: 'CareerPuck',
  matches(company) {
    if (!company || typeof company !== 'object') return false;
    if (company.provider === 'careerpuck') return true;
    return resolvePermalink(company) !== null;
  },
  buildEndpoint(company) {
    const permalink = resolvePermalink(company);
    return permalink ? careerpuckApiUrl(permalink) : null;
  },
  fetch: fetchCareerPuck,
};
