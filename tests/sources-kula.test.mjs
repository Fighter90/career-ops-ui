/**
 * Kula source + adapter — CI-isolated suite (no network, no parent project).
 *
 * Ported from the parent's `tests/providers/kula.test.mjs` (upstream #7291).
 * Kula is a per-company ATS: every tenant's board at
 * `https://careers.kula.ai/<slug>` also serves its whole job list as one
 * zero-auth RSS 2.0 document at `/<slug>/feed`, so ONE unpaginated request
 * covers the board and no per-posting fetch is ever made.
 *
 * The port keeps the parent's pinned behaviour — slug detection and its 13
 * rejections, the per-office item merge (one item per office in one tenant
 * variant), the office → "(Remote)" label rules, the earliest-pubDate rule,
 * the annualisation guards (BI_WEEKLY / SEMI_MONTHLY skipped, the "0.0–1.0"
 * placeholder dropped, sub-annual ranges refused when their figures are
 * annual-sized), the fail-closed envelope checks and the item cap marker —
 * and translates what the web-ui row does not have:
 *
 *   - `salary` is a number envelope in the parent and a DISPLAY STRING here
 *     (the #/scan salary facet's tokenizer reads it; checked at the bottom);
 *   - `workplaceType` is 'Onsite' / 'Hybrid' / 'Remote' (the SPA filter's
 *     casing), not the parent's lowercase;
 *   - `employmentType`, `locations[]`, `country`, `department`, `externalId`
 *     and `listingIdentity` have no web-ui row field — dropped, not stubbed.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  meta,
  MAX_FEED_ITEMS,
  KULA_HOST,
  resolveKulaSlug,
  kulaFeedUrl,
  assertKulaFeedUrl,
  parseKulaFeed,
  fetchKula,
} from '../server/lib/sources/kula.mjs';
import { kulaAdapter } from '../server/lib/portals/adapters/kula.mjs';

// The #/scan salary facet the emitted string must feed (the
// tests/sources-germantechjobs.test.mjs pattern: a browser IIFE under a
// synthetic window).
const __dirname = dirname(fileURLToPath(import.meta.url));
globalThis.window = {};
new Function(readFileSync(resolve(__dirname, '..', 'public', 'js', 'lib', 'skills.js'), 'utf8'))();
const Skills = globalThis.window.Skills;

// ── fixtures: the feed the way Kula ships it ────────────────────────────────

/** One feed item. `title: undefined` omits the tag; `null` pubDate /
 *  description omit those too (the malformed-row cases). */
function item({ title, link, pubDate = 'Thu, 24 Sep 2026 15:06:30 +0000', category = 'Engineering', description = '<p>Build things.</p>', extra = '' }) {
  return [
    '<item>',
    title === undefined ? '' : `<title>${title}</title>`,
    link === undefined ? '' : `<link>${link}</link>`,
    link === undefined ? '' : `<guid isPermaLink="true">${link}</guid>`,
    pubDate === null ? '' : `<pubDate>${pubDate}</pubDate>`,
    `<category>${category}</category>`,
    description === null ? '' : `<description><![CDATA[${description}]]></description>`,
    extra,
    '</item>',
  ].join('\n');
}

function office({ name = '', city = '', state = '', country = '', remote = 'false' } = {}) {
  return [
    '<job:location>',
    `<job:officeName>${name}</job:officeName>`,
    `<job:remote>${remote}</job:remote>`,
    city ? `<job:city>${city}</job:city>` : '',
    state ? `<job:state>${state}</job:state>` : '',
    country ? `<job:country>${country}</job:country>` : '',
    '<job:isHQ>false</job:isHQ>',
    '</job:location>',
  ].join('');
}

function salary({ currency = 'USD', min = '', max = '', interval = 'YEARLY', type = 'BASE' } = {}) {
  return `<job:salary><job:currency>${currency}</job:currency><job:minAmount>${min}</job:minAmount><job:maxAmount>${max}</job:maxAmount><job:interval>${interval}</job:interval><job:type>${type}</job:type></job:salary>`;
}

function feed(items, title = 'Acme Corp') {
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss xmlns:atom="http://www.w3.org/2005/Atom" xmlns:job="https://kula.ai/rss" version="2.0">',
    '<channel>',
    `<title>${title}</title>`,
    '<link>https://careers.kula.ai/acme</link>',
    `<description>Job openings at ${title}</description>`,
    '<atom:link href="https://careers.kula.ai/acme/feed" rel="self" type="application/rss+xml"/>',
    `<image><url>https://assets.kula.ai/images/career/x</url><title>${title}</title><link>https://careers.kula.ai/acme</link></image>`,
    ...items,
    '</channel>',
    '</rss>',
  ].join('\n');
}

const FEED_URL_FIXTURE = 'https://careers.kula.ai/acme/feed';
const byUrl = (jobs) => Object.fromEntries(jobs.map((j) => [j.url, j]));
const byTitle = (jobs) => Object.fromEntries(jobs.map((j) => [j.title, j]));

// ── meta + adapter contract ─────────────────────────────────────────────────

