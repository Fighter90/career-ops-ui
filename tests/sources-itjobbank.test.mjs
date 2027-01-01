// tests/sources-itjobbank.test.mjs — IT-jobbank (Denmark) source contract
// (parent career-ops #9280, posted-date fix #10051).
//
// The board runs the Jobindex search engine: read through the RSS twin of an
// it-jobbank search (`/jobsoegning.rss`), one page per search page, 25 items a
// page. Only the site's own ads (`data-jobad-tid="h<id>"` cards) are kept;
// postings collected from elsewhere (`r<id>`) are left out and counted.
//
// Fixtures mirror the shape measured on the live feed (2026-12-14); names are
// fictional. CI-isolated: the page fetch is injected via fetchImpl, no network,
// no parent-layout dependency.
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  meta,
  parseSearchUrl,
  buildFeedUrl,
  parseItJobbankFeed,
  resolveMaxPages,
  fetchItjobbank,
  DEFAULT_MAX_PAGES,
  MAX_PAGES_CAP,
} from '../server/lib/sources/itjobbank.mjs';
import { itjobbankAdapter } from '../server/lib/portals/adapters/itjobbank.mjs';
import { resolveAdapter } from '../server/lib/portals/registry.mjs';
import { boardTruncation } from '../server/lib/board-truncation.mjs';
import { postedDateMs } from '../server/lib/sources/_posted-date.mjs';

const SEARCH = 'https://www.it-jobbank.dk/jobsoegning?q=python';
const NO_SLEEP = async () => {};

// ── fixtures ────────────────────────────────────────────────────────────────

