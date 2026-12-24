/**
 * Viterbit source (CAR-314, parent #7335) — CI-isolated suite.
 *
 * Ported from the parent's tests/providers/viterbit.test.mjs, translated to
 * the web-ui scan-row contract: the origin guard (only the hostname of an
 * https careers_url is taken, and a non-public host is refused), the age in
 * words → calendar day parser, the home-page card parser (title, url,
 * city + work model, date; one row per posting; card-less vs markup-change
 * vs not-a-Viterbit-page), and fetch() (one request to the rebuilt origin
 * with redirect:'error', refusal of a non-https entry before any request, a
 * transient 503 retried, a Cloudflare challenge named and never worked
 * around, a rejection propagated unwrapped).
 *
 * No network: every parser is pure and fetchViterbit runs on a fake fetchImpl.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  meta,
  parseViterbitBoard,
  parsePostedAt,
  resolveViterbitOrigin,
  fetchViterbit,
} from '../server/lib/sources/viterbit.mjs';
import { viterbitAdapter } from '../server/lib/portals/adapters/viterbit.mjs';

const ORIGIN = 'https://careers.acme.example';

// The shape of a live home page, trimmed: one tab per posting with a title
// anchor and a few <p> facts, then the "no offers" block, which the real page
// carries even when it lists postings. Values are fictional.
const card = ({ href, title, place, age, extra = '' }) => `
<div data-value="${title}" class="tab-pane fade vb-jobs-tab active show col-lg-9" data-department="d1">
  <div class="kt-widget4 vb-jobs4"><div class="kt-widget4__item"><div class="kt-widget4__info">
    <a ${href === null ? '' : `href="${href}" `}class="kt-widget4__username vb-job-title">
      ${title}
    </a>
    <div style="display: flex">
      <p class="kt-widget4__text"><i class="la la-tag"></i> Operations</p>
      ${place === undefined ? '' : `<p class="kt-widget4__text ml-3"><i class="la la-map-marker"></i>
        ${place}
      </p>`}
      ${age === undefined ? '' : `<p class="kt-widget4__text ml-3"><i class="la la-clock-o"></i> ${age}</p>`}
      ${extra}
    </div>
  </div><a href="${href}" class="btn btn-bold vb-label-custom">Aplicar</a></div></div>
</div>`;
const page = (cards) => `<!DOCTYPE html><html><body>
<div id="list-jobs-container--jobs-mps-" data-pagination="10">${cards.join('')}</div>
<div id="jobs-pagination"><ul class="pagination kt-pagination__links"></ul></div>
<div class="text-left vb-jobs" id="empty-jobs"><div class="kt-widget4__item">No se han encontrado ofertas</div></div>
</body></html>`;

const NOW = Date.UTC(2026, 10, 18, 15, 30);
const day = (d) => Date.UTC(2026, 10, 18 - d);
const isoDay = (ms) => new Date(ms).toISOString().slice(0, 10);

const FULL_PAGE = page([
  card({ href: '/ops-lead-AAAA11112222/', title: 'Ops &amp; Strategy Lead', place: 'Madrid\n (Híbrido)', age: 'hace 3 días',
    extra: '<p class="kt-widget4__text ml-3"><i class="flaticon-piggy-bank"></i> 25.000,00 € - 30.000,00 € (Anual)</p>' }),
  card({ href: '/data-analyst-BBBB11112222/', title: 'Data Analyst', place: 'Barcelona (Remoto)', age: 'hace 1 mes' }),
  card({ href: '/site-manager-CCCC11112222/', title: 'Site Manager', place: 'Sevilla (Presencial)', age: 'hoy' }),
  card({ href: '/support-DDDD11112222/', title: 'Support Engineer', place: 'España (Remoto)', age: 'ayer' }),
  card({ href: '/bare-EEEE11112222/', title: 'Bare Card' }),
  card({ href: '/ops-lead-AAAA11112222/', title: 'Ops &amp; Strategy Lead', place: 'Madrid (Híbrido)', age: 'hace 3 días' }),
  card({ href: 'https://other.example/foreign-FFFF/', title: 'Foreign Host', place: 'Madrid' }),
  card({ href: '/no-title-GGGG/', title: '' }),
]);

test('viterbit: meta and the adapter contract', () => {
  assert.deepEqual(meta, { value: 'viterbit', label: 'Viterbit', region: 'en' });
  assert.equal(viterbitAdapter.id, 'viterbit');
  assert.equal(viterbitAdapter.label, 'Viterbit');
  assert.equal(typeof viterbitAdapter.matches, 'function');
  assert.equal(typeof viterbitAdapter.buildEndpoint, 'function');
  assert.equal(typeof viterbitAdapter.fetch, 'function');
});

test('viterbit: the adapter matches only an explicit provider: viterbit', () => {
  assert.equal(viterbitAdapter.matches({ provider: 'viterbit', careers_url: 'https://careers.prosegur.com' }), true);
  // Explicit-only: an employer's own domain is never claimed by URL pattern.
  assert.equal(viterbitAdapter.matches({ careers_url: 'https://careers.prosegur.com' }), false);
  assert.equal(viterbitAdapter.matches({ careers_url: 'https://acme.viterbit.site/' }), false);
  assert.equal(viterbitAdapter.matches({ provider: 'greenhouse' }), false);
  assert.equal(viterbitAdapter.matches({}), false);
  assert.equal(viterbitAdapter.matches(null), false);
});

test('viterbit: buildEndpoint returns the origin of careers_url, or null — never throws', () => {
  assert.equal(
    viterbitAdapter.buildEndpoint({ careers_url: 'https://careers.prosegur.com/es/ofertas?x=1#top' }),
    'https://careers.prosegur.com',
  );
  for (const company of [
    {},
    null,
    { careers_url: 'http://careers.prosegur.com' },
    { careers_url: 'not a url' },
    { careers_url: 'https://localhost/' },
    { careers_url: 'https://169.254.169.254/' },
  ]) {
    assert.equal(viterbitAdapter.buildEndpoint(company), null);
  }
});

test('viterbit: resolveViterbitOrigin keeps only the hostname', () => {
  assert.equal(resolveViterbitOrigin('https://careers.acme.example:8443/jobs?x=1#frag'), ORIGIN);
  assert.equal(resolveViterbitOrigin('https://user:pass@careers.acme.example/x'), ORIGIN);
  assert.equal(resolveViterbitOrigin('  https://careers.acme.example/  '), ORIGIN);
  // The URL parser's trailing-dot form is the same public host.
  assert.equal(resolveViterbitOrigin('https://careers.acme.example./x'), ORIGIN);
});

test('viterbit: resolveViterbitOrigin refuses non-https, non-public and malformed input', () => {
  for (const bad of [
    'http://careers.acme.example',
    'not a url',
    '',
    null,
    42,
    undefined,
    'https://localhost/',
    'https://localhost.localdomain/',
    'https://127.0.0.1/jobs',
    'https://169.254.169.254/',
    'https://[::1]/',
    'https://box.local/',
    'https://intranet/',
    'https:///nohost',
  ]) {
    assert.equal(resolveViterbitOrigin(bad), null, String(bad));
  }
});

test('viterbit: parsePostedAt turns an age in Spanish or English into the calendar day it implies', () => {
  const cases = [
    ['hace 19 horas', day(1)],
    ['hace 2 horas', day(0)],
    ['hoy', day(0)],
    ['today', day(0)],
    ['ayer', day(1)],
    ['yesterday', day(1)],
    ['hace 3 días', day(3)],
    ['hace 2 semanas', day(14)],
    ['hace 1 mes', day(30)],
    ['2 days ago', day(2)],
    ['hace un rato', undefined],
    ['', undefined],
  ];
  for (const [label, want] of cases) {
    assert.equal(parsePostedAt(label, NOW), want, label);
  }
  // The clock only moves the day boundary, so the same posting keeps its date
  // later the same day.
  assert.equal(parsePostedAt('hace 2 horas', NOW), parsePostedAt('hace 2 horas', NOW + 3_600_000));
});

test('viterbit: parseViterbitBoard maps title, url, city, work model and date; one row per posting', () => {
  const jobs = parseViterbitBoard(FULL_PAGE, ORIGIN, 'Acme', NOW);
  assert.deepEqual(jobs, [
    {
      id: 'viterbit-ops-lead-AAAA11112222',
      title: 'Ops & Strategy Lead',
      company: 'Acme',
      url: `${ORIGIN}/ops-lead-AAAA11112222/`,
      salary: '',
      location: 'Madrid',
      isRemote: false,
      workplaceType: 'Hybrid',
      relocates: false,
      date: isoDay(day(3)),
      snippet: '',
      source: 'viterbit',
    },
    {
      id: 'viterbit-data-analyst-BBBB11112222',
      title: 'Data Analyst',
      company: 'Acme',
      url: `${ORIGIN}/data-analyst-BBBB11112222/`,
      salary: '',
      location: 'Barcelona · Remote',
      isRemote: true,
      workplaceType: 'Remote',
      relocates: false,
      date: isoDay(day(30)),
      snippet: '',
      source: 'viterbit',
    },
    {
      id: 'viterbit-site-manager-CCCC11112222',
      title: 'Site Manager',
      company: 'Acme',
      url: `${ORIGIN}/site-manager-CCCC11112222/`,
      salary: '',
      location: 'Sevilla',
      isRemote: false,
      workplaceType: 'Onsite',
      relocates: false,
      date: isoDay(day(0)),
      snippet: '',
      source: 'viterbit',
    },
    {
      id: 'viterbit-support-DDDD11112222',
      title: 'Support Engineer',
      company: 'Acme',
      url: `${ORIGIN}/support-DDDD11112222/`,
      salary: '',
      location: 'España · Remote',
      isRemote: true,
      workplaceType: 'Remote',
      relocates: false,
      date: isoDay(day(1)),
      snippet: '',
      source: 'viterbit',
    },
    {
      id: 'viterbit-bare-EEEE11112222',
      title: 'Bare Card',
      company: 'Acme',
      url: `${ORIGIN}/bare-EEEE11112222/`,
      salary: '',
      location: '',
      isRemote: false,
      workplaceType: '',
      relocates: false,
      date: '',
      snippet: '',
      source: 'viterbit',
    },
  ]);
});

test('viterbit: a card with no facts keeps title and url; unreadable cards are dropped', () => {
  const jobs = parseViterbitBoard(FULL_PAGE, ORIGIN, 'Acme', NOW);
  assert.equal(jobs.every((j) => j.title && j.url.startsWith(`${ORIGIN}/`)), true);
  assert.equal(jobs.some((j) => /Foreign Host/.test(j.title)), false, 'another host is dropped');
  assert.equal(jobs.length, 5, 'no-title, foreign-host and the duplicate row are dropped');
  assert.equal(new Set(jobs.map((j) => j.url)).size, jobs.length);
});

test('viterbit: single-quoted links, an unknown work model and a malformed link are handled per card', () => {
  // The last card is readable on purpose: its facts are the ones read from the
  // tail of the page (no next title to stop at).
  const mixed = page([
    card({ href: 'http://[', title: 'Broken Link', place: 'Madrid', age: 'hace 2 días' }),
    `<div class="vb-jobs-tab"><a href='/quoted-AAAA1111/' class="kt-widget4__username vb-job-title">Quoted &amp; Fine</a>
      <p class="kt-widget4__text"><i class="la la-map-marker"></i> Madrid (Teletrabajo)</p>
      <p class="kt-widget4__text"><i class="la la-clock-o"></i> hace 1 año</p></div>`,
    card({ href: '/last-BBBB2222/', title: 'Last Card', place: 'Valencia (Híbrido)' }),
  ]);
  const jobs = parseViterbitBoard(mixed, ORIGIN, 'Acme', NOW);
  assert.deepEqual(jobs.map(({ title, url, location, workplaceType, isRemote, date }) => ({ title, url, location, workplaceType, isRemote, date })), [
    // A bracket that names no work model the card renders leaves it empty.
    { title: 'Quoted & Fine', url: `${ORIGIN}/quoted-AAAA1111/`, location: 'Madrid', workplaceType: '', isRemote: false, date: isoDay(day(365)) },
    { title: 'Last Card', url: `${ORIGIN}/last-BBBB2222/`, location: 'Valencia', workplaceType: 'Hybrid', isRemote: false, date: '' },
  ]);
  assert.equal(jobs.some((j) => /Broken Link/.test(j.title)), false, 'a malformed link is dropped, not fatal');
});

test('viterbit: a Viterbit page with the "no offers" block and no cards is an empty board', () => {
  assert.deepEqual(parseViterbitBoard(page([]), ORIGIN, 'Acme'), []);
});

test('viterbit: cards present but none readable throws (changed markup), not an empty board', () => {
  assert.throws(
    () => parseViterbitBoard(page([card({ href: null, title: 'No Href' })]), ORIGIN, 'Acme'),
    /job cards but none could be parsed/,
  );
  assert.throws(
    () => parseViterbitBoard(page([card({ href: '', title: 'Blank Link' })]), ORIGIN, 'Acme'),
    /job cards but none could be parsed/,
  );
});

test('viterbit: the "no offers" block does not hide a board whose title class changed', () => {
  const renamed = page([card({ href: '/ops-lead-AAAA11112222/', title: 'Ops Lead', place: 'Madrid' })])
    .replaceAll('vb-job-title', 'renamed-title')
    .replaceAll('vb-label-custom', 'renamed-btn');
  assert.throws(() => parseViterbitBoard(renamed, ORIGIN, 'Acme'), /still carries job card markup/);
});

test('viterbit: a genuinely empty board as the real page renders it stays empty', () => {
  const realEmpty = `<!DOCTYPE html><html><head><style>.vb-job-title:hover{color:#000}</style></head><body>
<div id="list-jobs-container--jobs-mps-" data-pagination="10"><div class="vb-jobs-tab col-lg-9"></div></div>
<div class="text-left vb-jobs mt-0 pt-0" id="empty-jobs"> <div class="tab-pane fadeIn vb-jobs-tab"> <div class="kt-widget4 vb-jobs4"> <div class="kt-widget4__item"> No se han encontrado ofertas </div></div></div></div>
</body></html>`;
  assert.deepEqual(parseViterbitBoard(realEmpty, ORIGIN, 'Acme'), []);

  // Card class names in a stylesheet or a script are not a card.
  const cssEmpty = realEmpty.replace('</style>', '.kt-widget4__username{font-weight:500}.vb-label-custom{color:#000}</style><script>var s = ".kt-widget4__username";</script>');
  assert.deepEqual(parseViterbitBoard(cssEmpty, ORIGIN, 'Acme'), []);

  // A data attribute that merely ends in "class" is not a class attribute.
  const dataClassEmpty = realEmpty.replace('<div id="list-jobs-container', '<div data-class="kt-widget4__username" data-x-class="vb-label-custom" id="list-jobs-container');
  assert.deepEqual(parseViterbitBoard(dataClassEmpty, ORIGIN, 'Acme'), []);

  // A class that only CONTAINS a card class name is another class.
  const prefixedEmpty = realEmpty.replace('<div id="list-jobs-container', '<div class="hover:vb-label-custom md:kt-widget4__username x" id="list-jobs-container');
  assert.deepEqual(parseViterbitBoard(prefixedEmpty, ORIGIN, 'Acme'), []);

  // A whole card class token, quoted either way or unquoted, next to the
  // "no offers" block means the page still renders cards.
  for (const attr of ['class="btn vb-label-custom"', "class='kt-widget4__username x'", 'class=vb-label-custom']) {
    const withToken = realEmpty.replace('<div id="list-jobs-container', `<a href="#" ${attr}>x</a><div id="list-jobs-container`);
    assert.throws(() => parseViterbitBoard(withToken, ORIGIN, 'Acme'), /still carries job card markup/, attr);
  }
});

test('viterbit: a page that is not a Viterbit careers site throws instead of reading as empty', () => {
  assert.throws(
    () => parseViterbitBoard('<html><body><h1>Careers</h1></body></html>', ORIGIN, 'Acme'),
    /not a Viterbit careers site/,
  );
  // A missing page reads the same way — never a crash.
  assert.throws(() => parseViterbitBoard(null, ORIGIN, 'Acme'), /not a Viterbit careers site/);
});

/** A fake fetchImpl serving one body, recording every call. */
function serve(body, status = 200) {
  const calls = [];
  const fetchImpl = async (url, opts = {}) => {
    calls.push({ url, opts });
    return { ok: status >= 200 && status < 300, status, text: async () => body };
  };
  return { calls, fetchImpl };
}

