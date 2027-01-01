/**
 * Google source (v1.253.0 parent parity + #7320) — CI-isolated suite.
 * Ported from the parent's google provider behavior: the card parse (anchor
 * ids/slugs, h3 → aria-label → slug title fallbacks, employer | locations
 * line with "+N more" dropped), html-entity decoding through the shared
 * helper, the query/location config defaults, the URLSearchParams query URL
 * (sort_by=date), the id-dedup across queries with the card employer winning
 * over the entry name, recall-first per-query failure (one failed query is
 * skipped, only an all-queries failure throws), and the host assert. No
 * network — parseResultsPage is pure; fetchGoogle runs on a fake fetchImpl.
 *
 * The #7320 cases cover the link-based walk: every anchor shape the link
 * counter counts is parseable, novelty and "short page" are judged by the
 * posting LINKS a page carries (not the parsed cards), a card with no title
 * anywhere is left out, a slug-less link keeps a working URL, an unparsable
 * later page and unread postings mark the result partial, and the opt-in
 * `google: { full_board: true }` mode walks one unqueried listing with its
 * own page budget (default 200, cap 300).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseResultsPage,
  parseGoogleConfig,
  buildQueryUrl,
  assertGoogleUrl,
  fetchGoogle,
  resolveMaxPages,
  postingLinkIds,
  countPostingLinks,
  BASE,
  DEFAULT_QUERIES,
  DEFAULT_LOCATION,
  ALLOWED_HOST,
  PAGE_SIZE,
  DEFAULT_MAX_PAGES,
  MAX_PAGES_CAP,
  FULL_BOARD_DEFAULT_MAX_PAGES,
  FULL_BOARD_MAX_PAGES_CAP,
} from '../server/lib/sources/google.mjs';
import { googleAdapter } from '../server/lib/portals/adapters/google.mjs';

/** Never sleep in tests; the real seam paces between page requests. */
const noSleep = async () => {};

/** One results card: markup (h3 + employer line) followed by its closing anchor. */
const card = ({ id, slug, title, aria, employerLine }) => {
  const href = `jobs/results/${id}-${slug}`;
  const ariaAttr = aria === undefined ? ` aria-label="Learn more about ${title}"` : aria ? ` aria-label="Learn more about ${aria}"` : '';
  return `${employerLine ? `<p class="l103df">${employerLine}</p>` : ''}${
    title ? `<h3>${title}</h3>` : ''
  }<a href="${href}"${ariaAttr}>View</a>`;
};
const page = (cards, extra = '') => `<!doctype html><html><body>${cards.join('')}${extra}</body></html>`;

test('google: parseResultsPage — h3 title, employer line, "+N more" is not a place', () => {
  const cards = parseResultsPage(page([
    card({
      id: '1234567', slug: 'business-strategy-google',
      title: 'Business Strategy Intern, Summer 2026',
      employerLine: 'Google | Mountain View, CA, USA; +2 more',
    }),
  ]));
  assert.equal(cards.length, 1);
  assert.equal(cards[0].id, '1234567');
  assert.equal(cards[0].slug, 'business-strategy-google');
  assert.equal(cards[0].title, 'Business Strategy Intern, Summer 2026');
  assert.equal(cards[0].employer, 'Google');
  assert.deepEqual(cards[0].locations, ['Mountain View, CA, USA']);
});

test('google: parseResultsPage — title falls back to aria-label, then the slug', () => {
  const [ariaOnly] = parseResultsPage(page([
    card({ id: '1', slug: 'data-ops', title: '', aria: 'Data Ops Manager', employerLine: '' }),
  ]));
  assert.equal(ariaOnly.title, 'Data Ops Manager');
  const [slugOnly] = parseResultsPage(page([
    card({ id: '2', slug: 'youtube-partners-strategy', title: '', aria: '', employerLine: '' }),
  ]));
  assert.equal(slugOnly.title, 'Youtube Partners Strategy');
});

test('google: parseResultsPage — a card without the employer line keeps the entry as company', () => {
  const [noLine] = parseResultsPage(page([
    card({ id: '3', slug: 'some-role', title: 'Some Role' }),
  ]));
  assert.equal(noLine.employer, '');
  assert.deepEqual(noLine.locations, []);
});

test('google: parseResultsPage — card text decodes through the shared html-to-text helper', () => {
  const [decoded] = parseResultsPage(page([
    card({
      id: '4', slug: 'comms', title: 'Comms &amp; Public Affairs',
      employerLine: 'YouTube &amp; Creators | London, UK; Manchester, UK',
    }),
  ]));
  assert.equal(decoded.title, 'Comms & Public Affairs');
  assert.equal(decoded.employer, 'YouTube & Creators');
  assert.deepEqual(decoded.locations, ['London, UK', 'Manchester, UK']);
});

test('google: parseResultsPage — an empty page parses to no cards', () => {
  assert.deepEqual(parseResultsPage('<html><body>nothing here</body></html>'), []);
});

test('google: parseGoogleConfig — defaults when the block is missing, junk queries dropped, full_board opt-in', () => {
  assert.deepEqual(parseGoogleConfig({}), { queries: [...DEFAULT_QUERIES], location: DEFAULT_LOCATION, fullBoard: false });
  assert.deepEqual(parseGoogleConfig(null), { queries: [...DEFAULT_QUERIES], location: DEFAULT_LOCATION, fullBoard: false });
  assert.deepEqual(
    parseGoogleConfig({ google: { queries: ['  tax law ', '', 42, 'policy'], location: ' India ' } }),
    { queries: ['tax law', 'policy'], location: 'India', fullBoard: false },
  );
  assert.deepEqual(
    parseGoogleConfig({ google: { queries: [] } }),
    { queries: [...DEFAULT_QUERIES], location: DEFAULT_LOCATION, fullBoard: false },
    'an empty query list falls back to the defaults');
  assert.equal(parseGoogleConfig({ google: { full_board: true } }).fullBoard, true, 'full_board opts in');
  assert.equal(parseGoogleConfig({ google: { full_board: 'yes' } }).fullBoard, false, 'only the boolean true opts in');
});

