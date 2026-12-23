/**
 * ITJobs source (parent career-ops #7687 port) — CI-isolated suite.
 *
 * itjobs.pt is the Portuguese IT job board. Its whole inventory rides one
 * public no-auth RSS feed (https://feeds.itjobs.pt/feed/emprego?limit=5000 —
 * 714 offers / ~400 KB when the parent measured it on 2026-11-23), so one
 * request covers the board: no pagination and no per-posting fetch. Each
 * item's `<description>` is a short CDATA block of "Label: value" lines:
 *
 *   Função: SAS Guide Developer<br />Empresa: Acme<br />Tipo: Full-time<br />
 *   Localidade: Lisboa<br />Modelo de trabalho: Híbrido<br />
 *
 * Cases ported from the parent's provider-contract tests: the label parser
 * ("n/d" counts as absent, the label is lower-cased, the first value wins,
 * colon spacing tolerated), the drop rules (no `Empresa`, an off-site link, a
 * plain-http link), the place list → `location`, the work model →
 * `workplaceType`, entity decoding, the query dropped from the offer URL, the
 * remote marker ("Remote" appended to `location` only, never to a hybrid or
 * onsite row), the fail-closed envelope and the open/close `<item>` tally (a
 * feed cut short throws instead of reading as a short board), the
 * CDATA/comment masking trap, and the fetch contract (one request to the
 * fixed feed URL with redirect:'error', the board marked `page-cap` at the
 * feed limit, a rejection propagated unwrapped). No network — the parser is
 * pure; fetch runs on a fake fetchImpl.
 *
 * Deliberate no-ports (no web-ui row field and no consumer): `employmentType`,
 * `locations[]`, `country`, `department`/`team`, `salary` (stated on 22 of 714
 * offers upstream, not read) and `description` (the block above is a summary,
 * not the job ad).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  meta,
  FEED_URL,
  FEED_LIMIT,
  assertItjobsUrl,
  cleanUrl,
  parseFields,
  parseItjobsFeed,
  fetchItjobs,
} from '../server/lib/sources/itjobs.mjs';
import { itjobsAdapter } from '../server/lib/portals/adapters/itjobs.mjs';
import { boardTruncation } from '../server/lib/board-truncation.mjs';

// ── fixtures: the feed the way the board ships it ────────────────────────────

/** One `<item>` in the board's real shape (measured upstream 2026-11-23). */
function item({ title, link, fields, pubDate = 'Mon, 23 Nov 2026 13:42:24 +0000' }) {
  const description = Object.entries(fields).map(([k, v]) => `${k}: ${v}`).join('<br />\n      ');
  return `    <item>
      <title><![CDATA[${title}]]></title>
      <link>${link}</link>
      <description><![CDATA[${description}]]></description>
      <guid isPermaLink="false">${link}</guid>
      <pubDate>${pubDate}</pubDate>
    </item>\n`;
}

function feed(items) {
  return `<?xml version="1.0" encoding="UTF-8" ?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>ITJobs - Pesquisa em emprego</title>
    <link>https://www.itjobs.pt/feed/emprego</link>
    <language>pt</language>
${items.join('')}  </channel>
</rss>`;
}

const FULL = {
  'Função': 'Data Engineer',
  Empresa: 'Acme Lda',
  Tipo: 'Full-time',
  Contrato: 'Contrato sem termo',
  Localidade: 'Lisboa, Porto',
  'Modelo de trabalho': 'Híbrido',
  'Salário anual': 'n/d',
};

