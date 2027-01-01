/**
 * PeopleAdmin adapter (registry contract) — parent career-ops
 * `providers/peopleadmin.mjs` parity (upstream commit aa7c72979 / PR #10697).
 *
 * PeopleAdmin is an applicant tracking system used by US and Canadian
 * universities and colleges. Every tenant publishes its whole board as one
 * public Atom feed at `https://<host>/postings/all_jobs.atom`.
 *
 * Example portals.yml entries:
 *
 *   tracked_companies:
 *     # Auto-detected from a <tenant>.peopleadmin.com/.ca careers URL.
 *     - name: Example University
 *       careers_url: https://exampleu.peopleadmin.com/postings/search
 *       enabled: true
 *
 *     # A career site on the employer's own domain needs `provider: peopleadmin`.
 *     - name: Example College
 *       provider: peopleadmin
 *       careers_url: https://jobs.example.edu/postings/search
 *       default_location: Exampleville, NC
 *       enabled: true
 *
 * `matches` claims a PeopleAdmin tenant host from careers_url/api, or any https
 * public named host when `provider: peopleadmin` is set. `buildEndpoint`
 * returns the feed URL STRING or null — only the hostname is taken from the
 * entry; the path is the source's own.
 */
import { buildFeedUrl, fetchPeopleAdmin, resolveHost } from '../../sources/peopleadmin.mjs';

export const peopleadminAdapter = {
  id: 'peopleadmin',
  label: 'PeopleAdmin',
  matches(company) {
    return !!resolveHost(company);
  },
  buildEndpoint(company) {
    return buildFeedUrl(company);
  },
  fetch: fetchPeopleAdmin,
};
