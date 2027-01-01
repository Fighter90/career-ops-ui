/**
 * Teamtailor source — Phase-2 (v1.242.0) correctness + the parent-sync wave
 * (parent #7340, #7810):
 *
 * - the shape contract (a 200 that is not an RSS document THROWS) and the
 *   tightened remote heuristic ('distributed' is not a remote-work marker);
 * - E4: every place of a posting, each from its own <tt:location> block, and
 *   "Remote" from the feed's <remoteStatus> (fully/temporary);
 * - E1/E2/E3: the whole-feed walk (?offset= pages of 100 until a short page),
 *   a page that is not a whole <channel> treated as a failed page, and the
 *   stop reasons marked on the result ('page-cap' / 'fetch-error' /
 *   'offset-ignored').
 *
 * CI-isolated: pure parsing + fake fetchImpl, injected sleep, no network.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseTeamtailorFeed, fetchTeamtailor } from '../server/lib/sources/teamtailor.mjs';

const feed = (...items) =>
  `<?xml version="1.0"?><rss xmlns:teamtailor="https://teamtailor.com/ns"><channel>${items.join('')}</channel></rss>`;
const item = (title, link, extra = '') =>
  `<item><title>${title}</title><link>${link}</link>${extra}</item>`;

// ── Shape contract ────────────────────────────────────────────────────

test('parseTeamtailorFeed: a 200 body that is not an RSS document THROWS', () => {
  for (const garbage of [
    '<html><body>Just a moment...</body></html>',
    '',
    'plain text',
    '<?xml version="1.0"?><jobposts></jobposts>',
  ]) {
    assert.throws(() => parseTeamtailorFeed(garbage, 'Acme'), /RSS|<rss|<channel/i, JSON.stringify(garbage));
  }
  assert.throws(() => parseTeamtailorFeed(null, 'Acme'), /RSS/);
});

test('parseTeamtailorFeed: a feed container with zero items is a healthy empty board', () => {
  assert.deepEqual(parseTeamtailorFeed(feed(), 'Acme'), []);
});

// ── Remote heuristic: 'distributed' is not a remote marker ───────────

test('a Distributed Systems Engineer is NOT flagged remote by the word "Distributed"', () => {
  const jobs = parseTeamtailorFeed(
    feed(item('Distributed Systems Engineer', 'https://acme.teamtailor.com/jobs/1')),
    'Acme',
  );
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].isRemote, false);
  assert.equal(jobs[0].workplaceType, 'Onsite');
});

test('explicit remote markers still flag remote', () => {
  for (const title of ['Remote Backend Engineer', 'Engineer (anywhere)', 'Developer — Home Office']) {
    const jobs = parseTeamtailorFeed(feed(item(title, 'https://acme.teamtailor.com/jobs/x')), 'Acme');
    assert.equal(jobs[0].isRemote, true, title);
  }
});

// ── No-fabrication: a remote title never invents a location ──────────

test('a remote-sounding title does not fabricate a "Remote" location', () => {
  const jobs = parseTeamtailorFeed(
    feed(item('Remote Backend Engineer', 'https://acme.teamtailor.com/jobs/2')),
    'Acme',
  );
  assert.equal(jobs[0].isRemote, true, 'the remote signal itself is kept');
  assert.equal(jobs[0].location, '', 'location stays empty when the feed names none');
});

test('a feed-provided tt: place still wins untouched', () => {
  const jobs = parseTeamtailorFeed(
    feed(item('Remote Designer', 'https://acme.teamtailor.com/jobs/3',
      '<tt:locations><tt:location><tt:city>Stockholm</tt:city><tt:country>Sweden</tt:country></tt:location></tt:locations>')),
    'Acme',
  );
  assert.equal(jobs[0].location, 'Stockholm, Sweden');
  assert.equal(jobs[0].isRemote, true, 'the title still carries the remote signal');
});

// ── E4 (parent #7810): every place, and the Remote of a remote one ────

// Places as the live feeds list them (2026-11-23): one <tt:location> per
// place in the <tt:locations> block, an empty tag written self-closing, and a
// remote posting that names a place too.
const place = (city, country) => '<tt:location>'
  + (city ? `<tt:city>${city}</tt:city>` : '<tt:city/>')
  + (country ? `<tt:country>${country}</tt:country>` : '<tt:country/>')
  + '</tt:location>';
const ttItem = (id, remoteStatus, ...places) => `<item><title>Role ${id}</title>`
  + `<link>https://acme.teamtailor.com/jobs/${id}-role</link>`
  + `<remoteStatus>${remoteStatus}</remoteStatus><tt:locations>${places.join('')}</tt:locations></item>`;
const ttFeed = (...items) =>
  `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:tt="https://teamtailor.com/locations"><channel>${items.join('')}</channel></rss>`;

test('keeps every <tt:location> of a posting, in feed order, joined with " · "', () => {
  const [multi] = parseTeamtailorFeed(ttFeed(
    ttItem(1, 'hybrid', place('København', 'Denmark'), place('Berlin', 'Germany'), place('Eindhoven', 'Netherlands')),
  ), 'Acme');
  assert.equal(multi.location, 'København, Denmark · Berlin, Germany · Eindhoven, Netherlands');
  assert.equal(multi.isRemote, false, 'hybrid is not remote');
  assert.equal(multi.workplaceType, 'Hybrid');
});

test('appends "Remote" for a fully remote posting that names a place, each place once', () => {
  const [remote] = parseTeamtailorFeed(
    ttFeed(ttItem(2, 'fully', place('Stockholm', 'Sweden'), place('Stockholm', 'Sweden'))),
    'Acme',
  );
  assert.equal(remote.location, 'Stockholm, Sweden · Remote');
  assert.equal(remote.isRemote, true);
  assert.equal(remote.workplaceType, 'Remote');
});

test('appends "Remote" for remoteStatus temporary too', () => {
  const [temporary] = parseTeamtailorFeed(ttFeed(ttItem(3, 'temporary', place('Oslo', 'Norway'))), 'Acme');
  assert.equal(temporary.location, 'Oslo, Norway · Remote');
});

// parent #10482 / #10517: remoteStatus states the work arrangement for the
// workplace filter. `none` may only mean the field was left unset and
// `temporary` does not say what the role becomes afterwards, so neither
// states a type; an absent status keeps web-ui's remote inference.
test('maps remoteStatus to workplaceType (hybrid/onsite/fully)', () => {
  const item = (id, status) => `<item><title>Role ${id}</title><link>https://acme.teamtailor.com/jobs/${id}</link>`
    + `${status === null ? '' : `<remoteStatus>${status}</remoteStatus>`}</item>`;
  const cases = [
    ['hybrid', 'Hybrid'], ['onsite', 'Onsite'], ['fully', 'Remote'], ['Hybrid', 'Hybrid'],
    ['none', ''], ['temporary', ''], ['constructor', 'Onsite'], ['', 'Onsite'], [null, 'Onsite'],
  ];
  const jobs = parseTeamtailorFeed(
    `<rss><channel>${cases.map(([status], i) => item(i, status)).join('')}</channel></rss>`,
    'Acme',
  );
  assert.equal(jobs.length, cases.length);
  cases.forEach(([status, expected], i) => {
    assert.equal(jobs[i].workplaceType, expected, `remoteStatus ${JSON.stringify(status)}`);
  });
  const [titleOnly] = parseTeamtailorFeed(
    feed(item('Remote Backend Engineer', 'https://acme.teamtailor.com/jobs/title')),
    'Acme',
  );
  assert.equal(titleOnly.workplaceType, 'Remote', 'an absent remoteStatus keeps the remote-title inference');
});

test('pairs each city with the country of its own <tt:location> and skips a place with neither', () => {
  const [noCity] = parseTeamtailorFeed(ttFeed(
    ttItem(4, 'onsite', place('', 'Norway'), place('', ''), place('Berlin', 'Germany')),
  ), 'Acme');
  assert.equal(noCity.location, 'Norway · Berlin, Germany');
});

test('does not append "Remote" to a place that already says it', () => {
  const [remotePlace] = parseTeamtailorFeed(ttFeed(ttItem(5, 'fully', place('Remote', ''))), 'Acme');
  assert.equal(remotePlace.location, 'Remote');
  assert.equal(remotePlace.isRemote, true);
});

test('still appends "Remote" when a place name only contains the word', () => {
  const [remoteInName] = parseTeamtailorFeed(ttFeed(ttItem(6, 'fully', place('Remoteville', 'Canada'))), 'Acme');
  assert.equal(remoteInName.location, 'Remoteville, Canada · Remote');
});

// The parent's own reference fixture (tests/providers/teamtailor.test.mjs),
// unchanged: a hybrid posting with one place, a date and a branded-domain
// link, and a fully remote one with neither a place nor a date.
const PARENT_SAMPLE_XML = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<rss version="2.0" xmlns:tt="https://teamtailor.com/locations"><channel>',
  '<title>Podimo</title>',
  '<item>',
  '  <title>Sales Director &amp; Lead</title>',
  '  <link>https://careers.podimo.com/jobs/7950030-sales-director</link>',
  '  <pubDate>Mon, 22 Jun 2026 13:45:57 +0200</pubDate>',
  '  <remoteStatus>hybrid</remoteStatus>',
  '  <tt:locations><tt:location><tt:city>Oslo</tt:city><tt:country>Norway</tt:country></tt:location></tt:locations>',
  '</item>',
  '<item>',
  '  <title>Remote Engineer</title>',
  '  <link>https://podimo.teamtailor.com/jobs/123-remote-engineer</link>',
  '  <remoteStatus>fully</remoteStatus>',
  '</item>',
  '</channel></rss>',
].join('\n');

test('parent sample feed: one hybrid posting — its place, its date, a branded link, decoded entities', () => {
  const [job] = parseTeamtailorFeed(PARENT_SAMPLE_XML, 'Podimo');
  assert.equal(job.title, 'Sales Director & Lead');
  assert.equal(job.company, 'Podimo');
  assert.equal(job.url, 'https://careers.podimo.com/jobs/7950030-sales-director');
  assert.equal(job.location, 'Oslo, Norway');
  assert.equal(job.isRemote, false);
  assert.equal(job.workplaceType, 'Hybrid');
  assert.equal(job.date, '2026-06-22');
});

test('a fully remote posting with no place at all is "Remote" (parent sample feed)', () => {
  const jobs = parseTeamtailorFeed(PARENT_SAMPLE_XML, 'Podimo');
  assert.equal(jobs.length, 2);
  assert.equal(jobs[1].title, 'Remote Engineer');
  assert.equal(jobs[1].location, 'Remote');
  assert.equal(jobs[1].isRemote, true);
  assert.equal(jobs[1].workplaceType, 'Remote');
  assert.equal(jobs[1].date, '', 'no pubDate → no date');
});

// ── fetch propagates the shape throw ─────────────────────────────────

test('fetchTeamtailor: a challenge-page 200 throws instead of reading as an empty board', async () => {
  const fetchImpl = async () => ({ ok: true, status: 200, text: async () => '<html>Just a moment...</html>' });
  await assert.rejects(
    () => fetchTeamtailor('https://acme.teamtailor.com/jobs.rss', { fetchImpl, company: { name: 'Acme' } }),
    /RSS/,
  );
});

// ── E1/E2/E3 (parent #7340): the whole-feed walk ──────────────────────

const feedOf = (from, count) => [
  '<?xml version="1.0"?><rss version="2.0"><channel><title>Acme</title>',
  ...Array.from({ length: count }, (_, i) =>
    `<item><title>Role ${from + i}</title><link>https://acme.example.com/jobs/${from + i}</link></item>`),
  '</channel></rss>',
].join('\n');

const TOTAL = 250;
const FEED_URL = 'https://acme.teamtailor.com/jobs.rss';
const offsetOf = (url) => Number(new URL(url).searchParams.get('offset') || 0);

const serve = (total, log) => async (url, options) => {
  log.push({ url, redirect: options?.redirect });
  const offset = offsetOf(url);
  return { ok: true, status: 200, text: async () => feedOf(offset, Math.max(0, Math.min(100, total - offset))) };
};

const fetchWalk = (fetchImpl, company = {}) =>
  fetchTeamtailor(FEED_URL, { fetchImpl, company: { name: 'Acme', ...company }, sleep: async () => {} });

// Runs fn with console.error captured; returns { out, warnings }.
const quietly = async (fn) => {
  const warnings = [];
  const orig = console.error;
  console.error = (...a) => warnings.push(a.join(' '));
  try { return { out: await fn(), warnings }; } finally { console.error = orig; }
};

test('walks ?offset= pages to the end of the feed (250 items), unmarked', async () => {
  const log = [];
  const out = await fetchWalk(serve(TOTAL, log));
  assert.equal(out.length, TOTAL);
  assert.equal(out.truncated, undefined);
  assert.equal(
    log.map((r) => r.url).join(' '),
    `${FEED_URL} ${FEED_URL}?offset=100 ${FEED_URL}?offset=200`,
    'the bare feed, offset 100, offset 200, then the short page ends the walk',
  );
  assert.ok(log.every((r) => r.redirect === 'error'), "every page request carries redirect:'error'");
});

test('pauses 250 ms between pages — never before the first — and hands the pause the scan signal', async () => {
  const pauses = [];
  const controller = new AbortController();
  const out = await fetchTeamtailor(FEED_URL, {
    fetchImpl: serve(TOTAL, []),
    company: { name: 'Acme' },
    signal: controller.signal,
    sleep: async (ms, signal) => { pauses.push([ms, signal]); },
  });
  assert.equal(out.length, TOTAL);
  assert.deepEqual(pauses, [[250, controller.signal], [250, controller.signal]]);
});

test('ends on an empty page after an exact multiple of the page size (200 items, 3 requests)', async () => {
  const log = [];
  const out = await fetchWalk(serve(200, log));
  assert.equal(out.length, 200);
  assert.equal(log.length, 3);
  assert.equal(out.truncated, undefined);
});

test('a short last page wins over max_pages: no truncation mark', async () => {
  const log = [];
  const out = await fetchWalk(serve(TOTAL, log), { max_pages: 3 });
  assert.equal(out.length, TOTAL);
  assert.equal(log.length, 3);
  assert.equal(out.truncated, undefined);
});

test('marks page-cap when max_pages stops a full page, with the raise-max_pages advice', async () => {
  const log = [];
  const { out, warnings } = await quietly(() => fetchWalk(serve(TOTAL, log), { max_pages: 2 }));
  assert.equal(out.length, 200);
  assert.equal(log.length, 2);
  assert.deepEqual(out.truncated, { reason: 'page-cap', fetched: 200 });
  assert.ok(warnings.some((w) => /raise max_pages/.test(w)), JSON.stringify(warnings));
});

test('never exceeds the hard page cap on a feed that never ends', async () => {
  let requests = 0;
  const { out } = await quietly(() => fetchWalk(async (url) => {
    requests += 1;
    return { ok: true, status: 200, text: async () => feedOf(offsetOf(url), 100) };
  }, { max_pages: 100000 }));
  assert.equal(requests, 100);
  assert.equal(out.truncated?.reason, 'page-cap');
});

test('at the hard ceiling the warning does not advise raising max_pages', async () => {
  const { warnings } = await quietly(() => fetchWalk(async (url) => (
    { ok: true, status: 200, text: async () => feedOf(offsetOf(url), 100) }
  ), { max_pages: 100 }));
  assert.equal(warnings.length, 1);
  assert.doesNotMatch(warnings[0], /raise max_pages/);
  assert.match(warnings[0], /hard ceiling/);
});

test('an entry without max_pages stops at the default 20 pages', async () => {
  let requests = 0;
  const { out, warnings } = await quietly(() => fetchWalk(async (url) => {
    requests += 1;
    return { ok: true, status: 200, text: async () => feedOf(offsetOf(url), 100) }; // a board that never ends
  }));
  assert.equal(requests, 20);
  assert.equal(out.length, 2000);
  assert.equal(out.truncated?.reason, 'page-cap');
  assert.ok(warnings.some((w) => /max_pages=20/.test(w)), JSON.stringify(warnings));
});

test('a max_pages that is not a positive integer falls back to the default ceiling', async () => {
  for (const max_pages of [0, -3, 2.5, '5', null]) {
    let requests = 0;
    await quietly(() => fetchWalk(async (url) => {
      requests += 1;
      return { ok: true, status: 200, text: async () => feedOf(offsetOf(url), 100) };
    }, { max_pages }));
    assert.equal(requests, 20, `max_pages: ${JSON.stringify(max_pages)}`);
  }
});

test('stops and marks offset-ignored when a full page repeats earlier postings', async () => {
  let requests = 0;
  const { out, warnings } = await quietly(() => fetchWalk(async () => {
    requests += 1;
    return { ok: true, status: 200, text: async () => feedOf(0, 100) };
  }));
  assert.equal(out.length, 100);
  assert.equal(requests, 2);
  assert.equal(out.truncated?.reason, 'offset-ignored');
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /ignored \?offset=/);
  assert.doesNotMatch(warnings[0], /raise max_pages/);
});

test('dedups a posting the feed repeats across pages', async () => {
  const pages = [feedOf(0, 100), feedOf(99, 51)]; // item 99 appears on both pages
  let n = 0;
  const out = await fetchWalk(async () => ({ ok: true, status: 200, text: async () => pages[n++] }));
  assert.equal(out.length, 150);
  assert.equal(new Set(out.map((j) => j.url)).size, 150);
});

test('an empty <item/> still counts toward a full page', async () => {
  const pages = [feedOf(0, 99).replace('</channel>', '<item/></channel>'), feedOf(100, 5)];
  const log = [];
  const out = await fetchWalk(async (url) => {
    log.push(url);
    return { ok: true, status: 200, text: async () => pages[log.length - 1] };
  });
  assert.equal(log.length, 2);
  assert.equal(out.length, 104);
  assert.equal(out.truncated, undefined);
});

test('a full page of rows the parser drops is not a repeat: the walk goes on', async () => {
  const linkless = '<?xml version="1.0"?><rss><channel>'
    + Array.from({ length: 100 }, (_, i) => `<item><title>No link ${i}</title></item>`).join('')
    + '</channel></rss>';
  const pages = [feedOf(0, 100), linkless, feedOf(200, 7)];
  let n = 0;
  const { out } = await quietly(() => fetchWalk(async () => ({ ok: true, status: 200, text: async () => pages[n++] })));
  assert.equal(out.length, 107);
  assert.equal(n, 3);
  assert.equal(out.truncated, undefined);
});

test('a transient page-2 failure is retried and the walk completes', async () => {
  const calls = [];
  const out = await fetchWalk(async (url) => {
    const offset = offsetOf(url);
    calls.push(offset);
    if (offset === 100 && calls.filter((c) => c === 100).length === 1) {
      throw Object.assign(new Error('HTTP 503'), { status: 503, retryAfter: 0 });
    }
    return { ok: true, status: 200, text: async () => feedOf(offset, Math.max(0, Math.min(100, TOTAL - offset))) };
  });
  assert.deepEqual(calls, [0, 100, 100, 200]);
  assert.equal(out.length, TOTAL);
  assert.equal(out.truncated, undefined);
});

test('keeps earlier pages and marks fetch-error when a later page keeps failing', async () => {
  const { out, warnings } = await quietly(() => fetchWalk(async (url) => {
    if (offsetOf(url) === 100) throw Object.assign(new Error('HTTP 403 Forbidden'), { status: 403 });
    return { ok: true, status: 200, text: async () => feedOf(0, 100) };
  }));
  assert.equal(out.length, 100);
  assert.equal(out.truncated?.reason, 'fetch-error');
  assert.equal(out.truncated?.fetched, 100);
  assert.equal(warnings.length, 1);
  assert.doesNotMatch(warnings[0], /raise max_pages/);
});

test('throws when the first page fails', async () => {
  await assert.rejects(
    () => fetchWalk(async () => { throw Object.assign(new Error('HTTP 403 Forbidden'), { status: 403 }); }),
    /403/,
  );
});

test('a later page that is not a whole channel is fetch-error, not the end of the feed', async () => {
  const pages = [feedOf(0, 100), '<html>down for maintenance</html>'];
  let n = 0;
  const { out, warnings } = await quietly(() => fetchWalk(async () => ({ ok: true, status: 200, text: async () => pages[n++] })));
  assert.equal(out.length, 100);
  assert.equal(out.truncated?.reason, 'fetch-error');
  assert.equal(warnings.length, 1);
});

test('a later page cut off before </channel> is fetch-error too', async () => {
  const pages = [feedOf(0, 100), '<?xml version="1.0"?><rss version="2.0"><channel><title>Acme</title>'];
  let n = 0;
  const { out } = await quietly(() => fetchWalk(async () => ({ ok: true, status: 200, text: async () => pages[n++] })));
  assert.equal(out.length, 100);
  assert.equal(out.truncated?.reason, 'fetch-error');
});

test('a self-closing empty <channel/> on a later page ends the walk normally', async () => {
  const pages = [feedOf(0, 100), '<?xml version="1.0"?><rss version="2.0"><channel/></rss>'];
  let n = 0;
  const out = await fetchWalk(async () => ({ ok: true, status: 200, text: async () => pages[n++] }));
  assert.equal(out.length, 100);
  assert.equal(out.truncated, undefined);
  assert.equal(n, 2);
});