const SAMPLE = feed([
  item({ title: 'Data Engineer', link: 'https://www.itjobs.pt/oferta/100/data-engineer', fields: FULL }),
  item({
    title: 'R&amp;D Developer',
    link: 'https://www.itjobs.pt/oferta/101/rd-developer?utm_source=x',
    fields: {
      'Função': 'R&D Developer',
      Empresa: 'ExampleCo &amp; Partners',
      Tipo: 'n/d',
      Contrato: 'n/d',
      Localidade: 'n/d',
      'Modelo de trabalho': 'Remoto',
      'Salário anual': '€30&#160;000 - €40&#160;000',
    },
    pubDate: 'not a date',
  }),
  item({ title: 'Support Technician', link: 'https://www.itjobs.pt/oferta/102/support', fields: { ...FULL, Tipo: 'Part-time', Localidade: 'Aveiro', 'Modelo de trabalho': 'Presencial' } }),
  item({ title: 'No Employer', link: 'https://www.itjobs.pt/oferta/103/x', fields: { ...FULL, Empresa: 'n/d' } }),
  item({ title: 'Off Site', link: 'https://evil.example.com/oferta/104/x', fields: FULL }),
  item({ title: 'Plain HTTP', link: 'http://www.itjobs.pt/oferta/105/x', fields: FULL }),
]);

/** A fake fetchImpl serving one canned body and recording every request. */
function cannedFetch(body, seen = []) {
  return async (url, opts) => {
    seen.push({ url, opts });
    return { ok: true, status: 200, text: async () => body };
  };
}

// ── meta + adapter contract ──────────────────────────────────────────────────

test('itjobs: meta — value, label, region en', () => {
  assert.deepEqual(meta, { value: 'itjobs', label: 'ITJobs', region: 'en' });
  assert.equal(itjobsAdapter.id, 'itjobs');
  assert.equal(itjobsAdapter.label, 'ITJobs');
});

test('itjobs: the adapter matches ONLY the explicit provider field (one board-wide feed, no per-entry URL)', () => {
  assert.equal(itjobsAdapter.matches({ name: 'ITJobs', provider: 'itjobs' }), true);
  for (const [label, entry] of [
    ['no provider field', { name: 'ITJobs', careers_url: 'https://www.itjobs.pt/' }],
    ['a different provider', { provider: 'landingjobs' }],
    ['null', null],
    ['a non-object', 'itjobs'],
  ]) {
    assert.equal(itjobsAdapter.matches(entry), false, `${label} must not match`);
  }
});

test('itjobs: buildEndpoint always resolves the fixed feed and never throws', () => {
  assert.equal(itjobsAdapter.buildEndpoint({ provider: 'itjobs' }), FEED_URL);
  assert.equal(itjobsAdapter.buildEndpoint(null), FEED_URL);
  assert.equal(itjobsAdapter.buildEndpoint('itjobs'), FEED_URL);
  assert.equal(itjobsAdapter.buildEndpoint({ provider: 'itjobs', careers_url: 'https://www.itjobs.pt/' }), FEED_URL, 'a careers_url never moves the endpoint');
  assert.equal(itjobsAdapter.buildEndpoint({ provider: 'itjobs', feed_url: 'https://evil.example/feed' }), FEED_URL, 'no override is honoured — the endpoint is the board feed');
  assert.equal(FEED_URL, `https://feeds.itjobs.pt/feed/emprego?limit=${FEED_LIMIT}`);
});

// ── host pin (SSRF) ──────────────────────────────────────────────────────────

test('itjobs: assertItjobsUrl — https on the feed host only', () => {
  assert.equal(assertItjobsUrl(FEED_URL), FEED_URL);
  assert.equal(assertItjobsUrl('https://feeds.itjobs.pt/feed/emprego'), 'https://feeds.itjobs.pt/feed/emprego');
  assert.throws(() => assertItjobsUrl('http://feeds.itjobs.pt/feed/emprego'), /HTTPS/);
  assert.throws(() => assertItjobsUrl('https://evil.example/feed'), /untrusted hostname/);
  assert.throws(() => assertItjobsUrl('https://feeds.itjobs.pt.evil.example/feed'), /untrusted hostname/, 'suffix-spoofed host');
  assert.throws(() => assertItjobsUrl('https://evilfeeds.itjobs.pt/feed'), /untrusted hostname/, 'prefix-spoofed look-alike');
  assert.throws(() => assertItjobsUrl('not a url'), /invalid URL/);
});

