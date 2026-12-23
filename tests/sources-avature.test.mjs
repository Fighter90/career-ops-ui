/**
 * Avature source + adapter (parent career-ops `providers/avature.mjs` parity).
 * Per-tenant Avature ATS, HTML-over-fetch, host-pinned. CI-isolated: a fake
 * fetchImpl returns canned HTML; no network, no parent project.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseAvature, fetchAvature, assertAvatureUrl, meta,
} from '../server/lib/sources/avature.mjs';
import { countAvatureArticles } from '../server/lib/sources/avature.mjs';
import { avatureAdapter } from '../server/lib/portals/adapters/avature.mjs';
import { bodyTooLargeError } from '../server/lib/http-json.mjs';

const ORIGIN = 'https://acme.avature.net';
const ENDPOINT = 'https://acme.avature.net/careers';

// One <article class="article article--result"> block. `href` and `posted`
// are parameterised so tests can inject off-host / titleless / relative rows.
const articleBlock = ({
  href = '/careers/JobDetail/Senior-Go-Engineer/12345',
  title = 'Senior Go Engineer',
  posted = 'Posted 02-May-2026',
  location = '',
} = {}) => `
  <article class="article article--result">
    <a class="link" href="${href}">${title}</a>
    ${location ? `<span class="list-item-location">${location}</span>` : ''}
    <div class="subtitle">${posted}</div>
  </article>`;

// Every real Avature listing page (its no-results page included) carries the
// `list-controls` toolbar, so a row-less page is only trusted as "no open
// roles" when it does. Fixtures are listing pages unless a test says otherwise.
const pageHtml = (blocks) => `<!doctype html><html><body>
  <div class="list-controls list-controls--top"></div>
  <div class="results">${blocks.join('\n')}</div>
</body></html>`;

// Fake fetchImpl: returns { ok, status, text } like the real fetch surface.
const htmlFetch = (byOffset) => async (url, opts) => {
  const offset = Number((url.match(/[?&]jobOffset=(\d+)/) || [])[1] || 0);
  const html = byOffset[offset] ?? pageHtml([]);
  return { ok: true, status: 200, text: async () => html, _opts: opts };
};

test('meta + adapter surface: provider-selected or avature.net host, host-pinned', () => {
  assert.equal(meta.value, 'avature');
  assert.equal(meta.label, 'Avature');
  assert.equal(meta.region, 'en');

  assert.equal(avatureAdapter.id, 'avature');
  assert.equal(avatureAdapter.label, 'Avature');
  assert.equal(typeof avatureAdapter.fetch, 'function');

  // matches: explicit provider, or an avature.net careers_url
  assert.ok(avatureAdapter.matches({ provider: 'avature', api: ENDPOINT }));
  assert.ok(avatureAdapter.matches({ careers_url: ENDPOINT }));
  assert.ok(avatureAdapter.matches({ careers_url: 'https://avature.net/careers' }));
  assert.ok(!avatureAdapter.matches({ careers_url: 'https://acme.example.com/careers' }));
  assert.ok(!avatureAdapter.matches({}));
  assert.ok(!avatureAdapter.matches(null));

  // buildEndpoint host-pins to the entry's own avature.net url; null otherwise
  assert.equal(avatureAdapter.buildEndpoint({ careers_url: ENDPOINT }), ENDPOINT);
  assert.equal(avatureAdapter.buildEndpoint({ api: ENDPOINT }), ENDPOINT);
  assert.equal(avatureAdapter.buildEndpoint({ provider: 'avature', careers_url: 'https://evil.com/x' }), null);
  assert.equal(avatureAdapter.buildEndpoint({ provider: 'avature', careers_url: 'http://acme.avature.net/x' }), null);
  assert.equal(avatureAdapter.buildEndpoint({}), null);
});

test('parseAvature: maps title/url/date/location, drops bad + off-host rows', () => {
  const html = pageHtml([
    articleBlock({ location: 'Berlin, DE' }),
    articleBlock({ href: '/careers/JobDetail/Backend-Dev/67890', title: 'Backend Developer', posted: '' }),
    articleBlock({ title: '' }),                                    // dropped: no title
    articleBlock({ href: '/careers/About/12', title: 'Not a job' }), // dropped: no JobDetail
    articleBlock({ href: 'https://evil.com/careers/JobDetail/x/999', title: 'Phishing' }), // dropped: off-host
    articleBlock({ href: 'https://acme.avature.net/careers/JobDetail/On-Host/222', title: 'Absolute On-Host' }),
  ]);
  const jobs = parseAvature(html, { origin: ORIGIN, fallbackCompany: 'Acme' });

  assert.equal(jobs.length, 3);

  const [first, second, third] = jobs;
  assert.equal(first.id, 'avature-12345');
  assert.equal(first.title, 'Senior Go Engineer');
  assert.equal(first.company, 'Acme');
  assert.equal(first.url, 'https://acme.avature.net/careers/JobDetail/Senior-Go-Engineer/12345');
  assert.equal(first.location, 'Berlin, DE');
  assert.equal(first.date, '2026-05-02');
  assert.equal(first.source, 'avature');
  assert.equal(first.isRemote, false);
  assert.equal(first.salary, '');
  assert.equal(first.relocates, false);
  assert.equal(first.workplaceType, '');
  assert.equal(first.snippet, '');

  assert.equal(second.id, 'avature-67890');
  assert.equal(second.title, 'Backend Developer');
  assert.equal(second.date, ''); // no Posted subtitle → ''

  // absolute on-host href kept, resolved verbatim
  assert.equal(third.title, 'Absolute On-Host');
  assert.equal(third.url, 'https://acme.avature.net/careers/JobDetail/On-Host/222');
  assert.equal(third.id, 'avature-222');
});

test('parseAvature: non-string / empty inputs → []', () => {
  assert.deepEqual(parseAvature(null, { origin: ORIGIN }), []);
  assert.deepEqual(parseAvature('<html></html>', { origin: ORIGIN }), []);
  assert.deepEqual(parseAvature(pageHtml([]), { origin: ORIGIN }), []);
});

test('assertAvatureUrl: https + host-pinned to (*.)avature.net', () => {
  assert.equal(assertAvatureUrl(ENDPOINT), ENDPOINT);
  assert.equal(assertAvatureUrl('https://avature.net/careers'), 'https://avature.net/careers');
  assert.throws(() => assertAvatureUrl('https://evil.com/x'), /untrusted hostname/);
  assert.throws(() => assertAvatureUrl('http://acme.avature.net/x'), /HTTPS/);
  assert.throws(() => assertAvatureUrl('not a url'), /invalid URL/);
});

test('fetchAvature: paginates by jobOffset, dedups, stops on short page (CI-isolated)', async () => {
  // page 0: a full page of 6 fresh rows; page 1: 2 rows (short) → stop
  const fullPage = pageHtml(
    Array.from({ length: 6 }, (_, i) => articleBlock({ href: `/careers/JobDetail/Role-${i}/${100 + i}`, title: `Role ${i}` })),
  );
  const shortPage = pageHtml([
    articleBlock({ href: '/careers/JobDetail/Last-A/200', title: 'Last A' }),
    articleBlock({ href: '/careers/JobDetail/Last-B/201', title: 'Last B' }),
  ]);
  let calls = 0;
  const fetchImpl = (url, opts) => {
    calls += 1;
    assert.equal(opts.redirect, 'error'); // SSRF: never follow redirects
    return htmlFetch({ 0: fullPage, 6: shortPage })(url, opts);
  };
  const jobs = await fetchAvature(ENDPOINT, { fetchImpl, company: { name: 'Acme' } });

  assert.equal(calls, 2);       // page 1 short → stop
  assert.equal(jobs.length, 8); // 6 + 2
  assert.ok(jobs.every((j) => j.source === 'avature'));
  assert.ok(jobs.every((j) => j.company === 'Acme'));
  assert.equal(jobs[0].id, 'avature-100');
});

test('fetchAvature: stops when a page adds no fresh rows (offset ignored)', async () => {
  const samePage = pageHtml([articleBlock({ href: '/careers/JobDetail/Dup/9/', title: 'Dup' })]);
  let calls = 0;
  const fetchImpl = (url, opts) => { calls += 1; return htmlFetch({ 0: samePage })(url, opts); };
  // offset 6+ falls back to empty page in htmlFetch, but the single-row page at
  // offset 0 is short anyway → one call. Verify a looping tenant can't spin:
  const jobs = await fetchAvature(ENDPOINT, { fetchImpl });
  assert.equal(calls, 1);
  assert.equal(jobs.length, 1);
});

test('fetchAvature: rejects an off-host endpoint before any fetch', async () => {
  let calls = 0;
  const fetchImpl = () => { calls += 1; return { ok: true, status: 200, text: async () => '' }; };
  await assert.rejects(() => fetchAvature('https://evil.com/careers', { fetchImpl }), /untrusted hostname/);
  assert.equal(calls, 0);
});

// ── v1.242.0 phase-2: RAW-page-length pagination + later-page partials ──────

test('countAvatureArticles counts RAW result articles (pre-filter)', async () => {
  // Dynamic import: this export is new in v1.242.0 (a static named import of a
  // missing export fails the whole module at link time).
  const { countAvatureArticles } = await import('../server/lib/sources/avature.mjs');
  const html = pageHtml([articleBlock(), articleBlock({ title: '' }), '<article class="other"></article>']);
  assert.equal(countAvatureArticles(html), 2);
});

test('fetchAvature: pagination stops on the RAW article count — one dropped card does not end the walk', async () => {
  // Page 0: 6 articles, one unparseable (no title) → 5 parsed rows but RAW 6,
  // a full page. The FILTERED-vs-PAGE_SIZE test used to end the walk here.
  const full = pageHtml([
    ...Array.from({ length: 5 }, (_, i) => articleBlock({ href: `/careers/JobDetail/Role-${i}/${100 + i}`, title: `Role ${i}` })),
    articleBlock({ title: '' }), // dropped by the parser, still a raw article
  ]);
  const last = pageHtml([articleBlock({ href: '/careers/JobDetail/Last-A/200', title: 'Last A' })]);
  let calls = 0;
  const fetchImpl = (url, opts) => {
    calls += 1;
    assert.equal(opts.redirect, 'error');
    return htmlFetch({ 0: full, 6: last })(url, opts);
  };
  const jobs = await fetchAvature(ENDPOINT, { fetchImpl, company: { name: 'Acme' } });
  assert.equal(calls, 2, 'a dropped card on a full page must not stop pagination');
  assert.equal(jobs.length, 6); // 5 + 1
});

test('fetchAvature: a later-page failure keeps the collected jobs (partials, tagged)', async () => {
  const full = pageHtml(Array.from({ length: 6 }, (_, i) => articleBlock({ href: `/careers/JobDetail/K-${i}/${300 + i}`, title: `K ${i}` })));
  let calls = 0;
  const fetchImpl = async () => {
    calls += 1;
    if (calls === 1) return { ok: true, status: 200, text: async () => full };
    return { ok: false, status: 503, text: async () => '' };
  };
  const jobs = await fetchAvature(ENDPOINT, { fetchImpl, company: { name: 'Acme' }, retryDelayMs: 0 });
  assert.equal(jobs.length, 6, "a page-2 blip must not discard page 1's jobs");
  assert.equal(jobs.truncated.reason, 'fetch-error', 'a board stopped by a fetch error is reported partial');
});

test('fetchAvature: a wrong-shape (fetch/parse) failure on page 1 still throws', async () => {
  const fetchImpl = async () => ({ ok: false, status: 503, text: async () => '' });
  await assert.rejects(() => fetchAvature(ENDPOINT, { fetchImpl, retryDelayMs: 0 }), /503/);
});

test('parseAvature: an "article--jobs" card yields the h3 title (not "View more") and the icon-address location', () => {
  const card = `
    <article class="article article--jobs js_collapsible">
      <div class="article__header"><div class="article__header__text">
        <h3 class="article__header__text__title article__header__text__title--8">
          <a href="https://careers.avature.net/en_US/main/JobDetail/Argentina-Cloud-Engineer-Argentina/7739">
            Cloud Engineer
          </a>
        </h3>
      </div></div>
      <div class="article__footer"><div class="article__footer__info">
        <p><span class="icon icon-tag" aria-hidden="true"></span> Cloud Services</p>
        <p><span class="icon icon-address" aria-hidden="true"></span> Argentina</p>
      </div><div class="article__footer__actions">
        <a class="link" href="https://careers.avature.net/en_US/main/JobDetail/Argentina-Cloud-Engineer-Argentina/7739">View more</a>
      </div></div>
    </article>`;
  const jobs = parseAvature(card, { origin: 'https://careers.avature.net', fallbackCompany: 'Avature' });
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].id, 'avature-7739');
  assert.equal(jobs[0].title, 'Cloud Engineer');
  assert.equal(jobs[0].location, 'Argentina');
});

// ── parent #6477: query-style /JobDetail?jobId= links ───────────────────────
// Some tenants (Macquarie) link postings as /JobDetail?jobId=<id> rather than
// /JobDetail/<slug>/<id>. The title-link regex only accepted the path form, so
// every article was dropped and the board read as live but empty.

test('parseAvature: accepts query-style /JobDetail?jobId= links and takes the id from jobId', () => {
  const html = pageHtml([
    articleBlock({ href: '/JobDetail?jobId=777001', title: 'Platform Engineer' }),
    articleBlock({ href: '/careers/JobDetail?jobId=777002', title: 'Analyst' }),
  ]);
  const jobs = parseAvature(html, { origin: ORIGIN, fallbackCompany: 'Acme' });
  assert.equal(jobs.length, 2, 'query-style links were dropped as non-JobDetail');
  assert.equal(jobs[0].id, 'avature-777001');
  assert.equal(jobs[0].url, `${ORIGIN}/JobDetail?jobId=777001`);
  assert.equal(jobs[1].id, 'avature-777002');
});

test('parseAvature: resolves relative JobDetail hrefs with new URL(), dropping unresolvable ones', () => {
  const html = pageHtml([
    // Protocol-relative: string concatenation produced origin + "//host/..." —
    // a URL pointing nowhere. Same-origin host resolves and is kept.
    articleBlock({ href: '//acme.avature.net/JobDetail/Rel-Proto/4001', title: 'Protocol Relative' }),
    // Path-relative form (no leading slash, internal slash before JobDetail).
    articleBlock({ href: 'careers/JobDetail/Path-Relative/4002', title: 'Path Relative' }),
    // A protocol-relative href pointing OFF the tenant origin is dropped
    // (anti-injection), not emitted as a broken same-origin path.
    articleBlock({ href: '//evil.example/JobDetail/Steal/4003', title: 'Cross Host' }),
  ]);
  const jobs = parseAvature(html, { origin: ORIGIN, fallbackCompany: 'Acme' });
  assert.deepEqual(jobs.map((j) => j.title), ['Protocol Relative', 'Path Relative']);
  assert.equal(jobs[0].url, `${ORIGIN}/JobDetail/Rel-Proto/4001`);
  assert.equal(jobs[0].id, 'avature-4001');
  assert.equal(jobs[1].url, `${ORIGIN}/careers/JobDetail/Path-Relative/4002`,
    'a path-relative href resolves against the origin, as a browser would');
});

// ── parent #6593: article--result cards without the leading article class ──
// Deloitte USI renders `<article class="article--result ">`; the pattern
// required `<article class="article article--…`, so the page held JobDetail
// links but parsed to zero articles.

test('parseAvature: parses a result card rendered without the leading article class', () => {
  const block = `
    <article class="article--result ">
      <h3 class="article__header__text__title"><a href="/JobDetail/Usi-Analyst/9001">USI Analyst</a></h3>
      <div class="subtitle">Posted 02-May-2026</div>
    </article>`;
  const jobs = parseAvature(pageHtml([block]), { origin: ORIGIN, fallbackCompany: 'Acme' });
  assert.equal(jobs.length, 1, 'a leading-class-less card was invisible to the article pattern');
  assert.equal(jobs[0].id, 'avature-9001');
  assert.equal(jobs[0].title, 'USI Analyst');

  // The raw count (pagination stops on it) sees the same card.
  assert.equal(countAvatureArticles(pageHtml([block])), 1);
});

// ── parent #6971: non-http(s) scheme guard + page-stall rework ──────────────
// A href carrying its own scheme (javascript:, data:, mailto:) is absolute —
// new URL() resolves it as-is instead of against the origin — so only an
// explicit /^https?:\/\//i test can drop it. And a page is stalled only when
// it has no cards or repeats already-seen rows: zero fresh rows ALONE is not
// a stall, because a page of cards whose links the parser dropped still
// advanced the offset.

test('parseAvature: drops javascript:/mailto: hrefs; a relative JobDetail link is still kept', () => {
  const html = pageHtml([
    // Scheme'd hrefs embed a JobDetail path, so the title-anchor regex
    // matches them — only the http(s) test may drop them.
    articleBlock({ href: "javascript:openJob('/JobDetail/Sneaky/9001')", title: 'Sneaky JS Link' }),
    articleBlock({ href: 'mailto:jobs@example.com?subject=/JobDetail/9002', title: 'Sneaky Mailto' }),
    // The good neighbours are kept: an absolute on-host href and a relative
    // one that resolves against the origin.
    articleBlock(),
    articleBlock({ href: '/JobDetail/Relative-Keep/9003', title: 'Relative Keep' }),
  ]);
  const jobs = parseAvature(html, { origin: ORIGIN, fallbackCompany: 'Acme' });
  assert.deepEqual(
    jobs.map((j) => j.title),
    ['Senior Go Engineer', 'Relative Keep'],
    'a scheme-carrying href is absolute for new URL(); only http(s) is a job link',
  );
  assert.equal(jobs[1].url, `${ORIGIN}/JobDetail/Relative-Keep/9003`);
});

test('fetchAvature: a full page whose links were ALL dropped still advances the walk', async () => {
  // Page 0: 6 raw cards, every link a javascript: scheme → zero parsed rows.
  // Zero fresh + zero parsed is NOT a stall: the offset itself advanced, so
  // the walk must go on (parent #6971). The old `rows.length === 0` break
  // stopped the walk right after page 1 and silently hid the rest of the board.
  const jsPage = pageHtml(
    Array.from({ length: 6 }, (_, i) =>
      articleBlock({ href: `javascript:openJob('/JobDetail/Js-${i}/${700 + i}')`, title: `Js ${i}` })),
  );
  const full = pageHtml(
    Array.from({ length: 6 }, (_, i) => articleBlock({ href: `/careers/JobDetail/Role-${i}/${100 + i}`, title: `Role ${i}` })),
  );
  const last = pageHtml([articleBlock({ href: '/careers/JobDetail/Last-A/200', title: 'Last A' })]);
  let calls = 0;
  const fetchImpl = (url, opts) => { calls += 1; return htmlFetch({ 0: jsPage, 6: full, 12: last })(url, opts); };
  const jobs = await fetchAvature(ENDPOINT, { fetchImpl, company: { name: 'Acme' } });
  assert.equal(calls, 3, 'a dropped-link full page advances; the walk ends on the short page 3');
  assert.equal(jobs.length, 7, 'the jobs behind the dropped-link page are still collected (6 + the short last page)');
});

test('fetchAvature: a truly empty page (no cards at all) still breaks', async () => {
  const full = pageHtml(
    Array.from({ length: 6 }, (_, i) => articleBlock({ href: `/careers/JobDetail/E-${i}/${800 + i}`, title: `E ${i}` })),
  );
  let calls = 0;
  const fetchImpl = (url, opts) => { calls += 1; return htmlFetch({ 0: full })(url, opts); };
  // offset 6 falls back to pageHtml([]) — zero cards → the walk must stop.
  const jobs = await fetchAvature(ENDPOINT, { fetchImpl, company: { name: 'Acme' } });
  assert.equal(calls, 2);
  assert.equal(jobs.length, 6);
});

test('fetchAvature: a repeated page (rows parsed, all already seen) still breaks', async () => {
  const sameFull = pageHtml(
    Array.from({ length: 6 }, (_, i) => articleBlock({ href: `/careers/JobDetail/Dup-${i}/${900 + i}`, title: `Dup ${i}` })),
  );
  let calls = 0;
  const fetchImpl = (url, opts) => { calls += 1; return htmlFetch({ 0: sameFull, 6: sameFull })(url, opts); };
  // Page 1 repeats page 0 verbatim: raw cards full, rows parsed, but zero
  // fresh ids → a stalled page (the offset looped) → break, no infinite walk.
  const jobs = await fetchAvature(ENDPOINT, { fetchImpl, company: { name: 'Acme' } });
  assert.equal(calls, 2);
  assert.equal(jobs.length, 6);
});

// ── parent #7339 / #7384: per-country opening pages, div rows, the listing
// guard, posting ids, retries and the truncation markers ────────────────────
// A branded tenant whose only listing is a per-country opening page
// (`/en_US/careers/JobOpeningsSpain`, rows are `<div class="article
// article--result">` with no closing `</article>`) used to be rewritten to
// `/careers/SearchJobs` — a path such a tenant does not serve — so its whole
// board read as empty.

const divRow = (id, title) => `
  <div class="article article--result">
    <div class="article__header"><div class="article__header__text">
      <div class="article__header__text__ref">Job ID ${id}</div>
      <h3 class="article__header__text__title"><a href="/en_US/careers/JobDetail/${id}?team=Ops">${title}</a></h3>
      <div class="article__header__text__subtitle"><span class="article__header__text__subtitle--location">Spain</span>
        <span class="article__header__text__subtitle--separator">|</span>
        <span class="article__header__text__subtitle--team">Ops</span></div>
    </div></div>
    <a href="/en_US/careers/JobDetail/${id}?team=Ops">View more</a>
  </div>`;

// A card-less page that is still a real listing (its toolbar says so).
const emptyResultsPage = '<html><body><div class="list-controls list-controls--top"></div><p>No jobs found</p></body></html>';
// A bot-wall / login / error page served with HTTP 200: no rows, no toolbar.
const challengePage = '<html><head><title>Just a moment...</title></head><body><div id="challenge-form">Checking your browser before accessing the site.</div></body></html>';

const okHtml = (html) => ({ ok: true, status: 200, text: async () => html });
const httpFail = (status) => ({ ok: false, status, text: async () => '' });
const pageNumber = (url) => Number(new URL(url).searchParams.get('jobOffset')) / 6;
const fullPage = (n) => pageHtml(Array.from({ length: 6 }, (_, i) => articleBlock({ href: `/careers/JobDetail/R-${n * 6 + i}/${1000 + n * 6 + i}`, title: `R ${n * 6 + i}` })));

test('parseAvature: reads <div class="article article--result"> rows and their subtitle location', () => {
  const html = pageHtml([divRow(11, 'Role 11'), divRow(12, 'Role 12')]);
  const jobs = parseAvature(html, { origin: ORIGIN, fallbackCompany: 'Acme' });
  assert.equal(jobs.length, 2, 'div rows carry no </article> and were invisible to the article pattern');
  assert.equal(jobs[0].id, 'avature-11');
  assert.equal(jobs[0].location, 'Spain', 'the subtitle--location span was not read');
  assert.equal(jobs[1].title, 'Role 12');
  assert.equal(countAvatureArticles(html), 2);
});

test('parseAvature: a div card ends at its own </div> — a linkless last card does not take the footer link', () => {
  const html = pageHtml([
    divRow(21, 'Role 21'),
    '<div class="article article--result"><div class="article__header"><h3>No link</h3></div></div>',
    '<div class="footer"><a href="/en_US/careers/JobDetail/999">Footer</a></div>',
  ]);
  const jobs = parseAvature(html, { origin: ORIGIN });
  assert.equal(jobs.length, 1, 'the linkless row must not pick up the page footer link');
  assert.equal(jobs[0].id, 'avature-21');
  assert.equal(countAvatureArticles(html), 2, 'the raw card count is unchanged by the boundary rule');
});

test('parseAvature: a div card with no matching close keeps the old boundary', () => {
  const open = '<div class="article article--result"><div class="article__header"><h3 class="article__header__text__title"><a href="/en_US/careers/JobDetail/31">Role 31</a></h3>';
  const jobs = parseAvature(pageHtml([open]), { origin: ORIGIN });
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].id, 'avature-31');
});

test('parseAvature: prefers list-item-location over an earlier subtitle--location', () => {
  const html = pageHtml([
    '<article class="article article--result"><span class="subtitle--location">Spain</span><h3 class="title"><a class="link" href="/careers/JobDetail/Role/41">Role</a></h3><span class="list-item-location">Madrid, Spain</span></article>',
  ]);
  const jobs = parseAvature(html, { origin: ORIGIN });
  assert.equal(jobs[0].location, 'Madrid, Spain');
});

test('parseAvature: takes the posting id from the path or jobId, never from another parameter', () => {
  const html = pageHtml([
    articleBlock({ href: '/en_US/careers/JobDetail/slug/31?team=Ops', title: 'Path id' }),
    articleBlock({ href: '/en_US/careers/JobDetail?jobId=456&returnUrl=/JobDetail/slug/31', title: 'Query id' }),
    articleBlock({ href: '/en_US/careers/JobDetail/57', title: 'Bare path id' }),
  ]);
  const jobs = parseAvature(html, { origin: ORIGIN });
  assert.deepEqual(jobs.map((j) => j.id), ['avature-31', 'avature-456', 'avature-57'],
    'an id inside returnUrl must never become the posting id');
});

test('fetchAvature: walks a JobOpenings<Country> opening page and keeps its list path', async () => {
  const countryUrl = 'https://acme.avature.net/en_US/careers/JobOpeningsSpain';
  // The adapter passes the entry's URL through untouched, so the opening page
  // reaches the source as the operator configured it.
  assert.equal(avatureAdapter.buildEndpoint({ careers_url: countryUrl }), countryUrl);
  const calls = [];
  const fetchImpl = async (url, opts) => {
    calls.push({ url, redirect: opts.redirect });
    const page = pageNumber(url);
    return okHtml(pageHtml((page === 0 ? [1, 2, 3, 4, 5, 6] : [7, 8]).map((n) => divRow(n, `Role ${n}`))));
  };
  const jobs = await fetchAvature(countryUrl, { fetchImpl, company: { name: 'Acme' } });
  assert.equal(jobs.length, 8, 'the opening page was rewritten to /careers/SearchJobs');
  assert.ok(jobs.every((j) => j.location === 'Spain'));
  assert.deepEqual(calls, [
    { url: `${countryUrl}?jobOffset=0`, redirect: 'error' },
    { url: `${countryUrl}?jobOffset=6`, redirect: 'error' },
  ]);
});

test('fetchAvature: a 200 challenge page throws a named error, not "no open roles"', async () => {
  const fetchImpl = async () => okHtml(challengePage);
  await assert.rejects(
    () => fetchAvature(ENDPOINT, { fetchImpl }),
    /does not look like an Avature listing page/,
  );
});

test('fetchAvature: a real no-results page returns [] (card-less but carrying the toolbar)', async () => {
  const jobs = await fetchAvature(ENDPOINT, { fetchImpl: async () => okHtml(emptyResultsPage) });
  assert.deepEqual(jobs, []);
});

test('fetchAvature: throws on a challenge page after several good pages', async () => {
  const fetchImpl = async (url) => okHtml(pageNumber(url) < 2 ? fullPage(pageNumber(url)) : challengePage);
  await assert.rejects(
    () => fetchAvature(ENDPOINT, { fetchImpl }),
    /does not look like an Avature listing page/,
    'the earlier pages must not be returned as a complete board',
  );
});

test('fetchAvature: a list-controls class inside a script or a comment is not the toolbar', async () => {
  const pages = [
    '<html><body><script>const markup = \'<div class="list-controls"></div>\';</script><p>Error</p></body></html>',
    '<html><body><!-- <div class="list-controls"></div> --><p>Error</p></body></html>',
    '<html><body><script>const markup = \'<div class="list-controls"></div>\';</script ><p>Error</p></body></html>',
  ];
  for (const html of pages) {
    await assert.rejects(
      () => fetchAvature(ENDPOINT, { fetchImpl: async () => okHtml(html) }),
      /does not look like an Avature listing page/,
      `a class named in code or a comment is not markup: ${html}`,
    );
  }
});

test('fetchAvature: a non-transient 403 on a later page throws instead of returning a partial board', async () => {
  const fetchImpl = async (url) => (pageNumber(url) === 0 ? okHtml(fullPage(0)) : httpFail(403));
  await assert.rejects(() => fetchAvature(ENDPOINT, { fetchImpl }), /403/);
});

test('fetchAvature: retries a transient 503 on a listing page and loses nothing', async () => {
  const calls = [];
  let failed = false;
  const fetchImpl = async (url) => {
    calls.push(url);
    const page = pageNumber(url);
    if (page === 1 && !failed) { failed = true; return httpFail(503); }
    return okHtml(page === 0 ? fullPage(0) : pageHtml([articleBlock({ href: '/careers/JobDetail/Last-A/200', title: 'Last A' })]));
  };
  const jobs = await fetchAvature(ENDPOINT, { fetchImpl, retryDelayMs: 0 });
  assert.equal(calls.length, 3, 'the failed page is retried once and the walk continues');
  assert.equal(jobs.length, 7);
  assert.equal(jobs.truncated, undefined, 'a retried page is not a partial board');
});

test('fetchAvature: keeps the pages read and tags the board partial when a later page keeps failing', async () => {
  const warnings = [];
  const orig = console.error;
  console.error = (m) => warnings.push(String(m));
  let jobs;
  try {
    const fetchImpl = async (url) => (pageNumber(url) === 0 ? okHtml(fullPage(0)) : httpFail(503));
    jobs = await fetchAvature(ENDPOINT, { fetchImpl, company: { name: 'Acme' }, retryDelayMs: 0 });
  } finally {
    console.error = orig;
  }
  assert.equal(jobs.length, 6);
  assert.equal(jobs.truncated.reason, 'fetch-error');
  assert.equal(jobs.truncated.fetched, 6);
  assert.equal(warnings.length, 1, `one warning expected, got ${JSON.stringify(warnings)}`);
  assert.match(warnings[0], /fetch error/);
  assert.doesNotMatch(warnings[0], /max_pages/, 'a fetch error is not a page-cap stop');
});

test('fetchAvature: the page budget stopping a full page marks the board partial', async () => {
  const endless = async (url) => okHtml(fullPage(pageNumber(url)));
  const warnings = [];
  const orig = console.error;
  console.error = (m) => warnings.push(String(m));
  let capped;
  let fractional;
  try {
    capped = await fetchAvature(ENDPOINT, { fetchImpl: endless, company: { name: 'Acme', max_pages: 2 } });
    fractional = await fetchAvature(ENDPOINT, { fetchImpl: endless, company: { name: 'Acme', max_pages: 1.5 } });
  } finally {
    console.error = orig;
  }
  assert.equal(capped.length, 12);
  assert.equal(capped.truncated.reason, 'page-cap');
  assert.equal(capped.truncated.fetched, 12);
  assert.match(warnings[0] ?? '', /raise max_pages/, 'the warning names the remedy');

  // 1.5 pages is one whole page — not the 50-page default the old
  // Number.isInteger check silently fell through to.
  assert.equal(fractional.length, 6);
  assert.equal(fractional.truncated.reason, 'page-cap');
});

test('fetchAvature: a short last page within max_pages leaves the board complete', async () => {
  const fetchImpl = async (url) => okHtml(pageNumber(url) === 0
    ? fullPage(0)
    : pageHtml([articleBlock({ href: '/careers/JobDetail/Last-A/200', title: 'Last A' }), articleBlock({ href: '/careers/JobDetail/Last-B/201', title: 'Last B' })]));
  const jobs = await fetchAvature(ENDPOINT, { fetchImpl, company: { name: 'Acme', max_pages: 2 } });
  assert.equal(jobs.length, 8);
  assert.equal(jobs.truncated, undefined);
});

test('fetchAvature: the hard page ceiling is named instead of advising a higher max_pages', async () => {
  const endless = async (url) => okHtml(fullPage(pageNumber(url)));
  const warnings = [];
  const orig = console.error;
  console.error = (m) => warnings.push(String(m));
  let jobs;
  try {
    // The 200-page hard ceiling wins over the entry's own budget.
    jobs = await fetchAvature(ENDPOINT, { fetchImpl: endless, company: { name: 'Acme', max_pages: 500 } });
  } finally {
    console.error = orig;
  }
  assert.equal(jobs.length, 1200);
  assert.equal(jobs.truncated.reason, 'page-cap');
  assert.match(warnings[0] ?? '', /hard ceiling/);
  assert.doesNotMatch(warnings[0] ?? '', /raise max_pages/);
});

// ── which still-failing page errors keep the pages read ─────────────────────
// The parent's rule (its `isRetryableError`): a status the server actually
// sent decides first and ALONE — 429 and any 5xx are transient, every other
// status is not — and a transport failure (no HTTP status) is transient unless
// it is deterministic: a request that already spent its whole timeout, a
// refused redirect (`redirect:'error'` meeting a 3xx), a body refused for
// exceeding the size cap, or the SSRF guard refusing a non-public address.
// Each of those throws, as the retry helper refused to retry it.

/** Runs `fn` with console.error captured — the source warns once on a partial board. */
async function capturingErrors(fn) {
  const lines = [];
  const orig = console.error;
  console.error = (m) => lines.push(String(m));
  try {
    return { value: await fn(), lines };
  } finally {
    console.error = orig;
  }
}

