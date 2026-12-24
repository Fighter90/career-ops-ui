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
 * Remove complete HTML comments (`<!-- … -->`) in one linear pass.
 *
 * A comment body may hold an unquoted `<` (`<!-- salary < 100000 -->`), which
 * the tag body class above rejects, so a comment would leak as
 * `!-- salary < 100000 --` text. Comments are removed here first and never
 * reach HTML_TAG_RE. indexOf, not a lazy regex: `/<!--[\s\S]*?-->/g` is
 * quadratic on text with many `<!--` and no `-->` (20 000 of them took 768 ms).
 * An unterminated `<!--` is left in place for the tag matcher and the final
 * opener cleanup. Ported from parent career-ops (#7289, #7384).
 *
 * `replacement` is `' '` — the space the tag strips leave behind — by default;
 * a line-oriented caller (cv-voice) passes `'\n'`.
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
 * Remove every closed tag in linear time: `/<[^>]+>/g`, minus its quadratic
 * failure mode. That shortcut rescans the rest of the input from every `<`, so
 * a run of unclosed `<` costs O(n²) — `'<'.repeat(200_000)` took 62 s. Here a
 * match consumes the whole run once (an unclosed `<` is handed back unchanged)
 * and the next `<` is never tried. Every other match is the one the old
 * pattern made, so the output is the same on every input; only the time
 * changes. Ported from parent #7385.
 * @param {string} text
 * @returns {string}
 */
export function stripTags(text) {
  return String(text ?? '').replace(/<([^>]*)(>?)/g, (tag, body, close) => (close && body ? ' ' : tag));
}

/**
 * Every `</kind>` (any case, no whitespace) in the text, as start and end
 * offsets. Matched on the text itself, not on a lower-cased copy: lower-casing
 * can change the length (`İ` → `i` + combining dot) and misalign every offset.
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

/** The first span starting at or after `pos`, by binary search. */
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
 * `text.replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, replacement)` (with
 * `wordBoundary`, a `\b` after the name) in linear time, same result on every
 * input. Sources strip their blocks with exactly these rules, which are not
 * stripMedia()'s: the opener ends at its first `>` whatever the quotes say,
 * and the closer allows no whitespace. The lazy regex rescans the rest of the
 * text from every opener with no `>` or no closer — quadratic; here no `>`
 * after an opener means none after any later one, and closers are looked up by
 * binary search. Ported from parent #7386 / #7384.
 * @param {string} text
 * @param {string} replacement
 * @param {{ wordBoundary?: boolean }} [options]
 * @returns {string}
 */
export function replaceScriptStyleBlocks(text, replacement, { wordBoundary = false } = {}) {
  const src = String(text ?? '');
  const closers = { script: exactCloserSpans(src, 'script'), style: exactCloserSpans(src, 'style') };
  const opener = new RegExp(`<(script|style)${wordBoundary ? '\\b' : ''}`, 'gi');
  let out = '';
  let from = 0;
  // The first `>` at or after the last opener's name. Openers only move
  // forward, so each stretch of text is searched for `>` once.
  let gt = -2;
  for (let m = opener.exec(src); m; m = opener.exec(src)) {
    const afterName = m.index + m[0].length;
    if (gt === -2 || (gt !== -1 && gt < afterName)) gt = src.indexOf('>', afterName);
    if (gt === -1) break;
    const close = firstAtOrAfter(closers[m[1].toLowerCase()], gt + 1);
    if (!close) {
      opener.lastIndex = m.index + 1;
      continue;
    }
    out += src.slice(from, m.index) + replacement;
    from = close.end;
    opener.lastIndex = close.end;
  }
  return from === 0 ? src : out + src.slice(from);
}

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
  // Comments first: a comment body may hold an unquoted `<`, which
  // HTML_TAG_RE rejects, so the body would otherwise survive as text.
  return stripMedia(stripHtmlComments(content)).replace(HTML_TAG_RE, ' ');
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
 * `opts.inputCap` decouples the input bound from the output one: a caller
 * that needs the WHOLE body out but must still bound a hostile board's
 * payload passes `cap: Infinity, inputCap: INPUT_CAP` (greenhouse, CAR-294
 * / parent #7837). Unspecified, the historical pairing holds — the default
 * output cap rides the INPUT_CAP slice, and `cap: Infinity` skips the slice
 * — so no other caller's behavior changes.
 *
 * Exported for tests.
 * @param {unknown} content
 * @param {{ cap?: number, inputCap?: number }} [opts]
 * @returns {string}
 */
export function htmlToText(content, { cap = DESCRIPTION_CAP, inputCap } = {}) {
  if (typeof content !== 'string' || !content) return '';
  const inLimit = inputCap !== undefined ? inputCap : (cap === Infinity ? Infinity : INPUT_CAP);
  // Strip literal markup BEFORE decoding: quote entities inside a quoted
  // attribute are data, and decoding them first would turn them into false
  // delimiters. The second strip handles entity-escaped tags revealed by the
  // first decode; the final decode retains the double-decode behavior.
  const decoded = decodeEntities(stripMarkup(inLimit === Infinity ? content : content.slice(0, inLimit)));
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

/**
 * Collapse a markup fragment to its visible text.
 *
 * Comments are stripped FIRST: an anchor body carries `<!-- d ico postulez -->`
 * between the title and a spacer image, and a naive tag strip would leave the
 * comment body sitting inside the title. `stripTags` consumes a tag that never
 * closes once and keeps it as it was — what `/<[^>]+>/` left behind — without
 * rescanning the rest of the text from every later `<`. Ported from parent
 * career-ops #7384, where 32 provider files import it.
 * @param {string} fragment
 * @returns {string}
 */
export function visibleText(fragment) {
  return decodeEntities(stripTags(stripHtmlComments(String(fragment ?? ''))))
    .replace(/\s+/g, ' ')
    .trim();
}
