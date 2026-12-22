/**
 * The Muse source + adapter tests (CI-isolated, fake fetchImpl).
 *
 * The Muse's public JSON API (`/api/public/jobs`) was closed ~2026-11-09 — it
 * 404s — so the source reads the server-rendered /search page instead: 20 job
 * cards per page, `h1.sr-count` for the total, and a named Cloudflare-challenge
 * failure instead of a bare HTTP 403. No live network, no parent-project files,
 * no port binding.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  fetchTheMuse,
  assertTheMuseUrl,
  parseSearchPage,
  parsePostedOn,
  SEARCH_BASE,
  PAGE_SIZE,
  DEFAULT_MAX_PAGES,
  MAX_PAGES_CAP,
} from '../server/lib/sources/themuse.mjs';
import { themuseAdapter } from '../server/lib/portals/adapters/themuse.mjs';
import { classifyFetchErrorKind } from '../server/lib/fetch-error-kind.mjs';
import { REDIRECT_REFUSAL_CAUSE_MESSAGE } from '../server/lib/http-json.mjs';

// ---------------------------------------------------------------------------
// Fixtures — mirror the live markup (verified 2026-11-12 against
// https://www.themuse.com/search?location=Germany&posted=7): the h1 count, the
// <article class="sr-tile"> cards with data-job-id, the title link, the
// /profiles/ company link, "Posted on <Mon> <day>", <!-- --> React markers and
// &amp; entities. The first card on a page also carries sr-tile--selected.
// ---------------------------------------------------------------------------

const NOW = Date.UTC(2026, 10, 12, 12, 0, 0); // 2026-11-12

function card({
  id = 'c2d60124-899e-4be4-bc93-12591616041c',
  title = 'Staff AI Engineer',
  href = '/jobs/acme/staff-ai-engineer',
  company = 'Acme Corp',
  profile = 'acme',
  location = 'Berlin',
  posted = 'Nov 10',
  selected = false,
} = {}) {
  const cls = selected ? 'sr-tile sr-tile--selected' : 'sr-tile';
  return `<article class="${cls}" data-job-id="${id}" data-position="1"><a class="sr-tile__select" href="/search?location=Germany&amp;posted=7&amp;job=${id}"></a><div class="sr-tile__body"><h2 class="sr-tile__title"><a data-result-link="true" href="${href}">${title}</a></h2><div class="sr-tile__details"><p>At<!-- --> <a data-track-skip="true" href="/profiles/${profile}">${company}</a> - ${location}</p><p>Posted on <!-- -->${posted}</p></div></div></article>`;
}

function page(total, cards) {
  return `<h1 class="sr-count"><strong>${total}</strong> <!-- -->jobs</h1>${cards.join('')}`;
}

function htmlResponse(html) {
  return { ok: true, status: 200, headers: { get: () => null }, text: async () => html };
}

function errorResponse(status, { cfMitigated = null, body = '', retryAfter = null } = {}) {
  return {
    ok: false,
    status,
    headers: {
      get: (name) => {
        const key = String(name).toLowerCase();
        if (key === 'cf-mitigated') return cfMitigated;
        if (key === 'retry-after') return retryAfter;
        return null;
      },
    },
    text: async () => body,
  };
}

/**
 * Call the adapter the way the scanner does: buildEndpoint() first, then
 * fetch(endpoint, { company, … }). The sleep is a no-op so an exhausted page
 * costs no wall-clock time, and `now` is pinned so "Posted on Mon D" (the site
 * gives no year) resolves to a fixed date.
 */
function runFetch(entry, fetchImpl, extra = {}) {
  return themuseAdapter.fetch(themuseAdapter.buildEndpoint(entry), {
    company: entry,
    fetchImpl,
    sleep: async () => {},
    retries: 3,
    now: NOW,
    ...extra,
  });
}

/** Collect console.error lines a block emits, without leaking the patch. */
async function captureErrors(fn) {
  const errors = [];
  const orig = console.error;
  console.error = (...a) => errors.push(a.join(' '));
  try {
    const result = await fn();
    return { result, errors };
  } finally {
    console.error = orig;
  }
}

// ---------------------------------------------------------------------------
// parsePostedOn — the site gives no year
// ---------------------------------------------------------------------------

test('parsePostedOn: a past date in the current year', () => {
  assert.equal(parsePostedOn('Posted on Nov 10', NOW), Date.UTC(2026, 10, 10));
});

test('parsePostedOn: rolls back a year when the date would be in the future', () => {
  assert.equal(parsePostedOn('Posted on Dec 30', Date.UTC(2027, 0, 5)), Date.UTC(2026, 11, 30));
});

test('parsePostedOn: keeps a January date in the current year', () => {
  assert.equal(parsePostedOn('Posted on Jan 4', Date.UTC(2027, 0, 5)), Date.UTC(2027, 0, 4));
});

