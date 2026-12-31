/**
 * CAR-380 — server-side paging/filtering/aggregation for GET /api/scan-results
 * and the light #/map (#/stats) view.
 *
 * Regression: the bare endpoint shipped the whole 2.8–3.4 MB snapshot on every
 * #/scan and #/map mount (up to 11.9 s). The SPA now asks for one page plus a
 * small aggregates block; #/map and #/stats ask for the lite view (no bodies).
 * CI-isolated: mkdtemp CAREER_OPS_ROOT, in-process server on an ephemeral port.
 */
import { test, before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, utimesSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';

let server, baseUrl, dir;

const DESC = 'x'.repeat(4000);
const iso = (daysAgo) => new Date(Date.now() - daysAgo * 86400000).toISOString().slice(0, 10);

const SPECIAL_EN = [
  { company: 'Acme', title: 'Senior Backend Engineer', location: 'Berlin, Germany', source: 'greenhouse', isRemote: false, workplaceType: 'Onsite', relocates: false, date: iso(0), salary: '90000 EUR', url: 'https://x/en/1', description: DESC },
  { company: 'Globex', title: 'Staff Platform Engineer', location: 'Remote', source: 'lever', isRemote: true, workplaceType: 'Remote', relocates: false, date: iso(3), salary: '', url: 'https://x/en/2', description: DESC },
  { company: 'Initech', title: 'Junior Developer', location: 'London, UK', source: 'ashby', isRemote: false, workplaceType: 'Hybrid', relocates: false, date: iso(10), salary: '', url: 'https://x/en/3', description: DESC },
  { company: 'Umbrella', title: 'Engineering Manager', location: 'Remote', source: 'remoteok', isRemote: true, workplaceType: 'Remote', relocates: true, date: iso(40), salary: '', url: 'https://x/en/4', description: DESC },
  { company: 'Stark', title: 'Data Scientist', location: 'New York, USA', source: 'greenhouse', isRemote: false, workplaceType: 'Onsite', relocates: false, date: iso(0), salary: '120000 USD', url: 'https://x/en/5', description: DESC },
  { company: 'Wayne', title: 'Senior Data Engineer', location: 'Toronto, Canada', source: 'lever', isRemote: false, workplaceType: 'Onsite', relocates: false, date: iso(2), salary: '', url: 'https://x/en/6', description: DESC },
];
const FILLER_COUNT = 294;
const FILLERS = Array.from({ length: FILLER_COUNT }, (_, i) => ({
  company: `Filler ${i}`, title: `Filler Engineer ${i}`, location: 'Berlin, Germany',
  source: 'greenhouse', isRemote: false, workplaceType: 'Onsite', relocates: false,
  date: iso(60), salary: '', url: `https://x/filler/${i}`, description: DESC,
}));
const RU_ROWS = [
  { company: 'Ромашка', title: 'Продуктовый менеджер', location: 'Москва', source: 'hh.ru', isRemote: false, workplaceType: 'Onsite', relocates: false, date: iso(0), salary: '', url: 'https://x/ru/1', description: DESC },
  { company: 'Вектор', title: 'Go разработчик', location: 'СПб', source: 'hh.ru', isRemote: false, workplaceType: 'Onsite', relocates: false, date: iso(1), salary: '', url: 'https://x/ru/2', description: DESC },
];
const EN_ROWS = [...SPECIAL_EN, ...FILLERS];
const TOTAL = EN_ROWS.length + RU_ROWS.length; // 302

const BIG = {
  en: { kind: 'en', when: '2026-10-08T10:00:00Z', errors: [], fresh: SPECIAL_EN.slice(0, 2), filtered: EN_ROWS },
  ru: { kind: 'ru', when: '2026-10-08T09:58:00Z', errors: [], fresh: [], filtered: RU_ROWS },
};

function seedBig() {
  writeFileSync(resolve(dir, 'data', 'last-scan.json'), JSON.stringify(BIG));
  const p = resolve(dir, 'data', 'last-scan.json');
  const t = new Date(Date.now() + 2000);
  utimesSync(p, t, t);
}

before(async () => {
  dir = mkdtempSync(resolve(tmpdir(), 'scanpaged-'));
  mkdirSync(resolve(dir, 'config'), { recursive: true });
  mkdirSync(resolve(dir, 'data'), { recursive: true });
  writeFileSync(resolve(dir, 'cv.md'), '# CV\n');
  writeFileSync(resolve(dir, 'config', 'profile.yml'), 'candidate:\n  full_name: X\n');
  writeFileSync(resolve(dir, 'portals.yml'), 'tracked_companies: []\n');
  writeFileSync(resolve(dir, 'data', 'applications.md'), '');
  seedBig();
  process.env.CAREER_OPS_ROOT = dir;
  const { createApp } = await import('../server/index.mjs');
  const app = createApp();
  await new Promise((r) => { server = app.listen(0, '127.0.0.1', () => { baseUrl = `http://127.0.0.1:${server.address().port}`; r(); }); });
});

after(async () => {
  if (server) { server.closeAllConnections?.(); await new Promise((r) => server.close(r)); }
  delete process.env.CAREER_OPS_ROOT;
});

const raw = async (path, headers) => {
  const res = await fetch(baseUrl + path, { headers });
  const text = await res.text();
  return { res, text, bytes: Buffer.byteLength(text) };
};

async function getJson(path) {
  return (await fetch(baseUrl + path)).json();
}

describe('paged mode (?page=&size=)', () => {
  test('returns one page + aggregates, not the whole snapshot', async () => {
    const bare = await raw('/api/scan-results');
    const paged = await raw('/api/scan-results?page=1&size=5');
    const b = JSON.parse(paged.text);
    assert.equal(b.mode, 'page');
    assert.equal(b.rows.length, 5);
    assert.equal(b.size, 5);
    assert.equal(b.page, 1);
    assert.equal(b.total, TOTAL);
    assert.equal(b.pages, Math.ceil(TOTAL / 5));
    assert.equal(b.aggregates.total, TOTAL);
    assert.ok(b.summary.en && b.summary.ru, 'summary carries per-region counts');
    assert.equal(b.summary.en.fresh, 2);
    assert.equal(b.summary.en.filtered, EN_ROWS.length);
    assert.equal(b.summary.ru.filtered, RU_ROWS.length);
    assert.ok(paged.bytes < bare.bytes / 10, `paged ${paged.bytes} bytes vs bare ${bare.bytes}`);
    assert.ok(paged.bytes < 60_000, `page + aggregates should stay small (got ${paged.bytes})`);
    assert.ok(b.rows.every((r) => r.description.length <= 4000), 'page rows keep the 4000-char cap');
  });

  test('page offset walks without overlap and clamps past the end', async () => {
    const a = await getJson('/api/scan-results?page=1&size=2');
    const b = await getJson('/api/scan-results?page=2&size=2');
    assert.deepEqual(a.rows.map((r) => r.url), ['https://x/en/1', 'https://x/en/2']);
    assert.deepEqual(b.rows.map((r) => r.url), ['https://x/en/3', 'https://x/en/4']);
    const past = await getJson('/api/scan-results?page=999&size=50');
    assert.equal(past.page, Math.ceil(TOTAL / 50), 'page clamps to the last valid page (1-based)');
    assert.ok(past.rows.length > 0);
    assert.equal(past.returned, past.rows.length);
    const alias = await getJson('/api/scan-results?page=1&pageSize=2');
    assert.equal(alias.mode, 'page');
    assert.equal(alias.size, 2);
    assert.equal(alias.rows.length, 2, 'pageSize is an alias for size');
  });

  test('scope=fresh restricts corpus and aggregates to the fresh set', async () => {
    const b = await getJson('/api/scan-results?page=1&size=50&scope=fresh');
    assert.equal(b.total, 2);
    assert.equal(b.aggregates.total, 2);
    assert.deepEqual(b.rows.map((r) => r.url).sort(), ['https://x/en/1', 'https://x/en/2']);
    assert.ok(b.rows.every((r) => r._fresh === true));
  });
});

describe('filters mirror the SPA semantics', () => {
  test('text search: OR across comma terms, substring on company/title/location', async () => {
    assert.equal((await getJson('/api/scan-results?page=1&size=50&q=globex')).total, 1);
    assert.equal((await getJson('/api/scan-results?page=1&size=50&q=Acme,Wayne')).total, 2);
    assert.equal((await getJson('/api/scan-results?page=1&size=50&q=продуктовый')).total, 1);
    assert.equal((await getJson('/api/scan-results?page=1&size=50&q=zzz-no-such-role')).total, 0);
  });

  test('exclude + inline -word exclude matching rows', async () => {
    const b = await getJson('/api/scan-results?page=1&size=50&q=' + encodeURIComponent('Senior,-Data'));
    assert.equal(b.total, 1);
    assert.equal(b.rows[0].company, 'Acme');
    const ex = await getJson('/api/scan-results?page=1&size=50&q=Engineer&ex=Wayne');
    assert.equal(ex.rows.some((r) => r.company === 'Wayne'), false);
    assert.equal(ex.rows.some((r) => r.company === 'Acme'), true);
  });

  test('work type: remote / hybrid / onsite / reloc', async () => {
    const remote = await getJson('/api/scan-results?page=1&size=50&type=remote');
    assert.deepEqual(remote.rows.map((r) => r.url).sort(), ['https://x/en/2', 'https://x/en/4']);
    assert.equal((await getJson('/api/scan-results?page=1&size=50&type=hybrid')).total, 1);
    const onsite = await getJson('/api/scan-results?page=1&size=50&type=onsite&q=Initech');
    assert.equal(onsite.total, 0, 'Hybrid row is not onsite');
    assert.equal((await getJson('/api/scan-results?page=1&size=50&type=reloc')).total, 1);
  });

  test('source, country and seniority filters', async () => {
    assert.equal((await getJson('/api/scan-results?page=1&size=50&src=lever')).total, 2);
    assert.equal((await getJson('/api/scan-results?page=1&size=50&src=hh.ru')).total, 2);
    assert.equal((await getJson('/api/scan-results?page=1&size=50&q=Acme&cc=de')).total, 1);
    assert.equal((await getJson('/api/scan-results?page=1&size=50&q=Acme&cc=fr')).total, 0);
    const senior = await getJson('/api/scan-results?page=1&size=50&sen=senior');
    assert.deepEqual(senior.rows.map((r) => r.url).sort(), ['https://x/en/1', 'https://x/en/6']);
  });

  test('age, salary and include-without-salary', async () => {
    const week = await getJson('/api/scan-results?page=1&size=50&age=7');
    assert.equal(week.total, 6, 'rows within 7 days: en/1,en/2,en/5,en/6 + ru/1,ru/2');
    assert.equal((await getJson('/api/scan-results?page=1&size=50&age=30')).total, 7);
    assert.equal((await getJson('/api/scan-results?page=1&size=50&smin=100000&q=Stark')).total, 1);
    assert.equal((await getJson('/api/scan-results?page=1&size=50&smax=100000&q=Acme')).total, 1);
    const any = await getJson('/api/scan-results?page=1&size=50&smin=100000&nsal=1');
    assert.equal(any.total, TOTAL - 1, 'salary-less rows stay visible; Acme (90k) is dropped');
  });

  test('skill facets, dynamic keywords and favorites', async () => {
    const tech = await getJson('/api/scan-results?page=1&size=50&tech=Backend');
    assert.equal(tech.total, 1);
    assert.equal(tech.rows[0].company, 'Acme');
    const lvl = await getJson('/api/scan-results?page=1&size=50&lvl=' + encodeURIComponent('Senior'));
    assert.deepEqual(lvl.rows.map((r) => r.url).sort(), ['https://x/en/1', 'https://x/en/6']);
    assert.equal((await getJson('/api/scan-results?page=1&size=50&kw=Backend')).total, 1);
    const fav = await getJson('/api/scan-results?page=1&size=50&fav=1&favUrl=' + encodeURIComponent('https://x/en/2'));
    assert.equal(fav.total, 1);
    assert.equal(fav.rows[0].url, 'https://x/en/2');
    const fav2 = await getJson('/api/scan-results?page=1&size=50&fav=1&favUrl=' + encodeURIComponent('https://x/en/2') + '&favUrl=' + encodeURIComponent('https://x/en/4'));
    assert.equal(fav2.total, 2);
  });

  test('sort: salary desc, title asc, seniority desc; boosts stay first by default', async () => {
    const sal = await getJson('/api/scan-results?page=1&size=50&sort=salary&dir=desc');
    assert.deepEqual(sal.rows.slice(0, 2).map((r) => r.url), ['https://x/en/5', 'https://x/en/1']);
    const title = await getJson('/api/scan-results?page=1&size=50&sort=title&dir=asc&q=' + encodeURIComponent('Acme,Wayne'));
    assert.deepEqual(title.rows.map((r) => r.title), ['Senior Backend Engineer', 'Senior Data Engineer']);
    const sen = await getJson('/api/scan-results?page=1&size=50&sort=seniority&dir=desc&q=' + encodeURIComponent('Manager,Developer'));
    assert.deepEqual(sen.rows.map((r) => r.title), ['Engineering Manager', 'Junior Developer']);
  });
});

describe('aggregates endpoint + lite view', () => {
  test('GET /api/scan-results/aggregates returns counts/facets without rows', async () => {
    const a = await getJson('/api/scan-results/aggregates?scope=all&lang=en');
    assert.equal(a.mode, 'aggregates');
    assert.equal(a.rows, undefined);
    assert.equal(a.aggregates.total, TOTAL);
    assert.equal(a.aggregates.facets.tech.Backend >= 1, true);
    assert.ok(Array.isArray(a.aggregates.countries) && a.aggregates.countries.some((c) => c.code === 'de'));
    assert.ok(a.aggregates.seniority.counts.senior >= 2);
    assert.ok(Array.isArray(a.aggregates.keywords));
    assert.equal(a.summary.en.filtered, EN_ROWS.length);
    const fresh = await getJson('/api/scan-results/aggregates?scope=fresh');
    assert.equal(fresh.aggregates.total, 2);
  });

  test('?view=lite strips descriptions/snippets and shrinks #/map payload', async () => {
    const bare = await raw('/api/scan-results');
    const lite = await raw('/api/scan-results?view=lite');
    const b = JSON.parse(lite.text);
    assert.equal(b.view, 'lite');
    assert.equal(b.en.filtered.length, EN_ROWS.length);
    assert.equal(b.ru.filtered.length, RU_ROWS.length);
    assert.ok(b.en.filtered.every((r) => !('description' in r) && !('snippet' in r)), 'no bodies');
    assert.ok(b.en.filtered[0].fit === undefined || typeof b.en.filtered[0].fit === 'object');
    for (const field of ['title', 'company', 'location', 'url', 'source', 'date', 'salary'])
      assert.ok(field in b.en.filtered[0], `lite row keeps ${field}`);
    assert.ok(lite.bytes < bare.bytes / 3, `lite ${lite.bytes} bytes vs bare ${bare.bytes}`);
    const mapAlias = await getJson('/api/scan-results?view=map');
    assert.equal(mapAlias.en.filtered.length, EN_ROWS.length);
  });

  test('bare + legacy paged modes stay backwards compatible', async () => {
    const bare = await getJson('/api/scan-results');
    assert.equal(bare.en.filtered.length, EN_ROWS.length, 'bare snapshot still full');
    assert.equal(bare.rows, undefined);
    const legacy = await getJson('/api/scan-results?q=Acme&limit=1');
    assert.equal(legacy.total, 1);
    assert.equal(legacy.rows.length, 1);
    assert.equal(legacy.set, 'filtered');
  });
});
