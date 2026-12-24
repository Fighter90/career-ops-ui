/**
 * cv-voice.mjs — stock-phrase lint for CV text (CAR-188, ported from upstream
 * career-ops #6178 `cv-voice.mjs`).
 *
 * A draft that says "spearheaded", "proven track record", or writes a
 * brand-new em dash reads like a template, not like the candidate.
 * detectStockPhrases() lints any pasted text for the stock phrases upstream
 * bans plus em/en dashes that are NOT date ranges, and reports each hit with
 * a 1-based line number so a UI can highlight it.
 *
 * Honest divergences from the upstream module (this repo has no
 * `verify-cv-facts.mjs` to import `stripMarkup`/`metricClaims` from):
 *   - markup stripping is a small self-contained tag stripper below (bounded
 *     passes + a leftover angle-bracket sweep, the shape the add-entry route
 *     in routes/cv-studio.mjs uses). Upstream strips with its own
 *     `stripMarkup(text, { keepLineBreaks: true })`; the effect here is the
 *     same — tags break lines, <head> (whose <title> carries the template's
 *     own "Name — CV" separator) is dropped entirely.
 *   - upstream's `voiceIssues(generated, source)` also detects INVENTED
 *     NUMBERS via `metricClaims()` against the source CV. That half is
 *     deliberately out of scope: this repo already covers claim-vs-source
 *     checking with POST /api/cv-studio/verify-facts (verify-cv-facts.mjs
 *     relay). detectStockPhrases(text) is a source-free lint — every banned
 *     phrase or non-date-range dash in the text is reported, and the reader
 *     (the candidate) decides.
 */

// CAR-285 (parent #7384) — the shared linear comment strip; the local lazy
// `/<!--[\s\S]*?-->/g` was quadratic on text with many unmatched openers.
import { stripHtmlComments } from './html-to-text.mjs';

export const BANNED_PHRASES = [
  'passionate about',
  'results-oriented',
  'results-driven',
  'proven track record',
  'leveraged',
  'leveraging',
  'leverage',
  'spearheaded',
  'spearheading',
  'spearhead',
  'facilitated',
  'facilitating',
  'synergies',
  'synergy',
  'cutting-edge',
  'cutting edge',
  "in today's fast-paced world",
  'demonstrated ability to',
  'best practices',
  'significant impact',
  'measurable impact',
  'orchestrated',
  'championed',
  'utilized',
  'delve',
  'tapestry',
  'pivotal',
];

const EM_DASH = '\u2014';
const EN_DASH = '\u2013';

// A dash between two years is how a range is written, not a stock tell —
// "2022–2024" (also "Mar 2020 — Present", "2021–current"). A metric such as
// "20–30%" is not a date, so it stays a tell.
const YEAR = '(?:19|20)\\d{2}';
const AFTER_YEAR_RE = new RegExp(`${YEAR}\\s*$`);
const RANGE_TAIL_RE = new RegExp(`^\\s*(?:${YEAR}\\b|present\\b|current\\b|now\\b|today\\b)`, 'i');

/**
 * Drop every closed `<head …>…</head>` block in ONE left-to-right walk —
 * L262-R2: the previous lazy `/<head[\s>][\s\S]*?<\/head>/` rescan restarted
 * the `</head>` search from every opener, which is quadratic when the close
 * tag never comes (a broken template: 658 ms on 64 KB). Openers after the
 * last close have no block to own and are left for the fixed-point tag
 * sweep, exactly as when the regex matched nothing.
 * @param {string} s
 * @returns {string}
 */
function stripHeadBlocks(s) {
  const lower = s.toLowerCase();
  const openRe = /<head[\s>]/gi;
  const CLOSE = '</head>';
  let out = '';
  let last = 0; // output emitted up to here
  let closeFrom = 0; // next close search starts here
  let m;
  while ((m = openRe.exec(s)) !== null) {
    const bodyStart = m.index + m[0].length;
    if (bodyStart <= last) continue; // opener inside an already-dropped block
    const close = lower.indexOf(CLOSE, Math.max(bodyStart, closeFrom));
    if (close === -1) break; // no closes remain — every later opener is unclosed too
    out += s.slice(last, m.index) + '\n';
    last = close + CLOSE.length;
    closeFrom = last;
  }
  return out + s.slice(last);
}

/**
 * Linear replacement for `/<[^>]*(>?)/g` with the closed-tag replacer: a tag
 * closed by the next `>` becomes one space; from an unclosed `<` the rest is
 * kept unchanged. One forward walk instead of a regex match and callback per
 * tag (43,000 tags: ~20 ms → ~3 ms).
 * @param {string} s
 * @returns {string}
 */
