/**
 * v1.33.0 (WS4) — `location_filter` support.
 *
 * `portals.yml` may carry an optional `location_filter` block. web-ui runs its
 * OWN in-process scanners (`en-scanner.mjs` / `ru-scanner.mjs`), so this module
 * implements the `buildLocationFilter` semantics directly and both scanners
 * gain the same behaviour.
 *
 * portals.yml:
 *   location_filter:
 *     allow: ["Remote", "United States", "Atlanta"]
 *     block: ["India", "London", "Germany"]
 *
 * Semantics (verbatim from parent scan.mjs):
 *   - No `location_filter` key            → everything passes.
 *   - Empty/missing location on a job     → pass (don't penalize missing data),
 *                                            unless `strict: true` (see below).
 *   - `block` match                       → reject (takes precedence over allow).
 *   - `allow` empty                       → pass (already cleared block).
 *   - `allow` non-empty                   → must match ≥ 1 keyword.
 *   - `positive` non-empty               → must match ≥ 1 keyword.
 *   - All matches: case-insensitive substring — EXCEPT a two-uppercase-letter
 *     entry ("IN", "DE"): an ISO country code matches case-sensitively as a
 *     whole word against the original-case location (CAR-256, #6616).
 *   - EXCEPT an entry spelled "DC" / "D.C." (any case): it matches EITHER
 *     spelling of Washington, DC as a whole word ("DC", "D.C.", …) instead of
 *     the plain substring, which never matched "D.C." (parent #7296).
 *   - EXCEPT a bare "Washington" entry in `allow` / `always_allow`: it matches
 *     the STATE, so the city of Washington, DC is read out of the location
 *     string first — "Seattle, Washington" passes and "Washington, DC" does
 *     not (parent #7296). `block` / `block_hard` keep matching both.
 *   - EXCEPT an entry prefixed `exact:`: it matches the WHOLE location string
 *     (case/accents/whitespace/trailing punctuation ignored) and never widens
 *     through metro expansion (parent #9168).
 *   - EXCEPT local-language spellings in non-ISO keywords: "Germany" also
 *     matches "Deutschland", "Munich" "München", "remote" "Homeoffice" /
 *     "Télétravail" (parent #8880, location-names.mjs).
 *   - An `always_allow` / `allow` keyword also admits the US metro of a
 *     posting's place ("Round Rock, TX" for "Austin") after both block tiers
 *     (parent #8361, location-normalize.mjs); `exact:` never widens this way.
 */

import { isCountryKeyword } from './sources/_country.mjs';
import { normalizeLocation, USPS_STATES } from './location-normalize.mjs';
import { locationNameVariants, localizedTitleSignalsRemote } from './location-names.mjs';

// ── Keyword prefixes (parity with the parent's title-keywords.mjs) ──
// `title_filter` and `content_filter` both default to case-insensitive
// SUBSTRING matching, which is why a bare negative `intern` also rejects
// "International Product Manager" and a bare `java` rejects everything that
// merely mentions "JavaScript". Flipping that default would be a breaking
// change for every configured install, so the parent made precision opt-in per
// entry. Both filters honour the prefixes (see compileContentKeyword), but only
// the TITLE filter also auto-anchors 2-3 letter acronyms:
//
//   word:intern  → whole word. Rejects "Operations Intern", leaves
//                  "International …" and "Internal …" alone.
//   stem:agent   → must START a word, may continue. Separates "Agentforce"
//                  from "Reagents".
//
// web-ui had neither, so a `word:`-prefixed entry was matched as the literal
// text "word:intern" — which appears in no job title, silently turning that
// filter line into a no-op. A live portals.yml using the prefix therefore
// filtered correctly through the CLI and not at all here.
const WORD_PREFIX = 'word:';
const STEM_PREFIX = 'stem:';

