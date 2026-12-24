/**
 * SAP SuccessFactors "classic" career sites (CAR-305 — port of parent career-ops
 * #7341, providers/successfactors-classic.mjs): the plain SAP-hosted board
 * `https://career<N>.successfactors.(eu|com)/career?company=<ID>`, which neither
 * transport of the RMK source can read (both answer 404 there).
 *
 * The flow under test replays what the public search page does for an anonymous
 * visitor: one bootstrap GET for the session cookies + the page's CSRF key, then
 * DWR remoting POSTs (initial data → criteria with every keyword language and no
 * filter → the postings, 50 per call). DWR replies are tokenized, never
 * evaluated.
 *
 * Fixtures are modelled on a live board (career5.successfactors.eu, anonymised);
 * the protocol envelopes, the DWR statements and the paging quirks (a page past
 * the end repeats the board's rows) mirror the parent's own suite.
 *
 * CI-isolated: injected fake fetchImpl + sleep, no network, no parent-layout
 * dependency, fixtures built in-file.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  meta,
  isClassicCareerUrl,
  resolveConfig,
  dwrParams,
  parseDwr,
  dateParser,
  parseSearchReply,
  resolveMaxPages,
  fetchSuccessfactorsClassic,
} from '../server/lib/sources/successfactors-classic.mjs';
import { successfactorsClassicAdapter } from '../server/lib/portals/adapters/successfactors-classic.mjs';
import { successfactorsAdapter } from '../server/lib/portals/adapters/successfactors.mjs';
import { boardTruncation } from '../server/lib/board-truncation.mjs';

const URL_OK = 'https://career5.successfactors.eu/career?company=ACME001';
const entry = { name: 'Acme', careers_url: URL_OK };

// ── fixtures ────────────────────────────────────────────────────────────────

const DWR_HEAD = "throw 'allowScriptTagRemoting is false.';\n//#DWR-INSERT\n//#DWR-REPLY\n";

const initReply = DWR_HEAD
  + 'var s0={};var s1={};var s2=[];var s3={};var s4={};var s5=[];var s6={};var s7={};var s8={};\n'
  + 's0.searchScope="1";\n'
  + 's2[0]=s3;s2[1]=s4;\n'
  + 's3.fieldName="keyword";s3.fieldType="text";s3.label="Keywords";\n'
  + 's4.fieldName="customFilter_filter2";s4.fieldType="picklist";s4.label="Level";\n'
  + 's5[0]=s6;s5[1]=s7;\ns6.label="English";s6.value="en_US";\ns7.label="Espa\\u00F1ol";s7.value="es_ES";\n'
  + 'dwr.engine._remoteHandleCallback(\'0\',\'0\',s1);\n';

const updateReply = DWR_HEAD + "dwr.engine._remoteHandleCallback('1','0',null);\n";

const PREFIX = '\\/career?career%5fns=job%5flisting&company=ACME001&navBarLevel=JOB%5fSEARCH&rcm%5fsite%5flocale=es%5fES&career_job_req_id=';

/** A DWR `search` reply; `count` is the board's own (possibly stale) total. */
function searchReply(postings, count = postings.length) {
  const decl = postings.map((_, i) => `var s${i + 2}={};`).join('');
  const str = (v) => JSON.stringify(v).split('/').join('\\/');
  const sets = postings
    .map((p, i) => Object.entries(p).map(([k, v]) => `s${i + 2}.${k}=${typeof v === 'string' ? str(v) : v};`).join(''))
    .join('\n');
  const list = postings.map((_, i) => `s0[${i}]=s${i + 2};`).join('');
  return `${DWR_HEAD}var s0=[];var s1={};${decl}\n${sets}\n${list}\n`
    + `s1.detailURLPrefix="${PREFIX}";s1.postingCount=${count};s1.postings=s0;\n`
    + "dwr.engine._remoteHandleCallback('2','0',s1);\n";
}

const posting = (id, title, date = '17/11/2026', locale = 'es_ES') => ({ id, title, postingDate: date, defaultLocale: locale });

const PAGE = '<html lang="es"><script>var ajaxSecKey="KEY123";AjaxService.setViewId(\'/ui/view.xhtml\');</script></html>';

const many = (from, n) => Array.from({ length: n }, (_, i) => posting(from + i, `Role ${from + i}`));
const paged = (total) => (n) => searchReply(many((n - 1) * 50, Math.max(0, Math.min(50, total - (n - 1) * 50))), total);

