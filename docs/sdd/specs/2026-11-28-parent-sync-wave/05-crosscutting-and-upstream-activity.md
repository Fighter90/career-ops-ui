# 05 — Cross-cutting mirrors (liveness / URL key / reposts / trust / sanitize) and upstream activity

**Scope:** parent `career-ops` range `eaa74c4b..upstream/main` (= `e1987a97`), 703 commits.
**Status of this file:** Task A, Task B and Task C COMPLETE. Written incrementally; every "not verified" is stated where it occurs, and C.4 / A.5 collect the open ones.
**Method:** read-only. `git diff/show/log` on refs, `rg`, full reads of the web-ui mirrors, a few `node -e` one-liners that import only pure modules. Nothing in either repo was modified; no tests or installs were run.

## 0. Scope facts verified (not assumed)

| Fact | Evidence |
|---|---|
| `upstream/main` = `e1987a97`, dated 2026-11-28 12:26 +0100 | `git log -1` → "chore(employers): retire 50 boards that no longer exist at their source (#7942)" |
| previous sync point `eaa74c4b`, dated 2026-11-12 21:38 +0100 | "test(employers): … (#7000)"; matches the `da28ef95..eaa74c4b` delta recorded in web-ui CHANGELOG v1.271.16 |
| range size | `git rev-list --count eaa74c4b..upstream/main` = 703 |
| parent working tree | HEAD = `d40707c2` (fork `main`, a merge of `e1987a97`); `upstream/main` is an ancestor of HEAD, 0 commits behind |
| "working tree equals upstream/main for upstream-owned files" | `git diff --stat HEAD upstream/main` = 29 files, all fork divergence (telegram providers kept per ADR-0001, CI workflows, test harness, docs, `.env.example`). **None of the Task A modules are in that list**, so plain reads are valid for `liveness-core.mjs`, `liveness-api.mjs`, `url-key.mjs`, `detect-reposts.mjs`, `providers/_trust-validator.mjs`, `providers/_html-*.mjs`, `scan.mjs`. The one exception is `providers/telegram*.mjs` (fork-only); every provider statement below comes from ref diffs, not the working tree. |
| web-ui repo | own git repo, clean. CHANGELOG head = **v1.271.16 (2026-11-13)**. Mirrors live in `web-ui/server/lib/`; a browser copy of the URL key lives in `web-ui/public/js/lib/url-key.js`. HEAD was `188f0ed7` when the audit started and is `edc66c38` at the end — one docs-only commit by the repo owner during the session (`docs/sdd/BACKLOG.md` only), so no line cited here moved. |