// Unicode-aware word character: \b is ASCII-only and would treat an accented
// letter as a boundary, matching mid-word in non-English titles.
//
// Han, Hiragana, Katakana and Hangul are letters to \p{L}, but those scripts
// glue a Latin acronym straight onto the next word ("AI全栈工程师", "AIエンジニア",
// "AI엔지니어"), so a CJK character next to a keyword is a word EDGE, not a
// continuation (parent title-keywords.mjs parity): `ai` must match them exactly
// as it matches "AI Engineer".
const WORD_CHAR = String.raw`(?:(?![\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}])[\p{L}\p{M}\p{N}_])`;
const anchoredPattern = (body) => new RegExp(`(?<!${WORD_CHAR})${body}(?!${WORD_CHAR})`, 'u');
// Same left boundary, no right one: the keyword must start a word, and the
// word may continue past it.
const stemPattern = (body) => new RegExp(`(?<!${WORD_CHAR})${body}`, 'u');

function escapeForRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Compile a `word:` / `stem:` prefixed keyword, or return null when the entry
 * carries no prefix and should fall through to the default matcher.
 * @param {string} kw already trimmed and lowercased
 * @returns {((lower: string) => boolean) | null}
 */
function compilePrefixedKeyword(kw) {
  for (const [prefix, pattern] of [[WORD_PREFIX, anchoredPattern], [STEM_PREFIX, stemPattern]]) {
    if (!kw.startsWith(prefix)) continue;
    const bare = kw.slice(prefix.length).trim();
    // A bare `word:` is a config typo. Matching NOTHING is the safe reading:
    // as a positive it contributes no match, whereas an empty pattern would
    // match everything and, as a negative, veto an entire scan from one stray
    // colon. Prefer silently dropping one entry over a silent flood.
    if (!bare) return () => false;
    const re = pattern(escapeForRegExp(bare));
    return (lower) => re.test(lower);
  }
  return null;
}

// ── Title filter ────────────────────────────────────────────────────
// v1.76.0 — title-filter matching robustness.
// Two robustness fixes over the old `title.includes(keyword)` approach:
//   1. Short all-letter acronyms (2-3 chars: cfo, coo, sdr, bdr, gsi…) match on
//      WORD BOUNDARIES, so "COO" no longer matches "Coordinator" and "SDR" no
//      longer matches mid-word. Multi-word phrases and keywords with non-letters
//      (".NET", "SAP ", "L&D") keep fast, permissive substring matching.
//   2. Malformed config is normalized away: a null / numeric / empty entry in
//      title_filter.{positive,negative} can no longer crash the scan via
//      k.toLowerCase().

/**
 * Compile a lowercased keyword into a matcher `(lower) => boolean`.
 * @param {string} kw already-lowercased keyword
 */
export function compileKeyword(kw) {
  const prefixed = compilePrefixedKeyword(kw);
  if (prefixed) return prefixed;
  if (/^[a-z]{2,3}$/.test(kw)) {
    // The same Unicode boundary as `word:`, NOT \b: \b is ASCII-only, so a
    // two-letter acronym matched inside an accented word while `word:` did not.
    // One spelling of the rule keeps the two from drifting apart.
    const re = anchoredPattern(escapeForRegExp(kw));
    return (lower) => re.test(lower);
  }
  return (lower) => lower.includes(kw);
}

/**
 * An AND-group: whitespace-delimited ` + ` between terms in a single
 * `title_filter.positive` entry means EVERY term must appear in the title, in
 * any order. `title_filter.positive` is otherwise a
 * hand-maintained list of literal spellings, and real titles vary in word order
 * and separators — an AND-group lets one entry require a conjunction
 * ("staff + platform") without enumerating every ordering. The surrounding
 * whitespace is REQUIRED on purpose: a bare `split('+')` would shatter "c++"
 * and "front+back" into fragments that match almost every title.
 */
const AND_SEPARATOR = /\s+\+\s+/;

/**
 * Compile one already-lowercased `positive` entry. An AND-group (` + `) becomes
 * a matcher that requires EVERY term; anything else is a plain
 * {@link compileKeyword}. Each term keeps its own word-boundary treatment, so a
 * 2–3-letter term still can't hit inside another word.
 * @param {string} kw already-lowercased keyword
 */
export function compilePositiveKeyword(kw) {
  if (!AND_SEPARATOR.test(kw)) return compileKeyword(kw);
  const matchers = kw.split(AND_SEPARATOR).map((t) => t.trim()).filter(Boolean).map(compileKeyword);
  if (matchers.length === 0) return compileKeyword(kw);
  return (lower) => matchers.every((m) => m(lower));
}

