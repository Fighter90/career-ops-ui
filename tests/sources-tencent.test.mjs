/**
 * Tencent source — CI-isolated tests.
 * Uses a fake fetchImpl (no network, no parent-project dependency).
 * Parent career-ops parity (#230).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  fetchTencent,
  parseTencentResponse,
  parseCnDate,
  assertTencentUrl,
  DEFAULT_API,
  DEFAULT_MAX_PAGES,
  MAX_PAGES_CAP,
} from '../server/lib/sources/tencent.mjs';
import { tencentAdapter } from '../server/lib/portals/adapters/tencent.mjs';

// ---------------------------------------------------------------------------
// Fake response helpers
// ---------------------------------------------------------------------------

function makePost(overrides = {}) {
  return {
    PostId: '1001',
    RecruitPostName: '大模型推理工程师',
    PostURL: 'https://careers.tencent.com/jobdesc.html?postId=1001',
    CountryName: '中国',
    LocationName: '深圳',
    BGName: 'TEG',
    CategoryName: '技术',
    RequireWorkYearsName: '3年',
    Responsibility: '负责大模型推理加速。',
    LastUpdateTime: '2026年06月23日',
    ...overrides,
  };
}

function makePage(posts, count) {
  return { Data: { Posts: posts, Count: count ?? posts.length } };
}

function fakeFetch(bodies) {
  let call = 0;
  const calls = [];
  const impl = async (url, opts) => {
    calls.push({ url, opts });
    const body = bodies[Math.min(call, bodies.length - 1)];
    call++;
    return { ok: true, json: async () => body };
  };
  impl.calls = calls;
  return impl;
}

// ---------------------------------------------------------------------------
// parseCnDate
// ---------------------------------------------------------------------------

test('parseCnDate: parses the Chinese date form, NaN-safe', () => {
  assert.equal(parseCnDate('2026年06月23日'), Date.UTC(2026, 5, 23));
  assert.equal(parseCnDate('junk'), undefined);
  assert.equal(parseCnDate(''), undefined);
  assert.equal(parseCnDate(null), undefined);
});

// ---------------------------------------------------------------------------
// parseTencentResponse
// ---------------------------------------------------------------------------

test('parseTencentResponse: normalizes a post into the web-ui job shape', () => {
  const { jobs, total } = parseTencentResponse(makePage([makePost()], 4321), '腾讯');
  assert.equal(total, 4321);
  assert.equal(jobs.length, 1);
  const j = jobs[0];
  assert.equal(j.id, 'tencent-1001');
  assert.equal(j.title, '大模型推理工程师');
  assert.equal(j.company, '腾讯');
  assert.equal(j.url, 'https://careers.tencent.com/jobdesc.html?postId=1001');
  assert.equal(j.location, '中国-深圳');
  assert.equal(j.source, 'tencent');
  assert.equal(j.date, new Date(Date.UTC(2026, 5, 23)).toISOString());
  assert.match(j.snippet, /BG: TEG/);
  assert.match(j.snippet, /经验: 3年/);
});

test('parseTencentResponse: builds the URL from PostId when PostURL is absent', () => {
  const { jobs } = parseTencentResponse(makePage([makePost({ PostURL: '' })]), '腾讯');
  assert.equal(jobs[0].url, 'https://careers.tencent.com/jobdesc.html?postId=1001');
});

test('parseTencentResponse: drops posts without title or any URL; a wrong-shape envelope THROWS (Phase 2)', () => {
  const page = makePage([
    makePost({ RecruitPostName: '' }),
    makePost({ PostURL: '', PostId: null }),
    makePost(),
  ]);
  assert.equal(parseTencentResponse(page, 'x').jobs.length, 1);
  // A 200 without the documented Data.Posts[] envelope must never read as an
  // empty board — that is how a template change ships for months as "0 jobs".
  for (const bad of [null, {}, { Data: {} }, { Data: { Posts: 'nope' } }, { data: { Posts: [] } }, []]) {
    assert.throws(() => parseTencentResponse(bad, 'x'), /Tencent|Posts|Data/, JSON.stringify(bad));
  }
  // An explicit empty Posts[] is a healthy empty board.
  assert.deepEqual(parseTencentResponse({ Data: { Posts: [], Count: 0 } }, 'x'), { jobs: [], total: 0, rawCount: 0 });
});

// Parent #10124: a null Posts is an empty board only beside a zero Count
// (number or text). Number(null)/Number('') are 0 too, so those still throw.
test('parseTencentResponse: accepts Posts:null only beside a zero Count', () => {
  assert.deepEqual(parseTencentResponse({ Data: { Posts: null, Count: 0 } }, 'x'), { jobs: [], total: 0, rawCount: 0 });
  assert.deepEqual(parseTencentResponse({ Data: { Posts: null, Count: '0' } }, 'x'), { jobs: [], total: 0, rawCount: 0 });
  for (const count of [1, '5', null, '', false, undefined]) {
    assert.throws(
      () => parseTencentResponse({ Data: { Posts: null, Count: count } }, 'x'),
      /tencent: unexpected response/,
      `count ${JSON.stringify(count)}`,
    );
  }
  assert.throws(() => parseTencentResponse({ Data: { Count: 5, Posts: null } }, 'x'), /tencent: unexpected response/);
});

test('parseTencentResponse: a missing/blank Count reads as an UNKNOWN total, not 0', () => {
  // total=Infinity is the sentinel: the paginator must not stop after page 1
  // just because the server omitted Count — only a short/empty page ends it.
  const { total } = parseTencentResponse({ Data: { Posts: [makePost()] } }, 'x');
  assert.equal(total, Infinity);
  const { total: t2 } = parseTencentResponse({ Data: { Posts: [makePost()], Count: 'nonsense' } }, 'x');
  assert.equal(t2, Infinity);
  const { total: t3 } = parseTencentResponse(makePage([makePost()], 4321), 'x');
  assert.equal(t3, 4321);
});

// ---------------------------------------------------------------------------
// assertTencentUrl — SSRF guard
// ---------------------------------------------------------------------------

test('assertTencentUrl: accepts the pinned host, rejects others', () => {
  assert.equal(assertTencentUrl(DEFAULT_API), DEFAULT_API);
  assert.throws(() => assertTencentUrl('https://evil.com/api'), /untrusted hostname/);
  assert.throws(() => assertTencentUrl('http://careers.tencent.com/api'), /HTTPS/);
  assert.throws(() => assertTencentUrl('not a url'), /invalid URL/);
});

// ---------------------------------------------------------------------------
// fetchTencent — pagination, keyword config, mid-run failure
// ---------------------------------------------------------------------------

test('fetchTencent: GETs the Query API with keyword + pageIndex params', async () => {
  const fetchImpl = fakeFetch([makePage([makePost()], 1)]);
  const jobs = await fetchTencent(DEFAULT_API, {
    fetchImpl,
    company: { name: '腾讯', keywords: ['AI'] },
  });
  assert.equal(jobs.length, 1);
  assert.equal(fetchImpl.calls.length, 1);
  const u = new URL(fetchImpl.calls[0].url);
  assert.equal(u.hostname, 'careers.tencent.com');
  assert.equal(u.searchParams.get('keyword'), 'AI');
  assert.equal(u.searchParams.get('pageIndex'), '1');
  assert.equal(u.searchParams.get('pageSize'), '100');
});

test('fetchTencent: paginates while pages are full, dedupes by URL across keywords', async () => {
  const page1 = makePage(
    Array.from({ length: 100 }, (_, i) => makePost({ PostId: `p-${i}`, PostURL: '' })),
    150,
  );
  // Page 2 half-repeats page 1's ids (p-0 … p-24) — the repeats must dedupe.
  const page2 = makePage(
    Array.from({ length: 50 }, (_, i) =>
      makePost({ PostId: i < 25 ? `p-${i}` : `n-${i}`, PostURL: '' })),
    150,
  );
  const fetchImpl = fakeFetch([page1, page2]);
  const jobs = await fetchTencent(DEFAULT_API, { fetchImpl });
  assert.equal(fetchImpl.calls.length, 2);
  assert.equal(jobs.length, 125); // 100 + 25 new, 25 duplicates dropped
  assert.equal(jobs.truncated, undefined, 'a fully read board stays unmarked');
});

test('fetchTencent: first-request failure throws; mid-run blip keeps collected jobs', async () => {
  const failing = async () => ({ ok: false, status: 503 });
  await assert.rejects(() => fetchTencent(DEFAULT_API, { fetchImpl: failing }), /HTTP 503/);

  const fullPage = makePage(
    Array.from({ length: 100 }, (_, i) => makePost({ PostId: `q-${i}`, PostURL: '' })),
    250,
  );
  let call = 0;
  const blippy = async () => {
    call++;
    if (call === 1) return { ok: true, json: async () => fullPage };
    return { ok: false, status: 429 };
  };
  const jobs = await fetchTencent(DEFAULT_API, { fetchImpl: blippy });
  assert.equal(jobs.length, 100);
  // The rest of the board was never read: the result says so, so the scan logs
  // it partial instead of reachable (parent #7040 — lib/board-truncation.mjs).
  assert.equal(jobs.truncated?.reason, 'fetch-error', JSON.stringify(jobs.truncated));
  assert.equal(jobs.truncated.fetched, 100);
});

test('fetchTencent: a full page cut by max_pages marks the board page-cap', async () => {
  // The source still had more (Count 500) and the page was full by the
  // source's own row count, so max_pages — not the board — ended the walk
  // (parent #7129).
  const fullPage = makePage(
    Array.from({ length: 100 }, (_, i) => makePost({ PostId: `cap-${i}`, PostURL: '' })),
    500,
  );
  const fetchImpl = fakeFetch([fullPage]);
  const jobs = await fetchTencent(DEFAULT_API, { fetchImpl, company: { keywords: ['AI'], max_pages: 1 } });
  assert.equal(fetchImpl.calls.length, 1);
  assert.equal(jobs.length, 100);
  assert.equal(jobs.truncated?.reason, 'page-cap', JSON.stringify(jobs.truncated));
  assert.equal(jobs.truncated.fetched, 100);
});

test('fetchTencent: a short page at max_pages is the end of the board — no mark', async () => {
  // A short RAW page is the board's natural end, even at the cap (parent #7129).
  const shortPage = makePage(
    Array.from({ length: 50 }, (_, i) => makePost({ PostId: `short-${i}`, PostURL: '' })),
    500,
  );
  const fetchImpl = fakeFetch([shortPage]);
  const jobs = await fetchTencent(DEFAULT_API, { fetchImpl, company: { keywords: ['AI'], max_pages: 1 } });
  assert.equal(jobs.length, 50);
  assert.equal(jobs.truncated, undefined, JSON.stringify(jobs.truncated));
});

test('fetchTencent: a full page cut by max_pages marks page-cap when the source sends no Count', async () => {
  // No Count reads as an unknown total, so the fullness test is the source's
  // own raw row count — still a cap stop, and still marked (parent #7129).
  const fullNoCount = { Data: { Posts: Array.from({ length: 100 }, (_, i) => makePost({ PostId: `nc-${i}`, PostURL: '' })) } };
  const fetchImpl = fakeFetch([fullNoCount]);
  const jobs = await fetchTencent(DEFAULT_API, { fetchImpl, company: { keywords: ['AI'], max_pages: 1 } });
  assert.equal(jobs.length, 100);
  assert.equal(jobs.truncated?.reason, 'page-cap', JSON.stringify(jobs.truncated));
  assert.equal(jobs.truncated.fetched, 100);
});

test('fetchTencent: honors max_pages from the company entry', async () => {
  const fullPage = makePage(
    Array.from({ length: 100 }, (_, i) => makePost({ PostId: `m-${i}`, PostURL: '' })),
    1000,
  );
  const fetchImpl = fakeFetch([fullPage]);
  await fetchTencent(DEFAULT_API, { fetchImpl, company: { max_pages: 2 } });
  assert.equal(fetchImpl.calls.length, 2);
});

// ── Parent #10124: retry / keep partials when a response is not a board ──

test('fetchTencent: retries a response that is not a board before failing', async () => {
  let asked = 0;
  const fetchImpl = async () => {
    asked += 1;
    return { ok: true, json: async () => (asked === 1
      ? { code: 429, message: 'too many requests' }
      : makePage([makePost({ PostId: 'retry-1' })], 1)) };
  };
  const sleeps = [];
  const jobs = await fetchTencent(DEFAULT_API, {
    fetchImpl, company: { name: '腾讯', keywords: ['AI'] }, sleep: async (ms) => { sleeps.push(ms); },
  });
  assert.equal(jobs.length, 1);
  assert.equal(asked, 2);
  assert.ok(sleeps.length >= 1 && sleeps[0] > 0);
});

test('fetchTencent: a first response that is not a board fails the board', async () => {
  const fetchImpl = async () => ({ ok: true, json: async () => ({}) });
  await assert.rejects(
    () => fetchTencent(DEFAULT_API, { fetchImpl, company: { name: '腾讯', keywords: ['AI'] }, sleep: async () => {} }),
    /tencent: unexpected response/,
  );
});

test('fetchTencent: a later bad-shape response keeps earlier jobs and marks the board partial', async () => {
  const fetchImpl = async (url) => {
    const keyword = new URL(url).searchParams.get('keyword');
    return { ok: true, json: async () => (keyword === 'AI'
      ? makePage([makePost({ PostId: 'keep-1' })], 1)
      : {}) };
  };
  const lines = [];
  const orig = console.error;
  console.error = (...a) => { lines.push(a.join(' ')); };
  let jobs;
  try {
    jobs = await fetchTencent(DEFAULT_API, {
      fetchImpl,
      company: { name: '腾讯', keywords: ['AI', '大模型'] },
      sleep: async () => {},
    });
  } finally { console.error = orig; }
  assert.equal(jobs.length, 1);
  assert.deepEqual(jobs.truncated, { fetched: 1, reason: 'unrecognised-page' });
  assert.ok(lines.some((l) => l.includes('was not a board')), lines.join('\n'));
});

test('fetchTencent: a later fetch error marks the collected jobs partial', async () => {
  const fetchImpl = async (url) => {
    const keyword = new URL(url).searchParams.get('keyword');
    return keyword === 'AI'
      ? { ok: true, json: async () => makePage([makePost({ PostId: 'keep-2' })], 1) }
      : { ok: false, status: 503 };
  };
  let jobs;
  const orig = console.error;
  console.error = () => {};
  try {
    jobs = await fetchTencent(DEFAULT_API, {
      fetchImpl,
      company: { name: '腾讯', keywords: ['AI', '大模型'] },
      sleep: async () => {},
    });
  } finally { console.error = orig; }
  assert.equal(jobs.length, 1);
  assert.deepEqual(jobs.truncated, { fetched: 1, reason: 'fetch-error' });
});

test('fetchTencent: a first HTML response fails the board', async () => {
  const fetchImpl = async () => ({ ok: true, json: async () => { throw new SyntaxError('Unexpected token < in JSON'); } });
  await assert.rejects(
    () => fetchTencent(DEFAULT_API, { fetchImpl, company: { name: '腾讯', keywords: ['AI'] }, sleep: async () => {} }),
    /non-JSON 2xx response|Unexpected token/,
  );
});

// ── Phase 2 (v1.242.0): max_pages clamping + unknown-total pagination ──

test('max_pages below 1 (0.5, 0, garbage) must never mean "zero requests"', async () => {
  // Count far beyond any page walk: the ONLY stop is max_pages itself, so the
  // request count directly exposes the resolved cap.
  const fullPage = makePage(
    Array.from({ length: 100 }, (_, i) => makePost({ PostId: `c-${i}`, PostURL: '' })),
    100_000_000,
  );
  for (const bad of [0.5, 0, -3, 'nonsense', null]) {
    const fetchImpl = fakeFetch([fullPage]);
    await fetchTencent(DEFAULT_API, { fetchImpl, company: { max_pages: bad } });
    assert.ok(
      fetchImpl.calls.length >= DEFAULT_MAX_PAGES,
      `max_pages=${JSON.stringify(bad)} must fall back to the default, got ${fetchImpl.calls.length} requests`,
    );
  }
});

test('max_pages is bounded above by MAX_PAGES_CAP', async () => {
  const fullPage = makePage(
    Array.from({ length: 100 }, (_, i) => makePost({ PostId: `cap-${i}`, PostURL: '' })),
    10 ** 9,
  );
  const fetchImpl = fakeFetch([fullPage]);
  await fetchTencent(DEFAULT_API, { fetchImpl, company: { max_pages: 100_000 } });
  assert.equal(fetchImpl.calls.length, MAX_PAGES_CAP);
});

test('a missing Count keeps paginating until a short page (not stopping after page 1)', async () => {
  // Page 1 carries NO Count (unknown total → keep walking); page 2 reports
  // the real total, which ends the walk after 2 requests.
  const p1 = { Data: { Posts: Array.from({ length: 100 }, (_, i) => makePost({ PostId: `k1-${i}`, PostURL: '' })) } };
  const p2 = makePage(Array.from({ length: 40 }, (_, i) => makePost({ PostId: `k2-${i}`, PostURL: '' })), 140);
  const fetchImpl = fakeFetch([p1, p2]);
  const jobs = await fetchTencent(DEFAULT_API, { fetchImpl });
  assert.equal(fetchImpl.calls.length, 2, 'page 2 must be requested even without a Count');
  assert.equal(jobs.length, 140);
});

test('a missing Count with always-full pages runs to max_pages (bounded)', async () => {
  const fullPage = { Data: { Posts: Array.from({ length: 100 }, (_, i) => makePost({ PostId: `u-${i}`, PostURL: '' })) } };
  const fetchImpl = fakeFetch([fullPage]);
  await fetchTencent(DEFAULT_API, { fetchImpl, company: { max_pages: 3 } });
  assert.equal(fetchImpl.calls.length, 3);
});

// ---------------------------------------------------------------------------
// Adapter contract
// ---------------------------------------------------------------------------

test('tencentAdapter: matches provider or careers.tencent.com host, endpoint pinned', () => {
  assert.equal(tencentAdapter.id, 'tencent');
  assert.ok(tencentAdapter.matches({ provider: 'tencent' }));
  assert.ok(tencentAdapter.matches({ careers_url: 'https://careers.tencent.com/search.html' }));
  assert.ok(!tencentAdapter.matches({ careers_url: 'https://zhaopin.meituan.com/web/social' }));
  assert.ok(!tencentAdapter.matches({ careers_url: 'https://evil.com/careers.tencent.com' }));
  assert.equal(tencentAdapter.buildEndpoint({ provider: 'tencent' }), DEFAULT_API);
});