test('viterbit: fetch() makes one request to the rebuilt origin with redirect: "error"', async () => {
  const { calls, fetchImpl } = serve(FULL_PAGE);
  const jobs = await fetchViterbit(`${ORIGIN}/`, { fetchImpl, company: { name: 'Acme', careers_url: 'https://careers.acme.example/jobs?x=1' } });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, `${ORIGIN}/`);
  assert.equal(calls[0].opts.redirect, 'error');
  assert.equal(jobs.length, 5);
  assert.equal(jobs[0].company, 'Acme');
});

test('viterbit: fetch() refuses a non-https careers_url before any request', async () => {
  const { calls, fetchImpl } = serve(FULL_PAGE);
  await assert.rejects(
    () => fetchViterbit('http://careers.acme.example/', { fetchImpl, company: { name: 'Acme', careers_url: 'http://careers.acme.example' } }),
    /needs an https careers_url/,
  );
  assert.equal(calls.length, 0);
});

test('viterbit: fetch() falls back to the endpoint when the entry names no careers_url', async () => {
  // An entry with no name and no careers_url still reads the validated endpoint,
  // and its rows carry the empty company the scanner then fills from the entry.
  const { calls, fetchImpl } = serve(FULL_PAGE);
  const jobs = await fetchViterbit(`${ORIGIN}/`, { fetchImpl });
  assert.equal(calls[0].url, `${ORIGIN}/`);
  assert.equal(jobs.length, 5);
  assert.equal(jobs[0].company, '');

  // With no URL anywhere, the failure names the entry rather than the origin.
  await assert.rejects(
    () => fetchViterbit('http://careers.acme.example/', { fetchImpl }),
    /^Error: viterbit: entry needs an https careers_url/,
  );
  assert.equal(calls.length, 1, 'the refused entry made no second request');
});