/**
 * A fake transport for both halves of the flow: the bootstrap GET answers the
 * page (with Set-Cookie), the `/plaincall/…dwr` POSTs answer the configured
 * replies. `replies[method]` receives (search-call index, request body).
 */
function makeCtx(o = {}) {
  const calls = [];
  const searchCalls = { n: 0 };
  const ctx = {
    calls,
    searchCalls,
    sleep: async () => {},
    async fetchImpl(url, opts = {}) {
      const method = /plaincall\/[^.]+\.([^.]+)\.dwr$/.exec(url)?.[1];
      if (!method) {
        calls.push({ url, opts, kind: 'page' });
        return {
          ok: true,
          status: 200,
          headers: {
            getSetCookie: () => ['JSESSIONID=abc; Path=/; Secure; HttpOnly', 'route=r1; Path=/'],
            get: () => null,
          },
          text: async () => o.page ?? PAGE,
        };
      }
      calls.push({ url, opts, kind: method });
      if (method === 'search') searchCalls.n++;
      const custom = o.replies?.[method];
      if (custom) {
        const reply = custom(method === 'search' ? searchCalls.n : 0, opts.body);
        if (reply instanceof Error) throw reply;
        return body(reply);
      }
      if (method === 'getInitialJobSearchData') return body(initReply);
      if (method === 'updateUserSelectedValues') return body(updateReply);
      throw new Error(`unexpected request ${url}`);
    },
  };
  return ctx;
}

/** A 200 text response the shared fetchText transport can read. */
const body = (text) => ({ ok: true, status: 200, headers: { get: () => null }, text: async () => text });

const fetchIt = (company, ctx, endpoint = company.careers_url) =>
  fetchSuccessfactorsClassic(endpoint, { fetchImpl: ctx.fetchImpl, sleep: ctx.sleep, company });

/** Collect console.error lines while `fn` runs. */
async function captureConsoleErrors(fn) {
  const errors = [];
  const orig = console.error;
  console.error = (...args) => errors.push(args.join(' '));
  try {
    const result = await fn();
    return { result, errors };
  } finally {
    console.error = orig;
  }
}

// ── meta ────────────────────────────────────────────────────────────────────

test('meta names the source', () => {
  assert.deepEqual(meta, { value: 'successfactors-classic', label: 'SAP SuccessFactors (classic career site)', region: 'en' });
});

// ── detection ───────────────────────────────────────────────────────────────

test('detect() claims the classic /career?company= URL on a successfactors host', () => {
  for (const u of [
    URL_OK,
    'https://career8.successfactors.com/career?company=ACME001',
    'https://career5.successfactors.eu/career?company=ACME001&navBarLevel=JOB_SEARCH',
    'https://career5.successfactors.eu/career/?company=ACME001',
  ]) {
    assert.equal(successfactorsClassicAdapter.matches({ careers_url: u }), true, u);
  }
  assert.equal(successfactorsClassicAdapter.matches({ api: URL_OK }), true);
  assert.equal(successfactorsClassicAdapter.matches({ provider: 'successfactors-classic' }), true);
});

test('detect() returns null for RMK/branded hosts, other paths, a missing company, http, a port, credentials and spoofed hosts', () => {
  for (const u of [
    'https://jobs.zf.com',
    'https://career5.successfactors.eu/careers',
    'https://career5.successfactors.eu/career',
    'https://career5.successfactors.eu/career?company=',
    'https://career5.successfactors.eu/career?company=a%20b',
    'http://career5.successfactors.eu/career?company=ACME001',
    'https://career5.successfactors.eu:8443/career?company=ACME001',
    'https://user:pw@career5.successfactors.eu/career?company=ACME001',
    'https://career5.successfactors.eu.evil.example/career?company=ACME001',
    'https://evilsuccessfactors.eu/career?company=ACME001',
    'https://evil.example/career5.successfactors.eu/career?company=ACME001',
    'https://a.b.successfactors.eu/career?company=ACME001',
    'not a url',
  ]) {
    assert.equal(successfactorsClassicAdapter.matches({ careers_url: u }), false, u);
  }
});