test('google: buildQueryUrl — URLSearchParams encoding, sort_by=date, fixed BASE', () => {
  assert.equal(
    buildQueryUrl('business strategy', 'United States'),
    `${BASE}?q=business+strategy&location=United+States&sort_by=date`);
  // URLSearchParams never throws on a malformed string.
  assert.ok(buildQueryUrl('a&b=c?d', 'X%Y').startsWith(`${BASE}?`));
});

test('google: assertGoogleUrl — HTTPS on the results host only, default port only', () => {
  assert.equal(assertGoogleUrl(BASE), BASE);
  assert.throws(() => assertGoogleUrl('http://www.google.com/about/careers'), /must use HTTPS/);
  assert.throws(() => assertGoogleUrl('https://www.google.com:8443/about/careers'), /non-default port/);
  assert.throws(() => assertGoogleUrl('https://evil.example/jobs/results/'), /untrusted hostname/);
  assert.throws(() => assertGoogleUrl('not a url'), /invalid URL/);
  assert.equal(ALLOWED_HOST, 'www.google.com');
});

test('google: resolveMaxPages — default 10, entry opt-in clamped to the 50-page cap', () => {
  assert.equal(resolveMaxPages({}), DEFAULT_MAX_PAGES);
  assert.equal(resolveMaxPages(null), DEFAULT_MAX_PAGES);
  assert.equal(resolveMaxPages({ max_pages: 3 }), 3);
  assert.equal(resolveMaxPages({ max_pages: 1000 }), MAX_PAGES_CAP, 'a max_pages override is clamped to the hard ceiling');
  assert.equal(resolveMaxPages({ max_pages: 0 }), DEFAULT_MAX_PAGES);
  assert.equal(resolveMaxPages({ max_pages: '5' }), DEFAULT_MAX_PAGES, 'a non-integer is the default, never a crash');
  assert.equal(MAX_PAGES_CAP, 50);
});

test('google: buildQueryUrl — page 1 omits the param, later pages carry it', () => {
  assert.equal(
    buildQueryUrl('business strategy', 'United States', 1),
    `${BASE}?q=business+strategy&location=United+States&sort_by=date`,
    'the first page is the param-less URL the robots note historically served');
  assert.equal(
    buildQueryUrl('business strategy', 'United States', 2),
    `${BASE}?q=business+strategy&location=United+States&sort_by=date&page=2`);
});

test('google: fetchGoogle — dedupes by id across queries; the card employer wins over the entry', async () => {
  const shared = card({
    id: '42', slug: 'shared-role', title: 'Shared Role',
    employerLine: 'DeepMind | London, UK',
  });
  const googleOnly = card({ id: '7', slug: 'g-role', title: 'Google Only Role', employerLine: '' });
  const calls = [];
  const fetchImpl = async (url) => {
    calls.push(url);
    return {
      ok: true, status: 200,
      text: async () => (calls.length === 1 ? page([shared, googleOnly]) : page([shared])),
    };
  };
  const jobs = await fetchGoogle(BASE, {
    fetchImpl,
    sleep: noSleep,
    company: { name: 'Google', provider: 'google', google: { queries: ['strategy', 'ops'] } },
  });
  assert.equal(calls.length, 2, 'one request per query — both fixture pages are short, so each walk is one page');
  assert.ok(calls[0].includes('q=strategy'));
  assert.ok(calls[1].includes('q=ops'));
  assert.equal(jobs.length, 2, 'the shared posting appears once');
  assert.equal(jobs[0].company, 'DeepMind', 'the card employer is the real company');
  assert.equal(jobs[1].company, 'Google', 'no employer line falls back to the entry name');
  assert.equal(jobs[0].url, `${BASE}42-shared-role`);
  assert.equal(jobs[0].source, 'google');
  assert.equal(jobs[0].date, '', 'the results page carries no posting date');
  assert.equal(jobs.truncated, undefined, 'a walk that reached its natural end is not partial');
});

test('google: fetchGoogle — one failed query is tolerated (recall-first), all failing throws the first error', async () => {
  let calls = 0;
  const mixed = async () => {
    calls += 1;
    if (calls === 1) throw Object.assign(new Error('HTTP 400'), { status: 400 }); // 4xx: never retried
    return { ok: true, status: 200, text: async () => page([card({ id: '9', slug: 'ok', title: 'Kept' })]) };
  };
  const kept = await fetchGoogle(BASE, {
    fetchImpl: mixed,
    sleep: noSleep,
    company: { name: 'Google', google: { queries: ['bad', 'good'] } },
  });
  assert.equal(kept.length, 1, 'the surviving query still contributes');
  assert.deepEqual(kept.truncated, { reason: 'fetch-error', fetched: 1 }, 'a query lost to a fetch error marks the board partial');

  const errA = Object.assign(new Error('alpha failed'), { status: 400 });
  const errB = Object.assign(new Error('beta failed'), { status: 400 });
  const always = async (url) => {
    if (String(url).includes('q=alpha')) throw errA;
    throw errB;
  };
  await assert.rejects(
    () => fetchGoogle(BASE, { fetchImpl: always, sleep: noSleep, company: { name: 'Google', google: { queries: ['alpha', 'beta'] } } }),
    (err) => err === errA,
    'every query failing on page 1 is a total outage: the FIRST error propagates');
});

