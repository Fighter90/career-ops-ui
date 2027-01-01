/**
 * Security helpers — sanitizers and host-trust checks.
 *
 * These are project-wide invariants. NEVER duplicate them; route through
 * the named exports here. Any new ingress that takes user-supplied URL,
 * Markdown, or JD text MUST go through the matching helper.
 *
 * Tested via the route handlers (tests/url-validation, cv-xss,
 * jd-sanitize, security-headers).
 */

/** Host the server bound at listen() — null until then. */
let boundHost = null;

/**
 * Record the host `listen()` actually bound (http-timeouts.mjs calls this). An
 * empty/undefined bind host means every interface. `null` forgets it (tests).
 * @param {string|null|undefined} host
 */
export function recordBindHost(host) {
  boundHost = host === null ? null : (String(host ?? '').trim() || '0.0.0.0');
}

/**
 * True when HOST binds beyond loopback — i.e. listening on 0.0.0.0 or any
 * non-127.0.0.1/::1 interface. Used to gate Content-Security-Policy so
 * stricter limits only kick in when the UI is reachable from the network.
 */
export function isPubliclyExposed() {
  // The address the server actually bound wins over the live env: POST
  // /api/config rewrites process.env.HOST, and reading that would let a
  // request flip the exposed-only guards (LLM rate limit, health redaction)
  // off while the socket is still listening on 0.0.0.0. The env is only the
  // fallback before listen() — and in tests that never bind.
  const host = String(boundHost ?? process.env.HOST ?? '127.0.0.1').trim() || '127.0.0.1';
  if (host === '127.0.0.1' || host === '::1' || host === 'localhost') return false;
  return true;
}

/**
 * IPv4 ranges that must never be fetched — [network, prefixLength] pairs,
 * ported from parent providers/_ip-guard.mjs (#3096, #7367). 169.254.0.0/16
 * carries the cloud instance metadata endpoint; the rest is the ordinary
 * private/loopback/reserved space.
 * @type {[number, number][]}
 */
const BLOCKED_V4_RANGES = [
  [0x00000000, 8],   // 0.0.0.0/8      "this network"
  [0x0A000000, 8],   // 10.0.0.0/8     RFC1918
  [0x64400000, 10],  // 100.64.0.0/10  CGNAT
  [0x7F000000, 8],   // 127.0.0.0/8    loopback
  [0xA9FE0000, 16],  // 169.254.0.0/16 link-local + cloud metadata
  [0xAC100000, 12],  // 172.16.0.0/12  RFC1918
  [0xC0000000, 24],  // 192.0.0.0/24   IETF protocol assignments
  [0xC0A80000, 16],  // 192.168.0.0/16 RFC1918
  [0xC6120000, 15],  // 198.18.0.0/15  benchmarking
  [0xE0000000, 4],   // 224.0.0.0/4    multicast
  [0xF0000000, 4],   // 240.0.0.0/4    reserved (incl. 255.255.255.255)
];

/** Is this uint32 IPv4 address inside a range a fetch must never reach? */
function inBlockedV4Range(value) {
  return BLOCKED_V4_RANGES.some(([net, bits]) => {
    const mask = bits === 0 ? 0 : (0xFFFFFFFF << (32 - bits)) >>> 0;
    return (value & mask) >>> 0 === net;
  });
}

/**
 * Dotted-quad -> uint32, or null when it is not a well-formed IPv4 literal.
 * Canonical decimal octets only: `0177.0.0.1` is octal for 127.0.0.1 in some
 * parsers, and a form this classifier reads as public while a connector reads
 * it as loopback is the whole bypass (parent #7367).
 */
function v4ToInt(address) {
  const parts = String(address).split('.');
  if (parts.length !== 4) return null;
  let value = 0;
  for (const part of parts) {
    if (!/^(0|[1-9]\d{0,2})$/.test(part)) return null;
    const octet = Number(part);
    if (octet > 255) return null;
    value = value * 256 + octet;
  }
  return value >>> 0;
}

/**
 * An IPv6 literal as its eight 16-bit groups, or null when it is not one.
 * Written for the transition prefixes: judging those by regex alone is how
 * `64:ff9b::7f00:1` reads as "some public IPv6" instead of the loopback
 * address it translates (parent #7367, expandV6).
 * @param {string} address - Lowercased address, no zone id, no brackets.
 * @returns {number[] | null}
 */
function expandV6(address) {
  if (!address.includes(':')) return null;
  const halves = address.split('::');
  if (halves.length > 2) return null;
  const split = (part) => (part === '' ? [] : part.split(':'));
  const head = split(halves[0]);
  const tail = halves.length === 2 ? split(halves[1]) : [];
  if (![...head, ...tail].every((group) => /^[0-9a-f]{1,4}$/.test(group))) return null;
  const nums = [...head, ...tail].map((group) => Number.parseInt(group, 16));
  if (halves.length === 2) {
    // `::` stands for at least one zero group, so eight-minus-one is the cap.
    if (nums.length > 7) return null;
    const headNums = head.map((g) => Number.parseInt(g, 16));
    const tailNums = tail.map((g) => Number.parseInt(g, 16));
    return [...headNums, ...new Array(8 - nums.length).fill(0), ...tailNums];
  }
  return nums.length === 8 ? nums : null;
}