/** Serves page 0; every later request is answered by `later()` (a response stub, or a throw). */
const page0Then = (later) => async (url) => (pageNumber(url) === 0 ? okHtml(fullPage(0)) : later());

test('fetchAvature: a 429 that outlasts its retries keeps the pages read, like a 5xx', async () => {
  const { value: jobs, lines } = await capturingErrors(() => fetchAvature(ENDPOINT, {
    fetchImpl: page0Then(() => httpFail(429)), company: { name: 'Acme' }, retryDelayMs: 0,
  }));
  assert.equal(jobs.length, 6);
  assert.equal(jobs.truncated.reason, 'fetch-error');
  assert.match(lines[0] ?? '', /fetch error/);
});

test('fetchAvature: a Cloudflare challenge served as 429 or 503 on a later page throws instead of returning a partial board', async () => {
  // The shared retry helper refuses to retry a managed challenge even when it
  // arrives as 429/503 (a rate-limit lookalike no retry clears). The walk
  // follows the same rule: the deterministic signal decides before the status
  // could read as a transient failure worth keeping partial pages for.
  for (const status of [429, 503]) {
    let calls = 0;
    const challenged = () => {
      calls += 1;
      return {
        ok: false,
        status,
        headers: { get: (name) => (name.toLowerCase() === 'cf-mitigated' ? 'challenge' : null) },
        text: async () => '',
      };
    };
    await assert.rejects(
      () => fetchAvature(ENDPOINT, { fetchImpl: page0Then(challenged), retryDelayMs: 0 }),
      /Cloudflare challenge/,
    );
    assert.equal(calls, 1, `a ${status} Cloudflare challenge is deterministic — never retried`);
  }
});