const escapeForXml = (html) => html
  .replace(/&/g, '&#x26;')
  .replace(/</g, '&#x3C;')
  .replace(/>/g, '&#x3E;')
  .replace(/"/g, '&#x22;');

/** One feed card, entity-escaped inside <description> as in the real feed. */
function card({ tid = 'h1', href, title, area, company, titleHtml }) {
  const html = `<div class="jobsearch-result"><div class="result" data-jobad-tid="${tid}"><header class="job-header">`
    + '<div class="logo"><img src="https://www.it-jobbank.dk/img/logo/x.jpg"></div><div class="job-info"><div class="job-place">'
    + (company ? `<div class="job-company">${company} </div>` : '')
    + `<span class="job-location">${area}</span></div></div></header>`
    + `<h3 class="job-title">\n    <A HREF="${href}" rel="noopener" target="_blank">${titleHtml ?? title}</a>\n</h3>`
    + '<div class="job-body"><p>Short teaser.</p></div></div></div>';
  return escapeForXml(html);
}

function item({ title, link, pubDate = 'Mon, 23 Nov 2026 00:00:00 +0100', description = '' }) {
  return `<item>\n<title>${title}</title>\n<link>${link}</link>\n<description>\n${description}\n</description>\n`
    + `<guid>${link}</guid>\n<pubDate>${pubDate}</pubDate>\n</item>\n`;
}

function feed(items) {
  return '<?xml version="1.0" encoding="ISO-8859-1"?>\n<rss version="2.0">\n<channel>\n'
    + '<title>Computerworld it-jobbank - Ledige job</title>\n<link>https://www.it-jobbank.dk/jobsoegning?q=x</link>\n<language>da</language>\n'
    + `${items.join('')}</channel>\n</rss>\n`;
}

/** n distinct own-ad items, for pagination tests. */
function page(n, offset = 0) {
  const items = [];
  for (let i = 0; i < n; i++) {
    const id = offset + i;
    const link = `https://www.it-jobbank.dk/vis-job/h${id}`;
    items.push(item({
      title: `Engineer ${id}, Acme`,
      link,
      description: card({ tid: `h${id}`, href: link, title: `Engineer ${id}`, area: 'Aarhus', company: 'Acme' }),
    }));
  }
  return feed(items);
}

/** A 200 text response the shared fetchText transport can read. */
const respond = (body) => ({
  ok: true,
  status: 200,
  text: async () => body,
  headers: { get: () => null },
});

const httpError = (status) => Object.assign(new Error(`HTTP ${status}`), { status });

// Runs `fn` with console.warn/console.error captured, so a test can assert on
// (and keep out of the run's output) the source's truncation warnings.
const withWarnings = async (fn) => {
  const lines = [];
  const originalWarn = console.warn;
  const originalError = console.error;
  console.warn = (...args) => { lines.push(args.join(' ')); };
  console.error = (...args) => { lines.push(args.join(' ')); };
  try {
    return { result: await fn(), lines };
  } finally {
    console.warn = originalWarn;
    console.error = originalError;
  }
};

// ── meta + adapter contract ─────────────────────────────────────────────────

test('itjobbank: meta exports the auto-discovery contract', () => {
  assert.deepEqual(meta, { value: 'itjobbank', label: 'IT-jobbank', region: 'en' });
});

test('itjobbank adapter: provider pin or pinned-host URL matches; buildEndpoint is a string or null', () => {
  assert.equal(itjobbankAdapter.id, 'itjobbank');
  assert.equal(itjobbankAdapter.label, 'IT-jobbank');
  assert.equal(itjobbankAdapter.matches({ provider: 'itjobbank' }), true);
  assert.equal(itjobbankAdapter.matches({ careers_url: SEARCH }), true);
  assert.equal(itjobbankAdapter.matches({ api: 'https://it-jobbank.dk/' }), true);
  assert.equal(itjobbankAdapter.matches({ careers_url: 'https://www.it-jobbank.dk/jobsoegning/storkoebenhavn' }), true);
  assert.equal(itjobbankAdapter.matches({ careers_url: 'http://www.it-jobbank.dk/jobsoegning' }), false);
  assert.equal(itjobbankAdapter.matches({ careers_url: 'https://evil-it-jobbank.dk/jobsoegning' }), false);
  assert.equal(itjobbankAdapter.matches({ careers_url: 'https://www.it-jobbank.dk.example.com/jobsoegning' }), false);
  assert.equal(itjobbankAdapter.matches({ careers_url: 'not a url' }), false);
  assert.equal(itjobbankAdapter.matches({}), false);
  assert.equal(itjobbankAdapter.matches(null), false);
  assert.equal(itjobbankAdapter.matches('x'), false);
  assert.equal(itjobbankAdapter.buildEndpoint({ careers_url: SEARCH }), SEARCH);
  assert.equal(itjobbankAdapter.buildEndpoint({ provider: 'itjobbank', careers_url: 'https://it-jobbank.dk' }), 'https://it-jobbank.dk/');
  for (const entry of [null, {}, { careers_url: 'http://www.it-jobbank.dk/jobsoegning' }, { careers_url: 42 }, { careers_url: 'not a url' }]) {
    assert.equal(itjobbankAdapter.buildEndpoint(entry), null);
  }
});

test('itjobbank adapter: resolveAdapter finds it from a careers_url and from an explicit provider', () => {
  const byUrl = resolveAdapter({ name: 'it-jobbank', careers_url: SEARCH });
  assert.equal(byUrl.adapter.id, 'itjobbank');
  assert.equal(byUrl.endpoint, SEARCH);
  const byProvider = resolveAdapter({ name: 'it-jobbank', provider: 'itjobbank', careers_url: SEARCH });
  assert.equal(byProvider.adapter.id, 'itjobbank');
});

// ── buildFeedUrl ────────────────────────────────────────────────────────────

test('buildFeedUrl: keeps the search query, drops page, targets the RSS twin, refuses unusable URLs', () => {
  const u1 = new URL(buildFeedUrl('https://www.it-jobbank.dk/jobsoegning?q=python&geoareaid=15182&page=7', 1));
  assert.equal(u1.origin + u1.pathname, 'https://www.it-jobbank.dk/jobsoegning.rss');
  assert.equal(u1.searchParams.get('q'), 'python');
  assert.equal(u1.searchParams.get('geoareaid'), '15182');
  assert.equal(u1.searchParams.has('page'), false);
  assert.equal(new URL(buildFeedUrl('https://it-jobbank.dk/jobsoegning.rss?q=a', 3)).searchParams.get('page'), '3');
  // the bare host reads the whole board
  assert.equal(buildFeedUrl('https://it-jobbank.dk/', 1), 'https://www.it-jobbank.dk/jobsoegning.rss');
  assert.equal(buildFeedUrl('https://www.it-jobbank.dk/jobsoegning', 1), 'https://www.it-jobbank.dk/jobsoegning.rss');
  // a path-style search has no RSS twin
  assert.throws(() => buildFeedUrl('https://www.it-jobbank.dk/jobsoegning/storkoebenhavn?q=python', 1), /has no RSS feed/);
  for (const bad of ['http://www.it-jobbank.dk/jobsoegning', 'https://evil.example.com/jobsoegning', 'not a url', '', undefined, 42, null]) {
    assert.throws(() => buildFeedUrl(bad, 1), /itjobbank:/);
  }
  assert.equal(parseSearchUrl('https://www.it-jobbank.dk/jobsoegning?q=x').hostname, 'www.it-jobbank.dk');
});

// ── parseItJobbankFeed ──────────────────────────────────────────────────────

const sample = feed([
  item({
    title: 'Senior R&#x26;D Engineer &#x2013; Data &#x26; Risk, ExampleCo, Example Group A/S',
    link: 'https://www.it-jobbank.dk/vis-job/h100',
    description: card({ href: 'https://www.it-jobbank.dk/vis-job/h100', title: 'Senior R&amp;D Engineer &ndash; Data &amp; Risk', area: 'K&oslash;benhavn K', company: 'ExampleCo, Example Group A/S' }),
  }),
  item({
    title: 'AI-udvikler /&#x200B; AI Engineer, Acme',
    link: 'https://www.it-jobbank.dk/vis-job/h101',
    description: card({ href: 'https://www.it-jobbank.dk/vis-job/h101', title: 'AI-udvikler /&#x200B; AI Engineer', area: 'Aarhus N' }),
  }),
  item({
    title: 'Postdoc in Example Studies',
    link: 'https://www.it-jobbank.dk/vis-job/h102',
    pubDate: 'not a date',
    description: card({ href: 'https://www.it-jobbank.dk/vis-job/h102', title: 'Postdoc in Example Studies', area: 'Odense', company: 'Example University' }),
  }),
  item({
    title: 'No Employer Named',
    link: 'https://www.it-jobbank.dk/vis-job/h105',
    description: card({ href: 'https://www.it-jobbank.dk/vis-job/h105', title: 'No Employer Named', area: 'Odense' }),
  }),
  item({
    title: 'Collected Role, ExampleCo',
    link: 'https://www.it-jobbank.dk/vis-job/r104',
    description: card({ tid: 'r9', href: 'https://www.it-jobbank.dk/vis-job/r104', title: 'Collected Role', area: 'Odense' }),
  }),
  item({
    title: 'Data Analyst',
    link: 'https://www.it-jobbank.dk/vis-job/h103',
    description: card({ tid: 'H103', href: 'https://www.it-jobbank.dk/vis-job/h103', title: 'Data Analyst', area: 'Aalborg', company: 'BigCo' }),
  }),
  item({ title: 'No link, Acme', link: '', description: card({ href: '', title: 'No link', area: 'x' }) }),
  item({ title: 'Off-host, Acme', link: 'https://evil.example.com/vis-job/h9', description: card({ href: '', title: 'Off-host', area: 'x' }) }),
]);

test('parseItJobbankFeed: keeps own ads, drops collected / employer-less / unreadable cards and counts them', () => {
  const { jobs, rawCount, collected, noEmployer, unrecognised } = parseItJobbankFeed(sample);
  assert.equal(rawCount, 8);
  assert.equal(jobs.length, 4);
  assert.equal(collected, 1);
  assert.equal(noEmployer, 1);
  assert.equal(unrecognised, 2);
  assert.equal(jobs.some((j) => j.url.endsWith('/h105')), false);
  assert.equal(jobs.some((j) => j.url.endsWith('/r104')), false);

  const [a, b, c, d] = jobs;
  // card title decoded before use; the employer comes from the card, commas included
  assert.equal(a.title, 'Senior R&D Engineer – Data & Risk');
  assert.equal(a.company, 'ExampleCo, Example Group A/S');
  assert.equal(a.location, 'København K');
  // zero-width space dropped; employer from the feed title when the card has none
  assert.equal(b.title, 'AI-udvikler / AI Engineer');
  assert.equal(b.company, 'Acme');
  // employer from the card, unparseable date skipped
  assert.equal(c.company, 'Example University');
  assert.equal(c.title, 'Postdoc in Example Studies');
  assert.equal(c.location, 'Odense');
  assert.equal('postedAt' in c, false);
  assert.equal(d.company, 'BigCo');
  // listed day is anchored at its UTC midnight (postedDateMs)
  assert.equal(a.postedAt, Date.UTC(2026, 10, 23));
  // the teaser is never passed off as a description
  assert.equal('description' in a, false);
  // card id kept whole and not case-folded
  const id = d.listingIdentity;
  assert.equal(id.ats_provider, 'itjobbank');
  assert.equal(id.board_slug, 'it-jobbank.dk');
  assert.equal(id.posting_id, 'H103');
});

test('parseItJobbankFeed: an empty channel is no jobs; a non-RSS body or items none of which parses throws', () => {
  const empty = parseItJobbankFeed(feed([]));
  assert.equal(empty.jobs.length, 0);
  assert.equal(empty.rawCount, 0);

  for (const [label, body] of [['an HTML page', '<html><body>Fejl</body></html>'], ['an empty body', ''], ['JSON', '{"jobs":[]}'], ['null', null]]) {
    assert.throws(() => parseItJobbankFeed(body), /expected an RSS <channel>/, label);
  }
  assert.throws(
    () => parseItJobbankFeed(feed([item({ title: 'x', link: 'https://evil.example.com/a' })])),
    /none recognised/,
  );
});

test('parseItJobbankFeed: a page of only collected postings, or only employer-less ads, is no jobs without throwing', () => {
  const onlyCollected = parseItJobbankFeed(feed([item({
    title: 'Collected Role, ExampleCo',
    link: 'https://www.it-jobbank.dk/vis-job/r105',
    description: card({ tid: 'r9', href: 'https://www.it-jobbank.dk/vis-job/r105', title: 'Collected Role', area: 'Vejle' }),
  })]));
  assert.equal(onlyCollected.jobs.length, 0);
  assert.equal(onlyCollected.collected, 1);

  const onlyNoEmployer = parseItJobbankFeed(feed([item({
    title: 'No Employer Named',
    link: 'https://www.it-jobbank.dk/vis-job/h106',
    description: card({ href: 'https://www.it-jobbank.dk/vis-job/h106', title: 'No Employer Named', area: 'Vejle' }),
  })]));
  assert.equal(onlyNoEmployer.jobs.length, 0);
  assert.equal(onlyNoEmployer.noEmployer, 1);
  assert.equal(onlyNoEmployer.unrecognised, 0);
});

test('parseItJobbankFeed: a cut page throws instead of reading as a shorter complete one', () => {
  const whole = page(3);
  for (const [label, body] of [
    ['a page with no </channel>', whole.slice(0, whole.indexOf('</channel>'))],
    ['a page cut inside an item', whole.slice(0, whole.lastIndexOf('</item>')) + '</channel>\n</rss>\n'],
  ]) {
    assert.throws(() => parseItJobbankFeed(body), /expected an RSS <channel>|malformed or cut short/, label);
  }
});

test('parseItJobbankFeed: <item> inside a comment or CDATA is text, not an item; unclosed markers stay text', () => {
  const link = 'https://www.it-jobbank.dk/vis-job/h7';
  const body = feed([
    '<!-- <item> -->\n',
    item({ title: 'XML Developer, Acme', link, description: card({ href: link, title: 'XML Developer', area: 'Odense', company: 'Acme' }) })
      .replace('<title>XML Developer, Acme</title>', '<title><![CDATA[XML Developer, Acme]]></title><category><![CDATA[<item>]]></category>'),
  ]);
  const out = parseItJobbankFeed(body);
  assert.equal(out.rawCount, 1);
  assert.equal(out.jobs.length, 1);
  assert.equal(out.jobs[0].title, 'XML Developer');

  // An unclosed comment opener, an unclosed CDATA opener and a stray '<' are
  // left as text (each closer is searched for once) and do not mask the feed.
  const unclosed = feed([
    '<!-- no closer here\n',
    '<![CDATA[ also no closer\n',
    'a < b\n',
    item({ title: 'Plain Role, Acme', link, description: card({ href: link, title: 'Plain Role', area: 'Odense', company: 'Acme' }) }),
  ]);
  const stillGood = parseItJobbankFeed(unclosed);
  assert.equal(stillGood.jobs.length, 1);
  assert.equal(stillGood.jobs[0].title, 'Plain Role');
});

test('parseItJobbankFeed: items it cannot read are counted; unknown id prefix, multiple classes and missing locations', () => {
  const other = '<div class="SomethingNew">x</div>'.replace(/</g, '&#x3C;').replace(/>/g, '&#x3E;').replace(/"/g, '&#x22;');
  const body = feed([
    item({ title: 'Own, Acme', link: 'https://www.it-jobbank.dk/vis-job/h1', description: card({ href: 'https://www.it-jobbank.dk/vis-job/h1', title: 'Own', area: 'Aarhus', company: 'Acme' }) }),
    item({ title: 'New kind', link: 'https://www.it-jobbank.dk/vis-job/h2', description: other }),
    item({ title: 'Off site, Acme', link: 'https://evil.example.com/h3', description: card({ href: 'https://evil.example.com/h3', title: 'Off site', area: 'Aarhus', company: 'Acme' }) }),
  ]);
  const parsed = parseItJobbankFeed(body);
  assert.equal(parsed.jobs.length, 1);
  assert.equal(parsed.unrecognised, 2);

  // A card with more classes on its elements, and an id prefix this source does not know.
  const multi = card({ href: 'https://www.it-jobbank.dk/vis-job/h8', title: 'Tester', area: 'Odense', company: 'Acme' })
    .replace('job-company&#x22;', 'job-company text-muted&#x22;')
    .replace('&#x22;job-location', '&#x22;small job-location');
  const body2 = feed([
    item({ title: 'Tester', link: 'https://www.it-jobbank.dk/vis-job/h8', description: multi }),
    item({ title: 'Odd, Acme', link: 'https://www.it-jobbank.dk/vis-job/e9', description: card({ tid: 'e9', href: 'https://www.it-jobbank.dk/vis-job/e9', title: 'Odd', area: 'Odense', company: 'Acme' }) }),
  ]);
  const out = parseItJobbankFeed(body2);
  assert.equal(out.jobs.length, 1);
  assert.equal(out.jobs[0].company, 'Acme');
  assert.equal(out.jobs[0].location, 'Odense');
  assert.equal(out.unrecognised, 1);
  assert.equal(out.collected, 0);
});

test('parseItJobbankFeed: card edges — no card title falls back to feed title, no location, http link, empty title, markup', () => {
  // A card with no job-title and no job-location: the feed title is the role,
  // the card employer is read, and a missing class yields no location.
  const bare = escapeForXml('<div data-jobad-tid="h300"><div class="job-company">BareCo</div></div>');
  const [bareRow] = parseItJobbankFeed(feed([
    item({ title: 'Feed Title Role, BareCo', link: 'https://www.it-jobbank.dk/vis-job/h300', description: bare }),
  ])).jobs;
  assert.equal(bareRow.title, 'Feed Title Role, BareCo');
  assert.equal(bareRow.company, 'BareCo');
  assert.equal(bareRow.location, '');

  // No job-title AND no employer on the card → no employer (feed title has no "<cardTitle>, " prefix to read).
  const noEmployerBare = parseItJobbankFeed(feed([
    item({ title: 'Feed Only Title', link: 'https://www.it-jobbank.dk/vis-job/h301', description: escapeForXml('<div data-jobad-tid="h301"><div class="job-company"> </div></div>') }),
  ]));
  assert.equal(noEmployerBare.jobs.length, 0);
  assert.equal(noEmployerBare.noEmployer, 1);

  // Nested markup and a stray bracket inside the title are stripped to text.
  const markup = parseItJobbankFeed(feed([
    item({
      title: 'Markup Role, Acme',
      link: 'https://www.it-jobbank.dk/vis-job/h302',
      description: escapeForXml('<div data-jobad-tid="h302"><div class="job-company">Acme</div><h3 class="job-title">Markup <b>Senior</b> Role <</h3></div>'),
    }),
  ]));
  assert.equal(markup.jobs.length, 1);
  assert.equal(markup.jobs[0].title, 'Markup Senior Role');

  // http link, empty card title + empty feed title, and an item with no description.
  const odd = feed([
    item({ title: 'Http Role, Acme', link: 'http://www.it-jobbank.dk/vis-job/h310', description: card({ href: 'http://www.it-jobbank.dk/vis-job/h310', title: 'Http Role', area: 'Aarhus', company: 'Acme' }) }),
    '<item>\n<title></title>\n<link>https://www.it-jobbank.dk/vis-job/h311</link>\n<description>'
    + escapeForXml('<div data-jobad-tid="h311"><div class="job-company">Acme</div></div>')
    + '</description>\n</item>\n',
    '<item>\n<title>No description, Acme</title>\n<link>https://www.it-jobbank.dk/vis-job/h312</link>\n</item>\n',
    item({ title: 'Kept Role, Acme', link: 'https://www.it-jobbank.dk/vis-job/h313', description: card({ href: 'https://www.it-jobbank.dk/vis-job/h313', title: 'Kept Role', area: 'Aarhus', company: 'Acme' }) }),
  ]);
  const mixed = parseItJobbankFeed(odd);
  assert.equal(mixed.rawCount, 4);
  assert.equal(mixed.jobs.length, 1);
  assert.equal(mixed.unrecognised, 3);
});

// ── postedDateMs ────────────────────────────────────────────────────────────

test('postedDateMs: anchors a printed midnight at its UTC day, leaves clock times and non-strings alone', () => {
  assert.equal(postedDateMs('Mon, 23 Nov 2026 00:00:00 +0100'), Date.UTC(2026, 10, 23));
  assert.equal(postedDateMs('Mon, 23 Nov 2026 00:00:00 GMT'), Date.UTC(2026, 10, 23));
  assert.equal(postedDateMs('23 Nov 2026 12:00 AM'), Date.UTC(2026, 10, 23));
  const clock = 'Mon, 23 Nov 2026 09:30:00 +0100';
  assert.equal(postedDateMs(clock), Date.parse(clock));
  // A midnight west of UTC is later than the UTC midnight, so it stays.
  const west = 'Thu, 24 Dec 2026 00:00:00 -0500';
  assert.equal(postedDateMs(west), Date.parse(west));
  assert.equal(postedDateMs('2026-12-24'), Date.UTC(2026, 11, 24));
  assert.equal(postedDateMs('not a date'), undefined);
  assert.equal(postedDateMs(42), undefined);
  assert.equal(postedDateMs(null), undefined);
});

// ── fetch ───────────────────────────────────────────────────────────────────

test('fetchItjobbank: walks pages to a short page, redirect:error on every request, query + page in the URLs', async () => {
  const calls = [];
  const pages = [page(25, 0), page(25, 25), page(5, 50)];
  const jobs = await fetchItjobbank(SEARCH, {
    fetchImpl: async (url, opts) => { calls.push({ url, opts }); return respond(pages[calls.length - 1]); },
    company: { name: 'it-jobbank test' },
    sleep: NO_SLEEP,
  });
  assert.equal(jobs.length, 55);
  assert.equal(calls.length, 3);
  assert.equal(boardTruncation(jobs), null);
  assert.ok(calls.every((c) => c.opts && c.opts.redirect === 'error'));
  assert.equal(new URL(calls[2].url).searchParams.get('page'), '3');
  assert.equal(new URL(calls[0].url).searchParams.get('q'), 'python');
  // normalized web-ui row shape
  assert.equal(jobs[0].source, 'itjobbank');
  assert.equal(jobs[0].id, `itjobbank-${jobs[0].url}`);
  assert.equal(jobs[0].company, 'Acme');
  assert.equal(jobs[0].salary, '');
  assert.equal(jobs[0].relocates, false);
  assert.equal(jobs[0].location, 'Aarhus');
  assert.equal(jobs[0].isRemote, false);
  assert.equal(jobs[0].workplaceType, '');
  assert.equal(jobs[0].date, '2026-11-23');
  assert.equal(jobs[0].listingIdentity.posting_id, 'h0');
});

test('fetchItjobbank: ends on an empty page after full ones, and ignores maxPages 0 as a probe budget', async () => {
  let n = 0;
  const jobs = await fetchItjobbank(SEARCH, {
    fetchImpl: async () => respond(n < 2 ? page(25, 25 * n++) : (n++, page(0))),
    company: {},
    sleep: NO_SLEEP,
  });
  assert.equal(n, 3);
  assert.equal(jobs.length, 50);
  assert.equal(boardTruncation(jobs), null);

  // maxPages: 0 is not a positive probe budget — a full page-cap walk still marks.
  const { result: capped } = await withWarnings(async () => {
    let k = 0;
    return fetchItjobbank(SEARCH, {
      fetchImpl: async () => respond(page(25, 25 * k++)),
      company: { name: 'zero-probe' },
      maxPages: 0,
      sleep: NO_SLEEP,
    });
  });
  assert.equal(capped.length, 500);
  assert.equal(capped.truncated.reason, 'page-cap');
});

test('fetchItjobbank: the page ceiling truncates a full board — warns and marks page-cap; resolveMaxPages caps', async () => {
  const { result: jobs, lines } = await withWarnings(async () => {
    let n = 0;
    return fetchItjobbank(SEARCH, {
      fetchImpl: async () => respond(page(25, 25 * n++)),
      company: { name: 'it-jobbank' },
      sleep: NO_SLEEP,
    });
  });
  assert.equal(jobs.length, 500);
  assert.deepEqual(jobs.truncated, { fetched: 500, reason: 'page-cap' });
  assert.ok(lines.some((l) => l.includes('raise max_pages')), lines.join('\n'));

  const { result: twoPages } = await withWarnings(async () => {
    let n = 0;
    return fetchItjobbank(SEARCH, {
      fetchImpl: async () => respond(page(25, 25 * n++)),
      company: { name: 'it-jobbank', max_pages: 2 },
      sleep: NO_SLEEP,
    });
  });
  assert.equal(twoPages.length, 50);
  assert.equal(twoPages.truncated.reason, 'page-cap');

  // No entry name on the warning falls back to "entry".
  const { result: unnamed, lines: unnamedLines } = await withWarnings(async () => {
    let n = 0;
    return fetchItjobbank(SEARCH, {
      fetchImpl: async () => respond(page(25, 25 * n++)),
      company: { max_pages: 1 },
      sleep: NO_SLEEP,
    });
  });
  assert.equal(unnamed.length, 25);
  assert.ok(unnamedLines.some((l) => l.includes('entry')), unnamedLines.join('\n'));

  assert.equal(resolveMaxPages({}), DEFAULT_MAX_PAGES);
  assert.equal(resolveMaxPages({ max_pages: 3 }), 3);
  assert.equal(resolveMaxPages({ max_pages: 9999 }), MAX_PAGES_CAP);
  assert.equal(resolveMaxPages({ max_pages: -1 }), DEFAULT_MAX_PAGES);
  assert.equal(resolveMaxPages({ max_pages: 2.5 }), DEFAULT_MAX_PAGES);
  assert.equal(resolveMaxPages(null), DEFAULT_MAX_PAGES);
});

test('fetchItjobbank: a probe budget walks at most that many pages, marks nothing, and propagates errors', async () => {
  let n = 0;
  const out = await fetchItjobbank(SEARCH, {
    maxPages: 1,
    sleep: NO_SLEEP,
    fetchImpl: async () => { n++; return respond(page(25)); },
  });
  assert.equal(n, 1);
  assert.equal(out.length, 25);
  assert.equal(out.truncated, undefined);

  class FakeSentinel extends Error {}
  const sentinel = Object.assign(new FakeSentinel('budget'), { status: 404 }); // not retryable
  let k = 0;
  await assert.rejects(
    () => fetchItjobbank(SEARCH, {
      maxPages: 2,
      sleep: NO_SLEEP,
      fetchImpl: async () => { k++; if (k === 2) throw sentinel; return respond(page(25)); },
    }),
    (err) => err === sentinel,
  );
});

test('fetchItjobbank: a broken or failed later page keeps the pages read and marks fetch-error; first page throws', async () => {
  {
    const broken = page(25, 25).replace(/<\/channel>[\s\S]*$/, '');
    const { result: jobs, lines } = await withWarnings(async () => {
      let n = 0;
      return fetchItjobbank(SEARCH, {
        fetchImpl: async () => respond(++n === 1 ? page(25) : broken),
        company: { name: 'it-jobbank' },
        sleep: NO_SLEEP,
      });
    });
    assert.equal(jobs.length, 25);
    assert.equal(jobs.truncated.reason, 'fetch-error');
    assert.ok(lines.some((l) => l.includes('kept')), lines.join('\n'));
  }
  {
    const { result: jobs } = await withWarnings(async () => {
      let n = 0;
      return fetchItjobbank(SEARCH, {
        fetchImpl: async () => { n++; if (n === 2) throw httpError(404); return respond(page(25)); },
        company: { name: 'it-jobbank' },
        sleep: NO_SLEEP,
      });
    });
    assert.equal(jobs.length, 25);
    assert.equal(jobs.truncated.reason, 'fetch-error');
  }
  await assert.rejects(
    () => fetchItjobbank(SEARCH, { fetchImpl: async () => respond('<html>Fejl</html>'), company: {} }),
    /expected an RSS <channel>/,
  );
  const notFound = httpError(404);
  await assert.rejects(
    () => fetchItjobbank(SEARCH, { fetchImpl: async () => { throw notFound; }, company: {} }),
    (err) => err === notFound,
  );
});

test('fetchItjobbank: refuses an unusable careers_url before any request; a pre-aborted signal fails loud', async () => {
  for (const careersUrl of ['https://evil.example.com/jobsoegning?q=x', 'https://www.it-jobbank.dk/jobsoegning/storkoebenhavn?q=x', undefined]) {
    let n = 0;
    await assert.rejects(
      () => fetchItjobbank(careersUrl, { fetchImpl: async () => { n++; return respond(page(1)); }, company: { name: 'bad' }, sleep: NO_SLEEP }),
      /itjobbank:/,
    );
    assert.equal(n, 0, `no request may be made for ${careersUrl}`);
  }

  const controller = new AbortController();
  controller.abort();
  let fetched = false;
  await assert.rejects(
    () => fetchItjobbank(SEARCH, { fetchImpl: async () => { fetched = true; return respond(page(1)); }, signal: controller.signal }),
    /abort/i,
  );
  assert.equal(fetched, false);
});

test('fetchItjobbank: duplicate URLs fold to one row; a bad date stays empty; remote comes from title or area; null company scans', async () => {
  const calls = [];
  const pages = [page(25, 0), page(25, 0), page(5, 25)];
  const jobs = await fetchItjobbank(SEARCH, {
    fetchImpl: async () => {
      const i = calls.length;
      calls.push(i);
      return respond(pages[i]);
    },
    company: null,
    sleep: NO_SLEEP,
  });
  assert.equal(calls.length, 3);
  assert.equal(jobs.length, 30);
  assert.equal(new Set(jobs.map((j) => j.url)).size, 30);
  assert.equal(boardTruncation(jobs), null);

  const remoteTitleLink = 'https://www.it-jobbank.dk/vis-job/h400';
  const remoteAreaLink = 'https://www.it-jobbank.dk/vis-job/h401';
  const body = feed([
    item({
      title: 'Remote Engineer, Acme',
      link: remoteTitleLink,
      pubDate: 'not a date',
      description: card({ href: remoteTitleLink, title: 'Remote Engineer', area: 'Aarhus', company: 'Acme' }),
    }),
    item({
      title: 'Backend Engineer, Acme',
      link: remoteAreaLink,
      description: card({ href: remoteAreaLink, title: 'Backend Engineer', area: 'København og mulighed for hjemmearbejde', company: 'Acme' }),
    }),
  ]);
  const rows = await fetchItjobbank(SEARCH, { fetchImpl: async () => respond(body), company: {} });
  assert.equal(rows.length, 2);
  assert.equal(rows[0].date, '');
  assert.equal(rows[0].isRemote, true);
  assert.equal(rows[0].workplaceType, 'Remote');
  assert.equal(rows[1].isRemote, true);
  assert.equal(rows[1].workplaceType, 'Remote');
  assert.equal(rows[1].location, 'København og mulighed for hjemmearbejde');
});

test('fetchItjobbank: parse counts (collected, noEmployer, unrecognised) drop their rows', async () => {
  const body = feed([
    item({ title: 'Own, Acme', link: 'https://www.it-jobbank.dk/vis-job/h1', description: card({ href: 'https://www.it-jobbank.dk/vis-job/h1', title: 'Own', area: 'Aarhus', company: 'Acme' }) }),
    item({ title: 'Collected, BigCo', link: 'https://www.it-jobbank.dk/vis-job/r2', description: card({ tid: 'r9', href: 'https://www.it-jobbank.dk/vis-job/r2', title: 'Collected', area: 'Aarhus' }) }),
    item({ title: 'No Employer', link: 'https://www.it-jobbank.dk/vis-job/h3', description: card({ href: 'https://www.it-jobbank.dk/vis-job/h3', title: 'No Employer', area: 'Aarhus' }) }),
  ]);
  const out = await fetchItjobbank(SEARCH, {
    sleep: NO_SLEEP,
    fetchImpl: async () => respond(body),
    company: { name: 'mixed' },
  });
  assert.equal(out.length, 1);
  assert.equal(out[0].title, 'Own');
  assert.equal(out[0].company, 'Acme');
  // the parent's providerStats block has no web-ui consumer
  assert.equal(out.providerStats, undefined);
  assert.equal(Object.keys(out).includes('providerStats'), false);
});