test('google: fetchGoogle — a full page walks on, a short page ends the walk', async () => {
  // PAGE_SIZE cards per page: page 1 full → page=2 requested; page 2 short → stop.
  const full = Array.from({ length: PAGE_SIZE }, (_, i) => card({ id: String(100 + i), slug: `r${i}`, title: `Role ${i}` }));
  const short = [card({ id: '999', slug: 'last', title: 'Last Role' })];
  const calls = [];
  const fetchImpl = async (url) => {
    calls.push(String(url));
    const isPage2 = /[?&]page=2/.test(String(url));
    return { ok: true, status: 200, text: async () => page(isPage2 ? short : full) };
  };
  const jobs = await fetchGoogle(BASE, {
    fetchImpl,
    sleep: noSleep,
    company: { name: 'Google', google: { queries: ['strategy'] } },
  });
  assert.equal(calls.length, 2, 'a full first page is followed by exactly one more request');
  assert.ok(calls[0].includes('sort_by=date') && !/[?&]page=/.test(calls[0]), 'page 1 carries no page param');
  assert.ok(/[?&]page=2/.test(calls[1]), 'page 2 carries the page param');
  assert.equal(jobs.length, PAGE_SIZE + 1);
  assert.equal(jobs.truncated, undefined, 'a short page is the walk\'s natural end, not a truncation');
});

test('google: fetchGoogle — a page adding no new ids stops that query (re-served page)', async () => {
  const same = Array.from({ length: PAGE_SIZE }, (_, i) => card({ id: String(200 + i), slug: `r${i}`, title: `Role ${i}` }));
  const calls = [];
  const fetchImpl = async (url) => {
    calls.push(String(url));
    return { ok: true, status: 200, text: async () => page(same) };
  };
  const jobs = await fetchGoogle(BASE, {
    fetchImpl,
    sleep: noSleep,
    company: { name: 'Google', google: { queries: ['strategy'] } },
  });
  // Page 1 is full and fresh, so the walk probes page 2; that page repeats
  // the same ids (Google re-serving an earlier page past the end) and stops.
  assert.equal(calls.length, 2);
  assert.equal(jobs.length, PAGE_SIZE);
  assert.equal(jobs.truncated, undefined, 'a re-served page is the board\'s end, not a truncation');
});

test('google: fetchGoogle — max_pages bounds each query and a cap stop marks page-cap', async () => {
  const capture = [];
  const origError = console.error;
  console.error = (...a) => capture.push(a.join(' '));
  try {
    // Every page is FULL and carries fresh ids, so only max_pages can stop the walk.
    const calls = [];
    const fetchImpl = async (url) => {
      calls.push(String(url));
      const p = Number((String(url).match(/[?&]page=(\d+)/) || [])[1] || 1);
      const full = Array.from({ length: PAGE_SIZE }, (_, i) => card({ id: String(p * 100 + i), slug: `r${i}`, title: `Role ${i}` }));
      return { ok: true, status: 200, text: async () => page(full) };
    };
    const jobs = await fetchGoogle(BASE, {
      fetchImpl,
      sleep: noSleep,
      company: { name: 'Google', google: { queries: ['a', 'b'] }, max_pages: 2 },
    });
    assert.equal(calls.length, 4, '2 queries × max_pages 2');
    assert.equal(jobs.length, PAGE_SIZE * 2);
    assert.ok(capture.some((w) => /hit the 2-page cap on at least one query — raise max_pages/.test(w)), 'the cap warning names the entry cap');
    assert.deepEqual(jobs.truncated, { reason: 'page-cap', fetched: PAGE_SIZE * 2 }, 'the canonical partial-read shape (board-truncation.mjs)');
  } finally {
    console.error = origError;
  }
});

test('google: fetchGoogle — a later-page failure keeps the pages collected and marks fetch-error', async () => {
  const capture = [];
  const origError = console.error;
  console.error = (...a) => capture.push(a.join(' '));
  try {
    const full = Array.from({ length: PAGE_SIZE }, (_, i) => card({ id: String(400 + i), slug: `r${i}`, title: `Role ${i}` }));
    const calls = [];
    const fetchImpl = async (url) => {
      calls.push(String(url));
      if (/[?&]page=2/.test(String(url))) throw Object.assign(new Error('HTTP 400'), { status: 400 }); // 4xx: never retried
      return { ok: true, status: 200, text: async () => page(full) };
    };
    const jobs = await fetchGoogle(BASE, {
      fetchImpl,
      sleep: noSleep,
      company: { name: 'Google', google: { queries: ['strategy'] } },
    });
    assert.equal(calls.length, 2);
    assert.equal(jobs.length, PAGE_SIZE, 'page 1 is kept');
    assert.ok(capture.some((w) => /stopped "strategy" at page 2/.test(w)), 'the stop is named');
    assert.ok(!capture.some((w) => /raise max_pages/.test(w)), 'a fetch failure never blames the entry cap');
    assert.deepEqual(jobs.truncated, { reason: 'fetch-error', fetched: PAGE_SIZE });
  } finally {
    console.error = origError;
  }
});

test('google: fetchGoogle — every query answering 200 with zero cards throws (markup change)', async () => {
  const fetchImpl = async () => ({
    ok: true, status: 200,
    text: async () => '<html><body><div>consent wall</div></body></html>',
  });
  await assert.rejects(
    () => fetchGoogle(BASE, { fetchImpl, sleep: noSleep, company: { name: 'Google', google: { queries: ['a', 'b'] } } }),
    /answered 200 but parsed 0 postings/,
    'a silent empty board on every query is a markup change, not an outage-free board');
});

