/* global window, URL */
(function () {
  'use strict';
  const TRACKING = [/^utm_/i, /^gh_src$/i, /^fbclid$/i, /^gclid$/i, /^mc_cid$/i, /^mc_eid$/i, /^igshid$/i, /^_hsenc$/i, /^_hsmi$/i, /^trk$/i, /^trackingid$/i, /^msclkid$/i, /^gbraid$/i, /^wbraid$/i, /^yclid$/i, /^ttclid$/i, /^twclid$/i, /^li_fat_id$/i, /^mkt_tok$/i];
  // Parent #8337 — iCIMS renders one posting inside an iframe with layout
  // chrome in the query; those params never name a different requisition.
  const ICIMS_LAYOUT_PARAMS = /^(?:in_iframe|mobile|width|height|bga|wga|needsRedirect|jan1offset|jun1offset|hashed)$/i;
  const GOOGLE_CAREERS_RESULTS_RE = /^\/about\/careers\/applications\/jobs\/results\/(\d+)(?:-[^/]*)?$/i;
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
  // Fold vendor apply-form / iframe / id spellings of one posting onto the
  // posting's own path (parent #8337). Host-guarded to each vendor ATS, so a
  // generic site whose pages differ by these suffixes still keys apart. The
  // folds run case-insensitively — the parent lowercases the path first, so
  // this is its effective behaviour under web-ui's case-preserving paths.
  // The Workday `/en-US/`-style locale prefixes are spelling, not identity
  // (parent #7148/#7502).
  function foldVendorPostingShapes(url) {
    const host = url.hostname;
    if (host === 'www.google.com' || host === 'google.com') {
      const match = GOOGLE_CAREERS_RESULTS_RE.exec(url.pathname);
      if (!match) return;
      url.hostname = 'www.google.com';
      url.pathname = '/about/careers/applications/jobs/results/' + match[1];
      url.search = '';
      return;
    }
    if (/^[\w-]+\.wd[\w-]*\.myworkdayjobs\.com$/.test(host)) {
      url.pathname = url.pathname.replace(/^\/[a-z]{2}-[a-z]{2}(?=\/[^/]+\/job\/)/i, '');
      url.pathname = url.pathname.replace(/^(\/[^/]+\/job\/.+?)\/apply(?:\/[^/]+)?$/i, '$1');
    } else if (/^wd[\w-]*\.myworkdaysite\.com$/.test(host)) {
      url.pathname = url.pathname.replace(/^\/[a-z]{2}-[a-z]{2}(?=\/recruiting\/[^/]+\/[^/]+\/job\/)/i, '');
      url.pathname = url.pathname.replace(/^(\/recruiting\/[^/]+\/[^/]+\/job\/.+?)\/apply(?:\/[^/]+)?$/i, '$1');
    } else if (host === 'jobs.jobvite.com') {
      url.pathname = url.pathname.replace(/^(\/[^/]+\/job\/[^/]+)\/apply$/i, '$1');
    } else if (/\.recruitee\.com$/.test(host)) {
      url.pathname = url.pathname.replace(/^((?:\/[a-z]{2}(?:-[a-z]{2})?)?\/o\/[^/]+)\/c\/new$/i, '$1');
    } else if (/\.teamtailor\.com$/.test(host)) {
      url.pathname = url.pathname.replace(/^((?:\/[a-z]{2}(?:-[a-z]{2})?)?\/jobs\/\d+[^/]*)\/applications\/new$/i, '$1');
    }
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
    const icims = /\.icims\.com$/.test(url.hostname);
    const keep = [];
    for (const pair of url.searchParams.entries()) {
      if (TRACKING.some((re) => re.test(pair[0])) || (icims && ICIMS_LAYOUT_PARAMS.test(pair[0]))) continue;
      keep.push(pair);
    }
    keep.sort((a, b) => a[0] !== b[0] ? (a[0] < b[0] ? -1 : 1) : (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0));
    url.search = '';
    for (const [key, value] of keep) url.searchParams.append(key, value);
    if (url.pathname.length > 1 && url.pathname.endsWith('/')) url.pathname = url.pathname.slice(0, -1);
    foldVendorPostingShapes(url);
    return url.toString();
  }
  window.PostingUrlKey = { normalizeUrl };
})();