test('parsePostedOn: undefined for an unparseable date', () => {
  assert.equal(parsePostedOn('Posted on Foo 10', NOW), undefined);
  assert.equal(parsePostedOn('no date here', NOW), undefined);
  assert.equal(parsePostedOn(undefined, NOW), undefined);
});

test('parsePostedOn: a prototype key is not a month (undefined, never NaN)', () => {
  for (const month of ['constructor', 'toString', '__proto__', 'hasOwnProperty']) {
    const res = parsePostedOn(`Posted on ${month} 10`, NOW);
    assert.equal(res, undefined, month);
  }
});

test('parsePostedOn: rejects a day the calendar month does not have', () => {
  assert.equal(parsePostedOn('Posted on Feb 30', NOW), undefined);
  assert.equal(parsePostedOn('Posted on Apr 31', NOW), undefined);
  assert.equal(parsePostedOn('Posted on Nov 31', NOW), undefined);
  assert.equal(parsePostedOn('Posted on Feb 29', NOW), undefined);
  assert.equal(parsePostedOn('Posted on Feb 29', Date.UTC(2025, 0, 5)), Date.UTC(2024, 1, 29));
});

// ---------------------------------------------------------------------------
// parseSearchPage — { total, jobs, layoutError }
// ---------------------------------------------------------------------------

test('parseSearchPage: parses a normal page (3 cards, no layout error)', () => {
  const res = parseSearchPage(page(2, [
    card({ title: 'R&amp;D Engineer', href: '/jobs/acme/r-d-engineer' }),
    card({
      id: 'aaaaaaaa-1111-2222-3333-444444444444',
      title: 'Software Build Engineer, Software Delivery',
      href: '/jobs/acme/software-build-engineer-software-delivery',
      company: 'Acme', profile: 'acme', location: 'Remote / Flexible',
    }),
    card({
      id: 'bbbbbbbb-1111-2222-3333-444444444444',
      title: 'Software Build Engineer, Software Delivery',
      href: '/jobs/acme/software-build-engineer-software-delivery-58562d',
      company: 'Acme', profile: 'acme', location: 'Munich',
    }),
  ]), { now: NOW });
  assert.equal(res.total, 2);
  assert.equal(res.layoutError, null);
  assert.equal(res.jobs.length, 3);
});

test('parseSearchPage: decodes entities in the title', () => {
  const res = parseSearchPage(page(1, [
    card({ title: 'R&amp;D Engineer', href: '/jobs/acme/r-d-engineer' }),
  ]), { now: NOW });
  assert.equal(res.jobs[0].title, 'R&D Engineer');
});

test('parseSearchPage: maps title, url, company, location, externalId and postedAt', () => {
  const res = parseSearchPage(page(1, [card()]), { now: NOW });
  assert.deepEqual(res.jobs[0], {
    title: 'Staff AI Engineer',
    url: 'https://www.themuse.com/jobs/acme/staff-ai-engineer',
    company: 'Acme Corp',
    location: 'Berlin',
    postedAt: Date.UTC(2026, 10, 10),
    externalId: 'c2d60124-899e-4be4-bc93-12591616041c',
  });
});

test('parseSearchPage: keeps two same-title cards with different job ids', () => {
  const res = parseSearchPage(page(2, [
    card({ id: 'aaaaaaaa-1111', title: 'Build Engineer', href: '/jobs/acme/build-1' }),
    card({ id: 'bbbbbbbb-2222', title: 'Build Engineer', href: '/jobs/acme/build-2' }),
  ]), { now: NOW });
  assert.equal(res.jobs.length, 2);
  assert.equal(res.jobs[0].title, res.jobs[1].title);
  assert.notEqual(res.jobs[0].externalId, res.jobs[1].externalId);
  assert.notEqual(res.jobs[0].url, res.jobs[1].url);
});

test('parseSearchPage: location is the text after the LAST " - "', () => {
  const res = parseSearchPage(page(1, [
    card({ company: 'Foo - Bar Ltd', profile: 'foo-bar', location: 'Berlin' }),
  ]), { now: NOW });
  assert.equal(res.jobs[0].company, 'Foo - Bar Ltd');
  assert.equal(res.jobs[0].location, 'Berlin');
});

test('parseSearchPage: keeps "Remote / Flexible" as-is without a location parameter', () => {
  const res = parseSearchPage(page(1, [card({ location: 'Remote / Flexible' })]), { now: NOW });
  assert.equal(res.jobs[0].location, 'Remote / Flexible');
});

test('parseSearchPage: completes "Remote / Flexible" from the location parameter', () => {
  const res = parseSearchPage(page(1, [card({ location: 'Remote / Flexible' })]), {
    location: 'Germany',
    now: NOW,
  });
  assert.equal(res.jobs[0].location, 'Remote / Flexible, Germany');
});

