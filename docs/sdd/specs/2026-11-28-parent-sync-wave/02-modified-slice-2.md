# Upstream sync scope — MODIFIED providers, slice 2 (`recruitee` … `wttj`, 27 slugs)

Range: `eaa74c4b..upstream/main` (= `e1987a97`, 703 commits; `eaa74c4b` is an ancestor of `upstream/main`).
Parent: `career-ops` · Port: `web-ui`.
Method: read-only. Per slug: `git log` + `git diff` on `providers/<slug>.mjs`, then the web-ui mirror
`web-ui/server/lib/sources/<slug>.mjs`, its adapter `web-ui/server/lib/portals/adapters/<slug>.mjs`, and the
parent's test diffs. No test suite was run, no file in either repo was touched.
All 27 slugs have BOTH a web-ui source and a web-ui adapter.

> STATUS: first full draft written before final line-level verification. Items marked `VERIFY` are
> confirmed or corrected in the "Verification log" at the end.

## 0. Contract facts that drive the classification (verified in web-ui)

These were established first because several upstream PRs only make sense against them.

1. **Row schema differs.** A web-ui scan row is
   `{ id, title, company, url, salary: <string>, location, isRemote, workplaceType, relocates, date, snippet, description, source, language? }`
   (e.g. `web-ui/server/lib/sources/recruitee.mjs:294-312`). The parent's Job is
   `{ title, url, location, company, description?, postedAt?, salary?: {min,max,currency,period,posted}, language?, listingIdentity?, department?, team?, employmentType? }`.
   - `salary` is a **display string** in web-ui (lever: `"120000–150000 USD"`, `sources/lever.mjs:115-119`). A client-side
     range filter parses it (`public/js/lib/skills.js` `parseSalaryRange`, `tests/salary-filter.test.mjs`).
   - `workplaceType` is Remote/Onsite/Hybrid (where the work is done), NOT employment type.
2. **No employment-type field or filter exists in web-ui.** 0 hits for `employment_type|employmentType|jobType` in
   `en-scanner.mjs`, `scan-sanitize.mjs`, `location-filter.mjs`, `public/js/views/scan.js`. The parent's
   `employmentType` feeds `employment_type_filter` (portals.yml) and a history column (`scan.mjs:1548-1570, 5322`).
3. **No `department` / `team` row field is consumed in web-ui** (0 hits outside `sources/`, where it is only comment text
   or folded into `snippet`).
4. **`listingIdentity` IS an established web-ui pattern** — "the field rides the rows so the provider half of the contract
   is already here; web-ui's scanner dedups by URL key for now" (`sources/smartrecruiters.mjs:44-56`; also
   `workable.mjs:207-322`, `bamboohr.mjs:107-152`, `join.mjs:151-170`; tests exist for all four). Nothing outside
   `sources/` reads it yet → these are low-impact parity ports.
5. **Truncation contract is already in web-ui**: `web-ui/server/lib/board-truncation.mjs` exports
   `markTruncated(jobs, reason, {fetched, total})` and `boardTruncation()` reads the canonical `jobs.truncated` OR a legacy
   `<name>Truncated|Incomplete` tag. `en-scanner.mjs:820-826` turns any truncation into a "board only partly read" line and a
   `partialSources` entry. So every upstream "mark the board partial" PR maps to one `markTruncated(...)` call.
6. **The scanner calls sources with** `{ fetchImpl, signal, company, titleWanted, dedupIncludeLanguage, preferredLanguageRank? }`
   (`en-scanner.mjs:762-777`). It never passes `keywords`, `maxPages`, or any probe context.
