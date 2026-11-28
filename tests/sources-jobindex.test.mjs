// tests/sources-jobindex.test.mjs — Jobindex (Denmark) source contract
// (CAR-315, parent career-ops #7768).
//
// The board is read through the RSS twin of a Jobindex search
// (`/jobsoegning.rss`), one page per search page. Only the ads PLACED on
// Jobindex (`class="PaidJob"` cards) are this source's own listings; postings
// Jobindex collects elsewhere (`class="jix_robotjob"`) are left out and counted.
//
// Fixtures mirror the shape measured on the live feed (2026-11-23); names are
// fictional. CI-isolated: the page fetch is injected via fetchImpl, no network,
// no parent-layout dependency.
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  meta,
  buildFeedUrl,
  parseJobindexFeed,
  resolveMaxPages,
  fetchJobindex,
} from '../server/lib/sources/jobindex.mjs';
import { jobindexAdapter } from '../server/lib/portals/adapters/jobindex.mjs';
import { boardTruncation } from '../server/lib/board-truncation.mjs';

const SEARCH = 'https://www.jobindex.dk/jobsoegning?q=python';
const NO_SLEEP = async () => {};

// ── fixtures ────────────────────────────────────────────────────────────────

const escapeForXml = (html) => html
  .replace(/&/g, '&#x26;')
  .replace(/</g, '&#x3C;')
  .replace(/>/g, '&#x3E;')
  .replace(/"/g, '&#x22;');

/** One feed card, entity-escaped inside <description> as in the real feed. */
function card({ paid = true, href, title, area, alt }) {
  const html = paid
    ? '<div class="jobsearch-result"><div class="PaidJob"><div class="PaidJob-inner">'
      + (alt ? `<A HREF="${href}"><img src="https://www.jobindex.dk/img/logo/x.jpg" ALIGN="right" ALT="${alt}"></a>` : '')
      + `<h4><A HREF="${href}" rel="noopener" target="_blank">${title}</a></h4>`
      + `<div class="jobad-element-area"><span class="jix_robotjob--area">${area}</span></div>`
      + '<p>Short teaser.</p></div></div></div>'
    : '<div class="jobsearch-result"><div class="jix_robotjob" data-jobad-tid="r1"><div class="jix_robotjob-inner">'
      + `<h4><A HREF="${href}" rel="noopener" target="_blank">\n    ${title}\n</a></h4>`
      + `<div class="jobad-element-area"><span class="jix_robotjob--area">${area}</span></div>`
      + '<p>Short teaser.</p></div></div></div>';
  return escapeForXml(html);
}

function item({ title, link, pubDate = 'Mon, 23 Nov 2026 00:00:00 +0100', description = '' }) {
  return `<item>\n<title>${title}</title>\n<link>${link}</link>\n<description>\n${description}\n</description>\n`
    + `<guid>${link}</guid>\n<pubDate>${pubDate}</pubDate>\n</item>\n`;
}

function feed(items) {
  return '<?xml version="1.0" encoding="ISO-8859-1"?>\n<rss version="2.0">\n<channel>\n'
    + '<title>Jobindex - Ledige job</title>\n<link>https://www.jobindex.dk/jobsoegning?q=x</link>\n<language>da</language>\n'
    + `${items.join('')}</channel>\n</rss>\n`;
}

/** n distinct own-ad items, for pagination tests. */
function page(n, offset = 0) {
  const items = [];
  for (let i = 0; i < n; i++) {
    const id = offset + i;
    const link = `https://www.jobindex.dk/vis-job/r${id}`;
    items.push(item({
      title: `Engineer ${id}, Acme`,
      link,
      description: card({ href: link, title: `Engineer ${id}`, area: 'Aarhus', alt: 'Acme' }),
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

test('jobindex: meta exports the auto-discovery contract', () => {
  assert.deepEqual(meta, { value: 'jobindex', label: 'Jobindex', region: 'en' });
});

test('jobindex adapter: an explicit provider pin or a pinned-host search URL matches; buildEndpoint is a string or null', () => {
  assert.equal(jobindexAdapter.id, 'jobindex');
  assert.equal(jobindexAdapter.label, 'Jobindex');
  assert.equal(jobindexAdapter.matches({ provider: 'jobindex' }), true);
  assert.equal(jobindexAdapter.matches({ careers_url: SEARCH }), true);
  assert.equal(jobindexAdapter.matches({ api: 'https://jobindex.dk/' }), true);
  assert.equal(jobindexAdapter.matches({ careers_url: 'https://www.jobindex.dk/jobsoegning/it/storkoebenhavn' }), true);
  assert.equal(jobindexAdapter.matches({ careers_url: 'http://www.jobindex.dk/jobsoegning' }), false);
  assert.equal(jobindexAdapter.matches({ careers_url: 'https://evil-jobindex.dk/jobsoegning' }), false);
  assert.equal(jobindexAdapter.matches({ careers_url: 'https://www.jobindex.dk.example.com/jobsoegning' }), false);
  assert.equal(jobindexAdapter.matches({ careers_url: 'not a url' }), false);
  assert.equal(jobindexAdapter.matches({}), false);
  assert.equal(jobindexAdapter.matches(null), false);
  assert.equal(jobindexAdapter.matches('x'), false);
  assert.equal(jobindexAdapter.buildEndpoint({ careers_url: SEARCH }), SEARCH);
  assert.equal(jobindexAdapter.buildEndpoint({ provider: 'jobindex', careers_url: 'https://jobindex.dk' }), 'https://jobindex.dk/');
  for (const entry of [null, {}, { careers_url: 'http://www.jobindex.dk/jobsoegning' }, { careers_url: 42 }, { careers_url: 'not a url' }]) {
    assert.equal(jobindexAdapter.buildEndpoint(entry), null);
  }
});

// ── buildFeedUrl ────────────────────────────────────────────────────────────

test('buildFeedUrl: keeps the search query, drops page, targets the RSS twin, refuses unusable URLs', () => {
  const u1 = new URL(buildFeedUrl('https://www.jobindex.dk/jobsoegning?q=python&geoareaid=15182&page=7', 1));
  assert.equal(u1.origin + u1.pathname, 'https://www.jobindex.dk/jobsoegning.rss');
  assert.equal(u1.searchParams.get('q'), 'python');
  assert.equal(u1.searchParams.get('geoareaid'), '15182');
  assert.equal(u1.searchParams.has('page'), false);
  assert.equal(new URL(buildFeedUrl('https://jobindex.dk/jobsoegning.rss?q=a', 3)).searchParams.get('page'), '3');
  // the bare host reads the whole board
  assert.equal(buildFeedUrl('https://jobindex.dk/', 1), 'https://www.jobindex.dk/jobsoegning.rss');
  assert.equal(buildFeedUrl('https://www.jobindex.dk/jobsoegning', 1), 'https://www.jobindex.dk/jobsoegning.rss');
  // a path-style search has no RSS twin
  assert.throws(() => buildFeedUrl('https://www.jobindex.dk/jobsoegning/it/storkoebenhavn?q=python', 1), /has no RSS feed/);
  for (const bad of ['http://www.jobindex.dk/jobsoegning', 'https://evil.example.com/jobsoegning', 'not a url', '', undefined, 42]) {
    assert.throws(() => buildFeedUrl(bad, 1), /jobindex:/);
  }
});

// ── parseJobindexFeed ───────────────────────────────────────────────────────

const sample = feed([
  item({
    title: 'Senior R&#x26;D Engineer &#x2013; Data &#x26; Risk, ExampleCo, Example Group A/S',
    link: 'https://www.jobindex.dk/vis-job/h100',
    description: card({ href: 'https://www.jobindex.dk/vis-job/h100', title: 'Senior R&amp;D Engineer &ndash; Data &amp; Risk', area: 'K&oslash;benhavn K', alt: 'Example Brand' }),
  }),
  item({
    title: 'AI-udvikler /&#x200B; AI Engineer, Acme',
    link: 'https://www.jobindex.dk/vis-job/h101',
    description: card({ href: 'https://www.jobindex.dk/vis-job/h101', title: 'AI-udvikler /&#x200B; AI Engineer', area: 'Aarhus N', alt: 'Acme' }),
  }),
  item({
    title: 'Postdoc in Example Studies',
    link: 'https://www.jobindex.dk/vis-job/h102',
    pubDate: 'not a date',
    description: card({ href: 'https://www.jobindex.dk/vis-job/h102', title: 'Postdoc in Example Studies', area: 'Odense', alt: 'Example University' }),
  }),
  item({
    title: 'No Employer Named',
    link: 'https://www.jobindex.dk/vis-job/h105',
    description: card({ href: 'https://www.jobindex.dk/vis-job/h105', title: 'No Employer Named', area: 'Odense' }),
  }),
  item({
    title: 'Collected Role, ExampleCo',
    link: 'https://www.jobindex.dk/vis-job/r104',
    description: card({ paid: false, href: 'https://www.jobindex.dk/vis-job/r104', title: 'Collected Role', area: 'Odense' }),
  }),
  item({
    title: 'Data Analyst',
    link: 'https://www.jobindex.dk/vis-job/h103',
    description: card({ href: 'https://www.jobindex.dk/vis-job/h103', title: 'Data Analyst', area: 'Aalborg', alt: 'BigCo' }),
  }),
  item({ title: 'No link, Acme', link: '', description: card({ href: '', title: 'No link', area: 'x' }) }),
  item({ title: 'Off-host, Acme', link: 'https://evil.example.com/vis-job/h9', description: card({ href: '', title: 'Off-host', area: 'x' }) }),
]);

test('parseJobindexFeed: keeps own ads, drops collected / employer-less / unreadable cards and counts them', () => {
  const { jobs, rawCount, collected, noEmployer, unrecognised } = parseJobindexFeed(sample);
  assert.equal(rawCount, 8);
  assert.equal(jobs.length, 4);
  assert.equal(collected, 1);
  assert.equal(noEmployer, 1);
  assert.equal(unrecognised, 2);
  assert.equal(jobs.some((j) => j.url.endsWith('/h105')), false);
  assert.equal(jobs.some((j) => j.url.endsWith('/r104')), false);

  const [a, b, c, d] = jobs;
  // card title decoded before use; employer from the feed title, commas included
  assert.equal(a.title, 'Senior R&D Engineer – Data & Risk');
  assert.equal(a.company, 'ExampleCo, Example Group A/S');
  assert.equal(a.location, 'København K');
  // zero-width space dropped
  assert.equal(b.title, 'AI-udvikler / AI Engineer');
  assert.equal(b.company, 'Acme');
  // employer from the logo ALT, unparseable date skipped
  assert.equal(c.company, 'Example University');
  assert.equal(c.title, 'Postdoc in Example Studies');
  assert.equal(c.location, 'Odense');
  assert.equal('postedAt' in c, false);
  assert.equal(d.company, 'BigCo');
  // postedAt from pubDate; the teaser is never passed off as a description
  assert.equal(a.postedAt, Date.parse('Mon, 23 Nov 2026 00:00:00 +0100'));
  assert.equal('description' in a, false);
});

test('parseJobindexFeed: an empty channel is no jobs; a non-RSS body, or items none of which parses, throws', () => {
  const empty = parseJobindexFeed(feed([]));
  assert.equal(empty.jobs.length, 0);
  assert.equal(empty.rawCount, 0);

  for (const [label, body] of [['an HTML page', '<html><body>Fejl</body></html>'], ['an empty body', ''], ['JSON', '{"jobs":[]}']]) {
    assert.throws(() => parseJobindexFeed(body), /expected an RSS <channel>/, label);
  }
  assert.throws(
    () => parseJobindexFeed(feed([item({ title: 'x', link: 'https://evil.example.com/a' })])),
    /none recognised/,
  );
});

test('parseJobindexFeed: a page of only collected postings, or only employer-less ads, is no jobs without throwing', () => {
  const onlyCollected = parseJobindexFeed(feed([item({
    title: 'Collected Role, ExampleCo',
    link: 'https://www.jobindex.dk/vis-job/r105',
    description: card({ paid: false, href: 'https://www.jobindex.dk/vis-job/r105', title: 'Collected Role', area: 'Vejle' }),
  })]));
  assert.equal(onlyCollected.jobs.length, 0);
  assert.equal(onlyCollected.collected, 1);

  const onlyNoEmployer = parseJobindexFeed(feed([item({
    title: 'No Employer Named',
    link: 'https://www.jobindex.dk/vis-job/h106',
    description: card({ href: 'https://www.jobindex.dk/vis-job/h106', title: 'No Employer Named', area: 'Vejle' }),
  })]));
  assert.equal(onlyNoEmployer.jobs.length, 0);
  assert.equal(onlyNoEmployer.noEmployer, 1);
  assert.equal(onlyNoEmployer.unrecognised, 0);
});

test('parseJobindexFeed: a cut page throws instead of reading as a shorter complete one', () => {
  const whole = page(3);
  for (const [label, body] of [
    ['a page with no </channel>', whole.slice(0, whole.indexOf('</channel>'))],
    ['a page cut inside an item', whole.slice(0, whole.lastIndexOf('</item>')) + '</channel>\n</rss>\n'],
  ]) {
    assert.throws(() => parseJobindexFeed(body), /expected an RSS <channel>|malformed or cut short/, label);
  }
});

test('parseJobindexFeed: <item> inside a comment or CDATA is text, not an item', () => {
  const link = 'https://www.jobindex.dk/vis-job/h7';
  const body = feed([
    '<!-- <item> -->\n',
    item({ title: 'XML Developer, Acme', link, description: card({ href: link, title: 'XML Developer', area: 'Odense', alt: 'Acme' }) })
      .replace('<title>XML Developer, Acme</title>', '<title><![CDATA[XML Developer, Acme]]></title><category><![CDATA[<item>]]></category>'),
  ]);
  const out = parseJobindexFeed(body);
  assert.equal(out.rawCount, 1);
  assert.equal(out.jobs.length, 1);
  assert.equal(out.jobs[0].title, 'XML Developer');
});

test('parseJobindexFeed: no <h4> falls back to the feed title, no title at all is unrecognised, no pubDate is no date', () => {
  // A card without <h4>: the feed title is the role, the logo ALT the employer.
  const bareCard = escapeForXml(
    '<div class="PaidJob"><img src="https://www.jobindex.dk/img/logo/x.jpg" ALT="NoH4Co">'
    + '<div class="jobad-element-area"><span class="jix_robotjob--area">Odense</span></div></div>',
  );
  const noH4 = feed([item({ title: 'Feed Title Role, NoH4Co', link: 'https://www.jobindex.dk/vis-job/h300', description: bareCard })]);
  const out = parseJobindexFeed(noH4);
  assert.equal(out.jobs.length, 1);
  assert.equal(out.jobs[0].title, 'Feed Title Role, NoH4Co');
  assert.equal(out.jobs[0].company, 'NoH4Co');

  // Neither a card title nor a feed title: nothing to file.
  const titleless = feed([
    '<item>\n<title></title>\n<link>https://www.jobindex.dk/vis-job/h301</link>\n<description>'
    + bareCard + '</description>\n</item>\n',
    item({ title: 'Kept Role, Acme', link: 'https://www.jobindex.dk/vis-job/h302', description: card({ href: 'https://www.jobindex.dk/vis-job/h302', title: 'Kept Role', area: 'Aarhus', alt: 'Acme' }) }),
  ]);
  const mixed = parseJobindexFeed(titleless);
  assert.equal(mixed.rawCount, 2);
  assert.equal(mixed.jobs.length, 1);
  assert.equal(mixed.unrecognised, 1);

  // No <pubDate> tag at all: postedAt stays off the row.
  const undated = feed([
    '<item>\n<title>Undated Role, Acme</title>\n<link>https://www.jobindex.dk/vis-job/h303</link>\n<description>'
    + card({ href: 'https://www.jobindex.dk/vis-job/h303', title: 'Undated Role', area: 'Aarhus', alt: 'Acme' })
    + '</description>\n</item>\n',
  ]);
  const [undatedRow] = parseJobindexFeed(undated).jobs;
  assert.equal(undatedRow.title, 'Undated Role');
  assert.equal('postedAt' in undatedRow, false);

  // A null body is a wrong shape like any other, not a silent empty board.
  assert.throws(() => parseJobindexFeed(null), /expected an RSS <channel>/);
});

// ── fetch ───────────────────────────────────────────────────────────────────

test('fetchJobindex: walks pages to a short page, redirect:error on every request, query + page in the URLs', async () => {
  const calls = [];
  const pages = [page(20, 0), page(20, 20), page(5, 40)];
  const jobs = await fetchJobindex(SEARCH, {
    fetchImpl: async (url, opts) => { calls.push({ url, opts }); return respond(pages[calls.length - 1]); },
    company: { name: 'Jobindex test' },
    sleep: NO_SLEEP,
  });
  assert.equal(jobs.length, 45);
  assert.equal(calls.length, 3);
  assert.equal(boardTruncation(jobs), null);
  assert.ok(calls.every((c) => c.opts && c.opts.redirect === 'error'));
  assert.equal(new URL(calls[0].url).searchParams.get('q'), 'python');
  assert.equal(new URL(calls[2].url).searchParams.get('page'), '3');
  assert.equal(jobs[0].source, 'jobindex');
  assert.equal(jobs[0].id, `jobindex-${jobs[0].url}`);
  assert.equal(jobs[0].company, 'Acme');
  assert.equal(jobs[0].salary, '');
  assert.equal(jobs[0].relocates, false);
  assert.equal(jobs[0].date, '2026-11-22'); // the calendar day only (00:00 +0100 = 23:00Z the day before)
});

test('fetchJobindex: the page ceiling truncates a full board — warns and marks page-cap; resolveMaxPages caps', async () => {
  const { result: jobs, lines } = await withWarnings(async () => {
    let n = 0;
    return fetchJobindex(SEARCH, {
      fetchImpl: async () => respond(page(20, 20 * n++)),
      company: { name: 'Jobindex' },
      sleep: NO_SLEEP,
    });
  });
  assert.equal(jobs.length, 500);
  assert.deepEqual(jobs.truncated, { fetched: 500, reason: 'page-cap' });
  assert.ok(lines.some((l) => l.includes('raise max_pages')), lines.join('\n'));

  const { result: twoPages } = await withWarnings(async () => {
    let n = 0;
    return fetchJobindex(SEARCH, {
      fetchImpl: async () => respond(page(20, 20 * n++)),
      company: { name: 'Jobindex', max_pages: 2 },
      sleep: NO_SLEEP,
    });
  });
  assert.equal(twoPages.length, 40);
  assert.equal(twoPages.truncated.reason, 'page-cap');

  assert.equal(resolveMaxPages({}), 25);
  assert.equal(resolveMaxPages({ max_pages: 3 }), 3);
  assert.equal(resolveMaxPages({ max_pages: 9999 }), 250);
  assert.equal(resolveMaxPages({ max_pages: -1 }), 25);
});

test('fetchJobindex: a broken or failed later page keeps the pages read and marks fetch-error; the first page failing throws', async () => {
  // a broken later page (cut inside an item) is handled like a failed one
  {
    const broken = page(20, 20).replace(/<\/channel>[\s\S]*$/, '');
    const { result: jobs, lines } = await withWarnings(async () => {
      let n = 0;
      return fetchJobindex(SEARCH, {
        fetchImpl: async () => respond(++n === 1 ? page(20) : broken),
        company: { name: 'Jobindex' },
        sleep: NO_SLEEP,
      });
    });
    assert.equal(jobs.length, 20);
    assert.equal(jobs.truncated.reason, 'fetch-error');
    assert.ok(lines.some((l) => l.includes('kept')), lines.join('\n'));
  }

  // a failed later page keeps page 1, without the max_pages advice
  {
    const { result: jobs } = await withWarnings(async () => {
      let n = 0;
      return fetchJobindex(SEARCH, {
        fetchImpl: async () => { n++; if (n === 2) throw httpError(404); return respond(page(20)); },
        company: { name: 'Jobindex' },
        sleep: NO_SLEEP,
      });
    });
    assert.equal(jobs.length, 20);
    assert.equal(jobs.truncated.reason, 'fetch-error');
  }

  // a broken first page throws
  await assert.rejects(
    () => fetchJobindex(SEARCH, { fetchImpl: async () => respond('<html>Fejl</html>'), company: {} }),
    /expected an RSS <channel>/,
  );
  // a failed first page propagates the transport error unwrapped
  const notFound = httpError(404);
  await assert.rejects(
    () => fetchJobindex(SEARCH, { fetchImpl: async () => { throw notFound; }, company: {} }),
    (err) => err === notFound,
  );
});

test('fetchJobindex: refuses an unusable careers_url before any request', async () => {
  for (const careersUrl of ['https://evil.example.com/jobsoegning?q=x', 'https://www.jobindex.dk/jobsoegning/it?q=x', undefined]) {
    let n = 0;
    await assert.rejects(
      () => fetchJobindex(careersUrl, { fetchImpl: async () => { n++; return respond(page(1)); }, company: { name: 'bad' }, sleep: NO_SLEEP }),
      /jobindex:/,
    );
    assert.equal(n, 0, `no request may be made for ${careersUrl}`);
  }
});

test('fetchJobindex: the free-text area feeds isRemote/workplaceType; a Danish remote note is recognised', async () => {
  const link = 'https://www.jobindex.dk/vis-job/h200';
  const body = feed([item({
    title: 'Backend Engineer, Acme',
    link,
    description: card({ href: link, title: 'Backend Engineer', area: 'København og mulighed for hjemmearbejde', alt: 'Acme' }),
  })]);
  // No sleep override: one page needs no pause, and the default seam still works.
  const jobs = await fetchJobindex(SEARCH, {
    fetchImpl: async () => respond(body),
    company: {},
  });
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].isRemote, true);
  assert.equal(jobs[0].workplaceType, 'Remote');
  assert.equal(jobs[0].location, 'København og mulighed for hjemmearbejde');

  // An on-site area keeps the unknown workplaceType (the feed states none).
  const onSite = feed([item({
    title: 'Office Manager, Acme',
    link: 'https://www.jobindex.dk/vis-job/h201',
    description: card({ href: 'https://www.jobindex.dk/vis-job/h201', title: 'Office Manager', area: 'Aarhus C', alt: 'Acme' }),
  })]);
  const rows = await fetchJobindex(SEARCH, { fetchImpl: async () => respond(onSite), company: {} });
  assert.equal(rows[0].isRemote, false);
  assert.equal(rows[0].workplaceType, '');
});

test('fetchJobindex: duplicate URLs across pages fold to one row; a bad pubDate keeps the row undated; a remote title marks it; a null company entry still scans', async () => {
  // Page 1 and page 2 repeat the same 20 URLs, page 3 adds 5 new ones: the
  // walk keeps every posting once (dedup by posting URL) and ends on the short page.
  const calls = [];
  const pages = [page(20, 0), page(20, 0), page(5, 20)];
  const jobs = await fetchJobindex(SEARCH, {
    fetchImpl: async () => {
      const i = calls.length;
      calls.push(i);
      return respond(pages[i]);
    },
    company: null,
    sleep: NO_SLEEP,
  });
  assert.equal(calls.length, 3);
  assert.equal(jobs.length, 25);
  assert.equal(new Set(jobs.map((j) => j.url)).size, 25);
  assert.equal(boardTruncation(jobs), null);

  const link = 'https://www.jobindex.dk/vis-job/h400';
  const body = feed([
    item({
      title: 'Remote Engineer, Acme',
      link,
      pubDate: 'not a date',
      description: card({ href: link, title: 'Remote Engineer', area: 'Aarhus', alt: 'Acme' }),
    }),
  ]);
  const [row] = await fetchJobindex(SEARCH, { fetchImpl: async () => respond(body), company: {} });
  assert.equal(row.date, ''); // an unparseable pubDate is not invented
  assert.equal(row.isRemote, true); // the title can carry the work model
  assert.equal(row.workplaceType, 'Remote');
});

test('fetchJobindex: a pre-aborted signal fails loud before any request', async () => {
  const controller = new AbortController();
  controller.abort();
  let fetched = false;
  await assert.rejects(
    () => fetchJobindex(SEARCH, { fetchImpl: async () => { fetched = true; return respond(page(1)); }, signal: controller.signal }),
    /abort/i,
  );
  assert.equal(fetched, false);
});