Decisions read first: `web-ui/docs/adr/0004-liveness-hard-vs-soft-tiers.md` (HARD beats a visible Apply button; SOFT is checked after `apply_control_visible`; default is SOFT when unsure) and `0003-mirror-vs-relay.md` (mirror → port with the parent's tests; relay → no change; not mirrored / separate surface → no change, record the reason; write the no-ports down).

---

## TASK A — cross-cutting mirrors

### A.0 Summary counts (classified items in range; one item = one PR or one hunk group)

| Mirror | PORT | ALREADY | NO-PORT | Unchanged upstream in range |
|---|---|---|---|---|
| Liveness — `liveness-core.mjs` | 2 (L-1, L-2) | 0 | 0 | — |
| Liveness — `liveness-api.mjs` rungs | 2 (L-3, L-4) | 0 | 2 (L-3d Workable hunks, L-5) | — |
| Liveness — adjacent (page-fetch status, `posting-close`, liveness log, `closing-soon`) | 2 (L-6, L-9 conditional) | 0 | 3 (L-6b, L-7, L-8) | — |
| URL key — mirrored functions | 2 (U-1, U-3) | 0 | 1 (U-2) | — |
| URL key — functions web-ui does not mirror | 0 | 0 | 8 items / 12 PRs (U-4…U-11) | — |
| Reposts | 0 | 0 | 0 | **yes** (0 commits) |
| Trust | 1 now (#7841) + 4 with their new sources | 0 | 0 | — |
| Sanitize (#7591) | 2 | 2 | 0 | — |
| Cooldown | 0 | 0 | 0 | **yes** (0 commits) |
| HTML entities | 0 | 0 | 0 | **yes** (0 commits) |
| HTML→text (adjacent) | 3 | 1 | 1 | — |
| Web-ui-only fetch code carrying the shapes the parent removed (X-1) | 1 | 0 | 0 | — |
| **Total** | **15** | **3** | **15** | **3 mirrors untouched** |

Of the 15 PORTs: 4 trust entries (#7060, #7291, #7731, #7353) should land together with their new sources rather than now, 1 (L-9) is conditional on a design decision, and 3 are tag-strip hardening with no functional change on benign input.

The two items with the widest gap between "mirror bookkeeping" and "user-visible effect" are **L-3/L-4** (they change the tracker's "Still live?" verdict today) and **X-1** (a measurable event-loop stall in web-ui's own code; A.5).

A second, separate list — **pre-range drift** (parent changes that predate `eaa74c4b` and were never ported) — is in A.6. For liveness it is larger than the in-range delta and is not part of this range.

### A.1 Liveness — owning files and what the range touched

Owning files (`rg -l 'HARD_EXPIRED|SOFT_EXPIRED|expired_body' --glob '*.mjs'`, excluding `node_modules` and `web-ui`):
`liveness-core.mjs`, `liveness-api.mjs`, `lib/jd-page-fetch.mjs`, `browser-extract.mjs`, `evaluation-cache.mjs` (plus four test files).

Range diff stat:

```
browser-extract.mjs   | 80 +++-
lib/jd-page-fetch.mjs | 20 +-
liveness-api.mjs      | 87 ++-
liveness-core.mjs     | 11 +-
evaluation-cache.mjs  | unchanged
```

Commits in range on these files:

| Commit | Date | Subject | Files |
|---|---|---|---|
| `7d411851` | 2026-11-15 | fix(apply): report a closed Ashby posting when the page says "Job not found" (#7097) | `liveness-core.mjs` |
| `da498222` | 2026-11-19 | fix(liveness): read Computrabajo's "Postularme" as an Apply control (#7382) | `liveness-core.mjs` |
| `1399d7db` | 2026-11-19 | fix(liveness-api): read myworkdaysite.com postings through Workday's CXS API (#7476) | `liveness-api.mjs` |
| `4ab33e95` | 2026-11-20 | fix(liveness-api): resolve ATS apply, embed, and SmartRecruiters UUID URLs (#7526) | `liveness-api.mjs` |
| `015ec195` | 2026-11-22 | feat(jd): fetch public BambooHR, Himalayas and Jobicy descriptions (#7636) | `liveness-api.mjs`, `lib/jd-page-fetch.mjs`, `browser-extract.mjs` |
| `184d6386` | 2026-11-24 | fix(fetch-jd): report a posting page answering 404 or 410 as closed (#7737) | `lib/jd-page-fetch.mjs` |
| `18597af4` | 2026-11-19 | fix(jd-text): keep the tag strip linear … (#7385) | `lib/jd-page-fetch.mjs` |
| `aaf14de9` | 2026-11-18 | fix(providers): keep html-to-text linear on text with unclosed '<' (#7289) | `browser-extract.mjs` |

Related liveness-adjacent commits in range (files outside the list above): `f1f2f352` (#7859, `lib/posting-facts.mjs` — new file), `a637c78a` (#7200, `lib/posting-close.mjs`), `2698c23e` (#7865, `closing-soon.mjs`).

**Provider diffs carry no liveness hooks.** The requested scan, `git diff eaa74c4b..upstream/main -- providers/ | rg 'expired|Expired|no longer|closing|liveness'`, returns 11 lines over a 14,518-line diff. Eight are HTML tag-closer comments (`_html-to-text.mjs` ×2, `avature.mjs`, `kula.mjs` ×2, `radancy.mjs`, `teamtailor.mjs` ×2 — RSS `</channel>` completeness). Three are prose: an unchanged context line in `google.mjs` ("so a liveness check costs one request instead of"), a comment in `taleez.mjs` ("A tenant that no longer exists answers 404."), and a comment in `teamtailor.mjs` about `ctx.maxPages: 1`. A wider secondary scan (`closed|gone|inactive|not found|validThrough|closesAt|deadline`) likewise found no closure pattern — only `closesAtIso` in `tes.mjs` (close dates, in web-ui since v1.271.5) and a source-local `detail.status === 'closed'` drop in `a16z-speedrun-talent.mjs`.

**Structural fact that decides priority.** In web-ui, `classifyLiveness` (where the HARD/SOFT body patterns live) has **no runtime caller**. The only runtime import of `liveness-core.mjs` is `cloudflareInterstitial` (`server/lib/routes/auto-pipeline.mjs:59`). The SPA's "Still live?" button (`public/js/lib/tracker-stages.js:560-590`) calls `GET /api/liveness` → `checkLivenessViaApi` (`server/lib/routes/liveness.mjs:26-38`), i.e. the API rungs only; Playwright is forbidden, so there is no body-classifier rung. Consequence: `liveness-core.mjs` ports below keep the mirror and its tests honest but change nothing the user sees today; `liveness-api.mjs` rung ports **do** change the "Still live?" verdict.

### A.2 Liveness — in-range changes, classified

**L-1 · #7097 (`7d411851`) · HARD pattern tightened — PORT**
Parent `liveness-core.mjs:76` — exact source:

```js
/applications?\s+(?:(?:have|are|is)\s+)?closed(?!\s*\?)/i
```

(was `/applications?\s+(?:(?:have|are|is)\s+)?closed/i`). A trailing `?` makes it a question, not a statement about this posting: Phenom career sites (Truist) print "Applications closed? Don't see what you're looking for?" on every search page.
Where: web-ui `server/lib/liveness-core.mjs:72` still has the old regex (HARD tier). Replace with the parent's line and carry the three comment lines above it. Stays in HARD, per the parent; the lookahead is what removes the false positive.

**L-2 · #7382 (`da498222`) · APPLY pattern added — PORT**
Parent `liveness-core.mjs:225`: `/^postularme\b/i` (Computrabajo "Postularme"; anchored to the start of the label so a help link "¿Cómo postularme?" is not Apply). Without it every live Computrabajo posting read `no_apply_control` (parent measured 16 of 83 on 2026-11-18).
Where: web-ui `server/lib/liveness-core.mjs` `APPLY_PATTERNS` (lines 175-231) — insert after `/\bpostularse\b/i` at line 217. web-ui has `sources/computrabajo.mjs`, so the label occurs in its own scans.

**L-3 · #7526 (`4ab33e95`) · URL-shape fixes on existing rungs — PORT (4 hunks) + NO-PORT (1 hunk)**
web-ui `server/lib/liveness-api.mjs` has 9 rungs (lines 95-299). Hunks:

- **(a) PORT — `greenhouse-embedded`, web-ui lines 101-105.** Add, as the first statement of `match(u)`:
  ```js
  if (GREENHOUSE_BOARD_HOSTS.has(u.hostname)) {
    if (u.protocol !== 'https:' || !/^\/embed\/job_app\/?$/.test(u.pathname) || u.searchParams.has('for')) return null;
    const id = u.searchParams.get('token');
    return id && /^\d+$/.test(id) ? { id } : null;
  }
  ```
  with `const GREENHOUSE_BOARD_HOSTS = new Set(['boards.greenhouse.io','boards.eu.greenhouse.io','job-boards.greenhouse.io','job-boards.eu.greenhouse.io'])` declared above `ATS_PROVIDERS` (parent lines 102-107).
- **(b) PORT — `greenhouse`, web-ui lines 123-131.** Parent lines 146-169: after the `/{board}/jobs/{id}` match (now rejecting `board === 'embed'`), accept `/embed/job_app?for={board}&token={id}`:
  ```js
  if (!/^\/embed\/job_app\/?$/.test(u.pathname)) return null;
  const board = u.searchParams.get('for');
  const id = u.searchParams.get('token');
  return board && !board.includes('/') && id && /^\d+$/.test(id) ? { board, id } : null;
  ```
  The parent also narrowed its host test from `atsVendorOf` to the four-name set; web-ui's `/(^|\.)greenhouse\.io$/` is broader. Keep web-ui's host test or adopt the set — a porter's choice, not a correctness requirement.
- **(c) PORT — `lever`, web-ui lines 135-140.** `/^\/([^/]+)\/([^/?#]+)\/?$/` → `/^\/([^/]+)\/([^/?#]+)(?:\/apply)?\/?$/`, plus `if (!m || m[2].toLowerCase() === 'apply') return null;` (parent lines 158-166).
- **(d) NO-PORT — `workable` and `workable-short` `/apply` + `/jobs/view/{shortcode}`.** web-ui has no Workable rungs (see A.6 P-L2).
- **(e) PORT — `smartrecruiters`, web-ui lines 207-219.** Parent lines 316-336: path regex `/^\/([^/]+)\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|[A-Za-z0-9]+)(?:-[^/]*)?\/?$/i`; `id` lowercased when it contains `-`; `interpret` accepts a matching `uuid` or `id` (`String(posting?.id)` vs `String(posting?.uuid)`, compared lowercased for UUIDs). A UUID posting currently matches no web-ui rung and reports `uncertain`.

**L-4 · #7476 (`1399d7db`) · Workday `myworkdaysite.com` — PORT**
Parent `liveness-api.mjs:285-305`: after the `myworkdayjobs.com` match, a second shape `/^(wd[\w-]*)\.myworkdaysite\.com\/(?:[a-z]{2}-[A-Z]{2}\/)?recruiting\/([\w-]+)\/([^/?#]+)\/job\/(.+?)\/?$/` returning `{ hostKind: 'site', tenant: tenant.toLowerCase(), shard, site, jobPath }`; the jobs shape returns `hostKind: 'jobs'`; `api` builds `https://${shard}.myworkdaysite.com/wday/cxs/${tenant}/${site}/job/${jobPath}` for `site`.
Where: web-ui `server/lib/liveness-api.mjs:172-199` (the `workday` rung). Relevant to web-ui independently of the parent: `server/lib/sources/workday.mjs:166-191` already accepts `*.myworkdaysite.com` boards, so such URLs already reach the tracker. Keep web-ui's own `/apply`-suffix strip (lines 190-193) — the parent has no equivalent and web-ui's is documented as an adaptation.

**L-5 · #7636 (`015ec195`) · JD text APIs — NO-PORT**
`JD_TEXT_API_ATS` gains `'bamboohr'` and `'himalayas'`; `browser-extract.mjs` gains `resolveJdApi`, `fetchBambooHrJd`, `fetchHimalayasJd` and a Jobicy page route. Reason: web-ui mirrors neither `browser-extract.mjs` (ADR-0003 class "not mirrored") nor the JD-text half of `liveness-api.mjs` — `rg 'JD_TEXT_API|resolveJdApi|JD_FETCHERS' web-ui/server` returns nothing. web-ui's script-rendered JD rescue is its own `jd-parse.mjs` (v1.271.10). Whether to offer BambooHR/Himalayas/Jobicy description fetching in the SPA is a feature decision (Task C), not a mirror port.

**L-6 · #7737 (`184d6386`) · 404/410 on a fetched posting page = closed — PORT (small)**
Parent `lib/jd-page-fetch.mjs`: `fetchHtml` returns `{ gone: status, finalUrl }` for 404/410 and `fetchJdFromPage` returns `{ method: 'http-gone', closed: true }`. Where in web-ui: `server/lib/routes/auto-pipeline.mjs:182-188` (details in A.2a).

**L-7 · #7859 (`f1f2f352`) · newest verdict in a raw liveness log — NO-PORT**
Changes only `lib/posting-facts.mjs` (new in range) and its test. web-ui has no posting-facts module and no liveness log (ADR-0003: `liveness-browser.mjs` is a standing no-port).

**L-8 · #7865 (`2698c23e`) · `closing-soon.mjs` tag-scan skip — NO-PORT**
A perf change to the parent's `closing-soon.mjs` CLI; web-ui has no counterpart (A.2a).

**L-9 · #7200 (`a637c78a`) · close day joined across the same posting — PORT (conditional)**
Parent `lib/posting-close.mjs`: `closeDatesByUrl` records every `{url, status, day}` source in a `WeakMap`; `closeDateForUrl` falls back, when the normalized key is absent, to `closeDayFromSamePosting` — any source row with `postingUrlRelation(source.url, url) === 'same'` and the same `src` query (`srcParam`, compared as a JSON list so `src=a%26b` stays one value).
web-ui mirror: `server/lib/posting-close.mjs` (CAR-256, parent #6597; 194 lines vs the parent's 161) — `closeDateForUrl` at lines 187-194 has no fallback. Consumer: `server/lib/routes/pipeline.mjs:62-64` (the `#/pipeline` close-date chip).
Condition: the fallback is built on `postingUrlRelation`, which web-ui's `url-key.mjs` does not export (see U-9). Porting #7200 therefore means also porting `postingLanguageKey` + `relatePostingLanguageKeys` + `sameJobSpelling`/`canonicalJobKey`, or writing a web-ui-specific relation. That is a design decision for the owner, not a line-for-line port.

#### A.2a Verification results (L-6, L-7, L-8, U-10)

- **L-6 · #7737 — PORT (small), in a web-ui-specific file.** web-ui's `jd-parse.mjs` is the *pure* half (HTML → JD): `jdFromPageHtml(html, now, requestedUrl)` at line 378 already returns `{ closed: true, method: 'ld-json-expired' }` for a past `validThrough` (lines 401-403). The HTTP half lives in `server/lib/routes/auto-pipeline.mjs`: lines 182-188 answer every non-2xx with `{ ok: false, error: 'HTTP <status>' }` — unreadable, not closed. The parent now answers 404/410 with closure evidence. Port: for `r.status === 404 || r.status === 410` return `{ ok: false, error: 'posting closed: HTTP <status>', rejected: true }`, the shape web-ui already uses for `page?.closed` at line 226. No change to `jd-parse.mjs`.
- **L-6b · #7636 title half — NO-PORT.** The parent's `fetchJdFromPage` now carries the JSON-LD `title`; web-ui's prefetch returns text only (`auto-pipeline.mjs:227-231`) and nothing downstream reads a title.
- **L-7 · #7859 — NO-PORT, confirmed.** `rg -l 'posting-facts'` over `server`, `public/js`, `scripts`, `bin`: 0 files. (`posting-guard` *is* present — as a relay: `POST /api/runners/posting-guard`, `server/lib/routes/runners.mjs:260-303`, `public/js/views/reports.js:18-38`, CAR-182 — so the parent's +619-line change to `posting-guard.mjs` in this range arrives with the deployed parent; no port.)
- **L-8 · #7865 `closing-soon.mjs` — NO-PORT, confirmed.** No web-ui file references `closing-soon` / `closingSoon` (0 files). web-ui's close-date surface is `posting-close.mjs` → the `#/pipeline` chip, covered by L-9.
- **U-10 · #7301 `googleCareersJobId` — NO-PORT, confirmed.** web-ui has no requisition-based dedup (`rg -i 'requisition'` in `en-scanner.mjs` and `ru-scanner.mjs`: 0 hits); its Google Careers URLs (`sources/google.mjs:69`) are keyed by path, which already carries the id.

### A.3 URL key — in-range changes, classified

Parent module: `url-key.mjs` (root). 14 commits in range, +199/−10. web-ui mirror `server/lib/url-key.mjs` exports only `promoteKnownFragmentIdentity` and `normalizeUrl`; a **browser copy** `public/js/lib/url-key.js` (`window.PostingUrlKey.normalizeUrl`, used by `views/tracker.js:103` and `views/map.js:60`) is pinned to the server key by `tests/client-url-key.test.mjs`. Every PORT below must land in **both** files or that parity test breaks. web-ui `normalizeUrl` is used by `en-scanner.mjs`, `ru-scanner.mjs`, `detect-reposts.mjs`, `tracker-import.mjs`, `parsers.mjs`, `posting-close.mjs`, `location-filter.mjs`, `commute.mjs`, `language-preferences.mjs`.

**U-1 · #7140 (`f43eeb7e`) · hashbang and slashed fragment routes — PORT**
`promoteKnownFragmentIdentity`: `/^#\/jobs?\/([^/?#]+)(?:\?[^#]*)?$/i` → `/^#!?\/jobs?\/([^/?#]+)\/?(?:\?([^#]*))?$/i`.
Where: `server/lib/url-key.mjs:80` and `public/js/lib/url-key.js:7`.
Verified by running both keys: web-ui returns the same key `https://jobs.example.com/careers` for `…/careers#!/job/111` and `…/careers#!/job/222`, and for `…/careers#/job/111/` — the over-merge the module header calls the worse failure. The parent returns three distinct keys. This is the one URL-key change in the range with a silent-data-loss shape in web-ui.

**U-2 · #7847 (`2f33c029`) · fragment language params read case-insensitively — NO-PORT**
The parent copies a `lang`/`language`/`locale` query found inside the fragment onto the comparison URL, lowercasing the name and skipping a name the URL already carries. In web-ui this cannot change a key: `normalizeUrl` drops those three names unconditionally two steps later (`server/lib/url-key.mjs:117`), and web-ui's language-aware dedup is `language-preferences.mjs::languageFormsFromUrl`, which reads only search params (lines 109-121). The parent's own test for #7847 asserts `normalizeUrl('…#/jobs/123?Lang=en') !== normalizeUrl('…#/jobs/123?Lang=de')`, which is false by design in web-ui.
Related gap worth an owner's glance (not a port): after U-1, a hashbang URL's `?lang=` is promoted alongside the id but `languageFormsFromUrl` never reads a fragment, so two language versions of a hashbang posting share one key. The parent handles this through `stripFragmentLanguage`/`postingLanguageKey` (#7140). Mirroring it would mean extending `languageFormsFromUrl`, in a file outside `url-key.mjs`.

**U-3 · #7292 (`4fccd378`) · one key for a Microsoft requisition in both URL shapes — PORT**
New `canonicalizeKnownPostingUrl(url)`: for host `apply.careers.microsoft.com` and path `/careers/job/{pid}` or `/careers` with `?pid=`, rewrite the comparison URL to `/careers?pid={pid}&domain=microsoft.com` (digits only; called from `normalizeUrl` right after `promoteKnownFragmentIdentity`, and from `canonicalJobKey`).
Where: `server/lib/url-key.mjs:111` and `public/js/lib/url-key.js:20`.
Verified: web-ui keys `https://apply.careers.microsoft.com/careers/job/12345` and `…/careers?pid=12345&domain=microsoft.com` differently; the parent folds both to `https://apply.careers.microsoft.com/careers?domain=microsoft.com&pid=12345`.
Port note: the parent folds a trailing-dot hostname first (`foldHostname`, pre-range, absent from web-ui, which only lowercases the host at line 110). Either port `foldHostname` too or strip one trailing dot in the host comparison.

**U-4 … U-11 · functions web-ui does not mirror — NO-PORT ×8**
All of these land in parent exports with no web-ui counterpart (`rg 'canonicalJobKey|postingKey|postingUrlRelation|postingLanguageKey|isAggregatorUrl|aggregatorPostingId|googleCareersJobId|canonicalizeKnownPostingUrl|foldHostname|sameJobSpelling' web-ui/server web-ui/public web-ui/scripts web-ui/bin` → only `languageSubtag` in `language-preferences.mjs`).

| # | Commit | Change | Why no port |
|---|---|---|---|
| U-4 | #7019 `b9a4ffa1` | `aggregatorPostingId` extractors for `himalayas.app`, `jobicy.com` | aggregator helpers not mirrored (parent tracker merge) |
| U-5 | #7353 `57f75a35` | `wellfound.com` extractor | same; web-ui also has no wellfound source |
| U-6 | #6878 `2d3fad03` | SmartRecruiters UUID read whole in `canonicalJobKey` | `canonicalJobKey` not mirrored |
| U-7 | #7071 `d7d4e739` | Greenhouse `token` on `/embed/job_app` in `greenhouseJobId` | `canonicalJobKey` not mirrored |
| U-8 | #7072 `c97654e5`, #7076 `c3ea1722`, #7077 `7a159ffa`, #7148 `31e521ea`, #7502 `147bedb7` | `canonicalJobKey` path folds: Lever `/apply`, Ashby `/application`, Workable account/apply, Workday and myworkdaysite locale prefixes | `canonicalJobKey` not mirrored; web-ui's `normalizeUrl` is under-stripping on purpose (header lines 9-20). Verified: `normalizeUrl` agrees on both sides for a Lever `/apply` URL |
| U-9 | #7084 `50ffd0e8` | `sameJobSpelling` + `PATH_FOLD_HOSTS` in `relatePostingLanguageKeys` | `postingUrlRelation` not mirrored — but it is the dependency of L-9 |
| U-10 | #7301 `37818651` | `googleCareersJobId` (requisition id for company+role dedup in the parent's `scan.mjs`) | web-ui has no requisition-based dedup (A.2a) |
| U-11 | #7140 `f43eeb7e` (second half) | `stripFragmentLanguage` in `postingLanguageKey` | covered by U-2 |

### A.4 Reposts, trust, sanitize, cooldown, HTML entities

**Reposts — NO-PORT (nothing to port).** `detect-reposts.mjs`: 0 commits in range. (Pre-range drift is in A.6.)

**Trust — PORT ×1 now, ×4 deferred.** `providers/_trust-validator.mjs`: 5 commits in range, +5 lines, all `DEFAULT_ATS_ALLOWLIST` entries. web-ui `server/lib/trust-validator.mjs:23-28`.

| Entry | Commit | Class | Reason |
|---|---|---|---|
| `myworkdaysite.com` | #7841 `0c362ca5` | **PORT** | web-ui's Workday source already emits `*.myworkdaysite.com` URLs (`sources/workday.mjs:166-191`); with `trust_filter` on, they take `company_domain_mismatch` (−15) |
| `taleez.com` | #7060 `93ad930b` | PORT with its source | web-ui has no taleez source today |
| `kula.ai` | #7291 `edfe5bba` | PORT with its source | no kula source |
| `paycomonline.net` | #7731 `6e7fe0dd` | PORT with its source | no paycom source |
| `wellfound.com` | #7353 `57f75a35` | PORT with its source | no wellfound source |

The validator is wired (`en-scanner.mjs:607-610`, `ru-scanner.mjs:323-325`), opt-in via `portals.trust_filter`, and only annotates. No logic changed in range (the parent's `asciiFoldForHostname` delegates to a shared `asciiFold`; web-ui folds inline — unchanged, NO-PORT).

**Sanitize — PORT ×2, ALREADY ×2.** Parent logic lives in `scan.mjs`; web-ui mirror is `server/lib/scan-sanitize.mjs` (45 lines).

#7591 (`62cf84e5`, 2026-11-23) "keep a non-http(s) URL out of the pipeline and scan history" adds `safePostingUrl` (first token must parse and be `http:`/`https:`), percent-encodes `` ` `` `<` `>` in the pipeline URL cell, writes no pipeline row without a safe URL, writes an empty URL cell in scan-history, and drops the raw-string fallback in `sameJobWriteKey`.

- **ALREADY — http(s) gate for `pipeline.md`.** `server/lib/parsers.mjs:366-369` `defaultUrlGate` = `/^https?:\/\//i`, applied in `addPipelineUrl` (lines 397-398: "refuse to write an invalid URL"). The parent's `new URL` + protocol test is marginally stricter on a malformed `https://` value; the web-ui test is a prefix match.
- **PORT — percent-encode `` ` ``, `<`, `>` in the pipeline URL cell.** `addPipelineUrl` writes the trimmed URL raw (`parsers.mjs:420-431`, both the fenced line and the checklist row `- [ ] ${trimmed}…`). A backtick opens inline code and angle brackets read as HTML in a checklist row outside a fence. Parent test: `tests/pipeline-url-safety.test.mjs` ("the pipeline cell cannot carry markdown-breaking characters").
- **PORT — scan-history URL cell.** `en-scanner.mjs:1130` and `ru-scanner.mjs:471` write `normalizeScanUrl(j.url)` with no scheme gate; the parent writes `safePostingUrl(offer.url)`, i.e. `''` so readers skip the row. Add `safePostingUrl` to `scan-sanitize.mjs` beside `normalizeScanUrl` (lines 32-35) and use it at both sites.
- **ALREADY — no raw fallback.** web-ui's `normalizeUrl(trimmed) || trimmed` (`parsers.mjs:414`, `:417`) sits behind the http(s) gate, so the fallback can only ever apply to an http(s)-prefixed string.

Unchanged in range (NO-PORT, recorded): `sanitizeTsvField` — parent `escapeFormulaCell(normalizeScanScalar(value))` (reversible; `lib/tsv-formula-escape.mjs`, #4778 / #6055, both pre-range) vs web-ui's leading-quote guard (`scan-sanitize.mjs:42-45`); `normalizeScanScalar` — parent collapses `[\r\n\t]+`, web-ui the broader `[\r\n\t\v\f\u2028\u2029]+`. web-ui writes and reads its own 7-cell history rows, so reversibility only concerns its own readers.

**Cooldown — NO-PORT (nothing to port).** `companyMatch`, `addDays`, `loadReApplyWindows`, `buildCooldownFilter` (`scan.mjs:1760-1950`): no diff hunk in range names any of them and no commit subject mentions cooldown or re-apply. Last parent change 2026-09-25 (#2570 / #3957), which web-ui carries (`cooldown.mjs:36-48`); web-ui is ahead on two points of its own (blank `applied_to` entries dropped, YAML `Date` coercion).

**HTML entities — NO-PORT (nothing to port).** `providers/_html-entities.mjs` and `_html-entity-table.mjs`: 0 commits in range. Code-only diff against the web-ui mirrors is 10 lines, all cosmetic (import path, `'\u2018'` vs literal quotes, `export` on `isEmittableCodePoint`, `String(s)` coercion); the 2,144-line table differs in one comment.

### A.5 Adjacent finding — HTML→text linear tag strip (security-relevant, in `server/lib/`)

Not in the requested list, but `server/lib/html-to-text.mjs` is a mirror of `providers/_html-to-text.mjs`, which the range changed four times. Four commits harden tag stripping against quadratic regex backtracking on hostile markup (#7289, #7386, #7384, #7385).

- **ALREADY — #7289 regex shape and #7386 linear media strip.** web-ui `html-to-text.mjs:24` already excludes `<` from the unquoted tag-body class (`/<[a-zA-Z!?/](?:[^<>"']|"[^"]*"|'[^']*')*>/g`), `:25` likewise for the media opener, and `stripMedia` (lines 34-51) is already a linear loop. Measured here: 20,000 unterminated comments through web-ui's `htmlToText` in 4 ms.
- **PORT — #7289 `stripHtmlComments`.** web-ui's `stripMarkup` (lines 54-56) has no comment pass. Measured: `<p>Salary is 100k</p><!-- note: salary < 100000 here --><p>Apply now</p>` → web-ui `"Salary is 100k !-- note: salary < 100000 here --> Apply now"`, parent `"Salary is 100k Apply now"`. A comment body holding an unquoted `<` leaks as text. Small: one exported function plus one call.
- **PORT — #7385 linear strip in `jd-parse.mjs`.** web-ui `server/lib/jd-parse.mjs:297` carries the identical pre-fix line `String(raw).replace(/<[^>]+>/g, ' ')`; the parent replaced it with `/<([^>]*)(>?)/g` and a callback that keeps an unterminated `<` as-is. Measured: `'<'.repeat(40000)` → 4,793 ms with the old form, 0 ms with the #7385 form.

**X-1 · web-ui-only code with the removed shapes, reachable from a user-supplied URL — PORT (fix before the rest of this section)**

Two in-process fetch paths strip HTML with all three shapes the parent retired in #7384/#7385:

```js
.replace(/<script[\s\S]*?<\/script>/gi, '')
.replace(/<style[\s\S]*?<\/style>/gi, '')
.replace(/<[^>]+>/g, ' ')
```

- `server/lib/routes/auto-pipeline.mjs:206-208` — body budget `FETCH_MAX_BODY_BYTES * 4` = 256 KB (line 179).
- `server/lib/routes/pipeline.mjs:186-188` — body budget `PREVIEW_MAX_BODY_BYTES * 4` (line 178).

A fourth `<[^>]+>` on the Telegram-embed path (`auto-pipeline.mjs:145`) reads a slice of the same 256 KB response.

Both fetch a URL the user supplied and strip it synchronously in the Express process. Measured here on the third regex alone: `'<'.repeat(200000)` → **62,284 ms**. A 200 KB page of `<` therefore stalls the server's event loop for about a minute; the first two regexes have the same shape (each opener rescans to the end when no closer exists). This has no parent file to diff against — the parent fixed its own copies — so it is a port of the *fix*, not of a file: route both paths through the already-linear `htmlToText` in `server/lib/html-to-text.mjs`, or apply the #7385 form and a linear media strip in place. I did not assess authentication or rate limits on these two routes; that is for the owner's security triage.
- **PORT (source wave) — #7384 lazy comment regexes.** Nine web-ui files use `/<!--[\s\S]*?-->/g`: `cv-voice.mjs:112`, `sources/itviec.mjs:119`, `sources/startup-jobs.mjs:184`, `sources/germantechjobs.mjs:190`, `sources/careerviet.mjs:91,116`, `sources/senjob.mjs:85`, `sources/rexx.mjs:119`, `sources/telegram.mjs:121`. Measured: 20,000 unterminated `<!--` → 768 ms. The parent fixed this shape in `visibleText` (`_html-to-text.mjs`).
- **NOT VERIFIED HERE — #7384 per-provider.** The parent's commit touched 34 files; 27 providers have a same-stem web-ui source (`_country`, `applitrack`, `avature`, `beesite`, `builtin`, `computrabajo`, `csod`, `dassault`, `deutschebahn`, `factorial`, `hackernews`, `hecklerkoch`, `hiringroom`, `jobbankca`, `magneto`, `neogov`, `occ`, `peoplesoft`, `personio`, `phenom`, `radancy`, `remotli`, `rheinmetall`, `softgarden`, `successfactors`, `themuse`, `tkms`, `workable`). I did not diff those web-ui sources line by line. What I did establish: no `<(script|style)…[\s\S]*?<` lazy block regex exists in `web-ui/server`, and 40 files use a `<[^>]+>`-style shortcut.
- **NO-PORT — #7837 (`d65a2529`)** touches only a comment in `_html-to-text.mjs` (its Greenhouse body change is a source-wave item).

### A.6 Pre-range drift — found while auditing, NOT introduced by this range

These parent changes predate `eaa74c4b` and are absent from the web-ui mirror. Listed so the owner can decide whether this sync closes them; none is counted in A.0.

**P-L1 · HARD patterns and rungs in the parent's `liveness-core.mjs` missing from web-ui's** (established by reading both files in full):

| Parent pattern / rung | Parent line | Commit | web-ui |
|---|---|---|---|
| `/can't view this job because it's not available/i` | 65 | #5112 `753bd080`, 2026-10-13 | absent |
| `/\bthe job you(?:'re\| are) (?:looking\|searching) for (?:may \|might \|could )?(?:have \|has )?closed\b/i` (Eightfold) — exact source in the fenced block below the table | 72 | #6670 `f03cd3ff`, 2026-11-09 | absent |
| `/deze vacature is niet meer gepubliceerd/i` (VDAB) | 85 | #5244 `6caf821f`, 2026-10-14 | absent |
| `/\boferta cerrada el \d{1,2}\/\d{1,2}\/\d{4}/i` (getManfred) | 90 | #5350 `9155d1a1`, 2026-10-16 | absent |
| Polish ×5: `og[łl]oszenie wygas[łl]o`, `pracodawca zakonczy[łl] zbieranie zg[łl]oszen`, `oferta (jest )?nieaktualna`, `oferta archiwalna`, `kandydaci nie sa juz akceptowani` | 104-108 | #5617 `09a55480`, 2026-10-21 | absent |
| `EXPIRED_URL_PATTERNS` += the Paylocity `jobnotfound` URL pattern (exact source below) | 192 | #6599 `64ea4e3e`, 2026-11-06 | absent (web-ui lines 171-173 have only `error=true`) |
| `deadlinePassed` → `expired` / `deadline_passed` (CareerViet `het han nop DD/MM/YYYY`, Asia/Ho_Chi_Minh), placed after `redirected_off_posting`, before the apply control | 261-282, 439-442 | #5367 `5a9738d4`, 2026-10-18 | absent; web-ui's comment at line 191-196 acknowledges the parent's rung |
| 401/451 → `uncertain` / `access_blocked` | 397-400 | #5879 `eb52607a`, 2026-10-26 | **covered differently**: any non-2xx → `uncertain` / `http_status` (web-ui lines 345-350; `tests/scan-reposts-liveness.test.mjs:74-81`) |
| `insufficient_content` → `uncertain` | 469-471 | #5408 | **diverges**: web-ui returns `result: 'expired'` (lines 394-396). Test-only today (A.1 structural fact); the parent's rationale is the same asymmetry ADR-0004 is built on |

Exact sources for the two rows that do not survive a Markdown table (copied from the parent file, `git show upstream/main:liveness-core.mjs`):

```js
/\bthe job you(?:'re| are) (?:looking|searching) for (?:may |might |could )?(?:have |has )?closed\b/i,   // line 72
/recruiting\.paylocity\.com\/recruiting\/jobs\/jobnotfound(?:\/|\?|#|$)/i,                             // line 192
```

**P-L2 · API rungs in the parent but not in web-ui.** The parent's rung list is identical at both ends of the range — 20 rungs: `greenhouse-embedded, greenhouse, lever, workable, workable-short, ashby, workday, smartrecruiters, zoho-recruit, hirehive, ultipro, hibob, arbeitsagentur, weworkremotely, linkedin, nofluffjobs, tencent, meituan, alibaba, vdab`. web-ui has 9. Missing: `workable`, `workable-short`, `zoho-recruit`, `hirehive`, `hibob`, `linkedin`, `nofluffjobs`, `tencent`, `meituan`, `alibaba`, `vdab`. Also missing: the Workday `interpretStatuses: [403]` + `classifyWorkday403` reading (a withdrawn posting answers a structured 403). I found no CHANGELOG note declaring these a no-port (searching `liveness` × rung names returns only lines 187, 343, 1617, none about them). These matter at runtime: they decide the "Still live?" verdict.

**P-T1 · Trust allowlist, pre-range.** In the parent, absent from web-ui, where web-ui has the source: `careers.hibob.com` (#6502, 2026-11-06), `hirehive.com` (#6503, 2026-11-06), `join.com` (#5753, 2026-10-24), `paylocity.com` (#5687, 2026-10-24), `recruitmentplatform.com` (#6790, 2026-11-10). web-ui-only entries to keep: `comeet.co`, `personio.com`, `personio.de`, `solid.jobs`.

**P-R1 · Reposts.** Parent `detectReposts(rows, windowDays, minSpan = MIN_REPOST_SPAN_DAYS, aggregators = null)` vs web-ui `detectReposts(rows, windowDays)` (`detect-reposts.mjs:88`). `minSpan` (parent 2026-08-21, "concurrent openings were reported as reposts") and the aggregator-board skip (2026-08-22) are not mirrored. CHANGELOG line 2232 already records the aggregator skip as "queued for a follow-up". web-ui does group by source (lines 151-173).

**P-U1 · URL key.** `foldHostname` (trailing-dot root label) is in the parent's `normalizeUrl` and not in web-ui's.

---

## TASK B — upstream GitHub activity

All queries read-only against `career-ops-hq/career-ops` (`gh pr list / pr view / issue list`, GET only). `gh` v2.98.0, authenticated as `Fighter90`. Snapshot taken 2026-11-28.

### B.1 Open pull requests — the specified `--limit 100` truncates

`gh pr list --state open --limit 100` returns exactly 100 rows because there are **151 open PRs (29 drafts)**. The 51 older ones were fetched with `--limit 400` and scanned by title; anything relevant from them is included below. Not printed: docs/i18n/modes PRs, CLI-flag validation PRs (`abankar1`'s "refuse an empty --flag" series #7960-#7964, #7918, #7920, #7927), CV/LaTeX PRs, and the parent's own `web/` app PRs — separate surface per ADR-0003.

### B.1a WATCH — open PRs that touch providers or scanner logic web-ui mirrors

"files" lists non-test paths; `tests=` counts test files. State is as GitHub reports it today.

**Changes to existing web-ui sources (port when merged):**

| PR | Title | State | Files | Why web-ui cares |
|---|---|---|---|---|
| #7894 | fix(smartrecruiters): read the work model from location.hybrid and lo… | mergeable | `providers/smartrecruiters.mjs`, `templates/portals.example.yml`, `docs/SUPPORTED_JOB_BOARDS.md` (tests=1) | web-ui has `sources/smartrecruiters.mjs` |
| #7789 | fix(google): read each posting's date so max_posting_age_days applies | **CONFLICTING** | `providers/google.mjs` (tests=1) | web-ui has `sources/google.mjs`; also overlaps Task C #7813 / age-window concepts |
| #7528 | fix(workday): drop a "Posted 30+ Days Ago" posting that is outside the age window (#7514) | mergeable | `providers/workday.mjs`, `providers/_types.js`, `scan.mjs` (tests=1) | web-ui has `sources/workday.mjs`; note it also touches `scan.mjs` (a standing no-port class) — the provider half is what ports |
| #7684 | fix(providers/radancy): attach requisitionId to preserve distinct roles with matching titles | mergeable | `providers/radancy.mjs` (tests=1) | web-ui has `sources/radancy.mjs`; same-title distinct roles is a dedup bug class |
| #7101 | feat(solidjobs): opt-in workplace filter | mergeable | `providers/solidjobs.mjs`, `templates/portals.example.yml`, docs (tests=1) | web-ui has `sources/solidjobs.mjs` |
| #7100 | feat(providers): opt-in workplace and language filters for JustJoin and NoFluffJobs | mergeable | `providers/justjoin.mjs`, `providers/nofluffjobs.mjs`, `templates/portals.example.yml`, docs (tests=2) | web-ui has `sources/justjoin.mjs` and `sources/nofluffjobs.mjs` (not to be confused with `join.mjs`, the JOIN ATS) |
| #6638 | feat(apple): full_board walks the whole location once, unsearched | **DRAFT**, mergeable | `providers/apple.mjs`, `templates/portals.example.yml`, docs (tests=1) | web-ui's Apple full-board walk shipped in v1.271.7 (parent #6634); compare before assuming a gap |
| #6637 | fix(eightfold): wait out mid-walk 429s instead of ending the board | **DRAFT, CONFLICTING** | `providers/eightfold.mjs`, docs (tests=1) | web-ui has `sources/eightfold.mjs`; compare its 429 handling before assuming a gap |

**Changes to scanner / shared logic web-ui mirrors or re-implements:**

| PR | Title | State | Files | Why web-ui cares |
|---|---|---|---|---|
| #7705 | fix(classify-tier): read New Grad labels as entry level | mergeable | `classify-tier.mjs` (tests=1) | web-ui has `server/lib/classify-tier.mjs`; its entry patterns (lines 46-50) contain no "new grad" label, so this will be a port |
| #7463 | fix(jd-years): read full JDs on 20+ hosts and stop false "none stated" | **CONFLICTING** | `jd-years.mjs`, `lib/jd-host-readers.mjs`, `lib/jd-page-fetch.mjs`, `lib/jd-parse.mjs`, `fetch-jd.mjs`, `modes/pipeline.md` (tests=4) | web-ui has `server/lib/jd-years.mjs` and `jd-parse.mjs`; the largest of the scanner PRs |
| #7434 | fix(scan): match gender-inclusive job titles | mergeable | `title-keywords.mjs` (tests=1) | no `title-keywords.mjs` in web-ui; check `title-fit.mjs` / `role-matcher.mjs` for the same gap |
| #7464 | fix(scan): retry rate-limited boards and report unread boards loudly | **CONFLICTING** | `lib/deferred-board-retry.mjs`, `providers/_host-pacing.mjs`, `providers/_http.mjs`, `scan.mjs`, `validate-portals.mjs`, docs (tests=3) | web-ui re-implements pacing/retry in `sources/_*.mjs` and `http-json.mjs`; concept applies even though `scan.mjs` is a no-port |
| #7941 | fix(scan-history): read CRLF rows without trailing carriage returns | mergeable | `lib/scan-history-columns.mjs` (tests=1) | **applies to web-ui today, independently of the PR**: its own history readers split on `\n` only — `detect-reposts.mjs:53`, `posting-close.mjs:166`, `en-scanner.mjs:417`, `:478`, `:1152`. I did not verify whether a later `.trim()` masks the trailing `\r` |
| #7934 | fix(ats-vendor): fold trailing root dot in posting hostnames | mergeable | `ats-vendor.mjs`, `history-ats-seeds.mjs` (tests=1) | same trailing-dot class as P-U1; web-ui has no `ats-vendor.mjs`, so check its source host pins instead |
| #7820 | fix(scan): keep local jd offers in pipeline and scan history (#7740) | **CONFLICTING** | `scan.mjs` (tests=1) | **reverses part of #7591**, which this range ports (A.4): it would re-admit `local:jds/…` references that #7591 refuses at the write boundary. web-ui's `defaultUrlGate` already refuses `local:`; if this merges, re-read before porting the #7591 half |
| #7349 | feat(keyword-match): report where a present keyword landed (#7066) | **CONFLICTING** | `keyword-match.mjs` (tests=1) | no web-ui mirror |
| #7940 | fix(provider-id-cache): persist cache keys that shadow Object.prototype | mergeable | `provider-id-cache.mjs` (tests=1) | no web-ui mirror; prototype-shadowing keys are a class worth a glance in web-ui's own `Map`-less caches |
| #6200 | fix(scan): add salary_filter.min_by_currency so a floor applies per currency | mergeability UNKNOWN | `scan.mjs`, `templates/portals.example.yml` (tests=1) | filter concept for the scan page |
| #7807 | fix(openai): redact the API key from a streamed error message too | mergeable | `openai-eval.mjs`, `openai-tailor.mjs` (tests=1) | parent files are "not mirrored", but web-ui ships its own `server/lib/openai.mjs` streaming client; `rg -i redact` finds nothing there. **Not verified** whether web-ui's stream error path can echo the key — worth a look |

**New providers (adopt only with the source wave):** #7828 Net-Empregos (mergeable; also edits `providers/_http.mjs`, `_http-cache.mjs`, `_types.js`), #6549 USAJobs (CONFLICTING), #7536 Naukri job-alert import (mergeable; also edits **`url-key.mjs`** and `lib/jd-page-fetch.mjs` — would add a dedup key web-ui's mirror must follow), #4352 Empfehlungsbund + YER, #3911 Kalibrr + Indonesian `liveness-core.mjs` patterns (open since 2026-09-05, CONFLICTING, tests=0 — low signal).

**Tracker / funnel logic (concept-level for Task C):** #7351 DRAFT "record a re-apply cooldown when a row is marked Rejected" (23 files, CONFLICTING — new `lib/reapply-windows.mjs`, `lib/status-hooks.mjs`, edits `scan.mjs` cooldown filter, the parent's `web/` status route); #7689 "preserve application status when a listing closes" (CONFLICTING); #7939 "keep every retracted stage out of the funnel" (`funnel-stages.mjs`; no web-ui mirror, funnel numbers are relayed through `stats.mjs`).

### B.2 Open issues relevant to web-ui, and whether the range already fixes them

**317 open issues.** The specified `--limit 150` returns the 150 newest (back to 2026-10-25); the remaining 167 older ones were not read. The "does the range reference it" test, however, ran over all 317: the range's commit messages cite **879 distinct `#numbers`**, and **16 of them are still-open issues**.

Method and its limit: "fixed in range" below means a commit in `eaa74c4b..upstream/main` cites the issue number and its subject reads as the implementation. A fix that landed without citing the number would be missed; for the provider bugs I also searched commit subjects by keyword (shown where it changes the answer).

**A. Implemented in the range, issue still open** (cited by a range commit):

| Issue | Gist | Range commit | web-ui angle |
|---|---|---|---|
| #7436 | scan: suggest `content_filter.positive` terms from JDs of postings that reached an interview (read-only) | `ffe0d56d` feat(scan): … (#7437), 2026-11-20 | scan page feature concept → Task C |
| #7221 | AI Skill Proof Builder — map skills to GitHub repo evidence | `81998438` feat(skill-proof) … (#7269) | new CLI `skill-proof.mjs` + `skill-proof-core.mjs` → Task C |
| #6940 | measure the user's writing from `writing-samples/`, warn on drift | `d4f92fef` (#7162) | → Task C |
| #6782 | `career-profile.mjs` import splits each experience into three entries | `7b473ec9` fix(career-profile) … (#7074) | web-ui imports CVs through its own `cv-import.mjs`; whether it shares the parse shape was **not checked** — worth a look |
| #6255 | pdf-mode fact-gate blind spots, stale examples, skill-gap heading miss | cited by `ed21a7e1` fix(fact-gate) … (#6519); the issue is still open and open PR #6300 (jd-skill-gap) also targets it. How much of it the range closes was **not verified** | relayed (`verify-cv-facts`), no port |
| #5419 | tracker: no consistent way to record permanent vs fixed-term | `3cacc0a8` feat(scan): read employment type from five sources and filter on it (#6967) — the scan half; the tracker-tag proposal is untouched | pipeline/tracker column concept |
| #5269 | Dashboard: show pending pipeline rows and start their evaluations | #7033, #7158, #7345 (2026-11-13 → 11-18) | Go dashboard TUI — separate surface, SKIP |
| #6667 | one filename standard for generated artifacts | parts 1-2 landed (#7001, #7003); part 3 is open PR #7055 | not mirrored |

The other cited-but-open issues are CLI/docs/CI and not web-ui concerns: #7707 (headless docs — fixed by `7bf3e6ce` #7922, issue presumably awaiting close), #7564, #7527, #7441 (web-alpha / batch-runner), #5947, #4963, #4899, #3407, #2876, #1583.

**B. Provider / scanner bug reports the range does NOT fix** (no commit cites the number; the fix is an open PR or absent):

| Issue | Gist | Fix status | web-ui exposure |
|---|---|---|---|
| #7887 (2026-11-27) | **agentic-jobs provider broken — every scan fails with HTTP 404** | no PR yet | **web-ui is on the identical endpoint**: `sources/agenticjobs.mjs:38-43` → `https://agentic-engineering-jobs.com/api/v1/jobs`, same as the parent (`providers/agentic-jobs.mjs:34-35`). I did not probe the live site. Highest-priority item in this table |
| #7514 (2026-11-20) | workday: "Posted 30+ Days Ago" bypasses `max_posting_age_days < 30` | open PR #7528 | web-ui's workday emits `date: toIsoDate(j.postedOn)` → `''` for that prose (`sources/workday.mjs:519-524`), overwritten only when a detail GET was paid. An undated row's treatment by the age filter was **not verified**; the shape suggests the same gap |
| #7433 (2026-11-19) | `title_filter` silently misses gender-inclusive titles (Chargé·e, Chargé(e)) | open PR #7434 (`title-keywords.mjs`) | no inclusive-title handling found by grep in web-ui's `title-fit.mjs`, `text-key.mjs`, `en-scanner.mjs`; behaviour **not verified** by test |
| #6633 (2026-11-07) | eightfold: a mid-walk 429 ends the board | open **draft** PR #6637; the range has a related but different fix, `183c6bc8` "serialize boards sharing Eightfold's rate limit (#7604)" | web-ui has `sources/eightfold.mjs`; whether it ends the board on a mid-walk 429 was **not checked** |
| #7746 (2026-11-24) | `scan:full` does not apply `employment_type_filter` | no PR | `scan:full` (reverse-ATS sweep) is a standing no-port in web-ui |
| #7356 (2026-11-18) | cut a company's repeated About copy before `rescue_title_misses` | no PR | scanner logic; concept applies to web-ui's rescue path if it has one — **not checked** |
| #6369 (2026-10-31) | `pdfIndexEntryForReport` matches `pdf-index.tsv` by report number only; a `kind=cover` row can be served as the CV | no PR | area:web in the parent; web-ui has its own PDF index — **not checked** whether it shares the lookup |
| #6430 (2026-11-03) | careerviet and itviec carry the same city lookup twice | no PR (good first issue) | web-ui has both sources |
| #7815 (2026-11-22) | `scan --verify` can never exit: egress-proxy leaves half-open CONNECT tunnels | open PR #7816 | CLI egress proxy — not web-ui |
| Employer-registry reports — #7658, #6472 (Spring Health → Ashby) | registry gaps | — | web-ui reads the registry through sources/employer data; source-wave concern |

**C. Feature requests for surfaces the SPA shares — range status:**

| Issue | Asks for | Range | web-ui today |
|---|---|---|---|
| #5977 | Pipeline: a Preparation stage beside Evaluated | **yes** — `15aef6aa` feat(web): Preparation page and prep checklist (#6824) | Task C |
| #5978 | Pipeline: add/edit/delete tracker job notes in the web UI | no commit matches "job notes" | Task C |
| #5976 | Pipeline Inbox: select all shown jobs for batch scoring | no commit matches | Task C (batch view) |
| #5894 | move Inbox jobs into the tracker without scoring | **related** — `dddcf801` feat(web): add a pasted URL to the pipeline without evaluating it (#7819) | Task C |
| #7015 | per-source funnel report | **yes** — `801bff64` feat(scan): per-source funnel table in the run summary (#7099) | Task C |
| #7797 | eval: fast match, then full scoring | **related** — `12c3811e` feat(pipeline): opt-in heuristic prescore gate (#7813) | Task C |
| #7233 | Role Change Radar: compare with preserved descriptions | **related** — `b1f14d7c` feat(application-details): add Role Change Radar (#7234); the preserved-description comparison in the issue is the follow-up | Task C |
| #7066 | keyword-match: report *where* a present keyword landed | open PR #7349 | no mirror |
| #7350 | record a re-apply cooldown when a row is marked Rejected | open **draft** PR #7351 (23 files) | concept for tracker + `cooldown.mjs` |
| #7113 | dashboard: run a liveness check from the tracker screen | — | web-ui already has it: "Still live?" on `#/tracker` (`public/js/lib/tracker-stages.js:538-590`) |
| #7913 | `title_filter` unless-clauses, headless `search_queries`, empty-board memory | no | — |
| #7914 | zero-token liveness gate for batch; pipeline-to-batch-input | no | — |
| #7917 / #7792 | workday `search_text`; eightfold keyword+location search | no | — |
| #7761 | `Job`: more than one country code | no | — |
| #7739 | salary-gap: use the pay band for the candidate's location | open PR #7757 | — |
| #7678 / #7679 | move a tracked row from an aggregator link to the employer posting; aggregator step can move Applied → Discarded | open PR #7689 | — |
| #6898, #6792, #7916 | CV: evidence-backed bullet preview; content variants; IC resume templates | #6792 is open PR #7014 | CV surfaces exist (`cv.js`, `cv-studio.js`) |
| #6860 | evaluate from a script-built brief (model returns JSON) | no | — |
| #7696 | optional Firecrawl plugin for checking postings | plugin-candidate | liveness-adjacent, plugin surface |

### B.3 PRs merged after `e1987a97` — for the next sync

The range tip merged as **#7942 at 2026-11-28T11:26:08Z**. Exactly **one** PR has merged since (snapshot 2026-11-28):

| PR | Merged | Author | Title | Files | For web-ui |
|---|---|---|---|---|---|
| **#3709** | 2026-11-28T17:50:21Z | santifer | fix(web): surface the follow-up the CLI just scheduled, and name the status select | 6, all under the parent's `web/`: `web/src/app/api/status/route.ts`, `web/src/components/status-select.tsx`, `web/src/lib/pipeline-status.mjs`, `web/src/lib/status-feedback.mjs` (+2 `web/tests`) | separate surface — **no port**. Concept only: after a status change, say which follow-up was scheduled (Task C, low) |

Remote head of `main` is therefore `521ed32c` (`gh api …/commits/main`), one commit ahead of the local `upstream/main`. The next sync's range is `e1987a97..521ed32c` — a single commit — unless more merge before then.

### B.4 Recently closed issues that touch code web-ui has

From the 100 most recently updated closed issues; only those with a web-ui angle.

- **#7785 — "workday provider: HTTP 429 from Workday CXS for Node `fetch`, 200 for curl (not rate-based)"** → fixed in range by `5d5e611a` fix(http): omit `ALPNProtocols` in direct undici TLS connections (#7843), 2026-11-27: a new `providers/_tls-connect.mjs` (140 lines) plus `_http.mjs` and `_connection-scope.mjs`. The issue documents 429s for Node's built-in fetch and 200 for curl across 14 Workday tenants.
  **web-ui has the same shape and nothing equivalent.** Its scanner transport is the global `fetch` (`server/lib/http-json.mjs:43` "global `fetch` is the transport"; requests at `:222`, `:399`, `:450`), and `web-ui/server` contains no `ALPNProtocols`, `tls.connect` or custom dispatcher (repo-wide `rg`: 0 hits), nor any CHANGELOG mention of #7785 / #7843. Not probed live. The parent's fix imports `undici` at runtime, which `server/lib/safe-fetch.mjs:25-28` says web-ui avoids on purpose — so this is an **owner decision**, not a line port: route CXS POSTs over a `node:https` transport, or revisit the undici stance. Outside Task A's mirror list; flagged for whoever scopes transport and sources.
- **#7861 — "Malformed tracker link cells trigger quadratic rescanning"** → by title, `1ca8a3c2` fix(tracker): avoid rescanning incomplete link labels (#7912) — no range commit cites the issue number. A loop-advance fix in `tracker-parse.mjs` (`linkedReportNumbers`). web-ui has no `linkedReportNumbers` counterpart (`rg -l` over `server`, `public/js`: 0 files) → no port.
- **#7740 — "provider offers whose url is `local:jds/...` are silently dropped since #7591"** — closed 2026-11-26. The range's answer is `ea9c1002` (#7748): the run summary *reports* the refused rows instead of claiming they were saved. PR **#7820**, which would instead keep them, is **still open** (CONFLICTING). See B.1a: if it merges it reverses part of the #7591 gate this report asks to port.
- **#7832 — "Filter foreign on-site roles without relocation and visa support"** — closed 2026-11-26; no range commit cites it. Topically related commits in the range are `8dd9cbb1` (#7264, a generic Remote allow token) and `e480ba64` (#7413, `visa_filter`); **not confirmed** as its fix. Location/visa filter logic — source/filter wave.
- **#7315 — "a board read through keyword queries is never reported as partly read"** → `00149e8d` feat(google): opt-in full_board mode walks the whole unqueried results listing (#7320). A Google provider change; web-ui has `sources/google.mjs` — source wave.
- **#7426 — "Web Apply: skip the in-app browser on sites the candidate signs in to"** — closed; no range commit cites it; the matching change by title is `5ba0e2f7` (#7431), parent `web/` apply flow. web-ui's `views/apply.js` is a checklist view; **not checked** whether any equivalent applies.
- Parent-`web/` only (separate surface): #7902, #7899, #7897, #7883, #7891, #7889, #7873, #7870, #7868, #7863, #7802, #7643.

---

## TASK C — user-facing feature concepts in the range

**Rule applied:** "Parent UI/dashboard features → mirror the CONCEPT in the SPA if user-facing". Source: `git log --format='%h %s' eaa74c4b..upstream/main | grep -E ' feat'`, minus the employers-registry batches, new-provider commits and CLI-only infrastructure. Each row was checked against the web-ui view it would live in (the view file exists — all cited paths are under `web-ui/public/js/views/`) and against `web-ui/CHANGELOG.md` + the view's code.

**Recommendations:** BACKLOG = a real feature for the web UI, owner's decision · SKIP = parent-`web/`-only, CLI-only or Go TUI · ALREADY = web-ui has it.

### C.1 The fourteen candidates named in the brief

| # | Feature (PR · commit) | What the parent shipped | web-ui view | web-ui today (evidence) | Rec. |
|---|---|---|---|---|---|
| 1 | **Role Change Radar** (#7234 · `b1f14d7c`) | `role-change-radar.mjs` + `lib/role-change-compare.mjs`: re-reads a posting (or takes a pasted description), compares it with the archived capture of the evaluated report and warns when the role has changed; a panel on the parent's report view | `views/tracker.js`, `views/reports.js` (both exist) | nothing: `radar` appears nowhere in `public/js`, `server`, CHANGELOG (0 hits) | **BACKLOG** (medium). Directly useful on a tracked row ("has this role changed since I scored it?"). The parent's core is a deterministic CLI, so web-ui would more likely **relay** it (ADR-0003) than mirror; the fetch half uses Playwright, which web-ui forbids, so the pasted-description or static-fetch path is the fit |
| 2 | **offer-prep vs archived posting** (#7836 · `9aaaf7db`; #7845 · `0456952a`) | both commits change only `modes/offer-prep.md` — a CLI mode prompt | — | CHANGELOG:3305 already classes `offer-prep` as "CLI-only / non-mirrored" | **SKIP** (mode prompt, not a UI feature) |
| 3 | **Preparation page + prep checklist** (#6824 · `15aef6aa`) | parent web: a tree of `output/` files per application with preview, plus tickable `- [ ]` items and personal tasks saved in `data/prep-progress.json` | `views/pipeline.js`, `views/tasks.js`, `views/reports.js` (exist) | no "preparation"/"prep checklist" in CHANGELOG (0); `views/pipeline.js` has no prep UI. A tasks board exists (`views/tasks.js`; CHANGELOG:174: "two boards, two datasets") | **BACKLOG** (medium) for the *prep checklist per tracked application* — it is a tracker-adjacent to-do list web-ui has no equivalent for. The `output/` file browser is **SKIP**-ish: web-ui already has a reports browser; an `output/` tree with PDF preview is a larger, separate decision |
| 4 | **Pipeline sort default** (#7213 · `8ce273fd`) | parent web: a "Make default" pill that persists Best fit / Newest (`localStorage career-ops:inbox-sort`) | `views/pipeline.js` (exists) | no sort control at all — the queue renders in arrival order; neither `views/pipeline.js` nor `server/lib/routes/pipeline.mjs` sorts. Only a view *mode* is persisted (`career-ops-ui:pipeView`, `views/pipeline.js:48-166`) | **BACKLOG** (low-medium). The concept arrives here as two steps: add a sort (fit vs recency), then remember it |
| 5 | **Add a pasted URL to the pipeline without evaluating** (#7819 · `dddcf801`) | parent web: "Add to pipeline" next to Evaluate; one Pending row, plus a `jds/` capture when JD text is pasted | `views/pipeline.js`, `views/scan/runner.js`, `app.js` | **has it**: `POST /api/pipeline` (`server/lib/routes/pipeline.mjs:71`, `url` + optional `comp`), add field `views/pipeline.js:1196`, quick-add `app.js:459,469`, "add to pipeline" on a scan result `views/scan/runner.js:386`, preview `GET /api/pipeline/preview` (`routes/pipeline.mjs:164`) | **ALREADY** — no action. Only the "capture pasted JD text too" half is absent (the route takes a URL only) |
| 6 | **Heuristic prescore gate** (#7813 · `12c3811e`) | `prescore.mjs`: zero-token pre-score (regex/set comparisons against `profile.yml` + `cv.md`) so the pipeline spends no LLM call on an obvious no; opt-in `pipeline.prescore.enabled` | `views/pipeline.js`, `views/auto.js`, `views/evaluate.js`, `views/config.js` (exist) | nothing (CHANGELOG 0; no `prescore` in `server/`). Auto-pipeline evaluates each entry through `/api/evaluate` (`public/js/lib/auto-pipeline.js:12`) | **BACKLOG** (medium-high — the clearest token saver in this list). Pure module → a mirror, plus an opt-in switch in `#/config` |
| 7 | **Per-source funnel** (#7099 · `801bff64`) | a per-source funnel table in the scan run summary — every offer counted in exactly one column (added, seen, title, other) | `views/scan.js`, `views/scan/runner.js` (exist) | only a per-source cap (`views/scan.js:402-407`, `:694-697`); the scanner logs aggregate lines (`en-scanner.mjs:1016`) and keeps no per-source skip table; CHANGELOG has no per-source funnel | **BACKLOG** (medium). "Which sources produce keepers" is a natural scan-page table; needs bookkeeping the in-process scanner does not do today |
| 8 | **Explore fit filter / multi-key sort / list view** (#7061 · `3a758d25`) | three results-toolbar controls: Strong/Related/Weak fit toggles; multi-key sort (Fresh, Title, Company, Fit) with per-key direction; a list view | `views/scan.js`, `views/scan/filters.js`, `public/js/lib/scan-results.js` (exist) | **partial**: fit bands already computed (`server/lib/title-fit.mjs:22,77`) but no toggles; sort is single-key over `title\|seniority\|salary` with direction, URL-seeded (`views/scan.js:169-177`) — no Fresh/Company/Fit keys, no priority; the density toggle was removed by owner decision (`views/scan.js:508-509`), rows-per-page only | **BACKLOG** (medium) for fit toggles + Fresh/Company/Fit sort keys — cheap, the bands exist. **SKIP** the list view unless the owner reverses the density decision; multi-key priority is nice-to-have |
| 9 | **Appearance settings** (#6905 · `bb3da6a8`) | parent web: a font per role (system or uploaded), text-size sliders, page width, hideable sidebar; `config/ui-appearance.json` | `views/config.js` (exists; Appearance card at `:958-984`, v1.104.0) | light/dark theme (`public/js/lib/theme-bootstrap.js`) and a logo toggle; no text size, page width or font controls (CHANGELOG hits for those words are screenshot notes) | **BACKLOG** (low) for text size + page width — the accessible core. **SKIP** per-role/uploaded fonts (heavy, little value in an SPA) |
| 10 | **cv verify-all** (#7401 · `39784fa4`) | `verify-all.mjs`: facts + ATS (HTML) + voice checks on one candidate-facing file, and `--links` dead-link check | `views/cv-studio.js`, `views/cv.js` (exist) | **partial**: separate "Verify facts" (`POST /api/cv-studio/verify-facts`, `routes/cv-studio.mjs:349`) and voice check (`/api/cv-studio/voice-check`, `:389`) relays; no one-click pre-send check, no ATS-verify relay in the cv-studio routes, no dead-link check | **BACKLOG** (low-medium): one "Pre-send check" action in CV Studio that runs the existing relays together and reports in one place |
| 11 | **Writing samples** (#7162 · `d4f92fef`) | `writing-profile.mjs` measures sentence length, contractions and first-person use in `writing-samples/` → `data/writing-profile.json`, used to warn when a draft drifts | `views/cv-studio.js` (exists) | CV Studio already reads `writing-samples/` + `voice-dna.md` as prompt grounding (`server/lib/routes/cv-studio.mjs:6,52`); `cv-voice.mjs` is a stock-phrase lint (port of #6178). No measured profile | **SKIP** the CLI. A measured profile is **BACKLOG** (low) only if drift warnings are wanted in CV Studio |
| 12 | **Skill Proof Builder** (#7269 · `81998438`) | `skill-proof.mjs` + `skill-proof-core.mjs`: deterministic skill → GitHub-repository evidence (issue #7221) | `views/cv-studio.js` would be the home | nothing (0 hits in CHANGELOG, `server`, `public/js`, `bin`, `scripts`) | **SKIP** (CLI-only in the parent, not a UI/dashboard feature). If wanted as a CV Studio panel it would be a relay |
| 13 | **pii-workspace** (#5714 · `09318783`) | `pii-workspace.mjs` CLI (tokenize/restore a local workspace) **and** a privacy guard that blocks an outbound LLM request carrying a configured protected value or detectable PII (fail-closed) | `views/config.js` for a switch; egress in `server/lib/llm-dispatch.mjs`, `openai.mjs`, `anthropic.mjs` | a browser-side "Privacy mask" for shared CV samples (CHANGELOG:3886); **no PII guard on web-ui's own LLM egress** (`rg -i 'pii\|redact\|protected'` in those three modules + `security.mjs`: only a user-agent comment) | **SKIP** the CLI. **BACKLOG (owner decision, privacy)** for the guard concept: web-ui sends CV and JD text to third-party APIs from its own clients |
| 14 | **Queue heavy runs** (#7432 · `1d159dca`) | parent web `run-slots.mjs`: "Score shortlist" no longer starts N AI CLI runs at once (a 15-role shortlist could spend a subscription's usage window) | `views/auto.js`, `views/batch.js`, `views/pipeline.js` (exist) | **partial**: the batch view has a manual 1/2/3 parallel selector (`views/batch.js:246-255`); the auto-pipeline has no limiter (no concurrency keyword in `public/js/lib/auto-pipeline.js`) — its actual fan-out was **not verified** | **BACKLOG** (medium). web-ui's cost is API rate limits and tokens rather than a CLI window, but the failure is the same: N parallel evaluations → 429s and failed reports |

### C.2 Other user-facing feats in the range worth a decision

| Feature (PR · commit) | web-ui state | Rec. |
|---|---|---|
| **`Speculative` pipeline state** (#824 · `c687a6f8`): `templates/states.yml` gains `speculative` (label Speculative, aliases `spec`, `gambit`, `dashboard_group: speculative`) for create-a-role pitches | `server/lib/states.mjs` reads the parent's `states.yml` at runtime (`readCanonicalStates`, line 50), so the state flows in — but the built-in `FALLBACK` list (lines 24-35) lacks it, and which tracker tab a Speculative row lands in was not checked | **PORT (tiny) + verify**: add `speculative` to `FALLBACK`; check tab placement in `public/js/lib/tracker-stages.js`. The gambit *mode* itself is a CLI mode → SKIP |
| **Awaiting-decision ages** (#7733 · `8b97a100`): days since found / posted / last checked open, from `data/liveness-checks.tsv` + `lib/posting-facts.mjs` | `/api/liveness` is on-demand and persists nothing by design (`server/lib/routes/liveness.mjs:9-10`); pipeline rows carry no first-seen | **SKIP** the "last checked" half (needs a liveness log web-ui deliberately does not write). "Days since found" from scan-history is BACKLOG (low) |
| **content_filter.positive suggestions** (#7437 · `ffe0d56d`): read-only ranking of terms from JDs that reached interview | content_filter config exists (11 CHANGELOG hits); no suggestions | **BACKLOG** (low) — a scan-page helper |
| **Page format control** (#7613 · `09e2953b`): Letter / A4 / no preference in Settings, writing `page_format` | no `page_format` field in `views/config.js`, `env-config.mjs`, `config-field-domains.mjs` (0 hits); CHANGELOG:1407 — web-ui no longer overrides the profile's page format | **BACKLOG** (low, small) — a selector in `#/config`, since web-ui's PDFs follow the profile |
| **Scan filters**: `workplace_filter` (#7008 · `3bb9fde1`), employment-type filter (#6967 · `3cacc0a8`), per-company `title_filter` (#7354 · `eb0a0bf0`) | the in-process scanner has the global `portals.title_filter` only (`server/lib/en-scanner.mjs:592`); none of the three (0 hits) | **BACKLOG — scanner scope**: real scan-page features, but they are scanner logic; confirm with whoever scopes the scanner/sources wave |
| Go dashboard TUI Inbox work (#7033, #7158, #7345), `--expect-status` (#7767) | Go program / parent `web/` | **SKIP** (separate surface) |
| Parent-`web/` apply flow: sign-in handoff hosts (#7431) | `views/apply.js` is a checklist view | **SKIP** |
| `keyword-match` lists CV skills not named in the JD (#7147) | no `keyword-match.mjs` mirror | **SKIP** (CLI eval tool) |
| Already relayed — arrives with the deployed parent, no port: `posting-guard.mjs` (#6146 — web-ui relay since CAR-182, `routes/runners.mjs:260-303`), `doctor --check-data` (#7594), recruiter-named CV copy (#7582), `invite-match` (#7882), batch aggregator dedupe (#7641) | — | **no change** |

### C.3 BACKLOG, in the order I would put it to the owner

1. **Heuristic prescore gate** (#7813) — token saver, pure module, opt-in.
2. **Run queue for heavy evaluations** (#7432) — prevents 429 storms; confirm the auto-pipeline's fan-out first.
3. **Role Change Radar** (#7234) — as a relay on the tracker row / report.
4. **Prep checklist per application** (#6824) — the checklist half.
5. **Scan results: fit toggles + Fresh/Company/Fit sort keys** (#7061); **per-source funnel table** (#7099).
6. **One-click pre-send check in CV Studio** (#7401).
7. **Pipeline sort + remembered default** (#7213).
8. Smaller: `Speculative` in the states fallback (#824), page-format selector (#7613), text size / page width (#6905), content_filter suggestions (#7437).
9. **Owner's privacy decision:** a PII guard on web-ui's outbound LLM requests (#5714's concept).

**SKIP:** offer-prep mode changes (#7836, #7845), Skill Proof Builder (#7269), writing-profile CLI (#7162), pii-workspace CLI (#5714), Go TUI dashboard work, parent-`web/` apply/expect-status (#7431, #7767), keyword-match (#7147), gambit mode (#824). **ALREADY:** add-URL-without-evaluating (#7819).

### C.4 Not verified

- Whether `views/auto.js` / `public/js/lib/auto-pipeline.js` fires evaluations in parallel (C.1 #14) — only the absence of a limiter keyword was checked.
- Which tracker tab receives a `Speculative` row (C.2).
- Whether web-ui's CV surfaces have an ATS-verify relay outside the cv-studio routes (C.1 #10).
- I did not open any parent `web/` component; every "what the parent shipped" line comes from the commit message and file list.