7. **`opts.maxPages` is a dead hook in web-ui.** 0 callers set it (`rg "maxPages\s*:" server --glob '*.mjs'` outside
   `sources/` is empty). Every "probe must not report page-cap" PR (#7180 family) is therefore NO-PORT.
8. **No `queryScope` concept** (0 hits in `web-ui/server`).
9. **Transport error shape**: a non-2xx from `fetchText`/`fetchJson` throws `Error("HTTP <status> (<url>)")` with only
   `.status`, `.location`, `.retryAfter` (`http-json.mjs:404-411`). No body, no `cf-mitigated`, no `onResponse` hook.

## 1. Summary table

Legend — PORT: web-ui lacks it and it matters · ALREADY: web-ui has the equivalent · NO-PORT: parent-only concern ·
ADAPTER: URL detection / endpoint build must change. "ch" = logical changes counted.

| # | slug | ch | PORT | ALREADY | NO-PORT | ADAPTER | one-line gist |
|---|------|----|------|---------|---------|---------|---------------|
| 1 | recruitee | 4 | 2 | 0 | 2 | 0 | #7495 location loses city/Remote on single-place offers → PORT; #7309 listingIdentity → PORT-low; employment type/department → NO-PORT |
| 2 | remote-com | 1 | 1 | 0 | 0 | 0 | #7660 salary from `pay.rows` → PORT (web-ui writes `salary: ''`) |
| 3 | remoteok | 2 | 2 | 0 | 0 | 0 | #7605 mojibake repair → PORT; #7660 salary → PORT |
| 4 | remotive | 1 | 0 | 0 | 1 | 0 | #6967 employment type only → NO-PORT |
| 5 | remotli | 1 | 1 | 0 | 0 | 0 | #7384 linear tag strip → PORT |
| 6 | rexx | 1 | 0 | 0 | 1 | 0 | #7281 probe cap → NO-PORT (dead hook) |
| 7 | rheinmetall | 1 | 1 | 0 | 0 | 0 | #7384 linear tag strip → PORT |
| 8 | rippling | 3 | 2 | 0 | 1 | 0 | #7478 location-fanned rows not folded, country/Remote dropped → PORT-high; #6958 listingIdentity → PORT-low |
| 9 | schoolspring | 2 | 1 | 0 | 1 | 0 | #7135 page-cap is warn-only, never marked → PORT |
| 10 | sitemap | 5 | 5 | 0 | 0 | 0 | #7369 robots.txt Crawl-delay ignored → PORT (5 parts, one outside the slice) |
| 11 | smartrecruiters | 4 | 1 | 1 | 2 | 0 | #6989 throw-on-non-board ALREADY; #7346 hard cap 100→300 pages → PORT-low |
| 12 | softgarden | 3 | 2 | 0 | 0 | 1 | #7373 `javascript:` card href accepted → PORT (security); http→https upgrade → ADAPTER |
| 13 | successfactors | 4 | 2 | 0 | 1 | 1 | #7341 classic URLs must be left to a new provider → ADAPTER; RMK partials unmarked → PORT (intent) |
| 14 | teamtailor | 5 | 4 | 0 | 1 | 0 | #7340 stops at 100 postings → PORT-critical; #7810 first location only, Remote lost → PORT-high |
| 15 | techinasia | 2 | 1 | 1 | 0 | 0 | page-cap tag ALREADY (legacy); #7783 later-page failure unmarked → PORT |
| 16 | telegram-channel | 1 | 0 | 0 | 1 | 0 | #7281 probe cap warning → NO-PORT |
| 17 | tencent | 4 | 2 | 1 | 1 | 0 | #7040/#7129 partial reads unmarked → PORT; missing-total walk ALREADY in intent |
| 18 | tes | 1 | 0 | 0 | 1 | 0 | #7668/#7742 pure refactor → NO-PORT |
| 19 | thehub | 1 | 1 | 0 | 0 | 0 | #7043 failed pass unmarked → PORT (intent-level) |
| 20 | themuse | 5 | 4 | 0 | 0 | 1 | #6887/#7011 JSON API closed (404 today) → rewrite to /search → PORT-critical + ADAPTER |
| 21 | tkms | 1 | 1 | 0 | 0 | 0 | #7384 linear tag strip → PORT |
| 22 | torre | 1 | 0 | 0 | 1 | 0 | #7723/#7726 dead-code deletion → NO-PORT (retirement predates the sync point) |
| 23 | vdab | 1 | 1 | 0 | 0 | 0 | #6986 failed keyword unmarked → PORT |
| 24 | weworkremotely | 2 | 0 | 0 | 2 | 0 | #6967 employment type, #7745 `Job.country` → NO-PORT (no consumer in web-ui) |
| 25 | workable | 5 | 0 | 0 | 4 | 1 | #7498 `/j/` share link resolves to slug "j" → ADAPTER; rest NO-PORT `VERIFY` |
| 26 | workday | 2 | 1 | 0 | 1 | 0 | #7347 listingIdentity → PORT-low; #7313 facet-split carve-out → NO-PORT `VERIFY` |
| 27 | wttj | 2 | 0 | 0 | 2 | 0 | #7550 employment type, #7005 docs → NO-PORT |
| | **TOTAL** | **66** | **36** | **3** | **23** | **4** | |

## 2. Per-slug classification

### 1. recruitee — 4 changes (PORT 2 · NO-PORT 2)
Upstream PRs: `18e11459` #7309 · `1f83b7d5` #7495 · `5d1b3b45` #7550 · `c2a80684` #7611.

- **R1 · #7495 · PORT (medium-high) — `assembleLocation`: keep city and Remote on single-location offers.**
  Old: a flat `location` returned as-is with only the country appended; `city` was dropped whenever `location` was set, and
  `Remote` was dropped whenever any location existed. New: start from `location` (if any), then append `city`, `country`,
  `Remote` each when not already named (whole-word test for city/country, substring for remote).
  web-ui has the OLD logic verbatim at `web-ui/server/lib/sources/recruitee.mjs:226-241` (function `assembleLocation`).
  Fix: replace the single-place fallback with the 4-step fold. `containsWholeWord` already exists in the file (used at :236).
  Why it matters: `location` is what web-ui's location filter matches; a "Berlin"-city offer with a country-only
  `location`, or an `remote: true` offer naming an office, is missed today.
  Parent tests: `tests/providers/recruitee.test.mjs` (+177 lines) — the #7495 location cases.
- **R2 · #7309 · PORT (low) — `listingIdentity`.** New `recruiteeListingIdentity(slug, id)` (`{ats_provider:'recruitee', board_slug, posting_id}`,
  id must be a positive safe integer); `boardSlug` = first label of the board host, passed into the parser.
  web-ui `parseRecruiteeResponse` (`sources/recruitee.mjs:267`, rows built at :294-312) and `fetchRecruitee` (:337-353) lack it.
  Port per the `smartrecruiters.mjs:56/244/258` precedent. Low impact (see fact 4).
- **R3 · #7550 · NO-PORT — `employment_type_code` → `employmentType`.** web-ui has no employment-type field or filter (fact 2).
  Mapping if that ever lands: `"fulltime_permanent"→full_time, "parttime_fixed_term"→part_time, "contract"→contract, "internship"→internship, "freelance"→contract`.
- **R4 · #7611 · NO-PORT — `departmentTeamFields(j.department)` → `Job.department`.** No consumer in web-ui (fact 3).

### 2. remote-com — 1 change (PORT 1)
Upstream PR: `1d955ba0` #7660.

- **C1 · #7660 · PORT (medium) — salary from `pay.rows`.** New `parsePay(pay)`: read ONLY when `pay.rows` has exactly one
  row (several rows = pay by candidate region, unreadable); bounds must be number or numeric string and > 0; currency must be
  `^[A-Z]{3}$`; range per year; one-sided range fills the other bound.
  web-ui: `sources/remote-com.mjs:143-170` `parseRemoteJobs` never looks at `row.pay`; `normalize` at :173-188 hard-codes
  `salary: ''` (:179). Fix: add `parsePay`, carry it on the parsed row, render a string in `normalize`
  (lever format `"${min}–${max} ${currency}"`, `sources/lever.mjs:115-119`).
  Why it matters: Remote.com rows can never match web-ui's salary range filter today.
  Parent tests: `tests/providers/remote-com.test.mjs` (+42).

### 3. remoteok — 2 changes (PORT 2)
Upstream PRs: `b8359e11` #7605 · `1d955ba0` #7660.

- **K1 · #7605 · PORT (medium-high) — repair double-encoded feed text.** New `repairFeedText(value)`: when the value holds
  UTF-8 bytes exposed as Latin-1 code points (`[\u00c2-\u00f4][\u0080-\u00bf]` and nothing above U+00FF), re-decode with
  `TextDecoder('utf-8',{fatal:true, ignoreBOM:true})`; on failure or when already correct, return as is. Applied to
  `position`, `company`, `location`, `description`; rows whose repaired title is empty are dropped.
  web-ui `normalize()` at `sources/remoteok.mjs:119-141` uses the raw fields (:128, :129, :132, :138). Fix: add the helper
  and wrap those four reads; add `.filter((job) => job.title !== '')` after `.map(normalize)` (:116).
  Parent tests: `tests/providers/remoteok.test.mjs` (+42) — repaired and already-correct descriptions.
- **K2 · #7660 · PORT (medium) — salary.** `salary_min`/`salary_max` are USD per year, `0` when unstated; a boolean/array/
  object bound gives no value (a throw here used to drop the whole fetch). web-ui :131 hard-codes `salary: ''`.
  Parent tests: `tests/providers/remoteok.test.mjs`.