test('kula: meta — value, label, region en; adapter id / label', () => {
  assert.deepEqual(meta, { value: 'kula', label: 'Kula', region: 'en' });
  assert.equal(kulaAdapter.id, 'kula');
  assert.equal(kulaAdapter.label, 'Kula');
  assert.equal(typeof kulaAdapter.matches, 'function');
  assert.equal(typeof kulaAdapter.buildEndpoint, 'function');
  assert.equal(typeof kulaAdapter.fetch, 'function');
});

test('kula: the adapter claims the board, a page under it, an api: feed, and an explicit provider', () => {
  const positives = [
    ['board root', { careers_url: 'https://careers.kula.ai/acme' }],
    ['trailing slash', { careers_url: 'https://careers.kula.ai/acme/' }],
    ['a posting page under the board', { careers_url: 'https://careers.kula.ai/acme/123-staff-engineer' }],
    ['upper-case slug (Kula slugs are case-insensitive)', { careers_url: 'https://careers.kula.ai/ACME' }],
    ['api: pointing at the feed', { api: 'https://careers.kula.ai/acme/feed' }],
    ['api: on the feed while careers_url is the employer site', { careers_url: 'https://acme.example/careers', api: 'https://careers.kula.ai/acme/feed' }],
  ];
  for (const [label, fields] of positives) {
    const entry = { name: 'Acme', ...fields };
    assert.equal(kulaAdapter.matches(entry), true, `${label} must match`);
    assert.equal(kulaAdapter.buildEndpoint(entry), FEED_URL_FIXTURE, `${label} → /acme/feed`);
  }
  assert.equal(kulaAdapter.matches({ provider: 'kula' }), true, 'an explicit provider field claims the entry');
  assert.equal(kulaAdapter.matches(null), false);
  assert.equal(kulaAdapter.matches('kula'), false);
});

test('kula: the adapter rejects every look-alike URL and never throws', () => {
  const rejections = [
    ['a non-Kula host', 'https://example.com/acme'],
    ['a path-spoofed URL', 'https://evil.example/careers.kula.ai/acme'],
    ['a host-suffix spoof', 'https://careers.kula.ai.evil.example/acme'],
    ['another kula.ai subdomain', 'https://api.kula.ai/acme'],
    ['non-https', 'http://careers.kula.ai/acme'],
    ['a malformed URL', 'not a url'],
    ['an empty path (no slug)', 'https://careers.kula.ai/'],
    ['the reserved /api route', 'https://careers.kula.ai/api/jobs'],
    ['the /_next asset route', 'https://careers.kula.ai/_next/static/x.js'],
    ['a dotted segment', 'https://careers.kula.ai/robots.txt'],
    ['an encoded space in the slug', 'https://careers.kula.ai/a%20b'],
    ['a leading-hyphen slug', 'https://careers.kula.ai/-acme'],
    ['an underscore slug', 'https://careers.kula.ai/ac_me'],
  ];
  for (const [label, url] of rejections) {
    const entry = { name: 'X', careers_url: url };
    assert.equal(resolveKulaSlug(entry), null, `${label} must resolve no slug`);
    assert.equal(kulaAdapter.matches(entry), false, `${label} must not match`);
    assert.equal(kulaAdapter.buildEndpoint(entry), null, `${label} must build no endpoint`);
  }
});

test('kula: slug resolution returns null (no throw) for junk entries', () => {
  for (const junk of [{ name: 'X', careers_url: null }, { name: 'X', careers_url: 7 }, { name: 'X' }, {}, null, undefined]) {
    assert.equal(resolveKulaSlug(junk), null);
    assert.equal(kulaAdapter.matches(junk), false);
    assert.equal(kulaAdapter.buildEndpoint(junk), null);
  }
});

test('kula: buildEndpoint is the fixed tenant feed URL; the host pin refuses anything else', () => {
  assert.equal(kulaFeedUrl('acme'), FEED_URL_FIXTURE);
  assert.equal(assertKulaFeedUrl(FEED_URL_FIXTURE), FEED_URL_FIXTURE);
  for (const bad of [
    'https://evil.example/acme/feed',
    'https://careers.kula.ai.evil.example/acme/feed',
    'http://careers.kula.ai/acme/feed',
    'not a url',
  ]) {
    assert.throws(() => assertKulaFeedUrl(bad), /kula:/, bad);
  }
  assert.equal(KULA_HOST, 'careers.kula.ai');
});

// ── per-office variant: one item per office, /apply links ───────────────────