/**
 * Normalise a config keyword list: keep string entries only, trimmed, minus the
 * blank ones. A non-array (a bare string, null, a map) yields []. One blank
 * entry is not harmless — "" is a substring of everything, so it would match
 * (block, boost, cooldown) every single row.
 * @param {unknown} arr
 * @returns {string[]}
 */
export function cleanStringList(arr) {
  return (Array.isArray(arr) ? arr : [])
    .filter((k) => typeof k === 'string')
    .map((k) => k.trim())
    .filter((k) => k.length > 0);
}

/**
 * Compile a raw keyword list (tolerating malformed entries) into an array of
 * matcher functions. Exposed so the RU scanner can compile its negative list
 * once while keeping the lowercased array for collision warnings.
 * @param {unknown} arr
 * @param {(kw: string) => (lower: string) => boolean} [compiler] per-entry
 *   compiler — {@link compileKeyword} (default) for negatives, or
 *   {@link compilePositiveKeyword} for AND-group-aware positives.
 * @returns {Array<(lower: string) => boolean>}
 */
export function compileKeywordList(arr, compiler = compileKeyword) {
  // v1.79.0 — trim BEFORE the length check:
  // a whitespace-only keyword ("  ") otherwise survives length>0 and compiles
  // into a substring matcher that matches almost everything.
  return cleanStringList(arr).map((k) => k.toLowerCase()).map(compiler);
}

/**
 * CAR-256 (parent parity, upstream #6616) — compile one raw `location_filter`
 * entry into a matcher `(lower, original) => boolean`.
 *
 * An entry written as two uppercase letters ("IN", "DE") is an ISO country
 * code. Lowercased like every other keyword it would substring-match the
 * plain word "in" in "Anywhere in the World" (#6605), so it is matched as a
 * whole word against the ORIGINAL-case location instead. Lowercase and
 * mixed-case entries keep the case-insensitive substring behavior. Each
 * entry is judged on its own spelling, so ['IN', 'in'] compiles one
 * case-sensitive code and one case-insensitive word.
 *
 * Parent #7296 — a "DC"/"D.C." entry (any case) compiles to the parent's
 * DC_LOCATION_RE, matching either spelling of Washington, DC as a whole word:
 * as an ISO-code entry "DC" never matched "D.C." and as a lowercase substring
 * it never matched either. In `allow` / `always_allow` a bare "Washington"
 * entry matches the STATE only (`stateNameSkipsDc`): the city of Washington,
 * DC is rewritten to "district of columbia" before the substring test, so
 * "Washington, DC" no longer passes through the state name while
 * "Seattle, Washington" keeps matching. `block` / `block_hard` never skip —
 * a block written as "Washington" cannot get weaker.
 *
 * web-ui keeps its substring idiom for non-ISO entries (the parent's
 * word-boundary location compiler stays a documented no-port), so the ONLY
 * whole-word matchers here are the ISO-code one and the DC one — where
 * substring matching is actively wrong.
 * @param {string} entry raw, untrimmed config entry
 * @param {{ stateNameSkipsDc?: boolean }} [opts]
 * @returns {(lower: string, original: string) => boolean}
 */
// The city part of Washington, DC is the name of a US state (#7296). Two
// consequences, parent verbatim:
//   - an entry spelled DC or D.C. (any case) matches either spelling, in
//     every tier — as an ISO code "DC" never matched "D.C.".
//   - in `allow` / `always_allow` (not in `block*`) the state name
//     "Washington" no longer matches the city of Washington, DC, so
//     "Seattle, Washington" passes and "Washington, DC" does not, while
//     "Seattle, Washington; Washington, DC" still passes on its Seattle
//     part. The abbreviation "WA" is not read as the state, so list "WA"
//     separately to admit "Seattle, WA".
const DC_TOKEN = String.raw`d\.?\s?c(?:\.|(?![\p{L}\p{M}\p{N}]))`;
const DC_ENTRY_RE = /^d\.?\s?c\.?$/i;
const DC_LOCATION_RE = new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])${DC_TOKEN}`, 'u');
const DC_CITY_RE = new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])washington\\s*[,(\\-\u2013\u2014]?\\s*(?:district of columbia|${DC_TOKEN})`, 'gu');
const withoutDcCity = (lower) => lower.replace(DC_CITY_RE, 'district of columbia');

