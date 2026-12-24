// Bizneo HR source (CAR-313 — port of parent career-ops #7334,
// providers/bizneo.mjs) — CI-isolated suite.
//
// Bizneo HR boards live on the employer's OWN domain (empleo.<company>.com,
// jobs.<company>.com), so there is no vendor host to auto-detect: the adapter
// matches ONLY an explicit `provider: bizneo`, and the source validates the
// hostname (https, public named host, no credentials/port/IP/local name)
// before any request. Fixtures are modelled on the boards measured by the
// parent on 2026-11-18: one `<a class="job-card">` per posting, the title in
// `div.title`, the place and work model as `<span>`s of `div.details`.
// No test touches the network: every body comes from a fake fetchImpl.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { meta, parseListingPage, fetchBizneo } from '../server/lib/sources/bizneo.mjs';
import { bizneoAdapter } from '../server/lib/portals/adapters/bizneo.mjs';

const HOST = 'empleo.acme.example.com';
const ENTRY = {
  name: 'Acme',
  provider: 'bizneo',
  careers_url: `https://${HOST}/jobs`,
};
const LIST = `https://${HOST}/jobs`;

const card = (slug, title, spans, host = HOST) => `
<a class="job-card" target="_blank" rel="noopener noreferrer" href="https://${host}/jobs/${slug}">
  <div class="job-logo-wrapper"><img alt="" src="https://assets.bizneo.com/x.png" /></div>
  <div class="content"><div class="info">
    <div class="title">${title}</div>
    <div class="details">
      ${spans.map((s) => `<span>${s}\n <i class="huge-icon"></i></span>`).join('\n')}
    </div>
  </div></div>
</a>`;

const page = (cards) => `<html><body class="career-site headhunter_jobs index">
<main><section class="jobs"><div id="job-board" class="job-board"><div class="job-collection list">${cards.join('')}</div></div></section></main></body></html>`;

const EMPTY = page([]);
const PAGE1 = page([
  card('sales-development-representative-a29a9a44', '🚀 Sales Development Representative (SDR)', ['Buenos Aires', 'Teletrabajo/Remoto']),
  card('legal-compliance-operations-intern', 'Legal, Compliance &amp; Operations Intern', ['Madrid', 'Presencial']),
  card('analista-de-estrategia', 'Analista de Estrategia', ['Madrid', 'H&iacute;brido']),
  card('no-place', 'Role with no place', []),
]);

/**
 * Fake transport + captured calls. A page the fixture map does not carry
 * throws a 404-shaped error (so an unexpected request fails loudly).
 */
function makeFetch(bodies) {
  const calls = [];
  const fetchImpl = async (url, opts = {}) => {
    calls.push({ url, opts });
    const body = typeof bodies === 'function'
      ? bodies(url)
      : (bodies instanceof Map ? bodies.get(url) : bodies[url]);
    if (body instanceof Error) throw body;
    if (typeof body !== 'string') throw Object.assign(new Error(`no fixture for ${url}`), { status: 404 });
    return { ok: true, status: 200, headers: { get: () => null }, text: async () => body };
  };
  const run = (entry = ENTRY, extra = {}) => fetchBizneo(bizneoAdapter.buildEndpoint(entry), {
    fetchImpl, company: entry, sleep: async () => {}, ...extra,
  });
  return { calls, run };
}

// ── registry meta + adapter contract ─────────────────────────────────────────

test('bizneo: meta — value, label, region en; adapter contract shape', () => {
  assert.deepEqual(meta, { value: 'bizneo', label: 'Bizneo HR', region: 'en' });
  assert.equal(bizneoAdapter.id, 'bizneo');
  assert.equal(bizneoAdapter.label, 'Bizneo HR');
  assert.equal(typeof bizneoAdapter.matches, 'function');
  assert.equal(typeof bizneoAdapter.buildEndpoint, 'function');
  assert.equal(typeof bizneoAdapter.fetch, 'function');
  // Parent parity: own-domain boards carry no vendor host, so there is no
  // detect() — an entry reaches Bizneo only through an explicit provider pin.
  assert.equal(bizneoAdapter.detect, undefined);
});

