/**
 * Repost detector (v1.83.0 — parent career-ops v1.15.0 parity).
 * Pure logic; CI-isolated (no file/network unless a tmp file is written).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  roleFuzzyMatch,
  roleTokens,
  SUB_BASELINE_SENIORITY,
} from '../server/lib/role-matcher.mjs';
import {
  parseScanHistory,
  detectReposts,
  detectRepostsFromFile,
  sourceHost,
  DEFAULT_WINDOW_DAYS,
} from '../server/lib/detect-reposts.mjs';
// Namespace import (not a named one): before the CAR-289 port the
// MIN_REPOST_SPAN_DAYS export does not exist, and a missing NAMED export
// would fail this whole file at load — hiding the behavioral red of the
// tests below behind a module-graph error instead of assertion failures.
import * as detectRepostsModule from '../server/lib/detect-reposts.mjs';
const { MIN_REPOST_SPAN_DAYS } = detectRepostsModule;
import { normalizeTextKey } from '../server/lib/text-key.mjs';

// web-ui scan-history.tsv columns: date \t source \t id \t company \t title \t url
const TSV = [
  '2026-01-10\tgreenhouse\tgh-1\tAcme\tSenior Site Reliability Engineer\thttps://acme.com/jobs/sre-1',
  '2026-03-01\tgreenhouse\tgh-2\tAcme\tSenior Site Reliability Engineer\thttps://acme.com/jobs/sre-2',
  '2026-02-15\tgreenhouse\tgh-3\tAcme\tEngineering Manager Platform\thttps://acme.com/jobs/eng-mgr',
  '2026-03-20\tgreenhouse\tgh-1b\tAcme\tSenior Site Reliability Engineer\thttps://acme.com/jobs/sre-1', // same url → dedup, not repost
  '2026-12-01\tgreenhouse\tgh-4\tAcme\tSenior Site Reliability Engineer\thttps://acme.com/jobs/sre-3', // outside 90d
  'bad-date\tx\tid\tAcme\tRole\thttps://acme.com/x',                 // bad date → dropped
  '2026-04-01\tx\tid\tAcme\tRole\tnot-a-url',                        // bad url → dropped
].join('\n');

test('role-matcher: roleFuzzyMatch matches variants, rejects distinct roles & baseline-only overlap', () => {
  assert.equal(roleFuzzyMatch('Senior Site Reliability Engineer', 'Site Reliability Engineer'), true);
  assert.equal(roleFuzzyMatch('Backend Engineer', 'Product Manager'), false);
  // overlap only on baseline tokens (software/engineer) → not the same opening
  assert.equal(roleFuzzyMatch('Software Engineer', 'Software Engineer Frontend'), false);
  assert.deepEqual(roleTokens('Senior Backend Engineer (Remote)').includes('senior'), false);
  // parent #1922 (v1.21.0): a base title stays distinct from a
  // specialized-suffix sibling — the extra non-baseline token is the signal.
  assert.equal(
    roleFuzzyMatch('Senior Analytics Engineer', 'Senior Analytics Engineer, People Analytics'),
    false,
  );
  // …but reposting annotations are meta noise, not a specialization.
  assert.equal(roleFuzzyMatch('Data Engineer (Repost)', 'Data Engineer'), true);
});

test('role-matcher #2569: Unicode-aware tokens — non-Latin survives, full-width folds', () => {
  // A non-Latin title now yields real content tokens instead of collapsing to []
  // (which never matches anything). (The shared NFD+strip-Mn accent fold also
  // folds Japanese voiced marks, and length>3 drops very short tokens — both
  // pre-existing and consistent, so we assert the shape, not a specific glyph.)
  assert.ok(roleTokens('エンジニア 東京').length > 0, 'non-Latin no longer collapses to []');
  assert.deepEqual(roleTokens('ＢＡＣＫＥＮＤ Ｅｎｇｉｎｅｅｒ'), roleTokens('Backend Engineer'));
  // Two DISTINCT non-Latin roles must not be forced to match (was: []∩[]=match-risk).
  assert.equal(roleFuzzyMatch('エンジニア 東京', 'デザイナー 大阪'), false);
  // A genuine full-width repost of a title now matches its half-width twin.
  assert.equal(roleFuzzyMatch('ＳＥＮＩＯＲ Ｂａｃｋｅｎｄ Ｅｎｇｉｎｅｅｒ', 'Senior Backend Engineer'), true);
  // ASCII titles are byte-for-byte unaffected by the Unicode strip.
  assert.deepEqual(roleTokens('Staff Data Engineer'), roleTokens('Staff Data Engineer'));
});

test('detectReposts #2569: company key folds width/punctuation/spacing variants', () => {
  // "Acme, Inc." and "Acme Inc" are the SAME employer — under the old plain
  // lowercase key they landed in different groups and a genuine repost went
  // undetected. The Unicode key ("acmeinc") now clusters them.
  const rows = parseScanHistory([
    '2026-06-01\tlinkedin\ta\tAcme, Inc.\tData Engineer\thttps://x.com/1',
    '2026-06-10\tlinkedin\tb\tAcme Inc\tData Engineer\thttps://x.com/2',
  ].join('\n'));
  assert.equal(detectReposts(rows, 90).length, 1, 'punctuation/space variants cluster');

  // …but two DISTINCT non-Latin employers stay separate (no empty-key collapse).
  const distinct = parseScanHistory([
    '2026-06-01\thh\tc\tТинькофф\tАналитик\thttps://y.com/1',
    '2026-06-05\thh\td\tЯндекс\tАналитик\thttps://y.com/2',
  ].join('\n'));
  assert.equal(detectReposts(distinct, 90).length, 0, 'different non-Latin companies never merge');
});

test('role-matcher #1933: MTS prefix stripped so titles match on their suffix', () => {
  // The "Member of Technical Staff" boilerplate prefix is stripped, so two
  // MTS titles are matched on their suffix, not the shared boilerplate.
  assert.equal(
    roleFuzzyMatch(
      'Member of Technical Staff, Backend Platform',
      'Member of Technical Staff, Backend Platform',
    ),
    true,
  );
  // Different suffixes → different openings despite the identical prefix.
  assert.equal(
    roleFuzzyMatch(
      'Member of Technical Staff, Connector Platform',
      'Member of Technical Staff, Backend Platform',
    ),
    false,
  );
  // "member"/"technical" keep their normal discriminating role elsewhere:
  // the prefix is stripped only as the literal MTS phrase.
  assert.equal(roleTokens('Member of Technical Staff, Backend Platform').includes('member'), false);
  assert.equal(roleTokens('Technical Program Manager').includes('technical'), true);
});

test('role-matcher #2164: "product" is a baseline token — PM siblings stay distinct', () => {
  // "Product Manager - Marketplace" vs "Product Manager - AI": "ai" is dropped
  // by the tokenizer, leaving only [product, manager]. With "product" a
  // baseline token, the overlap is baseline-only → not the same opening.
  assert.equal(
    roleFuzzyMatch('Product Manager - Marketplace', 'Product Manager - AI'),
    false,
  );
});

test('role-matcher #2009: accent fold — "Sênior" leaves no phantom token', () => {
  // NFD accent folding keeps the accented spelling in the ASCII vocabulary:
  // "Sênior" folds to "senior" (a stopword) rather than splitting into
  // ["s", "nior"] and leaking a phantom "nior" token.
  assert.equal(roleTokens('Sênior Backend Engineer').includes('nior'), false);
  assert.equal(roleTokens('Sênior Backend Engineer').includes('backend'), true);
  // Folded, an accented repost still matches its plain-ASCII twin.
  assert.equal(roleFuzzyMatch('Sênior Data Engineer', 'Senior Data Engineer'), true);
});

test('role-matcher #2009: a lone sub-baseline qualifier is a disagreement', () => {
  assert.ok(SUB_BASELINE_SENIORITY.has('associate'));
  // "Associate X" and a bare "X" at one company are two real openings.
  assert.equal(
    roleFuzzyMatch('Associate Product Manager, Team', 'Product Manager, Team'),
    false,
  );
  // A lone above-baseline qualifier (senior) is NOT a disagreement — the same
  // opening is routinely reposted with/without it.
  assert.equal(
    roleFuzzyMatch('Senior Data Engineer, Analytics', 'Data Engineer, Analytics'),
    true,
  );
});

test('parseScanHistory: web-ui TSV → rows, drops bad date / bad url', () => {
  const rows = parseScanHistory(TSV);
  // 5 good rows (2× sre-1, sre-2, eng-mgr, sre-3); 2 bad dropped
  assert.equal(rows.length, 5);
  assert.ok(rows.every((r) => /^https?:\/\//.test(r.url) && r.date instanceof Date));
  assert.equal(rows[0].company, 'Acme');
  assert.equal(rows[0].source, 'greenhouse');
});

test('detectReposts: genuine repost flagged; same-url & distinct-role & out-of-window excluded', () => {
  const clusters = detectReposts(parseScanHistory(TSV), DEFAULT_WINDOW_DAYS);
  const sre = clusters.filter((c) => /Site Reliability/.test(c.role));
  assert.equal(sre.length, 1, 'one SRE repost cluster');
  assert.equal(sre[0].company, 'Acme');
  assert.equal(sre[0].repostCount, 2, 'sre-1 + sre-2 (sre-1 dup collapses; sre-3 out of window)');
  const urls = sre[0].appearances.map((a) => a.url);
  assert.equal(new Set(urls).size, urls.length, 'no duplicate urls within a cluster');
  assert.ok(urls.every((u) => u !== 'https://acme.com/jobs/sre-3'), 'outside-window url excluded');
  // distinct Engineering Manager role never clusters
  assert.equal(clusters.filter((c) => /Engineering Manager/.test(c.role)).length, 0);
});

test('detectReposts: empty / single-row inputs return no clusters (no crash)', () => {
  assert.deepEqual(detectReposts([]), []);
  assert.deepEqual(detectReposts(parseScanHistory('2026-01-01\tx\tid\tAcme\tRole\thttps://a.com/1')), []);
  assert.deepEqual(detectReposts(null), []);
});

test('detectReposts: window override narrows the cluster', () => {
  // Clean 2-sighting case: same role, two distinct urls 50 days apart.
  const tsv = [
    '2026-01-10\tgreenhouse\ta\tGlobex\tBackend Platform Engineer\thttps://globex.com/jobs/be-1',
    '2026-03-01\tgreenhouse\tb\tGlobex\tBackend Platform Engineer\thttps://globex.com/jobs/be-2',
  ].join('\n');
  const rows = parseScanHistory(tsv);
  assert.equal(detectReposts(rows, 90).length, 1, 'flagged within a 90-day window');
  assert.equal(detectReposts(rows, 30).length, 0, '50-day span excluded at window=30');
});

test('detectRepostsFromFile: absent path returns [] (no throw)', () => {
  assert.deepEqual(detectRepostsFromFile('/nonexistent/scan-history.tsv'), []);
});

// CAR-186 (upstream #6165 + #6190): a repost is the SAME SOURCE re-listing the
// role. scan-history.tsv mixes the employer's ATS, job boards and aggregators,
// and one live opening is routinely picked up by two of them on different days
// — grouped across sources that reads as a repost even though the opening was
// listed once and never changed.
test('detectReposts CAR-186: linkedin + the company greenhouse is a duplicate, not a repost', () => {
  const rows = parseScanHistory([
    '2026-01-10\tlinkedin\ta\tAcme\tData Engineer\thttps://www.linkedin.com/jobs/view/de-1',
    '2026-01-14\tgreenhouse\tb\tAcme\tData Engineer\thttps://boards.greenhouse.io/acme/jobs/de-1',
  ].join('\n'));
  assert.equal(detectReposts(rows, 90).length, 0, 'cross-source sighting is not a repost');

  // Rows without a source column (plain objects) key on the URL host too.
  const plain = [
    { date: new Date('2026-01-10T00:00:00Z'), dateStr: '2026-01-10', url: 'https://www.linkedin.com/jobs/view/2', title: 'Data Engineer', company: 'Acme' },
    { date: new Date('2026-01-14T00:00:00Z'), dateStr: '2026-01-14', url: 'https://boards.greenhouse.io/acme/jobs/2', title: 'Data Engineer', company: 'Acme' },
  ];
  assert.equal(detectReposts(plain, 90).length, 0, 'no source column → URL host identity');
});

test('detectReposts CAR-186: regional + www LinkedIn are one site — re-listing is a repost', () => {
  const rows = parseScanHistory([
    '2026-01-10\tlinkedin\ta\tAcme\tData Engineer\thttps://de.linkedin.com/jobs/view/1',
    '2026-01-20\tlinkedin\tb\tAcme\tData Engineer\thttps://www.linkedin.com/jobs/view/2',
  ].join('\n'));
  const clusters = detectReposts(rows, 90);
  assert.equal(clusters.length, 1, 'one LinkedIn site, two URLs → repost');
  assert.equal(clusters[0].repostCount, 2);
});

test('detectReposts CAR-186: the source split keeps same-source reposts detectable', () => {
  // The exact CAR-186 scenario: linkedin, greenhouse, linkedin again. The
  // greenhouse sighting must not join the cluster — and must not hide the
  // genuine LinkedIn re-listing either.
  const rows = parseScanHistory([
    '2026-01-10\tlinkedin\ta\tAcme\tData Engineer\thttps://www.linkedin.com/jobs/view/1',
    '2026-01-14\tgreenhouse\tb\tAcme\tData Engineer\thttps://boards.greenhouse.io/acme/jobs/1',
    '2026-01-20\tlinkedin\tc\tAcme\tData Engineer\thttps://www.linkedin.com/jobs/view/2',
  ].join('\n'));
  const clusters = detectReposts(rows, 90);
  assert.equal(clusters.length, 1, 'the two LinkedIn sightings still repost');
  assert.equal(clusters[0].repostCount, 2);
  assert.ok(clusters[0].appearances.every((a) => a.url.includes('linkedin.com')), 'greenhouse sighting excluded');
});

test('sourceHost CAR-186: a two-letter subdomain folds only on known regional sites', () => {
  assert.notEqual(
    sourceHost('https://ca.example.com/jobs/1'),
    sourceHost('https://www.example.com/jobs/1'),
    'unknown site: the regional prefix stays its own source',
  );
  assert.equal(
    sourceHost('https://de.linkedin.com/jobs/view/1'),
    sourceHost('https://www.linkedin.com/jobs/view/2'),
    'LinkedIn regional subdomains are one site',
  );
  assert.equal(
    sourceHost('https://www.indeed.com/viewjob?jk=1'),
    sourceHost('https://de.indeed.com/viewjob?jk=2'),
    'Indeed regional subdomains are one site',
  );
  assert.equal(sourceHost('https://de.linkedin.com/jobs/view/1'), 'linkedin.com');
});

test('sourceHost CAR-186: Greenhouse host aliases fold to one source', () => {
  assert.equal(sourceHost('https://boards.greenhouse.io/acme/jobs/1'), 'greenhouse.io');
  assert.equal(sourceHost('https://job-boards.greenhouse.io/acme/jobs/2'), 'greenhouse.io');
  assert.equal(sourceHost('https://job-boards.eu.greenhouse.io/acme/jobs/3'), 'greenhouse.io');
  assert.equal(sourceHost('https://greenhouse.io/acme'), 'greenhouse.io');
  assert.equal(sourceHost('https://boards.eu.greenhouse.io/acme/jobs/4'), 'boards.eu.greenhouse.io', 'only the pinned aliases fold');

  // …and folding makes a role seen across the aliases one repost cluster.
  const rows = parseScanHistory([
    '2026-01-10\tgreenhouse\ta\tAcme\tData Engineer\thttps://boards.greenhouse.io/acme/jobs/1',
    '2026-01-15\tgreenhouse\tb\tAcme\tData Engineer\thttps://job-boards.greenhouse.io/acme/jobs/2',
    '2026-01-20\tgreenhouse\tc\tAcme\tData Engineer\thttps://job-boards.eu.greenhouse.io/acme/jobs/3',
  ].join('\n'));
  const clusters = detectReposts(rows, 90);
  assert.equal(clusters.length, 1, 'Greenhouse aliases are one board');
  assert.equal(clusters[0].repostCount, 3);
});

test('sourceHost CAR-186: a trailing-dot host is the same site; unparseable stays raw', () => {
  assert.equal(sourceHost('https://linkedin.com./jobs/1'), sourceHost('https://www.linkedin.com/jobs/2'));
  assert.equal(sourceHost('https://boards.greenhouse.io./acme/jobs/1'), 'greenhouse.io');
  assert.equal(sourceHost('not a url'), 'not a url', 'unparseable keeps the raw string');
});

// Parent #7941 — a scan-history file written with CRLF line endings (a Windows
// edit, a sync tool) must read as rows, not as rows with a trailing carriage
// return riding on the last cell.
test('parseScanHistory: CRLF rows are read without trailing carriage returns (#7941)', () => {
  const rows = parseScanHistory([
    '2026-01-10\tgreenhouse\ta\tAcme\tData Engineer\thttps://boards.greenhouse.io/acme/jobs/1',
    '2026-01-15\tgreenhouse\tb\tAcme\tData Engineer\thttps://boards.greenhouse.io/acme/jobs/2',
  ].join('\r\n') + '\r\n');
  assert.equal(rows.length, 2, 'both CRLF rows parse');
  for (const r of rows) {
    assert.doesNotMatch(r.url, /\r$/, `the url cell carries no CR — got: ${JSON.stringify(r.url)}`);
    assert.doesNotMatch(r.company, /\r$/);
    assert.doesNotMatch(r.title, /\r$/);
    assert.doesNotMatch(String(r.dateStr), /\r$/);
    assert.doesNotMatch(r.source, /\r$/);
  }
  // The cluster still forms: a CRLF file is not a set of one-row strangers.
  const clusters = detectReposts(rows, 90);
  assert.equal(clusters.length, 1);
  assert.equal(clusters[0].repostCount, 2);
});

test('parseScanHistory: CRLF web-ui rows (url in the last read cell) stay clean too', () => {
  const rows = parseScanHistory(
    '2026-01-10\tgreenhouse\ta\tAcme\tData Engineer\thttps://boards.greenhouse.io/acme/jobs/1\t\r\n'
    + '2026-01-11\tgreenhouse\tb\tAcme\tData Engineer\thttps://boards.greenhouse.io/acme/jobs/2\t2026-06-01\r\n',
  );
  assert.equal(rows.length, 2);
  assert.doesNotMatch(rows[0].url, /\r$/, 'a 7-cell row closing on an empty cell reads clean');
  assert.doesNotMatch(rows[1].url, /\r$/, 'the url cell never carries the row terminator');
// ============================================================================
});

// CAR-289 (parent 2026-08-21 span floor + #2703 aggregator skip, P-R1 drift):
// the two constraints that separate a repost from a CONCURRENT opening and
// from a multi-employer board. Row shape mirrors parseScanHistory's output.
// ============================================================================
const row289 = (url, dateStr, overrides = {}) => ({
  url,
  date: new Date(`${dateStr}T00:00:00Z`),
  dateStr,
  title: 'Data Engineer',
  company: 'Acme',
  source: 'greenhouse',
  ...overrides,
});

test('detectReposts CAR-289: MIN_REPOST_SPAN_DAYS exports the parent default of 1 day', () => {
  assert.equal(MIN_REPOST_SPAN_DAYS, 1);
});

test('detectReposts CAR-289: same-day different URLs are concurrent openings, not a repost', () => {
  // first_seen is a SCANNER observation date, not the posting date: a whole
  // company is swept at once, so two URLs sharing a first_seen date were
  // listed side by side in one sweep — the signature of parallel openings,
  // the exact opposite of a repost, which requires the role to reappear
  // LATER. A zero-day span carries no evidence of re-listing at all.
  const rows = [row289('https://x.com/1', '2026-01-01'), row289('https://x.com/2', '2026-01-01')];
  assert.equal(detectReposts(rows, 90).length, 0, 'same-day sweep -> not flagged');
});

test('detectReposts CAR-289: one day apart is the smallest real signal and still flags', () => {
  // The floor reads as "a zero span is not evidence", not "close sightings
  // are suspicious": scans run on an irregular cadence, so a genuine repost
  // caught on two consecutive scan days spans exactly 1 and must survive.
  const rows = [row289('https://x.com/1', '2026-01-01'), row289('https://x.com/2', '2026-01-02')];
  assert.equal(detectReposts(rows, 90).length, 1, '1-day span clears the default floor');
});

test('detectReposts CAR-289: window=0 admits same-day clusters only — the default floor rejects them', () => {
  const rows = [row289('https://x.com/1', '2026-01-01'), row289('https://x.com/2', '2026-01-01')];
  assert.equal(detectReposts(rows, 0).length, 0, 'the two bounds have no overlap: window 0 + floor 1 flags nothing');
  assert.equal(detectReposts(rows, 0, 0).length, 1, 'with the floor lowered to 0 the pair is flagged — proving the floor was the bound');
});

test('detectReposts CAR-289: a custom minSpan raises the floor', () => {
  const rows = [row289('https://x.com/1', '2026-01-01'), row289('https://x.com/2', '2026-01-04')];
  assert.equal(detectReposts(rows, 90).length, 1, 'a 3-day span clears the default 1-day floor');
  assert.equal(detectReposts(rows, 90, 7).length, 0, 'but not a 7-day floor');
});

test('detectReposts CAR-289: a same-day third sighting joins the real cluster rather than suppressing it', () => {
  // The floor applies to the DEDUPED cluster's overall first→last span, not
  // to each consecutive pair — otherwise a same-day sighting could drag a
  // real repost pair's span down to 0 and hide it.
  const rows = [
    row289('https://x.com/1', '2026-01-08'),
    row289('https://x.com/2', '2026-02-11'),
    row289('https://x.com/3', '2026-02-11'),
  ];
  const clusters = detectReposts(rows, 90);
  assert.equal(clusters.length, 1, 'one cluster');
  assert.equal(clusters[0].repostCount, 3, 'all three sightings are appearances');
  assert.equal(clusters[0].daysSpan, 34, 'the span is the real 34 days, not the 0-day tail');
});

test('detectReposts CAR-289: a company marked aggregator is skipped, keyed — not globally', () => {
  // #2703: an identical title on a multi-employer board is a different
  // employer's job — the one case where same-company + same-title does not
  // mean the same opening. The skip is keyed per company; omitting or
  // emptying the set changes nothing (pre-#2703 behaviour for existing
  // callers).
  const genuine = [row289('https://x.com/1', '2026-01-08'), row289('https://x.com/2', '2026-02-11')];
  assert.equal(detectReposts(genuine, 90, MIN_REPOST_SPAN_DAYS, new Set(['acme'])).length, 0, 'the marked company produces no clusters');
  assert.equal(detectReposts(genuine, 90, MIN_REPOST_SPAN_DAYS, new Set(['someoneelse'])).length, 1, 'a DIFFERENT company in the set leaves this one detected');
  assert.equal(detectReposts(genuine, 90, MIN_REPOST_SPAN_DAYS, new Set()).length, 1, 'an empty set changes nothing');
  assert.equal(detectReposts(genuine, 90, MIN_REPOST_SPAN_DAYS, null).length, 1, 'a null set changes nothing');
  assert.equal(detectReposts(genuine, 90, MIN_REPOST_SPAN_DAYS, undefined).length, 1, 'an omitted set changes nothing (existing callers unaffected)');
  // A Map works like a Set — the parent's loader returns a Map.
  assert.equal(detectReposts(genuine, 90, MIN_REPOST_SPAN_DAYS, new Map([['acme', 'Acme']])).length, 0, 'a Map of keys is a valid lookup');
});

test('detectReposts CAR-289: aggregator keys must live in the row company-key space', () => {
  // The key space must match what rows are keyed by (normalizeTextKey), or
  // the Set silently never matches — a skip that quietly does nothing is
  // worse than no skip at all.
  const rows = [
    row289('https://x.com/1', '2026-01-08', { company: 'Acme Inc.' }),
    row289('https://x.com/2', '2026-02-11', { company: 'ACME, INC' }),
  ];
  const key = normalizeTextKey('Acme Inc.');
  assert.equal(key, normalizeTextKey('ACME, INC'), 'name variants share one normalized key');
  assert.equal(detectReposts(rows, 90, MIN_REPOST_SPAN_DAYS, new Set([key])).length, 0, 'the skip matches the normalized row key');
});