// `exact:` (parent #9168) matches the WHOLE location string, not a word inside
// it. `allow: ["United States"]` admits both "United States" and
// "San Francisco, CA, United States", so a config that wants remote and home
// metro roles only has no way to accept an employer that writes just the
// country. `allow: ["exact:United States"]` accepts the bare country and
// nothing more. Case, accents, surrounding whitespace and trailing punctuation
// are ignored.
const EXACT_LOCATION_PREFIX = /^exact:\s*(.*)$/i;
const collapseWhitespace = (s) => String(s).replace(/\s+/g, ' ');
const foldPlaceName = (lower) => foldAccents(lower).normalize('NFC');
const exactLocationValue = (s) => collapseWhitespace(s).toLowerCase().trim().replace(/[\s.,;:!-]+$/u, '');

function compileExactLocation(value) {
  const target = foldPlaceName(exactLocationValue(value));
  // A bare `exact:` names nothing. Matching '' would admit every posting whose
  // location trims to nothing, so it matches nothing instead.
  if (!target) return () => false;
  const matcher = (_lower, original) => typeof original === 'string'
    && foldPlaceName(exactLocationValue(original)) === target;
  // Metro expansion hands a matcher the metro's name ("Austin, TX") in place of
  // the posting's location ("Round Rock, TX"). That is a widening, so it skips
  // exact matchers (see matchesMetro).
  matcher.isExact = true;
  return matcher;
}