test('detection never throws on junk input', () => {
  assert.equal(successfactorsClassicAdapter.matches({}), false);
  assert.equal(successfactorsClassicAdapter.matches({ careers_url: null }), false);
  assert.equal(successfactorsClassicAdapter.matches({ careers_url: 42 }), false);
  assert.equal(successfactorsClassicAdapter.matches(null), false);
  assert.equal(isClassicCareerUrl(null), false);
  assert.equal(isClassicCareerUrl(42), false);
});

test('successfactors.mjs leaves the classic URL to this source and keeps claiming its own', () => {
  assert.equal(successfactorsAdapter.matches({ careers_url: URL_OK }), false);
  assert.equal(successfactorsAdapter.matches({ provider: 'successfactors', careers_url: URL_OK }), false);
  assert.equal(successfactorsAdapter.matches({ careers_url: 'https://career8.successfactors.com/career?company=ACME001' }), false);
  assert.equal(successfactorsAdapter.matches({ careers_url: 'https://acme.successfactors.eu/careers' }), true);
  assert.equal(successfactorsAdapter.matches({ provider: 'successfactors', careers_url: 'https://jobs.zf.com/' }), true);
  assert.equal(successfactorsAdapter.matches({ careers_url: 'https://acme.jobs2web.com/x' }), true);
  // No URL is claimed by both adapters.
  for (const u of [URL_OK, 'https://career8.successfactors.com/career?company=ACME001', 'https://acme.successfactors.eu/careers', 'https://acme.jobs2web.com/x']) {
    assert.equal(
      successfactorsClassicAdapter.matches({ careers_url: u }) && successfactorsAdapter.matches({ careers_url: u }),
      false,
      u,
    );
  }
});

test('the adapter builds a host-pinned search endpoint and never throws', () => {
  assert.equal(
    successfactorsClassicAdapter.buildEndpoint({ careers_url: URL_OK }),
    'https://career5.successfactors.eu/career?company=ACME001&navBarLevel=JOB_SEARCH',
  );
  assert.equal(successfactorsClassicAdapter.buildEndpoint({}), null);
  assert.equal(successfactorsClassicAdapter.buildEndpoint(null), null);
  assert.equal(successfactorsClassicAdapter.buildEndpoint({ careers_url: 'not a url' }), null);
  assert.equal(successfactorsClassicAdapter.buildEndpoint({ careers_url: 'https://jobs.zf.com' }), null);
  assert.equal(typeof successfactorsClassicAdapter.fetch, 'function');
  assert.equal(successfactorsClassicAdapter.id, 'successfactors-classic');
});

test('resolveConfig() rebuilds the origin and the search page from the host and company id', () => {
  const cfg = resolveConfig({ careers_url: 'https://CAREER5.successfactors.eu/career?company=ACME001&x=1#frag' });
  assert.deepEqual(cfg, {
    origin: 'https://career5.successfactors.eu',
    company: 'ACME001',
    searchPage: '/career?company=ACME001&navBarLevel=JOB_SEARCH',
  });
  assert.equal(resolveConfig({ api: 'https://career8.successfactors.com/career?company=A-1_2' })?.origin, 'https://career8.successfactors.com');
  assert.equal(resolveConfig({}), null);
});

test('resolveMaxPages honors a positive max_pages and clamps it to the hard cap', () => {
  assert.equal(resolveMaxPages({}), 20);
  assert.equal(resolveMaxPages({ max_pages: 2 }), 2);
  assert.equal(resolveMaxPages({ max_pages: 100000 }), 100);
  assert.equal(resolveMaxPages({ max_pages: 0 }), 20);
  assert.equal(resolveMaxPages({ max_pages: 'x' }), 20);
});

// ── DWR plumbing ────────────────────────────────────────────────────────────

test('parseDwr() reads strings, escapes and numbers into linked objects, without evaluating anything', () => {
  const parsed = parseDwr(searchReply([posting(7, 'R&amp;D Ánalyst "Lead" / Ops')]));
  const row = parsed.find((o) => o && o.id === 7);
  assert.equal(row?.title, 'R&amp;D Ánalyst "Lead" / Ops');
  assert.equal(row?.postingDate, '17/11/2026');
});

test('parseDwr() throws on a DWR exception and on a body that is not a DWR reply', () => {
  assert.throws(
    () => parseDwr(`${DWR_HEAD}dwr.engine._remoteHandleException('0','0',{"message":"Bad token"});`),
    /DWR error: Bad token/,
  );
  assert.throws(() => parseDwr('<html>Please sign in</html>'), /not a DWR reply/);
});

