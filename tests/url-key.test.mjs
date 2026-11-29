/**
 * server/lib/url-key.mjs — canonical posting-URL key for dedup.
 *
 * The whole point is that two spellings of the SAME posting collapse to one key
 * while two genuinely different postings never do. CI-isolated (pure function).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeUrl } from '../server/lib/url-key.mjs';

test('forces https, lowercases host, drops fragment + a single trailing slash', () => {
  assert.equal(normalizeUrl('http://Example.COM/jobs/42'), 'https://example.com/jobs/42');
  assert.equal(normalizeUrl('https://example.com/jobs/42/'), 'https://example.com/jobs/42');
  assert.equal(normalizeUrl('https://example.com/jobs/42#apply'), 'https://example.com/jobs/42');
  // root slash is preserved (it is the path, not a trailing decoration)
  assert.equal(normalizeUrl('https://example.com/'), 'https://example.com/');
});

test('strips tracking params, keeps functional ones, sorts the rest', () => {
  assert.equal(
    normalizeUrl('https://example.com/j?utm_source=nl&utm_campaign=x&gclid=1&fbclid=2'),
    'https://example.com/j',
  );
  // gh_jid (a real posting id on some boards) is kept; query is order-independent.
  assert.equal(
    normalizeUrl('https://boards.greenhouse.io/x?b=2&gh_jid=99&a=1'),
    'https://boards.greenhouse.io/x?a=1&b=2&gh_jid=99',
  );
  // gh_src IS tracking (campaign), so it goes; gh_jid stays.
  assert.equal(
    normalizeUrl('https://boards.greenhouse.io/x?gh_jid=99&gh_src=abc'),
    'https://boards.greenhouse.io/x?gh_jid=99',
  );
});

test('same posting, many spellings → ONE key', () => {
  const key = 'https://example.com/jobs/42';
  for (const variant of [
    'http://example.com/jobs/42',
    'https://example.com/jobs/42/',
    'https://example.com/jobs/42#apply',
    'https://EXAMPLE.com/jobs/42?utm_source=twitter',
    'https://example.com/jobs/42?fbclid=xyz',
  ]) {
    assert.equal(normalizeUrl(variant), key, `${variant} should key to ${key}`);
  }
});

test('different postings → different keys (never over-merges)', () => {
  assert.notEqual(normalizeUrl('https://example.com/jobs/42'), normalizeUrl('https://example.com/jobs/43'));
  // a KEPT functional param distinguishes two postings on the same path
  assert.notEqual(normalizeUrl('https://example.com/j?ref=partner'), normalizeUrl('https://example.com/j'));
  assert.notEqual(normalizeUrl('https://a.example.com/j'), normalizeUrl('https://b.example.com/j'));
});

test('an SPA job route carries the posting identity, so it survives the fragment drop', () => {
  // Parent parity (career-ops @ 68e6b94). Most fragments are presentation-only
  // and must collapse, but `#/job/{id}` and `#/jobs/{id}` are the narrow
  // exception: on these boards every posting shares the tenant path and the id
  // exists ONLY in the fragment. Dropping it made every job on a tenant compare
  // equal — a silent over-merge, the failure mode this module exists to avoid.
  const tenant = 'https://app.mokahr.com/social-recruitment/acme/123456';
  assert.notEqual(normalizeUrl(`${tenant}#/job/111`), normalizeUrl(`${tenant}#/job/222`));
  // MokaHR keeps its established board-specific key.
  assert.equal(normalizeUrl(`${tenant}#/job/111`), `${tenant}?mokahr_job_id=111`);

  // The same route shape on any other host gets the internal comparison key.
  const careers = 'https://jobs.example.com/careers';
  assert.notEqual(normalizeUrl(`${careers}#/jobs/123`), normalizeUrl(`${careers}#/jobs/456`));
  assert.equal(normalizeUrl(`${careers}#/jobs/123`), `${careers}?_career_ops_fragment_job_id=123`);
  assert.equal(normalizeUrl(`${careers}#/job/123`), `${careers}?_career_ops_fragment_job_id=123`);
  // Case-insensitive on the route, and a query string after it is ignored.
  assert.equal(normalizeUrl(`${careers}#/Jobs/123?tab=desc`), `${careers}?_career_ops_fragment_job_id=123`);
});

test('promotion is limited to job routes — every other fragment still collapses', () => {
  const base = 'https://jobs.example.com/careers';
  for (const frag of ['#apply', '#/', '#/about', '#/jobs', '#/job/', '#section-2']) {
    assert.equal(normalizeUrl(base + frag), normalizeUrl(base), `fragment ${frag} must not be promoted`);
  }
});

test('a promoted id is appended, never written over an existing comparison param', () => {
  // `set` would drop the pre-existing value; the two are different postings and
  // both halves have to stay in the key.
  assert.equal(
    normalizeUrl('https://jobs.example.com/careers?_career_ops_fragment_job_id=query-id#/jobs/hash-id'),
    'https://jobs.example.com/careers?_career_ops_fragment_job_id=hash-id&_career_ops_fragment_job_id=query-id',
  );
});

test('NO KEY IS NOT A KEY — non-http / placeholder / junk → ""', () => {
  for (const junk of ['', '  ', 'N/A', 'TBD', '—', 'not a url', 'mailto:x@y.com', 'ftp://h/f', 'local:jds/foo.md', 'javascript:alert(1)']) {
    assert.equal(normalizeUrl(junk), '', `${JSON.stringify(junk)} must yield no key`);
  }
  assert.equal(normalizeUrl(null), '');
  assert.equal(normalizeUrl(undefined), '');
  assert.equal(normalizeUrl(42), '');
});

// Parent parity, career-ops @ c1fa0ab7 (#4072, url-key's own suite): the two
// cases web-ui's suite did not yet pin.
test('query order does not matter, and the key is idempotent', () => {
  assert.equal(normalizeUrl('https://x.com/j?b=2&a=1'), normalizeUrl('https://x.com/j?a=1&b=2'));
  const once = normalizeUrl('https://X.com/a/?utm_source=y');
  assert.equal(once, normalizeUrl(once));
});

// ── Parent-sync wave CAR-282 — career-ops #7140, #7292 ───────────────────────

test('#7140 — a hashbang does not collapse two fragment jobs', () => {
  // `#!/job/{id}` routes were silently dropped to one shared key before the
  // hashbang was recognized — the over-merge the module header calls the worse
  // failure mode.
  assert.notEqual(
    normalizeUrl('https://jobs.example.com/careers#!/job/111'),
    normalizeUrl('https://jobs.example.com/careers#!/job/222'),
  );
  assert.equal(
    normalizeUrl('https://jobs.example.com/careers#!/job/111'),
    'https://jobs.example.com/careers?_career_ops_fragment_job_id=111',
  );
  assert.notEqual(
    normalizeUrl('https://jobs.example.com/careers#!/jobs/111'),
    normalizeUrl('https://jobs.example.com/careers#!/jobs/222'),
  );
});

test('#7140 — a trailing slash does not collapse two fragment jobs', () => {
  assert.notEqual(
    normalizeUrl('https://jobs.example.com/careers#/job/111/'),
    normalizeUrl('https://jobs.example.com/careers#/job/222/'),
  );
  assert.equal(
    normalizeUrl('https://jobs.example.com/careers#/job/111/'),
    'https://jobs.example.com/careers?_career_ops_fragment_job_id=111',
  );
});

test('#7140 — cosmetic fragments and bare hashbang prefixes still collapse', () => {
  const base = 'https://jobs.example.com/careers';
  for (const frag of ['#apply', '#/', '#/about', '#/jobs', '#/job/', '#!', '#!about', '#section-2']) {
    assert.equal(normalizeUrl(base + frag), normalizeUrl(base), `fragment ${frag} must not be promoted`);
  }
});

test('#7292 — one Microsoft requisition keys the same whether the job path or the Eightfold pid form wrote it', () => {
  const job = 'https://apply.careers.microsoft.com/careers/job/1970000000000001';
  const pid = 'https://apply.careers.microsoft.com/careers?pid=1970000000000001&domain=microsoft.com&hl=en&start=20';
  assert.equal(normalizeUrl(job), normalizeUrl(pid));
  assert.equal(normalizeUrl(job), 'https://apply.careers.microsoft.com/careers?domain=microsoft.com&pid=1970000000000001');
});

test('#7292 — two Microsoft requisitions stay distinct, and a results page with no pid is left alone', () => {
  const a = 'https://apply.careers.microsoft.com/careers?pid=1970000000000001&domain=microsoft.com';
  const b = 'https://apply.careers.microsoft.com/careers/job/1970000000000002';
  assert.notEqual(normalizeUrl(a), normalizeUrl(b));
  assert.notEqual(
    normalizeUrl('https://apply.careers.microsoft.com/careers?start=0&sort_by=timestamp'),
    normalizeUrl('https://apply.careers.microsoft.com/careers?start=10&sort_by=timestamp'),
  );
});

test('#7292 — a Microsoft posting keys without its gh_jid tag', () => {
  const tagged = 'https://apply.careers.microsoft.com/careers/job/1970000000000001?gh_jid=42';
  const clean = 'https://apply.careers.microsoft.com/careers?pid=1970000000000001&domain=microsoft.com';
  assert.equal(normalizeUrl(tagged), normalizeUrl(clean));
  // gh_jid still keys a non-Microsoft employer page.
  assert.equal(normalizeUrl('https://careers.example.com/jobs?gh_jid=42'), normalizeUrl('https://careers.example.com/jobs?gh_jid=42'));
});

test('#7292 — the Microsoft fold is limited to the Microsoft host', () => {
  assert.notEqual(
    normalizeUrl('https://careers.example.com/careers/job/42'),
    normalizeUrl('https://careers.example.com/careers?pid=42&domain=example.com'),
  );
});

// ── P-U1 — foldHostname: the DNS root label (a trailing dot) is the same name ─

test('a fully-qualified host with the root label is the same posting', () => {
  // `example.com.` and `example.com` are the same DNS name — the trailing dot
  // is the root label written explicitly. WHATWG URL preserves it, so without
  // normalization one posting yields two keys and dedup sees two rows where
  // there is one.
  assert.equal(
    normalizeUrl('https://linkedin.com./jobs/1'),
    normalizeUrl('https://linkedin.com/jobs/1'),
  );
  assert.equal(
    normalizeUrl('https://job-boards.greenhouse.io./acme/jobs/7'),
    normalizeUrl('https://job-boards.greenhouse.io/acme/jobs/7'),
  );
  // Case and the root label are independent; both must fold.
  assert.equal(
    normalizeUrl('https://WWW.LinkedIn.COM./jobs/1'),
    normalizeUrl('https://www.linkedin.com/jobs/1'),
  );
  // Only ONE terminal dot is the root label. A doubled dot is not a valid host
  // and must not be silently repaired into a key that matches a real posting.
  assert.notEqual(
    normalizeUrl('https://linkedin.com../jobs/1'),
    normalizeUrl('https://linkedin.com/jobs/1'),
  );
  // A bare root host keeps whatever key it had: rejecting it is a separate
  // decision from folding the root label, and this change does not make it.
  assert.equal(normalizeUrl('https://./jobs/1'), 'https://./jobs/1');
  // The Microsoft fold reads a trailing-dot host too.
  assert.equal(
    normalizeUrl('https://apply.careers.microsoft.com./careers/job/1970000000000001'),
    normalizeUrl('https://apply.careers.microsoft.com/careers/job/1970000000000001'),
  );
});