// ── canonical posting URL ────────────────────────────────────────────────────

test('itjobs: cleanUrl accepts an https offer page on the board hosts and drops the query', () => {
  assert.equal(cleanUrl('https://www.itjobs.pt/oferta/100/data-engineer'), 'https://www.itjobs.pt/oferta/100/data-engineer');
  assert.equal(cleanUrl('https://itjobs.pt/oferta/100/data-engineer'), 'https://itjobs.pt/oferta/100/data-engineer');
  assert.equal(cleanUrl('https://www.itjobs.pt/oferta/101/rd?utm_source=x#apply'), 'https://www.itjobs.pt/oferta/101/rd');
  assert.equal(cleanUrl('  https://www.itjobs.pt/oferta/102/support  '), 'https://www.itjobs.pt/oferta/102/support');
});

test('itjobs: cleanUrl — non-https, off-board and malformed links are unusable', () => {
  assert.equal(cleanUrl('http://www.itjobs.pt/oferta/105/x'), '', 'non-https');
  assert.equal(cleanUrl('https://evil.example/oferta/104/x'), '', 'off-board host');
  assert.equal(cleanUrl('https://www.itjobs.pt.evil.example/oferta/x'), '', 'suffix-spoofed host');
  assert.equal(cleanUrl('not a url'), '');
  assert.equal(cleanUrl(''), '');
  assert.equal(cleanUrl(null), '');
});

// ── label parser ─────────────────────────────────────────────────────────────

test('itjobs: parseFields reads "Label: value" lines, lowers the label and treats n/d as absent', () => {
  const f = parseFields('Empresa: Acme<br />Tipo: n/d<br/>Localidade : Lisboa<br>Sem rótulo<br />Empresa: Outra');
  assert.equal(f.get('empresa'), 'Acme', 'the first value wins');
  assert.equal(f.has('tipo'), false, 'n/d is the board\'s "not stated"');
  assert.equal(f.get('localidade'), 'Lisboa', 'spacing around the colon is tolerated');
  assert.equal(f.size, 2);
});

test('itjobs: parseFields tolerates a missing block (no employer line at all)', () => {
  assert.equal(parseFields(null).size, 0);
  assert.equal(parseFields('').size, 0);
});

// ── parse ────────────────────────────────────────────────────────────────────

test('itjobs: parse drops rows with no employer, an off-site link or a non-https link', () => {
  const { jobs, rawCount } = parseItjobsFeed(SAMPLE);
  assert.equal(rawCount, 6);
  assert.equal(jobs.length, 3);
  const [a, b, c] = jobs;
  assert.equal(a.title, 'Data Engineer');
  assert.equal(a.company, 'Acme Lda');
  assert.equal(a.url, 'https://www.itjobs.pt/oferta/100/data-engineer');
  assert.equal(a.location, 'Lisboa, Porto');
  assert.equal(b.location, 'Remote', 'a remote row with an n/d place reads "Remote"');
  assert.equal(c.location, 'Aveiro');
  assert.equal(b.title, 'R&D Developer', 'entities in the title are decoded');
  assert.equal(b.company, 'ExampleCo & Partners', 'entities in the employer are decoded');
  assert.equal(b.url, 'https://www.itjobs.pt/oferta/101/rd-developer', 'the query string is dropped');
});

test('itjobs: parse maps "Modelo de trabalho" and derives isRemote', () => {
  const [a, b, c] = parseItjobsFeed(SAMPLE).jobs;
  assert.equal(a.workplaceType, 'Hybrid');
  assert.equal(b.workplaceType, 'Remote');
  assert.equal(c.workplaceType, 'Onsite');
  assert.equal(b.isRemote, true);
  assert.equal(a.isRemote, false);
  assert.equal(c.isRemote, false);
});