export function compileLocationEntry(entry, { stateNameSkipsDc = false } = {}) {
  const trimmed = collapseWhitespace(entry).trim();
  const exact = EXACT_LOCATION_PREFIX.exec(trimmed);
  if (exact) return compileExactLocation(exact[1]);
  if (DC_ENTRY_RE.test(trimmed)) return (lower) => DC_LOCATION_RE.test(lower);
  if (stateNameSkipsDc && trimmed.toLowerCase() === 'washington') {
    return (lower) => withoutDcCity(lower).includes('washington');
  }
  // Parent #8880 — an English keyword also names the local spellings
  // ("Germany" admits "Deutschland", "Munich" admits "München", "remote"
  // admits "Homeoffice" / "Télétravail"), one matcher per spelling, any of
  // them counts. Multi-word and accented place names stay case/accent
  // insensitive substring matches (web-ui's substring idiom; the parent's
  // whole-word compiler is a documented no-port).
  if (!/^[A-Z]{2}$/.test(trimmed) || trimmed === 'UK') {
    const variants = locationNameVariants(trimmed.toLowerCase()).map((v) => foldPlaceName(v));
    return (lower) => {
      const folded = foldPlaceName(lower);
      return variants.some((v) => folded.includes(v));
    };
  }
  const re = new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])${trimmed}(?![\\p{L}\\p{M}\\p{N}])`, 'u');
  return (_lower, original) => typeof original === 'string' && re.test(original);
}

/**
 * Compile a lowercased `content_filter` keyword into a matcher.
 *
 * `content_filter` matches the job DESCRIPTION, and its default has always been
 * a plain substring — which is why a bare negative `java` rejects every posting
 * that merely mentions "JavaScript". A `word:` / `stem:` prefix opts one entry
 * out of that, with identical semantics to the title filter; every other entry
 * keeps the substring behaviour byte-for-byte.
 *
 * Unlike {@link compileKeyword} there is NO automatic anchoring of short
 * keywords. The title filter anchors 2-3 letter acronyms because "COO" inside
 * "Coordinator" is always wrong; a 2-3 letter run inside a paragraph of prose
 * is routinely intended ("aws", "gcp", "sql", "go").
 *
 * @param {string} kw already trimmed and lowercased
 */
export function compileContentKeyword(kw) {
  return compilePrefixedKeyword(kw) ?? ((lower) => lower.includes(kw));
}

/**
 * Fold diacritics so a keyword and a title compare equal regardless of accents
 * (parent parity, career-ops @ aa453bd8, #4458). Spanish/Portuguese boards
 * routinely publish titles in UPPERCASE WITHOUT accents ("TECNICO CONTROL DE
 * PRODUCCION") while portals.yml is written with them ("Producción"); with
 * toLowerCase() alone they never match and the posting is silently filtered.
 * BOTH sides are folded, so the comparison stays symmetric. NFD + combining-mark
 * strip only — spaces, ".NET", "L&D" survive, unlike an [a-z0-9]-only fold.
 * @param {unknown} s
 */
export function foldAccents(s) {
  return String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

/**
 * Build a title predicate from `portals.yml::title_filter`. A job passes when it
 * matches at least one positive keyword (or there are none) AND no negative one.
 * @param {{positive?: unknown, negative?: unknown}|null|undefined} titleFilter
 * @returns {(title: string) => boolean} predicate — true = keep the job
 */
export function buildTitleFilter(titleFilter) {
  const positive = compileKeywordList(titleFilter?.positive, (kw) => compilePositiveKeyword(foldAccents(kw)));
  const negative = compileKeywordList(titleFilter?.negative, (kw) => compileKeyword(foldAccents(kw)));
  return (title) => {
    const lower = foldAccents((title || '').toLowerCase());
    const hasPositive = positive.length === 0 || positive.some((m) => m(lower));
    const hasNegative = negative.some((m) => m(lower));
    return hasPositive && !hasNegative;
  };
}

// Whole labels only: a substring must not promote qualified or negated
// geography ("Worldwide except Canada", "Not worldwide") to worldwide.
const WORLDWIDE_LOCATION_LABELS = new Set([
  'worldwide',
  'anywhere in the world',
  'remote (worldwide)',
]);

// Parent #8880 — the English remote marker and its negations, combined with
// the localized title words (location-names.mjs). Kept as a pure helper —
// web-ui's buildLocationFilter takes location only and has no
// remote_title_fallback tier (documented no-port).
export const REMOTE_TITLE_RE = /(?<![a-z])remote(?=$|\s*[^a-z\s]|\s+in\b)/;
export const REMOTE_NEGATED_RE = /\b(?:non|not|no|nicht|kein|keine|ohne|sin|sans|senza|niet|geen|zonder|inte|utan|nie|bez)[^a-z]*remote/;

/**
 * Whether a title marks the role remote (English marker + German, Spanish,
 * French, Italian, Portuguese, Dutch, Swedish and Polish words, with their
 * negations). Complements the substring title_filter — this is the parent's
 * remote-title signal.
 * @param {unknown} title
 * @returns {boolean}
 */
export function titleSignalsRemote(title) {
  if (typeof title !== 'string' || title.trim() === '') return false;
  const lower = title.toLowerCase();
  if (REMOTE_NEGATED_RE.test(lower)) return false;
  return REMOTE_TITLE_RE.test(lower) || localizedTitleSignalsRemote(title);
}

// Does any keyword name the metro of one of the posting's US places (parent
// #8361)? A keyword that matches the metro's state on its own is a state
// entry, and a metro can cross a state line ("Overland Park, KS" is in
// "Kansas City, MO"), so it does not count.
function matchesMetro(original, matchers) {
  const { metro } = normalizeLocation(original);
  if (!metro) return false;
  return metro.split('; ').some((name) => {
    const code = name.slice(-2);
    const stateName = USPS_STATES.find(([, abbr]) => abbr === code.toLowerCase())?.[0] ?? '';
    return matchers.some((m) => m(name.toLowerCase(), name)
      && !m(code.toLowerCase(), code)
      && !m(stateName, stateName)
      && !m(`, ${code.toLowerCase()}`, `, ${code}`));
  });
}

/**
 * `strict: true` (opt-in, parent parity career-ops @ 98e62de4, #3276): when a
 * restricting tier (`allow` / `block` / `block_hard`) is configured, a posting
 * with no location is REJECTED instead of passed. A location-restricted sweep
 * over a source that never returns a location otherwise silently inverts the
 * filter — the "only these places" allow list is never consulted.
 * `strict: true` alone restricts nothing and stays inert.
 *
 * #6413 / parent #6553 — whole-location worldwide labels. When BOTH allow
 * lists are written entirely in country terms and `strict` is off, a posting
 * located exactly "Worldwide" / "Anywhere in the World" / "Remote (worldwide)"
 * passes: known worldwide eligibility is not missing location data. block /
 * block_hard still win, and qualified labels never match (whole labels only).
 *
 * v1.248.1 (CAR-60, parent parity — scan.mjs #652/#4549 lineage): the parent's
 * `always_allow` and `block_hard` tiers. `always_allow` beats `block` — a
 * multi-country cell like "London, United Kingdom · Romania · Poland ·
 * Croatia" survives a `block: [romania, poland, croatia]` because the home
 * region is an option (workable #4806's consumer case). `block_hard` is the
 * one tier `always_allow` cannot override — country-level terms that must
 * never be rescued by an always_allow hit elsewhere in the string. Matching
 * stays case-insensitive substring (web-ui idiom); the parent's word-boundary
 * location compiler and its USPS state table are documented no-ports for now
 * (EU-focused installs; file under CAR-60 follow-up if a US config needs
 * them).
 * @param {{allow?: string[], block?: string[], strict?: boolean}|null|undefined} locationFilter
 * @returns {(location: string) => boolean} predicate — true = keep the job
 */
export function buildLocationFilter(locationFilter) {
  if (!locationFilter || typeof locationFilter !== 'object') return () => true;
  // Blank / non-string entries are dropped: `block: [""]` is a substring of every
  // location and used to reject the whole scan; a null became the text "null".
  // CAR-256 (parent parity, #6616) — entries compile through
  // compileLocationEntry, so a two-uppercase-letter entry ("IN", "DE") matches
  // case-sensitively as a whole word against the ORIGINAL-case location while
  // every other spelling keeps the lowercased substring behavior. The
  // lowercased keyword lists below stay for the country-only worldwide check.
  const match = (list, opts) => cleanStringList(list).map((entry) => compileLocationEntry(entry, opts));
  const allowKeywords = cleanStringList(locationFilter.allow).map((k) => k.toLowerCase());
  // #7296 — in allow / always_allow a bare "Washington" names the STATE: the
  // city of Washington, DC is read out before the substring test. block /
  // block_hard compile without the skip, so a block cannot get weaker.
  const allow = match(locationFilter.allow, { stateNameSkipsDc: true });
  const block = match(locationFilter.block);
  // v1.248.1 (CAR-60) — the parent's tier model (scan.mjs #652/#4549):
  //   block_hard match → reject (the only tier always_allow cannot override)
  //   always_allow match → pass (takes precedence over block)
  //   block match → reject
  //   allow empty → pass; non-empty → ≥ 1 match
  const alwaysAllowKeywords = cleanStringList(locationFilter.always_allow).map((k) => k.toLowerCase());
  const alwaysAllow = match(locationFilter.always_allow, { stateNameSkipsDc: true });
  const blockHard = match(locationFilter.block_hard);
  const strict = locationFilter.strict === true && (allow.length > 0 || block.length > 0 || blockHard.length > 0);
  // #6413 / parent #6553 — the worldwide-label fallback. Only when the user
  // targeted COUNTRIES exclusively (both allow-lists contain nothing but exact
  // country names/aliases/ISO codes) and did not opt into strict: a posting
  // located exactly "Worldwide" is then eligible everywhere the list names,
  // not missing location data. City-only or mixed city/country targeting is
  // deliberately NOT widened.
  const countryOnlyAllow = allowKeywords.length > 0
    && [...alwaysAllowKeywords, ...allowKeywords].every(isCountryKeyword);

  return (location) => {
    // Nothing to judge on → pass (don't penalize missing data), unless strict.
    // Whitespace-only is "nothing" too, and a non-string value carries no
    // location either (parent semantics: typeof check, not String() coercion).
    const original = typeof location === 'string' ? location.trim() : '';
    const lower = original.toLowerCase();
    if (lower === '') return !strict;
    // ISO-code matchers test the ORIGINAL case; every other matcher tests the
    // lowercased copy. Same call shape for both.
    const matches = (list) => list.some((m) => m(lower, original));
    if (blockHard.length > 0 && matches(blockHard)) return false;
    if (alwaysAllow.length > 0 && matches(alwaysAllow)) return true;
    if (block.length > 0 && matches(block)) return false;
    if (allow.length === 0) return true;
    if (matches(allow)) return true;
    // Parent #8361 — an always_allow/allow keyword also admits the US metros
    // of the posting's places ("Round Rock, TX" for "Austin"). Checked after
    // both block tiers (block never reads the metro); exact: matchers are
    // skipped so they never widen through a metro.
    if (matchesMetro(original, [...alwaysAllow, ...allow].filter((m) => !m.isExact))) return true;
    // Whole labels only: a substring test would promote qualified or negated
    // geography ("Worldwide except Canada", "Not worldwide") to worldwide.
    // Deliberately AFTER block, so a blocked keyword in the label still rejects.
    if (!strict && countryOnlyAllow && WORLDWIDE_LOCATION_LABELS.has(lower)) return true;
    return false;
  };
}

/**
 * Whether the company+role dedupe key includes location (upstream #6784,
 * parent scan.mjs `resolveDedupIncludeLocation` @ f4ebc459).
 *
 * Collapsing every city of one role into a single entry is deliberate and
 * stays the default: companies that open one req per city would otherwise
 * leak a city variant per scan. But when a
 * `location_filter.workplace_policy` is set the user's eligibility is
 * location-bound — the policy, not the filter, names the places a person
 * can take, so the filter cannot choose between "London, UK" and "Dublin,
 * IE" and the dedupe must not silently keep whichever city the provider
 * returned first. Behind a policy the key includes location and each
 * allowed city survives.
 *
 * Strict booleans win over the policy inference: an explicit
 * `scan_history.dedup_include_location: true` turns it on, an explicit
 * `false` stays off even with a policy set, and a stray string or number is
 * a typo whose safe reading is the default behavior, not a pipeline full of
 * city variants the user never asked for.
 *
 * web-ui's scanners currently dedupe by canonical URL (url-key.mjs), so no
 * in-repo consumer reads this switch yet — it is the shared config switch,
 * mirrored with the parent's exact semantics, for any company+role key
 * consumer (the same role the parent reads it for).
 *
 * @param {object} [config] - Parsed portals.yml.
 * @returns {boolean} Whether the location joins the company+role dedupe key.
 */
export function resolveDedupIncludeLocation(config = {}) {
  if (config.scan_history?.dedup_include_location === true) return true;
  if (config.scan_history?.dedup_include_location === false) return false;
  const policy = config.location_filter?.workplace_policy;
  return !!policy && typeof policy === 'object' && !Array.isArray(policy);
}

/**
 * v1.75.0 — `content_filter` support.
 *
 * Like `location_filter` but matches against a posting's free-text
 * description/snippet rather than its location. Only sources that populate a
 * `description` (or `snippet`) field are affected — every other posting passes,
 * so enabling this never silently drops postings from sources that don't ship a
 * body.
 *
 * portals.yml:
 *   content_filter:
 *     positive: ["python", "machine learning"]
 *     negative: ["clearance", "on-site only"]
 *
 * Semantics (verbatim from parent scan.mjs):
 *   - No `content_filter` key            → everything passes.
 *   - Empty/missing description on a job → pass (don't penalize missing data).
 *   - `negative` match                   → reject.
 *   - `positive` empty                   → pass.
 *   - `positive` non-empty               → must match ≥ 1 keyword.
 *   - All matches: case-insensitive substring.
 *
 * @param {{positive?: string[], negative?: string[]}|null|undefined} contentFilter
 * @returns {(description: string) => boolean} predicate — true = keep the job
 */
export function buildContentFilter(contentFilter) {
  if (!contentFilter || typeof contentFilter !== 'object') return () => true;
  // Compiled through compileContentKeyword so a `word:` / `stem:` entry is
  // honoured here too. Without it a prefixed entry matched the literal text
  // "word:java", i.e. nothing — the same silent no-op the title filter had.
  const positive = compileKeywordList(contentFilter.positive, compileContentKeyword);
  const negative = compileKeywordList(contentFilter.negative, compileContentKeyword);

  return (description) => {
    if (typeof description !== 'string' || description.trim() === '') return true;
    const lower = description.toLowerCase();
    if (negative.length > 0 && negative.some((m) => m(lower))) return false;
    if (positive.length === 0) return true;
    return positive.some((m) => m(lower));
  };
}
