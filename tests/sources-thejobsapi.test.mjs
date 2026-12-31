import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveAdapter } from '../server/lib/portals/registry.mjs';
import { FEED_URL, fetchTheJobsApi, meta } from '../server/lib/sources/thejobsapi.mjs';
import { DESCRIPTION_CAP } from '../server/lib/html-to-text.mjs';

const posting = {
  id: 123, title: 'Software Engineer', organization: 'Example', url: 'https://example.org/jobs/123',
  locations: [{ label: 'Austin, TX' }, { label: 'Dallas, TX' }], work_arrangement: 'hybrid',
  posted_at: '2026-11-04T09:30:00Z', description_text: 'Build tools.',
  salary: { min: 40, max: 42, currency: 'USD', period: 'HOUR' },
};
const response = data => ({ ok: true, json: async () => data });

test('explicit provider only, with a fixed feed endpoint', async () => {
  const { adapter, endpoint } = resolveAdapter({ provider: meta.value, api: 'https://example.org' });
  assert.equal(adapter.id, meta.value);
  assert.equal(adapter.matches({ careers_url: FEED_URL }), false);
  assert.equal(endpoint, FEED_URL);
  let called = false;
  await assert.rejects(adapter.fetch(FEED_URL + '?other=1', { fetchImpl: () => { called = true; } }), /feed URL/);
  assert.equal(called, false);
});

test('follows opaque cursors, stops on repetition and keeps employer links unique', async () => {
  const urls = [];
  const cursor = 'a&limit=1';
  const jobs = await fetchTheJobsApi(FEED_URL, {
    pageDelayMs: 0,
    fetchImpl: async (url, opts) => {
      assert.equal(opts.redirect, 'error');
      urls.push(url);
      return response({ jobs: [posting], next_cursor: cursor });
    },
  });
  assert.deepEqual(urls, [FEED_URL + '?limit=100', FEED_URL + '?limit=100&cursor=a%26limit%3D1']);
  assert.deepEqual(jobs, [{
    id: 'thejobsapi-123', title: posting.title, company: 'Example', url: posting.url,
    salary: '40–42 USD/hour', location: 'Austin, TX; Dallas, TX', isRemote: false,
    workplaceType: 'Hybrid', relocates: false, date: '2026-11-04', snippet: 'Build tools.',
    source: 'thejobsapi',
  }]);
});

test('drops unusable listings, preserves missing data and caps long descriptions', async () => {
  const remote = {
    ...posting, posted_at: null, locations: null, work_arrangement: 'remote',
    description_text: 'x'.repeat(DESCRIPTION_CAP + 1), salary: { max: 90000, currency: 'USD' },
  };
  const jobs = await fetchTheJobsApi(FEED_URL, { fetchImpl: async () => response({
    jobs: [null, {}, { ...posting, url: 'javascript:void(0)' }, { ...posting, status: 'expired' }, remote],
  }) });
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].isRemote, true);
  assert.equal(jobs[0].date, '');
  assert.equal(jobs[0].location, '');
  assert.equal(jobs[0].salary, 'up to 90000 USD');
  assert.equal(jobs[0].snippet.length, DESCRIPTION_CAP);
});

test('empty results and unexpected response shapes are distinguishable', async () => {
  assert.deepEqual(await fetchTheJobsApi(FEED_URL, { fetchImpl: async () => response({ jobs: [] }) }), []);
  await assert.rejects(fetchTheJobsApi(FEED_URL, { fetchImpl: async () => response({}) }), /jobs array/);
});

test('a later-page fetch failure keeps the jobs already fetched', async () => {
  let calls = 0;
  const jobs = await fetchTheJobsApi(FEED_URL, {
    pageDelayMs: 0,
    fetchImpl: async () => {
      calls += 1;
      if (calls === 1) return response({ jobs: [posting], next_cursor: 'page-2' });
      throw new Error('HTTP 503');
    },
  });
  assert.equal(calls, 2);
  assert.deepEqual(jobs.map(j => j.id), ['thejobsapi-123']);
});

test('a later page with an unexpected shape keeps the partials', async () => {
  let calls = 0;
  const jobs = await fetchTheJobsApi(FEED_URL, {
    pageDelayMs: 0,
    fetchImpl: async () => {
      calls += 1;
      return response(calls === 1 ? { jobs: [posting], next_cursor: 'page-2' } : { oops: true });
    },
  });
  assert.equal(calls, 2);
  assert.deepEqual(jobs.map(j => j.id), ['thejobsapi-123']);
});

test('caps a nonterminating feed and keeps one-sided and missing pay distinct', async () => {
  let calls = 0;
  const salaries = [null, { min: 10 }, { min: 20, max: 20 }, {}, { max: 50 }];
  const jobs = await fetchTheJobsApi(FEED_URL, {
    pageDelayMs: 0,
    fetchImpl: async () => {
      const id = ++calls;
      return response({
        next_cursor: String(id),
        jobs: [
          { ...posting, url: 'bad URL' },
          { ...posting, url: 'https://user@example.org/' },
          { ...posting, id, url: posting.url + id, salary: salaries[id - 1], work_arrangement: id === 1 ? 'onsite' : null },
        ],
      });
    },
  });
  assert.equal(calls, 5);
  assert.deepEqual(jobs.map(j => j.salary), ['', 'from 10', '20', '', 'up to 50']);
  assert.equal(jobs[0].workplaceType, 'Onsite');
  assert.equal(jobs[1].workplaceType, '');
});
