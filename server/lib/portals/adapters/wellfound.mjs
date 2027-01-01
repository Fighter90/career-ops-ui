/**
 * Wellfound adapter (registry contract). Ported with the parent's
 * providers/wellfound.mjs (upstream #7353).
 *
 * One source, two branches, both matched here:
 *
 * 1. A tracked company's page — auto-detected from `careers_url` / `api:` on
 *    `https://wellfound.com/company/{slug}` (any deeper path reads only the
 *    slug):
 *
 *      tracked_companies:
 *        - name: ExampleCo
 *          careers_url: https://wellfound.com/company/exampleco
 *          enabled: true
 *
 * 2. The board — reached ONLY through an explicit `provider: wellfound` plus a
 *    `wellfound:` block that narrows the global search (the block is validated
 *    by the source before any request, so a malformed one is that entry's
 *    error, never a silent skip):
 *
 *      tracked_companies:
 *        - name: Wellfound (QA, Germany)
 *          provider: wellfound
 *          wellfound:
 *            roles: [qa-engineer]
 *            locations: [germany]
 *
 *    A `wellfound.com/role/…` URL does NOT select the board.
 *
 * buildEndpoint returns a string or null and never throws: the board root for
 * the block branch, the company jobs URL for the URL branch. Anything else is
 * null, which resolveAdapter treats as no endpoint (fail-soft per company).
 */
import { fetchWellfound, companySlugFromUrl, isBoardEntry, companyJobsUrl, ORIGIN } from '../../sources/wellfound.mjs';

export const wellfoundAdapter = {
  id: 'wellfound',
  label: 'Wellfound',
  matches(company) {
    if (!company || typeof company !== 'object') return false;
    if (isBoardEntry(company)) return true;
    return !!companySlugFromUrl(company.careers_url) || !!companySlugFromUrl(company.api);
  },
  buildEndpoint(company) {
    if (isBoardEntry(company)) return ORIGIN;
    const slug = companySlugFromUrl(company?.careers_url) ?? companySlugFromUrl(company?.api);
    return slug ? companyJobsUrl(slug) : null;
  },
  fetch: fetchWellfound,
};
