/**
 * Opt in via portals.yml. This is a shared daily US feed, not an employer board.
 *
 * tracked_companies:
 *   - name: The Jobs API
 *     provider: thejobsapi
 *     enabled: true
 */
import { FEED_URL, fetchTheJobsApi, meta } from '../../sources/thejobsapi.mjs';

export const thejobsapiAdapter = {
  id: meta.value,
  label: meta.label,
  matches: company => company?.provider === meta.value,
  buildEndpoint: () => FEED_URL,
  fetch: fetchTheJobsApi,
};
