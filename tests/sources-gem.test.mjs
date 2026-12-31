/**
 * Gem source (parent career-ops `providers/gem.mjs` parity). Per-tenant board
 * on the shared public jobs.gem.com GraphQL *batch* endpoint. CI-isolated —
 * every network call goes through a fake fetchImpl, nothing hits the wire.
 *
 * Covers the parent's meaningful cases: board-id resolution + host-spoof
 * rejection, the JobBoardList → (single batched) ExternalJobPostingQuery
 * two-call shape, extId-based URL construction, location folding (name +
 * Remote), firstPublishedTsSec (unix SECONDS) → date, HTML→text description
 * into snippet, graceful degradation when the detail batch fails or returns a
 * non-array, extId (not position) matching, and the SSRF host guard.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  meta,
  fetchGem,
  resolveGemRestUrl,
  parseGemRestResponse,
  parseGemPostings,
  buildJobDescriptionText,
  resolveBoardId,
  assertGemUrl,
  GEM_API_URL,
} from '../server/lib/sources/gem.mjs';
import { gemAdapter } from '../server/lib/portals/adapters/gem.mjs';

// A Response-like fake for http-json's fetchJson (needs { ok, status, json }).
const ok = (body) => ({ ok: true, status: 200, json: async () => body });

const LIST_RESPONSE = [{
  data: {
    oatsExternalJobPostings: {
      jobPostings: [
        {
          id: 'T2F0c0pvYlBvc3Q6MQ==',
          extId: '1001',
          title: 'AI Engineer',
          locations: [
            { name: 'San Francisco', isRemote: false },
            { isRemote: true },
          ],
          job: { department: { name: 'Engineering' }, locationType: 'HYBRID', employmentType: 'FULL_TIME' },
        },
        {
          // no extId → dropped by the extId+title guard
          id: 'T2F0c0pvYlBvc3Q6Mg==',
          extId: '',
          title: 'Should be dropped (no extId)',
        },
      ],
    },
  },
}];

const DETAIL_RESPONSE = [{
  data: {
    oatsExternalJobPosting: {
      extId: '1001',
      firstPublishedTsSec: 1700000000,
      descriptionHtml: '<p>Build &amp; ship <strong>AI</strong> tools.</p><ul><li>Own the roadmap</li></ul>',
    },
  },
}];

// A fetchImpl that answers JobBoardList vs ExternalJobPostingQuery by inspecting
// the posted body, and records each call for shape assertions.
function makeFetchImpl(calls, { detail = DETAIL_RESPONSE } = {}) {
  return async (url, opts) => {
    calls.push({ url, opts });
    const op = JSON.parse(opts.body)[0].operationName;
    return ok(op === 'JobBoardList' ? LIST_RESPONSE : detail);
  };
}

test('meta: gem / Gem / en', () => {
  assert.deepEqual(meta, { value: 'gem', label: 'Gem', region: 'en' });
});

test('resolveBoardId: parses jobs.gem.com/<boardId>, rejects spoofed hosts + non-strings', () => {
  assert.equal(resolveBoardId('https://jobs.gem.com/retool'), 'retool');
  assert.equal(resolveBoardId('https://jobs.gem.com/retool/1001'), 'retool');
  // path/query/suffix spoofs — a raw substring match would wrongly claim these
  assert.equal(resolveBoardId('https://evil.example/jobs.gem.com/retool'), null);
  assert.equal(resolveBoardId('https://evil.example/careers?x=jobs.gem.com/retool'), null);
  assert.equal(resolveBoardId('https://jobs.gem.com.evil.example/retool'), null);
  // non-gem / missing / non-string
  assert.equal(resolveBoardId('https://example.com/careers'), null);
  assert.equal(resolveBoardId(''), null);
  assert.equal(resolveBoardId(null), null);
  assert.equal(resolveBoardId(42), null);
});

test('assertGemUrl: pins host to jobs.gem.com + HTTPS', () => {
  assert.equal(assertGemUrl(`${GEM_API_URL}?board=retool`), `${GEM_API_URL}?board=retool`);
  assert.throws(() => assertGemUrl('https://evil.com/api/public/graphql/batch'), /untrusted hostname/);
  assert.throws(() => assertGemUrl('http://jobs.gem.com/api/public/graphql/batch'), /must use HTTPS/);
  assert.throws(() => assertGemUrl('not-a-url'), /invalid URL/);
});

test('adapter: matches jobs.gem.com host (+ provider flag), rejects spoofs; buildEndpoint → ?board=', () => {
  assert.ok(gemAdapter.matches({ careers_url: 'https://jobs.gem.com/retool' }));
  assert.ok(gemAdapter.matches({ provider: 'gem', careers_url: 'https://jobs.gem.com/retool' }));
  assert.equal(gemAdapter.matches({ careers_url: 'https://example.com/careers' }), false);
  assert.equal(gemAdapter.matches({ careers_url: 'https://jobs.gem.com.evil.example/retool' }), false);
  assert.equal(gemAdapter.matches({ provider: 'gem' }), false); // provider set but no resolvable board

  assert.equal(
    gemAdapter.buildEndpoint({ careers_url: 'https://jobs.gem.com/retool' }),
    'https://jobs.gem.com/api/public/graphql/batch?board=retool',
  );
  assert.equal(gemAdapter.buildEndpoint({ careers_url: 'https://example.com/careers' }), null);
});

test('buildJobDescriptionText: intro+body+outro then labeled compensation; absent fields dropped', () => {
  const posting = {
    jobPostSectionHtml: { introHtml: '<p>Intro.</p>', outroHtml: '<p>Outro.</p>' },
    descriptionHtml: '<p>Body &amp; more.</p>',
    compensationHtml: '<p>$100k</p>',
  };
  assert.equal(buildJobDescriptionText(posting), 'Intro.\n\nBody & more.\n\nOutro.\n\nCompensation: $100k');
  // description-only posting renders as plain text, no gaps
  assert.equal(buildJobDescriptionText({ descriptionHtml: '<p>Just body</p>' }), 'Just body');
  assert.equal(buildJobDescriptionText({}), '');
});

test('fetchGem: 2 POSTs to the batch endpoint, redirect:error, single JobBoardList then one detail op per extId', async () => {
  const calls = [];
  const jobs = await fetchGem(`${GEM_API_URL}?board=retool`, {
    fetchImpl: makeFetchImpl(calls),
    company: { name: 'Retool' },
  });

  assert.equal(calls.length, 2, 'exactly 2 calls');
  assert.ok(calls.every((c) => c.url === GEM_API_URL), 'both POST to the batch endpoint');
  assert.ok(calls.every((c) => c.opts.method === 'POST'), 'both POST');
  assert.ok(calls.every((c) => c.opts.redirect === 'error'), 'redirect:error SSRF guard on both');

  const listBody = JSON.parse(calls[0].opts.body);
  assert.equal(listBody.length, 1);
  assert.equal(listBody[0].operationName, 'JobBoardList');
  assert.equal(listBody[0].variables.boardId, 'retool');

  const detailBody = JSON.parse(calls[1].opts.body);
  assert.equal(detailBody.length, 1, 'one op for the one valid extId');
  assert.equal(detailBody[0].operationName, 'ExternalJobPostingQuery');
  assert.equal(detailBody[0].variables.boardId, 'retool');
  assert.equal(detailBody[0].variables.extId, '1001');
  assert.ok(calls[1].opts.body.includes('descriptionHtml'), 'detail query asks for descriptionHtml');

  // Normalization — no-extId posting dropped, valid one mapped.
  assert.equal(jobs.length, 1);
  const j = jobs[0];
  assert.equal(j.id, 'gem-1001');
  assert.equal(j.title, 'AI Engineer');
  assert.equal(j.company, 'Retool');
  assert.equal(j.url, 'https://jobs.gem.com/retool/1001');
  assert.equal(j.location, 'San Francisco · Remote'); // name + isRemote folded, deduped
  assert.equal(j.isRemote, true); // a remote location present
  assert.equal(j.workplaceType, 'Hybrid'); // from job.locationType
  assert.equal(j.relocates, false);
  assert.equal(j.salary, '');
  assert.equal(j.source, 'gem');
  // firstPublishedTsSec (unix seconds) → ISO date
  assert.equal(j.date, '2023-11-14');
  // descriptionHtml → tags stripped, entities decoded, into snippet
  assert.equal(j.snippet, 'Build & ship AI tools. Own the roadmap');
});

test('fetchGem: malformed list 200s THROW — a wrong-shaped board must not read as empty', async () => {
  // Phase-2: each of these bodies lacks the data.oatsExternalJobPostings.
  // jobPostings container. Pre-v1.242.0 every one of them returned [] with a
  // "successful" scan; now the page-0 shape violation is loud so the
  // quarantine layer records a broken board instead of an empty one.
  const malformed = [null, {}, [], [{}], [{ data: null }], [{ data: { oatsExternalJobPostings: null } }]];
  for (const body of malformed) {
    let requests = 0;
    await assert.rejects(
      () => fetchGem(`${GEM_API_URL}?board=retool`, {
        fetchImpl: async () => { requests += 1; return ok(body); },
        company: { name: 'Retool' },
      }),
      /JobBoardList/,
      `body=${JSON.stringify(body)} must throw`,
    );
    assert.equal(requests, 1, 'no detail call when the list itself is malformed');
  }
});

test('fetchGem: a legitimately empty board → [] with no detail call', async () => {
  let requests = 0;
  const out = await fetchGem(`${GEM_API_URL}?board=retool`, {
    fetchImpl: async () => {
      requests += 1;
      return ok([{ data: { oatsExternalJobPostings: { jobPostings: [] } } }]);
    },
    company: { name: 'Retool' },
  });
  assert.deepEqual(out, []);
  assert.equal(requests, 1, 'an empty postings array is a real shape — no detail batch');
});

test('fetchGem: an out-of-range firstPublishedTsSec degrades to date "" instead of RangeError-ing the board', async () => {
  const jobs = await fetchGem(`${GEM_API_URL}?board=retool`, {
    fetchImpl: makeFetchImpl([], {
      detail: [{
        data: { oatsExternalJobPosting: { extId: '1001', firstPublishedTsSec: 1e300, descriptionHtml: '<p>x</p>' } },
      }],
    }),
    company: { name: 'Retool' },
  });
  assert.equal(jobs.length, 1, 'one absurd timestamp must not abort the board');
  assert.equal(jobs[0].date, '');
});

test('fetchGem: GraphQL errors on the list result throw', async () => {
  await assert.rejects(
    () => fetchGem(`${GEM_API_URL}?board=retool`, {
      fetchImpl: async () => ok([{ errors: [{ message: 'board not found' }] }]),
      company: { name: 'Retool' },
    }),
    /JobBoardList failed: board not found/,
  );
});

test('fetchGem: detail batch throwing degrades gracefully — postings kept, date/snippet empty', async () => {
  let detailAttempted = false;
  const jobs = await fetchGem(`${GEM_API_URL}?board=retool`, {
    fetchImpl: async (url, opts) => {
      if (JSON.parse(opts.body)[0].operationName === 'JobBoardList') return ok(LIST_RESPONSE);
      detailAttempted = true;
      throw new Error('HTTP 500');
    },
    company: { name: 'Retool' },
  });
  assert.ok(detailAttempted);
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].date, '');
  assert.equal(jobs[0].snippet, '');
  assert.equal(jobs[0].url, 'https://jobs.gem.com/retool/1001');
});

test('fetchGem: non-array detail response tolerated — date stays empty, no crash', async () => {
  const jobs = await fetchGem(`${GEM_API_URL}?board=retool`, {
    fetchImpl: makeFetchImpl([], { detail: 'not an array' }),
    company: { name: 'Retool' },
  });
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].date, '');
});

test('fetchGem: detail results matched back to postings by extId, not response position', async () => {
  const multiList = [{
    data: {
      oatsExternalJobPostings: {
        jobPostings: [
          { extId: 'a', title: 'Role A', locations: [] },
          { extId: 'b', title: 'Role B', locations: [] },
        ],
      },
    },
  }];
  // deliberately out of order vs. the request
  const multiDetail = [
    { data: { oatsExternalJobPosting: { extId: 'b', firstPublishedTsSec: 2000000000 } } },
    { data: { oatsExternalJobPosting: { extId: 'a', firstPublishedTsSec: 1000000000 } } },
  ];
  const jobs = await fetchGem(`${GEM_API_URL}?board=retool`, {
    fetchImpl: async (url, opts) =>
      ok(JSON.parse(opts.body)[0].operationName === 'JobBoardList' ? multiList : multiDetail),
    company: { name: 'Retool' },
  });
  const rowA = jobs.find((r) => r.url.endsWith('/a'));
  const rowB = jobs.find((r) => r.url.endsWith('/b'));
  assert.equal(rowA.date, '2001-09-09'); // 1000000000s
  assert.equal(rowB.date, '2033-05-18'); // 2000000000s
});

test('fetchGem: throws "cannot derive board id" before fetching when the endpoint has no board', async () => {
  let fetchCalled = false;
  await assert.rejects(
    () => fetchGem(GEM_API_URL, {
      fetchImpl: async () => { fetchCalled = true; return ok([]); },
      company: { name: 'NoBoard' },
    }),
    /cannot derive board id for NoBoard/,
  );
  assert.equal(fetchCalled, false, 'no request made for an endpoint with no board id');
});

test('fetchGem: off-host endpoint rejected by the SSRF guard before any fetch', async () => {
  let fetchCalled = false;
  await assert.rejects(
    () => fetchGem('https://evil.example/api/public/graphql/batch?board=retool', {
      fetchImpl: async () => { fetchCalled = true; return ok([]); },
    }),
    /untrusted hostname/,
  );
  assert.equal(fetchCalled, false);
});

test('parseGemPostings: pure normalization — remote inference from title, onsite default, empty maps', () => {
  const postings = [
    { extId: 'x', title: 'Remote Backend Engineer', locations: [{ name: 'Anywhere' }] },
    { extId: 'y', title: 'Onsite Designer', locations: [{ name: 'Berlin' }], job: { locationType: 'ONSITE' } },
    { extId: '', title: 'Dropped' },
  ];
  const jobs = parseGemPostings(postings, { boardId: 'acme', companyName: 'Acme' });
  assert.equal(jobs.length, 2);
  assert.equal(jobs[0].isRemote, true); // "Remote" in title
  assert.equal(jobs[0].workplaceType, 'Remote');
  assert.equal(jobs[0].date, ''); // no detail map → no date
  assert.equal(jobs[1].isRemote, false);
  assert.equal(jobs[1].workplaceType, 'Onsite');
  assert.equal(jobs[1].company, 'Acme');
  // non-array → []
  assert.deepEqual(parseGemPostings(null, { boardId: 'acme' }), []);
});

// ── REST mode (parent career-ops #3783) ────────────────────────────────────
//
// Opt-in: only an entry that pins an api.gem.com URL uses it. The GraphQL path
// stays the default, so these tests also pin that nothing changes without it.

test('gem REST mode is opt-in and never derived from a board id', () => {
  // A derived URL would be a guess about which surface a tenant exposes.
  assert.equal(resolveGemRestUrl({}), null);
  assert.equal(resolveGemRestUrl({ careers_url: 'https://jobs.gem.com/acme' }), null);
  assert.equal(
    resolveGemRestUrl({ api: 'https://api.gem.com/job_board/v0/acme/job_posts' })?.href,
    'https://api.gem.com/job_board/v0/acme/job_posts',
  );
});

test('gem REST mode pins host, scheme and path shape', () => {
  assert.equal(resolveGemRestUrl({ api: 'https://api.gem.com.evil.test/job_board/v0/a/job_posts' }), null);
  assert.equal(resolveGemRestUrl({ api: 'http://api.gem.com/job_board/v0/a/job_posts' }), null);
  // Without the path check, /login on the same host would be accepted.
  assert.equal(resolveGemRestUrl({ api: 'https://api.gem.com/login' }), null);
  assert.equal(resolveGemRestUrl({ api: 'https://api.gem.com/job_board/v0/a/job_posts/extra' }), null);
});

test('gem REST accepts both documented envelopes, and empty ones', () => {
  const row = { title: 'Engineer', absolute_url: 'https://jobs.gem.com/acme/4965519002' };
  assert.equal(parseGemRestResponse([row], 'Acme').length, 1);
  assert.equal(parseGemRestResponse({ job_posts: [row] }, 'Acme').length, 1);
  assert.equal(parseGemRestResponse([], 'Acme').length, 0);
  assert.equal(parseGemRestResponse({}, 'Acme').length, 0);
  assert.equal(parseGemRestResponse(null, 'Acme').length, 0);
});

test('gem REST rejects an undocumented envelope rather than reading it as an empty board', () => {
  assert.throws(() => parseGemRestResponse({ data: { jobs: [] } }, 'Acme'), /unsupported REST response envelope/);
});

test('gem REST drops a row whose absolute_url is not a posting page', () => {
  // Any jobs.gem.com URL the API returns — /login included — would otherwise
  // be accepted as a job.
  const rows = [
    { title: 'Login page', absolute_url: 'https://jobs.gem.com/login' },
    { title: 'Wrong host', absolute_url: 'https://evil.test/acme/1' },
    { title: 'Insecure', absolute_url: 'http://jobs.gem.com/acme/1' },
    { title: 'Good', absolute_url: 'https://jobs.gem.com/acme/4965519002' },
  ];
  assert.deepEqual(parseGemRestResponse(rows, 'Acme').map((j) => j.title), ['Good']);
});

test('gem REST accepts an opaque, nonnumeric posting id', () => {
  // The public board returns those too, so a digit-only rule would drop them.
  const [j] = parseGemRestResponse([{ title: 'T', absolute_url: 'https://jobs.gem.com/acme/abc-XYZ_9' }], 'Acme');
  assert.equal(j.url, 'https://jobs.gem.com/acme/abc-XYZ_9');
});

test('gem REST keeps an unparseable date empty rather than epoch zero', () => {
  const [bad] = parseGemRestResponse([{ title: 'T', absolute_url: 'https://jobs.gem.com/a/1', first_published_at: 'nope' }], 'A');
  assert.equal(bad.date, '', 'a recency filter must not read this as 1970');
  const [good] = parseGemRestResponse([{ title: 'T', absolute_url: 'https://jobs.gem.com/a/2', first_published_at: '2026-09-01T00:00:00Z' }], 'A');
  assert.equal(good.date, '2026-09-01T00:00:00.000Z');
});

test('gem REST prefers content_plain over stripping the HTML content', () => {
  const [j] = parseGemRestResponse([{
    title: 'T',
    absolute_url: 'https://jobs.gem.com/a/1',
    content_plain: 'Plain body',
    content: '<p>HTML body</p>',
  }], 'A');
  assert.equal(j.description, 'Plain body');
});

test('gem fetch takes the REST path only when the entry pinned it', async () => {
  const seen = [];
  const jobs = await fetchGem(GEM_API_URL + '?board=acme', {
    fetchImpl: async (url) => {
      seen.push(String(url));
      return { ok: true, status: 200, json: async () => [{ title: 'Staff Engineer', absolute_url: 'https://jobs.gem.com/acme/1' }] };
    },
    company: { name: 'Acme', api: 'https://api.gem.com/job_board/v0/acme/job_posts' },
  });
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].source, 'gem');
  assert.deepEqual(seen, ['https://api.gem.com/job_board/v0/acme/job_posts'], 'the GraphQL endpoint is never touched');
});

// ── isoCountry → country name (parent #4774, providers/_country.mjs port) ───
//
// Gem's board list carries each location's country only as `isoCountry`
// (alpha-2 "DE" and alpha-3 "DEU" both occur), and formatLocation() ignored
// it — a posting named "London" or "Remote, US" never showed the country name
// location_filter matches on. Names come from CLDR via Node's ICU and can
// shift between Node versions, so expectations are computed through the shared
// helper (server/lib/sources/_country.mjs) rather than pinning spellings.

const { countryName, countryNameFromIso } = await import('../server/lib/sources/_country.mjs');

test('_country: alpha-2 resolves case-insensitively; alpha-3 and junk stay empty on countryName()', () => {
  assert.ok(countryName('GB'), 'GB resolves');
  assert.equal(countryName('gb'), countryName('GB'), 'case-insensitive');
  assert.equal(countryName('GBR'), '', 'countryName() is alpha-2 only');
  assert.equal(countryName('XX'), '');
  assert.equal(countryName(42), '');
});

test('_country: countryNameFromIso maps alpha-3 through the ISO table to the same name as its alpha-2', () => {
  const pairs = [['USA', 'US'], ['GBR', 'GB'], ['DEU', 'DE'], ['NAM', 'NA'], ['CZE', 'CZ']];
  for (const [a3, a2] of pairs) {
    assert.ok(countryName(a2), `${a2} resolves`);
    assert.equal(countryNameFromIso(a3), countryName(a2), `${a3} → ${a2}'s name`);
  }
  // alpha-2 passes through (trimmed, upper-cased); unassigned/invalid → ''
  assert.equal(countryNameFromIso(' gb '), countryName('GB'));
  assert.equal(countryNameFromIso('XXX'), '');
  assert.equal(countryNameFromIso('US1'), '');
  assert.equal(countryNameFromIso(null), '');
  assert.equal(countryNameFromIso(''), '');
});

test('parseGemPostings: isoCountry folds into the location name unless it already names the country', () => {
  const [j] = parseGemPostings([{
    extId: '2001',
    title: 'Platform Engineer',
    locations: [
      { name: 'Berlin', isoCountry: 'DE', isRemote: false },
      { name: 'London', isoCountry: 'GBR', isRemote: false },
      { name: 'Remote, US', isoCountry: 'USA', isRemote: true },
      { name: `München, ${countryNameFromIso('DEU')}`, isoCountry: 'DEU', isRemote: false },
      { name: 'Somewhere', isoCountry: 'XXX', isRemote: false },
    ],
  }], { boardId: 'retool', companyName: 'Retool' });
  const de = countryNameFromIso('DE');
  const gb = countryNameFromIso('GBR');
  const us = countryNameFromIso('USA');
  assert.ok(de && gb && us, 'the helper resolved all three names');
  assert.equal(
    j.location,
    [
      `Berlin, ${de}`, // alpha-2 isoCountry ('DE') also resolves
      `London, ${gb}`,
      `Remote, US, ${us} · Remote`, // country folded into the name, Remote flag kept
      `München, ${countryNameFromIso('DEU')}`, // name already says it — no duplicate
      'Somewhere', // unknown code adds nothing
    ].join(' · '),
    `location = ${JSON.stringify(j.location)}`,
  );
});

test('fetchGem: isoCountry folding flows through the GraphQL fetch end-to-end', async () => {
  const jobs = await fetchGem(`${GEM_API_URL}?board=retool`, {
    fetchImpl: async (url, opts) => {
      const op = JSON.parse(opts.body)[0].operationName;
      return ok(op === 'JobBoardList' ? [{
        data: {
          oatsExternalJobPostings: {
            jobPostings: [{
              extId: '2001',
              title: 'Platform Engineer',
              locations: [{ name: 'London', isoCountry: 'GBR', isRemote: false }],
            }],
          },
        },
      }] : []);
    },
    company: { name: 'Retool' },
  });
  assert.equal(jobs[0].location, `London, ${countryNameFromIso('GBR')}`,
    `location = ${JSON.stringify(jobs[0]?.location)}`);
});

// CAR-324 (parent #7384): the strip in htmlToText() is linear. Each unclosed
// `<` used to send /<[^>]*>/g rescanning to the end of the fragment — 40,000
// of them took about 4 s on a description a posting supplies, with the event
// loop blocked. The linear form hands an unclosed run back unchanged, so the
// output is the same.
test('buildJobDescriptionText: a "<" inside an attribute is part of the tag, an unclosed "<" is text (as before)', () => {
  assert.equal(buildJobDescriptionText({ descriptionHtml: '<p title="a<b">Body &amp; more.</p>' }), 'Body & more.');
  assert.equal(buildJobDescriptionText({ descriptionHtml: '5 < 10' }), '5 < 10');
});

test('buildJobDescriptionText: 40,000 unclosed "<" are stripped within budget (linear, parent #7384)', () => {
  const hostile = '<'.repeat(40_000);
  const posting = { descriptionHtml: hostile };
  assert.equal(buildJobDescriptionText(posting), hostile);
  // The quadratic strip takes seconds on every run; the linear one well under
  // a millisecond, which a loaded runner can still stall — the fastest of
  // three runs is what the bound is checked against.
  let best = Infinity;
  for (let i = 0; i < 3 && best >= 200; i += 1) {
    const started = performance.now();
    buildJobDescriptionText(posting);
    best = Math.min(best, performance.now() - started);
  }
  assert.ok(best < 200, `a 40,000-character run of "<" took ${best.toFixed(0)} ms — the quadratic strip is back`);
});