test('fetchAvature: a transport failure the shared classifier does not name still keeps the pages read', async () => {
  // A response body cut mid-read (undici rejects with `TypeError: terminated`)
  // carries no status and none of the classifier's keywords, but it is a
  // transport failure all the same.
  const cut = () => { throw new TypeError('terminated', { cause: new Error('other side closed') }); };
  const { value: jobs, lines } = await capturingErrors(() => fetchAvature(ENDPOINT, {
    fetchImpl: page0Then(cut), company: { name: 'Acme' }, retryDelayMs: 0,
  }));
  assert.equal(jobs.length, 6, 'a transport failure past the first page must not discard the pages read');
  assert.equal(jobs.truncated.reason, 'fetch-error');
  assert.equal(jobs.truncated.fetched, 6);
  assert.equal(lines.length, 1, `one warning expected, got ${JSON.stringify(lines)}`);
  assert.doesNotMatch(lines[0], /max_pages/, 'a fetch error is not a page-cap stop');
});

test('fetchAvature: a refused redirect on a later page throws instead of returning a partial board', async () => {
  // `redirect:'error'` meeting a 3xx — the SSRF guard — is deterministic: the
  // retry helper never retries it, and the walk must not file it as transient.
  let calls = 0;
  const refuseRedirect = () => {
    calls += 1;
    throw new TypeError('fetch failed', { cause: new TypeError('unexpected redirect') });
  };
  await assert.rejects(
    () => fetchAvature(ENDPOINT, { fetchImpl: page0Then(refuseRedirect), retryDelayMs: 0 }),
    /fetch failed/,
  );
  assert.equal(calls, 1, 'a refused redirect is deterministic — never retried');
});

