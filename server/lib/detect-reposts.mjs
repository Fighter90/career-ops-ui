// @ts-check
/**
 * detect-reposts.mjs — repost / ghost-posting detector.
 *
 * Operates on the web-ui scan-history.tsv format. Groups scan-history rows by company,
 * fuzzy-matches role titles via roleFuzzyMatch, and flags any company+role that
 * appears 2+ times with DIFFERENT URLs inside a rolling window (default 90d)
 * FROM THE SAME SOURCE (see sourceHost): one live opening picked up by the
 * employer's ATS and a job board on different days is a duplicate, not a
 * re-listing. Such clusters are almost certainly the same opening being
 * re-listed by the employer — a signal of stale pipelines / ghost postings.
 *
 * Since CAR-289 a cluster must also SPAN at least MIN_REPOST_SPAN_DAYS (1):
 * `first_seen` is a scanner observation date, so a whole company is swept at
 * once and two URLs sharing a first_seen date are concurrent openings — the
 * opposite of a re-listing. Companies passed in as aggregator keys (a
 * multi-employer board under one name) are skipped entirely, because an
 * identical title there is a different employer's job.
 *
 * web-ui scan-history.tsv columns (written by en-scanner.mjs / ru-scanner.mjs):
 *   date \t source \t id \t company \t title \t url
 * (No status column — web-ui only ever writes fresh "added" rows.)
 * A file shared with the parent CLI also carries ITS rows, URL first:
 *   url \t first_seen \t portal \t title \t company \t status …
 * Those are read too (by their leading URL cell); a parent row whose status is
 * not `added` (skipped_location, skipped_expired, …) never surfaced to the
 * user, so it is not an appearance.
 *
 * Pure logic + a thin file reader; consumed by GET /api/scan/reposts.
 */
import { readFileSync, existsSync } from 'node:fs';
import { roleFuzzyMatch, roleTokens, BASELINE_TOKENS } from './role-matcher.mjs';
import { normalizeTextKey } from './text-key.mjs';
import { normalizeUrl } from './url-key.mjs';

export const DEFAULT_WINDOW_DAYS = 90;

// Smallest first_seen span a cluster may have and still count as a repost
// (CAR-289, parent 2026-08-21). `first_seen` is when the SCANNER first saw a
// URL, not when the employer posted it: a whole company is swept at once, so
// two URLs sharing a first_seen date were listed CONCURRENTLY — that is the
// signature of parallel openings, and the exact opposite of a repost, which
// requires the role to reappear LATER. A cluster whose members all come from
// one sweep therefore spans 0 days and cannot be evidence of reposting at
// all. 1, not a larger figure: scans run on an irregular cadence, so a
// genuine repost caught on two consecutive scan days spans exactly 1 and must
// survive. The load-bearing part is that 0 is excluded.
export const MIN_REPOST_SPAN_DAYS = 1;

// Set or Map — both answer .has(key), and every caller only asks that. Keeps
// a hand-built Set working in tests while a loader returns a Map (the
// parent's aggregator config loader does exactly that).
export function isKeyLookup(value) {
  return value instanceof Set || value instanceof Map;
}

function parseDate(dateStr) {
  const iso = String(dateStr || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const date = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== iso) return null;
  return date;
}

function daysBetween(d1, d2) {
  return Math.round((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24));
}

/**
 * Parse the web-ui scan-history.tsv into rows the detector can group.
 * Columns: date, source, id, company, title, url. Rows missing a valid date,
 * company, title, or http(s) url are skipped.
 * @param {string} content
 * @returns {Array<{url:string,date:Date,dateStr:string,source:string,company:string,title:string}>}
 */