const PER_OFFICE = feed([
  item({
    title: 'Research &amp; Development Engineer',
    link: 'https://careers.kula.ai/acme/101/apply',
    pubDate: 'Fri, 25 Sep 2026 15:19:35 +0000',
    description: '<p>Own the <strong>fuzzing</strong> pipeline &amp; triage.</p><ul><li>Rust</li></ul>',
    extra: '<job:referencenumber>101-7</job:referencenumber><job:workplace>OFFICE</job:workplace>'
      + office({ name: 'HQ', city: 'Springfield', state: 'Illinois', country: 'United States' })
      + salary({ min: '150000.0', max: '190000.0' }),
  }),
  item({
    title: 'Research &amp; Development Engineer',
    link: 'https://careers.kula.ai/acme/101/apply',
    pubDate: 'Fri, 25 Sep 2026 15:19:35 +0000',
    description: '<p>Own the <strong>fuzzing</strong> pipeline &amp; triage.</p><ul><li>Rust</li></ul>',
    extra: '<job:referencenumber>101-8</job:referencenumber><job:workplace>OFFICE</job:workplace>'
      + office({ name: 'Jakarta Office', city: 'Jakarta', state: 'Jakarta', country: 'Indonesia' })
      + salary({ min: '160000.0', max: '200000.0' }),
  }),
  item({
    title: 'Support Engineer',
    link: 'https://careers.kula.ai/acme/102/apply',
    extra: '<job:referencenumber>102-9</job:referencenumber><job:workplace>REMOTE</job:workplace>'
      + office({ name: 'United States', country: 'United States', remote: 'true' })
      + salary({ min: '40.0', max: '50.0', interval: 'HOURLY' }),
  }),
  item({
    title: 'Backend Engineer',
    link: 'https://careers.kula.ai/acme/103/apply',
    extra: '<job:workplace>OFFICE</job:workplace>' + office({ name: 'United Kingdom', country: 'United Kingdom', remote: 'true' }),
  }),
]);

test('kula: items sharing a job id merge into one posting (4 items → 3 rows)', () => {
  const jobs = parseKulaFeed(PER_OFFICE, 'acme', 'Acme');
  assert.equal(jobs.length, 3);
  assert.deepEqual(jobs.map((j) => j.url).sort(), [
    'https://careers.kula.ai/acme/101',
    'https://careers.kula.ai/acme/102',
    'https://careers.kula.ai/acme/103',
  ]);
});

test('kula: title entities decode, the company/label and the id-only posting URL are set', () => {
  const jobs = byUrl(parseKulaFeed(PER_OFFICE, 'acme', 'Acme'));
  const row = jobs['https://careers.kula.ai/acme/101'];
  assert.equal(row.title, 'Research & Development Engineer');
  assert.equal(row.company, 'Acme');
  assert.equal(row.id, 'kula-acme-101');
  assert.equal(row.source, 'kula');
  assert.equal(row.relocates, false);
});

test('kula: every office of a posting is joined, city/state/country first, repeats dropped', () => {
  const row = byUrl(parseKulaFeed(PER_OFFICE, 'acme', 'Acme'))['https://careers.kula.ai/acme/101'];
  assert.equal(row.location, 'Springfield, Illinois, United States; Jakarta, Indonesia');
  assert.equal(row.isRemote, false);
});

test('kula: <pubDate> becomes the row date (ISO day); no date → ""', () => {
  const row = byUrl(parseKulaFeed(PER_OFFICE, 'acme', 'Acme'))['https://careers.kula.ai/acme/101'];
  assert.equal(row.date, '2026-09-25');
});

test('kula: the CDATA description is unwrapped to plain text with entities decoded', () => {
  const row = byUrl(parseKulaFeed(PER_OFFICE, 'acme', 'Acme'))['https://careers.kula.ai/acme/101'];
  assert.equal(row.description, 'Own the fuzzing pipeline & triage. Rust');
  assert.equal(row.snippet, '');
});

test('kula: a long JD is kept whole — the content and years_min filters read its end', () => {
  // The parent keeps the description uncapped for exactly this reason: a
  // requirement stated past the shared 4000-char default would be invisible to
  // content_filter / years_min, silently dropping a posting the parent keeps.
  const filler = 'Requirement line. '.repeat(400);
  const rows = parseKulaFeed(feed([item({
    title: 'Long JD',
    link: 'https://careers.kula.ai/acme/920',
    description: `<p>${filler}</p><p>Must have 8+ years of Rust.</p>`,
  })]), 'acme', 'Acme');
  assert.equal(rows.length, 1);
  assert.ok(rows[0].description.length > 4000, `description kept whole, got ${rows[0].description.length} chars`);
  assert.ok(rows[0].description.endsWith('Must have 8+ years of Rust.'), 'the tail of the JD survives');
});

test('kula: the salary envelope spans a posting\'s office items; an HOURLY range is annualized', () => {
  const jobs = byUrl(parseKulaFeed(PER_OFFICE, 'acme', 'Acme'));
  assert.equal(jobs['https://careers.kula.ai/acme/101'].salary, '150000–200000 USD');
  assert.equal(jobs['https://careers.kula.ai/acme/102'].salary, `${40 * 2080}–${50 * 2080} USD`);
});

test('kula: a REMOTE posting and a remote office both get the " (Remote)" suffix', () => {
  const jobs = byUrl(parseKulaFeed(PER_OFFICE, 'acme', 'Acme'));
  assert.equal(jobs['https://careers.kula.ai/acme/102'].location, 'United States (Remote)');
  assert.equal(jobs['https://careers.kula.ai/acme/102'].isRemote, true);
  assert.equal(jobs['https://careers.kula.ai/acme/103'].location, 'United Kingdom (Remote)');
  assert.equal(jobs['https://careers.kula.ai/acme/103'].isRemote, true);
  assert.equal(jobs['https://careers.kula.ai/acme/103'].salary, '', 'no salary block → no salary');
});

