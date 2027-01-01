/**
 * d.vinci adapter (registry contract) — parent career-ops `providers/dvinci.mjs`
 * parity (upstream commit fafa70db3 / PR #8736).
 *
 * d.vinci is the applicant tracking system of d.vinci HR-Systems GmbH. Every
 * tenant publishes its whole board as one public JSON array at
 * `https://<host>/jobPublication/list.json`, so there is no pagination.
 *
 * Example portals.yml entries:
 *
 *   tracked_companies:
 *     # Auto-detected from a <tenant>.dvinci-hr.com careers URL (any path).
 *     - name: Hansgrohe
 *       careers_url: https://hansgrohe.dvinci-hr.com/de/jobs
 *       enabled: true
 *
 *     # A tenant on its own domain needs `provider: dvinci`.
 *     - name: d.vinci
 *       provider: dvinci
 *       careers_url: https://dein-weg-zu.dvinci.de/de/jobs
 *       enabled: true
 *
 * `matches` claims a `<tenant>.dvinci-hr.com` host from careers_url/api, or
 * any https host when `provider: dvinci` is set. `buildEndpoint` returns the
 * feed URL STRING or null — only the hostname is taken from the entry; the
 * path is the source's own. The HTTP fetch + parse lives in
 * server/lib/sources/dvinci.mjs, which re-validates the host and refuses
 * redirects before any request.
 */
import { buildFeedUrl, fetchDvinci, resolveOrigin } from '../../sources/dvinci.mjs';

export const dvinciAdapter = {
  id: 'dvinci',
  label: 'd.vinci',
  matches(company) {
    return !!resolveOrigin(company);
  },
  buildEndpoint(company) {
    return buildFeedUrl(company);
  },
  fetch: fetchDvinci,
};