test('itjobs: parse keeps pubDate as postedAt; an invalid date leaves it unset', () => {
  const [a, b] = parseItjobsFeed(SAMPLE).jobs;
  assert.equal(a.postedAt, Date.parse('Mon, 23 Nov 2026 13:42:24 +0000'));
  assert.ok(!('postedAt' in b), 'invalid pubDate must not become a wrong timestamp');
});

test('itjobs: the summary block is not a description and salary is not read', () => {
  for (const row of parseItjobsFeed(SAMPLE).jobs) {
    assert.ok(!('description' in row));
    assert.ok(!('salary' in row));
    assert.ok(!('employmentType' in row), 'employmentType is a deliberate no-port');
  }
});

test('itjobs: the remote marker is appended to location only, and only for remote rows', () => {
  const rows = parseItjobsFeed(feed([
    item({ title: 'Remote City', link: 'https://www.itjobs.pt/oferta/110/a', fields: { ...FULL, Localidade: 'Lisboa', 'Modelo de trabalho': 'Remoto' } }),
    item({ title: 'Remote Listed', link: 'https://www.itjobs.pt/oferta/111/b', fields: { ...FULL, Localidade: 'Porto, Remoto', 'Modelo de trabalho': 'Remoto' } }),
    item({ title: 'Hybrid Row', link: 'https://www.itjobs.pt/oferta/112/c', fields: { ...FULL, Localidade: 'Braga', 'Modelo de trabalho': 'Híbrido' } }),
  ])).jobs;
  const [r1, r2, r3] = rows;
  assert.equal(r1.location, 'Lisboa, Remote', 'a remote row keeps its city and gains "Remote"');
  assert.equal(r2.location, 'Porto, Remoto, Remote', 'a "Remoto" place still gets the English marker');
  assert.equal(r3.location, 'Braga', 'hybrid rows are never marked remote');
});

test('itjobs: a row falls back to <guid> when <link> is absent, and a title-less row is dropped', () => {
  const rows = parseItjobsFeed(
    '<rss><channel>'
      + '<item><title>Guid Row</title><guid>https://www.itjobs.pt/oferta/140/guid-only</guid><description><![CDATA[Empresa: Acme]]></description></item>'
      + '<item><link>https://www.itjobs.pt/oferta/141/no-title</link><description><![CDATA[Empresa: Acme]]></description></item>'
      + '</channel></rss>',
  ).jobs;
  assert.equal(rows.length, 1, 'a guid-only row survives, a title-less one does not');
  assert.equal(rows[0].url, 'https://www.itjobs.pt/oferta/140/guid-only');
});

test('itjobs: an unstated work model leaves workplaceType off (no work-model field is invented)', () => {
  const [row] = parseItjobsFeed(feed([
    item({ title: 'No Model', link: 'https://www.itjobs.pt/oferta/150/x', fields: { ...FULL, 'Modelo de trabalho': 'n/d' } }),
  ])).jobs;
  assert.equal('workplaceType' in row, false);
  assert.equal(row.isRemote, false);
  assert.equal(row.location, 'Lisboa, Porto', 'the places still stand');
});

test('itjobs: the accent-less "hibrido" spelling is still a hybrid row', () => {
  const [row] = parseItjobsFeed(feed([
    item({ title: 'Accentless', link: 'https://www.itjobs.pt/oferta/151/x', fields: { ...FULL, 'Modelo de trabalho': 'hibrido' } }),
  ])).jobs;
  assert.equal(row.workplaceType, 'Hybrid');
  assert.equal(row.isRemote, false);
});

test('itjobs: an item without a description block has no employer — it throws as "none parsed", never filed under the board', () => {
  assert.throws(
    () => parseItjobsFeed(
      '<rss><channel><item><title>Orphan</title><link>https://www.itjobs.pt/oferta/160/x</link></item></channel></rss>',
    ),
    /1 feed item\(s\) but none parsed/,
  );
  assert.throws(
    () => parseItjobsFeed('<rss><channel>'
      + '<item><title>X</title><link>https://www.itjobs.pt/oferta/161/y</link><description>Sem dois pontos</description></item>'
      + '</channel></rss>'),
    /none parsed/,
    'a description line without a label states no employer',
  );
});