test('parseDwr() reads booleans, nulls and negative numbers, and names an exception that carries no message', () => {
  const [obj] = parseDwr(
    `${DWR_HEAD}var s0={};s0.a=true;s0.b=false;s0.c=null;s0.n=-3;\ndwr.engine._remoteHandleCallback('0','0',s0);\n`,
  );
  assert.deepEqual(obj, { a: true, b: false, c: null, n: -3 });
  assert.throws(
    () => parseDwr(`${DWR_HEAD}dwr.engine._remoteHandleException('0','0',{});`),
    /DWR error: unknown/,
  );
});

test('dwrParams() encodes scalars inline and containers as references', () => {
  const enc = dwrParams([{ a: 'x y', b: [1] }, null]);
  assert.equal(
    enc.join('|'),
    'c0-e1=string:x%20y|c0-e3=number:1|c0-e2=Array:[reference:c0-e3]|c0-param0=Object_Object:{a:reference:c0-e1, b:reference:c0-e2}|c0-param1=null:null',
  );
});

test('dateParser() infers day- or month-first from the data, then the page language, and rejects impossible dates', () => {
  const utc = (y, m, d) => Date.UTC(y, m - 1, d);
  assert.equal(dateParser(['17/11/2026'], 'en')('17/11/2026'), utc(2026, 11, 17));
  assert.equal(dateParser(['11/17/2026'], 'es')('11/17/2026'), utc(2026, 11, 17));
  assert.equal(dateParser(['03/04/2026'], 'es')('03/04/2026'), utc(2026, 4, 3));
  assert.equal(dateParser([], 'en')('03/04/2026'), utc(2026, 3, 4));
  assert.equal(dateParser(['x'], 'es')('31/02/2026'), undefined);
});

test('dateParser() rejects a date with no year and a month above 12', () => {
  assert.equal(dateParser([], 'es')('17/11'), undefined);
  assert.equal(dateParser([], 'es')('17/13/2026'), undefined);
});

// ── fetch(): normalisation, session, requests ───────────────────────────────

test('fetch() maps postings: decoded title, empty location, locale-aware detail URL, dates; drops untitled, id-less and repeated rows', async () => {
  const postings = [
    posting(13501, 'Analyst &amp; Planner (Madrid)'),
    posting(13572, 'Estagiário/a (Rio de Janeiro)', '01/09/2023', 'pt_BR'),
    posting(13600, '   '),
    { title: 'No id', postingDate: '17/11/2026' },
    posting('9\uD800', 'Lone surrogate id'),
    posting(13501, 'Duplicate of the first'),
  ];
  const jobs = await fetchIt(entry, makeCtx({ replies: { search: () => searchReply(postings) } }));
  assert.equal(jobs.length, 2);
  const [a, b] = jobs;
  assert.equal(a.title, 'Analyst & Planner (Madrid)');
  assert.equal(a.location, '');
  assert.equal(a.company, 'Acme');
  assert.equal(a.date, '2026-11-17T00:00:00.000Z');
  assert.equal(a.salary, '');
  assert.equal(a.isRemote, false);
  assert.equal(a.workplaceType, '');
  assert.equal(a.source, 'successfactors-classic');
  assert.equal(
    a.url,
    'https://career5.successfactors.eu/career?career_ns=job_listing&company=ACME001&navBarLevel=JOB_SEARCH&rcm_site_locale=es_ES&career_job_req_id=13501',
  );
  assert.ok(b.url.includes('rcm_site_locale=pt_BR'));
  assert.ok(b.url.endsWith('career_job_req_id=13572'));
  assert.equal(b.date, '2023-09-01T00:00:00.000Z');
  assert.equal(a.language, 'es_ES');
});

test('fetch() returns the successfactors-classic/<company>/<posting id> listingIdentity', async () => {
  const jobs = await fetchIt(entry, makeCtx({ replies: { search: () => searchReply([posting(13501, 'Analyst')]) } }));
  assert.deepEqual(jobs[0].listingIdentity, {
    ats_provider: 'successfactors-classic',
    board_slug: 'ACME001',
    posting_id: '13501',
  });
});

