/**
 * Workday source — CI-isolated tests for the v1.242.0 Phase-2 items:
 *   - the documented CXS envelope ({ jobPostings }) is REQUIRED: a 200 with a
 *     null or jobs-less body throws a labelled error (was: raw TypeError /
 *     silent []);
 *   - pagination: offset loop past the first 100 postings, stop on a short RAW
 *     page, bounded by a page cap, later-page failure keeps partials;
 *   - a real 404/410 throws (status intact) so the scanner's 404 quarantine is
 *     reachable — the old graceful [] made dead boards read as empty;
 *   - `date` is YYYY-MM-DD-or-empty (relative prose is not fabricable).
 *
 * Fake fetchImpl, no network. The CAPTCHA/4xx fallback semantics themselves are
 * covered by tests/workday-fallback.test.mjs (untouched).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  fetchWorkday,
  workdayPostingId,
  workdayBoardSlug,
  MAX_PAGES,
  MAX_DETAIL_REQUESTS,
} from '../server/lib/sources/workday.mjs';

const API = 'https://acme.wd1.myworkdayjobs.com/wday/cxs/acme/careers/jobs';

/** A list-endpoint row. */
const row = (i, locationsText = 'Austin, TX') => ({
  title: `Role ${i}`,
  externalPath: `/job/x/R${i}`,
  locationsText,
  bulletFields: ['x', `REQ-${i}`],
  postedOn: 'Posted 3 Days Ago',
});

/** POST-transport serving one body per offset, in request order. */
function pagedTransport(pages, details = {}) {
  const posts = [];
  const detailUrls = [];
  const impl = async (url, init = {}) => {
    if ((init.method || 'GET').toUpperCase() === 'POST') {
      const offset = JSON.parse(init.body).offset;
      posts.push(offset);
      // The last page repeats when the array is exhausted (mirrors the
      // thehub fakeFetch idiom) — lets the always-full-board cap test run.
      const page = pages[Math.min(posts.length, pages.length) - 1];
      if (page && page.__status) {
        return { ok: false, status: page.__status, json: async () => ({}) };
      }
      if (page && page.__jsonThrows) {
        return { ok: true, status: 200, json: async () => { throw new Error('Unexpected token <'); } };
      }
      if (page && page.__body !== undefined) {
        return { ok: true, status: 200, json: async () => page.__body };
      }
      return { ok: true, status: 200, json: async () => ({ jobPostings: page || [] }) };
    }
    detailUrls.push(url);
    const path = new URL(url).pathname.replace(/^\/wday\/cxs\/[^/]+\/[^/]+/, '');
    const doc = details[path];
    if (!doc) return { ok: false, status: 404, json: async () => ({}) };
    return { ok: true, status: 200, json: async () => doc };
  };
  return { impl, posts, detailUrls };
}

// ── envelope required / null guard ──────────────────────────────────────────

test('a 200 with a null body throws a labelled error (was: raw TypeError)', async () => {
  const { impl } = pagedTransport([{ __body: null }]);
  await assert.rejects(
    () => fetchWorkday(API, { fetchImpl: impl, resolveMultiLocation: false }),
    (err) => {
      assert.match(err.message, /Workday/);
      assert.match(err.message, /null/);
      return true;
    },
  );
});

test('a 200 without jobPostings throws on page 1 even when strict is false', async () => {
  for (const body of [{ total: 3, jobPostings: null }, {}, { error: 'captcha' }]) {
    const { impl } = pagedTransport([{ __body: body }]);
    await assert.rejects(
      () => fetchWorkday(API, { fetchImpl: impl, resolveMultiLocation: false }),
      (err) => {
        assert.match(err.message, /Workday/);
        assert.match(err.message, /jobPostings/);
        return true;
      },
      `expected a throw for body ${JSON.stringify(body)}`,
    );
  }
});

