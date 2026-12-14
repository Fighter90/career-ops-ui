/**
 * Company type of a tracker row — the filter behind #/tracker «Company type».
 *
 * The vocabulary is the parent's company-database `business_type`
 * (scripts/companies.mjs BUSINESS_TYPES): product, outsourcing,
 * outstaffing, mixed, agency, other, unknown.
 *
 * Sources, first hit wins:
 *   1. data/companies.json — a researched company card (`business_type`),
 *      looked up by the parent's companyKey rules, aliases included;
 *   2. the row's evaluation report — the oferta Block D "Company type" line,
 *      whose finer categories fold into the same vocabulary;
 *   3. 'unknown'.
 *
 * Read-only. Both files are cached by mtime+size so a tracker read re-parses
 * only what changed.
 */
import { openSync, fstatSync, readFileSync, closeSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { PATHS, path as projPath } from './paths.mjs';

export const COMPANY_TYPES = ['product', 'outsourcing', 'outstaffing', 'mixed', 'agency', 'other', 'unknown'];

// Same normalization as the parent's companyKey(): case, accents, punctuation
// and trailing legal forms ignored; a leading Latin form stays ("AG Grid").
const LEGAL_SUFFIXES = new Set(['inc', 'llc', 'ltd', 'limited', 'gmbh', 'ag', 'sa', 'bv', 'plc', 'corp', 'corporation', 'co', 'тов', 'пп', 'ооо']);
const LEGAL_PREFIXES = new Set(['тов', 'пп', 'ооо']);
export function companyKey(name) {
  const tokens = String(name ?? '')
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
  while (tokens.length > 1 && LEGAL_SUFFIXES.has(tokens[tokens.length - 1])) tokens.pop();
  while (tokens.length > 1 && LEGAL_PREFIXES.has(tokens[0])) tokens.shift();
  return tokens.join('-');
}

// Block D categories (modes/oferta.md) → business type. Negated phrases
// ("not an agency") are dropped first; then the EARLIEST match wins.
const PATTERNS = [
  ['unknown', /\bunknown\b|невідом|неизвестн/iu],
  ['outstaffing', /out-?staff|team[- ]extension|staff augmentation|аутстаф/iu],
  ['agency', /recruit|staffing (?:listing|agency|firm)|hiring agency|third-party posting|job[- ]board|aggregator|рекрут|кадров/iu],
  ['mixed', /\bmixed\b|змішан|смешанн/iu],
  ['outsourcing', /out-?sourc|consult|\bagency\b|\bvendor\b|software development services|custom software|service provider|\bit services|dev(?:elopment)? (?:shop|firm|studio|vendor|house)|аутсорс/iu],
  ['other', /government|academic|non-?profit|\bngo\b|open-source community|education community|universit/iu],
  ['product', /\bproducts?\b|big[- ]tech|mature tech|start-?up|enterprise|corporat|\bsmb\b|small business|service business|sole proprietor|фоп|commission|growth-stage|well-funded|vc-backed|venture|\bmature\b|public company|\blisted\b|fintech|saas|in-house|продукт|стартап/iu],
];
const NEGATED = /\b(?:not|no|never)\s+(?:an?\s+|the\s+)?[^—–,;.()|\n]{0,40}|(?<!\p{L})(?:не|ні)\s+[^—–,;.()|\n]{0,40}/giu;

/** Fold one free-form "Company type" passage into the vocabulary; null when nothing matches. */
export function classifyCompanyType(text) {
  const s = String(text ?? '').replace(NEGATED, ' ');
  let best = null;
  let at = Infinity;
  for (const [type, re] of PATTERNS) {
    const m = re.exec(s);
    if (m && m.index < at) { best = type; at = m.index; }
  }
  return best;
}

const LABEL_RE = /company type|тип компан\p{L}*/giu;
const WINDOW = 400;
const MARKUP_ONLY = /^[\s*:|#\-—–]*$/;
const TABLE_RULE = /^\s*\|[\s|:-]+\|\s*$/;

/** The company type a report's Block D states, or null. */
export function reportCompanyType(markdown) {
  const md = String(markdown ?? '');
  LABEL_RE.lastIndex = 0;
  let m;
  while ((m = LABEL_RE.exec(md)) !== null) {
    let rest = md.slice(m.index + m[0].length, m.index + m[0].length + WINDOW);
    // "… company type classification:" introduces the passage; prose that
    // merely mentions the phrase ("based on company type, market…") does not.
    rest = rest.replace(/^\s*(?:classification|estimate|and (?:compensation )?reliability)\b\.?/i, '');
    if (!/^[ \t]*(?:\*|:|\||—|–|-|\n|$)/.test(rest)) continue;
    // Skip a table header row ("| Company type | Confidence | Evidence |").
    rest = rest.replace(/^[^\n]*\|\s*confidence\s*\|[^\n]*\n/i, '\n');
    // The passage is the label's own line; a heading or a bare label takes
    // the first line of content under it instead.
    const lines = rest.split('\n');
    const passage = MARKUP_ONLY.test(lines[0])
      ? lines.slice(1).find((l) => !MARKUP_ONLY.test(l) && !TABLE_RULE.test(l)) || ''
      : lines[0];
    const type = classifyCompanyType(passage);
    if (type) return type;
  }
  return null;
}

// ── cached readers ──────────────────────────────────────────────────────────

function readIfChanged(file, cache, parse) {
  let fd;
  try {
    fd = openSync(file, 'r');
    const st = fstatSync(fd);
    const hit = cache.get(file);
    if (hit && hit.mtimeMs === st.mtimeMs && hit.size === st.size) return hit.value;
    const value = parse(readFileSync(fd, 'utf8'));
    cache.set(file, { mtimeMs: st.mtimeMs, size: st.size, value });
    return value;
  } catch {
    cache.delete(file);
    return null;
  } finally {
    if (fd !== undefined) { try { closeSync(fd); } catch { /* already closed */ } }
  }
}

const dbCache = new Map();
const reportCache = new Map();
const MAX_REPORT_CACHE = 20_000;

/** key → business type from data/companies.json (aliases included); empty when absent. */
function companyIndex() {
  return readIfChanged(projPath('data', 'companies.json'), dbCache, (text) => {
    const idx = new Map();
    let db;
    try { db = JSON.parse(text); } catch { return idx; }
    const companies = db && typeof db.companies === 'object' && db.companies ? db.companies : {};
    for (const [key, card] of Object.entries(companies)) {
      const type = card && typeof card.business_type === 'string' ? card.business_type.trim().toLowerCase() : '';
      if (!COMPANY_TYPES.includes(type) || type === 'unknown') continue;
      const keys = [key, companyKey(card.name), ...(Array.isArray(card.aliases) ? card.aliases.map(companyKey) : [])];
      for (const k of keys) if (k && !idx.has(k)) idx.set(k, type);
    }
    return idx;
  }) || new Map();
}

function reportType(reportPath) {
  if (!reportPath) return null;
  const file = resolve(PATHS.reportsDir, String(reportPath).replace(/^(\.\.\/)*(reports\/)?/, ''));
  if (!file.startsWith(PATHS.reportsDir + sep) || !file.endsWith('.md')) return null;
  if (reportCache.size > MAX_REPORT_CACHE) reportCache.clear();
  return readIfChanged(file, reportCache, reportCompanyType);
}

/** Adds `companyType` to every row (in place) and returns the rows. */
export function annotateCompanyTypes(rows) {
  if (!Array.isArray(rows)) return rows;
  const idx = companyIndex();
  for (const r of rows) {
    if (!r || typeof r !== 'object') continue;
    r.companyType = idx.get(companyKey(r.company)) || reportType(r.reportPath) || 'unknown';
  }
  return rows;
}
