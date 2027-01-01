// tests/sources-peopleadmin.test.mjs — PeopleAdmin source contract (parent
// career-ops `providers/peopleadmin.mjs`, upstream commit aa7c72979 / PR #10697).
//
// CI-isolated: fake fetchImpl, no network, no parent layout. Covers the host
// gate, the Atom parser (including a malformed feed throwing), the normalized
// scan row, and the adapter registry match.
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  meta,
  resolveHost,
  buildFeedUrl,
  parsePeopleAdminFeed,
  fetchPeopleAdmin,
} from '../server/lib/sources/peopleadmin.mjs';
import { peopleadminAdapter } from '../server/lib/portals/adapters/peopleadmin.mjs';
import { resolveAdapter } from '../server/lib/portals/registry.mjs';

const HOST = 'exampleu.peopleadmin.com';
const FEED_URL = `https://${HOST}/postings/all_jobs.atom`;
const ENTRY = { name: 'Example University', careers_url: `https://${HOST}/postings/search` };

const feed = (entries, host = HOST) => `<?xml version="1.0" encoding="UTF-8"?>
<feed xml:lang="en-US" xmlns="http://www.w3.org/2005/Atom">
  <id>tag:${host},2005:/postings/all_jobs</id>
  <title>Example University: All Jobs</title>
${entries.join('\n')}
</feed>
`;

const posting = (id, { host = HOST, href = `https://${host}/postings/${id}`, title = `Role ${id}`, published = '2026-12-18T14:25:23-05:00' } = {}) => `  <entry>
    <id>${href}</id>
    <published>${published}</published>
    <link rel="alternate" type="text/html" href="${href}"/>
    <title>${title}</title>
    <content>&lt;div&gt;Runs the lab&amp;#39;s R&amp;amp;D &lt;b&gt;safety&lt;/b&gt; program.&lt;br&gt;Visa sponsorship is available.&lt;/div&gt;</content>
    <author><name>Physics &amp; Astronomy - 1234</name></author>
  </entry>`;

const NO_POSTINGS = `  <entry>
    <id>https://${HOST}/postings/search</id>
    <link rel="alternate" type="text/html" href="https://${HOST}/postings/search"/>
    <updated>2026-12-30T21:47:19-08:00</updated>
    <title>No Positions Currently Open</title>
    <content>Sorry, there are no positions currently open.</content>
  </entry>`;

const respond = (body, status = 200) => new Response(body, { status, headers: { 'content-type': 'application/atom+xml' } });

test('meta describes the PeopleAdmin source', () => {
  assert.deepEqual(meta, { value: 'peopleadmin', label: 'PeopleAdmin', region: 'en' });
});

test('resolveHost claims tenant hosts and rebuilds the feed URL', () => {
  for (const [url, host] of [
    ['https://exampleu.peopleadmin.com', HOST],
    ['https://ExampleU.peopleadmin.com/postings/search?query=lab', HOST],
    ['https://exampleu.peopleadmin.com:8443/postings/1234', HOST],
    ['https://exampleu.peopleadmin.com./postings/search', HOST],
    ['https://exampleu.peopleadmin.com../postings/search', HOST],
    ['https://exampleu.peopleadmin.ca/', 'exampleu.peopleadmin.ca'],
  ]) {
    assert.equal(resolveHost({ name: 'X', careers_url: url }), host, url);
    assert.equal(resolveHost({ name: 'X', api: url }), host, `api: ${url}`);
    assert.equal(buildFeedUrl({ name: 'X', careers_url: url }), `https://${host}/postings/all_jobs.atom`, url);
  }
});

test('resolveHost rejects every other host and junk input; explicit provider allows a branded host', () => {
  for (const careers_url of [
    'http://exampleu.peopleadmin.com/',
    'https://peopleadmin.com/',
    'https://www.peopleadmin.com/',
    'https://a.b.peopleadmin.com/',
    'https://exampleu.peopleadmin.com.evil.example/',
    'https://evilpeopleadmin.com/',
    'https://evil.example/exampleu.peopleadmin.com/',
    'https://localhost/',
    'not a url', '', null, undefined, 42, {},
  ]) assert.equal(resolveHost({ name: 'X', careers_url }), null, JSON.stringify(careers_url));
  assert.equal(resolveHost(null), null);
  assert.equal(resolveHost({}), null);
  assert.equal(buildFeedUrl({ name: 'X', careers_url: 'https://jobs.example.edu/postings/search' }), null);
  const branded = { name: 'X', provider: 'peopleadmin', careers_url: 'https://jobs.example.edu/postings/search' };
  assert.equal(resolveHost(branded), 'jobs.example.edu');
  assert.equal(buildFeedUrl(branded), 'https://jobs.example.edu/postings/all_jobs.atom');
});

test('adapter matches a tenant host, and a branded host only when provider is named', () => {
  assert.equal(peopleadminAdapter.matches(ENTRY), true);
  assert.equal(peopleadminAdapter.buildEndpoint(ENTRY), FEED_URL);
  const branded = { name: 'X', careers_url: 'https://jobs.example.edu/postings/search' };
  assert.equal(peopleadminAdapter.matches(branded), false);
  assert.equal(resolveAdapter(branded), null);
  assert.equal(peopleadminAdapter.matches({ ...branded, provider: 'peopleadmin' }), true);
  assert.equal(resolveAdapter({ ...branded, provider: 'peopleadmin' }).adapter.id, 'peopleadmin');
});