/**
 * An IPv6 literal whose last colon-separated part is a dotted IPv4, rewritten
 * with that IPv4 as two hex groups. Anything else is returned unchanged; null
 * when the quad is not a well-formed IPv4 address (parent normalizeDottedTail).
 */
function normalizeDottedTail(address) {
  const cut = address.lastIndexOf(':');
  if (cut === -1) return address;
  const tail = address.slice(cut + 1);
  if (!tail.includes('.')) return address;
  const quad = v4ToInt(tail);
  if (quad === null) return null;
  const high = ((quad >>> 16) & 0xffff).toString(16);
  const low = (quad & 0xffff).toString(16);
  return `${address.slice(0, cut + 1)}${high}:${low}`;
}

/**
 * Returns true when `host` resolves to a private/loopback/link-local space
 * we never want to fetch. Covers (PR-3, expanded in CAR-286 / parent #7367):
 *   - RFC1918 ranges 10/8, 172.16/12, 192.168/16
 *   - Loopback 127/8 (entire range, not just 127.0.0.1)
 *   - Link-local 169.254/16 — the AWS IMDS endpoint 169.254.169.254 lives here
 *   - 0.0.0.0/8 "this network", CGNAT 100.64/10, benchmark 198.18/15,
 *     IETF protocol assignments 192.0.0.0/24, multicast 224.0.0.0/4,
 *     reserved 240/4 (incl. the 255.255.255.255 broadcast)
 *   - IPv6 loopback ::1, unspecified ::, ULA fc00::/7, link-local fe80::/10,
 *     multicast ff00::/8
 *   - NAT64 — the well-known 64:ff9b::/96 (RFC 6052) is classified by the
 *     embedded IPv4 host (its last 32 bits); the rest of 64:ff9b::/16, the
 *     local-use 64:ff9b:1::/48 included, is refused without unwrapping
 *   - IPv4-mapped ::ffff:a.b.c.d and IPv4-compatible ::a.b.c.d — classified by
 *     the embedded IPv4 host, in hex, dotted and expanded spellings
 *   - IPv4-translated ::ffff:0:a.b.c.d (RFC 2765)
 *   - 6to4 2002::/16 — classified by the embedded gateway IPv4 (RFC 3056)
 *   - localhost / *.localhost suffix
 * The IPv6 half is judged from the EXPANDED groups (expandV6 +
 * normalizeDottedTail, the parent's rewrite), so any spelling IPv6 allows —
 * `::ffff:0:7f00:1`, `64:ff9b:1::7f00:1`, `2002::7f00:1` — classifies the same
 * address as the compressed one.
 *
 * CONTRACT (kept, deliberate): unlike the parent's isBlockedAddress — which
 * takes an already-resolved literal and fails closed — this function takes a
 * HOSTNAME (`new URL().hostname`, a dns.lookup answer): a non-IP string is
 * simply not a private address, and `new URL()` normalises the non-canonical
 * IPv4 spellings (127.1, 2130706433, 0177.0.0.1) before this classifier sees
 * them. A four-part all-numeric string that is NOT a canonical quad is still
 * refused: a spelling a connector reads differently than this classifier is
 * the bypass it exists to close.
 *
 * Used both by isValidJobUrl (string-level) and by the DNS-rebinding guards
 * after DNS resolution to defeat DNS-rebinding (PR-3).
 */