test('kula: <job:workplace> maps OFFICE → Onsite and REMOTE → Remote (the SPA casing)', () => {
  const jobs = byUrl(parseKulaFeed(PER_OFFICE, 'acme', 'Acme'));
  assert.equal(jobs['https://careers.kula.ai/acme/101'].workplaceType, 'Onsite');
  assert.equal(jobs['https://careers.kula.ai/acme/102'].workplaceType, 'Remote');
  // A remote OFFICE is still an on-site posting with a remote office: the
  // workplace field says what the feed said, isRemote says where it is.
  assert.equal(jobs['https://careers.kula.ai/acme/103'].workplaceType, 'Onsite');
});

// ── workplace types: known, unknown, conflicting ────────────────────────────

test('kula: a known workplace maps (HYBRID → Hybrid); unknown or conflicting values are omitted', () => {
  const rows = byTitle(parseKulaFeed(feed([
    item({ title: 'FT', link: 'https://careers.kula.ai/acme/701', extra: '<job:workplace>HYBRID</job:workplace>' }),
    item({ title: 'Unknown', link: 'https://careers.kula.ai/acme/704', extra: '<job:workplace>ELSEWHERE</job:workplace>' }),
    item({ title: 'Disagree', link: 'https://careers.kula.ai/acme/705/apply', extra: '<job:workplace>OFFICE</job:workplace>' }),
    item({ title: 'Disagree', link: 'https://careers.kula.ai/acme/705/apply', extra: '<job:workplace>REMOTE</job:workplace>' }),
  ]), 'acme', 'Acme'));
  assert.equal(rows.FT.workplaceType, 'Hybrid');
  assert.equal(rows.Unknown.workplaceType, '');
  assert.equal(rows.Disagree.workplaceType, '', 'items that disagree never guess a workplace');
});

// ── salary: intervals and guards ────────────────────────────────────────────

test('kula: a posting whose ranges use different intervals keeps the annualized envelope', () => {
  const jobs = byTitle(parseKulaFeed(feed([
    item({ title: 'Mixed', link: 'https://careers.kula.ai/acme/801/apply', extra: salary({ min: '100000', max: '120000' }) }),
    item({ title: 'Mixed', link: 'https://careers.kula.ai/acme/801/apply', extra: salary({ min: '5000', max: '6000', interval: 'MONTHLY' }) }),
    item({ title: 'OneSided', link: 'https://careers.kula.ai/acme/802', extra: salary({ min: '90000', max: '' }) }),
  ]), 'acme', 'Acme'));
  assert.equal(jobs.Mixed.salary, '60000–120000 USD');
  assert.equal(jobs.OneSided.salary, '90000 USD', 'a one-sided range keeps its annualized figure');
});

test('kula: no salary is emitted where the unit is unknowable or the figure is a placeholder', () => {  // Observed live: BI_WEEKLY / SEMI_MONTHLY ranges that carry annual amounts
  // (e.g. BI_WEEKLY 164100–222100, matching the JD's yearly figures); ×26
  // would read as $4.3M and drop the posting from a salary-filtered scan.
  const salaryCase = (n, blocks) => item({ title: `Pay ${n}`, link: `https://careers.kula.ai/acme/${600 + n}`, extra: blocks });
  const pay = byTitle(parseKulaFeed(feed([
    salaryCase(1, salary({ min: '164100.0', max: '222100.0', interval: 'BI_WEEKLY' })),
    salaryCase(2, salary({ min: '55000.0', max: '79000.0', interval: 'SEMI_MONTHLY' })),
    salaryCase(3, salary({ min: '4000.0', max: '6000.0', interval: 'BI_WEEKLY' })),
    salaryCase(4, salary({ min: '80000.0', max: '100000.0', interval: 'HOURLY' })),
    salaryCase(5, salary({ min: '60000.0', max: '90000.0', interval: 'MONTHLY' })),
    salaryCase(6, salary({ min: '1000.0', max: '1500.0', interval: 'HOURLY' })),
    salaryCase(7, salary({ min: '0.0', max: '1.0', interval: 'HOURLY' })),
    salaryCase(8, salary({ min: '0.0', max: '1.0', interval: 'YEARLY' })),
    salaryCase(13, salary({ min: '4000.0', max: '6000.0', interval: 'SEMI_MONTHLY' })),
    salaryCase(14, salary({ min: '18000.0', max: '20000.0', interval: 'QUARTERLY' })),
  ]), 'acme', 'Acme'));
  for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 13, 14]) {
    assert.equal(pay[`Pay ${n}`].salary, '', `Pay ${n} must carry no salary`);
  }
});

