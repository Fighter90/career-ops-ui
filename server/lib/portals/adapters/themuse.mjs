/**
 * The Muse adapter (registry contract).
 *
 * Board-wide aggregator — matches ONLY on `provider: themuse`. The endpoint is
 * the server-rendered `/search` page (the public JSON jobs API was closed
 * ~2026-11-09 and 404s), with the entry's own search fields appended, and is
 * overridable via `themuse:` / `api:` on the pinned host.
 *
 * Example portals.yml entry:
 *
 *   tracked_companies:
 *     - name: The Muse
 *       provider: themuse
 *       location: Germany
 *       posted: 30
 *       enabled: true
 */
import { fetchTheMuse, readSearchParams, buildSearchUrl, SEARCH_BASE } from '../../sources/themuse.mjs';
import { pinnedOverride } from '../../sources/_override.mjs';

// Exact host match — mirrors the source's assertTheMuseUrl.
const THEMUSE_HOST_RE = /^www\.themuse\.com$/i;

export const themuseAdapter = {
  id: 'themuse',
  label: 'The Muse',
  matches(company) {
    return company.provider === 'themuse';
  },
  buildEndpoint(company) {
    const base = pinnedOverride(company.themuse, THEMUSE_HOST_RE)
      || pinnedOverride(company.api, THEMUSE_HOST_RE)
      || SEARCH_BASE;
    // The entry's search fields ride the page-1 URL; an invalid value throws
    // here, before any request (the scanner records it against this entry).
    return buildSearchUrl(base, readSearchParams(company).params, 1);
  },
  fetch: fetchTheMuse,
};