export function isPrivateOrLoopbackHost(host) {
  if (!host || typeof host !== 'string') return false;
  let h = host.toLowerCase().trim();
  if (h.startsWith('[') && h.endsWith(']')) h = h.slice(1, -1);
  // A fully-qualified name may end in a dot: `localhost.` (which the URL parser
  // keeps as-is) names the same host as `localhost`.
  h = h.replace(/\.+$/, '');
  if (h === 'localhost' || h.endsWith('.localhost')) return true;

  if (!h.includes(':')) {
    // Four numeric dot-separated parts is IPv4 notation, canonical or not.
    // Anything else is a hostname: not a private address.
    const parts = h.split('.');
    if (parts.length !== 4 || !parts.every((part) => /^\d+$/.test(part))) return false;
    const quad = v4ToInt(h);
    return quad === null ? true : inBlockedV4Range(quad);
  }

  // An RFC 4007 zone id (`fe80::1%eth0`) is scope metadata, not part of the
  // address — strip it before parsing, like the parent does.
  const addr = h.split('%')[0];
  const normalized = normalizeDottedTail(addr);
  if (normalized === null) return true; // a malformed quad is not safe to guess at
  const groups = expandV6(normalized);
  if (!groups) return true; // not a well-formed literal: refuse to guess
  const v4At = (high, low) => `${groups[high] >> 8}.${groups[high] & 0xff}.${groups[low] >> 8}.${groups[low] & 0xff}`;
  // IPv4-mapped (::ffff:a.b.c.d) and IPv4-compatible (::a.b.c.d) addresses
  // reach the embedded IPv4 host, so classify them by that host — in any
  // spelling IPv6 allows.
  if (groups[0] === 0 && groups[1] === 0 && groups[2] === 0 && groups[3] === 0
    && groups[4] === 0 && groups[5] === 0xffff) {
    return isPrivateOrLoopbackHost(v4At(6, 7));
  }
  if (groups[0] === 0 && groups[1] === 0 && groups[2] === 0 && groups[3] === 0
    && groups[4] === 0 && groups[5] === 0 && (groups[6] !== 0 || groups[7] !== 0)) {
    return isPrivateOrLoopbackHost(v4At(6, 7));
  }
  // NAT64 (parent #7367 follow-up, CAR-351). On an IPv6-only network with
  // DNS64 the resolver synthesizes 64:ff9b::a.b.c.d for every IPv4-only host,
  // so a public job board resolves here, and refusing the prefix wholesale
  // made every such board unreachable. The well-known 64:ff9b::/96 (RFC 6052)
  // carries the IPv4 in its last 32 bits: judge that address, as 6to4 is
  // below, so 64:ff9b::7f00:1 (loopback) and 64:ff9b::a9fe:a9fe (metadata)
  // stay refused. The rest of 64:ff9b::/16, the local-use 64:ff9b:1::/48
  // (RFC 8215) included, embeds the IPv4 at a position that depends on the
  // operator's prefix length, so it is still refused rather than guessed at.
  if (groups[0] === 0x0064 && groups[1] === 0xff9b) {
    if (groups[2] === 0 && groups[3] === 0 && groups[4] === 0 && groups[5] === 0) {
      return isPrivateOrLoopbackHost(v4At(6, 7));
    }
    return true;
  }
  // 6to4 (2002::/16) embeds the gateway's IPv4 in groups 1-2. Judge that
  // address: a 6to4 tunnel to a public host is not the threat, and blocking
  // the prefix wholesale would refuse ordinary public postings.
  if (groups[0] === 0x2002) return isPrivateOrLoopbackHost(v4At(1, 2));
  // IPv4-translated (::ffff:0:a.b.c.d, RFC 2765) is 0:0:0:0:ffff:0:a.b.c.d,
  // one group further left than the IPv4-mapped form handled above.
  if (groups[0] === 0 && groups[1] === 0 && groups[2] === 0 && groups[3] === 0
    && groups[4] === 0xffff && groups[5] === 0) {
    return isPrivateOrLoopbackHost(v4At(6, 7));
  }
  // The unspecified address and loopback, judged from the groups: `::`,
  // `::0:0`, `::0.0.0.0` and `0:0:0:0:0:0:0.0.0.0` are one address written
  // four ways.
  if (groups.every((group) => group === 0) || normalized === '::1') return true;
  if (/^f[cd]/.test(normalized)) return true;     // fc00::/7 unique local
  if (/^fe[89ab]/.test(normalized)) return true;  // fe80::/10 link-local
  if (/^ff/.test(normalized)) return true;        // ff00::/8 multicast
  return false;
}

/**
 * Validate a string as a job-posting URL. Defends against:
 *   - bare strings ("not-a-url") that slip past scheme checks because
 *     they have no scheme to reject (FIX-M7)
 *   - templating chars < > " ' ` \\ that hint at injection attempts
 *   - non-http(s) schemes (javascript:, data:, file:, ftp:, vbscript:)
 *   - loopback / RFC1918 / link-local / CGNAT hostnames — a public job
 *     board is never on a private network, so anything pointing inward
 *     is almost certainly a misconfig or SSRF probe (PR-3 expanded the
 *     range from just localhost/::1 to the full private-IP set incl. AWS
 *     IMDS 169.254.169.254 and 0.0.0.0)
 *   - obviously bogus length: <10 chars (a real URL needs at least
 *     "http://x.x") or >2000 chars (typical browser cap, anything
 *     longer is a paste mistake or a tracking-blob explosion)
 */
/**
 * Paired URL-templating syntaxes that the route-level error message
 * ("contain no script or template characters") explicitly promises to
 * reject. ASP/EJS (`<%…%>`) is already covered by the `[<>"'`\\\s]` gate
 * because both `<` and `>` are blocked. JS template literals (`${…}`)
 * and Mustache/Handlebars (`{{…}}`) use only `$` / `{` / `}` and slipped
 * through pre-v1.58.7 (NEW-2). We block only *paired* forms — a bare
 * `}` appears in legitimate URLs occasionally; only the un-escaped
 * opener+closer of a templating placeholder is a real risk signal.
 */