test('kula: real per-period and yearly ranges are annualized and kept', () => {
  const salaryCase = (n, blocks) => item({ title: `Pay ${n}`, link: `https://careers.kula.ai/acme/${600 + n}`, extra: blocks });
  const pay = byTitle(parseKulaFeed(feed([
    salaryCase(9, salary({ currency: 'EUR', min: '3000.0', max: '4000.0', interval: 'MONTHLY' })),
    salaryCase(10, salary({ min: '15000.0', max: '19000.0', interval: 'MONTHLY' })),
    salaryCase(11, salary({ min: '164100.0', max: '222100.0', interval: 'YEARLY' }) + salary({ min: '164100.0', max: '222100.0', interval: 'BI_WEEKLY' })),
    salaryCase(12, salary({ min: '250000.0', max: '400000.0', interval: 'YEARLY' })),
  ]), 'acme', 'Acme'));
  assert.equal(pay['Pay 9'].salary, '36000–48000 EUR');
  assert.equal(pay['Pay 10'].salary, '180000–228000 USD');
  assert.equal(pay['Pay 11'].salary, '164100–222100 USD', 'the YEARLY range survives its dropped BI_WEEKLY twin');
  assert.equal(pay['Pay 12'].salary, '250000–400000 USD');
});

test('kula: a salary block with no currency still renders a clean range', () => {
  const rows = byTitle(parseKulaFeed(feed([
    item({ title: 'No Currency', link: 'https://careers.kula.ai/acme/610', extra: salary({ currency: '', min: '100000', max: '120000' }) }),
    item({ title: 'Single Figure', link: 'https://careers.kula.ai/acme/611', extra: salary({ currency: '', min: '90000', max: '90000' }) }),
  ]), 'acme', 'Acme'));
  assert.equal(rows['No Currency'].salary, '100000–120000');
  assert.equal(rows['Single Figure'].salary, '90000');
});

// ── per-posting variant: one item, several offices, id-only link ────────────

const PER_POSTING = feed([
  item({
    title: 'Staff Engineer',
    link: 'https://careers.kula.ai/acme/4315',
    extra: '<job:workplace>REMOTE</job:workplace>'
      + office({ name: 'Canada', city: 'Vancouver', state: 'British Columbia', country: 'Canada', remote: 'true' })
      + office({ name: 'United States', country: 'United States', remote: 'true' }),
  }),
  item({
    title: 'Office Name Only',
    link: 'https://careers.kula.ai/acme/4316',
    extra: '<job:workplace>OFFICE</job:workplace>' + office({ name: 'Bengaluru Main' }),
  }),
  item({
    title: 'Remote Office Name',
    link: 'https://careers.kula.ai/acme/4317',
    extra: '<job:workplace>REMOTE</job:workplace>' + office({ name: 'Remote', remote: 'true' }),
  }),
  item({
    title: 'No Offices Remote',
    link: 'https://careers.kula.ai/acme/4318',
    extra: '<job:workplace>REMOTE</job:workplace>',
  }),
]);

test('kula: every <job:location> of a single-item posting is read', () => {
  const jobs = byUrl(parseKulaFeed(PER_POSTING, 'acme', 'Acme'));
  assert.equal(jobs['https://careers.kula.ai/acme/4315'].location, 'Vancouver, British Columbia, Canada (Remote); United States (Remote)');
});

test('kula: the office name is the fallback, and "Remote (Remote)" is never printed', () => {
  const jobs = byUrl(parseKulaFeed(PER_POSTING, 'acme', 'Acme'));
  assert.equal(jobs['https://careers.kula.ai/acme/4316'].location, 'Bengaluru Main');
  assert.equal(jobs['https://careers.kula.ai/acme/4317'].location, 'Remote');
  assert.equal(jobs['https://careers.kula.ai/acme/4318'].location, 'Remote');
  assert.equal(jobs['https://careers.kula.ai/acme/4318'].isRemote, true);
});

// ── merge rules across one posting's per-office items ───────────────────────

test('kula: the EARLIEST pubDate wins, places dedupe case-insensitively, <guid> is the id fallback', () => {
  const merged = byUrl(parseKulaFeed(feed([
    item({
      title: 'Platform Engineer',
      link: 'https://careers.kula.ai/acme/501/apply',
      pubDate: 'Sat, 26 Sep 2026 09:00:00 +0000',
      extra: '<job:referencenumber>501-1</job:referencenumber>' + office({ name: 'Jakarta Office', city: 'Jakarta', country: 'Indonesia' }),
    }),
    item({
      title: 'Platform Engineer',
      link: 'https://careers.kula.ai/acme/501/apply',
      pubDate: 'Tue, 22 Sep 2026 09:00:00 +0000',
      extra: '<job:referencenumber>501-2</job:referencenumber>' + office({ name: 'Jakarta HQ', city: 'JAKARTA', country: 'indonesia' }),
    }),
    item({
      title: 'Platform Engineer',
      link: 'https://careers.kula.ai/acme/501/apply',
      pubDate: 'Thu, 24 Sep 2026 09:00:00 +0000',
      extra: '<job:referencenumber>501-3</job:referencenumber>' + office({ name: 'Singapore', country: 'Singapore' }),
    }),
    '<item><title>Guid Only</title><guid isPermaLink="true">https://careers.kula.ai/acme/502</guid><pubDate>Thu, 24 Sep 2026 15:06:30 +0000</pubDate></item>',
  ]), 'acme', 'Acme'));
  assert.equal(merged['https://careers.kula.ai/acme/501'].date, '2026-09-22');
  assert.equal(merged['https://careers.kula.ai/acme/501'].location, 'Jakarta, Indonesia; Singapore');
  assert.equal(merged['https://careers.kula.ai/acme/502'].title, 'Guid Only');
});