test('parseSearchPage: parses the sr-tile--selected first card', () => {
  const res = parseSearchPage(page(1, [card({ selected: true })]), { now: NOW });
  assert.equal(res.jobs.length, 1);
  assert.equal(res.jobs[0].title, 'Staff AI Engineer');
});

test('parseSearchPage: count 0 with no cards is a valid empty result', () => {
  const res = parseSearchPage(page(0, []), { now: NOW });
  assert.equal(res.total, 0);
  assert.equal(res.jobs.length, 0);
  assert.equal(res.layoutError, null);
});

test('parseSearchPage: reports a layout error when h1.sr-count is missing', () => {
  const res = parseSearchPage('<html><body>no count here</body></html>', { now: NOW });
  assert.match(res.layoutError, /no h1\.sr-count/);
});

test('parseSearchPage: reports a layout error when the count is above 0 but no cards are found', () => {
  const res = parseSearchPage(page(5, []), { now: NOW });
  assert.match(res.layoutError, /no job cards/);
});

test('parseSearchPage: reports a layout error for a card without a title link, keeping earlier cards', () => {
  const res = parseSearchPage(page(2, [
    card(),
    '<article class="sr-tile" data-job-id="deadbeef-0000"><div class="sr-tile__body"><h2 class="sr-tile__title">No link here</h2></div></article>',
  ]), { now: NOW });
  assert.match(res.layoutError, /no title link/);
  assert.equal(res.jobs.length, 1);
});

test('parseSearchPage: drops a card whose link is not a job URL', () => {
  const res = parseSearchPage(page(2, [
    card(),
    card({ id: 'badbad00-0000', href: '/search?job=bad' }),
  ]), { now: NOW });
  assert.equal(res.jobs.length, 1);
  assert.equal(res.layoutError, null);
});

test('parseSearchPage: drops a card whose link carries a lone surrogate', () => {
  const res = parseSearchPage(page(2, [
    card(),
    card({ id: 'surrogate-0000', href: '/jobs/acme/\uD800-role' }),
  ]), { now: NOW });
  assert.equal(res.jobs.length, 1);
  assert.equal(res.layoutError, null);
});

test('parseSearchPage: a card whose title link carries no text is dropped, not fatal', () => {
  const res = parseSearchPage(page(2, [
    card(),
    card({ id: 'empty-0000', title: '', href: '/jobs/acme/untitled' }),
  ]), { now: NOW });
  assert.equal(res.jobs.length, 1);
  assert.equal(res.layoutError, null);
});

test('parseSearchPage: the RSC payload repeating the markup as escaped JSON is not counted twice', () => {
  const rsc = '<script>self.__next_f.push([1,"\\u003carticle class=\\"sr-tile\\" data-job-id=\\"dup\\"\\u003e"])</script>';
  const res = parseSearchPage(page(1, [card()]) + rsc, { now: NOW });
  assert.equal(res.jobs.length, 1);
  // A parser that took the escaped copy for a card start would read a second,
  // link-less "card" and report a layout change — page 1 then throws.
  assert.equal(res.layoutError, null);
});

test('parseSearchPage: a non-string page is a layout error, not a throw', () => {
  const res = parseSearchPage(undefined, { now: NOW });
  assert.match(res.layoutError, /not HTML text/);
});

// ---------------------------------------------------------------------------
// fetchTheMuse — the /search walk
// ---------------------------------------------------------------------------

test('fetch: requests the /search page without a page parameter on page 1', async () => {
  const urls = [];
  const opts = [];
  await runFetch({ provider: 'themuse' }, async (url, o) => {
    urls.push(url);
    opts.push(o);
    return htmlResponse(page(1, [card()]));
  });
  assert.equal(urls[0], 'https://www.themuse.com/search');
  assert.equal(opts[0].redirect, 'error');
});

test('fetch: normalizes the cards into the web-ui job shape', async () => {
  const jobs = await runFetch({ provider: 'themuse' }, async () => htmlResponse(page(2, [
    card({ title: 'R&amp;D Engineer', href: '/jobs/acme/r-d-engineer' }),
    card({
      id: 'aaaaaaaa-1111',
      title: 'Platform Engineer',
      href: '/jobs/beta/platform-engineer',
      company: 'Beta Inc', profile: 'beta', location: 'Remote / Flexible',
    }),
  ])));
  assert.equal(jobs.length, 2);
  assert.deepEqual(jobs[0], {
    id: 'themuse-c2d60124-899e-4be4-bc93-12591616041c',
    title: 'R&D Engineer',
    company: 'Acme Corp',
    url: 'https://www.themuse.com/jobs/acme/r-d-engineer',
    salary: '',
    location: 'Berlin',
    isRemote: false,
    workplaceType: 'Onsite',
    relocates: false,
    date: '2026-11-10',
    snippet: '',
    source: 'themuse',
    externalId: 'c2d60124-899e-4be4-bc93-12591616041c',
  });
  assert.equal(jobs[1].isRemote, true);
  assert.equal(jobs[1].workplaceType, 'Remote');
  assert.equal(jobs[1].location, 'Remote / Flexible');
});

