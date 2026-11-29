/* global window, URL */
(function () {
  'use strict';
  const TRACKING = [/^utm_/i, /^gh_src$/i, /^fbclid$/i, /^gclid$/i, /^mc_cid$/i, /^mc_eid$/i, /^igshid$/i, /^_hsenc$/i, /^_hsmi$/i, /^trk$/i, /^trackingid$/i];
  function safeDecode(raw) { try { return decodeURIComponent(raw) || null; } catch { return null; } }
  // `example.com.` and `example.com` are the same DNS name — the trailing dot
  // is the root label written explicitly — but WHATWG URL preserves it
  // verbatim. Exactly one dot is folded: a doubled dot is not a valid host and
  // is left alone rather than silently repaired. (Parent #7292.)
  function foldHostname(host) {
    const h = String(host).toLowerCase();
    return h.length > 1 && h.endsWith('.') && !h.endsWith('..') ? h.slice(0, -1) : h;
  }
  function promoteFragment(url) {
    // `#/job/{id}` / `#/jobs/{id}`, plus the hashbang (`#!`) prefix and a
    // trailing slash (parent #7140): `…/careers#!/job/111` and
    // `…/careers#!/job/222` are two postings. A `?query` after the route is
    // ignored (it never carried an id).
    const match = /^#!?\/jobs?\/([^\/?#]+)\/?(?:\?([^#]*))?$/i.exec(url.hash);
    if (!match) return;
    const id = safeDecode(match[1]);
    if (!id) return;
    url.searchParams.append(url.hostname.toLowerCase() === 'app.mokahr.com' ? 'mokahr_job_id' : '_career_ops_fragment_job_id', id);
  }
  // One Microsoft requisition, one URL shape (parent #7292): the careers site
  // serves a posting at `/careers/job/{pid}` and at
  // `/careers?pid={pid}&domain=microsoft.com`. The pid is the posting's own id,
  // so every other query param is dropped; a `/careers` URL with no pid (a
  // results page) is left alone. Only the comparison URL is mutated.
  function canonicalizeKnownPostingUrl(url) {
    const host = foldHostname(url.hostname);
    if (host !== 'apply.careers.microsoft.com') return;
    const match = /^\/careers(?:\/job\/(\d+))?\/?$/i.exec(url.pathname);
    if (!match) return;
    const pid = match[1] ?? url.searchParams.get('pid');
    if (!pid || !/^\d+$/.test(pid)) return;
    url.hostname = host;
    url.pathname = '/careers';
    url.search = '';
    url.searchParams.set('pid', pid);
    url.searchParams.set('domain', 'microsoft.com');
  }
  function normalizeUrl(raw) {
    if (typeof raw !== 'string' || !raw.trim()) return '';
    let url;
    try { url = new URL(raw.trim()); } catch { return ''; }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return '';
    url.protocol = 'https:';
    url.hostname = foldHostname(url.hostname);
    promoteFragment(url);
    canonicalizeKnownPostingUrl(url);
    url.hash = '';
    const keep = [];
    for (const pair of url.searchParams.entries()) if (!TRACKING.some((re) => re.test(pair[0]))) keep.push(pair);
    keep.sort((a, b) => a[0] !== b[0] ? (a[0] < b[0] ? -1 : 1) : (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0));
    url.search = '';
    for (const [key, value] of keep) url.searchParams.append(key, value);
    if (url.pathname.length > 1 && url.pathname.endsWith('/')) url.pathname = url.pathname.slice(0, -1);
    return url.toString();
  }
  window.PostingUrlKey = { normalizeUrl };
})();