const TEMPLATE_PATTERNS = [
  /\$\{[^}]*\}/,    // JS template literal:    ${…}
  /\{\{[^}]*\}\}/,  // Mustache / Handlebars:  {{…}}
];

function hasTemplatePlaceholder(url) {
  return TEMPLATE_PATTERNS.some((re) => re.test(url));
}

export function isValidJobUrl(input) {
  if (typeof input !== 'string') return false;
  const url = input.trim();
  if (url.length < 10 || url.length > 2000) return false;
  if (/[<>"'`\\\s]/.test(url)) return false;
  // NEW-2 (v1.58.7) — error message says "contain no script or
  // template characters". `<%…%>` is caught by the bracket-char gate
  // above, but `${…}` and `{{…}}` were not. Reject paired placeholders
  // so the message matches reality (and we get a slight hardening
  // against URL-templating injection attempts as a side benefit).
  if (hasTemplatePlaceholder(url)) return false;
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) return false;
  if (!parsed.hostname) return false;
  if (isPrivateOrLoopbackHost(parsed.hostname)) return false;
  return true;
}

/**
 * Sanitize a request-path component (`:name` / `:slug` route parameters)
 * before joining it onto a project-relative directory. v1.20.1 (H-4)
 * consolidates the previously-duplicated `.replace(/[^\w\-.]/g, '')`
 * pattern that lived in 10 call sites across `routes/`.
 *
 * The bare-regex form kept `.` characters — so `..pdf`, `....md`,
 * leading-dot names survived. There was no `/` in the allowed set
 * (escape from `output/` is impossible), but the duplication invited
 * regression by copy-paste. This helper also:
 *   - strips leading dots / dot-runs (`.`, `..`, `...`)
 *   - collapses internal dot-runs (`foo..bar` → `foo.bar`)
 *   - caps length at 200 chars
 *   - returns an empty string when no usable characters remain
 *
 * Callers MUST check for the empty-string result and return a 400.
 *
 * @param {string|null|undefined} s — raw `req.params.name` / `:slug`
 * @returns {string} — safe name, or `''` if input contained no allowed chars
 */
export function sanitizePathName(s) {
  return String(s || '')
    .replace(/[^\w\-.]/g, '')   // allow only \w, hyphen, dot
    .replace(/^\.+/, '')         // no leading "." or ".." prefixes
    .replace(/\.{2,}/g, '.')     // collapse internal "..."
    .slice(0, 200);
}

/**
 * Sanitize a job-description text before it joins a prompt destined for
 * an LLM. Removes:
 *   - control bytes (NUL, ANSI escapes, etc.) that would confuse downstream
 *     terminals or trigger silent string-mangling in tooling
 *   - script tags, which neither contribute meaning nor belong in a JD
 *   - leading/trailing whitespace
 * Caps length at 50 KB — JDs over that size are paste mistakes, not real
 * postings, and bloat the prompt for no upside.
 */
export function sanitizeJobDescription(input) {
  if (typeof input !== 'string') return '';
  let s = input
    .replace(/\x1B\[[0-9;]*m/g, '')         // ANSI color escapes
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, ''); // control chars (keep \t \n \r)
  // Script spans (`<script …>…</script >`) go through the linear scanner — the
  // equivalent lazy regex was quadratic on a run of unclosed `<script`.
  s = stripPairedTag(s, 'script', true).trim();
  if (s.length > 50_000) s = s.slice(0, 50_000);
  return s;
}

/**
 * Strip dangerous patterns from CV markdown before persisting.
 * Defense-in-depth — the client-side renderer also escapes everything,
 * but neutralizing the file at rest protects any consumer that bypasses
 * the renderer (e.g. raw `cat cv.md`, third-party tools, future endpoints).
 *
 * FULL-R4: the strip must never CORRUPT ordinary prose. Two rules make
 * that hold:
 *   - Dangerous schemes are renamed to the inert `data-blocked:` only in
 *     real link/attribute contexts (markdown inline link `](…)`, markdown
 *     reference definition `[ref]: …`, `href=`/`src=` attributes) — never
 *     on bare prose, so «JavaScript: React, Node» survives a save.
 *   - Entities are NOT decoded in place (the old in-place decoder
 *     permanently rewrote `R&amp;D` → `R&D`, `&lt;T&gt;` → `<T>`,
 *     `&#36;` → `$`). Detection runs on a decoded scratch copy and the
 *     cut is made back in the original text, so prose entities survive
 *     byte-identical while an encoded `<script>` payload is still found
 *     and removed.
 */
export function stripDangerousMarkdown(text) {
  if (!text) return '';
  let s = String(text).replace(/\x00/g, '');
  // Apply the edit pass repeatedly until the string stops changing (bounded).
  // A single pass can REVEAL a new match — e.g. `<scr<script></script>ipt>` or a
  // nested `<sty<style></style>le>` — so run to a fixed point (CodeQL
  // incomplete-multi-character-sanitization). The end-tag patterns use `[^>]*>`
  // (not `\s*>`) so `</script foo>` / `</script\n bar>` are also removed
  // (CodeQL bad-tag-filter).
  let prev;
  let passes = 0;
  do { prev = s; s = applyDangerousEdits(s); } while (s !== prev && ++passes < 8);
  // Final belt (v1.111.0; output form hardened in the FULL-R4 re-review):
  // the loop removes well-formed dangerous tags AND `<tag …>` openers that
  // carry a closing `>`. What can still survive is a *truncated* opener
  // with no `>` at all — e.g. a payload ending in `<script` or `<iframe`.
  // Escape its `<` to `&amp;lt;` so the OUTPUT contains no `<` glyph a
  // single decode could turn back into a live tag (the old `&lt;` form
  // decoded straight back to `<script`, and re-saving the file rewrote it
  // a second time). Escaping the `<` is a COMPLETE sanitization (no
  // partial multi-character delimiter can be reconstructed downstream),
  // which closes the incomplete-multi-character-sanitization class at the
  // trust boundary.
  // CAR-90: one FLAT character class, not `\s*\/?\s*`. The old shape carried a
  // nested quantifier (two `\s*` runs around an optional `\/` over the SAME
  // whitespace run), so `<` + 100k spaces split the run O(k²) ways — ~16s of
  // blocked event loop through /api/cv/import. A single-class run has no
  // ambiguity to backtrack (per-`<` work is bounded by its own following run,
  // and runs are disjoint → linear overall). Same openers escaped; the only
  // widening is extra slashes (`< //script`), which is the safe direction.
  s = s.replace(/<(?=[\s/]*(?:script|iframe|object|embed|style|form|svg)\b)/gi, '&amp;lt;');
  // Same belt for event-handler attributes: the strip loop is capped at 8
  // passes, so nesting deeper than that could leave an `on…=` behind. Rename
  // what survives to an inert `data-blocked=`; the replacement cannot
  // re-form `<whitespace>on…=`, so one pass is complete. Scoped to tag
  // regions (see handlerSpansInTagRegions) so prose `one = 1` is not
  // rewritten.
  s = applySpans(s, handlerSpansInTagRegions(s), null, null);
  return s;
}

const DANGEROUS_TAGS = ['script', 'iframe', 'object', 'style', 'form', 'svg'];

// Scheme alternation shared by the link/attribute contexts. Dangerous
// schemes are RENAMED to the inert `data-blocked:` (not deleted) — same
// rename-not-delete reasoning as the `on…=` handlers below.
//
// Control characters that URL parsers strip anywhere inside a URL make a
// scheme live even when spelled `java&Tab;script:` / `java&NewLine;script:`
// — so the scheme token tolerates [\t\n\r] between its letters. The
// letters stay MANDATORY between the runs (no ambiguous quantifier splits
// — linear per attempt), and line STRUCTURE is never crossed: the token
// starts with a letter, so a blank line still ends a reference definition.
const URL_CTL = '[\\t\\n\\r]';
const schemeWord = (word) => word.split('').join(URL_CTL + '*');
const SCHEME_RE =
  `(?:${schemeWord('javascript')}\\s*:|${schemeWord('vbscript')}\\s*:` +
  `|${schemeWord('data')}\\s*:\\s*${schemeWord('text')}\\s*\\/\\s*${schemeWord('html')})`;
// Every pattern keeps the SCHEME as its LAST capture group (the rename
// span is always `[matchEnd - schemeLength, matchEnd)`), and every
// whitespace run is separated from the next by a MANDATORY character
// (`(`, `<`, `]`, `:`, a quote, a list marker, a digit) — no pattern can
// backtrack a run O(k²) ways (the pre-review `(\s*=\s*["']?\s*)` shape
// was polynomial: `href=` + 100k spaces ≈ 109 s).
const SCHEME_CONTEXT_RES = [
  // [x](javascript:…) incl. the CommonMark angle-bracket destination
  // form [x](<javascript:…>).
  new RegExp(`\\]\\(\\s*(?:<\\s*)?(${SCHEME_RE})`, 'gi'),
  // <javascript:…> autolinks — CommonMark renders them as live links.
  new RegExp(`<\\s*(${SCHEME_RE})`, 'gi'),
  // Link reference definitions after any block-quote / list markers
  // (`> [r]:`, `- [r]:`, `1. [r]:`); the destination may sit on the next
  // line, but a definition ends at a BLANK line (CommonMark), so prose
  // below one is never touched.
  new RegExp(`^(?:[ \\t]*(?:>|[-*+]|\\d+[.)])[ \\t]*)*([ \\t]*\\[[^\\]\\n]*\\]:[ \\t]*(?:\\r?\\n[ \\t]*)?)(${SCHEME_RE})`, 'gim'),
  // Destination-carrying HTML attributes; the optional quote is anchored
  // INSIDE the optional group so adjacent whitespace runs stay unambiguous,
  // and a quoted value may start on the next line (browsers strip the
  // leading newline).
  new RegExp(`\\b(href|src|action|formaction|xlink:href|data|poster|background)(\\s*=\\s*(?:["'][ \\t\\r\\n]*)?)(${SCHEME_RE})`, 'gi'),
  // <meta http-equiv=refresh content="…url=javascript:…"> — the value
  // scan is bounded by the closing quote (or whitespace/`>` unquoted)
  // and only a `content=` occurrence starts one.
  new RegExp(`\\bcontent\\s*=\\s*(?:"[^"]*?|'[^']*?|[^\\s>]*?)\\burl\\s*=\\s*(?:["'][ \\t\\r\\n]*)?(${SCHEME_RE})`, 'gi'),
];
const HANDLER_RE = /([\s/"'])(on[a-z]+)(\s*=)/gi;
// Entity variant: OPENERS only. An encoded closer (`&lt;/script&gt;`) is
// inert on its own — and when it completes a real opener, the mapped cut
// above removes the whole span — so re-escaping it would only make the
// stored text drift on every re-save (`&lt;` → `&amp;lt;`).
const ENTITY_OPENER_ESCAPE_RE = /<(?=[\s]*(?:script|iframe|object|embed|style|form|svg)\b)/gi;
// Scratch-decode set: the six XSS-rewriting forms plus the HTML5 named
// entities that complete a scheme (`javascript&colon;`, `java&Tab;script:`).
// Detection-only — stored prose is never rewritten.
const ENTITY_RE = /&(?:#[xX]([0-9a-fA-F]+)|#([0-9]+)|(lt|gt|quot|amp|colon|Tab|NewLine));/gi;

/**
 * One edit pass — the steps run SEQUENTIALLY on the evolving string (the
 * old pass semantics): a cut can REVEAL a construct for a later step in
 * the same pass (`<scr<script></script>ipt>` — the paired cut reveals
 * `<script>`, which the dangling-opener step then removes). Detection for
 * every step runs on a decoded scratch view of the CURRENT string and the
 * edit is cut/renamed back in the original, so prose entities survive.
 * The decode is cached: a step that edits nothing leaves `s` unchanged,
 * so the following step reuses it (typically one decode per pass).
 */
function applyDangerousEdits(s0) {
  let s = s0;
  let cacheSrc = null;
  let cache = null;
  const decoded = () => {
    if (s !== cacheSrc) { cache = decodeForDetection(s); cacheSrc = s; }
    return cache;
  };
  const apply = (spans, srcStart = cache.srcStart, srcEnd = cache.srcEnd) => {
    s = applySpans(s, spans, srcStart, srcEnd);
  };
  // Tag removal is scanned, not matched with `<tag\b[\s\S]*?<\/tag[^>]*>`
  // regexes: a backtracking engine retries that lazy span from EVERY
  // opener, so a run of unclosed `<script ` was quadratic (160 KB = 27 s
  // of blocked event loop through /api/cv/import). Same matches, linear
  // time. Each opener pairs with the FIRST closer after it (lazy); when
  // an opener has no closer, no later opener can have one either.
  for (const tag of DANGEROUS_TAGS) {
    const spans = pairedTagSpans(decoded().text, tag);
    if (spans.length) apply(spans);
  }
  let spans = openerSpans(decoded().text, /<embed\b/gi);
  if (spans.length) apply(spans);
  // Unclosed / dangling opener of an executable/embedding tag (no closing
  // tag in the input) — cut the opener so a later consumer can't complete it.
  spans = openerSpans(decoded().text, /<(?:script|iframe|object|style|form|svg)\b/gi);
  if (spans.length) apply(spans);
  // Scheme detection runs on the plain decoded view — control characters
  // are tolerated INSIDE the scheme token (see URL_CTL/schemeWord), never
  // stripped from the view, so line structure (blank lines) stays intact.
  spans = schemeSpans(decoded().text);
  if (spans.length) apply(spans);
  spans = handlerSpansInTagRegions(decoded().text);
  if (spans.length) apply(spans);
  const { srcStart, srcEnd } = decoded();
  if (srcStart) {
    spans = entityBeltSpans(cache.text, srcStart, srcEnd);
    if (spans.length) apply(spans);
  }
  return s;
}

/**
 * Cut/rename spans — `[start, end, replacement]` on the decoded text,
 * replacement `null` meaning "cut the span entirely" — sorted by start
 * (longest first at a tie), overlaps dropped, applied left to right.
 * Mapping is monotone (a decoded unit never maps backwards), so spans
 * disjoint on the decoded text stay disjoint in the original.
 */
function applySpans(s, spans, srcStart, srcEnd) {
  if (spans.length === 0) return s;
  const edits = spans
    .map(([a, b, rep]) => ({
      start: srcStart ? srcStart[a] : a,
      end: srcStart ? srcEnd[b - 1] : b,
      rep,
    }))
    .sort((x, y) => x.start - y.start || (y.end - y.start) - (x.end - x.start));
  let out = '';
  let pos = 0;
  for (const e of edits) {
    if (e.start < pos) continue; // overlaps an edit already applied
    out += s.slice(pos, e.start);
    if (e.rep !== null) out += e.rep;
    pos = e.end;
  }
  return out + s.slice(pos);
}

/** Paired `<tag …>…</tag …>` spans on the decoded text. */
function pairedTagSpans(d, tag) {
  const open = new RegExp(`<${tag}\\b`, 'gi');
  const close = new RegExp(`<\\/${tag}`, 'gi');
  const spans = [];
  let pos = 0;
  for (;;) {
    open.lastIndex = pos;
    const o = open.exec(d);
    if (!o) break;
    const end = closerEnd(d, close, o.index + o[0].length, false);
    if (end === -1) break;
    spans.push([o.index, end, null]);
    pos = end;
  }
  return spans;
}

/** Each `opener … >` (what `<opener[^>]*>` removes), as spans, linear time. */
function openerSpans(d, opener) {
  const spans = [];
  opener.lastIndex = 0;
  for (let m = opener.exec(d); m; m = opener.exec(d)) {
    const gt = d.indexOf('>', m.index + m[0].length);
    if (gt === -1) break; // no `>` after this opener — none after any later one either
    spans.push([m.index, gt + 1, null]);
    opener.lastIndex = gt + 1;
  }
  return spans;
}

/** Dangerous schemes in link/attribute contexts → `data-blocked:` spans. */
function schemeSpans(d) {
  const spans = [];
  for (const re of SCHEME_CONTEXT_RES) {
    re.lastIndex = 0;
    for (let m = re.exec(d); m; m = re.exec(d)) {
      const end = m.index + m[0].length;
      spans.push([end - m[m.length - 1].length, end, 'data-blocked:']);
    }
  }
  return spans;
}

/**
 * `<tag …>` opener regions in `d`, found by a linear quote-aware scan (a
 * `>` inside a quoted attribute value does not end the tag). An unclosed
 * opener swallows the rest of the view — exactly how an HTML parser
 * discards it.
 */
function tagRegions(d) {
  const regions = [];
  let i = d.indexOf('<');
  while (i !== -1) {
    const c1 = d[i + 1];
    if (c1 !== undefined && /[a-zA-Z/!?]/.test(c1)) {
      let quote = null;
      let end = -1;
      for (let j = i + 1; j < d.length; j += 1) {
        const ch = d[j];
        if (quote) {
          if (ch === quote) quote = null;
        } else if (ch === '"' || ch === "'") {
          quote = ch;
        } else if (ch === '>') {
          end = j + 1;
          break;
        }
      }
      if (end === -1) break;
      regions.push([i, end]);
      i = d.indexOf('<', end);
    } else {
      i = d.indexOf('<', i + 1);
    }
  }
  return regions;
}

/**
 * `on…=` handler renames INSIDE `<tag …>` regions only: an event handler
 * is only live inside tag syntax, and the previous whole-document rename
 * corrupted ordinary prose («- one = 1» → «- data-blocked = 1»). Works on
 * the decoded view, so entity-encoded tags are covered.
 */
function handlerSpansInTagRegions(d) {
  const spans = [];
  for (const [from, to] of tagRegions(d)) {
    HANDLER_RE.lastIndex = 0;
    const region = d.slice(from, to);
    for (let m = HANDLER_RE.exec(region); m; m = HANDLER_RE.exec(region)) {
      const start = from + m.index + m[1].length;
      spans.push([start, start + m[2].length, 'data-blocked']);
    }
  }
  return spans;
}

/**
 * The literal-`<` belt at the end of stripDangerousMarkdown only sees raw
 * text. A `<` that exists only AFTER entity decoding (`&lt;script src=…`
 * with no `&gt;`) would survive it and come back to life under a naive
 * single decode — so re-escape its ENTITY source here (`&lt;` →
 * `&amp;lt;`). A cut span covering the same `<` wins (applySpans drops the
 * overlap), so live tags are still removed whole.
 */
function entityBeltSpans(d, srcStart, srcEnd) {
  const spans = [];
  ENTITY_OPENER_ESCAPE_RE.lastIndex = 0;
  for (let m = ENTITY_OPENER_ESCAPE_RE.exec(d); m; m = ENTITY_OPENER_ESCAPE_RE.exec(d)) {
    const i = m.index;
    if (srcEnd[i] - srcStart[i] === 1) continue; // literal `<` — the raw belt owns it
    spans.push([i, i + 1, '&amp;lt;']);
  }
  return spans;
}

/**
 * Remove every `<tag …>…</tag …>` span — what the lazy regex
 * `<tag\b[\s\S]*?<\/tag[^>]*>` removes (with `strictClose`, the closer is
 * `</tag\s*>` instead) — in linear time. Each opener pairs with the FIRST
 * closer after it; when an opener has no closer, no later opener can have one
 * either, so the scan stops and leaves the rest to the dangling-opener pass.
 * @param {string} s
 * @param {string} tag  lower-case tag name (a literal, never user input)
 * @param {boolean} [strictClose]
 */
function stripPairedTag(s, tag, strictClose = false) {
  const open = new RegExp(`<${tag}\\b`, 'gi');
  const close = new RegExp(`<\\/${tag}`, 'gi');
  let out = '';
  let pos = 0;
  for (;;) {
    open.lastIndex = pos;
    const o = open.exec(s);
    if (!o) break;
    const end = closerEnd(s, close, o.index + o[0].length, strictClose);
    if (end === -1) break;
    out += s.slice(pos, o.index);
    pos = end;
  }
  return pos === 0 ? s : out + s.slice(pos);
}

/** Index just past the first acceptable closer at or after `from`, or -1. */
function closerEnd(s, close, from, strict) {
  close.lastIndex = from;
  for (let c = close.exec(s); c; c = close.exec(s)) {
    let i = c.index + c[0].length;
    if (!strict) {
      const gt = s.indexOf('>', i);
      return gt === -1 ? -1 : gt + 1;
    }
    while (i < s.length && /\s/.test(s[i])) i += 1;
    if (s[i] === '>') return i + 1;
  }
  return -1;
}

/**
 * Decode entities into a SCRATCH copy used ONLY for detection (FULL-R4 —
 * the old decoder rewrote the stored text in place, permanently mangling
 * `R&amp;D` → `R&D` on every save). Returns the decoded text plus, for
 * every UTF-16 unit of it, the `[start, end)` range in the ORIGINAL it
 * was produced from: plain characters map 1:1, every character of an
 * entity maps to the whole `&…;` span. When `s` holds no `&` the maps
 * are `null` and the decoded text IS `s` (fast path — indices are
 * already original coordinates).
 *
 * Same single-decode semantics as the old in-place decoder, with the
 * entity set extended for detection only: the six XSS-rewriting forms
 * (`&lt;` `&gt;` `&quot;` `&amp;` `&#NNN;` `&#xHH;`) plus the HTML5
 * named entities that complete a scheme (`&colon;` `&Tab;` `&NewLine;`).
 * Decoding every named entity would still be wrong — and rewriting
 * `&copy;` to `©` in the stored text was exactly the FULL-R4 corruption;
 * here nothing decoded ever reaches the output. A scan consumes each
 * entity once and never re-scans its output, so `&amp;lt;` yields the
 * literal TEXT `&lt;` (not `<`) — exactly what the old replace-chain's
 * `&amp;`-last ordering produced. Invalid numeric entities are dropped,
 * as before.
 */
function decodeForDetection(s) {
  if (!s.includes('&')) return { text: s, srcStart: null, srcEnd: null };
  const chars = [];
  const starts = [];
  const ends = [];
  let pos = 0;
  ENTITY_RE.lastIndex = 0;
  for (let m = ENTITY_RE.exec(s); m; m = ENTITY_RE.exec(s)) {
    for (let i = pos; i < m.index; i += 1) { // plain run before the entity
      chars.push(s[i]); starts.push(i); ends.push(i + 1);
    }
    const dec = decodedEntity(m);
    for (let k = 0; k < dec.length; k += 1) { // per UTF-16 unit (astral chars are 2)
      chars.push(dec[k]); starts.push(m.index); ends.push(m.index + m[0].length);
    }
    pos = m.index + m[0].length;
  }
  for (let i = pos; i < s.length; i += 1) {
    chars.push(s[i]); starts.push(i); ends.push(i + 1);
  }
  return { text: chars.join(''), srcStart: starts, srcEnd: ends };
}

/** Decoded text of one entity match ('' for an invalid numeric, as before). */
function decodedEntity(m) {
  if (m[1] !== undefined) {
    const code = parseInt(m[1], 16);
    return Number.isFinite(code) && code > 0 && code < 0x10ffff ? String.fromCodePoint(code) : '';
  }
  if (m[2] !== undefined) {
    const code = parseInt(m[2], 10);
    return Number.isFinite(code) && code > 0 && code < 0x10ffff ? String.fromCodePoint(code) : '';
  }
  switch (m[3].toLowerCase()) { // named forms match case-insensitively
    case 'lt': return '<';
    case 'gt': return '>';
    case 'quot': return '"';
    case 'colon': return ':';
    case 'tab': return '\t';
    case 'newline': return '\n';
    default: return '&'; // amp
  }
}