test('fetch: a card with no posting date and no job id gets an empty date and a URL-based id', async () => {
  const jobs = await runFetch({ provider: 'themuse' }, async () => htmlResponse(page(1, [
    '<article class="sr-tile"><h2 class="sr-tile__title"><a href="/jobs/acme/no-meta">No Meta</a></h2><div class="sr-tile__details"><p>At <a href="/profiles/acme">Acme Corp</a> - Berlin</p></div></article>',
  ])));
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].title, 'No Meta');
  assert.equal(jobs[0].location, 'Berlin');
  assert.equal(jobs[0].date, '');
  assert.equal(jobs[0].id, 'themuse-https://www.themuse.com/jobs/acme/no-meta');
  assert.equal(Object.hasOwn(jobs[0], 'externalId'), false);
});

test('fetch: a card with an unparseable posted date gets an empty date, never a RangeError', async () => {
  const jobs = await runFetch({ provider: 'themuse' }, async () => htmlResponse(page(2, [
    card({ id: 'baddate-0000', posted: 'constructor 10' }),
    card({ id: 'badday-0000', posted: 'Feb 30', href: '/jobs/acme/feb-30' }),
  ])));
  assert.equal(jobs.length, 2);
  assert.deepEqual(jobs.map((j) => j.date), ['', '']);
});

test('fetch: a card that names no company yields an empty company — the scanner stamps the entry name', async () => {
  // No /profiles/ link and no "At <company> - <place>" line: the row carries
  // neither, and en-scanner fills `company` from the portals entry
  // (`company: i.company || c.name`). A placeholder employer is never invented.
  const jobs = await runFetch({ provider: 'themuse' }, async () => htmlResponse(page(1, [
    '<article class="sr-tile" data-job-id="noco-0000"><h2 class="sr-tile__title"><a href="/jobs/acme/no-company">No Company</a></h2><div class="sr-tile__details"><p>Posted on Nov 10</p></div></article>',
  ])));
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].company, '');
  assert.equal(jobs[0].location, '');
  assert.equal(jobs[0].date, '2026-11-10', 'a later paragraph still dates the card');
});

test('fetch: a "Flexible" place is Remote, as the web-ui mapping has always read it', async () => {
  const jobs = await runFetch({ provider: 'themuse' }, async () => htmlResponse(page(1, [card({ location: 'Flexible' })])));
  assert.equal(jobs[0].location, 'Flexible');
  assert.equal(jobs[0].isRemote, true);
  assert.equal(jobs[0].workplaceType, 'Remote');
});

test('fetch: maps entry location/query/category/remote/posted to URL parameters', async () => {
  let url = null;
  const jobs = await runFetch(
    { provider: 'themuse', location: 'Germany', query: 'engineer', category: 'software-engineering', remote: true, posted: 30 },
    async (u) => { url = u; return htmlResponse(page(0, [])); },
  );
  assert.equal(url, 'https://www.themuse.com/search?location=Germany&q=engineer&category=software-engineering&remote=1&posted=30');
  assert.equal(jobs.length, 0);
  assert.equal(jobs.truncated, undefined);
});

test('fetch: scopes the search by location and completes remote locations from it', async () => {
  let url = null;
  const jobs = await runFetch({ provider: 'themuse', location: 'Germany' }, async (u) => {
    url = u;
    return htmlResponse(page(1, [card({ location: 'Remote / Flexible' })]));
  });
  assert.equal(url, 'https://www.themuse.com/search?location=Germany');
  assert.equal(jobs[0].location, 'Remote / Flexible, Germany');
});

test('fetch: remote: false adds no parameter', async () => {
  let url = null;
  await runFetch({ provider: 'themuse', remote: false }, async (u) => { url = u; return htmlResponse(page(0, [])); });
  assert.equal(url, 'https://www.themuse.com/search');
});

test('fetch: an invalid search field throws before any request', async () => {
  const cases = [
    [{ posted: 5 }, /`posted` must be 1, 7 or 30/],
    [{ posted: 'week' }, /`posted` must be 1, 7 or 30/],
    [{ remote: 'yes' }, /`remote` must be true or false/],
    [{ category: 'Software Engineering' }, /`category` must be a lowercase slug/],
    [{ location: '' }, /`location` must be a non-empty string/],
    [{ location: '   ' }, /`location` must be a non-empty string/],
    [{ query: 42 }, /`query` must be a non-empty string/],
  ];
  for (const [fields, pattern] of cases) {
    const entry = { provider: 'themuse', ...fields };
    const label = JSON.stringify(fields);
    // The adapter refuses to build an endpoint for the entry…
    assert.throws(() => themuseAdapter.buildEndpoint(entry), pattern, `buildEndpoint ${label}`);
    // …and the source itself validates before its first request.
    let calls = 0;
    await assert.rejects(
      () => themuseAdapter.fetch(SEARCH_BASE, {
        company: entry,
        fetchImpl: async () => { calls += 1; return htmlResponse(page(0, [])); },
      }),
      pattern,
      `fetch ${label}`,
    );
    assert.equal(calls, 0, `no request for ${label}`);
  }
});