test('fetchAvature: an HTTP 403 stays non-transient when the tenant URL itself contains "network"', async () => {
  // fetchText words an HTTP failure `HTTP 403 (<url>)`. A classifier that reads
  // the message before the status files this 403 as a network error, because
  // the opening page's own path carries the word.
  const networkUrl = 'https://acme.avature.net/en_US/careers/JobOpeningsNetwork';
  await assert.rejects(
    () => fetchAvature(networkUrl, { fetchImpl: page0Then(() => httpFail(403)), retryDelayMs: 0 }),
    /HTTP 403 .*JobOpeningsNetwork/, // the real fetchText wording, URL included
  );
});

test('fetchAvature: a request that already spent its whole timeout throws on a later page', async () => {
  // The scanners' fetch timeout rejects with a TimeoutError (fetch-timeout.mjs);
  // a retry would spend that whole budget again.
  let calls = 0;
  const spentTimeout = () => {
    calls += 1;
    throw new DOMException('scan fetch timed out after 30000ms', 'TimeoutError');
  };
  await assert.rejects(
    () => fetchAvature(ENDPOINT, { fetchImpl: page0Then(spentTimeout), retryDelayMs: 0 }),
    (err) => err.name === 'TimeoutError',
  );
  assert.equal(calls, 1, 'a spent timeout is never retried');
});