test('fetch() sends redirect: "error" on every request, one bootstrap + three DWR POSTs, each with the page cookies and CSRF key', async () => {
  const ctx = makeCtx({ replies: { search: () => searchReply([posting(1, 'A')]) } });
  await fetchIt(entry, ctx);
  assert.equal(ctx.calls.length, 4);
  assert.equal(ctx.calls[0].kind, 'page');
  assert.ok(ctx.calls.every((c) => c.opts.redirect === 'error'));
  const post = ctx.calls.filter((c) => c.kind !== 'page');
  assert.deepEqual(post.map((c) => c.kind), ['getInitialJobSearchData', 'updateUserSelectedValues', 'search']);
  assert.ok(post.every((c) => c.opts.method === 'POST'));
  const h = post[0].opts.headers;
  assert.equal(h['x-csrf-token'], 'KEY123');
  assert.equal(h['x-ajax-token'], 'KEY123');
  assert.equal(h.viewid, '/ui/view.xhtml');
  assert.equal(h.cookie, 'JSESSIONID=abc; route=r1');
  assert.equal(h['x-sap-page-info'], 'companyId=ACME001');
  assert.equal(h.origin, 'https://career5.successfactors.eu');
  assert.equal(h['content-type'], 'text/plain');
  assert.equal(post[0].opts.body.split('\n').find((l) => l.startsWith('c0-scriptName=')), 'c0-scriptName=careerJobSearchControllerProxy');
});

test('fetch() asks for every keyword language and no filter: the whole inventory', async () => {
  const ctx = makeCtx({ replies: { search: () => searchReply([posting(1, 'A')]) } });
  await fetchIt(entry, ctx);
  const upd = ctx.calls.find((c) => c.kind === 'updateUserSelectedValues').opts.body;
  assert.match(upd, /keywordLanguageSelectedValues:reference:c0-e\d+/);
  assert.match(upd, /string:en_US/);
  assert.match(upd, /string:es_ES/);
  assert.match(upd, /customFilter_filter2/);
  assert.doesNotMatch(upd, /country/i);
});

test('fetch() falls back to the default view id, the page language "en" and no cookie header when the bootstrap omits them', async () => {
  const calls = [];
  const noScope = initReply.replace('s0.searchScope="1";', '');
  const ctx = {
    sleep: async () => {},
    async fetchImpl(url, opts = {}) {
      const method = /plaincall\/[^.]+\.([^.]+)\.dwr$/.exec(url)?.[1];
      calls.push({ url, opts, kind: method || 'page' });
      if (!method) {
        return {
          ok: true,
          status: 200,
          // No getSetCookie: the page set no session cookie to replay.
          headers: { get: () => null },
          text: async () => '<html><script>var ajaxSecKey="KEY9";</script></html>',
        };
      }
      if (method === 'getInitialJobSearchData') return body(noScope);
      if (method === 'updateUserSelectedValues') return body(updateReply);
      return body(searchReply([posting(1, 'A', '03/04/2026')]));
    },
  };
  const out = await fetchIt(entry, ctx);
  assert.equal(out.length, 1);
  // No <html lang> on the page: the day/month order falls back to English.
  assert.equal(out[0].date, '2026-03-04T00:00:00.000Z');
  const post = calls.filter((c) => c.kind !== 'page');
  assert.ok(post.every((c) => c.opts.headers.viewid === '/ui/rcmcareer/pages/careersite/career.jsp.xhtml'));
  assert.ok(post.every((c) => !('cookie' in c.opts.headers)));
  assert.equal(post[0].opts.headers['x-csrf-token'], 'KEY9');
  // No searchScope in the initial data: the criteria carry the default "1".
  const upd = post.find((c) => c.kind === 'updateUserSelectedValues').opts.body;
  const ref = /searchScope:reference:(c0-e\d+)/.exec(upd)?.[1];
  assert.ok(ref, upd);
  assert.ok(upd.split('\n').includes(`${ref}=string:1`), upd);
});

test('fetch() rejects an untrusted host before any request', async () => {
  const ctx = makeCtx();
  const bad = [
    'https://localhost/career?company=A',
    'https://career5.successfactors.eu.evil.example/career?company=A',
    'http://career5.successfactors.eu/career?company=A',
    'https://jobs.zf.com',
  ];
  for (const u of bad) {
    await assert.rejects(() => fetchIt({ name: 'X', careers_url: u }, ctx, u), /successfactors-classic: /);
  }
  assert.equal(ctx.calls.length, 0);
});