export function parseScanHistory(content) {
  if (typeof content !== 'string') return [];
  const rows = [];
  // #7941 — CRLF line endings never ride into a cell as a trailing `\r`.
  for (const line of content.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const cols = line.split('\t');
    if (cols.length < 5) continue;
    let dateStr, source, company, title, url;
    if (/^https?:\/\//i.test(cols[0].trim())) {
      // Parent format — url, first_seen, portal, title, company, status.
      const status = String(cols[5] ?? '').trim();
      if (status && status !== 'added') continue;
      [url, dateStr, source = '', title = '', company = ''] = cols;
    } else {
      if (cols.length < 6) continue;
      [dateStr, source = '', , company = '', title = '', url = ''] = cols;
    }
    const date = parseDate(dateStr);
    const u = String(url || '').trim();
    if (!date || !/^https?:\/\//i.test(u)) continue;
    rows.push({
      url: u,
      date,
      dateStr: String(dateStr).trim(),
      source: String(source).trim(),
      company: String(company).trim(),
      title: String(title).trim(),
    });
  }
  return rows;
}

/**
 * Detect repost clusters across a list of scan-history rows.
 *
 * Two constraints separate a repost from look-alikes (CAR-289, parent
 * 2026-08-21/#2703):
 *   - `minSpan` — the cluster's deduped first→last span must be at least this
 *     many days. Two URLs first seen on the same date were listed side by
 *     side in one sweep — parallel openings, not a re-listing.
 *   - `aggregators` — an optional Set/Map of company keys whose boards carry
 *     many employers' postings under one name. An identical title there is a
 *     different employer's job, so those companies are skipped entirely.
 *     Keys must be in the SAME space the company keys use (normalizeTextKey).
 *     Both parameters are optional: an omitted `aggregators` skips nothing
 *     (the pre-#2703 behaviour), while an omitted `minSpan` means the parent's
 *     1-day floor — which IS the behaviour change existing callers receive:
 *     a same-sweep pair no longer reads as a repost.
 *
 * @param {Array} rows
 * @param {number} [windowDays]
 * @param {number} [minSpan]
 * @param {Set<string>|Map<string, unknown>} [aggregators]
 * @returns {Array<{company,role,repostCount,firstSeen,lastSeen,daysSpan,appearances}>}
 */
export function detectReposts(rows, windowDays = DEFAULT_WINDOW_DAYS, minSpan = MIN_REPOST_SPAN_DAYS, aggregators = null) {
  if (!Array.isArray(rows)) return [];
  const valid = rows
    .filter((r) =>
      r && typeof r === 'object'
      && typeof r.url === 'string' && r.url.trim()
      && r.date instanceof Date && !Number.isNaN(r.date.getTime())
      && typeof r.company === 'string' && r.company.trim()
      && typeof r.title === 'string' && r.title.trim())
    .map((r) => ({ ...r, url: r.url.trim(), company: r.company.trim(), title: r.title.trim() }));
  if (valid.length < 2) return [];

  const byCompany = new Map();
  for (const row of valid) {
    // Unicode-aware key (#2569): folds width/punctuation/spacing so "Acme, Inc."
    // and "Acme Inc" cluster, and non-Latin employers («Тинькофф», 「サイボウズ」)
    // key to themselves instead of collapsing under an ASCII strip.
    const key = normalizeTextKey(row.company) || row.company.toLowerCase();
    if (!byCompany.has(key)) byCompany.set(key, []);
    byCompany.get(key).push(row);
  }

  // The aggregator skip is keyed on the same company keys above and passed in
  // rather than read from disk here, so this stays a pure function of its
  // arguments — which is what lets the tests drive it.
  const skip = isKeyLookup(aggregators) ? aggregators : null;

  const clusters = [];
  for (const [key, groupRows] of byCompany) {
    if (groupRows.length < 2) continue;
    if (skip && skip.has(key)) continue;
    clusters.push(...detectRepostsInGroup(groupRows, windowDays, minSpan));
  }
  return clusters.sort((a, b) => (a.lastSeen < b.lastSeen ? 1 : -1));
}

// The site a posting URL belongs to — the same-source constraint of the
// header. Hostname, lowercased, without `www.`. A two-letter regional prefix
// is folded only on sites known to serve one board under per-country
// subdomains (`de.linkedin.com` and `www.linkedin.com` are one site), so two
// unrelated tenants such as `ca.example.com` and `www.example.com` stay
// apart. Greenhouse serves the same board under several hosts, so they fold
// to one. Unparseable URLs keep the raw string, so they never merge with
// anything but themselves.
const REGIONAL_SUBDOMAIN_SITES = new Set(['linkedin.com', 'indeed.com']);
const GREENHOUSE_HOSTS = new Set([
  'boards.greenhouse.io',
  'job-boards.greenhouse.io',
  'job-boards.eu.greenhouse.io',
  'greenhouse.io',
]);

export function sourceHost(url) {
  let host;
  try {
    host = new URL(url).hostname.toLowerCase().replace(/\.$/, '');
  } catch {
    return String(url);
  }
  if (GREENHOUSE_HOSTS.has(host)) return 'greenhouse.io';
  const labels = host.split('.');
  if (labels.length > 2 && labels[0] === 'www') labels.shift();
  else if (labels.length > 2 && /^[a-z]{2}$/.test(labels[0]) && REGIONAL_SUBDOMAIN_SITES.has(labels.slice(1).join('.'))) labels.shift();
  return labels.join('.');
}

// Cluster rows in a single company group: group by title (exact or fuzzy),
// split every title group by SOURCE HOST (a repost is the same site listing
// the role again under a new URL — scan-history.tsv mixes the employer's ATS,
// job boards and aggregators, and one live opening is routinely picked up by
// two of them on different days, which grouped across sources reads as a
// repost), then a window over dates cuts sub-clusters spanning at most
// windowDays. The sub-clusters are DISJOINT: a row that closed one cluster
// does not seed the next with its predecessors, or the same sightings were
// reported twice.
function detectRepostsInGroup(rows, windowDays, minSpan = MIN_REPOST_SPAN_DAYS) {
  const titleGroups = groupRowsByTitle(rows);

  const results = [];
  for (const group of titleGroups) {
    if (group.length < 2) continue;
    // Insertion order of the Map keeps first-appearance order, so the output
    // ordering is unchanged from a single window walk over the whole group.
    const bySource = new Map();
    for (const row of group) {
      const host = sourceHost(row.url);
      if (!bySource.has(host)) bySource.set(host, []);
      bySource.get(host).push(row);
    }
    for (const sameSource of bySource.values()) {
      if (sameSource.length < 2) continue;
      results.push(...windowCluster(sameSource, windowDays, minSpan));
    }
  }
  return results;
}

// Window-clusters one same-company, same-title, same-source group. The
// sub-clusters are DISJOINT: a row that closed one cluster does not seed the
// next with its predecessors, or the same sightings were reported twice.
function windowCluster(rows, windowDays, minSpan = MIN_REPOST_SPAN_DAYS) {
  const sorted = [...rows].sort((a, b) => (a.date < b.date ? -1 : 1));
  const results = [];
  let cluster = [];
  for (const row of sorted) {
    if (cluster.length === 0) { cluster = [row]; continue; }
    const span = daysBetween(cluster[0].date, row.date);
    if (span <= windowDays) {
      cluster.push(row);
    } else {
      if (cluster.length >= 2) {
        const built = buildRepostCluster(cluster, windowDays, minSpan);
        if (built) results.push(built);
      }
      cluster = [row];
    }
  }
  if (cluster.length >= 2) {
    const built = buildRepostCluster(cluster, windowDays, minSpan);
    if (built) results.push(built);
  }
  return results;
}

// Group one company's rows into title groups: a seed row plus every other row
// whose title matches it (exact, case-insensitively, or via roleFuzzyMatch) —
// the SAME groups a nested loop over roleFuzzyMatch would build, without the
// quadratic cost. scan-history.tsv is append-only (one row per scanned
// posting), so a large employer accumulates thousands of DISTINCT titles;
// nothing collapses, every pair pays a full roleFuzzyMatch (which re-tokenizes
// both strings), and the naive loop goes quadratic with an expensive constant.
//
// Two structures replace the nested loop without changing what it computes:
//   1. Rows are bucketed by their lowercased title in one pass. Every row in a
//      bucket matches every other by the exact-title arm, so a bucket is atomic
//      (a seed takes the whole bucket or none). Exact reposts — the vast
//      majority of real ones — collapse in O(N) with no fuzzy calls, and
//      toLowerCase() runs once per row instead of once per comparison.
//   2. Fuzzy matching then runs over DISTINCT buckets only, gated by an inverted
//      index over non-baseline tokens. roleFuzzyMatch can only return true for
//      two non-identical titles when their deduped token sets share ≥2 tokens
//      (≥1 of them non-baseline) and their Jaccard ratio is ≥ 0.6 — all
//      necessary conditions, checked exactly here, so any bucket pair the gate
//      drops is one roleFuzzyMatch would have rejected anyway. The gate filters
//      CALLS, never verdicts: every surviving pair is still decided by
//      roleFuzzyMatch itself.
//
// Ordering is preserved exactly (it is load-bearing downstream — the date sort
// returns 1 for equal dates, so same-date rows keep input order only if the
// group arrives in input order). Groups are emitted in seed order and their
// rows re-sorted by original array position, which is what the nested loop
// produced: the seed is always the first not-yet-used row and the inner loop
// appended the rest in array order.
//
// Exported so a differential test can prove it groups identically to the naive
// O(N²) nested loop it replaced.
export function groupRowsByTitle(rows) {
  // Pass 1 — bucket by lowercased title, remembering each row's original index.
  const buckets = [];
  const bucketOfKey = new Map();
  for (let i = 0; i < rows.length; i++) {
    const key = rows[i].title.toLowerCase();
    let idx = bucketOfKey.get(key);
    if (idx === undefined) {
      idx = buckets.length;
      bucketOfKey.set(key, idx);
      // The representative title is the FIRST row's raw title — the row the
      // nested loop would have seeded with. Others in the bucket differ only in
      // case, and roleFuzzyMatch decides on lowercased text, so it cannot
      // change a verdict.
      buckets.push({ title: rows[i].title, rowIdx: [], tokens: null, tokenSet: null });
    }
    buckets[idx].rowIdx.push(i);
  }

  // One distinct title → the loop would have made a single group of everything.
  if (buckets.length === 1) return [buckets[0].rowIdx.map((i) => rows[i])];

  // Pass 2 — tokenize each distinct title once, then index DISCRIMINATING
  // (non-baseline) token → buckets. Baseline words (engineer, platform, …)
  // appear in most titles at a company; indexing them builds one enormous
  // posting list that has to be walked for every seed and can never, on its
  // own, justify a match.
  const postings = new Map();
  for (let b = 0; b < buckets.length; b++) {
    const tokens = [...new Set(roleTokens(buckets[b].title))];
    buckets[b].tokens = tokens;
    buckets[b].tokenSet = new Set(tokens);
    for (const token of tokens) {
      if (BASELINE_TOKENS.has(token)) continue;
      let list = postings.get(token);
      if (!list) { list = []; postings.set(token, list); }
      list.push(b);
    }
  }

  // Pass 3 — seed buckets in first-appearance order, gathering matches.
  const used = new Uint8Array(buckets.length);
  const seen = new Uint8Array(buckets.length);
  const candidates = [];
  const groups = [];

  for (let seed = 0; seed < buckets.length; seed++) {
    if (used[seed]) continue;
    used[seed] = 1;
    const members = [seed];
    const seedTokens = buckets[seed].tokens;

    // Collect every bucket sharing a discriminating token with the seed. One
    // sharing none cannot match — roleFuzzyMatch requires a non-baseline word
    // in the overlap, so it would return false without ever being asked.
    for (const token of seedTokens) {
      const list = postings.get(token);
      if (!list) continue;
      for (const b of list) {
        if (b === seed || used[b] || seen[b]) continue;
        seen[b] = 1;
        candidates.push(b);
      }
    }

    // Ascending bucket order keeps the candidate walk deterministic run to run.
    // It cannot change the outcome — each candidate is tested against the seed
    // alone.
    candidates.sort((a, b) => a - b);
    for (const b of candidates) {
      seen[b] = 0;
      // Exact overlap over deduped token sets, then the exact Jaccard ratio
      // |A∩B| / |A∪B| with |A∪B| = |A| + |B| − |A∩B|. Both are the same numbers
      // roleFuzzyMatch computes; failing either is a verdict it would reach.
      const candSet = buckets[b].tokenSet;
      let overlap = 0;
      for (const token of seedTokens) if (candSet.has(token)) overlap += 1;
      if (overlap < 2) continue;
      const union = seedTokens.length + buckets[b].tokens.length - overlap;
      if (overlap / union < 0.6) continue;
      if (roleFuzzyMatch(buckets[seed].title, buckets[b].title)) {
        used[b] = 1;
        members.push(b);
      }
    }
    candidates.length = 0;

    if (members.length === 1) {
      groups.push(buckets[seed].rowIdx.map((i) => rows[i]));
      continue;
    }
    // Append one index at a time (not spread): a pathological history can put a
    // very large number of rows into a single bucket, and a spread that wide
    // overflows the argument stack.
    const merged = [];
    for (const b of members) for (const i of buckets[b].rowIdx) merged.push(i);
    merged.sort((a, b) => a - b);
    groups.push(merged.map((i) => rows[i]));
  }

  return groups;
}

// A cluster becomes a repost only when ≥2 DISTINCT urls remain (same url = a
// dedup hit, not a repost) and the first→last span is within windowDays. Rows
// sharing a url collapse to their earliest sighting. "Same url" is the url-key
// form, so a utm_/tracking variant of one posting is not a repost of it.
//
// `minSpan` is the span floor (CAR-289, parent 2026-08-21): a cluster whose
// deduped first→last span is shorter is a single-sweep sighting set —
// concurrent openings, not a re-listing. Applied to the OVERALL span, so a
// same-day sighting joining a real repost pair cannot drag the span down to 0
// and suppress it.
function buildRepostCluster(clusterRows, windowDays, minSpan = MIN_REPOST_SPAN_DAYS) {
  const byUrl = new Map();
  for (const row of clusterRows) {
    const key = normalizeUrl(row.url) || row.url;
    if (!byUrl.has(key) || row.date < byUrl.get(key).date) byUrl.set(key, row);
  }
  const deduped = [...byUrl.values()];
  if (deduped.length < 2) return null;

  const sorted = [...deduped].sort((a, b) => (a.date < b.date ? -1 : 1));
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  const span = daysBetween(first.date, last.date);
  if (span > windowDays) return null;
  if (span < minSpan) return null;

  return {
    company: clusterRows[0].company,
    role: last.title,
    repostCount: sorted.length,
    firstSeen: first.dateStr,
    lastSeen: last.dateStr,
    daysSpan: span,
    appearances: sorted.map((r) => ({ url: r.url, date: r.dateStr, title: r.title, source: r.source })),
  };
}

/**
 * Read + detect from a scan-history.tsv path. Returns [] if the file is absent.
 * @param {string} path
 * @param {number} [windowDays]
 */
export function detectRepostsFromFile(path, windowDays = DEFAULT_WINDOW_DAYS) {
  if (!path || !existsSync(path)) return [];
  return detectReposts(parseScanHistory(readFileSync(path, 'utf8')), windowDays);
}