test('fetch: iterates pages 1..pageCount from the h1 total, page 1 carrying no page parameter', async () => {
  const urls = [];
  const opts = [];
  const jobs = await runFetch({ provider: 'themuse' }, async (url, o) => {
    urls.push(url);
    opts.push(o);
    const p = new URL(url).searchParams.get('page');
    if (p === null) return htmlResponse(page(45, [card({ title: 'Page One' })]));
    if (p === '2') return htmlResponse(page(45, [card({ id: '22222222-0000', title: 'Page Two', href: '/jobs/acme/page-two' })]));
    return htmlResponse(page(45, [card({ id: '33333333-0000', title: 'Page Three', href: '/jobs/acme/page-three' })]));
  });
  assert.deepEqual(urls, [
    'https://www.themuse.com/search',
    'https://www.themuse.com/search?page=2',
    'https://www.themuse.com/search?page=3',
  ]);
  assert.deepEqual(jobs.map((j) => j.title), ['Page One', 'Page Two', 'Page Three']);
  assert.equal(opts.every((o) => o.redirect === 'error'), true);
});

test('fetch: keeps the entry search parameters on every page', async () => {
  const urls = [];
  await runFetch({ provider: 'themuse', location: 'Germany' }, async (url) => {
    urls.push(url);
    return htmlResponse(page(45, [card()]));
  });
  assert.equal(urls[1], 'https://www.themuse.com/search?location=Germany&page=2');
});

test('fetch: clamps the walk to 100 pages and marks a page-cap stop', async () => {
  let calls = 0;
  const { result, errors } = await captureErrors(() => runFetch({ provider: 'themuse' }, async () => {
    calls += 1;
    return htmlResponse(page(122312, [card()]));
  }));
  assert.equal(calls, DEFAULT_MAX_PAGES);
  assert.deepEqual({ ...result.truncated }, { reason: 'page-cap', fetched: 100, total: 122312 });
  assert.ok(errors.some((e) => /100-page cap/.test(e) && /raise max_pages on this entry/.test(e)), errors.join('\n'));
});

test('fetch: honors entry.max_pages and names the raised ceiling', async () => {
  let calls = 0;
  const { result, errors } = await captureErrors(() => runFetch(
    { provider: 'themuse', max_pages: 2 },
    async () => { calls += 1; return htmlResponse(page(122312, [card()])); },
  ));
  assert.equal(calls, 2);
  assert.equal(result.truncated.reason, 'page-cap');
  assert.equal(result.truncated.fetched, 2);
  assert.ok(errors.some((e) => /2-page cap/.test(e) && /raise max_pages on this entry/.test(e)), errors.join('\n'));
});

test('fetch: a non-integer max_pages falls back to the 100-page default', async () => {
  let calls = 0;
  await captureErrors(() => runFetch({ provider: 'themuse', max_pages: 'many' }, async () => {
    calls += 1;
    return htmlResponse(page(122312, [card()]));
  }));
  assert.equal(calls, DEFAULT_MAX_PAGES);
});

test('fetch: max_pages above the hard cap is clamped to it', async () => {
  let calls = 0;
  await captureErrors(() => runFetch({ provider: 'themuse', max_pages: 5000 }, async () => {
    calls += 1;
    return htmlResponse(page(122312, [card()]));
  }));
  assert.equal(calls, MAX_PAGES_CAP);
});

test('fetch: a later-page 5xx keeps the pages already read and marks a fetch-error stop', async () => {
  let calls = 0;
  const { result, errors } = await captureErrors(() => runFetch({ provider: 'themuse' }, async (url) => {
    calls += 1;
    if (new URL(url).searchParams.get('page') === null) return htmlResponse(page(60, [card()]));
    return errorResponse(503);
  }));
  assert.equal(calls, 5, 'page 1 + four attempts on page 2');
  assert.equal(result.length, 1);
  assert.equal(result.truncated.reason, 'fetch-error');
  assert.equal(result.truncated.total, 60);
  assert.ok(errors.some((e) => /truncated at page 2 of 3/.test(e) && /after 4 attempts/.test(e) && /1 jobs gathered so far/.test(e)), errors.join('\n'));
  assert.equal(errors.some((e) => /raise max_pages/.test(e)), false);
});