test('google: fetchGoogle — an explicit no-results marker keeps the quiet empty board', async () => {
  const fetchImpl = async () => ({
    ok: true, status: 200,
    text: async () => '<html><body><p>0 results</p></body></html>',
  });
  const jobs = await fetchGoogle(BASE, { fetchImpl, company: { name: 'Google', google: { queries: ['a'] } } });
  assert.deepEqual(jobs, [], 'a page that says it has no results is a healthy empty board');
});

test('google: fetchGoogle — a pre-aborted signal throws before any request, never returns []', async () => {
  const fetchImpl = async () => { throw new Error('must not be called'); };
  const ac = new AbortController();
  ac.abort();
  await assert.rejects(
    () => fetchGoogle(BASE, { fetchImpl, signal: ac.signal, company: { name: 'Google' } }),
    (err) => err?.name === 'AbortError');
});

test('google: fetchGoogle — an off-host endpoint rejects before any request', async () => {
  const fetchImpl = async () => { throw new Error('must not be called'); };
  await assert.rejects(
    () => fetchGoogle('https://evil.example/jobs/results/', { fetchImpl, company: { name: 'Google' } }),
    /untrusted hostname/);
});

test('google: fetchGoogle — normalized rows carry the web-ui shape (remote title flags)', async () => {
  const fetchImpl = async () => ({
    ok: true, status: 200,
    text: async () => page([card({
      id: '5', slug: 'remote-analyst', title: 'Remote Financial Analyst',
      employerLine: 'Google | Remote, USA',
    })]),
  });
  const [job] = await fetchGoogle(BASE, { fetchImpl, company: { name: 'Google', provider: 'google' } });
  assert.equal(job.id, 'google-5');
  assert.equal(job.isRemote, true);
  assert.equal(job.location, 'Remote, USA');
  assert.equal(job.salary, '');
  assert.equal(job.workplaceType, '');
});

// ── #7320: the walk counts posting LINKS, not parsed cards ──

/** A bare posting link (no card markup → slug title + entry-name company). */
const link = (id, slug = 'role') => `<a href="/about/careers/applications/jobs/results/${id}-${slug}">x</a>`;
const linkPage = (ids) => `<!doctype html>${ids.map((id) => link(id)).join('\n')}`;
/** A full page of PAGE_SIZE distinct ids starting at `start`. */
const fullPageIds = (start) => Array.from({ length: PAGE_SIZE }, (_, i) => String(start + i));

/** Run `fn` with console.error captured; returns [result, captured lines]. */
async function captureErrors(fn) {
  const real = console.error;
  const lines = [];
  console.error = (...a) => lines.push(a.join(' '));
  try {
    return [await fn(), lines];
  } finally {
    console.error = real;
  }
}

/** page= of a recorded request URL (null on page 1, which omits the param). */
const pageOf = (url) => new URLSearchParams(String(url).split('?')[1] || '').get('page');
const qOf = (url) => new URLSearchParams(String(url).split('?')[1] || '').get('q');

test('google: parseResultsPage reads every link shape countPostingLinks counts (#7320)', () => {
  // Single quotes, no slug, mixed case: the parser reads every link shape the counter counts.
  const shapes = `<!doctype html><h3>Single</h3><a href='jobs/results/71-single'>x</a>
<h3>Bare</h3><A HREF=jobs/results/72>x</A>`;
  const shaped = parseResultsPage(shapes);
  assert.equal(shaped.map((c) => `${c.id}:${c.title}`).join(','), '71:Single,72:Bare');
  assert.equal(countPostingLinks(shapes), shaped.length, 'the counter never counts a link the parser cannot read');
});

test('google: postingLinkIds keys a posting by its numeric ID; countPostingLinks counts distinct postings and skips listing links (#7320)', () => {
  assert.deepEqual(
    [...postingLinkIds(`${link('77')}<a href='jobs/results/77-other'>y</a><a href="jobs/results/abc">z</a>`)],
    ['77', 'abc'],
    'the numeric ID is the key, non-numeric shapes stay whole');
  const mixed = `<!doctype html>${fullPageIds(2000).slice(0, PAGE_SIZE - 1).map((id) => link(id)).join('\n')}
<a href="jobs/results/x2000-odd">x</a>`;
  assert.equal(countPostingLinks(mixed), PAGE_SIZE, 'an unparsable link still counts toward a full page');
  assert.equal(
    countPostingLinks('<a href="jobs/results/?q=x">a</a><a href="https://www.google.com/about/careers/applications/jobs/results/">b</a>'),
    0,
    'the bare listing link is not a posting');
  assert.equal(countPostingLinks(`${link('5')}${link('5')}`), 1, 'distinct postings, not anchor tags');
});

test('google: parseResultsPage — a card with no title anywhere is left out (#7320)', () => {
  assert.deepEqual(
    parseResultsPage(page([card({ id: '9', slug: '', title: '', aria: '', employerLine: 'Google | Mountain View, CA, USA' })])),
    [],
    'no h3, no aria-label, empty slug — not a row the scan\'s filters can judge');
  assert.deepEqual(parseResultsPage('<a href="jobs/results/8">x</a>'), [], 'a slug-less bare link has no title either');
  // Whatever the slug is made of: a slug of bare hyphens spells no title, and
  // is not a row either.
  assert.deepEqual(parseResultsPage(page([card({ id: '10', slug: '-', title: '', aria: '', employerLine: '' })])), []);
});