test('a valid envelope still parses (guard is shape-only, not presence-forcing)', async () => {
  const { impl } = pagedTransport([[row(1)]]);
  const jobs = await fetchWorkday(API, { fetchImpl: impl, resolveMultiLocation: false });
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].title, 'Role 1');
});

// ── pagination ──────────────────────────────────────────────────────────────

test('pagination walks offsets and stops on a short RAW page', async () => {
  const { impl, posts } = pagedTransport([
    Array.from({ length: 100 }, (_, i) => row(i)),
    Array.from({ length: 100 }, (_, i) => row(100 + i)),
    Array.from({ length: 40 }, (_, i) => row(200 + i)),
  ]);
  const jobs = await fetchWorkday(API, { fetchImpl: impl, resolveMultiLocation: false });
  assert.deepEqual(posts, [0, 100, 200], 'POSTs offset 0, 100, 200');
  assert.equal(jobs.length, 240);
  assert.equal(jobs.at(-1).title, 'Role 239');
  assert.equal(jobs.truncated, undefined, 'a short page is the board\'s natural end, not a partial read');
});

// CAR-255 parity (upstream workday #6672) — the page cap leaving a full last
// page behind is a partial read, reported in the canonical shape instead of
// returning a silent prefix.
test('pagination stops at the page cap when every page comes back full', async () => {
  const { impl, posts } = pagedTransport([
    Array.from({ length: 100 }, (_, i) => row(i)),
  ]);
  const jobs = await fetchWorkday(API, { fetchImpl: impl, resolveMultiLocation: false });
  assert.equal(posts.length, MAX_PAGES);
  assert.equal(jobs.length, MAX_PAGES * 100);
  assert.deepEqual(jobs.truncated, { reason: 'page-cap', fetched: MAX_PAGES * 100 }, 'the cap stop is reported');
});

test('a later-page failure stop is not a cap stop — no truncation mark', async () => {
  const { impl } = pagedTransport([
    Array.from({ length: 100 }, (_, i) => row(i)),
    { __status: 503 },
  ]);
  const jobs = await fetchWorkday(API, { fetchImpl: impl, resolveMultiLocation: false });
  assert.equal(jobs.truncated, undefined, 'a fetch failure keeps partials without the cap mark');
});

test('a later-page HTTP failure keeps the collected pages and logs', async () => {
  const { impl } = pagedTransport([
    Array.from({ length: 100 }, (_, i) => row(i)),
    { __status: 503 },
  ]);
  const errs = [];
  const orig = console.error;
  console.error = (...a) => errs.push(a.join(' '));
  let jobs;
  try {
    jobs = await fetchWorkday(API, { fetchImpl: impl, resolveMultiLocation: false });
  } finally {
    console.error = orig;
  }
  assert.equal(jobs.length, 100, 'page 1 survives a page-2 outage');
  assert.match(errs.join(' '), /workday/);
});

test('a later-page malformed body keeps the collected pages', async () => {
  const { impl } = pagedTransport([
    Array.from({ length: 100 }, (_, i) => row(i)),
    { __body: { broken: true } },
  ]);
  const errs = [];
  const orig = console.error;
  console.error = (...a) => errs.push(a.join(' '));
  let jobs;
  try {
    jobs = await fetchWorkday(API, { fetchImpl: impl, resolveMultiLocation: false });
  } finally {
    console.error = orig;
  }
  assert.equal(jobs.length, 100);
  assert.match(errs.join(' '), /workday/);
});

test('detail-request spend carries across pages (board-wide cap)', async () => {
  const placeholders = (from, to) => Array.from({ length: to - from }, (_, i) => row(from + i, '9 Locations'));
  const details = {};
  for (let i = 0; i < MAX_DETAIL_REQUESTS + 50; i++) details[`/job/x/R${i}`] = { jobPostingInfo: { location: `City ${i}` } };
  const { impl, detailUrls } = pagedTransport(
    [placeholders(0, 150), placeholders(150, MAX_DETAIL_REQUESTS + 50)],
    details,
  );
  const jobs = await fetchWorkday(API, { fetchImpl: impl });
  assert.equal(detailUrls.length, MAX_DETAIL_REQUESTS, 'the cap bounds the whole board, not one page');
  const lastResolved = jobs[MAX_DETAIL_REQUESTS - 1].location;
  assert.match(lastResolved, /^City /);
  assert.equal(jobs.at(-1).location, '9 Locations', 'past the cap the placeholder stays visible');
});

