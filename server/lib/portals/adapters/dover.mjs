/**
 * Dover adapter (registry contract).
 *
 * Single-company ATS — matches on an explicit `provider: dover` OR a
 * `careers_url` on the Dover host naming a board in either public form:
 *   https://app.dover.com/<Company>/careers/<board-uuid>
 *   https://app.dover.com/jobs/<slug>
 *
 * Example portals.yml entry:
 *
 *   tracked_companies:
 *     - name: Acme
 *       provider: dover
 *       careers_url: https://app.dover.com/Acme/careers/0f0e9d8c-7b6a-5432-1098-76543210fedc
 *       enabled: true
 *       max_pages: 5          # optional, capped at 20
 *
 * buildEndpoint is request-free: for a `<Company>/careers/<uuid>` URL it
 * returns the page-0 list API URL; for a `/jobs/<slug>` URL it returns the
 * slug-lookup URL, which fetchDover swaps for the board list after resolving
 * the uuid (parent #7290). A careers_url that names neither form yields null,
 * which resolveAdapter treats as no endpoint (fail-soft per company).
 * Ported from the parent's providers/dover.mjs (parity v1.253.0).
 */
import {
  fetchDover,
  resolveBoard,
  apiUrlFor,
  slugUrlFor,
} from '../../sources/dover.mjs';

export const doverAdapter = {
  id: 'dover',
  label: 'Dover',
  // `provider: dover` selects explicitly; a careers_url on app.dover.com whose
  // path names a board (either form) auto-detects (the header doc's
  // "auto-detects a Dover-hosted careers page" — resolveBoard does the
  // https + host + shape checks and null-guards the entry itself).
  matches(company) {
    if (!company || typeof company !== 'object') return false;
    if (company.provider === 'dover') return true;
    return !!resolveBoard(company);
  },
  buildEndpoint(company) {
    const board = resolveBoard(company);
    if (!board) return null;
    return board.slug ? slugUrlFor(board.slug) : apiUrlFor(board.board, 0);
  },
  fetch: fetchDover,
};
