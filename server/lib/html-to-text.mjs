// Shared HTML → plain-text pipeline for sources whose payloads embed
// description markup. Greenhouse's contentToText was the first instance; this
// is the extracted form so later sources cannot grow a divergent copy — the
// same rationale that produced html-entities.mjs when entity decoders drifted.
import { decodeEntities } from './html-entities.mjs';

// Capped like greenhouse/alibaba full-text JDs: a 10 KB/posting body is normal
// on these boards, and scan payloads must stay sane.
export const DESCRIPTION_CAP = 4000;

// Input ceiling before any regex runs. Output is capped at DESCRIPTION_CAP
// anyway, and scan payloads are uncapped upstream — a hostile or broken board
// must not hand the tag matcher megabytes to chew on.
export const INPUT_CAP = 200_000;

// A tag ends at an UNQUOTED `>`. Attribute values may contain angle brackets
// (`<a title="a > b">`), so the common `<[^>]+>` shortcut can stop midway
// through a tag and leak the remaining attributes as description text.
// A tag must START like one (`<p`, `</p`, `<!--`, `<?xml`): the old
// `<(?:…)+>` also ate prose such as `salary <50k or >100k`. An unquoted `<`
// cannot sit inside a tag, which bounds each attempt at the next `<` — the old
// matcher rescanned to the end from every `<` of a `<<<<…` run (20 000 of
// them blocked the event loop for 11 s).
const HTML_TAG_RE = /<[a-zA-Z!?/](?:[^<>"']|"[^"]*"|'[^']*')*>/g;
const MEDIA_OPEN_RE = /<(script|style)\b(?:[^<>"']|"[^"]*"|'[^']*')*>/gi;

/**
 * Drop `<script>…</script>` / `<style>…</style>` spans with their contents, in
 * linear time. Each opener pairs with the first matching closer after it; a
 * tag name whose opener has no closer can have none later either, so it is
 * skipped from then on (the lazy-regex form rescanned to the end per opener).
 * @param {string} content
 */
function stripMedia(content) {
  const dead = new Set();
  let out = '';
  let pos = 0;
  MEDIA_OPEN_RE.lastIndex = 0;
  for (let m = MEDIA_OPEN_RE.exec(content); m; m = MEDIA_OPEN_RE.exec(content)) {
    const name = m[1].toLowerCase();
    if (dead.has(name)) continue;
    const close = new RegExp(`<\\/${name}\\s*>`, 'gi');
    close.lastIndex = m.index + m[0].length;
    const c = close.exec(content);
    if (!c) { dead.add(name); continue; }
    out += content.slice(pos, m.index) + ' ';
    pos = c.index + c[0].length;
    MEDIA_OPEN_RE.lastIndex = pos;
  }
  return pos === 0 ? content : out + content.slice(pos);
}

/** @param {string} content */
function stripMarkup(content) {
  return stripMedia(content).replace(HTML_TAG_RE, ' ');
}

/**
 * Entity-decoded markup → stripped plain text.
 *
 * Double-decode: the payload often carries entity-escaped tags (`&lt;p&gt;`),
 * so the first pass reveals real tags, and text-level entities (`&amp;`,
 * `&#39;`) only become decodable once those tags are gone. Plain text is what
 * the content_filter matches against — substring matching over raw HTML misses
 * keywords split by a tag and pads matches into attribute soup.
 *
 * `opts.cap` lifts both bounds for trusted, same-process input whose full
 * length matters (e.g. the QA help-render gate scans a ~140 KB plain-text
 * help bundle): `cap: Infinity` skips the input slice and the output cap.
 * The default keeps scan payloads bounded exactly as before.
 *
 * Exported for tests.
 * @param {unknown} content
 * @param {{ cap?: number }} [opts]
 * @returns {string}
 */
export function htmlToText(content, { cap = DESCRIPTION_CAP } = {}) {
  if (typeof content !== 'string' || !content) return '';
  // Strip literal markup BEFORE decoding: quote entities inside a quoted
  // attribute are data, and decoding them first would turn them into false
  // delimiters. The second strip handles entity-escaped tags revealed by the
  // first decode; the final decode retains the double-decode behavior.
  const decoded = decodeEntities(stripMarkup(cap === Infinity ? content : content.slice(0, INPUT_CAP)));
  // Each decode is followed by a strip, so double-encoded active markup cannot
  // become the final plain-text output. A trailing incomplete opener has no
  // closing `>` for stripMarkup() to consume — `safe &lt;img src=x onerror=1`
  // used to survive as `safe <img src=x onerror=1` — so drop just its leading
  // angle bracket: the text stays readable and is inert. Ported from parent
  // career-ops v1.31.0 (#3491).
  const decodedTwice = decodeEntities(stripMarkup(decoded));
  return stripMarkup(decodedTwice)
    .replace(/<(?=\/?[a-z!?])/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, cap);
}

// ── linear helpers shared by the sources that strip with their own chain ────
//
// Ported from the parent's providers/_html-to-text.mjs (#7289, #7384, #7386).
// A source that strips comments, script/style blocks or tags with a regex of
// its own — `<!--[\s\S]*?-->`, `<script[\s\S]*?<\/script>`, `<[^>]*>` — is
// quadratic on text whose openers never close: every opener rescans the rest
// of the input before it fails. In a long-lived Express process one hostile
// posting stalls the whole event loop, so these are the linear forms to use
// instead. tests/linear-tag-strip.test.mjs keeps the retired spellings out of
// server/lib.

/**
 * Remove complete HTML comments (`<!-- ... -->`) in one linear pass.
 *
 * A comment body may hold an unquoted `<` (`<!-- salary < 100000 -->`), which
 * the tag body class above rejects, so comments are removed here first and
 * never reach HTML_TAG_RE. indexOf, not a lazy regex: `<!--[\s\S]*?-->` is
 * quadratic again on text with many `<!--` and no `-->`. An unterminated
 * `<!--` is left in place for the tag matcher and the final opener cleanup.
 *
 * Exported for the sources that strip comments before tags (senjob, rexx,
 * telegram), which used to carry the lazy regex each.
 *
 * `replacement` is the space a tag strip leaves behind by default; a
 * line-oriented caller (cv-voice, where CV lines are the reported unit) passes
 * its own, so a comment can never join two lines.
 *
 * @param {string} text
 * @param {string} [replacement]
 * @returns {string}
 */
export function stripHtmlComments(text, replacement = ' ') {
  const src = String(text ?? '');
  let out = '';
  let from = 0;
  for (;;) {
    const start = src.indexOf('<!--', from);
    if (start < 0) break;
    const end = src.indexOf('-->', start + 4);
    if (end < 0) break;
    out += src.slice(from, start) + replacement;
    from = end + 3;
  }
  return from === 0 ? src : out + src.slice(from);
}

/**
 * `/<[^>]+>/g` in linear time. That shortcut rescans the rest of the input
 * from every `<`, so a run of unclosed `<` costs O(n²) — 40,000 of them took
 * seconds per call. Here a match consumes the whole run once (an unclosed `<`
 * is handed back unchanged) and the next `<` is never tried; every other match
 * is the one the old pattern made, so the output is the same on every input.
 *
 * Exported for the sources and routes that stripped tags with the shortcut.
 * @param {string} text
 * @returns {string}
 */
export function stripTags(text) {
  return String(text ?? '').replace(/<([^>]*)(>?)/g, (tag, body, close) => (close && body ? ' ' : tag));
}

/**
 * The first span starting at or after `pos`, by binary search.
 * @param {Array<{start: number, end: number}>} spans
 * @param {number} pos
 */
function firstAtOrAfter(spans, pos) {
  let lo = 0;
  let hi = spans.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (spans[mid].start < pos) lo = mid + 1;
    else hi = mid;
  }
  return spans[lo];
}

/**
 * Remove complete <script> and <style> blocks without a lazy regex.
 *
 * A lazy regex (`<(script|style)\b…>[\s\S]*?<\/\1>`) is quadratic on text
 * with many openers and no closer, the same way `<!--[\s\S]*?-->` is above:
 * every opener scans the rest of the input for its closer and fails. 40,000
 * `<script>` openers took about a second. The blocks removed are the ones that
 * `text.replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, replacement)` (or, with
 * `wordBoundary`, the same pattern with `\b` after the name) removed: an opener
 * up to its first `>` whatever the quotes say, then up to the first closer of
 * the same kind (any case, no whitespace) at or after it. These are not
 * htmlToText()'s rules above (stripMedia): a source that always stripped its
 * blocks with exactly these keeps its result, only faster. The closers of each
 * kind are listed once, and each opener looks its closer up in that list, so
 * the cost grows with the text, not with the number of openers times the text.
 *
 * At an opener the pattern reads up to the first `>` after the name, then up
 * to the first closer of the same kind (any case); if either is missing it
 * moves on one character. Each part has one way to match, so the outcome at an
 * opener is the next `>` and a closer lookup. The regex rescans the rest of
 * the text from every opener that has no `>` or no closer, which was
 * quadratic; here no `>` after an opener means none after any later one, and
 * closers are looked up by binary search.
 *
 * @param {string} text
 * @param {string} replacement
 * @param {{ wordBoundary?: boolean }} [options]
 * @returns {string}
 */
export function replaceScriptStyleBlocks(text, replacement, { wordBoundary = false } = {}) {
  const closers = { script: exactCloserSpans(text, 'script'), style: exactCloserSpans(text, 'style') };
  const opener = new RegExp(`<(script|style)${wordBoundary ? '\\b' : ''}`, 'gi');
  let out = '';
  let from = 0;
  // The first `>` at or after the last opener's name. Openers only move
  // forward, so each stretch of text is searched for `>` once.
  let gt = -2;
  for (let m = opener.exec(text); m; m = opener.exec(text)) {
    const afterName = m.index + m[0].length;
    if (gt === -2 || (gt !== -1 && gt < afterName)) gt = text.indexOf('>', afterName);
    if (gt === -1) break;
    const close = firstAtOrAfter(closers[m[1].toLowerCase()], gt + 1);
    if (!close) {
      opener.lastIndex = m.index + 1;
      continue;
    }
    out += text.slice(from, m.index) + replacement;
    from = close.end;
    opener.lastIndex = close.end;
  }
  return from === 0 ? text : out + text.slice(from);
}

/**
 * Every `</kind>` (any case, no whitespace) in the text, as start and end offsets.
 * @param {string} text
 * @param {string} kind - `script` or `style`
 * @returns {Array<{start: number, end: number}>}
 */
function exactCloserSpans(text, kind) {
  const spans = [];
  for (const m of text.matchAll(new RegExp(`</${kind}>`, 'gi'))) {
    spans.push({ start: m.index, end: m.index + m[0].length });
  }
  return spans;
}

/**
 * Collapse a markup fragment to its visible text.
 * Comments are stripped FIRST: the anchor bodies carry `<!-- d ico postulez -->`
 * between the title and a spacer image, and a naive tag strip would leave the
 * comment body sitting inside the title.
 * @param {string} fragment
 * @returns {string}
 */
export function visibleText(fragment) {
  // stripHtmlComments, not /<!--[\s\S]*?-->/: the lazy regex rescans the rest
  // of the text from every `<!--` that has no `-->`. A tag that never closes
  // is consumed once and kept as it was, which is what /<[^>]+>/ left behind,
  // without rescanning the rest of the text from every later `<`.
  return decodeEntities(
    stripHtmlComments(String(fragment ?? ''))
      .replace(/<([^>]*)(>?)/g, (tag, body, close) => (close && body ? ' ' : tag)),
  )
    .replace(/\s+/g, ' ')
    .trim();
}