test('google: buildQueryUrl — an empty query omits q (the full-board listing) (#7320)', () => {
  assert.equal(buildQueryUrl('', 'United States'), `${BASE}?location=United+States&sort_by=date`);
  assert.equal(buildQueryUrl('', 'United States', 2), `${BASE}?location=United+States&sort_by=date&page=2`);
  assert.ok(buildQueryUrl('strategy', 'United States').includes('q=strategy'), 'a real query still sets q');
});

test('google: resolveMaxPages — full_board gets its own budget (default 200, cap 300); query mode stays 10/50 (#7320)', () => {
  assert.equal(resolveMaxPages({ google: { full_board: true } }), FULL_BOARD_DEFAULT_MAX_PAGES, 'the full-board default');
  assert.equal(resolveMaxPages({ google: { full_board: true }, max_pages: 120 }), 120, 'a smaller override is honoured');
  assert.equal(resolveMaxPages({ google: { full_board: true }, max_pages: 9999 }), FULL_BOARD_MAX_PAGES_CAP, 'the full-board ceiling');
  assert.equal(resolveMaxPages({ google: { queries: ['x'] }, max_pages: 9999 }), MAX_PAGES_CAP, 'query mode keeps its own ceiling');
  assert.equal(resolveMaxPages({ google: {} }), DEFAULT_MAX_PAGES);
  assert.equal(FULL_BOARD_DEFAULT_MAX_PAGES, 200);
  assert.equal(FULL_BOARD_MAX_PAGES_CAP, 300);
});

test('google: fetchGoogle — a full page with one unparsable posting link is not read as short; the unread posting marks the result partial (#7320)', async () => {
  // 19 cards + 1 posting whose ID the parser cannot read = a full page of 20.
  const mixed = (start) => `<!doctype html>${fullPageIds(start).slice(0, PAGE_SIZE - 1).map((id) => link(id)).join('\n')}
<a href="jobs/results/x${start}-odd">x</a>`;
  let n = 0;
  const fetchImpl = async () => {
    n += 1;
    return { ok: true, status: 200, text: async () => (n === 1 ? mixed(2000) : linkPage(['3000', '3001'])) };
  };
  const [jobs, logged] = await captureErrors(() => fetchGoogle(BASE, {
    fetchImpl,
    sleep: noSleep,
    company: { name: 'Google', google: { queries: ['strategy'] } },
  }));
  assert.equal(n, 2, 'a full page walks on — one unparsable link is not a short page');
  assert.equal(jobs.length, PAGE_SIZE + 1, '19 parsed cards + the next page\'s 2 postings');
  assert.deepEqual(jobs.truncated, { reason: 'unread-postings', fetched: PAGE_SIZE + 1 },
    'the posting no card returned is not silently dropped');
  assert.ok(logged.some((l) => /could not read 1 linked posting\(s\) \(21 read\)/.test(l)), `warn: ${JSON.stringify(logged)}`);
});

test('google: fetchGoogle — a posting a later page returns is not left marked unread (#7320)', async () => {
  // Page 1 links a posting with no title anywhere; page 2 returns its card.
  const titleless = `<!doctype html>${fullPageIds(5000).slice(0, PAGE_SIZE - 1).map((id) => link(id)).join('\n')}
<a href="jobs/results/5999">x</a>`;
  let n = 0;
  const fetchImpl = async () => {
    n += 1;
    return { ok: true, status: 200, text: async () => (n === 1 ? titleless : linkPage(['5999', '6000'])) };
  };
  const [jobs, logged] = await captureErrors(() => fetchGoogle(BASE, {
    fetchImpl,
    sleep: noSleep,
    company: { name: 'Google', google: { queries: ['strategy'] } },
  }));
  assert.equal(n, 2);
  assert.equal(jobs.length, PAGE_SIZE + 1);
  assert.equal(jobs.truncated, undefined, 'every linked posting was returned — not partial');
  assert.ok(!logged.some((l) => /could not read/.test(l)), `no unread warn: ${JSON.stringify(logged)}`);
});

test('google: fetchGoogle — a repeated page with one new single-quoted posting returns it and walks on (#7320)', async () => {
  const repeatPlusOdd = `<!doctype html>${fullPageIds(2000).slice(0, PAGE_SIZE - 1).map((id) => link(id)).join('\n')}
<a href='jobs/results/2500-odd'>x</a>`;
  let n = 0;
  const fetchImpl = async () => {
    n += 1;
    return {
      ok: true, status: 200,
      text: async () => (n === 1 ? linkPage(fullPageIds(2000)) : n === 2 ? repeatPlusOdd : linkPage(['4000', '4001'])),
    };
  };
  const jobs = await fetchGoogle(BASE, {
    fetchImpl,
    sleep: noSleep,
    company: { name: 'Google', google: { queries: ['strategy'] } },
  });
  assert.equal(n, 3, 'the new single-quoted posting kept the walk alive');
  assert.equal(jobs.length, PAGE_SIZE + 1 + 2);
  assert.ok(jobs.some((j) => j.url === `${BASE}2500-odd`), 'the single-quoted posting is in the result');
  assert.equal(jobs.truncated, undefined);
});