test('viterbit: an empty 200 body is a markup failure, never an empty board', async () => {
  const { calls, fetchImpl } = serve(undefined);
  await assert.rejects(
    () => fetchViterbit(`${ORIGIN}/`, { fetchImpl, retries: 0, company: { name: 'Acme', careers_url: ORIGIN } }),
    /not a Viterbit careers site/,
  );
  assert.equal(calls.length, 1);
});

test('viterbit: fetch() retries a transient 503 once', async () => {
  let attempts = 0;
  const fetchImpl = async () => {
    attempts += 1;
    if (attempts === 1) throw Object.assign(new Error('HTTP 503'), { status: 503 });
    return { ok: true, status: 200, text: async () => FULL_PAGE };
  };
  const jobs = await fetchViterbit(`${ORIGIN}/`, {
    fetchImpl,
    retries: 1,
    retryDelayMs: 0,
    company: { name: 'Acme', careers_url: ORIGIN },
  });
  assert.equal(attempts, 2);
  assert.equal(jobs.length, 5);
});

test('viterbit: a Cloudflare challenge is a named failure after one request, never retried', async () => {
  const challenge = '<!DOCTYPE html><html><head><title>Just a moment...</title></head><body>cf-mitigated</body></html>';
  const { calls, fetchImpl } = serve(challenge);
  await assert.rejects(
    () => fetchViterbit(`${ORIGIN}/`, { fetchImpl, retries: 0, company: { name: 'Acme', careers_url: ORIGIN } }),
    /Cloudflare challenge; not bypassed/,
  );
  assert.equal(calls.length, 1);

  // A transport that reports the mitigation header on its error is named too.
  let errCalls = 0;
  await assert.rejects(
    () => fetchViterbit(`${ORIGIN}/`, {
      retries: 0,
      company: { name: 'Acme', careers_url: ORIGIN },
      fetchImpl: async () => {
        errCalls += 1;
        throw Object.assign(new Error('HTTP 403'), { status: 403, cfMitigated: 'challenge' });
      },
    }),
    /Cloudflare challenge; not bypassed/,
  );
  assert.equal(errCalls, 1);
});

test('viterbit: fetch() propagates a transport rejection unwrapped', async () => {
  class Sentinel extends Error {}
  const sentinel = new Sentinel('budget');
  await assert.rejects(
    () => fetchViterbit(`${ORIGIN}/`, { retries: 0, fetchImpl: async () => { throw sentinel; }, company: { name: 'Acme', careers_url: ORIGIN } }),
    (err) => err === sentinel,
  );
});