### 4. remotive — 1 change (NO-PORT 1)
Upstream PR: `3cacc0a8` #6967.

- **M1 · #6967 · NO-PORT — `job_type` → `employmentType`** (`full_time|part_time|contract|freelance|internship|other`;
  freelance→contract, other→nothing). web-ui has no employment-type field/filter (fact 2). `sources/remotive.mjs:114-128`
  is otherwise at parity (it already carries `salary` as the feed string, :119).

### 5. remotli — 1 change (PORT 1)
Upstream PR: `a4c62eb4` #7384.

- **L1 · #7384 · PORT (medium-low, DoS-class) — linear tag strip.** `/<[^>]*>/g` is quadratic on text with many `<` and no `>`
  (100,000 unclosed `<` took 3.2 s; time grows with the square of the length), so one malformed or hostile posting can stall a
  scan. Replacement: `/<[^>]*(>?)/g` with `(tag, close) => close ? ' ' : tag` — a run that never closes is consumed once and
  handed back unchanged; output on well-formed markup is identical.
  web-ui has the old pattern at `sources/remotli.mjs:109` (function `htmlToText`).
  Parent test: `tests/providers/linear-tag-strip.test.mjs` (new; fails any provider whose tag-strip body class can match `<`).
  NOTE: this fix applies to a server; web-ui is a long-lived Express server, so the stall blocks that event loop.

### 6. rexx — 1 change (NO-PORT 1)
Upstream PR: `5156dd48` #7281.

- **X1 · #7281 · NO-PORT — a probe never reports a cap** (`stopReason = probing ? 'probe-cap' : 'cap'`, was
  `probing && pagesToFetch < entryMaxPages`). The bug only fires under verify-portals' `ctx.maxPages: 1` probe.
  web-ui never passes `opts.maxPages` (fact 7), so `probing` is always false. The stale line is mirrored at
  `sources/rexx.mjs:466`; an optional 1-line parity edit, no behaviour change.
- Adjacent (NOT in this diff): web-ui's own `visibleText` at `sources/rexx.mjs:118-126` uses BOTH the lazy
  `<!--[\s\S]*?-->` regex and a looped `/<[^>]*>/g` — the two shapes #7384's message names as quadratic. The parent's rexx
  imports `visibleText` from `_html-to-text.mjs` instead.

### 7. rheinmetall — 1 change (PORT 1)
Upstream PR: `a4c62eb4` #7384.

- **H1 · #7384 · PORT (medium-low) — linear tag strip** in `clean()`. web-ui: `sources/rheinmetall.mjs:53`. Same fix as L1.

### 8. rippling — 3 changes (PORT 2 · NO-PORT 1)
Upstream PRs: `9f405c1d` #6958 · `8c943ae1` #7478 · `d08ff1f1` #7279.

- **P1 · #7478 · PORT (HIGH) — fold location-fanned rows per posting; keep country names.**
  Rippling's v2 board API fans ONE multi-location posting out into separate `items[]` entries that share the same `id` and
  `url` (live: one posting arrives as New York / Toronto / San Francisco). Old code emitted one row per item.
  New: `parseRipplingPageInto(json, company, slug, byUrl)` keys rows by posting URL (within a page AND across pages in
  `fetch()`), unions their locations (case-insensitive dedup, feed order), while `rawCount` stays `json.items.length` so
  pagination is unchanged; `finalizeRipplingJobs(byUrl)` sets `location = locs.join(' · ')`.
  New `formatLocation(l)`: `name` (with `country` appended on whole-word absence) else `city, state, country`; append
  `Remote` when `workplaceType === 'REMOTE'` and no place says so.
  web-ui has NONE of it: `normalize()` at `sources/rippling.mjs:115-161` maps one item to one row, `location` = names only
  (:130-135), `isRemote` is inferred from the location/title text (:137), and `id` is `rippling-${rawId || url}` (:142-143)
  so the fanned siblings get the SAME id with different single locations. `parseRipplingPage` (:171-178) and
  `fetchRippling` (:198-259, `jobs.push(...pageJobs)` at :247) have no cross-page fold.
  Fix: port `formatLocation`, `containsWholeWord`, the `byUrl` fold in both functions; with the `Remote` suffix present,
  the existing `REMOTE_RE` test at :137 starts to work for `workplaceType: REMOTE` rows.
  Why it matters: duplicate rows per posting, and the country is hidden from the location filter.
  Parent tests: `tests/providers/rippling.test.mjs` (+150).
- **P2 · #6958 · PORT (low) — `ripplingListingIdentity(slug, id)`** (string id kept exactly as typed; empty/padded/
  control-char slug or id → none). Same pattern as R2. web-ui has it nowhere in `sources/rippling.mjs`.
- **P3 · #7279 · NO-PORT — probe never counts as a cap** (`&& !probing`). Dead hook (fact 7). web-ui :255 mirrors the old line.

### 9. schoolspring — 2 changes (PORT 1 · NO-PORT 1)
Upstream PRs: `1fdac161` #7135 · `f142ad7e` #7278.

- **S1 · #7135 · PORT (medium) — mark the page-cap.** When the entry's own page ceiling cut a board that still had a full
  page, the provider only warned. New: `markTruncated(jobs, 'page-cap', { fetched: jobs.length })` so the scan logs the board
  partial instead of reachable.
  web-ui `fetchSchoolSpring` at `sources/schoolspring.mjs:307-312` warns only (the `if` at :309 is the same condition).
  Fix: import `markTruncated` from `../board-truncation.mjs` (not imported today) and call it inside that `if`.
  Parent tests: `tests/providers/schoolspring.test.mjs` (+27).
- **S2 · #7278 · NO-PORT — probe excluded by name** (`!(ctxMax > 0)` instead of `!(ctxMax > 0 && ctxMax < ceiling)`). Dead hook.

### 10. sitemap — 5 changes (PORT 5), all from `9945e3bd` #7369 "honour the Crawl-delay a robots.txt states"
One PR, five separable parts. `robotsAllows()` parses the Crawl-delay for our product token; the provider threw the value
away and paced at a fixed 250 ms. web-ui mirrors that exactly (`sources/sitemap.mjs`).

- **T1 · PORT (dependency, outside this slice) — parse Crawl-delay.** The parent's ROOT `robots-check.mjs` gained
  `crawlDelaySeconds(text, agent)` (own group's value, else `*`'s, else null; first value per group wins; non-numeric ignored)
  and `robotsAllows()` now returns `crawlDelay` on an allowed verdict (range diff: +48/−3).
  web-ui `web-ui/server/lib/robots-check.mjs` lists `'crawl-delay'` only as a known directive NAME (:81); its verdict is
  `{allowed, code, reason}` (:433). This must land first or T2–T5 have no value to read.