test('fetchAvature: an SSRF guard refusal on a later page throws instead of returning a partial board', async () => {
  // The error guardResolvedHost throws for a host that resolves to a
  // non-public address: a verdict about the host, never a transient failure.
  const refused = () => {
    throw Object.assign(
      new Error('Refusing to fetch acme.avature.net: resolves to non-public address 10.0.0.5'),
      { code: 'ECAREEROPS_BLOCKED_ADDRESS', ssrfRefused: true, hostname: 'acme.avature.net', address: '10.0.0.5' },
    );
  };
  await assert.rejects(
    () => fetchAvature(ENDPOINT, { fetchImpl: page0Then(refused), retryDelayMs: 0 }),
    /Refusing to fetch/,
  );
});

test('fetchAvature: a fail-closed DNS refusal from the SSRF guard on a later page throws instead of returning a partial board', async () => {
  // guardResolvedHost fails CLOSED when its lookup errors: the refusal is
  // deterministic (ssrfRefused), so fetchTextWithRetry never retries it and
  // the walk must not file it as a transient partial-board stop.
  let calls = 0;
  const refusedDns = () => {
    calls += 1;
    throw Object.assign(
      new Error('Refusing to fetch acme.avature.net: DNS lookup failed (ENOTFOUND)'),
      { code: 'ECAREEROPS_BLOCKED_DNS', ssrfRefused: true, hostname: 'acme.avature.net' },
    );
  };
  await assert.rejects(
    () => fetchAvature(ENDPOINT, { fetchImpl: page0Then(refusedDns), retryDelayMs: 0 }),
    /DNS lookup failed/,
  );
  assert.equal(calls, 1, 'a fail-closed DNS refusal is deterministic — never retried');
});