test('fetch() resolves the board from the endpoint when the entry carries no URL, and never needs an injected clock', async () => {
  const ctx = makeCtx({ replies: { search: () => searchReply([posting(1, 'A')]) } });
  // No `company`, no `sleep`: the endpoint alone configures the walk and the default pause is used.
  const out = await fetchSuccessfactorsClassic(URL_OK, { fetchImpl: ctx.fetchImpl, company: null });
  assert.equal(out.length, 1);
  assert.equal(
    out[0].url,
    'https://career5.successfactors.eu/career?career_ns=job_listing&company=ACME001&navBarLevel=JOB_SEARCH&rcm_site_locale=es_ES&career_job_req_id=1',
  );
});

// ── empty vs broken ─────────────────────────────────────────────────────────

test('a present, empty postings list is an empty board ([])', async () => {
  const jobs = await fetchIt(entry, makeCtx({ replies: { search: () => searchReply([], 0) } }));
  assert.deepEqual(jobs, []);
});

test('fetch() throws a descriptive error for every broken envelope', async () => {
  const broken = {
    'no postings list': { replies: { search: () => `${DWR_HEAD}var s1={};s1.other=1;\ndwr.engine._remoteHandleCallback('2','0',s1);` } },
    'login page on a DWR call': { replies: { search: () => '<html>Sign in</html>' } },
    'no ajaxSecKey on the page': { page: '<html>login required</html>' },
    'no filter fields': { replies: { getInitialJobSearchData: () => `${DWR_HEAD}var s1={};\ndwr.engine._remoteHandleCallback('0','0',s1);` } },
    'counted but unreadable': { replies: { search: () => searchReply([{ id: 1, title: '' }], 5) } },
  };
  for (const [name, o] of Object.entries(broken)) {
    await assert.rejects(() => fetchIt(entry, makeCtx(o)), (err) => /^successfactors-classic: /.test(err.message), name);
  }
});

test('a 403 on the bootstrap is a loud failure, not worked around', async () => {
  const ctx = makeCtx();
  ctx.fetchImpl = async () => {
    const err = new Error('HTTP 403');
    err.status = 403;
    throw err;
  };
  await assert.rejects(
    () => fetchSuccessfactorsClassic(URL_OK, { fetchImpl: ctx.fetchImpl, sleep: ctx.sleep, company: entry }),
    (err) => err.status === 403,
  );
});

// ── pagination ──────────────────────────────────────────────────────────────

test('fetch() walks 50 postings per call until the short last page (120 postings = 3 searches, not truncated)', async () => {
  const ctx = makeCtx({ replies: { search: paged(120) } });
  const out = await fetchIt(entry, ctx);
  assert.ok(ctx.calls.every((c) => c.opts.redirect === 'error'));
  assert.equal(out.length, 120);
  assert.equal(ctx.searchCalls.n, 3);
  assert.equal(boardTruncation(out), null);
});

test('the entry max_pages cap stops the walk, warns "raise max_pages" and marks the board truncated', async () => {
  const ctx = makeCtx({ replies: { search: paged(120) } });
  const { result: out, errors } = await captureConsoleErrors(() => fetchIt({ ...entry, max_pages: 2 }, ctx));
  assert.equal(out.length, 100);
  assert.equal(ctx.searchCalls.n, 2);
  assert.equal(out.truncated?.reason, 'page-cap');
  assert.equal(out.truncated?.total, 120);
  assert.ok(errors.some((e) => /raise max_pages/.test(e)), JSON.stringify(errors));
  assert.equal(boardTruncation(out)?.reason, 'page-cap');
});

test('a board that ends on its own at the cap is neither truncated nor warned about', async () => {
  const ctx = makeCtx({ replies: { search: paged(100) } });
  const { result: out, errors } = await captureConsoleErrors(() => fetchIt({ ...entry, max_pages: 2 }, ctx));
  assert.equal(out.length, 100);
  assert.equal(boardTruncation(out), null);
  assert.deepEqual(errors, []);
});