// ── 404/410 → throw (quarantine reachable) ──────────────────────────────────

test('a 404 throws with its status (default mode) so the scanner can quarantine', async () => {
  const { impl, posts } = pagedTransport([{ __status: 404 }]);
  await assert.rejects(
    () => fetchWorkday(API, { fetchImpl: impl, resolveMultiLocation: false }),
    (err) => {
      assert.equal(err.status, 404);
      return true;
    },
  );
  assert.deepEqual(posts, [0]);
});

test('a 410 throws with its status (default mode)', async () => {
  const { impl } = pagedTransport([{ __status: 410 }]);
  await assert.rejects(
    () => fetchWorkday(API, { fetchImpl: impl, resolveMultiLocation: false }),
    (err) => err.status === 410,
  );
});

// ── date contract ───────────────────────────────────────────────────────────

test('relative prose postedOn emits date:"" (an absolute date comes from the detail doc)', async () => {
  const { impl } = pagedTransport([[row(1)]]);
  const jobs = await fetchWorkday(API, { fetchImpl: impl, resolveMultiLocation: false });
  assert.equal(jobs[0].date, '');
});

test('a "Posted 30+ Days Ago" posting carries minAgeDays: 30 and still no synthetic date', async () => {
  const stale = { ...row(2), postedOn: 'Posted 30+ Days Ago' };
  const { impl } = pagedTransport([[stale]]);
  const jobs = await fetchWorkday(API, { fetchImpl: impl, resolveMultiLocation: false });
  assert.equal(jobs[0].date, '');
  assert.equal(jobs[0].minAgeDays, 30);
  const { impl: impl2 } = pagedTransport([[row(1)]]);
  const fresh = await fetchWorkday(API, { fetchImpl: impl2, resolveMultiLocation: false });
  assert.ok(!('minAgeDays' in fresh[0]), 'an exactly-dated prose row carries no lower bound');
});

// ── Parent #7347: a posting's ATS-native listingIdentity ────────────────────
// The site the posting was read from (`<tenant>/<instance>/<site>`) and its id
// on that site: the requisition token WITH its "-N" suffix, then the place
// segment as the path writes it. It rides the rows; web-ui's scanner still
// dedups by URL key, so this completes the contract rather than changing a run.

test('workdayPostingId: <token with its suffix>:<place segment> from /job/<place>/<title>_<token>', () => {
  assert.equal(workdayPostingId('/job/San-Francisco/Sr-Associate--Corporate-Strategy_R167982-1'), 'R167982-1:San-Francisco');
  assert.equal(workdayPostingId('/job/Bentonville/Associate_R-2593225-1'), 'R-2593225-1:Bentonville');
  assert.equal(workdayPostingId('/job/X/Role_R100/'), 'R100:X', 'a trailing slash keeps the id');
  assert.equal(workdayPostingId('/job/S%C3%A3o-Paulo/A_R50'), 'R50:S%C3%A3o-Paulo', 'percent-encoding kept as written');
  // The title slug moves, the id does not; the place and the suffix do.
  assert.equal(
    workdayPostingId('/job/SF/Associate--Strategy_R1'),
    workdayPostingId('/job/SF/Sr-Associate--Strategy_R1'),
  );
  assert.equal(workdayPostingId('/job/X/Role_Name_R100'), 'Name_R100:X', 'first underscore, as the requisition token');
  assert.equal(workdayPostingId('/job/X/Role_r100'), 'r100:X', 'case is kept');
  assert.deepEqual(
    [workdayPostingId('/job/X/A_R10'), workdayPostingId('/job/X/A_R10-1'), workdayPostingId('/job/Y/A_R10')],
    ['R10:X', 'R10-1:X', 'R10:Y'],
  );
});