test('fetch: a 429 that clears on a later attempt is transparent and honours Retry-After', async () => {
  let attempts = 0;
  const sleeps = [];
  const jobs = await runFetch({ provider: 'themuse' }, async () => {
    attempts += 1;
    if (attempts === 1) return errorResponse(429, { retryAfter: '1' });
    return htmlResponse(page(1, [card()]));
  }, { sleep: async (ms) => { sleeps.push(ms); } });
  // No job lost and no error surfaced: the caller sees one clean page.
  assert.equal(attempts, 2);
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].title, 'Staff AI Engineer');
  // `Retry-After: 1` is a 1000 ms backoff, not the exponential default.
  assert.deepEqual(sleeps, [1000]);
});

test('fetch: a non-retryable page-2 error breaks immediately with the real attempt count', async () => {
  let calls = 0;
  const { result, errors } = await captureErrors(() => runFetch({ provider: 'themuse' }, async (url) => {
    calls += 1;
    if (new URL(url).searchParams.get('page') === null) return htmlResponse(page(40, [card()]));
    return errorResponse(404);
  }));
  assert.equal(calls, 2);
  assert.equal(result.length, 1);
  assert.equal(result.truncated.reason, 'fetch-error');
  assert.ok(errors.some((e) => /after 1 attempt /.test(e)), errors.join('\n'));
});

test('fetch: a completely dead page 1 throws instead of reading as an empty board', async () => {
  let calls = 0;
  await assert.rejects(
    () => runFetch({ provider: 'themuse' }, async () => { calls += 1; return errorResponse(503); }),
    /HTTP 503/,
  );
  assert.equal(calls, 4, 'retries 3 → four attempts');
});

// The source owns its retry loop (the shared text helper stamps no `attempts`
// and takes no injectable sleep), so its classification is pinned here too.
// An error with NO HTTP status — a DNS failure, a reset, a timeout — is the
// transient kind worth retrying; when every attempt fails, the board's own
// error is what the scanner sees, unchanged and never named a challenge.
test('fetch: a status-less network error is retried, then propagates unchanged', async () => {
  const boom = new TypeError('fetch failed');
  let calls = 0;
  let thrown = null;
  try {
    await runFetch({ provider: 'themuse' }, async () => { calls += 1; throw boom; });
  } catch (e) { thrown = e; }
  assert.equal(thrown, boom);
  assert.equal(calls, 4, 'retries 3 → four attempts');
  assert.equal(thrown.attempts, 4, 'the real request count rides the error');
  assert.equal(thrown.challenge, undefined);
});

// The status-less failures no retry can fix get ONE attempt: a redirect the
// SSRF guard refused, an address the guard blocked, a request that already
// spent its whole timeout, a body over the cap. An aborted scan is never held
// open by a backoff either.
test('fetch: a deterministic status-less failure gets one attempt', async () => {
  const refusedRedirect = new TypeError('fetch failed');
  refusedRedirect.cause = new TypeError(REDIRECT_REFUSAL_CAUSE_MESSAGE);
  const cases = [
    ['a refused redirect', refusedRedirect, {}],
    ['a blocked address', Object.assign(new Error('Refusing to fetch www.themuse.com'), { ssrfRefused: true }), {}],
    ['a spent request timeout', Object.assign(new Error('The operation was aborted due to timeout'), { name: 'TimeoutError' }), {}],
    ['an over-cap body', Object.assign(new Error('HTTP body exceeded maxBytes'), { code: 'response_too_large' }), {}],
    ['an aborted scan', Object.assign(new Error('This operation was aborted'), { name: 'AbortError' }), { signal: AbortSignal.abort() }],
  ];
  for (const [label, failure, extra] of cases) {
    let calls = 0;
    let thrown = null;
    try {
      await runFetch({ provider: 'themuse' }, async () => { calls += 1; throw failure; }, extra);
    } catch (e) { thrown = e; }
    assert.equal(thrown, failure, label);
    assert.equal(calls, 1, `${label}: one attempt, no retries`);
  }
});

test('fetch: page-1 layout change (no h1.sr-count) throws', async () => {
  await assert.rejects(
    () => runFetch({ provider: 'themuse' }, async () => htmlResponse('<html><body>challenge or redesign</body></html>')),
    /layout change/,
  );
});

test('fetch: page-1 layout change (count above 0, no cards) throws', async () => {
  await assert.rejects(
    () => runFetch({ provider: 'themuse' }, async () => htmlResponse(page(5, []))),
    /layout change/,
  );
});

test('fetch: a later-page layout change keeps the cards before the bad one', async () => {
  const { result, errors } = await captureErrors(() => runFetch({ provider: 'themuse' }, async (url) => {
    if (new URL(url).searchParams.get('page') === null) return htmlResponse(page(40, [card()]));
    return htmlResponse(page(40, [
      card({ id: '22222222-0000', title: 'Page Two', href: '/jobs/acme/page-two' }),
      '<article class="sr-tile" data-job-id="deadbeef-0000"><div class="sr-tile__body"><h2 class="sr-tile__title">No link here</h2></div></article>',
    ]));
  }));
  assert.equal(result.length, 2);
  assert.equal(result[1].title, 'Page Two');
  assert.equal(result.truncated.reason, 'layout-change');
  assert.ok(errors.some((e) => /layout change/.test(e) && /page 2/.test(e)), errors.join('\n'));
});