test('google: fetchGoogle — a page whose only new posting cannot be read is not mistaken for a re-served page (#7320)', async () => {
  // Page 2 repeats page 1's 19 postings and links ONE new posting no card can
  // be read from. That is new content, so the walk goes on to page 3: novelty
  // is judged by the posting LINKS a page carries, not by the parsed cards —
  // read from the cards, this page looks like Google re-serving an earlier one
  // and the later postings are never requested.
  for (const [unreadable, what] of [
    ['<a href="jobs/results/2500">x</a>', 'a slug-less link with no title'],
    ['<a href="jobs/results/x2500-odd">x</a>', 'a link whose ID the parser cannot read'],
  ]) {
    const repeatPlusUnreadable = `<!doctype html>${fullPageIds(2000).slice(0, PAGE_SIZE - 1).map((id) => link(id)).join('\n')}
${unreadable}`;
    let n = 0;
    const fetchImpl = async () => {
      n += 1;
      return {
        ok: true, status: 200,
        text: async () => (n === 1 ? linkPage(fullPageIds(2000)) : n === 2 ? repeatPlusUnreadable : linkPage(['4000', '4001'])),
      };
    };
    const [jobs, logged] = await captureErrors(() => fetchGoogle(BASE, {
      fetchImpl,
      sleep: noSleep,
      company: { name: 'Google', google: { queries: ['strategy'] } },
    }));
    assert.equal(n, 3, `${what}: the new posting link keeps the walk alive — only a page adding no posting link is a re-served one`);
    assert.equal(jobs.length, PAGE_SIZE + 2, `${what}: page 1's 20 postings + page 3's 2; the unreadable posting is not a row`);
    assert.deepEqual(jobs.truncated, { reason: 'unread-postings', fetched: PAGE_SIZE + 2 }, `${what}: the posting no card returned is reported, not silently dropped`);
    assert.ok(logged.some((l) => /could not read 1 linked posting\(s\) \(22 read\)/.test(l)), `${what}: warn ${JSON.stringify(logged)}`);
  }
});

test('google: fetchGoogle — a posting link with no slug keeps a working URL (#7320)', async () => {
  const fetchImpl = async () => ({
    ok: true, status: 200,
    text: async () => '<!doctype html><h3>Bare</h3><a href="jobs/results/72">x</a>',
  });
  const [jobs] = await captureErrors(() => fetchGoogle(BASE, {
    fetchImpl,
    sleep: noSleep,
    company: { name: 'Google', google: { queries: ['strategy'] } },
  }));
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].url, `${BASE}72`);
  assert.equal(jobs[0].title, 'Bare');
  assert.equal(jobs.truncated, undefined);
});

test('google: fetchGoogle — a page that only repeats earlier postings still ends the walk (#7320)', async () => {
  let n = 0;
  const fetchImpl = async () => {
    n += 1;
    return { ok: true, status: 200, text: async () => linkPage(fullPageIds(2000)) };
  };
  const jobs = await fetchGoogle(BASE, {
    fetchImpl,
    sleep: noSleep,
    company: { name: 'Google', google: { queries: ['strategy'] } },
  });
  assert.equal(n, 2, 'page 2 re-serves page 1\'s posting links → the walk stops');
  assert.equal(jobs.length, PAGE_SIZE);
});

test('google: fetchGoogle — a later page with no posting links is the normal end (no marker) (#7320)', async () => {
  let n = 0;
  const fetchImpl = async () => {
    n += 1;
    return { ok: true, status: 200, text: async () => (n === 1 ? linkPage(fullPageIds(1000)) : '<!doctype html><p>No more results</p>') };
  };
  const jobs = await fetchGoogle(BASE, {
    fetchImpl,
    sleep: noSleep,
    company: { name: 'Google', google: { queries: ['strategy'] } },
  });
  assert.equal(n, 2);
  assert.equal(jobs.length, PAGE_SIZE);
  assert.equal(jobs.truncated, undefined);
});

test('google: fetchGoogle — page 1 with posting links but no parsed cards throws (#7320)', async () => {
  // A posting ID that is not numeric: counted as a posting link, never parsed.
  const odd = (id) => `<a href="jobs/results/${id}-role">x</a>`;
  const fetchImpl = async () => ({
    ok: true, status: 200,
    text: async () => `<!doctype html>${['aaa', 'bbb', 'ccc'].map(odd).join('\n')}`,
  });
  await assert.rejects(
    () => fetchGoogle(BASE, { fetchImpl, sleep: noSleep, company: { name: 'Google', google: { queries: ['strategy'] } } }),
    /parsed 0 postings/,
    'a markup change must not read as an empty board');
});

test('google: fetchGoogle — page 1 with no posting links is not an unparsable page: [] when the page says "0 results", otherwise web-ui\'s zero-card throw (#7320)', async () => {
  // The parent's "page 1 with no posting links still returns []": only the
  // bare listing link, which is not a posting. The #7320 checks are for a
  // page that LINKS to postings; this one links to none, so no card is
  // expected and nothing is marked.
  const html = '<!doctype html><a href="jobs/results/?location=US">all</a>';
  assert.equal(countPostingLinks(html), 0, 'the bare listing link is not a posting');
  const serve = (text) => fetchGoogle(BASE, {
    fetchImpl: async () => ({ ok: true, status: 200, text: async () => text }),
    sleep: noSleep,
    company: { name: 'Google', google: { full_board: true } },
  });
  // web-ui keeps its own zero-card guard for this page (a deliberate
  // deviation from the parent, see the source header): no posting link AND
  // no explicit "no results" text is a markup change and throws; a page that
  // says it is empty returns [] as in the parent.
  await assert.rejects(
    () => serve(html),
    /parsed 0 postings/,
    'a link-less page that does not say it is empty never reads as an empty board');
  const [jobs, logged] = await captureErrors(() => serve(`${html}<p>0 results</p>`));
  assert.deepEqual(jobs, [], 'a link-less page that says it has no results is an empty board');
  assert.equal(logged.length, 0, 'nothing to mark: no cap, no unread posting, no unparsable page');
});