test('bizneo: adapter is explicit-only (provider: bizneo) and rebuilds the board origin', () => {
  assert.equal(bizneoAdapter.matches(ENTRY), true);
  assert.equal(bizneoAdapter.matches({ name: 'X', provider: 'bizneo', careers_url: 'https://jobs.x.example/jobs' }), true);
  // Own-domain boards: a careers_url alone never claims an entry.
  assert.equal(bizneoAdapter.matches({ name: 'X', careers_url: `https://${HOST}/jobs` }), false);
  assert.equal(bizneoAdapter.matches({ name: 'X', careers_url: 'https://acme.bizneo.com/' }), false);
  assert.equal(bizneoAdapter.matches(null), false);

  assert.equal(bizneoAdapter.buildEndpoint(ENTRY), LIST);
  // The path, query and fragment of the entry never reach the request.
  assert.equal(bizneoAdapter.buildEndpoint({ ...ENTRY, careers_url: `https://${HOST}/other/path?x=1#frag` }), LIST);
  assert.equal(bizneoAdapter.buildEndpoint({ name: 'X', provider: 'bizneo' }), null);
  assert.equal(bizneoAdapter.buildEndpoint({ name: 'X', provider: 'bizneo', careers_url: 'http://x.example/jobs' }), null);
});

// ── parser ───────────────────────────────────────────────────────────────────

test('bizneo: parses every card — title, absolute url, remote/hybrid/onsite, places kept apart', () => {
  const { jobs, cards } = parseListingPage(PAGE1, HOST, 'Acme');
  assert.equal(cards, 4);
  assert.equal(jobs.length, 4);
  const [a, b, c, d] = jobs;
  assert.equal(a.title, '🚀 Sales Development Representative (SDR)');
  assert.equal(a.url, `https://${HOST}/jobs/sales-development-representative-a29a9a44`);
  assert.equal(a.company, 'Acme');
  assert.equal(a.location, 'Buenos Aires, Remote');
  assert.equal(a.workplaceType, 'Remote');
  assert.equal(a.isRemote, true);
  assert.equal(b.title, 'Legal, Compliance & Operations Intern', 'title entity decoded once');
  assert.equal(b.location, 'Madrid');
  assert.equal(b.workplaceType, 'Onsite');
  assert.equal(b.isRemote, false);
  assert.equal(c.workplaceType, 'Hybrid', 'entity-encoded "Híbrido" -> hybrid');
  assert.equal(c.location, 'Madrid');
  assert.equal(d.location, '');
  assert.equal(d.workplaceType, '');
  assert.equal(d.isRemote, false);
  assert.ok(jobs.every((j) => !('date' in j) && !('postedAt' in j) && !('locations' in j) && !('listingIdentity' in j)));
});

test('bizneo: rows normalize to the scanner shape — undated, source/id stamped, workplace label', async () => {
  const { run } = makeFetch(new Map([[LIST, PAGE1], [`${LIST}?page=2`, EMPTY]]));
  const jobs = await run();
  const [a, b, c, d] = jobs;
  assert.equal(a.id, `bizneo-${a.url}`);
  assert.equal(a.source, 'bizneo');
  assert.ok(jobs.every((j) => j.date === '' && j.salary === '' && j.snippet === '' && j.relocates === false));
  assert.equal(a.workplaceType, 'Remote');
  assert.equal(b.workplaceType, 'Onsite');
  assert.equal(c.workplaceType, 'Hybrid');
  assert.equal(d.workplaceType, '');
  assert.ok(jobs.every((j) => !('locations' in j) && !('postedAt' in j) && !('listingIdentity' in j)));
});

test('bizneo: rows without title/link, a blank link, off-host, plain-http and malformed links are dropped', () => {
  const html = page([
    card('ok', 'Good', ['Madrid']),
    '<a class="job-card" href="https://empleo.acme.example.com/jobs/no-title"><div class="details"><span>Madrid</span></div></a>',
    '<a class="job-card"><div class="title">No link</div></a>',
    '<a class="job-card" href=""><div class="title">Blank link</div></a>',
    card('elsewhere', 'Other host', ['Madrid'], 'evil.example.com'),
    '<a class="job-card" href="http://empleo.acme.example.com/jobs/plain"><div class="title">Plain http</div></a>',
    '<a class="job-card" href="http://[::1"><div class="title">Malformed link</div></a>',
  ]);
  const { jobs, cards } = parseListingPage(html, HOST, 'Acme');
  assert.equal(cards, 7);
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].title, 'Good');
});