// ── company label ───────────────────────────────────────────────────────────

test('kula: company falls back to the channel <title> when the entry has no name', () => {
  const rows = parseKulaFeed(PER_POSTING, 'acme', '');
  assert.equal(rows[0].company, 'Acme Corp');
});

// ── bad rows are skipped, never fatal ───────────────────────────────────────

const MESSY = feed([
  item({ title: 'No Link' }),
  item({ title: 'Off Host', link: 'https://evil.example/acme/201' }),
  item({ title: 'Path Spoof', link: 'https://evil.example/careers.kula.ai/acme/202' }),
  item({ title: 'Other Tenant', link: 'https://careers.kula.ai/globex/203/apply' }),
  item({ title: 'Plain HTTP', link: 'http://careers.kula.ai/acme/204' }),
  item({ title: 'Not Numeric', link: 'https://careers.kula.ai/acme/abc/apply' }),
  item({ title: '', link: 'https://careers.kula.ai/acme/205' }),
  item({
    title: 'Bad Date',
    link: 'https://careers.kula.ai/acme/206',
    pubDate: 'not a date',
    description: null,
    extra: salary({ min: '0', max: '', interval: 'YEARLY' })
      + salary({ min: '5000', max: '6000', interval: 'ONE_TIME' })
      + salary({ min: '1', max: '2', type: 'BONUS' }),
  }),
  item({
    title: 'Mixed Currency',
    link: 'https://careers.kula.ai/acme/207',
    extra: salary({ currency: 'USD', min: '100', max: '200' }) + salary({ currency: 'EUR', min: '100', max: '200' }),
  }),
  item({ title: 'Good One', link: 'https://careers.kula.ai/ACME/208/apply' }),
]);

test('kula: unusable links and untitled items are dropped, the rest of the feed survives', () => {
  const jobs = parseKulaFeed(MESSY, 'acme', 'Acme');
  assert.deepEqual(jobs.map((j) => j.url).sort(), [
    'https://careers.kula.ai/acme/206',
    'https://careers.kula.ai/acme/207',
    'https://careers.kula.ai/acme/208',
  ]);
});

test('kula: a bad date, a missing description and unusable salaries are omitted, not guessed', () => {
  const row = byUrl(parseKulaFeed(MESSY, 'acme', 'Acme'))['https://careers.kula.ai/acme/206'];
  assert.equal(row.date, '');
  assert.equal('description' in row, false);
  assert.equal(row.salary, '');
});

test('kula: ranges in two currencies yield no salary', () => {
  const row = byUrl(parseKulaFeed(MESSY, 'acme', 'Acme'))['https://careers.kula.ai/acme/207'];
  assert.equal(row.salary, '');
});

test('kula: a link that is not a URL is dropped like any other unusable link', () => {
  const jobs = parseKulaFeed(feed([
    item({ title: 'Proto Relative', link: '/acme/301' }),
    item({ title: 'Kept', link: 'https://careers.kula.ai/acme/302' }),
  ]), 'acme', 'Acme');
  assert.deepEqual(jobs.map((j) => j.url), ['https://careers.kula.ai/acme/302']);
});

// ── empty / contentless / wrong-shape bodies ────────────────────────────────

test('kula: a complete RSS channel with no items is an honest empty board', () => {
  assert.deepEqual(parseKulaFeed(feed([]), 'acme', 'Acme'), []);
  assert.deepEqual(parseKulaFeed(feed([]) + '\n', 'acme', 'Acme'), []);
});

test('kula: empty, non-RSS and non-text bodies throw instead of reading as an empty board', () => {
  const bodies = [
    ['an empty string', ''],
    ['whitespace', '  \n '],
    ['null', null],
    ['a number', 42],
    ['an RSS root with no channel', '<rss version="2.0"></rss>'],
    ['a JSON error body', '{"errors":["err_account_not_found"]}'],
  ];
  for (const [label, body] of bodies) {
    assert.throws(() => parseKulaFeed(body, 'acme', 'Acme'), /kula: Acme: /, label);
  }
  assert.throws(
    () => parseKulaFeed('<!DOCTYPE html><html><body>Not found</body></html>', 'acme', 'Acme'),
    /not RSS/,
  );
});

test('kula: a feed whose items all lack a recognisable job link throws, naming the link', () => {
  assert.throws(
    () => parseKulaFeed(feed([
      item({ title: 'A', link: 'https://careers.kula.ai/acme/jobs/301' }),
      item({ title: 'B', link: 'https://careers.kula.ai/acme/jobs/302' }),
    ]), 'acme', 'Acme'),
    /2 feed item\(s\) but none links.*acme\/jobs\/301/,
  );
});

test('kula: a body cut off mid-transfer throws "incomplete or truncated"', () => {
  const whole = feed([item({ title: 'Cut Test', link: 'https://careers.kula.ai/acme/901' })]);
  const truncated = [
    ['opening tags only, cut inside an item', '<rss version="2.0"><channel><item><title>Engineer'],
    ['cut after a complete item, before </channel>', whole.slice(0, whole.indexOf('</channel>'))],
    ['cut between </channel> and </rss>', whole.slice(0, whole.indexOf('</rss>'))],
    ['an <item> that is never closed', whole.replace('</item>', '')],
    ['cut inside a CDATA description', whole.slice(0, whole.indexOf('Build things') + 5)],
  ];
  for (const [label, body] of truncated) {
    assert.throws(() => parseKulaFeed(body, 'acme', 'Acme'), /incomplete or truncated/, label);
  }
});