// ---------------------------------------------------------------------------
// Cloudflare challenge — a named failure, never a bare HTTP 403
// ---------------------------------------------------------------------------

const CHALLENGE_BODY = '<!DOCTYPE html><html><head><title>Just a moment...</title></head><body><script>window._cf_chl_opt = { cType: \'managed\' };</script></body></html>';

const challenged = ({ header = 'challenge', body = CHALLENGE_BODY } = {}) =>
  async () => errorResponse(403, { cfMitigated: header, body });

test('fetch: names a page-1 challenge seen in the cf-mitigated header', async () => {
  let calls = 0;
  let thrown = null;
  try {
    await runFetch({ provider: 'themuse' }, async () => { calls += 1; return challenged({ body: '' })(); });
  } catch (e) { thrown = e; }
  assert.ok(thrown, 'must throw');
  assert.match(thrown.message, /Cloudflare challenge/);
  assert.match(thrown.message, /cf-mitigated: challenge/);
  assert.equal(thrown.status, 403);
  assert.equal(thrown.challenge, true);
  assert.equal(classifyFetchErrorKind(thrown), 'auth');
  assert.equal(calls, 1, 'a challenged 403 is never retried');
});

test('fetch: the challenge message keeps the search terms out of it (err.url instead)', async () => {
  let thrown = null;
  try {
    await runFetch({ provider: 'themuse', query: 'network engineer' }, challenged({ body: '' }));
  } catch (e) { thrown = e; }
  assert.equal(classifyFetchErrorKind(thrown), 'auth');
  assert.equal(/network/i.test(thrown.message), false, thrown.message);
  assert.equal(thrown.url, 'https://www.themuse.com/search?q=network+engineer');
});

test('fetch: names a page-1 challenge from the page markers when no header is seen', async () => {
  let thrown = null;
  try {
    await runFetch({ provider: 'themuse' }, challenged({ header: null }));
  } catch (e) { thrown = e; }
  assert.match(thrown.message, /Cloudflare challenge \(HTTP 403, challenge page\)/);
  assert.equal(thrown.challenge, true);
});

test('fetch: a plain 403 (no header, no markers) stays a plain HTTP 403', async () => {
  let thrown = null;
  try {
    await runFetch({ provider: 'themuse' }, challenged({ header: null, body: '<html><body>Forbidden</body></html>' }));
  } catch (e) { thrown = e; }
  assert.match(thrown.message, /HTTP 403/);
  assert.equal(thrown.challenge, undefined);
});

// A challenge served as 429 or 503 is still a challenge: the retry helper
// contract (#7195 in http-json.mjs) never retries one, so neither does this
// source's loop — it must be named on the first response, not after 4 attempts.
for (const status of [429, 503]) {
  test(`fetch: a challenge served as HTTP ${status} is named, never retried`, async () => {
    let calls = 0;
    const sleeps = [];
    let thrown = null;
    try {
      await runFetch({ provider: 'themuse' }, async () => {
        calls += 1;
        return errorResponse(status, { cfMitigated: 'challenge', body: CHALLENGE_BODY, retryAfter: '1' });
      }, { sleep: async (ms) => { sleeps.push(ms); } });
    } catch (e) { thrown = e; }
    assert.ok(thrown, 'must throw');
    assert.match(thrown.message, new RegExp(`Cloudflare challenge \\(HTTP ${status}, cf-mitigated: challenge\\)`));
    assert.equal(thrown.status, status);
    assert.equal(thrown.challenge, true);
    assert.equal(thrown.attempts, 1);
    assert.equal(calls, 1, `a challenged ${status} is never retried`);
    assert.deepEqual(sleeps, [], 'no backoff is slept on a challenge');
  });
}

test('fetch: a 429 challenge page is recognised from its body markers alone, never retried', async () => {
  let calls = 0;
  let thrown = null;
  try {
    await runFetch({ provider: 'themuse' }, async () => {
      calls += 1;
      return errorResponse(429, { cfMitigated: null, body: CHALLENGE_BODY });
    });
  } catch (e) { thrown = e; }
  assert.ok(thrown, 'must throw');
  assert.match(thrown.message, /Cloudflare challenge \(HTTP 429, challenge page\)/);
  assert.equal(thrown.challenge, true);
  assert.equal(calls, 1);
});

test('fetch: a challenge on page 2 keeps page 1 and names it in the warning', async () => {
  const page2 = challenged();
  const { result, errors } = await captureErrors(() => runFetch({ provider: 'themuse' }, async (url) => {
    if (new URL(url).searchParams.get('page') === null) return htmlResponse(page(40, [card()]));
    return page2();
  }));
  assert.equal(result.length, 1);
  assert.equal(result.truncated.reason, 'fetch-error');
  assert.ok(errors.some((e) => /truncated at page 2/.test(e) && /Cloudflare challenge/.test(e)), errors.join('\n'));
});