// ── fetch walk ───────────────────────────────────────────────────────────────

test('bizneo: fetch returns the board and a page past the end stops the walk', async () => {
  const { calls, run } = makeFetch(new Map([[LIST, PAGE1], [`${LIST}?page=2`, EMPTY]]));
  const jobs = await run();
  assert.equal(jobs.length, 4);
  assert.equal(calls.length, 2);
  assert.equal(calls[1].url, `${LIST}?page=2`);
  assert.ok(calls.every((c) => c.opts.redirect === 'error'));
  assert.ok(calls.every((c) => /Bizneo|Mozilla/i.test(String(c.opts.headers['User-Agent'] ?? c.opts.headers['user-agent'] ?? ''))));
  assert.equal(calls[0].opts.headers['Accept-Language'] || calls[0].opts.headers['accept-language'],
    'es-ES,es;q=0.9,en;q=0.8');
});

test('bizneo: paginates and de-duplicates by url', async () => {
  const p2 = page([card('second-page', 'Second page job', ['Sevilla']), card('legal-compliance-operations-intern', 'Dup', ['Madrid'])]);
  const { run } = makeFetch(new Map([[LIST, PAGE1], [`${LIST}?page=2`, p2], [`${LIST}?page=3`, EMPTY]]));
  const jobs = await run();
  assert.equal(jobs.length, 5);
  assert.ok(jobs.some((j) => j.title === 'Second page job'));
});

test('bizneo: a repeated page ends the walk; a page of already-seen postings does not', async () => {
  // A board that ignores ?page and serves page 1 again must not loop.
  const same = makeFetch(new Map([[LIST, PAGE1], [`${LIST}?page=2`, PAGE1]]));
  const jobs = await same.run();
  assert.equal(jobs.length, 4);
  assert.equal(same.calls.length, 2);

  // The stop comes from what the page returned, not from how many rows are new.
  const dupOnly = page([card('legal-compliance-operations-intern', 'Dup', ['Madrid'])]);
  const later = makeFetch(new Map([
    [LIST, PAGE1],
    [`${LIST}?page=2`, dupOnly],
    [`${LIST}?page=3`, page([card('third', 'Third page job', ['Sevilla'])])],
    [`${LIST}?page=4`, EMPTY],
  ]));
  const jobs2 = await later.run();
  assert.equal(later.calls.length, 4);
  assert.ok(jobs2.some((j) => j.title === 'Third page job'));
});

test('bizneo: max_pages stops the walk, is marked truncated + warned, and is clamped to 100', async () => {
  const endless = (url) => {
    const n = Number(new URL(url).searchParams.get('page') || 1);
    return page([card(`job-${n}`, `Job ${n}`, ['Madrid'])]);
  };
  const warn = console.warn;
  const warned = [];
  console.warn = (m) => warned.push(String(m));
  try {
    const capped = makeFetch(endless);
    const jobs = await capped.run({ ...ENTRY, max_pages: 3 });
    assert.equal(capped.calls.length, 3);
    assert.equal(jobs.length, 3);
    assert.equal(jobs.truncated?.reason, 'page-cap');
    assert.ok(warned.some((m) => /raise max_pages/.test(m)));

    const huge = makeFetch(endless);
    const all = await huge.run({ ...ENTRY, max_pages: 100000 });
    assert.equal(huge.calls.length, 100, 'hard clamp 100');
    assert.equal(all.length, 100);
  } finally {
    console.warn = warn;
  }
});

test('bizneo: a failing later page propagates unwrapped', async () => {
  const boom = Object.assign(new Error('HTTP 503'), { status: 503 });
  const { run } = makeFetch((url) => {
    if (url.includes('page=2')) return boom;
    return PAGE1;
  });
  await assert.rejects(() => run(), (err) => err === boom);
});

// ── guards: the entry host is validated before any request ───────────────────