function stripClosedTags(s) {
  let out = '';
  let last = 0;
  let spaces = 0;
  for (let i = 0; i < s.length;) {
    const lt = s.indexOf('<', i);
    if (lt === -1) break;
    const gt = s.indexOf('>', lt + 1);
    if (gt === -1) break;
    if (lt > last) {
      if (spaces) { out += ' '.repeat(spaces); spaces = 0; }
      out += s.slice(last, lt);
    }
    spaces += 1;
    last = gt + 1;
    i = gt + 1;
  }
  if (spaces) out += ' '.repeat(spaces);
  return out + s.slice(last);
}

/**
 * Bounded, line-preserving markup strip. Upstream imports its own
 * `stripMarkup` from verify-cv-facts.mjs (which does not exist in this repo);
 * this is the local stand-in: the <head>/<title> block and comments are
 * dropped outright, <br> and block closers become line breaks, then the
 * remaining tags are removed to a fixed point with a final angle-bracket
 * sweep, so no partial tag can survive. Newlines are preserved.
 * @param {unknown} text
 * @returns {string[]}
 */
function linesOf(text) {
  // The <head> is not printed. Its <title> carries the template's own
  // "Name — CV" separator, which the candidate never wrote.
  // CAR-285 (parent #7384) — stripHtmlComments is a linear indexOf walk; the
  // lazy `/<!--[\s\S]*?-->/g` rescanned to the end from every unmatched
  // opener. The replacement stays a line break: CV lines are the unit the lint
  // reports and highlights, so a comment must not join two of them.
  let out = stripHtmlComments(stripHeadBlocks(String(text ?? '')), '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(?:p|li|h\d|div|tr|section|article)>/gi, '\n');
  let prev;
  let passes = 0;
  // CAR-285 (parent #7384) — `/<[^>]*>/g` rescanned the rest of the document
  // from every `<` that never closed (40 000 of them took seconds). The
  // `(>?)` form consumes such a run once and hands it back unchanged; every
  // closed tag is the match the shortcut made, so the output is the same.
  // The `*` form on purpose, not stripTags() (the `+` form): `<>` is one
  // space here, as it was.
  do { prev = out; out = stripClosedTags(out); } while (out !== prev && ++passes < 8);
  return out.replace(/[<>]/g, ' ').replace(/\r\n?/g, '\n').split('\n');
}

/**
 * Case/space-folded matcher for one banned phrase: the phrase is escaped,
 * its inner whitespace becomes `\s+` (the norm-comparison equivalent, but
 * offsets stay valid against the raw line for highlighting), and Unicode
 * word boundaries keep `leverage` out of `unleveraged`.
 * @param {string} phrase
 */
function phraseRe(phrase) {
  const body = phrase
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    .replace(/\s+/g, '\\s+');
  return new RegExp(`(?<![\\p{L}\\p{N}])${body}(?![\\p{L}\\p{N}])`, 'giu');
}

const PHRASE_RES = BANNED_PHRASES.map((phrase) => ({ phrase, re: phraseRe(phrase) }));

function isDateRangeDash(line, at) {
  return AFTER_YEAR_RE.test(line.slice(0, at)) && RANGE_TAIL_RE.test(line.slice(at + 1));
}

/**
 * Lint text for stock phrasing: every banned phrase occurrence plus every
 * em/en dash that is not inside a date range.
 *
 * @param {unknown} text
 * @returns {{ phrase: string, line: number, match: string, index: number, lineText: string }[]}
 *   `line` is 1-based over the post-markup line breakdown (for plain text or
 *   markdown that is the raw line numbering); `match` is the exact text as it
 *   appears; `index` is the offset of `match` within `lineText`.
 */
export function detectStockPhrases(text) {
  const findings = [];
  const lines = linesOf(text);
  lines.forEach((lineText, i) => {
    const line = i + 1;
    const push = (phrase, match, index) => {
      findings.push({ phrase, line, match, index, lineText });
    };
    for (const [name, ch] of [['em dash', EM_DASH], ['en dash', EN_DASH]]) {
      let at = lineText.indexOf(ch);
      while (at !== -1) {
        if (!isDateRangeDash(lineText, at)) push(name, ch, at);
        at = lineText.indexOf(ch, at + 1);
      }
    }
    for (const { phrase, re } of PHRASE_RES) {
      re.lastIndex = 0;
      for (let m = re.exec(lineText); m; m = re.exec(lineText)) {
        push(phrase, m[0], m.index);
        if (m.index === re.lastIndex) re.lastIndex++; // zero-width paranoia
      }
    }
  });
  return findings;
}