test('itjobs: an aborted scan fails loud before the request', async () => {
  const controller = new AbortController();
  controller.abort();
  let entered = 0;
  await assert.rejects(
    () => fetchItjobs(FEED_URL, {
      fetchImpl: async () => { entered += 1; return { ok: true, status: 200, text: async () => SAMPLE }; },
      signal: controller.signal,
    }),
    /abort/i,
  );
  assert.equal(entered, 0, 'no request is made after the abort');
});

test('itjobs: an empty channel is a real empty board, a broken one throws', () => {
  assert.deepEqual(parseItjobsFeed(feed([])), { jobs: [], rawCount: 0 });
  for (const [label, body] of [
    ['an unclosed item', feed([item({ title: 'X', link: 'https://www.itjobs.pt/oferta/120/x', fields: FULL }).replace('</item>', '')])],
    ['a feed cut short after one item', feed([item({ title: 'A', link: 'https://www.itjobs.pt/oferta/121/a', fields: FULL }), item({ title: 'B', link: 'https://www.itjobs.pt/oferta/122/b', fields: FULL }).replace('</item>', '')])],
  ]) {
    assert.throws(() => parseItjobsFeed(body), /malformed or cut short/, `${label} must throw`);
  }
});

test('itjobs: <item> inside CDATA or a comment is text, not structure', () => {
  const xmlTitle = item({ title: 'XML <item> </item> Developer', link: 'https://www.itjobs.pt/oferta/130/xml', fields: FULL });
  const out = parseItjobsFeed(feed([xmlTitle, '    <!-- <item> -->\n']));
  assert.equal(out.rawCount, 1);
  assert.equal(out.jobs.length, 1);
  assert.equal(out.jobs[0].title, 'XML <item> </item> Developer');
});

test('itjobs: a non-envelope body throws a descriptive error naming what arrived', () => {
  for (const [label, body] of [['an HTML error page', '<html><body>404</body></html>'], ['an empty body', ''], ['a non-string', null]]) {
    assert.throws(() => parseItjobsFeed(body), /expected an <rss><channel> envelope/, `${label} must throw`);
  }
});

test('itjobs: items present but none parsed throws (the feed format may have changed)', () => {
  assert.throws(
    () => parseItjobsFeed(feed([item({ title: 'X', link: 'https://evil.example.com/a', fields: FULL })])),
    /none parsed/,
  );
});

// ── fetch — the web-ui fetch contract ────────────────────────────────────────

test('itjobs: fetch makes one request to the fixed feed with redirect:"error" and returns the scanner row shape', async () => {
  const seen = [];
  const jobs = await fetchItjobs(FEED_URL, {
    fetchImpl: cannedFetch(SAMPLE, seen),
    company: { name: 'ITJobs', provider: 'itjobs' },
    retries: 0,
  });
  assert.equal(seen.length, 1, 'one request covers the whole board');
  assert.equal(seen[0].url, FEED_URL);
  assert.equal(seen[0].opts.redirect, 'error');
  assert.match(String(seen[0].opts.headers['User-Agent']), /Mozilla|Chrome|Safari/, 'a browser-like UA');
  assert.equal(jobs.length, 3);
  const [row] = jobs;
  assert.deepEqual(
    Object.keys(row).sort(),
    ['company', 'date', 'id', 'isRemote', 'location', 'relocates', 'salary', 'snippet', 'source', 'title', 'url', 'workplaceType'],
    'the scanner 12-field row shape',
  );
  assert.equal(row.id, `itjobs-${row.url}`);
  assert.equal(row.source, 'itjobs');
  assert.equal(row.title, 'Data Engineer');
  assert.equal(row.company, 'Acme Lda');
  assert.equal(row.url, 'https://www.itjobs.pt/oferta/100/data-engineer');
  assert.equal(row.location, 'Lisboa, Porto');
  assert.equal(row.workplaceType, 'Hybrid');
  assert.equal(row.isRemote, false);
  assert.equal(row.relocates, false);
  assert.equal(row.salary, '', 'salary is stated on few offers and is not read');
  assert.equal(row.snippet, '', 'the CDATA block is a summary, not the job ad');
  assert.equal(row.date, '2026-11-23');
  assert.equal(jobs[1].isRemote, true, 'a remote row is flagged for the SPA filter');
  assert.equal(jobs[1].workplaceType, 'Remote');
  assert.equal(jobs[1].date, '', 'an unparseable pubDate leaves a defined empty date');
});