test('bizneo: http, malformed or missing careers_url throws before any request', async () => {
  for (const [label, careers_url] of [
    ['http', `http://${HOST}/jobs`],
    ['malformed', 'not a url'],
    ['missing', undefined],
  ]) {
    const calls = [];
    const run = () => fetchBizneo(bizneoAdapter.buildEndpoint({ ...ENTRY, careers_url }), {
      fetchImpl: async (u) => { calls.push(u); return { ok: true, status: 200, headers: { get: () => null }, text: async () => PAGE1 }; },
      company: { ...ENTRY, careers_url },
    });
    await assert.rejects(run, Error, label);
    assert.equal(calls.length, 0, label);
  }
});

test('bizneo: credentials, port, IP literals and local names are refused before any request', async () => {
  for (const [label, careers_url] of [
    ['credentials', `https://user:pw@${HOST}/jobs`],
    ['port', `https://${HOST}:8443/jobs`],
    ['bare IPv4', 'https://169.254.169.254/jobs'],
    ['decimal IPv4', 'https://2130706433/jobs'],
    ['IPv6 literal', 'https://[::1]/jobs'],
    ['localhost', 'https://localhost/jobs'],
    ['internal name', 'https://jobs.corp.internal/jobs'],
    ['single label', 'https://intranet/jobs'],
  ]) {
    const calls = [];
    await assert.rejects(() => fetchBizneo(bizneoAdapter.buildEndpoint({ ...ENTRY, careers_url }), {
      fetchImpl: async (u) => { calls.push(u); return { ok: true, status: 200, headers: { get: () => null }, text: async () => PAGE1 }; },
      company: { ...ENTRY, careers_url },
    }), /public named https host/, label);
    assert.equal(calls.length, 0, label);
  }
});

test('bizneo: an endpoint on another host is refused before any request', async () => {
  // The adapter builds the endpoint from the entry's own host; a supplied one
  // must agree with it, or the walk could be aimed at another origin.
  const calls = [];
  await assert.rejects(() => fetchBizneo('https://other.example.com/jobs', {
    fetchImpl: async (u) => { calls.push(u); return { ok: true, status: 200, headers: { get: () => null }, text: async () => PAGE1 }; },
    company: ENTRY,
  }), /does not match the entry's careers_url host/);
  assert.equal(calls.length, 0);
});

test('bizneo: origin is rebuilt from the hostname only (path discarded)', async () => {
  const { calls, run } = makeFetch(new Map([[LIST, EMPTY]]));
  await run({ ...ENTRY, careers_url: `https://${HOST}/other/path?x=1` });
  assert.equal(calls[0].url, LIST);
});

// ── empty vs broken ──────────────────────────────────────────────────────────

test('bizneo: a career site with no cards is an empty board', async () => {
  const { run } = makeFetch(new Map([[LIST, EMPTY]]));
  assert.deepEqual(await run(), []);
});

test('bizneo: cards present but none parsed throws on page 1 and on a later page', async () => {
  const broken = `<html><body class="career-site"><a class="job-card" href="https://${HOST}/jobs/x"><span>markup changed</span></a></body></html>`;
  await assert.rejects(() => makeFetch(new Map([[LIST, broken]])).run(), /markup changed/);
  await assert.rejects(() => makeFetch(new Map([[LIST, PAGE1], [`${LIST}?page=2`, broken]])).run(),
    (err) => /markup changed/.test(err.message) && /page=2/.test(err.message));
});

test('bizneo: posting links with no cards throws — an empty board is only a cardless career site', async () => {
  const noCards = '<html><body class="career-site"><ul><li><a href="/jobs/some-role">Some role</a></li></ul></body></html>';
  await assert.rejects(() => makeFetch(new Map([[LIST, noCards]])).run(), /no job cards/);
  await assert.rejects(() => makeFetch(new Map([[LIST, PAGE1], [`${LIST}?page=2`, noCards]])).run(), /no job cards/);
});

test('bizneo: a page that is not a Bizneo career site throws instead of reading as empty', async () => {
  await assert.rejects(() => makeFetch(new Map([[LIST, '<html><body><h1>Maintenance</h1></body></html>']])).run(),
    /does not look like a Bizneo career site/);
  await assert.rejects(() => makeFetch(new Map([
    [LIST, PAGE1],
    [`${LIST}?page=2`, '<html><body><h1>Service unavailable</h1></body></html>'],
  ])).run(), (err) => /does not look like a Bizneo career site/.test(err.message) && /page=2/.test(err.message));
});