// ---------------------------------------------------------------------------
// SSRF guard — assertTheMuseUrl
// ---------------------------------------------------------------------------

test('assertTheMuseUrl: accepts https://www.themuse.com/…', () => {
  assert.equal(assertTheMuseUrl(SEARCH_BASE), SEARCH_BASE);
  assert.equal(
    assertTheMuseUrl('https://www.themuse.com/search?location=Germany'),
    'https://www.themuse.com/search?location=Germany',
  );
});

test('assertTheMuseUrl: rejects non-https', () => {
  assert.throws(() => assertTheMuseUrl('http://www.themuse.com/search'), /must use HTTPS/);
});

test('assertTheMuseUrl: rejects a wrong host', () => {
  assert.throws(() => assertTheMuseUrl('https://evil.com/search'), /untrusted hostname/);
});

test('assertTheMuseUrl: rejects an invalid URL string', () => {
  assert.throws(() => assertTheMuseUrl('not-a-url'), /invalid URL/);
});

test('fetch: refuses a non-www host before any request', async () => {
  let calls = 0;
  await assert.rejects(
    () => themuseAdapter.fetch('https://evil.com/search', {
      company: { provider: 'themuse' },
      fetchImpl: async () => { calls += 1; return htmlResponse(page(0, [])); },
    }),
    /untrusted hostname/,
  );
  assert.equal(calls, 0);
});

// ---------------------------------------------------------------------------
// Adapter contract
// ---------------------------------------------------------------------------

test('adapter: id, label and page-size constants', () => {
  assert.equal(themuseAdapter.id, 'themuse');
  assert.equal(themuseAdapter.label, 'The Muse');
  assert.equal(PAGE_SIZE, 20);
  assert.equal(DEFAULT_MAX_PAGES, 100);
  assert.equal(MAX_PAGES_CAP, 1500);
});

test('adapter: matches only on provider=themuse', () => {
  assert.ok(themuseAdapter.matches({ provider: 'themuse' }));
  assert.equal(themuseAdapter.matches({ provider: 'remotive' }), false);
  assert.equal(themuseAdapter.matches({ careers_url: 'https://www.themuse.com' }), false);
  assert.equal(themuseAdapter.matches({}), false);
});

test('adapter: buildEndpoint is the /search page, not the retired JSON API', () => {
  assert.equal(themuseAdapter.buildEndpoint({ provider: 'themuse' }), SEARCH_BASE);
});

test('adapter: buildEndpoint carries the entry search fields into the query', () => {
  assert.equal(
    themuseAdapter.buildEndpoint({ provider: 'themuse', location: 'Germany', posted: 7 }),
    'https://www.themuse.com/search?location=Germany&posted=7',
  );
});

test('adapter: buildEndpoint keeps an on-host themuse:/api: override', () => {
  assert.equal(
    themuseAdapter.buildEndpoint({ provider: 'themuse', themuse: 'https://www.themuse.com/mirror?x=1' }),
    'https://www.themuse.com/mirror?x=1',
  );
  assert.equal(
    themuseAdapter.buildEndpoint({ provider: 'themuse', api: 'https://www.themuse.com/mirror?x=1' }),
    'https://www.themuse.com/mirror?x=1',
  );
  // `themuse:` still wins when an entry sets both.
  assert.equal(
    themuseAdapter.buildEndpoint({ provider: 'themuse', themuse: 'https://www.themuse.com/a', api: 'https://www.themuse.com/b' }),
    'https://www.themuse.com/a',
  );
});

test('adapter: buildEndpoint refuses an off-host or downgraded override', () => {
  for (const bad of ['https://evil.test/mirror', 'http://www.themuse.com/mirror', 'not a url']) {
    assert.equal(themuseAdapter.buildEndpoint({ provider: 'themuse', api: bad }), SEARCH_BASE, bad);
  }
});

test('adapter: an invalid search field fails the entry before any request', () => {
  assert.throws(
    () => themuseAdapter.buildEndpoint({ provider: 'themuse', posted: 5 }),
    /`posted` must be 1, 7 or 30/,
  );
});

test('adapter: fetch is the /search walker', async () => {
  const jobs = await themuseAdapter.fetch(SEARCH_BASE, {
    company: { provider: 'themuse' },
    fetchImpl: async () => htmlResponse(page(1, [card()])),
  });
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].source, 'themuse');
});

test('fetchTheMuse: defaults to the /search page', async () => {
  let url = null;
  const jobs = await fetchTheMuse(undefined, {
    fetchImpl: async (u) => { url = u; return htmlResponse(page(1, [card()])); },
  });
  assert.equal(url, SEARCH_BASE);
  assert.equal(jobs.length, 1);
});