- **T2 · PORT (medium) — every request keeps the stated gap.** New exported `paceRequests(ctx, paceMs)`: a transport view whose
  `fetchText` waits first and stamps `last` in a `finally`. The root sitemap, each child sitemap and each detail page all go
  through it. web-ui: `readSitemap` (:419-432) and the detail fetch (:532) call `fetchTextWithRetry` directly.
- **T3 · PORT (medium; TIGHTENING) — refuse a delay too long to honour.** New exported `MAX_CRAWL_DELAY_S = 60` and
  `crawlDelayRefusal(rootVerdict)`; the refusal throws BEFORE the root sitemap is fetched.
  This ADDS a failure: a board whose robots.txt states Crawl-delay > 60 s now errors instead of being fetched faster than asked.
- **T4 · PORT (medium) — use the stated delay.** New exported `detailPaceMs(rootVerdict)` = `max(250, ceil(stated*1000))`;
  web-ui :89 `DETAIL_PACE_MS = 250` is unconditional.
- **T5 · PORT (medium) — one detail request at a time.** The parent dropped `DETAIL_BATCH = 3` + `Promise.all` (three at once
  then a pause violates "N seconds between requests") for a sequential loop, with the retry backoff floored at the pace
  (`{ baseDelayMs: paceMs, maxDelayMs: Math.max(8000, paceMs) }`). web-ui: :88 `DETAIL_BATCH = 3`, loop at :523-548.
  Parent tests: `tests/providers/sitemap-crawl-delay.test.mjs` (new, 7 cases).

### 11. smartrecruiters — 4 changes (PORT 1 · ALREADY 1 · NO-PORT 2)
Upstream PRs: `9c552c78` #6989 · `a67c68e7` #7346 · `5d1b3b45` #7550 · `c2a80684` #7611.

- **A1 · #6989 · ALREADY — throw on a response that is not a board.** The parent replaced `return []` with a throw when
  `json.content` is not an array. web-ui already throws: `sources/smartrecruiters.mjs:142-143`
  (`requireObject(raw, …)` + `requireArray(data.content, …)`), page 0 rethrows (:151), a later page keeps partials (:152-153).
  (The companion loop simplification `json.content.length < SR_PAGE_SIZE` has no web-ui counterpart: web-ui ends on an empty
  normalized batch, :162, which costs one extra request at most.)
- **A2 · #7346 · PORT (low) — `SR_HARD_MAX_PAGES` 100 → 300.** The public API serves offsets past 10,000 (one board listed
  25,125 on 2026-11-18); at 100 pages its reading could never be told complete. web-ui :27 is `100` (comment :19-22 says
  "10,000 postings"). One constant plus the comment; `:175-177` already interpolate it into the advice. Opt-in via entry `max_pages`.
  Parent tests: `tests/providers/smartrecruiters-page-cap.test.mjs`, `tests/providers/smartrecruiters.test.mjs`.
