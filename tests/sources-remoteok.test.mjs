/**
 * RemoteOK source — description passthrough suite (parent #6565 parity).
 *
 * Every row of RemoteOK's feed carries the posting's HTML in `description`,
 * in the response the provider already fetches. The row must carry it as
 * plain text so the en-scanner's content_filter (`j.description ?? j.snippet`)
 * and the years_min reader can match on it. CI-isolated (fake fetchImpl).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fetchRemoteOk } from '../server/lib/sources/remoteok.mjs';

const okJson = (data) => async () => ({ ok: true, json: async () => data });

const ROW = { id: 1, position: 'ML Engineer', company: 'Acme', url: 'https://remoteok.com/l/1', location: 'Worldwide' };

test('fetchRemoteOk: the HTML description reaches the row as plain text with entities decoded', async () => {
  const feed = [
    { legal: 'meta' },
    { ...ROW, description: '<p><strong>Requirements:</strong> Rust &amp; Kubernetes experience</p><p>Remote-first.</p>' },
  ];
  const jobs = await fetchRemoteOk(undefined, { fetchImpl: okJson(feed) });
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].description, 'Requirements: Rust & Kubernetes experience Remote-first.');
});

test('fetchRemoteOk: the description text is matchable by the content_filter contract', async () => {
  // The scanner reads j.description ?? j.snippet — a keyword in the posting
  // body must be findable in the row the fetch returns.
  const feed = [
    { legal: 'meta' },
    { ...ROW, description: '<p>We build payment rails with <b>Stripe</b> and <b>Plaid</b>.</p>' },
  ];
  const jobs = await fetchRemoteOk(undefined, { fetchImpl: okJson(feed) });
  assert.ok(jobs[0].description.includes('Stripe'), 'the body keyword must reach the row');
  // Script/style contents are dropped, not passed through as text.
  const noisy = [
    { legal: 'meta' },
    { ...ROW, url: 'https://remoteok.com/l/2', description: '<script>var x="Stripe";</script><p>No mention here.</p>' },
  ];
  const jobs2 = await fetchRemoteOk(undefined, { fetchImpl: okJson(noisy) });
  assert.equal(jobs2[0].description, 'No mention here.');
});

test('fetchRemoteOk: absent, empty, whitespace, non-string or markup-only description stays empty', async () => {
  const feed = [
    { legal: 'meta' },
    { ...ROW, url: 'https://remoteok.com/l/1' }, // absent
    { ...ROW, url: 'https://remoteok.com/l/2', description: '' }, // empty
    { ...ROW, url: 'https://remoteok.com/l/3', description: '   ' }, // whitespace
    { ...ROW, url: 'https://remoteok.com/l/4', description: null }, // non-string
    { ...ROW, url: 'https://remoteok.com/l/5', description: '<br><img src="x">' }, // markup-only → no text
  ];
  const jobs = await fetchRemoteOk(undefined, { fetchImpl: okJson(feed) });
  assert.deepEqual(jobs.map((j) => j.description), ['', '', '', '', '']);
});

test('fetchRemoteOk: description normalization does not disturb the pinned fields', async () => {
  const feed = [
    { legal: 'meta' },
    { ...ROW, description: '<p>Body text</p>' },
  ];
  const jobs = await fetchRemoteOk(undefined, { fetchImpl: okJson(feed) });
  const j = jobs[0];
  assert.equal(j.title, 'ML Engineer');
  assert.equal(j.company, 'Acme');
  assert.equal(j.url, 'https://remoteok.com/l/1');
  assert.equal(j.isRemote, true);
  assert.equal(j.workplaceType, 'Remote');
  assert.equal(j.snippet, '');
  assert.equal(j.source, 'remoteok');
});

// ---------------------------------------------------------------------------
// Double-encoded feed text (K1, parent #7605)
// ---------------------------------------------------------------------------

// The feed serves some rows with UTF-8 bytes exposed as Latin-1 code points —
// "München" arrives as "MÃ¼nchen". When a value holds a lead/continuation pair
// shape ([\u00c2-\u00f4][\u0080-\u00bf]) and nothing above U+00FF, it is
// re-decoded strictly; a strict-decode failure (genuine Latin-1 content) and
// already-correct Unicode (any code point above U+00FF) pass through untouched.
test('fetchRemoteOk: Latin-1 misread feed text is repaired in title, company, location and description', async () => {
  const misread = (text) => Buffer.from(text, 'utf8').toString('latin1');
  const jobs = await fetchRemoteOk(undefined, { fetchImpl: okJson([
    { legal: 'meta' },
    {
      id: 1,
      position: misread('Engineer – Platform'),
      company: misread('ŌURA'),
      location: misread('München'),
      url: 'https://remoteok.com/l/1',
      description: misread('<p>Join our team as a\u00a0<strong>Data Engineer</strong> today.</p>'),
    },
  ]) });
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].title, 'Engineer – Platform');
  assert.equal(jobs[0].company, 'ŌURA');
  assert.equal(jobs[0].location, 'München');
  assert.equal(jobs[0].description, 'Join our team as a Data Engineer today.',
    'the repair runs BEFORE the HTML strip, so the re-decoded nbsp becomes a space');
});

test('fetchRemoteOk: already-correct Unicode and values that fail strict decoding pass through untouched', async () => {
  const row = (url, description) => ({ ...ROW, url, description });
  const jobs = await fetchRemoteOk(undefined, { fetchImpl: okJson([
    { legal: 'meta' },
    row('https://remoteok.com/l/2', '<p>Already correct: München, café, 東京.</p>'),
    row('https://remoteok.com/l/3', '<p>Keep Â§ in this café.</p>'),
  ]) });
  assert.equal(jobs.length, 2);
  assert.equal(jobs[0].description, 'Already correct: München, café, 東京.', 'multibyte Unicode is already correct');
  assert.equal(jobs[1].description, 'Keep Â§ in this café.', 'a genuine Latin-1 character defeats the strict re-decode');
});

// The repair runs BEFORE the title is trimmed. A raw position that is only
// mojibake whitespace (the misread UTF-8 nbsp, "Â\u00a0") passes the raw
// non-empty gate — "Â" is a letter — but trims to '' once repaired. Such a row
// carries nothing to scan and is dropped; a real title around the same
// whitespace is kept and trimmed.
test('fetchRemoteOk: a row whose repaired title is empty is dropped', async () => {
  const misread = (text) => Buffer.from(text, 'utf8').toString('latin1');
  const jobs = await fetchRemoteOk(undefined, { fetchImpl: okJson([
    { legal: 'meta' },
    { ...ROW, id: 11, url: 'https://remoteok.com/l/11', position: misread('\u00a0') },
    { ...ROW, id: 12, url: 'https://remoteok.com/l/12', position: misread('\u00a0\u00a0') },
    { ...ROW, id: 13, url: 'https://remoteok.com/l/13', position: misread('\u00a0Data Engineer\u00a0') },
  ]) });
  assert.deepEqual(jobs.map((j) => [j.title, j.url]), [
    ['Data Engineer', 'https://remoteok.com/l/13'],
  ]);
});

// ---------------------------------------------------------------------------
// Salary (K2, parent #7660): salary_min / salary_max are USD per year, 0 when
// the poster gave none; a one-sided range fills the other bound.
// ---------------------------------------------------------------------------

test('fetchRemoteOk: salary renders from salary_min/salary_max as a USD-per-year range string', async () => {
  const paid = (id, min, max) => ({ ...ROW, url: `https://remoteok.com/l/${id}`, salary_min: min, salary_max: max });
  const jobs = await fetchRemoteOk(undefined, { fetchImpl: okJson([
    { legal: 'meta' },
    paid(1, 90000, 120000),
    paid(2, 0, 0),
    paid(3, 80000, 0),
    paid(4, 0, 150000),
    paid(5, 'x', null),
  ]) });
  assert.equal(jobs[0].salary, '90000–120000 USD');
  assert.equal(jobs[1].salary, '', '0 on both bounds is no salary');
  assert.equal(jobs[2].salary, '80000–80000 USD', 'a one-sided range fills the other bound');
  assert.equal(jobs[3].salary, '150000–150000 USD');
  assert.equal(jobs[4].salary, '', 'a non-numeric bound gives no salary');
});

test('fetchRemoteOk: boolean, array and object bounds give no salary and never throw; numeric strings read', async () => {
  const paid = (id, min, max) => ({ ...ROW, url: `https://remoteok.com/l/${id}`, salary_min: min, salary_max: max });
  const jobs = await fetchRemoteOk(undefined, { fetchImpl: okJson([
    { legal: 'meta' },
    paid(1, true, false),
    paid(2, [5], {}),
    paid(3, { valueOf() { throw new Error('boom'); } }, Symbol('x')),
    paid(4, '90000', '120000'),
  ]) });
  assert.equal(jobs.length, 4);
  assert.equal(jobs[0].salary, '');
  assert.equal(jobs[1].salary, '');
  assert.equal(jobs[2].salary, '', 'a throwing valueOf must never be invoked');
  assert.equal(jobs[3].salary, '90000–120000 USD', 'numeric strings are real figures');
});