test('kula: item / channel markup inside a CDATA description does not unbalance the envelope', () => {
  const rows = parseKulaFeed(feed([item({
    title: 'Mentions Items',
    link: 'https://careers.kula.ai/acme/902',
    description: '<p>Use the &lt;item&gt; tag; literal <item> and </channel> text in the JD.</p>',
  })]), 'acme', 'Acme');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].title, 'Mentions Items');
});

test('kula: literal <item> / </item> inside a CDATA description never becomes feed structure', () => {
  const rows = parseKulaFeed(feed([item({
    title: 'Markup In JD',
    link: 'https://careers.kula.ai/acme/903',
    description: '<p>Write docs like <item><title>Example</title></item> and close with </item> here.</p><p>Salary: see below.</p>',
    extra: '<job:workplace>REMOTE</job:workplace>'
      + office({ name: 'HQ', city: 'Lahore', country: 'Pakistan' })
      + salary({ min: '120000', max: '150000' }),
  })]), 'acme', 'Acme');
  assert.equal(rows.length, 1);
  const [row] = rows;
  assert.equal(row.title, 'Markup In JD');
  assert.equal(row.workplaceType, 'Remote');
  assert.equal(row.location, 'Lahore, Pakistan (Remote)');
  assert.equal(row.salary, '120000–150000 USD');
  assert.ok(row.description.includes('Salary: see below.'), 'the JD is kept whole');
});

test('kula: an <item> example in a channel CDATA description does not create a phantom item', () => {
  const emptyWithExample = feed([]).replace(
    '<description>Job openings at Acme Corp</description>',
    '<description><![CDATA[<p>Example feed item: <item><title>Example</title></item></p>]]></description>',
  );
  assert.deepEqual(parseKulaFeed(emptyWithExample, 'acme', 'Acme'), []);
});

test('kula: a CDATA description containing <description> markup does not cut its own field short', () => {
  const rows = parseKulaFeed(feed([item({
    title: 'Nested Description',
    link: 'https://careers.kula.ai/acme/904',
    description: '<p>Example: <description>sample</description> stays in the JD.</p>',
  })]), 'acme', 'Acme');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].description, 'Example: sample stays in the JD.');
});

// ── untitled items never poison a valid one with the same id ───────────────

test('kula: an untitled item leaks no description, office, salary, date or workplace into the valid item', () => {
  const rows = parseKulaFeed(feed([
    item({
      title: '',
      link: 'https://careers.kula.ai/acme/910/apply',
      pubDate: 'Mon, 01 Jan 2024 00:00:00 +0000',
      description: '<p>Malformed row description.</p>',
      extra: '<job:workplace>REMOTE</job:workplace>'
        + office({ name: 'Ghost Office', city: 'Nowhere', country: 'Atlantis' })
        + salary({ min: '1000000', max: '2000000' }),
    }),
    item({
      title: 'Real Role',
      link: 'https://careers.kula.ai/acme/910/apply',
      pubDate: 'Fri, 25 Sep 2026 15:19:35 +0000',
      description: '<p>Real description.</p>',
      extra: '<job:workplace>OFFICE</job:workplace>'
        + office({ name: 'HQ', city: 'Springfield', country: 'United States' }),
    }),
  ]), 'acme', 'Acme');
  assert.equal(rows.length, 1);
  const [real] = rows;
  assert.equal(real.title, 'Real Role');
  assert.equal(real.description, 'Real description.');
  assert.equal(real.location, 'Springfield, United States');
  assert.equal(real.workplaceType, 'Onsite');
  assert.equal(real.date, '2026-09-25');
  assert.equal(real.salary, '');
});

test('kula: a feed whose only item is untitled yields no posting (and is not a format change)', () => {
  assert.deepEqual(parseKulaFeed(feed([item({ title: '', link: 'https://careers.kula.ai/acme/911' })]), 'acme', 'Acme'), []);
});

// ── hard item cap (the feed is one unpaginated document) ───────────────────

test('kula: the item ceiling is a fixed constant, and an override cannot raise it', () => {
  assert.equal(MAX_FEED_ITEMS, 20_000);
  const huge = feed(Array.from({ length: MAX_FEED_ITEMS + 1 }, (_, n) => `<item><title>R${n}</title><link>https://careers.kula.ai/acme/${n + 1}</link></item>`));
  const warnings = [];
  const origWarn = console.warn;
  console.warn = (...args) => { warnings.push(args.join(' ')); };
  let rows;
  try {
    rows = parseKulaFeed(huge, 'acme', 'Acme', { maxItems: 10 ** 9 });
  } finally {
    console.warn = origWarn;
  }
  assert.equal(rows.length, MAX_FEED_ITEMS);
  assert.ok(warnings.some((w) => /MAX_FEED_ITEMS/.test(w)), 'the cut is logged');
});