test('google: fetchGoogle — an unparsable later page ends the walk, warns, and marks the result partial (#7320)', async () => {
  const odd = (id) => `<a href="jobs/results/${id}-role">x</a>`;
  let n = 0;
  const fetchImpl = async () => {
    n += 1;
    return {
      ok: true, status: 200,
      text: async () => (n === 1 ? linkPage(fullPageIds(1000)) : `<!doctype html>${['aaa', 'bbb', 'ccc'].map(odd).join('\n')}`),
    };
  };
  const [jobs, logged] = await captureErrors(() => fetchGoogle(BASE, {
    fetchImpl,
    sleep: noSleep,
    company: { name: 'Google', google: { full_board: true, queries: ['strategy'] } },
  }));
  assert.equal(n, 2);
  assert.equal(jobs.length, PAGE_SIZE);
  assert.deepEqual(jobs.truncated, { reason: 'unparsable-page', fetched: PAGE_SIZE });
  assert.ok(logged.some((l) => /stopped the full board at page 2/.test(l)), `warn: ${JSON.stringify(logged)}`);
  assert.ok(logged.some((l) => /no card could be parsed/.test(l)));
});

// ── #7320: full_board — one unqueried walk of the whole listing ──

const FULL_ENTRY = { name: 'Google', google: { full_board: true, queries: ['strategy', 'ops'], location: 'United States' } };

test('google: fetchGoogle — full_board requests the listing with no q, keeps location and sort_by=date, redirect:"error" throughout, and ignores queries (#7320)', async () => {
  const calls = [];
  const fetchImpl = async (url, fetchOpts = {}) => {
    calls.push({ url: String(url), opts: fetchOpts });
    return { ok: true, status: 200, text: async () => linkPage(['11', '12']) };
  };
  const jobs = await fetchGoogle(BASE, { fetchImpl, sleep: noSleep, company: FULL_ENTRY });
  assert.equal(calls.length, 1, 'a short page is the end of the listing');
  assert.ok(calls.every((c) => qOf(c.url) === null), `no q on the full-board listing: ${calls.map((c) => c.url).join(' ')}`);
  assert.ok(
    calls.every((c) => /[?&]location=United\+States\b/.test(c.url) && /[?&]sort_by=date\b/.test(c.url)),
    `location and sort_by kept: ${calls.map((c) => c.url).join(' ')}`);
  assert.ok(calls.every((c) => c.opts.redirect === 'error'), 'the SSRF redirect guard rides every request');
  assert.equal(jobs.length, 2);
});

test('google: fetchGoogle — full_board walks one listing past the 50-page query cap to its short last page, ignores queries, and is not marked partial (#7320)', async () => {
  const lastPage = 60;
  // Page 1 is the real card markup (title, employer, locations); pages 2..N
  // are full link pages; the last is short.
  const page1 = `<!doctype html>${
    card({
      id: '127792359805985478', slug: 'product-manager-ii-youtube-ads',
      title: 'Product Manager II, YouTube Ads &amp; AI/ML',
      employerLine: 'YouTube | Kirkland, WA, USA; Mountain View, CA, USA; +2 more',
    })
  }${fullPageIds(900000).slice(0, PAGE_SIZE - 1).map((id) => link(id)).join('\n')}`;
  const calls = [];
  const fetchImpl = async (url) => {
    calls.push(String(url));
    const p = Number(pageOf(url) || '1');
    return {
      ok: true, status: 200,
      text: async () => (p === 1 ? page1 : p < lastPage ? linkPage(fullPageIds(1000000 + p * PAGE_SIZE)) : linkPage(['7', '8', '9'])),
    };
  };
  const [jobs, logged] = await captureErrors(() => fetchGoogle(BASE, { fetchImpl, sleep: noSleep, company: FULL_ENTRY }));
  assert.equal(calls.length, lastPage, `walked the listing to its short last page: ${calls.length} requests`);
  assert.equal(jobs.truncated, undefined, 'the end of the listing is not a truncation');
  assert.ok(!logged.some((l) => /cap/.test(l)), `no cap warn: ${JSON.stringify(logged)}`);
  const yt = jobs.find((j) => j.id === 'google-127792359805985478');
  assert.equal(yt?.title, 'Product Manager II, YouTube Ads & AI/ML', 'the card\'s real title, so the title filter sees it');
  assert.equal(yt?.company, 'YouTube', 'the card\'s real employer, so the blacklist sees it');
  assert.equal(yt?.location, 'Kirkland, WA, USA; Mountain View, CA, USA', 'the card\'s locations, "+2 more" dropped');
});

test('google: fetchGoogle — full_board at its page cap marks page-cap and names the full-board budget (#7320)', async () => {
  const calls = [];
  const fetchImpl = async (url) => {
    calls.push(String(url));
    const p = Number(pageOf(url) || '1');
    return { ok: true, status: 200, text: async () => linkPage(fullPageIds(5000000 + p * PAGE_SIZE)) };
  };
  const [jobs, logged] = await captureErrors(() => fetchGoogle(BASE, {
    fetchImpl,
    sleep: noSleep,
    company: { name: 'Google', google: { full_board: true }, max_pages: 3 },
  }));
  assert.equal(calls.length, 3);
  assert.deepEqual(jobs.truncated, { reason: 'page-cap', fetched: PAGE_SIZE * 3 });
  assert.ok(
    logged.some((l) => /3-page cap on the full board \(60 postings read\) — raise max_pages on this entry for more \(up to 300\)/.test(l)),
    `cap warn: ${JSON.stringify(logged)}`);
});