test('parsePeopleAdminFeed maps fields and skips malformed entries', () => {
  const jobs = parsePeopleAdminFeed(feed([
    posting(1001, { title: 'Research &amp; Data Analyst ' }),
    posting(1002),
    posting(3, { title: '' }),
    posting(4, { href: `https://evil.example/postings/4` }),
    posting(5, { href: `http://${HOST}/postings/5` }),
    posting(6, { href: `https://${HOST}/postings/search` }),
    posting(7, { published: 'soon' }),
  ]), { host: HOST, company: 'Example University' });
  assert.deepEqual(jobs.map((j) => j.url), [
    `https://${HOST}/postings/1001`,
    `https://${HOST}/postings/1002`,
    `https://${HOST}/postings/7`,
  ]);
  assert.equal(jobs[0].title, 'Research & Data Analyst');
  assert.equal(jobs[0].department, 'Physics & Astronomy - 1234');
  assert.equal(jobs[0].postedAt, Date.UTC(2026, 11, 18, 19, 25, 23));
  assert.equal(jobs[0].visaText, "Runs the lab's R&D safety program. Visa sponsorship is available.");
  assert.equal('postedAt' in jobs[2], false);
});

test('the no-positions notice and an empty feed are an empty board', () => {
  assert.deepEqual(parsePeopleAdminFeed(feed([NO_POSTINGS]), { host: HOST }), []);
  assert.deepEqual(parsePeopleAdminFeed(feed([]), { host: HOST }), []);
});

test('a body that is not a complete feed of postings throws', () => {
  const whole = feed([posting(1), posting(2)]);
  for (const body of ['', '<html><body>Request blocked</body></html>', whole.slice(0, whole.indexOf('</feed>')), null, {}]) {
    assert.throws(() => parsePeopleAdminFeed(body, { host: HOST }), /did not return a complete Atom feed/, JSON.stringify(body)?.slice(0, 60));
  }
  assert.throws(() => parsePeopleAdminFeed(feed([posting(1, { href: `https://${HOST}/openings/1` })]), { host: HOST }), /none of the 1 entries .* is a posting/);
  assert.throws(() => parsePeopleAdminFeed(whole.replaceAll('<entry>', '<entry xml:lang="en">').replaceAll('<title>', '<title type="text">'), { host: HOST }), /none of the 2 entries/);
  assert.throws(() => parsePeopleAdminFeed(whole.replace(/<(\/?)entry>/g, '<$1atom:entry>'), { host: HOST }), /none of the 0 entries .* is a posting/);
});

test('fetchPeopleAdmin reads the whole board in one request and normalizes rows', async () => {
  const calls = [];
  const xml = feed([posting(1001, { title: 'Research &amp; Data Analyst ' }), posting(1002)]);
  const jobs = await fetchPeopleAdmin(FEED_URL, {
    company: ENTRY,
    fetchImpl: async (url, opts) => { calls.push({ url, opts }); return respond(xml); },
  });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, FEED_URL);
  assert.equal(calls[0].opts.redirect, 'error');
  assert.equal(jobs.length, 2);
  assert.equal(jobs[0].id, `peopleadmin-https://${HOST}/postings/1001`);
  assert.equal(jobs[0].title, 'Research & Data Analyst');
  assert.equal(jobs[0].company, 'Example University');
  assert.equal(jobs[0].location, '');
  assert.equal(jobs[0].isRemote, false);
  assert.equal(jobs[0].workplaceType, '');
  assert.equal(jobs[0].date, '2026-12-18T19:25:23.000Z');
  assert.match(jobs[0].snippet, /Visa sponsorship is available/);
  assert.equal(jobs[0].source, 'peopleadmin');
  assert.equal(jobs[0].department, 'Physics & Astronomy - 1234');
});

test('fetchPeopleAdmin uses default_location and refuses a non-public host before any request', async () => {
  const xml = feed([posting(7, { host: 'jobs.example.edu' })], 'jobs.example.edu');
  const jobs = await fetchPeopleAdmin('https://jobs.example.edu/postings/all_jobs.atom', {
    company: { name: 'Example College', provider: 'peopleadmin', careers_url: 'https://jobs.example.edu/postings/search', default_location: ' Exampleville, NC ' },
    fetchImpl: async () => respond(xml),
  });
  assert.equal(jobs[0].location, 'Exampleville, NC');
  assert.equal(jobs[0].url, 'https://jobs.example.edu/postings/7');

  let called = 0;
  await assert.rejects(
    fetchPeopleAdmin(FEED_URL, { company: { name: 'X', provider: 'peopleadmin', careers_url: 'https://127.0.0.1/' }, fetchImpl: async () => { called += 1; return respond(xml); } }),
    /peopleadmin: careers_url must be/,
  );
  assert.equal(called, 0);
});

test('fetchPeopleAdmin retries a transient 503 once', async () => {
  let calls = 0;
  const xml = feed([posting(1)]);
  const jobs = await fetchPeopleAdmin(FEED_URL, {
    company: ENTRY,
    fetchImpl: async () => { calls += 1; return calls === 1 ? respond('busy', 503) : respond(xml); },
  });
  assert.equal(calls, 2);
  assert.equal(jobs.length, 1);
});