test('itjobs: fetch marks the board page-cap once the feed limit is reached', async () => {
  const many = [];
  for (let i = 0; i < FEED_LIMIT; i += 1) many.push(item({ title: `Role ${i}`, link: `https://www.itjobs.pt/oferta/${i}/r`, fields: FULL }));
  const jobs = await fetchItjobs(FEED_URL, { fetchImpl: cannedFetch(feed(many)), retries: 0 });
  assert.equal(jobs.length, FEED_LIMIT);
  assert.equal(jobs.truncated?.reason, 'page-cap');
  assert.deepEqual(boardTruncation(jobs), { reason: 'page-cap', source: 'truncated', fetched: FEED_LIMIT });
});

test('itjobs: a board below the feed limit is not marked truncated', async () => {
  const jobs = await fetchItjobs(FEED_URL, { fetchImpl: cannedFetch(SAMPLE), retries: 0 });
  assert.equal(boardTruncation(jobs), null);
});

test('itjobs: fetch fails loud on a broken body — never an empty board', async () => {
  await assert.rejects(
    () => fetchItjobs(FEED_URL, { fetchImpl: cannedFetch('<html>maintenance</html>'), retries: 0 }),
    /unexpected feed response/,
  );
});

test('itjobs: fetch refuses an off-host endpoint before any request', async () => {
  let entered = 0;
  await assert.rejects(
    () => fetchItjobs('https://evil.example/feed', {
      fetchImpl: async () => { entered += 1; return { ok: true, status: 200, text: async () => SAMPLE }; },
    }),
    /untrusted hostname/,
  );
  assert.equal(entered, 0, 'the endpoint is validated before the fetch');
});

test('itjobs: fetch falls back to the canonical feed when no endpoint is passed', async () => {
  const seen = [];
  const jobs = await fetchItjobs(undefined, { fetchImpl: cannedFetch(SAMPLE, seen) });
  assert.equal(seen.length, 1);
  assert.equal(seen[0].url, FEED_URL);
  assert.equal(jobs.length, 3);
});

test('itjobs: the adapter is wired into ALL_ADAPTERS and resolveAdapter resolves it', async () => {
  const { resolveAdapter, ALL_ADAPTERS } = await import('../server/lib/portals/registry.mjs');
  assert.ok(ALL_ADAPTERS.some((a) => a.id === 'itjobs'), 'itjobs adapter missing from ALL_ADAPTERS');
  const resolved = resolveAdapter({ name: 'ITJobs', provider: 'itjobs' });
  assert.ok(resolved);
  assert.equal(resolved.adapter.id, 'itjobs');
  assert.equal(resolved.endpoint, FEED_URL);
  assert.equal(resolveAdapter({ name: 'ITJobs', careers_url: 'https://www.itjobs.pt' }), null);
});

test('itjobs: fetch propagates a request rejection unwrapped', async () => {
  const sentinel = Object.assign(new Error('budget'), { status: 404 });
  await assert.rejects(
    () => fetchItjobs(FEED_URL, { fetchImpl: async () => { throw sentinel; }, retries: 0 }),
    (err) => {
      assert.equal(err, sentinel, 'the source must not rewrap a request error');
      return true;
    },
  );
});
