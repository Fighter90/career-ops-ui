// CAR-339 (parent #8222) — solidjobs reads EVERY page of the offers API.
//
// The public API holds at most `pageSize` (500) offers per response and reports
// totalCount/totalPages; the old single-fetch read one response, so a division
// with 1310 offers returned 500. Cases ported from the parent's
// tests/providers/solidjobs.test.mjs (web-ui has no probe ctx, so the
// probe-only cases are deliberately not ported). CI-isolated: injected
// fetchImpl, no network, no root.
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { fetchSolidJobs } from '../server/lib/sources/solidjobs.mjs';
import { boardTruncation } from '../server/lib/board-truncation.mjs';

const API_URL = 'https://solid.jobs/public-api/offers/it?campaign=career-ops';
const noSleep = async () => {};

// 1310 offers: 500 + 500 + 310 — the exact division size from the parent's bug.
const ALL = Array.from({ length: 1310 }, (_, i) => ({
  title: `Role ${i}`,
  url: `https://solid.jobs/o/${i}/career-ops`,
  company: 'Acme',
  locations: [],
}));

// Serves the API's real paging contract: page 0 is the bare configured URL;
// later pages carry pageSize + pageIndex (pageIndex ignored without pageSize).
function pageStub(all, requested) {
  return async (url) => {
    requested.push(url);
    const q = new URL(url).searchParams;
    const pageSize = q.has('pageSize') ? Number(q.get('pageSize')) : 500;
    const index = q.has('pageSize') ? Number(q.get('pageIndex') || 0) : 0;
    const payload = {
      jobs: all.slice(index * pageSize, (index + 1) * pageSize),
      pageIndex: index,
      pageSize,
      totalCount: all.length,
      totalPages: Math.ceil(all.length / pageSize),
    };
    return { ok: true, json: async () => payload };
  };
}

test('solidjobs: reads every page of the offers API, stops on the short last page', async () => {
  const requested = [];
  const got = await fetchSolidJobs(API_URL, {
    fetchImpl: pageStub(ALL, requested),
    sleep: noSleep,
  });
  assert.equal(got.length, 1310);
  const idx = requested.map((u) => new URL(u).searchParams.get('pageIndex'));
  assert.deepEqual(idx, [null, '1', '2']);
  // The configured query string (campaign) rides every page request.
  assert.ok(requested.every((u) => new URL(u).searchParams.get('campaign') === 'career-ops'));
  // A complete read must not be tagged as truncated.
  assert.equal(boardTruncation(got), null);
});

test('solidjobs: keeps walking past a page of repeated offers until an empty page', async () => {
  let calls = 0;
  const got = await fetchSolidJobs(API_URL, {
    sleep: noSleep,
    fetchImpl: async () => {
      calls += 1;
      const payload = calls <= 2
        ? { jobs: ALL.slice(0, 3), pageSize: 3, totalCount: 99, totalPages: 33 }
        : { jobs: [], pageSize: 3 };
      return { ok: true, json: async () => payload };
    },
  });
  assert.equal(got.length, 3);
  assert.equal(calls, 3);
});

test('solidjobs: ignores a reported totalPages and reads the offers that arrive', async () => {
  const requested = [];
  const base = pageStub(ALL, requested);
  const got = await fetchSolidJobs(API_URL, {
    sleep: noSleep,
    fetchImpl: async (u) => {
      const page = await base(u);
      const payload = { ...(await page.json()), totalPages: 1 };
      return { ok: true, json: async () => payload };
    },
  });
  assert.equal(got.length, 1310);
  assert.equal(requested.length, 3);
});

test('solidjobs: retries a transient error on a later page', async () => {
  let calls = 0;
  const requested = [];
  const base = pageStub(ALL, requested);
  const got = await fetchSolidJobs(API_URL, {
    sleep: noSleep,
    fetchImpl: async (u) => {
      calls += 1;
      if (calls === 2) {
        const err = new Error('HTTP 503');
        err.status = 503;
        throw err;
      }
      return base(u);
    },
  });
  assert.equal(got.length, 1310);
  assert.equal(calls, 4);
});

test('solidjobs: keeps collected offers when a later page fails with a permanent error', async () => {
  const requested = [];
  const base = pageStub(ALL, requested);
  const origError = console.error;
  console.error = () => {};
  let got;
  try {
    got = await fetchSolidJobs(API_URL, {
      sleep: noSleep,
      fetchImpl: async (u) => {
        if (requested.length >= 1) {
          requested.push(u);
          const err = new Error('HTTP 404');
          err.status = 404;
          throw err;
        }
        return base(u);
      },
    });
  } finally {
    console.error = origError;
  }
  assert.equal(got.length, 500);
  assert.equal(requested.length, 2);
  const t = boardTruncation(got);
  assert.ok(t, 'expected a truncation tag after a failed later page');
  assert.equal(t.reason, 'fetch-error');
  assert.equal(t.fetched, 500);
});

test('solidjobs: keeps collected offers when a later page returns a malformed body', async () => {
  const requested = [];
  const base = pageStub(ALL, requested);
  const origError = console.error;
  console.error = () => {};
  let got;
  try {
    got = await fetchSolidJobs(API_URL, {
      sleep: noSleep,
      fetchImpl: async (u) => {
        if (requested.length >= 1) {
          requested.push(u);
          return { ok: true, json: async () => ({ unexpected: true }) };
        }
        return base(u);
      },
    });
  } finally {
    console.error = origError;
  }
  assert.equal(got.length, 500);
  const t = boardTruncation(got);
  assert.ok(t, 'expected a truncation tag after a malformed later page');
  assert.equal(t.reason, 'fetch-error');
  assert.equal(t.fetched, 500);
});

test('solidjobs: propagates an abort that happens while a later page is in flight', async () => {
  const controller = new AbortController();
  const requested = [];
  const base = pageStub(ALL, requested);
  await assert.rejects(
    fetchSolidJobs(API_URL, {
      sleep: noSleep,
      signal: controller.signal,
      fetchImpl: async (u) => {
        if (requested.length >= 1) {
          controller.abort();
          const err = new Error('This operation was aborted');
          err.name = 'AbortError';
          throw err;
        }
        return base(u);
      },
    }),
    /aborted/,
  );
});

test('solidjobs: a first-page failure still throws', async () => {
  await assert.rejects(
    fetchSolidJobs(API_URL, {
      sleep: noSleep,
      fetchImpl: async () => {
        const err = new Error('HTTP 404');
        err.status = 404;
        throw err;
      },
    }),
    /HTTP 404/,
  );
});

test('solidjobs: honours max_pages on the entry and marks the board truncated', async () => {
  const requested = [];
  const origError = console.error;
  console.error = () => {};
  let got;
  try {
    got = await fetchSolidJobs(API_URL, {
      fetchImpl: pageStub(ALL, requested),
      sleep: noSleep,
      company: { name: 'SolidJobs IT', max_pages: 2 },
    });
  } finally {
    console.error = origError;
  }
  assert.equal(got.length, 1000);
  assert.equal(requested.length, 2);
  const t = boardTruncation(got);
  assert.ok(t, 'expected a truncation tag on the capped board');
  assert.equal(t.reason, 'page-cap');
  assert.equal(t.fetched, 1000);
});
