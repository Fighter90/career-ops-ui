/**
 * Kariyer.net adapter (registry contract).
 *
 * A board-wide source: one entry covers Türkiye's whole country-wide board, so
 * it matches on an explicit `provider: kariyer` pin — and, like the parent's
 * own detection, also claims the board's listing URL when a company entry
 * carries one directly. It never matches an employer profile
 * (`/firma-profil/…`) or a single posting (`/is-ilani/…`) on the same host: a
 * company entry must not pull in the whole country's board.
 *
 *   tracked_companies:
 *     - name: Kariyer.net
 *       provider: kariyer
 *       careers_url: https://www.kariyer.net/is-ilanlari   # optional
 *       api: https://candidatewebapigw.kariyer.net/search  # optional override
 *       max_pages: 50                                      # optional, cap 100
 *       kariyer: { fetchDetails: true, detailLimit: 25 }    # optional JD text
 *       enabled: true
 *
 * Every request goes to the source's fixed gateway; `api:` is honoured only
 * when it is an HTTPS URL on that exact host (`pinnedOverride`, mirroring the
 * source's `assertKariyerUrl`). An off-host override silently falls back to the
 * canonical endpoint — `buildEndpoint` never throws and always answers a
 * string.
 *
 * Ported from the parent's providers/kariyer.mjs (upstream #7164).
 */
import { fetchKariyer, SEARCH_URL, isKariyerListingUrl } from '../../sources/kariyer.mjs';
import { pinnedOverride } from '../../sources/_override.mjs';

// Exact host rule — mirrors the source's assertKariyerUrl. Hardcoded rather
// than built from a variable: the host is a module constant, and CodeQL flags
// RegExp-from-variable as incomplete escaping regardless.
const KARIYER_API_HOST_RE = /^candidatewebapigw\.kariyer\.net$/i;

export const kariyerAdapter = {
  id: 'kariyer',
  label: 'Kariyer.net',
  matches(company) {
    if (!company || typeof company !== 'object') return false;
    if (company.provider === 'kariyer') return true;
    return isKariyerListingUrl(company.careers_url) || isKariyerListingUrl(company.api);
  },
  buildEndpoint(company) {
    return pinnedOverride(company?.api, KARIYER_API_HOST_RE) || SEARCH_URL;
  },
  fetch: fetchKariyer,
};