test('kula: a feed cut at the item cap is marked item-cap with counts; a full read is unmarked', () => {
  const five = feed([1, 2, 3, 4, 5].map((n) => item({ title: `Role ${n}`, link: `https://careers.kula.ai/acme/${400 + n}` })));
  const warnings = [];
  const origWarn = console.warn;
  console.warn = (...args) => { warnings.push(args.join(' ')); };
  let capped;
  try {
    capped = parseKulaFeed(five, 'acme', 'Acme', { maxItems: 3 });
  } finally {
    console.warn = origWarn;
  }
  assert.equal(capped.length, 3);
  assert.ok(warnings.some((w) => /5 items; parsed the first 3/.test(w)));
  assert.deepEqual(capped.truncated, { fetched: 3, total: 5, reason: 'item-cap' });
  assert.equal(parseKulaFeed(five, 'acme', 'Acme').truncated, undefined);
});

// ── fetch: one pinned GET, redirect:'error', retry policy ──────────────────

const ok = (body) => ({ ok: true, status: 200, text: async () => body });

test('kula: fetch makes ONE GET to the canonical tenant feed with redirect:"error"', async () => {
  for (const endpoint of ['https://careers.kula.ai/acme', FEED_URL_FIXTURE]) {
    const seen = [];
    const jobs = await fetchKula(endpoint, {
      fetchImpl: async (url, opts) => { seen.push({ url, opts }); return ok(PER_OFFICE); },
      company: { name: 'Acme' },
      retries: 0,
    });
    assert.equal(seen.length, 1, 'the feed is the whole board');
    assert.equal(seen[0].url, FEED_URL_FIXTURE, 'the endpoint is rebuilt from the validated slug');
    assert.equal(seen[0].opts.redirect, 'error');
    assert.equal(seen[0].opts.method, 'GET');
    assert.equal(jobs.length, 3);
    assert.ok(jobs.every((j) => j.company === 'Acme'), 'the portals.yml name labels every posting');
  }
});

test('kula: a non-Kula or spoofed endpoint throws BEFORE any request', async () => {
  for (const bad of [
    'https://example.com/acme',
    'https://evil.example/careers.kula.ai/acme',
    'https://careers.kula.ai.evil.example/acme',
    'http://careers.kula.ai/acme',
    'https://careers.kula.ai/_next/static/x.js',
    '',
  ]) {
    let entered = 0;
    await assert.rejects(
      () => fetchKula(bad, { fetchImpl: async () => { entered += 1; return ok(PER_OFFICE); } }),
      /kula:/,
      bad,
    );
    assert.equal(entered, 0, 'no request for an untrusted endpoint');
  }
});

test('kula: a transient 503 is retried; a 404 unknown tenant is not, and surfaces with its status', async () => {
  let attempts = 0;
  const rows = await fetchKula(FEED_URL_FIXTURE, {
    fetchImpl: async () => {
      attempts += 1;
      if (attempts === 1) throw Object.assign(new Error('HTTP 503'), { status: 503 });
      return ok(PER_OFFICE);
    },
    company: { name: 'Acme' },
    retries: 1,
    retryDelayMs: 0,
  });
  assert.equal(attempts, 2);
  assert.equal(rows.length, 3);

  let notFoundAttempts = 0;
  await assert.rejects(
    () => fetchKula(FEED_URL_FIXTURE, {
      fetchImpl: async () => {
        notFoundAttempts += 1;
        throw Object.assign(new Error('HTTP 404'), { status: 404, body: '{"errors":["err_account_not_found"]}' });
      },
      retries: 2,
      retryDelayMs: 0,
    }),
    (err) => err.status === 404,
  );
  assert.equal(notFoundAttempts, 1, 'a permanent 404 is never retried');
});

test('kula: a live feed with no items is [], and a challenge page throws', async () => {
  const empty = await fetchKula(FEED_URL_FIXTURE, { fetchImpl: async () => ok(feed([])), retries: 0 });
  assert.deepEqual(empty, []);

  await assert.rejects(
    () => fetchKula(FEED_URL_FIXTURE, { fetchImpl: async () => ok('<html>Just a moment...</html>'), retries: 0 }),
    /not RSS/,
  );
});

// ── the row feeds the #/scan salary facet ──────────────────────────────────

test('kula: the salary display string parses through the REAL #/scan salary facet', async () => {
  const jobs = await fetchKula(FEED_URL_FIXTURE, {
    fetchImpl: async () => ok(PER_OFFICE),
    company: { name: 'Acme' },
    retries: 0,
  });
  const [row] = jobs;
  assert.equal(row.salary, '150000–200000 USD');
  assert.deepEqual(Skills.parseSalaryRange(row.salary), { min: 150000, max: 200000 });
  assert.equal(Skills.salaryInRange(row, 160000, 170000), true);
  assert.equal(Skills.salaryInRange(row, 200001, 300000), false);
  // A row without pay is hidden by an active window (v1.68.0 semantics) —
  // exactly what the '' field means.
  const noPay = jobs.find((j) => j.url.endsWith('/103'));
  assert.equal(Skills.parseSalaryRange(noPay.salary), null);
});