test('the provider\'s own page ceiling (20) stops a source that claims an endless board; a user max_pages is clamped to 100', async () => {
  const ctx = makeCtx({ replies: { search: (n) => searchReply(many((n - 1) * 50, 50), 999999) } });
  const { result: out } = await captureConsoleErrors(() => fetchIt(entry, ctx));
  assert.equal(ctx.searchCalls.n, 20);
  assert.equal(out.length, 1000);

  const huge = makeCtx({ replies: { search: (n) => searchReply(many((n - 1) * 50, 50), 999999) } });
  await captureConsoleErrors(() => fetchIt({ ...entry, max_pages: 100000 }, huge));
  assert.equal(huge.searchCalls.n, 100);
});

test('a page with nothing new ends the walk, warns and marks the board partial (page number ignored)', async () => {
  const ctx = makeCtx({ replies: { search: () => searchReply(many(0, 50), 500) } });
  const { result: out, errors } = await captureConsoleErrors(() => fetchIt(entry, ctx));
  assert.equal(out.length, 50);
  assert.equal(ctx.searchCalls.n, 2);
  assert.equal(out.truncated?.reason, 'page-ignored');
  assert.equal(out.truncated?.total, 500);
  assert.equal(errors.length, 1);
  assert.doesNotMatch(errors[0], /raise max_pages/);
});

test('a repeated page short of the reported total is marked page-ignored', async () => {
  const ctx = makeCtx({ replies: { search: () => searchReply(many(0, 50), 100) } });
  const { result: out, errors } = await captureConsoleErrors(() => fetchIt(entry, ctx));
  assert.equal(out.length, 50);
  assert.equal(ctx.searchCalls.n, 2);
  assert.equal(out.truncated?.reason, 'page-ignored');
  assert.equal(out.truncated?.total, 100);
  assert.equal(errors.length, 1);
});

test('a board of exactly 50 postings ends as complete when the page past the end repeats it', async () => {
  const ctx = makeCtx({ replies: { search: () => searchReply(many(0, 50), 50) } });
  const { result: out, errors } = await captureConsoleErrors(() => fetchIt(entry, ctx));
  assert.equal(out.length, 50);
  assert.equal(ctx.searchCalls.n, 2);
  assert.equal(boardTruncation(out), null);
  assert.deepEqual(errors, []);
});

test('an empty page past the end ends the walk as complete', async () => {
  const empty = makeCtx({ replies: { search: (n) => (n === 1 ? searchReply(many(0, 50), 50) : searchReply([], 50)) } });
  const out = await fetchIt(entry, empty);
  assert.equal(out.length, 50);
  assert.equal(empty.searchCalls.n, 2);
  assert.equal(boardTruncation(out), null);
});

test('a page-2 failure keeps page 1, warns, marks the board partial; a page-1 failure propagates', async () => {
  const http503 = () => {
    const err = new Error('HTTP 503');
    err.status = 503;
    return err;
  };
  const failing = makeCtx({ replies: { search: (n) => (n >= 2 ? http503() : paged(120)(n)) } });
  const { result: out, errors } = await captureConsoleErrors(() => fetchIt(entry, failing));
  assert.equal(out.length, 50);
  assert.equal(out.truncated?.reason, 'fetch-error');
  assert.equal(errors.length, 1);
  assert.doesNotMatch(errors[0], /raise max_pages/);

  const first = makeCtx({ replies: { search: () => http503() } });
  await assert.rejects(() => fetchIt(entry, first), (err) => err.status === 503 && err.message === 'HTTP 503');
});

test('a truncated board with no counted total is marked without a total', async () => {
  const noTotal = (r) => r.split(';').filter((x) => !x.includes('postingCount')).join(';');
  const failing = (n) => {
    if (n === 1) return noTotal(paged(120)(1));
    const err = new Error('HTTP 503');
    err.status = 503;
    throw err;
  };
  const { result: out, errors } = await captureConsoleErrors(() => fetchIt(entry, makeCtx({ replies: { search: failing } })));
  assert.equal(out.length, 50);
  assert.equal(out.truncated?.reason, 'fetch-error');
  assert.equal('total' in out.truncated, false);
  assert.equal(errors.length, 1);
});

test('a stale reported total does not end the walk', async () => {
  const stale = (n) => (n === 1 ? searchReply(many(0, 50), 50) : searchReply(many(50, 30), 80));
  const ctx = makeCtx({ replies: { search: stale } });
  const out = await fetchIt(entry, ctx);
  assert.equal(out.length, 80);
  assert.equal(ctx.searchCalls.n, 2);
  assert.equal(boardTruncation(out), null);
});