test('fetchAvature: any ssrfRefused later-page error throws, matching the retry helper contract', async () => {
  const refused = () => {
    throw Object.assign(new Error('Refusing to fetch acme.avature.net'), { ssrfRefused: true });
  };
  await assert.rejects(
    () => fetchAvature(ENDPOINT, { fetchImpl: page0Then(refused), retryDelayMs: 0 }),
    /Refusing to fetch/,
  );
});

test('fetchAvature: a body refused for exceeding the size cap on a later page throws instead of returning a partial board', async () => {
  // The same response would be refused again, so the parent files the refusal
  // as deterministic. The text path reads uncapped today; this is the coded
  // refusal a cap throws.
  const tooLarge = () => { throw bodyTooLargeError(11_000_000, 10_000_000); };
  await assert.rejects(
    () => fetchAvature(ENDPOINT, { fetchImpl: page0Then(tooLarge), retryDelayMs: 0 }),
    (err) => err.code === 'response_too_large',
  );
});

test('fetchAvature: a script/style block opens at any <script / <style prefix, as in the parent', async () => {
  // The parent's opener is `<(script|style)` with no word boundary: a tag
  // whose name merely starts with "script" opens a block up to the next
  // closer, so this toolbar sits inside code and the page is not a listing.
  const html = '<html><body><scripts><div class="list-controls"></div></script><p>Error</p></body></html>';
  await assert.rejects(
    () => fetchAvature(ENDPOINT, { fetchImpl: async () => okHtml(html) }),
    /does not look like an Avature listing page/,
  );
});

// clean()'s tag strip is linear (parent #7384). A run of unclosed `<` sent the
// old /<[^>]*>/g into quadratic backtracking — every `<` rescanned the rest of
// the title before failing (17.6 s for 40,000 here; 1 ms now). The output is
// unchanged — a run that never closes is kept as text, as the old strip kept
// it — so this pins the port with a time ceiling the quadratic form cannot meet.
test('parseAvature: strips tags in linear time on a pathological unclosed-< title (parent #7384)', () => {
  const hugeTitle = '<'.repeat(40_000);
  const started = performance.now();
  const jobs = parseAvature(pageHtml([articleBlock({ title: hugeTitle })]), { origin: ORIGIN });
  const elapsed = performance.now() - started;
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].title, hugeTitle, 'an unclosed "<" run is kept as text, exactly as the old strip kept it');
  assert.ok(elapsed < 2000, `a 40k-char unclosed-< title took ${elapsed.toFixed(0)} ms — the quadratic strip is back`);
});