- **A3 · #7550 · NO-PORT — employment type** (`typeOfEmployment.label`, with `experienceLevel.id === 'internship'` winning).
- **A4 · #7611 · NO-PORT — `departmentTeamFields(j.department?.label)`.**
- web-ui already has the page-cap mark (:181-185, parent #6799) and `listingIdentity` (#6936).

### 12. softgarden — 3 changes (PORT 2 · ADAPTER 1)
Upstream PRs: `f7a50961` #7373 · `a4c62eb4` #7384.

- **G1 · #7373 · ADAPTER — `http:` entry is upgraded, not refused.** Parent `resolveWidgetUrl` accepts `https:`/`http:` and
  sets `u.protocol = 'https:'`, so an existing plaintext entry keeps working and stops fetching in the clear.
  web-ui `resolveWidgetUrl` at `sources/softgarden.mjs:43-57` returns `null` for anything but https (:51) — secure, but the
  entry is then NOT matched at all. The adapter `web-ui/server/lib/portals/adapters/softgarden.mjs` delegates both
  `matches()` and `buildEndpoint()` to this one function, so the edit lands there and the adapter file needs no change.
  This is a LOOSENING (entries that were silently unmatched start working), not a removal.
- **G2 · #7373 · PORT (medium; security) — reject a non-http(s) card href.** The card href is page-controlled; resolving
  `javascript:alert(1)//job/42` against the widget URL keeps its absolute scheme, and it satisfied the `/job/` match, so it
  became the posting URL verbatim. web-ui `parseWidget` at `sources/softgarden.mjs:98-104` has no scheme check (:101).
  Fix: keep the row only when `resolved.protocol` is `https:` or `http:`.
  Parent tests: `tests/providers/softgarden.test.mjs` (2 new checks).
- **G3 · #7384 · PORT (medium-low) — linear tag strip** in `clean()`. web-ui :37-39.

### 13. successfactors — 4 changes (PORT 2 · NO-PORT 1 · ADAPTER 1)
Upstream PRs: `866dae5b` #7062 · `95288770` #7341 · `a4c62eb4` #7384.
Structural note: **web-ui's port is RMK-only** — "This web-ui port carries only the RMK tile scraper (no CSB JSON fallback)"
  (`sources/successfactors.mjs:297-299`). The parent has two transports (RMK tiles, CSB JSON) with an RMK→CSB fallback.

- **F1 · #7062 · PORT (medium, INTENT-LEVEL) — a partial read must be marked `fetch-error`.** The diff hunk itself is CSB-only
  (`Promise.allSettled` batch: a failed page used to `break pages` and DISCARD its successful siblings; now it `continue`s,
  collects them, then breaks, and marks `'fetch-error'`). web-ui has no CSB batch loop, so the hunk does not map.
  The intent does: web-ui's RMK walk at `sources/successfactors.mjs:359-367` keeps partials on a mid-walk failure
  (a deliberate web-ui deviation — the parent's RMK `fetchRmk` has no catch and throws) but returns them unmarked, so a
  partially read board is presented as whole. Fix: set a flag in that `catch`, and after the loop
  `markTruncated(out, 'fetch-error', { fetched: out.length })`. Existing test to extend:
  `tests/sources-successfactors.test.mjs` "a mid-scan failure keeps partials".
- **F2 · #7062 · NO-PORT — the raised-limits re-read** (`[...full, ...missing]` → push + mark). Driven by a probe result (`probed`).
- **F3 · #7341 · ADAPTER — leave classic career URLs to the new provider.** New provider `providers/successfactors-classic.mjs`
  reads `career<N>.successfactors.(eu|com)/career?company=<ID>` (neither RMK nor CSB; both answer 404 there); the existing
  `detect()` now returns `null` for them via `isClassicCareerUrl(url)`.
  web-ui `web-ui/server/lib/portals/adapters/successfactors.mjs` `matches()` claims every `*.successfactors.(eu|com)` host
  (`SF_HOST_RE`, `sources/successfactors.mjs:31`) including classic ones, which then 404 under the RMK scraper.
  Fix: `matches()` returns false for a classic URL — ONLY in tandem with porting `successfactors-classic` (a NEW provider,
  owned by the new-providers scope); alone it just moves the failure. web-ui has no such source today.
  Parent tests: `tests/providers/successfactors-classic.test.mjs` (new, 374 lines).
- **F4 · #7384 · PORT (medium-low) — linear tag strip** in `clean()`. web-ui :157-159 (regex at :159).

### 14. teamtailor — 5 changes (PORT 4 · NO-PORT 1)
Upstream PRs: `0a9a1113` #7340 · `e7785337` #7810. web-ui's whole source is the pre-#7340 single-request version
(`sources/teamtailor.mjs:92-138`).

- **E1 · #7340 · PORT (CRITICAL) — walk the whole feed.** `/jobs.rss` serves only a tenant's FIRST 100 postings; any larger
  board was silently cut at 100. New: page with `?offset=` in steps of 100 until a short page (`?page=` is ignored by the
  server). Live: one tenant 100 → 383 postings, another 100 → 151. `PAGE_SIZE=100`, `DEFAULT_MAX_PAGES=20`, `MAX_PAGES_CAP=100`,
  entry `max_pages`, `INTER_PAGE_DELAY_MS=250`, retries, URL dedup across pages, raw-item count (before the parser drops rows)
  decides "short".
  web-ui `fetchTeamtailor` (:130-138) makes ONE request to `/jobs.rss` and returns. Fix: port the walk loop.
- **E2 · #7340 · PORT (medium) — a page that is not a whole RSS `<channel>` is a failed page**, not a short one
  (`isWholeChannel`; error on the first page, partial board on a later one). web-ui's shape guard (:93-95) only checks for an
  `<rss>`/`<channel>` opener, so a body cut off before `</channel>` reads as a short page = natural end.
- **E3 · #7340 · PORT (medium) — stop reasons + marks**: `cap` → `'page-cap'`, later-page failure → `'fetch-error'`,
  a full page of already-seen raw items → `'offset-ignored'` (the server ignored `?offset=`); each warns and `markTruncated`s.
  web-ui has no `markTruncated` import. A probe cap tying with `max_pages` is not a truncation — moot in web-ui.
- **E4 · #7780-equivalent · #7810 · PORT (HIGH) — every location, and the Remote of a remote one.** The feed lists each place
  as its own `<tt:location>` inside `<tt:locations>` and states the work model in `<remoteStatus>`. Old: first `tt:city` +
  first `tt:country` anywhere in the item, and `remoteStatus` used ONLY when no place was found. New `resolvePlaces(item)`
  reads each block on its own (so an empty `<tt:city/>` cannot pull the next place's markup in), dedups, joins with `" · "`;
  `resolveLocation(item, places)` appends `Remote` when `remoteStatus` is `fully`/`temporary` and no place says so.
  Live evidence in the commit: a København/Berlin/Eindhoven posting came out "København, Denmark"; six fully-remote Kry
  postings naming a Stockholm office came out "Stockholm, Sweden".
  **web-ui is worse than the parent's OLD code**: `parseTeamtailorFeed` :103 reads `tagText(item, 'teamtailor:location')` and
  :104 `teamtailor:department`, and never reads `remoteStatus`. The live feed uses the `tt:` namespace
  (`xmlns:tt="https://teamtailor.com/locations"`, tags `tt:locations/tt:location/tt:name|address|zip|city|country`,
  `tt:department`, `tt:role`, `remoteStatus`) — verified 2026-11-28 on `https://podimo.teamtailor.com/jobs.rss` (11 items),
  and it is what the parent's fixtures use. So on the real feed web-ui writes `location: ''` for every posting and
  `isRemote` only when the TITLE says so (:106). `snippet` (:118, from `teamtailor:department`) is likewise empty unless a
  `<category>` exists. Fix: port `resolvePlaces`/`resolveLocation`; set `isRemote`/`workplaceType` from the `Remote` marker.
  Parent tests: `tests/providers/teamtailor.test.mjs` (+351).
- **E5 · #7340 · NO-PORT — the walk's own wall-clock budget** (`WALK_END_MS`, `time-budget`). Sized to the 5-minute per-board
  watchdog of the parent's `scan-ats-full.mjs`; web-ui has its own per-entry timeout (`applyEntryTimeout`, `en-scanner.mjs:761`).

### 15. techinasia — 2 changes (PORT 1 · ALREADY 1)
Upstream PRs: `c282a459` #7136 · `1cc18d48` #7783.

- **I1 · #7136 · ALREADY — mark the page-cap.** web-ui sets the legacy tag `out.techinasiaTruncated = true` at
  `sources/techinasia.mjs:578`; `boardTruncation()` reads legacy `<name>Truncated` tags (fact 5). Canonicalising to
  `markTruncated(out, 'page-cap', { fetched: out.length })` is optional.
- **I2 · #7783 · PORT (medium-low) — mark a later-page failure.** New `fetchFailed` flag → `markTruncated(out, 'fetch-error', { fetched })`.
  web-ui :546-550 only logs and breaks; nothing tags the result. Fix: set a flag in that `catch` and mark at :578-579.
  Parent tests: `tests/providers/techinasia.test.mjs` (16 lines changed).

### 16. telegram-channel — 1 change (NO-PORT 1)
Upstream PR: `5156dd48` #7281.

- **Q1 · #7281 · NO-PORT — the cap warning is suppressed under a probe** (`&& ctx.maxPages == null`). It is a stderr line
  only; web-ui never passes `ctx.maxPages` (fact 7). `providers/telegram-channel.mjs` is listed as fork-divergent for web-ui,
  but the upstream change in range is only this line.
- Note (not in the diff): neither the parent nor web-ui marks a telegram-channel page-cap as a truncation; both only warn
  (web-ui `sources/telegram-channel.mjs:625`).

### 17. tencent — 4 changes (PORT 2 · ALREADY 1 · NO-PORT 1)
Upstream PRs: `b95543ee` #7040 · `484b322a` #7129 · `512dab33` #7721.

- **N1 · #7040 · PORT (medium) — mark a partial read when a later request fails.** web-ui `fetchTencent`
  (`sources/tencent.mjs:141-197`): the `catch` at :171-179 returns `[...seen.values()]` unmarked.
  Fix: `markTruncated([...seen.values()], 'fetch-error', { fetched: seen.size })`.
- **N2 · #7129 · PORT (medium) — mark the page-cap.** When `max_pages` ends a keyword on a FULL page (judged on the source's
  raw row count, not the filtered jobs), the parent sets `partialReason ??= 'page-cap'` and marks the result.
  web-ui has NO cap detection for tencent at all — the loop (:163-194) just ends at `maxPages` silently. Needs
  `parseTencentResponse` to also return `rawCount: posts.length`.
- **N3 · #7129 · ALREADY (in intent) — a missing total no longer ends the walk after page 1.** Parent: `total > 0 ? page*PAGE_SIZE >= total : rawCount < PAGE_SIZE`.
  web-ui :102 already reads a missing `Count` as `Infinity` and walks on to an empty page. Minor refinement available: end on a
  short RAW page (saves one request); no data difference.
- **N4 · #7721 · NO-PORT — `markKeywordScope(result, 'keywords', keywords)`** sets `jobs.queryScope`, which the parent's
  scan lists under "read through keyword queries only". web-ui's tencent does walk `company.keywords` (:145-147) but nothing
  in web-ui reads `queryScope` (fact 8).
- Parent tests: `tests/providers/tencent.test.mjs` (78 lines changed).

### 18. tes — 1 change (NO-PORT 1)
Upstream PR: `9f75f1b2` (#7668, #7742).

- **J0 · NO-PORT — refactor: move `hasControlChar()` to `_config-utils.mjs`.** Byte-identical behaviour. web-ui keeps its own
  inline definition in `sources/tes.mjs`; nothing to change. (web-ui already imports `markTruncated` here.)

### 19. thehub — 1 change (PORT 1)
Upstream PR: `b2edbfe2` #7043.

- **B1 · #7043 · PORT (medium-low, INTENT-LEVEL) — mark the board partial when a pass fails.** Parent: `markTruncated(jobs, 'fetch-error', { fetched })`
  when the region pass or the remote pass stopped on a failure. web-ui `fetchTheHub` (`sources/thehub.mjs:173-224`) is
  structurally different: ONE pass, no `isRemote=true` remote pass. Its two silent-partial sites are the `catch` at :195-200
  (`break`) and the wrong-shape `break` at :203-210. Fix: a flag on both, then `markTruncated(out, 'fetch-error', { fetched: out.length })` before `return`.
  Parent tests: `tests/providers/thehub.test.mjs` (+14).

### 20. themuse — 5 changes (PORT 4 · ADAPTER 1)
Upstream PRs: `89227933` (#6887, #7011) · `269bdc24` #7149 · `a4c62eb4` #7384. Largest diff in the slice (+516).

- **U1 · #6887/#7011 · PORT (CRITICAL) — the public JSON API is closed; read the `/search` HTML page.**
  `https://www.themuse.com/api/public/jobs` was closed ~2026-11-09 and 404s. web-ui's whole source still targets it
  (`sources/themuse.mjs:16` `FEED_BASE`, `fetchTheMuse` :109-164) → The Muse fails on every web-ui scan with an HTTP 404,
  and `en-scanner.mjs:847-849` then quarantines the entry as a permanent failure.
  Independently re-checked 2026-11-28: `…/api/public/jobs?page=0` → **HTTP 404**.
  New reader: 20 job cards (`<article class="sr-tile">`) per page; `h1.sr-count` gives the total; `parseSearchPage` returns
  `{ total, jobs, layoutError }` (never throws for a layout problem; page 1 throws, a later page truncates); `parseMuseCard`
  reads the title link, the `/profiles/` company link, "At <company> - <location>" (location = text after the LAST " - "),
  "Posted on Mon D" → `parsePostedOn` (no year on the site: current year, previous year if that would be future), `data-job-id`.
  A card whose href is not exactly `/jobs/{company}/{slug}`, or carries a lone surrogate, is dropped. The page's RSC payload
  duplicates the markup as JSON inside `<script>`; anchoring on literal `<article>` tags prevents double counting.
- **U2 · #6887/#7011 · ADAPTER — the endpoint is now `https://www.themuse.com/search` (+ query).** New `readSearchParams(entry)`:
  optional entry fields `location`, `query` (→ `q`), `category` (slug), `remote` (→ `remote=1`), `posted` (1|7|30), each
  validated with a clear throw before any request; `buildSearchUrl(params, page)` — page 1 carries no `page` parameter.
  web-ui `web-ui/server/lib/portals/adapters/themuse.mjs` `buildEndpoint()` returns `pinnedOverride(company.themuse | company.api, …) || FEED_BASE`
  (the dead JSON API). Fix: build the search URL from the entry (default `https://www.themuse.com/search`). An `api:` override
  pointing at a JSON API URL no longer means anything.
- **U3 · #6887/#7011 · PORT (medium) — pagination, ceiling and marks.** `PAGE_SIZE=20`, `DEFAULT_MAX_PAGES=100`, `MAX_PAGES_CAP=1500`
  (entry `max_pages`), page count = `min(ceil(total/20), ceiling)`; stop reasons `cap`/`fetch-error`/`layout-change` each
  `markTruncated`. web-ui reads `maxPages = 3` by default (:110-113) with no truncation mark.
- **U4 · #7149 · PORT (medium) — name the Cloudflare challenge instead of a bare HTTP 403.** Since 2026-11-15 The Muse answers
  every page with HTTP 403 + `cf-mitigated: challenge`. New `fetchSearchPage` reads `cf-mitigated` through `opts.onResponse`
  (fallback: challenge markers in `err.body`) and rethrows an error naming the challenge, keeping `status`, setting
  `challenge: true`, with the URL on `err.url` (NOT in the message — a query like "network engineer" made a classifier read
  it as a network failure).
  web-ui cannot do this as-is: its transport exposes neither the header nor the body on an error and has no `onResponse` hook
  (fact 9). Needs a small `http-json.mjs` addition (outside this slice), e.g. attaching `cfMitigated`/a capped body snippet
  to the thrown error. web-ui already has challenge text patterns in `liveness-core.mjs:136-168` to reuse.
  Re-checked 2026-11-28: `https://www.themuse.com/search` → **HTTP 403** from this egress. So porting U1–U3 does NOT by
  itself restore The Muse data; it makes the source work from an unchallenged egress and the failure legible elsewhere.
- **U5 · #7384 · PORT (part of U1) — linear text helpers.** The new `cleanText` uses `stripHtmlComments` (not the lazy
  `<!--[\s\S]*?-->`) and the `(>?)/callback` tag strip. web-ui has no tag strip in `themuse.mjs` today (it parses JSON);
  port U1 with these shapes from the start.
- Parent tests: `tests/providers/themuse.test.mjs` (685 lines changed).

### 21. tkms — 1 change (PORT 1)
Upstream PR: `a4c62eb4` #7384.

- **M2 · #7384 · PORT (medium-low) — linear tag strip** on the title. web-ui: `sources/tkms.mjs:139`.

### 22. torre — 1 change (NO-PORT 1)
Upstream PR: `d08554ea` (#7723, #7726) "chore: remove code production can't reach".

- **O1 · #7723/#7726 · NO-PORT — dead-code deletion.** The parent cut `buildTorreQuery`, `normalizeTorreOpportunity` and
  the header notes; `fetch()` already threw `RETIRED_MESSAGE` before the range (confirmed at `eaa74c4b`).
- Adjacent (NOT in this diff, pre-existing gap): Torre was retired upstream on 2026-10-11 —
  `95709261 fix(providers): retire torre, search API rejects every request with HTTP 400 (#4871)` — which is BEFORE the sync
  point. web-ui never took it: `sources/torre.mjs:217-243` still POSTs `https://search.torre.co/opportunities/_search` and
  parses `results`, so the web-ui source calls a retired API. That is a decision for the coordinator (retire the web-ui
  source the same way: keep `meta`/`matches`, throw the retirement message), not part of this range.

### 23. vdab — 1 change (PORT 1)
Upstream PR: `380d1331` #6986.

- **V1 · #6986 · PORT (medium) — mark the board partial when a keyword fails.** web-ui has the same structure as the parent
  (`byId`, `errors`, total-outage throw): `sources/vdab.mjs:292-337`; the return at :337 is unmarked when some keywords failed.
  Fix: `const jobs = [...]; if (errors.length) markTruncated(jobs, 'fetch-error', { fetched: jobs.length }); return jobs;`.
  Parent tests: `tests/providers/vdab.test.mjs` (+17).

### 24. weworkremotely — 2 changes (NO-PORT 2)
Upstream PRs: `3cacc0a8` #6967 · `b0365b59` #7745.

- **W1 · #6967 · NO-PORT — `<type>` → `employmentType`.** Fact 2.
- **W2 · #7745 · NO-PORT — `Job.country` + `Job.locations` from the flag emoji in `<country>`.** New `countryCodeFromFlags`
  (two regional indicators, or a subdivision flag's first two tag letters → GB; only ASSIGNED codes, so 🇪🇺 and 🇽🇯 give none;
  flags of more than one country give none) and `placesFromFlags`. In the parent these feed `location_filter`'s country
  matching. web-ui has no row `country` field and its `location-filter.mjs` / `en-scanner.mjs` read no `.country` (0 hits).
  web-ui `sources/weworkremotely.mjs:116` uses `region || category || 'Remote'`. The parent notes `<country>` is empty on most
  items, so there is little to gain. Optional intent-level tweak: append the place names to `location`.

### 25. workable — 5 changes (ADAPTER 1 · NO-PORT 4) `VERIFY`
Upstream PRs: `357e2db8` #7498 · `5d1b3b45` #7550 · `c2a80684` #7611 · `a4c62eb4` #7384.

- **K1 · #7498 · ADAPTER — reject `/j/` share links; read the account slug from API endpoints.** Parent `resolveWorkableSlug`
  now honours `entry.api` ahead of `entry.careers_url`, returns `null` when the first path segment is `j` (a posting share
  link carries no account slug) or for a truncated API path, and extracts the slug from `/api/v<N>/(widget/)?accounts/<slug>`.
  Before, a share link resolved to slug `"j"` and an API URL to slug `"api"` — both then fetched HTTP 404.
  web-ui `web-ui/server/lib/portals/adapters/workable.mjs` has the SAME bug: `accountFromCareersUrl` takes
  `u.pathname.split('/').filter(Boolean)[0]` on `apply.workable.com`, so `/j/<shortcode>` → account `j` → `matches()` true →
  endpoint `…/api/v3/accounts/j/jobs?details=true` (404); an API path in `careers_url` → account `api` (404).
  Also `isWorkableApi()` accepts ANY https URL on `apply.workable.com` and `buildEndpoint()` returns `company.api` verbatim,
  so a `/j/` link in `api:` is fetched as if it were the jobs endpoint. Fix: in `accountFromCareersUrl` reject `j`/truncated
  API paths and extract the slug via the account regex; make `isWorkableApi` reject `/j/` and truncated API paths.
  This is a TIGHTENING of `matches()` (such entries stop being claimed), but they only ever 404'd.
  Parent tests: `tests/providers/workable.test.mjs` (117 lines changed).
- **K2 · #7550 · NO-PORT — employment type** (`workableEmploymentType`: `experience === 'Internship'` wins over `employment_type`;
  feed rows also read `<jobtype>` and `<experience>`).
- **K3 · #7550 · NO-PORT — `parseWorkableMarkdown`: a title containing a pipe shifted the columns.** Location and Type are now
  counted back from the `[View]` cell. web-ui has no markdown-table reader (0 hits for `parseWorkableMarkdown|​[View]` in
  `web-ui/server`, `web-ui/tests`).
- **K4 · #7611 · NO-PORT — `sourceLabel(raw?.department)` → `Job.department`.**
- **K5 · #7384 · NO-PORT `VERIFY` — linear `toPlainText`** (`replaceScriptStyleBlocks(html, ' ', { wordBoundary: true })`
  replaces the lazy `<script|style>…</script>` regex, plus the callback tag strip). `sources/workable.mjs` in web-ui shows no
  tag-strip or `decodeEntities` call, so there appears to be nothing to make linear. `VERIFY`: confirm how web-ui's workable
  builds `description`.

### 26. workday — 2 changes (PORT 1 · NO-PORT 1) `VERIFY`
Upstream PRs: `5286f2d1` #7313 · `50f18e21` #7347.

- **D1 · #7313 · NO-PORT `VERIFY` — do not flag a location-scoped split as incomplete.** In the parent's facet-split walker,
  `chooseSplitFacet` now returns `{ ...facet, locationScoped: true }` and the coverage check
  (`trueTotal - chosenCoverage > spread` → `splitIncomplete = true; splitStructural = true`, which sets `jobs.workdayTruncated`,
  `providers/workday.mjs:1351-1352`) is skipped for it: a `locationScoped` split deliberately covers only the configured
  locations (Citi: the US slice is 1,461 of ~4,200), so judging it against the whole board flagged every such tenant
  "still incomplete". web-ui's `sources/workday.mjs` shows no facet-split walker (`chooseSplitFacet`/`trueTotal`: 0 hits; only
  `markTruncated(jobs, 'page-cap', …)` at :415), so the hunk has no target. `VERIFY`: confirm no split logic under another name.
- **D2 · #7347 · PORT (low) — a posting's `listingIdentity`.** `makeEndpoint`/`makeSiteEndpoint` gain `boardSlug:
  `${tenant}/${instance}/${site}``; new exported `workdayPostingId(externalPath)` = `<requisition token with its "-N"
  suffix>:<place segment>` for `/job/<place>/<title>_<token>`; `listingIdentityOf(ep, externalPath)` adds
  `listingIdentity: { ats_provider: 'workday', board_slug, posting_id }` in the parse. Same pattern as R2/P2.
  Parent tests: `tests/providers/workday-identity.test.mjs` (new), `tests/providers/workday-facet-split.test.mjs` (+65).

### 27. wttj — 2 changes (NO-PORT 2)
Upstream PRs: `5d1b3b45` #7550 · `d6c3b3d7` #7005.

- **J1 · #7550 · NO-PORT — `contract_type` → `employmentType`** (and `contract_type` added to `attributesToRetrieve`). Fact 2.
- **J2 · #7005 · NO-PORT — docs only**: the header comment now says a keyword query narrows the board (every query word must
  match) and the cap still applies with `filters`. No behaviour change in `providers/wttj.mjs`.

## 3. Cross-cutting dependencies (files outside this slice that PORT items need)

| Item | Depends on | Why |
|------|-----------|-----|
| T1–T5 (sitemap #7369) | parent ROOT `robots-check.mjs` → `web-ui/server/lib/robots-check.mjs` | web-ui's verdict carries no `crawlDelay` |
| U4 (themuse #7149) | `web-ui/server/lib/http-json.mjs` | error carries no body / `cf-mitigated`; no `onResponse` |
| F3 (successfactors #7341) | NEW provider `successfactors-classic` (new-providers scope) | excluding classic URLs only makes sense once something reads them |
| L1/H1/G3/F4/M2/U5 (#7384) | parent `providers/_html-to-text.mjs` (+182 in range: `HTML_TAG_RE` excludes `<`, `stripHtmlComments`, `stripMediaBlocks`, `replaceScriptStyleBlocks`) | web-ui's `html-to-text.mjs` is a different implementation; whether it shares the quadratic shapes was not examined here |
| employment-type items (R3, M1, A3, W1, J1, K2) | a web-ui decision to add an employment-type row field + filter | none exists |

## 4. Upstream changes that REMOVE or TIGHTEN behaviour

- **sitemap #7369 (T3)** — a board whose robots.txt states Crawl-delay > 60 s is now REFUSED with an error instead of fetched
  faster than asked. Also slower: details go one at a time at the stated pace.
- **workable #7498 (K1)** — `/j/…` share links and truncated `/api…` paths stop being claimed by the adapter. They only ever
  produced HTTP 404, so no working board is lost.
- **successfactors #7341 (F3)** — the adapter will stop claiming classic `career<N>.successfactors.eu/career?company=` URLs
  (they 404 today under RMK).
- **softgarden #7373 (G1)** — the opposite: a LOOSENING. `http://` entries, previously unmatched, start working over https.
- No board was dropped from the scan dropdown by this range. (The Muse's JSON API closure is site-side; Torre's retirement
  predates the sync point.)

## 5. Adjacent findings — NOT changes in this range, but found while verifying

Reported because they affect the same files; each needs its own decision.
1. **torre** — retired upstream 2026-10-11 (#4871, before the sync point); web-ui still calls the API (`sources/torre.mjs:217-243`).
2. **teamtailor** — web-ui reads `teamtailor:*` tags; the live feed is `tt:*` (+`remoteStatus`), so `location` is always `''`.
3. **successfactors** — web-ui has no CSB transport; boards that only answer CSB read as empty.
4. **rexx** — web-ui's `visibleText` (`sources/rexx.mjs:118-126`) uses the lazy comment regex and a looped unbounded strip.
5. **#7384's class of bug is wider in web-ui**: 23 web-ui sources still carry `/<[^>]*>/g`. This range's diff covers 5 of them
   (remotli, rheinmetall, softgarden, successfactors, tkms); the rest (gem, factorial, beesite, hh, rss, hecklerkoch,
   deutschebahn, radancy, dassault, oraclecloud, personio, peoplesoft, csod, avature, phenom, builtin, habr, rexx) were fixed
   upstream in other providers or in the shared helper and belong to other slices.
6. **smartrecruiters** — web-ui's default cap is 30 pages (`:18`) vs the parent's 50; not changed by this range.
7. **thehub** — web-ui's only cap is `opts.maxPages` (default 3 pages, `:39`, `:175-179`): the entry's `max_pages` is not read,
   there is no `includeRemote` pass, and a cap stop is silent. Not changed by this range.
8. **Probe hook** — many web-ui sources carry an `opts.maxPages` "health probe" branch that no caller can reach.

## 6. Top PORT items by user impact

1. **themuse U1 + U2 (+U3, U5)** — The Muse is DEAD in web-ui (JSON API → HTTP 404, re-checked today; the entry is then
   quarantined). Rewrite to the `/search` page and change the adapter's endpoint. Caveat: Cloudflare challenges the page
   (HTTP 403 today), so pair with U4.
2. **teamtailor E1** — every Teamtailor board larger than 100 postings is silently cut at 100 with no warning.
3. **teamtailor E4** — web-ui writes an empty `location` for every Teamtailor posting and misses remote ones.
4. **rippling P1** — one row per location per posting (duplicates), country hidden from the location filter.
5. **recruitee R1** — single-location offers lose their city and their `Remote` marker in `location`.
6. **remoteok K1** — mojibake in titles/companies/locations/descriptions.
7. **remoteok K2 + remote-com C1** — salary is always blank on both boards, so the salary filter can never match.
8. **softgarden G2** — a page-controlled `javascript:` URL can become the posting URL (security).
9. **sitemap T1–T5** — robots.txt Crawl-delay is ignored on every sitemap board.
10. **"Partial read is presented as whole" family** (one `markTruncated` call each): schoolspring S1, vdab V1, tencent N1+N2,
    techinasia I2, thehub B1, successfactors F1 (RMK, intent-level).
11. **#7384 linear tag strip** ×5 (remotli, rheinmetall, softgarden, successfactors, tkms) — quadratic stall on malformed text.
12. **Low / parity**: recruitee R2, rippling P2, workday D2 (`listingIdentity`), smartrecruiters A2 (hard cap 300).

## Verification log
- (pending — items marked `VERIFY` above)