test('workdayBoardSlug: tenant and site from the CXS path, the pod from the host; an unshaped host gives none', () => {
  assert.equal(workdayBoardSlug('https://acme.wd1.myworkdayjobs.com/wday/cxs/acme/careers/jobs'), 'acme/wd1/careers');
  assert.equal(workdayBoardSlug('https://wd3.myworkdaysite.com/wday/cxs/acme/careers/jobs'), 'acme/wd3/careers');
  // A host whose second label is not a Workday pod cannot name a board.
  assert.equal(workdayBoardSlug('https://acme.example.myworkdayjobs.com/wday/cxs/acme/careers/jobs'), undefined);
  assert.equal(workdayBoardSlug('https://acme.wd1.myworkdayjobs.com/not-a-cxs-path'), undefined);
  assert.equal(workdayBoardSlug('not a url'), undefined);
});

test('workdayPostingId: no place segment or no valid token gives no identity', () => {
  for (const path of [
    '/job/Remote/Data_Scientist',
    '/job/board/real-job',
    '/job/X/a_b',
    'not a path',
    '/job/Role_R100',
    '/jobs/X/Role_R100',
    '/job/X/Y/Role_R100',
    '/job//Role_R100',
    '',
    null,
    42,
  ]) {
    assert.equal(workdayPostingId(path), undefined, `${JSON.stringify(path)}`);
  }
});

test('fetchWorkday: rows carry workday/<tenant>/<instance>/<site> and their posting id', async () => {
  const { impl } = pagedTransport([[
    { title: 'Role 1', externalPath: '/job/x/Role_R100', locationsText: 'Austin, TX' },
    { title: 'No token', externalPath: '/job/Remote/Data_Scientist', locationsText: 'Remote' },
  ]]);
  const jobs = await fetchWorkday(API, { fetchImpl: impl, resolveMultiLocation: false });
  assert.deepEqual(jobs[0].listingIdentity, {
    ats_provider: 'workday',
    board_slug: 'acme/wd1/careers',
    posting_id: 'R100:x',
  });
  assert.equal('listingIdentity' in jobs[1], false, 'a posting with no recoverable token keeps URL dedup');
});

test('fetchWorkday: two sites of one tenant are two boards; a myworkdaysite board names its own parts', async () => {
  const OTHER = 'https://acme.wd1.myworkdayjobs.com/wday/cxs/acme/careers_intl/jobs';
  const one = [{ title: 'Role 90', externalPath: '/job/B/A_R90', locationsText: 'Berlin' }];
  const a = await fetchWorkday(API, { fetchImpl: pagedTransport([one]).impl, resolveMultiLocation: false });
  const b = await fetchWorkday(OTHER, { fetchImpl: pagedTransport([one]).impl, resolveMultiLocation: false });
  assert.deepEqual([a[0].listingIdentity.board_slug, b[0].listingIdentity.board_slug], ['acme/wd1/careers', 'acme/wd1/careers_intl']);
  assert.equal(a[0].listingIdentity.posting_id, b[0].listingIdentity.posting_id, 'the same req is one id on both sites');

  const SITEROW = { title: 'Test Lead', externalPath: '/job/Remote-Poland/Test-Lead_ATCI-456', locationsText: 'Remote, Poland' };
  const site = await fetchWorkday('https://wd3.myworkdaysite.com/wday/cxs/acme/careers/jobs', {
    fetchImpl: pagedTransport([[SITEROW]]).impl,
    resolveMultiLocation: false,
  });
  assert.deepEqual(site[0].listingIdentity, {
    ats_provider: 'workday',
    board_slug: 'acme/wd3/careers',
    posting_id: 'ATCI-456:Remote-Poland',
  });
});