test('google adapter: provider- or `google:`-selected; endpoint is the first query URL', () => {
  assert.equal(googleAdapter.matches({ provider: 'google' }), true);
  assert.equal(googleAdapter.matches({ google: { queries: ['x'] } }), true);
  assert.equal(googleAdapter.matches({}), false);
  assert.equal(googleAdapter.matches({ provider: 'kalibrr' }), false);
  assert.equal(googleAdapter.matches(null), false, 'a missing entry never matches');
  assert.equal(googleAdapter.matches('google'), false, 'a non-object entry never matches');
  const endpoint = googleAdapter.buildEndpoint({ google: { queries: ['tax law'], location: 'India' } });
  assert.equal(endpoint, `${BASE}?q=tax+law&location=India&sort_by=date`);
  assert.equal(googleAdapter.buildEndpoint({}), `${BASE}?q=${encodeURIComponent(DEFAULT_QUERIES[0]).replace(/%20/g, '+')}&location=${DEFAULT_LOCATION.replace(/ /g, '+')}&sort_by=date`);
  assert.equal(googleAdapter.id, 'google');
  assert.ok(ALLOWED_HOST === 'www.google.com');
});

// ── Parent #7789: posting date from the inline AF_initDataCallback block ──

test('google: parsePostedDates reads epoch seconds from the data block and drops impossible values', async () => {
  const { parsePostedDates } = await import('../server/lib/sources/google.mjs');
  const NOV_20_S = Date.parse('2026-11-20T12:00:00Z') / 1000;
  const dataRow = (id, epochS) => {
    const row = Array(13).fill(null);
    row[0] = id; row[1] = `Role ${id}`;
    row[12] = epochS === undefined ? null : [epochS, 116000000];
    return row;
  };
  const dataBlock = (rows, key = 'ds:1') =>
    `<script>AF_initDataCallback({key: '${key}', hash: '2', data:${JSON.stringify([rows, null, rows.length, 20])}, sideChannel: {}});</script>`;
  const tricky = dataRow('111', NOV_20_S);
  tricky[3] = 'Own the build, sideChannel: attacks and AF_initDataCallback({key: \'ds:9\' in docs';
  const other = `<script>AF_initDataCallback({key: 'ds:0', hash: '1', data:["config", 1], sideChannel: {}});</script>`;
  const future = dataRow('222', NOV_20_S + 30 * 86_400);
  const msScale = dataRow('333', NOV_20_S * 1000);
  const digitString = dataRow('444');
  digitString[12] = [String(NOV_20_S), 0];
  const dates = parsePostedDates(
    `${other}${dataBlock([dataRow('111', NOV_20_S), tricky, dataRow('222', 5), dataRow('abc', NOV_20_S)], 'ds:7')}`,
    Date.parse('2026-11-23T12:00:00Z')
  );
  assert.equal(dates.get('111'), NOV_20_S * 1000);
  assert.equal(dates.size, 1);
  const bounded = parsePostedDates(
    dataBlock([future, msScale, digitString, dataRow('555')], 'ds:8'),
    Date.parse('2026-11-23T12:00:00Z')
  );
  assert.equal(bounded.get('444'), NOV_20_S * 1000, 'digit-string epoch is read');
  assert.ok(!bounded.has('222'), 'future epoch skipped');
  assert.ok(!bounded.has('333'), 'milliseconds read as seconds skipped');
  assert.ok(!bounded.has('555'), 'row without date skipped');
});

test('google: fetchGoogle attaches date from the data block, fills later, and warns when none match', async () => {
  const NOV_20_S = Date.parse('2026-11-20T12:00:00Z') / 1000;
  const expectedDate = new Date(NOV_20_S * 1000).toISOString().slice(0, 10);
  const dataRow = (id, epochS) => {
    const row = Array(13).fill(null);
    row[0] = id; row[1] = `Role ${id}`;
    row[12] = epochS === undefined ? null : [epochS, 0];
    return row;
  };
  const dataBlock = (rows) =>
    `<script>AF_initDataCallback({key: 'ds:1', hash: '2', data:${JSON.stringify([rows, null, rows.length, 20])}, sideChannel: {}});</script>`;
  const serve = (html, queries = ['strategy']) => {
    const fetchImpl = async () => ({ ok: true, status: 200, text: async () => html });
    return fetchGoogle(BASE, { fetchImpl, sleep: noSleep, company: { name: 'Google', google: { queries } } });
  };
  const jobs = await serve(`${dataBlock([dataRow('111', NOV_20_S), dataRow('222')])}${linkPage(['111', '222'])}`);
  assert.equal(jobs.find((j) => j.id === 'google-111').date, expectedDate);
  assert.equal(jobs.find((j) => j.id === 'google-222').date, '');
  const [jobsNoBlock, logged] = await captureErrors(() => serve(linkPage(['111'])));
  assert.equal(jobsNoBlock[0].date, '');
  assert.equal(logged.filter((l) => /no posting dates/.test(l)).length, 1, 'one warning when dates are missing');
  // A job seen undated in an earlier query takes a date from a later query.
  let n = 0;
  const later = async () => {
    n += 1;
    const html = n === 1 ? linkPage(['111']) : `${dataBlock([dataRow('111', NOV_20_S)])}${linkPage(['111'])}`;
    return { ok: true, status: 200, text: async () => html };
  };
  const merged = await fetchGoogle(BASE, {
    fetchImpl: later, sleep: noSleep,
    company: { name: 'Google', google: { queries: ['alpha', 'beta'] } },
  });
  assert.equal(merged.length, 1);
  assert.equal(merged[0].date, expectedDate);
});