test('postings without a detail URL prefix are an error on page 1 and fetch-error on a later page', async () => {
  const noPrefix = (n) => searchReply(many((n - 1) * 50, n === 1 ? 50 : 1), 51).split('s1.detailURLPrefix=').join('s1.unused=');
  const first = makeCtx({ replies: { search: () => noPrefix(1) } });
  await assert.rejects(() => fetchIt(entry, first), /detailURLPrefix/);

  const withLater = (n) => (n === 1 ? paged(51)(1) : noPrefix(2));
  const { result: out, errors } = await captureConsoleErrors(() => fetchIt(entry, makeCtx({ replies: { search: withLater } })));
  assert.equal(out.length, 50);
  assert.equal(out.truncated?.reason, 'fetch-error');
  assert.equal(errors.length, 1);
});

// ── protocol robustness ─────────────────────────────────────────────────────

test('a posting title naming a DWR handler is not mistaken for a DWR exception', async () => {
  const ctx = makeCtx({ replies: { search: () => searchReply([posting(1, 'Engineer: _remoteHandleException')]) } });
  const out = await fetchIt(entry, ctx);
  assert.equal(out.length, 1);
  assert.equal(out[0].title, 'Engineer: _remoteHandleException');
});

test('a title containing DWR declarations or assignments does not corrupt the parse', async () => {
  const evil = [posting(1, 'Engineer var s0={};'), posting(2, 'Analyst s1.id=999; s1.title="x";'), posting(3, 'Plain')];
  const ctx = makeCtx({ replies: { search: () => searchReply(evil) } });
  const out = await fetchIt(entry, ctx);
  assert.equal(out.length, 3);
  assert.equal(out[0].title, 'Engineer var s0={};');
  assert.equal(out[1].title, 'Analyst s1.id=999; s1.title="x";');
  assert.equal(out[1].listingIdentity.posting_id, '2');
});

test('each job carries its own default locale as language, and none when the posting names no locale', async () => {
  const ctx = makeCtx({
    replies: {
      search: () => searchReply([
        posting(1, 'A', '17/11/2026', 'pt_BR'),
        { id: 2, title: 'B', postingDate: '17/11/2026' },
      ]),
    },
  });
  const out = await fetchIt(entry, ctx);
  assert.equal(out[0].language, 'pt_BR');
  assert.equal('language' in out[1], false);
});

test('a full page of unusable rows does not end the walk: the next page is read', async () => {
  const noTotal = (r) => r.split(';').filter((x) => !x.includes('postingCount')).join(';');
  const untitled = Array.from({ length: 50 }, (_, i) => ({ id: 900 + i, title: '' }));
  const ctx = makeCtx({ replies: { search: (n) => noTotal(n === 1 ? searchReply(untitled) : searchReply(many(0, 3))) } });
  const out = await fetchIt(entry, ctx);
  assert.equal(out.length, 3);
  assert.equal(ctx.searchCalls.n, 2);
  assert.equal(boardTruncation(out), null);
});

test('parseSearchReply() reports the source\'s own row count and total next to the kept jobs', () => {
  const parsed = parseSearchReply(
    parseDwr(searchReply([posting(1, 'A'), { id: 2, title: '' }], 40)),
    { origin: 'https://career5.successfactors.eu', company: 'ACME001' },
    'Acme',
    'es',
  );
  assert.equal(parsed.jobs.length, 1);
  assert.equal(parsed.rawCount, 2);
  assert.equal(parsed.total, 40);
});

test('parseSearchReply() drops a non-string title and an empty id, and leaves date empty when the posting names none', () => {
  const parsed = parseSearchReply(
    parseDwr(searchReply([
      posting(1, 'Keep me'),
      { id: 2, title: 42, postingDate: '17/11/2026' },
      { id: '', title: 'Empty id', postingDate: '17/11/2026' },
      { id: 3, title: 'No date' },
    ])),
    { origin: 'https://career5.successfactors.eu', company: 'ACME001' },
    'Acme',
    'es',
  );
  assert.equal(parsed.rawCount, 4);
  assert.deepEqual(parsed.jobs.map((j) => j.title), ['Keep me', 'No date']);
  assert.equal(parsed.jobs[0].date, '2026-11-17T00:00:00.000Z');
  assert.equal(parsed.jobs[1].date, '');
  assert.equal(parsed.keys[1], '2|');
});
