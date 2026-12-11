# Scope 02 — Modified providers, slice 1 (29 slugs: `greenhouse` … `radancy`)

**Range:** `eaa74c4b..upstream/main` (`e1987a97`) in `career-ops`.
**Port target:** `web-ui` (paths below are relative to it unless they start with `providers/` or `tests/`, which mean the parent).
**Method:** for every slug I read the upstream `git log` + `git diff`, the web-ui mirror `server/lib/sources/<slug>.mjs`, its adapter `server/lib/portals/adapters/<slug>.mjs`, and the web-ui test list. Items marked **✔run** were additionally confirmed by executing web-ui pure functions (URL parsing / parsers, no network) on the upstream test fixtures. Nothing in either repo was modified; no test suite was run.

**Totals: 82 logical changes — PORT 38 (28 output-affecting + 10 output-neutral hardening), ALREADY 10, NO-PORT 28, ADAPTER 6.**

---

## 0. Facts that decide several classifications (verified in web-ui)

- **F1 — web-ui consumes truncation markers.** `server/lib/en-scanner.mjs:813-826` reads `boardTruncation(items)` and collects `partialSources`; run summary `1028-1032`; snapshot fields `1079-1080`; returned `1095-1096`. Helper `server/lib/board-truncation.mjs`: `markTruncated(jobs, reason, { fetched, total })` (line 76); legacy `<name>Truncated|Incomplete` tags are recognized too (lines 24, 58-63).
- **F2 — the tag is the ONLY user-visible channel.** The SPA scan log is fed only by `onLog` (`server/lib/routes/scan.mjs:70`). A source's `console.error` / `console.warn` never reaches it (no console interception anywhere under `server/`). So a source that only console-logs a short read is silent for a web-ui user, and its board is presented as complete.
- **F3 — web-ui has no probe path.** No non-source file under `server/` passes `maxPages` to a source, so `opts.maxPages` is never set in production. Every "a probe must not report page-cap" guard is moot in web-ui.
- **F4 — no web-ui consumer** for `job.locations`, `job.country`, `job.department`/`job.team`, `job.employmentType`, `job.listingIdentity`, or `queryScope` (grep over `server/` and `public/`). `jd-parse.mjs` reads JSON-LD `employmentType` only; `public/js/lib/role-stats.js:348` derives country from the location string.
- **F5 — `workplaceType` IS consumed by the SPA filter:** `public/js/lib/scan-results.js:439-440`.
- **F6 — web-ui's shared `server/lib/html-to-text.mjs` is already linear** by a different implementation (`HTML_TAG_RE` excludes `<`, line 24; `stripMedia`, 34-51). Upstream's `_html-to-text.mjs` fixes (#7289, #7386, #7384) are therefore ALREADY for every source that uses the shared helper.
- **F7 — the quadratic tag-strip shape is real in web-ui.** ✔run on the regex alone: 10,000 / 20,000 / 40,000 unclosed `<` → 161 / 618 / 2,460 ms for `/<[^>]*>/g` (and 158 / 618 / 2,691 ms for `/<[^>]+>/g`) vs under 1 ms for the linear form `/<[^>]*(>?)/g` with a keep-unclosed replacer. That is event-loop block time in a long-lived Express server. Output is identical; only time changes.

---

## 1. Summary table

`P` = PORT, `A` = ALREADY, `N` = NO-PORT, `D` = ADAPTER. `(h)` marks output-neutral hardening items inside the PORT count.

| slug | # | PORT | ALREADY | NO-PORT | ADAPTER | gist |
|---|---|---|---|---|---|---|
| greenhouse | 13 | 4 | 2 | 3 | 4 | #7837 whole JD body (web-ui cuts at 4,000); #7051 `descriptions-omitted` marker; #7776 EU legacy embed + case-insensitive `EMBED` (adapter, 5 upstream vectors fail today) |
| gupy | 3 | 1 | 0 | 2 | 0 | #7045 mark partial on page-cap / fetch-error (web-ui only logs) |
| hackernews | 2 | 2 (2h) | 0 | 0 | 0 | #7384 linear anchor / block / generic strip |
| hecklerkoch | 1 | 1 (1h) | 0 | 0 | 0 | #7384 linear `clean()` |
| himalayas | 2 | 1 | 0 | 1 | 0 | #7132 page-cap marker (intent-level; web-ui paginates by offset); #6967 employmentType has no consumer |
| hirehive | 1 | 1 | 0 | 0 | 0 | #7134 page-cap marker (tag must go on the mapped array) |
| hiringroom | 1 | 0 | 1 | 0 | 0 | #7384 already covered by the shared linear html-to-text |
| ibm | 2 | 1 | 0 | 1 | 0 | #7131 mark page-cap / fetch-error (web-ui tracks `stopReason` but only logs) |
| jobbankca | 2 | 2 (1h) | 0 | 0 | 0 | #6988 mark fetch-error; #7384 linear `stripTags` loop |
| jobicy | 1 | 0 | 0 | 1 | 0 | #7742 helper moved to `_config-utils.mjs` (pure refactor) |
| jobstreet | 4 | 1 | 1 | 1 | 1 | #7614 `ph.jobstreet.com` missing in source allowlist AND adapter regex; #7864 envelope guard already present |
| join | 1 | 0 | 0 | 1 | 0 | #7837 comment-only |
| kalibrr | 2 | 1 | 1 | 0 | 0 | #7783 page-cap already tagged (legacy); later-page fetch-error not marked |
| landingjobs | 1 | 1 | 0 | 0 | 0 | #7202 salary: one-sided ranges and currency missing in web-ui |
| lever | 7 | 2 | 0 | 5 | 0 | #7008 `workplaceType` from Lever's own flag (SPA filter reads it); #7765 `0–0` placeholder salary |
| magneto | 4 | 1 | 2 | 0 | 1→0 | #7041 fetch-error not marked; page-cap already tagged |
| meituan | 3 | 2 | 0 | 1 | 0 | #7040 fetch-error, #7129 page-cap markers (web-ui has neither); #7721 keyword scope has no consumer |
| mokahr | 2 | 1 | 0 | 1 | 0 | #7040 fetch-error marker; #7721 keyword scope has no consumer |
| mycareersfuture | 1 | 1 | 0 | 0 | 0 | #6985 mark fetch-error when a keyword fails |
| neogov | 3 | 2 (1h) | 0 | 1 | 0 | #7135 page-cap marker + fullness by card count; #7384 linear `text()` |
| occ | 2 | 2 (1h) | 0 | 0 | 0 | #6987 mark fetch-error; #7384 linear `text()` |
| oraclecloud | 4 | 1 | 1 | 2 | 0 | #7583 secondary locations dropped by web-ui; #6639 `oracle_host` already ported |
| paylocity | 2 | 1 | 0 | 1 | 0 | #7735 host-wide pacing + 429 block (web-ui retries per request only) |
| peoplesoft | 1 | 1 (1h) | 0 | 0 | 0 | #7384 linear `extractTextById` |
| personio | 4 | 1 (1h) | 1 | 2 | 0 | #7477 lowercase pin already handled by URL re-parse; #7384 linear `stripTags` loop |
| phenom | 2 | 1 (1h) | 0 | 1 | 0 | #7384 linear strips; #7280 probe guard moot |
| pinpoint | 2 | 0 | 1 | 1 | 0 | #6990 envelope guard already present; #7309 listingIdentity has no consumer |
| platsbanken | 1 | 0 | 0 | 1 | 0 | #7196 CLI log line naming failed keywords; board already marked partial |
| radancy | 8 | 6 (1h) | 0 | 1 | 1 | #7338 title/location markups (rows lost or polluted); #7709 absolute `http:` posting links dropped; #7047 partial markers on both transports |
| **total** | **82** | **38 (10h)** | **10** | **28** | **6** | |

Within the 38 PORT items: **14 are "mark the board partial"** (greenhouse, gupy, himalayas, hirehive, ibm, jobbankca, kalibrr, magneto, meituan, mokahr, mycareersfuture, neogov, occ, radancy), **10 are the #7384 linear tag-strip hardening**, and **14 change parsed output**.

---

## 2. Per-slug sections

### greenhouse — commits d65a2529 #7837, 442b60e3 #7776, c2a80684 #7611, c782a158 #7051, e973825b #7017, 0c0c925c #6911 (#7020)

| # | PR | Class | Upstream change | web-ui status → action | Parent tests to port |
|---|---|---|---|---|---|
| G1 | #7837 | **PORT (high)** | `contentToText` → `htmlToText(content, { cap: Infinity })`: the whole posting body is kept because the description filters read the end of a JD, where visa wording sits. | `server/lib/sources/greenhouse.mjs:157-159` calls `htmlToText(content)` → default `DESCRIPTION_CAP = 4000` (`server/lib/html-to-text.mjs:9,77,95`). web-ui's `content_filter` (`en-scanner.mjs:915-934`) matches `j.description`, so a keyword past char 4000 is missed. Change line 158 to pass `{ cap: Infinity }`. **Side effect:** `cap: Infinity` also skips web-ui's 200 KB `INPUT_CAP` slice (`html-to-text.mjs:83`), so descriptions grow to full length in the snapshot/pipeline (parent's measurement in the commit: 6,959 of 7,933 public postings run past 4,000 chars, median 6,161). | `tests/providers/greenhouse.test.mjs`: "greenhouse.fetch() keeps the whole stripped description, including a visa line past 4000 chars" (replaces the old "caps the stripped description at 4000 chars") → add to `tests/sources-greenhouse-offices.test.mjs` (web-ui has no general greenhouse source test file) |
| G2 | #7051 | **PORT (high)** | When the oversized-board fallback leaves postings without a body, the result is tagged `markTruncated(mapped, 'descriptions-omitted', { fetched: withBody, total })` (not while probing). | `greenhouse.mjs:218-258` only `console.warn` / `console.error` (228, 256) and never tags, so the board is reported as fully read (F2). In `fetchGreenhouse`: keep `const mapped = jobs.map(...)` (line 289), hoist `probing` (line 220) out of the `if (!bodiesInline)` block, then `if (!bodiesInline && !probing) { … markTruncated(mapped, 'descriptions-omitted', …) } return mapped;` and import `markTruncated` from `'../board-truncation.mjs'`. | "greenhouse.fetch() marks an oversized board partial when it returns no descriptions" (`truncated = { fetched: 0, total: 3, reason: 'descriptions-omitted' }`); the "does not mark the probe partial" half is n/a (F3) |
| G3 | #7776 | **PORT (low, parity)** | `boards.eu.greenhouse.io` added to the source host allowlist. | The source's `ALLOWED_GREENHOUSE_HOSTS` (`greenhouse.mjs:23-28`) has 4 hosts; the adapter's `ALLOWED_API_HOSTS` (`portals/adapters/greenhouse.mjs:47-53`) has 5 and its comment claims "Same set the parent's assertGreenhouseUrl pins". An explicit `api:` on `boards.eu.greenhouse.io` → `matches()` true → source throws "untrusted hostname". Add the host at line 27. No known working config depends on it (that host serves HTML, not the boards API). | covered indirectly by the EU embed vectors |
| G4 | #7776 | **ADAPTER (medium)** | EU legacy embed URLs resolved: `?for=` is read on `boards.eu.greenhouse.io`. | `EMBED_HOSTS` (`portals/adapters/greenhouse.mjs:32-36`) lacks `boards.eu.greenhouse.io`, so the path slug `embed` is never replaced → `buildEndpoint` → null → the company is "Without API (skipped)". Add the host. **✔run:** `https://boards.eu.greenhouse.io/embed/job_board?for=euco` → null; `…/embed/job_app?for=euco&token=12345` → null. | `tests/greenhouse-embed-url-slug.test.mjs` "resolves EU legacy embed URLs…" (the two `boards.eu` vectors) |
| G5 | #7776 | **ADAPTER (medium)** | `embed` is matched case-insensitively, both when falling back to `?for=` and in the final refusal. | `portals/adapters/greenhouse.mjs:94,97` compare `slug === 'embed'`. **✔run:** `https://boards.greenhouse.io/EMBED/job_board?for=acme` → `…/boards/EMBED/jobs` (a nonexistent board → 404); `…?for=EMBED` → `…/boards/EMBED/jobs` instead of null. Lowercase the slug for both checks. | "…case-variant /embed paths"; "rejects … `?for=EMBED`" |
| G6 | #7776 | **ADAPTER (low)** | The `?for=` value is trimmed. | `portals/adapters/greenhouse.mjs:95` does not trim. **✔run:** `?for=%20acme` → null (upstream: `acme`). | add a padded-but-valid case |
| G7 | #7776 | **ADAPTER (low — upstream LOOSENED)** | `http:` is accepted on `job-boards[.eu].greenhouse.io` for the `?for=` fallback (legacy `boards[.eu]` hosts still require https; the API call is https either way). | `portals/adapters/greenhouse.mjs:94` requires `https:` on every host. **✔run:** `http://job-boards.greenhouse.io/embed/job_board?for=acme` → null. To follow upstream, allow `http:` for the two job-boards hosts only. **NOTE:** `tests/greenhouse-embed-slug.test.mjs:49` asserts the opposite today and must change with it. | "resolves … `http://job-boards.greenhouse.io/embed/job_board?for=acme`"; "refuses http: on legacy embed hosts" |
| G8 | #7776 | **ALREADY** | Board slug validation (`BOARD_SLUG_RE = /^[A-Za-z0-9._-]+$/`; refuse `.`, `..`, any slug containing `..`). | `portals/adapters/greenhouse.mjs:41` `SLUG_RE = /^\w[\w.-]*$/`, applied at line 97. **✔run:** all 12 upstream must-refuse vectors return null (`../../evil`, `acme%2Fother`, `acme?x=1`, `acme%23frag`, `.`, `..`, `%20%20`, an encoded `/` in the path, http on both legacy hosts, `?for=` on a boards-api URL). web-ui is slightly stricter (refuses a leading `.`). | already covered by `tests/greenhouse-embed-slug.test.mjs:46-51, 62-67` |
| G9 | #6911 (#7020) | **ALREADY (structurally different)** | `/offices` is requested only when bodies are not inline; inline `offices[]` from the `content=true` payload are folded into the location. | `greenhouse.mjs:262` skips `/offices` when every work-model-only job already carries inline `offices[]`; `normalize` (300-311) folds them. Difference: for a work-model-only job with an EMPTY inline `offices[]`, upstream makes zero `/offices` calls and leaves the bare work model; web-ui still calls `/offices` and may recover the city (a superset). No change needed. | `tests/sources-greenhouse-offices.test.mjs` already covers web-ui's behaviour |
| G10 | #6911 (#7020) | **PORT (low)** | `extractSortedOfficeNames`: office names trimmed, unnamed skipped, deduplicated, sorted (shared by the inline and `/offices` paths). | `greenhouse.mjs:300` is `(j.offices || []).map((o) => o.name).filter(Boolean).sort()` — no trim, no dedupe, so `" London "` or `"London · London"` can reach `location`. Add trim + `Set`. | "extractSortedOfficeNames() trims, skips unnamed, dedupes, and sorts office objects", "…handles Set of strings", "…returns [] for null/empty" |
| G11 | #7017 | **NO-PORT** | `locations` array (places without work models) on each job. | No web-ui consumer (F4). web-ui's `location_filter` reads `location`, which already carries the offices. | — |
| G12 | #7611 | **NO-PORT** | `department` / `team` via the new `_department-team.mjs`. | No web-ui consumer (F4); web-ui has no `_department-team.mjs`. Optional parity only. | — |
| G13 | several | **NO-PORT** | Comment changes (fetchListing, office enrichment, `content=true` notes) and the `fetchListing` doc itself. | web-ui has no `fetchListing` / `scan-ats-full`. | — |

### gupy — commits 420c66a8 #7187, 56182462 #7045

| # | PR | Class | Upstream change | web-ui status → action | Parent tests to port |
|---|---|---|---|---|---|
| U1 | #7045 | **PORT (medium)** | `partialReason` is set beside each warning (`'fetch-error'` as first cause, `'page-cap'` when the entry cap or the API ceiling cuts a sweep) → `markTruncated(out, partialReason, { fetched: out.length })`. | `server/lib/sources/gupy.mjs` logs only (415-418 fetch-error, 439-446 page-cap) and returns `out` unmarked (453). Add `let partialReason = null` near 385, `partialReason ??= 'fetch-error'` at 417, `??= 'page-cap'` at 445, and mark before `return out`. | "marks the board partial when max_pages truncates a sweep", "…when the API ceiling truncates a sweep", "…when one keyword sweep fails", "…when a sweep dies mid-pagination", "leaves a sweep that reached a short page unmarked" |
| U2 | #7187 | **NO-PORT** | `&& !probing` on the page-cap warning (a probe cut by `ctx.maxPages` is not a misconfiguration). | `probing` (`gupy.mjs:370`) is always false in production (F3). Harmless to add with U1. | probe cases n/a |
| U3 | — | **NO-PORT** | `console.error` wording. | Per-run logging; not in the SPA scan log (F2). | — |

### hackernews — commit a4c62eb4 #7384

| # | PR | Class | Upstream change | web-ui status → action | Parent tests to port |
|---|---|---|---|---|---|
| N1 | #7384 | **PORT (h)** | `replaceAnchorsWithHref(text)`: a linear replacement for `/<a\s[^>]*href="([^"]+)"[^>]*>.*?<\/a>/gi` with the same result on every input. | `server/lib/sources/hackernews.mjs:120-121` still uses the regex in `extractPost`. Port the function (≈95 lines, exported for tests) and call it. The input is third-party HN comment text. | `tests/providers/linear-tag-strip.test.mjs`: "the Hacker News anchor pass matches the regex it replaces"; "a Hacker News comment … is stripped in linear time" |
| N2 | #7384 | **PORT (h)** | Block-tag strip `/<\/?(?:p|br|div|li|h[1-6])\b[^>]*(>?)/gi` and generic strip `/<([^>]*)(>?)/g` (a match is replaced only when the tag closed). | `hackernews.mjs:122-123` use `/<\/?(?:p|br|div|li|h[1-6])\b[^>]*>/gi` and `/<[^>]+>/g` (the shape measured in F7). | "the Hacker News block-tag pass matches the regex it replaces"; "no provider strips tags with the quadratic `<[^>]*>` or `<[^>]+>` shape" |

### hecklerkoch — commit a4c62eb4 #7384

| # | PR | Class | Upstream change | web-ui status → action | Parent tests to port |
|---|---|---|---|---|---|
| K1 | #7384 | **PORT (h)** | `clean()` → `/<[^>]*(>?)/g` with a keep-unclosed replacer. | `server/lib/sources/hecklerkoch.mjs:44` has `/<[^>]*>/g`. | the linear-tag-strip guard test |

### himalayas — commits 3cacc0a8 #6967, 7298d50c #7132

| # | PR | Class | Upstream change | web-ui status → action | Parent tests to port |
|---|---|---|---|---|---|
| H1 | #7132 | **PORT (medium, intent-level — web-ui is structurally different)** | `markTruncated(jobs, 'page-cap', { fetched })` when `max_pages` ends the walk with a cursor left. | `server/lib/sources/himalayas.mjs` paginates by `offset=` (91-117), not by cursor. Equivalent: when the loop exits because `page > maxPages` and the last page was full (`raw.length === PAGE_SIZE`), tag `all` with `'page-cap'`. Also tag `'fetch-error'` at the later-page break (101-105), which today keeps partials unmarked (a web-ui-specific path). | `tests/providers/himalayas-pagination.test.mjs`: `jobs.truncated` undefined for a board read to its last cursor; `{ fetched, reason: 'page-cap' }` for the warned cut |
| H2 | #6967 | **NO-PORT** | `employmentType` from `item.employmentType`, normalized. | No web-ui consumer or filter (F4). | — |

### hirehive — commit 19a517a5 #7134

| # | PR | Class | Upstream change | web-ui status → action | Parent tests to port |
|---|---|---|---|---|---|
| I1 | #7134 | **PORT (medium)** | `markTruncated(jobs, 'page-cap', { fetched })` at `stoppedAtCap`. | `server/lib/sources/hirehive.mjs:346-348` only `console.warn`s, and line 349 returns `collected.map(normalize)` — a NEW array — so the tag must be set on the mapped result: `const out = collected.map(normalize); if (stoppedAtCap) markTruncated(out, 'page-cap', { fetched: out.length }); return out;`. Adjacent, web-ui-only path (not in the upstream diff, which rethrows): the later-page failure at 326-336 keeps partials unmarked → `'fetch-error'`. | `tests/providers/hirehive.test.mjs`: `{ fetched: PAGE_SIZE * 2, reason: 'page-cap' }`; "a board that ended at the boundary stays unmarked" |

### hiringroom — commit a4c62eb4 #7384

| # | PR | Class | Upstream change | web-ui status → action | Parent tests to port |
|---|---|---|---|---|---|
| R1 | #7384 | **ALREADY** | The local `htmlToText` and the title strip are made linear. | `server/lib/sources/hiringroom.mjs` has no local tag regex; `toText()` (98-100) uses the shared, already linear `html-to-text.mjs` (F6). | — |

### ibm — commits 3436ecd7 #7277, 282f97cf #7131

| # | PR | Class | Upstream change | web-ui status → action | Parent tests to port |
|---|---|---|---|---|---|
| B1 | #7131 | **PORT (medium)** | `if (stopReason !== 'complete') markTruncated(out, stopReason === 'cap' ? 'page-cap' : stopReason, { fetched: out.length })`. | `server/lib/sources/ibm.mjs` tracks `stopReason` (171; `'fetch-error'` at 208, `'cap'` at 218) but only logs (207, 219-221) and returns `out` unmarked (222). Add the mark before `return out`. | "a full board cut at max_pages is marked page-cap"; "a failed later page marks the board partial"; "a board ending on a short page at the cap is left unmarked" |
| B2 | #7277 | **NO-PORT** | `&& ctxCap === Infinity` (a probe on a `max_pages: 1` entry must not report a cap). | No probe path in web-ui ibm (F3). | probe cases n/a |

### jobbankca — commits a4c62eb4 #7384, 4972fb8b #6988

| # | PR | Class | Upstream change | web-ui status → action | Parent tests to port |
|---|---|---|---|---|---|
| J1 | #6988 | **PORT (medium)** | `laterPageFailed` is set when a page after the first fails; `markTruncated(jobs, 'fetch-error', { fetched })` when `errors.length \|\| laterPageFailed`. | `server/lib/sources/jobbankca.mjs`: the later-page catch (429-435) only breaks; line 454 returns `[...byUrl.values()]` unmarked. Set the flag in the `else` of `if (page === 1)` (431) and mark before returning. | "leaves a fully read board unmarked"; "keeps page 1 and marks the board partial when a later page fails"; "a failed keyword marks the board partial (fetch-error)" |
| J2 | #7384 | **PORT (h)** | The `stripTags` loop → `/<([^>]*)(>?)/g` with a keep-unclosed replacer. | `jobbankca.mjs:307` uses `/<[^>]+>/g` inside a do-while. | "jobbankca on unclosed `<a`" / "jobbankca on nested `<a…>`" |

### jobicy — commit 9f75f1b2 #7742

| # | PR | Class | Upstream change | web-ui status → action | Parent tests to port |
|---|---|---|---|---|---|
| C1 | #7742 | **NO-PORT** | `hasControlChar` moved to `_config-utils.mjs`. | Pure refactor; web-ui keeps an identical local helper (`server/lib/sources/jobicy.mjs:63`). No behaviour change. | — |

### jobstreet — commits f8d72bb5 #7864, 1ef89c9c #7614

| # | PR | Class | Upstream change | web-ui status → action | Parent tests to port |
|---|---|---|---|---|---|
| S1 | #7614 | **PORT (medium)** | `ph.jobstreet.com` (JobStreet Philippines, siteKey `PH-Main`) added to `ALLOWED_JOBSTREET_HOSTS`. | `server/lib/sources/jobstreet.mjs:64-84` lacks `ph.jobstreet.com`, so `assertJobstreetUrl` (131-132) throws for that host and job URLs on it are dropped (211). Add it after `my.jobstreet.com` (line 71). The `/job/<id>` detail path already applies (PH is not in `ID_LOCALE_HOSTS`, line 92). | "parseJobstreetItem builds /job/<id> url for ph.jobstreet.com"; "jobstreet.fetch() accepts ph.jobstreet.com (PH-Main) with /job/ links" → `tests/sources-jobstreet-seek-hosts.test.mjs` |
| S2 | #7614 | **ADAPTER (medium)** | Same PR: the host is accepted for market selection. | `server/lib/portals/adapters/jobstreet.mjs:16` `JOBSTREET_HOST_RE` lacks `ph\.jobstreet\.com`, so `buildEndpoint` (26-28) does not honour a PH `api:`. Add the host to the regex. | same as S1 |
| S3 | #7864 | **ALREADY** | `assertJobstreetEnvelope`: throw when a search response has no `data` array. | `jobstreet.mjs:300`: `requireArray(requireContainer(json, 'Jobstreet search', 'data').data, 'Jobstreet results')` inside the try (page 1 throws; a later page keeps partials). | — |
| S4 | #7864 | **NO-PORT** | Warn text "failed after retries" → "failed"; market doc comments. | Log wording and comments; web-ui's text already says "failed". | — |

### join — commit d65a2529 #7837

| # | PR | Class | Upstream change | web-ui status → action | Parent tests to port |
|---|---|---|---|---|---|
| O1 | #7837 | **NO-PORT** | Comment-only ("like ashby, greenhouse, lever and gem"). | No code change. Out of range, for the record: web-ui's `server/lib/sources/join.mjs` emits no `description` at all. | — |

### kalibrr — commit 1cc18d48 #7783

| # | PR | Class | Upstream change | web-ui status → action | Parent tests to port |
|---|---|---|---|---|---|
| A1 | #7783 | **PORT (medium)** | `fetchFailed` → `markTruncated(out, 'fetch-error', counts)` when a later page fails. | `server/lib/sources/kalibrr.mjs:378-384` breaks unmarked. | "marks a later-page fetch error truncated with fetched and total" |
| A2 | #7783 | **ALREADY** | `markTruncated(out, 'page-cap', counts)` when `truncated && !probing`. | `kalibrr.mjs:404-407` sets the legacy tag `out.kalibrrTruncated = true`, which `board-truncation.mjs` recognizes. The reported reason is `'cap-or-fetch-error'` with no counts; switching to `markTruncated(out, 'page-cap', { fetched, total })` is optional. | "marks a page-cap stop truncated with fetched and total" |

### landingjobs — commit 04b9e0b0 #7202

| # | PR | Class | Upstream change | web-ui status → action | Parent tests to port |
|---|---|---|---|---|---|
| L1 | #7202 | **PORT (medium)** | `landingSalary(j)`: `{ min, max, currency }` from `gross_salary_low` / `gross_salary_high` / `currency_code`; a one-sided range fills the missing bound; bounds are ordered; non-numeric or negative → no salary. | `server/lib/sources/landingjobs.mjs:134-140` sets a salary only when BOTH bounds are numbers and prints no currency (`${low}–${high}`). Port as a web-ui string, `${min}–${max}${cur}` with `cur = currency_code.trim().toUpperCase()`, as `lever.mjs` `salaryText` (115-119) does. | `tests/providers/landingjobs.test.mjs` `landingSalary:` five positive and six negative cases |

### lever — commits ae1430fe #7765, c2a80684 #7611, 3cacc0a8 #6967, e973825b #7017, 3bb9fde1 #7008 (#6909)

| # | PR | Class | Upstream change | web-ui status → action | Parent tests to port |
|---|---|---|---|---|---|
| E1 | #7765 | **PORT (medium)** | A `salaryRange` with no bound above 0 is no salary: `if ((minValue ?? 0) <= 0 && (maxValue ?? 0) <= 0) return undefined`. | `server/lib/sources/lever.mjs:93` is `if (minValue === undefined && maxValue === undefined) return undefined;`, so `{ min: 0, max: 0 }` renders as `"0–0 USD"` (`salaryText`, 115-119). Replace line 93 with the upstream condition. | `tests/providers/lever.test.mjs` 0-0 cases |
| E2 | #7008 (#6909) | **PORT (high)** | `workplaceField(j.workplaceType)`: the workplace type comes from Lever's own flag (`remote \| hybrid \| onsite`), not from the location string. | `lever.mjs` `normalize` (139-183): `isRemote = /remote\|anywhere/i.test(location)` (161), `isHybrid = /hybrid/i.test(primary)` (162), `workplaceType: isRemote ? 'Remote' : (isHybrid ? 'Hybrid' : 'Onsite')` (177). A posting with `workplaceType: 'hybrid'` and the city "London" is emitted as `Onsite`; the SPA workplace filter (`public/js/lib/scan-results.js:439-440`) then hides it under "hybrid" and shows it under "onsite". Map `j.workplaceType` → `'Remote' \| 'Hybrid' \| 'Onsite'` (upstream `_workplace-type.mjs` maps `on-site` → onsite and leaves unknown values off) and fall back to the location inference only when the flag is absent. | `tests/providers/lever.test.mjs` workplaceType cases |
| E3 | #7017 | **NO-PORT** | `locations` (places without work models). | No consumer (F4). | — |
| E4 | #7017 | **NO-PORT** | `country` from `j.country`. | No consumer (F4). | — |
| E5 | #6967 | **NO-PORT** | `employmentType` from `categories.commitment`. | No consumer or filter (F4). | — |
| E6 | #7611 | **NO-PORT** | `department` / `team` fields. | No consumer (F4); web-ui already surfaces them in `snippet` (`lever.mjs:180`). | — |
| E7 | several | **NO-PORT** | `resolveRawPlaces` / `resolvePlaces` refactor; interval-multiplier comments (the table is unchanged and identical to web-ui's, 57-63). | Pure refactor and comments. | — |

### magneto — commits ed9d4b8b #7676, a4c62eb4 #7384, 61ab33f2 #7041

| # | PR | Class | Upstream change | web-ui status → action | Parent tests to port |
|---|---|---|---|---|---|
| M1 | #7041 | **PORT (medium)** | `if (!probing && stopReason !== 'complete') markTruncated(jobs, …)`: any stop short of the end marks the board. | `server/lib/sources/magneto.mjs` marks `'cap'` only (`jobs.magnetoTruncated = true`, 346-349); a later-page failure (309-311, `stopReason = 'fetch-error'`) returns unmarked. Add `markTruncated(jobs, 'fetch-error', { fetched: jobs.length })` for that stop. | `tests/providers/magneto.test.mjs`: `{ fetched: 1, reason: 'fetch-error' }`; "a board that ran out of new ids is complete, so unmarked" |
| M2 | #7041 | **ALREADY** | The page-cap marker. | Legacy tag `magnetoTruncated` (346-349), recognized by `board-truncation.mjs`. | `{ fetched: 100, reason: 'page-cap' }` |
| M3 | #7384 | **ALREADY** | `clean()` made linear. | `magneto.mjs:89` uses the shared linear `htmlToText` (F6). | — |
| M4 | #7676 | **NO-PORT** | `boundedPositiveInt` shared from `_config-utils.mjs`. | Pure refactor; web-ui keeps an identical local helper (line 92). | — |

### meituan — commits 512dab33 #7721, 484b322a #7129, b95543ee #7040

| # | PR | Class | Upstream change | web-ui status → action | Parent tests to port |
|---|---|---|---|---|---|
| T1 | #7040 | **PORT (medium)** | A later request failing after a success → `markTruncated([...seen.values()], partialReason ?? 'fetch-error', { fetched: seen.size })`. | `server/lib/sources/meituan.mjs:188-190` returns the partials unmarked. | "marks the board partial when a later request fails"; "leaves the board unmarked when every request answers" |
| T2 | #7129 (+ the #7721 refinement) | **PORT (medium)** | Page-cap warning and marker when `pageNo === maxPages && rawCount >= PAGE_SIZE` (`parseMeituanResponse` now returns `rawCount`); `'source-reports-more'` when a page stays empty while the total reports more. A short page at the cap is the natural end. | `meituan.mjs` (168-215) has no cap detection at all and ends silently at `maxPages`. Port `rawCount`, set `partialReason`, and mark the result at line 219. | "marks the board page-cap when max_pages truncates it"; "treats a short page at max_pages as the end of the board: no warning, no mark"; "marks the board partial when a page stays empty while the total reports more" |
| T3 | #7721 | **NO-PORT** | `markKeywordScope(result, 'keywords', keywords)` → `queryScope` ("read through keyword queries only"). | web-ui's `board-truncation.mjs` has no `markKeywordScope` and the scanner has no such listing (F4). | keyword-scoped cases n/a |

### mokahr — commits 512dab33 #7721, b95543ee #7040

| # | PR | Class | Upstream change | web-ui status → action | Parent tests to port |
|---|---|---|---|---|---|
| K1 | #7040 | **PORT (medium)** | A later request failing after a success → `markTruncated([...seen.values()], 'fetch-error', { fetched: seen.size })`. | `server/lib/sources/mokahr.mjs:244-247` (one catch covering the fetch and the in-band `success:false` cases) returns partials unmarked. | "marks the board partial when a later request fails"; "…when a later request answers success:false"; "leaves the board unmarked when every request answers" |
| K2 | #7721 | **NO-PORT** | `markKeywordScope`. | As meituan T3. | — |

### mycareersfuture — commit 751baa83 #6985

| # | PR | Class | Upstream change | web-ui status → action | Parent tests to port |
|---|---|---|---|---|---|
| Y1 | #6985 | **PORT (medium)** | `if (errors.length) markTruncated(jobs, 'fetch-error', { fetched: jobs.length })`. | `server/lib/sources/mycareersfuture.mjs:289-291` throws only when every keyword failed; when some failed it returns the mapped array (297-313) unmarked. Assign the mapped array, mark it, return it. | "a failed keyword marks the board partial (fetch-error)"; "every keyword answering leaves the board unmarked" |

### neogov — commits a4c62eb4 #7384, f142ad7e #7278, 1fdac161 #7135

| # | PR | Class | Upstream change | web-ui status → action | Parent tests to port |
|---|---|---|---|---|---|
| W1 | #7135 | **PORT (medium)** | `markTruncated(jobs, 'page-cap', { fetched })` when the ceiling truncated the board. | `server/lib/sources/neogov.mjs:327-329` only `console.warn`s. | "marks the board page-cap when its ceiling truncated it" |
| W2 | #7135 / #7278 | **PORT (medium, part of the same change)** | `lastPageFull = countNeogovCards(html) >= PAGE_SIZE` (new exported `countNeogovCards`, splitting on `<li class="list-item"`): a short page at the ceiling is the board's end, and one malformed card must not make a full page look short. | The condition at `neogov.mjs:327` has no fullness check, so once W1 is added a board that ends on a short page at `max_pages` would be falsely reported partial. Port `countNeogovCards` and require `lastPageFull`. | "treats a short page at the ceiling as the end of the board: no warning, no mark"; "still treats a full page with one malformed card as a cut: warned and marked"; "leaves a board that stopped on a repeated page unmarked" |
| W3 | #7278 | **NO-PORT** | Probe guard `!(ctxMax > 0)`. | No probe path in web-ui (F3). | probe cases n/a |
| W4 | #7384 | **PORT (h)** | `text()` made linear. | `neogov.mjs:164` uses `/<[^>]+>/g`. | the linear-tag-strip guard test |

### occ — commits a4c62eb4 #7384, 2aac4fc5 #6987

| # | PR | Class | Upstream change | web-ui status → action | Parent tests to port |
|---|---|---|---|---|---|
| Q1 | #6987 | **PORT (medium)** | `laterPageFailed` + `markTruncated(jobs, 'fetch-error', { fetched })` when `errors.length \|\| laterPageFailed`. | `server/lib/sources/occ.mjs`: the later-page catch (338-345) only breaks; line 399 returns `jobs` unmarked. | "leaves a fully read board unmarked"; "marks the board partial (fetch-error) when one keyword fails and another answers"; "keeps page 1 and marks the board partial when a later page fails"; "…when one keyword is challenged and another parses" |
| Q2 | #7384 | **PORT (h)** | `text()` made linear. | `occ.mjs:129` uses `/<[^>]+>/g`. | the guard test |

### oraclecloud — commits b0675827 #7583, 250856ae #6639

| # | PR | Class | Upstream change | web-ui status → action | Parent tests to port |
|---|---|---|---|---|---|
| Z1 | #6639 | **ALREADY** | Opt-in `oracle_host` for branded ORC hosts (`brandedOracleHost`, `isTrustedOracleHost`, used by the guard, the site resolver and every page fetch). | `server/lib/sources/oraclecloud.mjs:72-100` (`brandedOracleHost` 84-90, `isTrustedOracleHost` 97-100), guard 136, resolver 175, fetch 343-345; adapter line 41. | — |
| Z2 | #7583 | **PORT (high)** | `resolvePlaces(req)`: every place a requisition is open in — `PrimaryLocation` (else the `workLocation[0]` parts), then each `secondaryLocations[].Name`, deduplicated, in API order — and `assembleLocation` joins them. | web-ui already requests the data (`expand=requisitionList.workLocation,requisitionList.secondaryLocations`, line 213) but `assembleLocation(req)` (236-247) returns `PrimaryLocation` only, so a multi-location requisision shows one city and the scanner's `location_filter` never sees the other places. Build `places` and join with `' · '` (web-ui's multi-place separator, as greenhouse and lever use). Keep the remote/hybrid hint OUT of the string: web-ui carries it in `workplaceType` (249-254, 308-309), unlike upstream. | `tests/providers/oraclecloud.test.mjs` secondary-location cases |
| Z3 | #7583 | **NO-PORT** | `locations` array (places without work models; imports `isWorkModelOnly`). | No consumer (F4). | — |
| Z4 | both | **NO-PORT** | Doc comments (branded-host note, expand note). | Comments only. | — |

### paylocity — commit e6e9bfd2 #7735

| # | PR | Class | Upstream change | web-ui status → action | Parent tests to port |
|---|---|---|---|---|---|
| X1 | #7735 | **PORT (medium, availability)** | Host-wide pacing: module state `pacing { nextSlot, blockedUntil, lastDispatch }`; `waitForSlot` (at least `MIN_INTERVAL_MS` = 400 ms between dispatches, shared by every concurrent Paylocity fetch; env `CAREER_OPS_PAYLOCITY_MIN_INTERVAL_MS`); `noteRateLimit` (a 429 blocks the host until `Retry-After`, capped at 120 s, else 30 s). The parent measured: 5 requests inside about a second → HTTP 429 `Retry-After: 30` on every request for 30 s. | `server/lib/sources/paylocity.mjs` has per-request retry only (`fetchTextWithRetry` 289-308: 2 retries, 500 ms / 8 s, `Retry-After` clamped to 32 s). The scanner's per-host limiter (`en-scanner.mjs:533-556`, default 10 concurrent per host) bounds concurrency, not rate. Add the pacer around the `fetchText` call at line 293 (wait → fetch → `noteRateLimit` on a 429), exported for tests with injectable `now` / `minIntervalMs`. Trade-off: slower for users with several Paylocity entries, but no 30 s blocks and no failed boards. | `tests/providers/paylocity.test.mjs` pacing cases |
| X2 | #7735 | **NO-PORT** | Comment rewrite (rate versus concurrency). | Comment only. | — |

### peoplesoft — commit a4c62eb4 #7384

| # | PR | Class | Upstream change | web-ui status → action | Parent tests to port |
|---|---|---|---|---|---|
| P1 | #7384 | **PORT (h)** | The `extractTextById` strip made linear. | `server/lib/sources/peoplesoft.mjs:266` uses `/<[^>]*>/g`. | the guard test |

### personio — commits 5d1b3b45 #7550, c9c93ead #7477, a4c62eb4 #7384, a95b1925 #7348

| # | PR | Class | Upstream change | web-ui status → action | Parent tests to port |
|---|---|---|---|---|---|
| O1 | #7477 | **ALREADY (structurally different)** | `entry.personio.trim().toLowerCase()` for an explicit tenant pin. | The adapter's `pinnedTenantUrl` (`server/lib/portals/adapters/personio.mjs:30-34`) builds `https://<slug>.jobs.personio.de` and `tenantHost` (36-48) re-parses it with `new URL`, which lowercases the hostname before the case-sensitive `PERSONIO_HOST_RE` test (`server/lib/sources/personio.mjs:54`, adapter line 46). | `tests/adapters-personio-tenant-pin.test.mjs` |
| O2 | #7384 | **PORT (h)** | The `stripTags` loop made linear. | `personio.mjs:138` uses `/<[^>]*>/g` in a do-while. | "personio on unclosed `<a`" / "personio on nested `<a…>`" |
| O3 | #7348 | **NO-PORT** | `listingIdentity` (`personioListingIdentity`) on listing, XML and HTML rows. | No consumer (F4). Optional parity: web-ui join and workable rows already carry `listingIdentity`. | — |
| O4 | #7550 | **NO-PORT** | `employmentType` from `employment_type_slug` / `schedule_slug`. | No consumer or filter (F4). | — |

### phenom — commits a4c62eb4 #7384, d61cd75c #7280

| # | PR | Class | Upstream change | web-ui status → action | Parent tests to port |
|---|---|---|---|---|---|
| F1 | #7384 | **PORT (h)** | `jobLocation` and the title strip made linear. | `server/lib/sources/phenom.mjs:126,152` use `/<[^>]*>/g`. | the guard test |
| F2 | #7280 | **NO-PORT** | `&& ctxCap === Infinity` probe guard on the cap detection. | web-ui phenom has no `stopReason` and no probe path; its walk (210-266) ends silently at `maxPages`. | probe case n/a |

### pinpoint — commits 18e11459 #7309, 0b239bee #6990

| # | PR | Class | Upstream change | web-ui status → action | Parent tests to port |
|---|---|---|---|---|---|
| X1 | #6990 | **ALREADY** | Throw on a response that is not a board (`{ data: [] }` is an empty board; anything else throws). | `server/lib/sources/pinpoint.mjs:89`: `requireArray(requireObject(json, 'Pinpoint postings').data, 'Pinpoint postings')`. | — |
| X2 | #7309 | **NO-PORT** | `listingIdentity` (`pinpointListingIdentity`). | No consumer (F4). | — |

### platsbanken — commit dd264b40 #7196

| # | PR | Class | Upstream change | web-ui status → action | Parent tests to port |
|---|---|---|---|---|---|
| V1 | #7196 | **NO-PORT** | `console.error` naming the failed keywords when the board comes back partial. | CLI log line. web-ui already marks the board partial with a reason (`server/lib/sources/platsbanken.mjs:355-365`, 403), so the SPA shows the board as partly read; per-keyword detail is not shown anywhere. | "warns once, naming the entry and the failed keyword…"; "prints nothing when every keyword answers" |

### radancy — commits a185add2 #7709, b3eaf263 #7338, a4c62eb4 #7384, d094712a #7047

| # | PR | Class | Upstream change | web-ui status → action | Parent tests to port |
|---|---|---|---|---|---|
| D1 | #7338 | **PORT (high)** | `titleElementText(inner)`: the title is the heading, else the element carrying a `jobtitle` / `job-title` class token (BEM `…__job-title` included, `job-title-label` excluded), read with the nesting-aware `elementContent`. Used by both parsers. | `server/lib/sources/radancy.mjs`: the legacy title is the heading only, with every `<span>` stripped otherwise (255-256), so a `<span class="jobtitle">` title is removed and the row is dropped for having no title; the modern title is `clean(link[2])` (203), so a location span inside the link is glued onto the title. | "reads a `<span class="jobtitle">` title inside the anchor"; "keeps the location span out of a modern title"; "reads a title element that nests a same-type element in full"; "matches the title class as a whole token, not a substring" |
| D2 | #7338 | **PORT (high)** | Modern parser: each block is cut at its own `</li>`, and the location falls back to the `job-location`-class element (`LEGACY_LOCATION_RE`). | `radancy.mjs:194-207`: a split block runs to the end of the page (the location fallback can read the next item's markup) and only `__job-info--location…<span>` is read (207), so rows laid out like careers.loreal.com get no location. | "reads a modern row's `<span class="job-location">` and leaves a location-less row empty"; "keeps the location fallback inside the last modern row" |
| D3 | #7709 | **PORT (high)** | `resolvePostingUrl`: a posting link stays on https even when the page hands it back as an ABSOLUTE `http:` URL (`new URL(href, origin)` keeps an absolute href's scheme). | web-ui `resolveJobUrl` (92-102) requires `protocol === 'https:'` AND `origin === base.origin`, so such a row is DROPPED. Fix: when the href resolves to `http:` on the tenant's hostname (and port), set `protocol = 'https:'` and accept; keep refusing `javascript:`, `data:` and other hosts. **Keep web-ui's same-origin pin** — upstream has none. | "upgrades an absolute http: posting link to https" (legacy and modern); "skips a non-http(s) posting link" |
| D4 | #7047 | **PORT (high)** | Partial marker on both transports. Fragment path: `markTruncated(result, 'page-cap' \| 'fetch-error', { fetched })` when `stopReason !== 'complete'`. HTML path: `'fetch-error'` when a later page fails; `'page-cap'` plus a warning when `max_jobs` overshoots or `max_pages` ends on a full page. | `radancy.mjs`: the fragment path `console.error`s a cap (467-473) and returns `jobs.slice(0, maxJobs)` unmarked (474); a mid-walk blip (442-444) breaks unmarked; the HTML path (486-517) is entirely silent and unmarked. | "marks the board partial when max_jobs cuts the fragment walk"; "…when max_pages cuts the fragment walk"; "…when a later fragment page fails"; "leaves a naturally complete walk unmarked when max_jobs matches it exactly"; "leaves a natural end under an inflated total unmarked"; "marks the board partial when a later HTML page fails"; "marks the HTML walk page-cap and warns when max_jobs cuts a page"; "…when max_pages ends it on a full page"; "leaves a short last HTML page at the max_pages boundary unmarked and silent"; "leaves an HTML walk that exactly fills max_jobs unmarked and silent"; "leaves an HTML walk that reached an empty page unmarked" |
| D5 | #7047 | **PORT (medium, part of D4)** | Fullness is counted on the cards the source sent, before malformed or repeated ones are dropped: new export `countResultCards(html)`, `lastFragmentFull` (≥ 100), `lastPageFull` (≥ `HTML_RECORDS_PER_PAGE` = 15). A short last page at a cap is the natural end. | web-ui has no `countResultCards`; its cap rule (434, 451) is `jobs.length >= maxJobs` / `lastPage < totalPages`. Needed so D4 does not report false caps. | "treats a short last fragment page at max_pages as the end of the board"; "still marks a full HTML page page-cap when one of its 15 cards is malformed"; "leaves an HTML walk that exactly fills max_jobs unmarked and silent" |
| D6 | #7709 | **ADAPTER (low — upstream LOOSENED)** | `resolveListUrl`: an `http:` entry is upgraded to `https:` instead of being refused. | `resolveListUrl` (`radancy.mjs:116`) returns null for `http:` ("https only (web-ui hardening)"), so the adapter's `buildEndpoint` (`portals/adapters/radancy.mjs:25-27`) yields null and the company is skipped. To follow upstream: accept `http:` and set `u.protocol = 'https:'`. | "upgrades an http: board URL to https"; "upgrades an http: explicit search-jobs URL to https" |
| D7 | #7384 | **PORT (h)** | `clean()` made linear. | `radancy.mjs:81` uses `/<[^>]*>/g`. | the guard test |
| D8 | #7338 | **NO-PORT** | Header comment describing the list markups. | Comment only. | — |

---

## 3. Upstream changes that remove or tighten behaviour

No board was dropped and no filter was tightened by these 29 slugs in this range. For completeness, the places where upstream changed what is accepted:

- **Loosened — greenhouse #7776 (G7):** `http:` is now accepted on the job-boards hosts for embed URLs. web-ui deliberately refuses it today and has a test asserting that (`tests/greenhouse-embed-slug.test.mjs:49`).
- **Loosened — radancy #7709 (D3, D6):** `http:` entries are upgraded instead of refused, and absolute `http:` posting links are kept on https. web-ui currently drops both.
- **Loosened — greenhouse #7837 (G1):** descriptions are no longer cut at 4,000 characters. The cost is larger snapshot/pipeline text (and the 200 KB input slice is bypassed for this source).
- **Tightened — greenhouse #7776 (G8):** board slugs are validated (`.`/`..`/delimiters refused). web-ui already had an equivalent, slightly stricter guard.
- **Tightened — jobstreet #7864 / pinpoint #6990:** a response without the documented container now throws instead of reading as an empty board. web-ui already behaves this way.
- **Slower but safer — paylocity #7735 (X1):** requests are paced at ≥ 400 ms across all Paylocity boards, and a 429 pauses every Paylocity fetch for up to 30 s.
- **Not a tightening for web-ui — greenhouse #6911 (G9):** upstream stops calling `/offices` whenever bodies are inline, which leaves a work-model-only job with empty inline `offices[]` on its bare work model. web-ui keeps calling `/offices` in that case, so porting nothing here loses nothing.
- **Partial-board reporting (14 sources):** adding markers makes boards that were silently reported complete show up as "only PARTLY read". That is a visible change in the scan log, not a loss of data.

---

## 4. Not in this slice, but load-bearing for it

- **`lib/board-truncation.mjs` (root file).** Upstream's `describeTruncation` special-cases `'descriptions-omitted'` ("Acme (descriptions omitted, 3 of 100 with descriptions)") and `partialBoardsNote` says "board(s) returned without some job descriptions". web-ui's `server/lib/board-truncation.mjs:88-93` and `en-scanner.mjs:1029-1031` lack this, so after G2 the web-ui summary would announce "postings beyond the cut were not scanned" for a board that returned every posting. Whoever owns that file should port the wording.
- **`markKeywordScope` / `queryScope`** (same file, #7315): no web-ui consumer, which is why meituan and mokahr #7721 are NO-PORT.
- **New upstream helpers** `_department-team.mjs`, `_employment-type.mjs`, `_workplace-type.mjs`: web-ui has none of them. Only the workplace-type normalization has a web-ui consumer (lever E2).
- **`tests/providers/linear-tag-strip.test.mjs`** scans every provider for the quadratic shape. The same grep over web-ui `server/lib` hits roughly 35 more files outside this slice (comment mentions included); this slice covers the ten live call sites listed above.

---

## 5. Top PORT items by user impact

1. **radancy #7338 — title and location markups (D1, D2).** Postings are lost outright on tenants whose title is a class-named `<span>` (the row is dropped for having no title), and titles are polluted or locations left empty on the modern `job-location` layout.
2. **greenhouse #7837 — whole posting body (G1).** Every Greenhouse description is cut at 4,000 characters in web-ui, so `content_filter` cannot see anything near the end of a JD.
3. **radancy #7709 and oraclecloud #7583 — lost postings and places (D3, Z2).** Radancy drops any posting whose link the page returns as an absolute `http:` URL; Oracle shows one city for a multi-location requisition, so `location_filter` never sees the other places.
4. **lever #7008 — workplaceType from Lever's own flag (E2).** Hybrid and onsite postings are mislabelled from their location string, and the SPA workplace filter sorts them wrongly.
5. **"Mark the board partial" in 14 sources.** A board cut by `max_pages`, a failed keyword or a failed later page is presented as complete. In web-ui the tag is the only channel a user ever sees (F2).
6. **greenhouse #7776 — adapter slug resolution (G4, G5).** EU legacy embed boards are never detected, and an `/EMBED/…` or `?for=EMBED` URL resolves to a nonexistent board (a 404 on every scan).
7. **jobstreet #7614 — `ph.jobstreet.com` (S1, S2).** The Philippines market cannot be scanned: the source guard refuses the host and the adapter regex does not recognise it.
8. **greenhouse #7051 — `descriptions-omitted` (G2).** An oversized board read without descriptions is reported as fully read; the description-based filters judged nothing.
9. **landingjobs #7202 and lever #7765 — salary (L1, E1).** One-sided salary ranges are dropped and no currency is shown for Landing.jobs; Lever renders a placeholder as `"0–0 USD"`.
10. **paylocity #7735 — host-wide pacing (X1).** Several Paylocity entries scanned together can trip a 30-second 429 block on the shared host.
11. **#7384 linear tag strip at ten call sites (10 PORT items).** Output-neutral hardening: about 2.5 s of event-loop block for a 40 KB unclosed-`<` input today, under 1 ms after.
