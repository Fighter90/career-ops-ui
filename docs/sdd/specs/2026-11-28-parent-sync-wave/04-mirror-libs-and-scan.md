# 04 — Mirror libs and scan: root-level parent logic vs web-ui (upstream sync scope)

**Range:** `eaa74c4b..upstream/main` (= `e1987a97`, 703 commits) in `career-ops`.
**Slice:** the 43 non-provider, non-test paths in `scratch/parent-sync/root-changed.txt`.
**Status:** COMPLETE — all 43 paths classified. Counts: usage MIRROR 9 / RELAY 17 / UNUSED 17 (scan.mjs is both
mirrored and relayed); verdicts MIRROR-PORT 8 paths, MIRROR-ALREADY (no-op) 1, RELAY — no change 17, UNUSED 17.
Ranking in §25, CHANGELOG no-ports in §26, open questions in §27.

Method: for each path, `git log`/`git diff` over the range, then a search of `web-ui/` (server, public/js, tests) for
the module name AND for the exported function names. Nothing below was inferred from a file name alone.
Verdict vocabulary: **MIRROR-PORT** (web-ui mirror lacks it), **MIRROR-ALREADY** (web-ui lines cited),
**RELAY** (no web-ui change; contract note), **UNUSED** (neither). "NO-PORT" inside a MIRROR file = the
change touches a part of the parent feature web-ui deliberately does not mirror.

## 0. How web-ui reaches parent code (inventory, verified)

- The only spawn site for parent scripts is `web-ui/server/lib/runner.mjs` (`runNodeScript`, `runTrackedScript`,
  `streamNodeScript` → `spawn(process.execPath, [scriptName, ...args], { cwd: PROJECT_ROOT })`, lines 95-242).
  `server/lib/parent-relay.mjs` holds no script names; it only exports `parseJsonStdout`, `isEmptyTrackerError`,
  `sanitizeDetail`.
- Scripts web-ui relays (string literals in `server/lib/routes/*.mjs`): analyze-patterns, assessment-log,
  check-liveness, company-funded, company-history, cv-sync-check, dedup-tracker, doctor, fix-report-links,
  followup-cadence, followup-seed, funnel-velocity, gemini-eval, generate-pdf, jd-similarity, **jd-skill-gap**,
  merge-tracker, normalize-statuses, outcome, posting-guard, reconcile-pipeline, rejection-latency, salary-gap,
  **scan**, set-status, stats, upskill, verify-cv-facts, verify-pipeline, weekly-digest. Of this slice only
  `scan.mjs` and `jd-skill-gap.mjs` are relayed.
- `scan.mjs` is BOTH relayed and mirrored: relay = `GET /api/stream/scan-parent` (`routes/runners.mjs:217-226`,
  args limited to `--dry-run` and `--company <name>`); the SPA has no caller for it (`public/js` only opens
  `/api/stream/scan`, `/api/stream/batch`, `/api/stream/pdf*`), it is reachable by URL/API only. Mirror =
  `server/lib/en-scanner.mjs` (`runEnScan`), `ru-scanner.mjs` (`runRuScan`), `routes/scan.mjs`
  (`/api/stream/scan?source=ats|regional|both`, `/api/scan-results`).
- web-ui's EN scanner calls each source with `{ fetchImpl, signal, company, titleWanted, dedupIncludeLanguage,
  preferredLanguageRank? }` (`en-scanner.mjs:762-777`) and never passes keywords, maxPages or probe context.
  Its own `portals.yml` reads (`en-scanner.mjs` + `ru-scanner.mjs`): `tracked_companies`/`companies`,
  `telegram_channels`, `title_filter`, `seniority_boost`, `trust_filter`, `scan_history`, `preferred_languages`,
  `location_filter`, `content_filter`, `years_min`, `skip_tiers`, `scan_quarantine`, `russian_portals`.
  It does NOT read `job_boards`, `search_queries`, `company_aliases`, `visa_filter`, `country_eligibility_filter`,
  `salary_filter`, `experience_filter`, `max_posting_age_days`, `domain_filter`, `field_filters`,
  `workplace_filter`, `employment_type_filter` (the first twelve are listed as "known" in
  `portals-keys.mjs` only so a parent-configured file passes the typo check).

## 1. Summary table

| # | File | Usage (web-ui file) | Verdict | Gist |
|---|---|---|---|---|
| 42 | `scan.mjs` | RELAY (`routes/runners.mjs:217-226`) + MIRROR (`en-scanner.mjs`, `ru-scanner.mjs`, `routes/scan.mjs`, `location-filter.mjs`) | RELAY: no contract change. MIRROR: 5 PORT, 7 NO-PORT, rest ALREADY | per-entry title_filter; workplace + employment-type filters; partial-board wording; keyword-scope warning; Eightfold shared limit; location DC/Remote fixes; URL-safety at history write |
| 6 | `lib/board-truncation.mjs` | MIRROR `server/lib/board-truncation.mjs` | MIRROR-PORT | +`markKeywordScope`, `descriptions-omitted` wording, `partialBoardsNote`, `partialRepeatHints` |
| 30 | `lib/posting-close.mjs` | MIRROR `server/lib/posting-close.mjs` (+ `routes/pipeline.mjs:62-64`) | MIRROR-PORT | #7200 same-posting close-day fallback (needs `postingUrlRelation`) |
| 21 | `lib/jd-parse.mjs` | MIRROR `server/lib/jd-parse.mjs` (`stripMarkup` 100-124) | MIRROR-PORT | #7186 `<style-guide>` / `</scripture>` near-misses |
| 20 | `lib/jd-page-fetch.mjs` | MIRROR `server/lib/jd-parse.mjs` (pure half) + `routes/auto-pipeline.mjs:160-231` (fetch half) | MIRROR-PORT (2 of 3 commits) | #7385 linear tag strip; #7737 404/410 = closed |
| 1 | `jd-capture.mjs` | MIRROR of `findCaptureForReport` only (`routes/runners.mjs:149-167`, used `:273` for posting-guard) | MIRROR-PORT (#7862); #7272 helpers UNUSED | skip a `YYYY-MM-DD_…` capture name so its year is not read as a report number; new capture-by-URL helpers have no web-ui consumer |
| 2 | `jd-skill-gap.mjs` | RELAY (`routes/jds.mjs:116-133`, `GET /api/jds/:name/skill-gap`, args `jds/<name> --json`) | RELAY — no web-ui change; CLI JSON unchanged | #7813 must/nice split for prescore; #7486 pl/pt/it skills headings; #7674 section-table titles |
| 3 | `jd-years.mjs` | MIRROR, pure half only (`server/lib/jd-years.mjs`) | MIRROR-PORT (1 of 2 commits) | #7808 spelled-out years line is a bar, not a heading; #7636 fetch half not mirrored |
| 4 | `keyword-match.mjs` | none (importers `verify-all.mjs`, `skill-extract.mjs`, parent `web/` — none relayed or mirrored) | UNUSED | CV↔JD keyword coverage CLI; 6 fixes incl. #7147, #7606, #7926 |
| 5 | `lib/ats-board-url.mjs` | none directly; web-ui's `server/lib/discover-ats.mjs` is a reduced 3-vendor port of the parent script that uses it | UNUSED | employers-registry admission rules for 20+ subdomain / own-domain ATS |
| 7 | `lib/browser-launch.mjs` | no direct use; dependency of RELAYED `generate-pdf.mjs`, `doctor.mjs`, `scan.mjs` | RELAY (transitive) — no web-ui change | #7415 `path.posix` Chrome paths; fork's `remotePageBrowser`, sandbox status |
| 8 | `lib/chromium-launch-error.mjs` | no direct use; dependency of RELAYED `doctor.mjs` (`routes/runners.mjs:170`) | RELAY (transitive) — no web-ui change | `classifyChromiumLaunchError` (+9 lines, fork merge) |
| 9 | `lib/cv-markdown.mjs` | no direct use; dependency of RELAYED `jd-skill-gap.mjs`, `doctor.mjs`, `verify-cv-facts.mjs` | RELAY (transitive) — no web-ui change | pl/pt/it Experience headings, NFC, section-table lookup |
| 10 | `lib/cv-section-aliases.mjs` (A) | no direct use; dependency of RELAYED `jd-skill-gap.mjs`, `generate-pdf.mjs` | RELAY (transitive) / UNUSED directly | one shared section-title table (`aliasSectionKey`) |
| 11 | `lib/egress-pin.mjs` (A) | no direct use; run by RELAYED `batch/batch-runner.sh` (`routes/batch.mjs:239`) | RELAY (transitive) — no web-ui change | `node lib/egress-pin.mjs <url>` pins curl to a vetted public address |
| 12 | `lib/egress-proxy.mjs` (A) | no direct use; dependency of RELAYED `check-liveness.mjs` → `liveness-browser.mjs` | RELAY (transitive) — no web-ui change | SSRF egress filter for Chromium: every connection and redirect hop vetted |
| 13 | `lib/endpoint-headers.mjs` | none (importers `openai-eval.mjs`, `openai-tailor.mjs` — neither relayed nor mirrored) | UNUSED | `buildTokenLimit` shared; web-ui's own `openai.mjs:94-97` already has the rule |
| 14 | `lib/eval-evidence.mjs` | no direct use; dependency of RELAYED `gemini-eval.mjs` (`routes/llm.mjs:274,345`, `auto-pipeline.mjs:747`) | RELAY (transitive) — no web-ui change | #7700 `readGlobalScore` reads a tracker cell (`2.4/5`, `2.4 (weak fit)`) |
| 15 | `lib/gemini-node-floor.mjs` (D) | none | UNUSED | dead-code removal (#7723) |
| 16 | `lib/hardened-chromium.mjs` (A) | no direct use; dependency of RELAYED `scan.mjs` (`--verify` path) | RELAY (transitive) — no web-ui change | `chromium` Proxy whose launches go through the egress filter |
| 17 | `lib/inbox-rank.mjs` | none (importers: `rank-pipeline.mjs`, Go dashboard, parent `web/`) | UNUSED | Inbox fit ranking — dashboard / parent-web surface |
| 18 | `lib/inbox-skip.mjs` (A) | none (importers: `inbox-skip.mjs`, Go dashboard, parent `web/`) | UNUSED | skip / undo Inbox rows with `x` / `u` — dashboard only |
| 19 | `lib/invite-evidence.mjs` | none (importers `reply-matcher.mjs`, `invite-match.mjs` are neither relayed nor mirrored) | UNUSED | #6962 a proposed time must sit in interview context |
| 22 | `lib/js-lexer.mjs` (A) | none (importer `plugin-audit.mjs` — not relayed) | UNUSED | JS lexer for the plugin audit (fork-authored, merged upstream) |
| 23 | `lib/linkedin-import.mjs` | none (importers: `linkedin-import.mjs` not relayed; `doctor.mjs` takes only two unchanged constants) | UNUSED | LinkedIn saved-jobs paste parsing (#7139, #7263) |
| 24 | `lib/linkedin-url.mjs` | no mirror (web-ui `liveness-api.mjs` has no LinkedIn rung; `url-key.mjs` has no LinkedIn key); reached only through RELAYED `check-liveness.mjs` | RELAY (transitive) / UNUSED for mirrors | #7203 a year at the end of a slug is not the job id |
| 25 | `lib/lock-path.mjs` (A) | no direct use; dependency of `pipeline-lock.mjs` → RELAYED `scan.mjs` | RELAY (transitive) / UNUSED for mirrors | #7372 every lock resolves its path the same way |
| 26 | `lib/mjs-files.mjs` | none (repo tooling: `intake.mjs`, `i18n-drift.mjs`, `scripts/check-syntax.mjs`, `test-all.mjs`) | UNUSED | comment / doc corrections only |
| 27 | `lib/mode-sets.mjs` (A) | none (importers `i18n-drift.mjs`, `validate-untrusted-content-coverage.mjs` — repo tooling) | UNUSED | #7725 `at` / `in` / `sg` are market sets, not translations |
| 28 | `lib/output-names.mjs` (A) | no direct use; dependency of RELAYED `generate-pdf.mjs` and `verify-pipeline.mjs` (`routes/runners.mjs:171`) | RELAY (transitive) — no contract change | #7001 one filename standard; web-ui still names its own PDF output |
| 29 | `lib/pdf-server.mjs` | no direct use; dependency of RELAYED `generate-pdf.mjs` (`routes/runners.mjs:72,237+`) and `batch/batch-runner.sh` (`routes/batch.mjs:239`) | RELAY (transitive) — no web-ui change | #7762 the PDF client times out instead of waiting forever on a silent painter |
| 31 | `lib/posting-facts.mjs` (A) | no mirror; dependency of RELAYED `check-liveness.mjs` (`routes/runners.mjs:228-230`) | RELAY (transitive) — no web-ui change | #7733 found / posted / last-checked facts; #7859 newest liveness verdict wins |
| 32 | `lib/remote-page-browser-check.mjs` (A) | no direct use; dependency of RELAYED `doctor.mjs` | RELAY (transitive) — no web-ui change | `checkRemotePageBrowser` (doctor's remote-page probe) |
| 33 | `lib/rename-retry.mjs` (A) | no mirror; web-ui's own `atomicWrite` (`server/lib/file-lock.mjs:89-104`) implements the same tmp-then-rename contract | MIRROR-PORT (low, Windows-only) | `renameSyncWithRetry`: retry EPERM/EACCES/EBUSY for ~193 ms |
| 34 | `lib/role-change-compare.mjs` (A) | none (importer `role-change-radar.mjs` — not relayed) | UNUSED | #7234 Role Change Radar |
| 35 | `lib/scan-exit.mjs` (A) | none (importers `scan-{topdev,interamt,seek,dayforce}.mjs` — not relayed) | UNUSED | #7741 standalone scanners exit 2 when every search / board failed |
| 36 | `lib/scan-history-columns.mjs` | MIRROR, positional only (`posting-close.mjs:34,153`, `en-scanner.mjs:378`) | MIRROR-ALREADY (no-op) | `employment_type` appended LAST (index 16); `closes_at` stays at 15; web-ui never reads the new cell |
| 37 | `lib/status-hooks.mjs` | no direct use; dependency of RELAYED `set-status.mjs` (`routes/tracker.mjs:417`) and `dedup-tracker.mjs` (`routes/runners.mjs:173`) | RELAY (transitive) — no web-ui change | #7267 Applied-day rewrite / pin reads authored notes; #6831 `?` employer capture lookup |
| 38 | `lib/update-manifest.mjs` | none (importer `update-system.mjs`; ADR "not mirrored"); fork-divergent file | UNUSED — keep the fork's one extra entry | registers the 16 new files of this range; fork delta = `'HERMES.md'` |
| 39 | `lib/upload-name.mjs` (A) | no direct use; dependency of RELAYED `generate-pdf.mjs` (opt-in `--upload-copy` / `--upload-role`, which web-ui never passes) | RELAY (transitive) — no contract change | #7417 recruiter-named copy of the CV for manual uploads |
| 40 | `lib/walk-tree.mjs` | none (importers `backup.mjs`, `plugin-audit.mjs`, `validate-untrusted-content-coverage.mjs`, parent `web/`) | UNUSED | #7371 backup warns about a skipped symlink |
| 41 | `openai-eval.mjs` | not relayed, no mirror (web-ui runs OpenAI-compatible modes in-process via `server/lib/openai.mjs`) | UNUSED; optional hardening for `openai.mjs:112` | #7711 redact the key from a gateway error body; rest docs / refactor |
| 43 | `scripts/export-ats-text.mjs` | none (CLI; web-ui has only the docx export `routes/export.mjs`) | UNUSED | ATS plain-text paste: month dates, extra sections, tabbed headings |

---

## 2. `scan.mjs` (dedicated sub-section)

26 commits touch `scan.mjs` in range (846 diff lines). `git log --format='%h %s' eaa74c4b..upstream/main -- scan.mjs`:

```
8edfba2a fix(scan): count a capital X as a checked pipeline row (#7702)
d65a2529 fix(greenhouse): keep the whole posting body so visa_filter sees the sponsorship line (#7837)
f8a02ae6 fix(scan): read the city from a myworkdaysite job path (#7764)
ea9c1002 fix(scan): record the written row count in the run summary (#7748)
bb236b9a fix(fs): retry contended renames at every write-tmp-then-rename site (#3046) (#7639)
5d1b3b45 feat(providers): read the employment type from five more providers (#7550)
64a97a44 fix(scan): report keyword-scoped Amazon and Google boards (#7635)
62cf84e5 fix(scan): keep a non-http(s) URL out of the pipeline and scan history (#7591)
183c6bc8 fix(scan): serialize boards sharing Eightfold's rate limit (#7604)
8962d164 fix(scan): refuse a posted-date window that ends before it starts (#7547)
eb0a0bf0 feat(scan): let a tracked company carry its own title_filter (#7244) (#7354)
c0343511 fix(scan): fold a legal suffix into the company dedupe key (#7442)
e480ba64 fix(scan): visa_filter no longer keeps a posting that refuses sponsorship (#7413)
3a758320 fix(scan): honor a throttle value and reject a bare company name (#7449)
bd82a76b fix(scan): treat dotted country tags and workplace suffixes as the same role (#7443)
7a09a994 fix(scan): let a labelled opening past an unlabelled title (#7138)
5752d084 Merge commit from fork
5f3eafd7 fix(scan): count a posting workplace_filter drops in the per-source table (#7387)
611b197b fix(scan): "Washington" in allow no longer admits Washington, DC (#7293) (#7296)
4fccd378 fix(dedup): one key for a Microsoft requisition in both URL shapes (#7292)
37818651 fix(scan): read the Google Careers job id as the requisition for dedup (#7301)
8dd9cbb1 fix(scan): a generic Remote allow token no longer admits a place outside the home country (#7264)
3cacc0a8 feat(scan): read employment type from five sources and filter on it (#6967)
801bff64 feat(scan): per-source funnel table in the run summary (#7099)
c782a158 fix(scan): mark an oversized Greenhouse board partial (#7051)
3bb9fde1 feat(scan): read workplaceType from Ashby/Lever and add opt-in workplace_filter (#6909) (#7008)
```

### 2.1 Per-commit classification

| Commit | What changed in `scan.mjs` | Mirror verdict | Relay |
|---|---|---|---|
| 3bb9fde1 #7008 | `buildWorkplaceFilter(config.workplace_filter)`; step between salary and content; summary line; receipt + JSON totals | **MIRROR-PORT** — see (c) | none |
| c782a158 #7051 | partial-board headline via `partialBoardsNote` / `partialRepeatHints` | **MIRROR-PORT** — see (f) | stdout text only |
| 801bff64 #7099 | `printBoardStats` + per-source `boardStats` accounting (`fetched = source + title + location + age + other + seen + [verify] + new`) | **MIRROR-PORT (optional, low)** — see (e) | stdout text only |
| 3cacc0a8 #6967 | `buildEmploymentTypeFilter`; malformed block exits 1 before any fetch; `employment_type` cell in `formatScanHistoryRow`; summary + totals | **MIRROR-PORT** — see (b) | none |
| 8dd9cbb1 #7264 | generic `Remote` allow token cannot admit a location naming only non-home places; needs `homeCountryCodes` / `namesPlaceOutsideHome` (`providers/_country.mjs`, +71) and the USPS state table | **MIRROR-PORT (conditional)** — see 2.2 | none |
| 37818651 #7301 | `requisitionIdsForDedup` reads `googleCareersJobId(url)` | NO-PORT — requisition/company+role dedupe is not mirrored (web-ui dedupes by canonical URL, `location-filter.mjs:365`) | none |
| 4fccd378 #7292 | one line in `normalizeUrlForDedup`: `canonicalizeKnownPostingUrl(parsed)` | cross-ref only: logic is in `url-key.mjs` (other slice). web-ui `url-key.mjs` exports only `promoteKnownFragmentIdentity`, `normalizeUrl` (lines 79, 96) — it lacks the helper | none |
| 611b197b #7296 | `DC`/`D.C.` entries match every spelling; state name `Washington` in `allow`/`always_allow` no longer matches Washington, DC | **MIRROR-PORT** — see 2.2 | none |
| 5f3eafd7 #7387 | one line: workplace drop counted in the per-source table | follows (c) + (e) | none |
| 5752d084 merge | `verifyOffers` loads `./lib/hardened-chromium.mjs` instead of `playwright` | NO-PORT — web-ui's mirror scanner has no `--verify` path (liveness is `routes/liveness.mjs` + `liveness-core.mjs` / `liveness-api.mjs`) | arrives with the deployed parent |
| 7a09a994 #7138 | `UNRECORDED_REQUISITION`, `isDistinctRequisition` lets a labelled opening past an unlabelled seed | NO-PORT — requisition dedupe not mirrored | none |
| bd82a76b #7443 | `normalizeRoleForDedup`: dotted country tags, workplace suffixes | NO-PORT — company+role dedupe not mirrored | none |
| 3a758320 #7449 | `--throttle <ms>` space form; a bare positional is an error (use `--company`) | NO-PORT (CLI arg parsing; mirror has no flags) | **no contract change** — web-ui always passes `--company <name>` (`runners.mjs:220-224`) |
| e480ba64 #7413 | `visaRefusalPhrases()` added to `DEFAULT_VISA_NEGATIVE`; curly-apostrophe fold | NO-PORT — web-ui's scanner has no `visa_filter` reader at all (`sources/startup-jobs.mjs:45` says so) | arrives with deploy |
| c0343511 #7442 | `companyStemForDedup`, `companyAliasSpelling`, `buildCompanyCanonicalizer` | NO-PORT — no company+role key, no `company_aliases` reader in web-ui | none |
| eb0a0bf0 #7354 | `resolveEntryTitleGate(entry)` + entry `title_filter` shape validation | **MIRROR-PORT (high)** — see (a) | none |
| 8962d164 #7547 | `--posted-after` later than `--posted-before` exits 1 | NO-PORT (CLI flags not mirrored) | no contract change — flags never passed |
| 183c6bc8 #7604 | `companyFetchPoolOptions`: per-host cap may be a function; `fetchConcurrencyGroup` → `provider:<id>` bucket | **MIRROR-PORT** — see 2.2 | none |
| 62cf84e5 #7591 | `safePostingUrl`; no pipeline row / history row for a non-http(s) URL; `` ` `` `<` `>` percent-encoded in the URL cell | **pipeline gate MIRROR-ALREADY** (`parsers.mjs:366-369` `defaultUrlGate`, refused at `:397-398`); **history write MIRROR-PORT**; **URL-cell encoding MIRROR-PORT (low)** | none |
| 64a97a44 #7635 | `jobs.queryScope` → "read through keyword queries only" warning + JSON receipt `query_scoped` | **MIRROR-PORT (medium)** — see (f) | no contract change (web-ui does not parse the relay's JSON receipt) |
| 5d1b3b45 #7550 | comment only in `scan.mjs` (providers do the work) | — (sources slice) | none |
| bb236b9a #7639 | `atomicWriteFile` uses `renameSyncWithRetry` | **MIRROR-PORT (low)** — see `lib/rename-retry.mjs` section | none |
| ea9c1002 #7748 | `appendToPipeline` returns the written row count; summary prints it; "Results saved" only when > 0 | NO-PORT (CLI stdout / JSON receipt). Adjacent nit: web-ui logs `fresh.length` as appended (`en-scanner.mjs:1036-1038`) while `addPipelineUrl` may have refused some rows | none |
| f8a02ae6 #7764 | `locationHintFromUrl`: also `.myworkdaysite.com` | NO-PORT — web-ui's `buildLocationFilter(location)` takes no URL hint (`location-filter.mjs:291`, predicate at `:322`); no `locationHintFromUrl` exists in web-ui | none |
| d65a2529 #7837 | more visa refusal phrases | NO-PORT (no visa_filter). Cross-ref: provider half = Greenhouse body no longer cut at 4,000 chars (`contentToText` → `cap: Infinity`) | arrives with deploy |
| 8edfba2a #7702 | checkbox regex accepts `X` | **MIRROR-ALREADY**: `en-scanner.mjs:360` `/^\s*-\s*\[[ x]\]\s*/i` (case-insensitive), `:483` `/^-\s*\[[xX]\]/`, `parsers.mjs:425` `[ xX]` | none |

### 2.2 (a) Per-tracked-company `title_filter` (#7354, eb0a0bf0) — MIRROR-PORT, high

Parent: an entry of `tracked_companies` / `job_boards` may carry `title_filter: {positive, negative, seniority_boost}`,
which replaces the global filter for that entry only. An entry with no usable positive (missing, blank-only) keeps
the GLOBAL positives (with or without its own negatives); a WeakMap caches the compiled gate; the entry shape is
validated in the target loop (must be an object, keys limited to `positive`/`negative`/`seniority_boost`, else
`exitOnConfigError`). `titleWanted` and the title verdict both use the entry gate; `matchedTitleKeywords` gets the
entry's raw filter.

web-ui today: one global predicate. `en-scanner.mjs:592` `const tf = portals.title_filter || {}`, `:596`
`const titleOk = buildTitleFilter(tf)`, passed as `titleWanted: titleOk` (`:770`) and applied in `basePasses`
(`:931`) and the carried-row check (`:1071 carriedCheck: (j) => passes(j) && …`). An entry-level `title_filter`
is silently ignored, so a user who narrows one company in the shared `portals.yml` gets that company's full,
unfiltered board in web-ui.

What to port (in `web-ui/server/lib/en-scanner.mjs`, `runEnScan`):
1. `resolveEntryTitleFilter(entry)` next to line 596: entry `title_filter` that is a non-array object with at least
   one non-blank string positive → `buildTitleFilter(entry.title_filter)`; an object without usable positives →
   `buildTitleFilter({ ...entry.title_filter, positive: portals.title_filter?.positive })`; anything else → global
   `titleOk`. (web-ui has a boolean `buildTitleFilter`; the parent's `buildTitleGate` match/reject/rescue verdicts
   are not mirrored, so the overlay goes on the boolean.)
2. Use the entry predicate for `titleWanted` (`:770`) and for the per-source filter (`:941-946`; `perCo[i]` is
   index-aligned with `withApi[i]` by `pMap`, and each row carries `_entry` = entry name, `:806`).
3. `carriedCheck` (`:1071`) re-runs `passes(j)` with the global filter; give carried rows their entry's filter too.
4. Shape validation: throw a named `Error` (same channel as the top-level typo check in `loadPortals`,
   `:191-196`) for a non-object / unknown key, naming the entry.

Not verified: whether the parent uses an entry's `seniority_boost` for anything beyond accepting the key;
web-ui's boosts are global (`:605`).

`portals.yml` schema: no change — `PORTAL_TOP_LEVEL_KEYS` (`portals-keys.mjs:24-56`) lists top-level keys only and
already has `title_filter`; a per-entry `title_filter` lives inside `tracked_companies[]`.
RU scanner: not applicable — it has no `tracked_companies` entries and reads only top-level
`title_filter.negative` (`ru-scanner.mjs:109-112`). `job_boards:` is not read by web-ui's EN scanner at all.
Parent tests: `tests/scan-title-filter-per-entry.test.mjs` (378 lines, 11 cases incl. negative-only and blank-only
positives), `tests/validate-portals-entry-shapes.test.mjs` (+33), fixture `tests/fixtures/title-filter-board.mjs`.
Docs: `templates/portals.example.yml` (+24; a fork-divergent file).

### 2.3 (b) Employment type from five sources + `employment_type_filter` (#6967, 3cacc0a8; #7550, 5d1b3b45) — MIRROR-PORT, medium-high

Parent: new `providers/_employment-type.mjs` (normalizer to `full_time | part_time | contract | temporary |
internship`, `parseEmploymentTypeFilterConfig`, negation-aware). Providers stamp `job.employmentType` from the
source's own field (Himalayas, We Work Remotely, Remotive, Ashby, Lever; then Personio, Recruitee,
SmartRecruiters, Workable, wttj). `buildEmploymentTypeFilter` in `scan.mjs`: allow-list, unknown passes unless
`include_unknown: false`, absent block = pass-all, malformed block exits before any network call. New
`employment_type` scan-history cell; summary line "Filtered by employment type".

web-ui today: nothing. `rg -i employmentType` over `server/lib/sources/{himalayas,weworkremotely,remotive,ashby,lever,personio,recruitee,smartrecruiters,workable,wttj}.mjs` → no matches; no `_employment-type` helper; `employment_type_filter` absent from `PORTAL_TOP_LEVEL_KEYS`.

What to port: (i) a pure mirror `server/lib/sources/_employment-type.mjs` of `providers/_employment-type.mjs`;
(ii) source adapters stamp `employmentType` (sources slice, 10 adapters + tests below); (iii) in
`en-scanner.mjs`: `buildEmploymentTypeFilter(portals.employment_type_filter)` built right after `titleOk` so a
malformed block throws before any fetch, applied in `basePasses` (`:931-935`) after the tier check, a
"Filtered by employment type" line in the summary block (`:1011-1021`) and a count in `counts` (`:1092`);
(iv) add `employment_type_filter` to `PORTAL_TOP_LEVEL_KEYS` (`portals-keys.mjs:24-56`).
Not to port: the `employment_type` history cell — web-ui writes its own 7-cell row
(`en-scanner.mjs:1129-1133`, `closes_at` at index 6), not the parent's positional row.
Parent tests: `tests/providers/_employment-type.test.mjs` (185), `tests/providers/employment-type-providers.test.mjs`
(196 + 118), `tests/scan-employment-type-filter.test.mjs` (175), fixture `tests/fixtures/wwr-employment-type-board.mjs`.

### 2.4 (c) `workplaceType` from Ashby/Lever + opt-in `workplace_filter` (#7008, 3bb9fde1) — provider half ALREADY, filter MIRROR-PORT, medium

Parent: `providers/_workplace-type.mjs` (`normalizeWorkplaceType` → `remote|hybrid|onsite`), Ashby/Lever stamp
`workplaceType`; `buildWorkplaceFilter({allow, include_unknown})` — absent / non-array / empty-after-normalizing
`allow` = no-op, unknown type passes unless `include_unknown: false`.

web-ui today — provider half is ALREADY there and ahead of the parent's first step: `sources/ashby.mjs:382`
(`workplaceType: wt`), `:289`, `sources/lever.mjs:177`, plus personio, taleo, gem, habr, glints, mycareersfuture,
talentlink… The SPA consumes it for a per-view client filter (`public/js/lib/scan-results.js:439-440`, `:498`;
`views/scan/runner.js:409`; `lib/fit-score.js:36`; `views/map.js:265`) — a deliberate web-ui design (client-side,
not persisted). What is missing is the server-side `portals.yml` filter: `workplace_filter` is read nowhere in
`web-ui/server` and is absent from `PORTAL_TOP_LEVEL_KEYS`, so a shared `portals.yml` that drops onsite roles in the
parent CLI still shows them in web-ui (until the user ticks the SPA filter).

What to port: `buildWorkplaceFilter` in `en-scanner.mjs` (web-ui labels are Title Case, so normalize =
`trim().toLowerCase()` with `on-site` → `onsite`), applied in `basePasses` (`:931-935`) before the content check,
a "Filtered by workplace" summary line and a count; add `workplace_filter` to `PORTAL_TOP_LEVEL_KEYS`.
Owner decision: keep the SPA filter as a view-time refinement on top (recommended, matches the parent's
opt-in semantics) — the alternative is to record it as a deliberate no-port.
Parent tests: `tests/workplace-filter.test.mjs` (294), `tests/scan-workplace-filter-source-row.test.mjs` (103),
`tests/providers/ashby.test.mjs` (+58), `tests/providers/lever.test.mjs` (+34), fixture
`tests/fixtures/workplace-filter-board.mjs`.

### 2.5 (d) Opt-in heuristic prescore gate (#7813, 12c3811e)

Not a `scan.mjs` change — the commit touches `jd-skill-gap.mjs` and `lib/update-manifest.mjs`. See the
`jd-skill-gap.mjs` section.

### 2.6 (e) Per-source funnel table (#7099, 801bff64; #7387, 5f3eafd7) — MIRROR-PORT (optional, low)

Parent prints, per board (tracked companies share one row), `fetched = source + title + location + age + other +
seen (+ verify) + new`, sorted by new, with a "Dropped at the source" detail from `jobs.providerStats.dropped`.
web-ui today has no per-source funnel: it logs one `✓ <entry> <type> N jobs` line per entry (`en-scanner.mjs:812`)
and a run-level block (`:1011-1021`); `counts` (`:1092`) is run-level only. Because web-ui filters per source
list (`:941-952`), the per-row counts are cheap to attribute. This is CLI stdout in the parent; porting it means
new SSE log lines / a new field on the scan result — a product call, not a correctness gap.
Parent tests: `tests/scan-board-stats.test.mjs` (+52), doc `docs/SCAN_SUMMARY_TABLE.md`.

### 2.7 (f) Partial boards / transient retry / robots-check

In-range `scan.mjs` hunks on these topics (grep of the range diff) are limited to three; there are NO changes to
transient retry or robots handling in `scan.mjs` in range.
- #7051 (c782a158) — oversized Greenhouse board is now tagged `truncated: {reason: 'descriptions-omitted',
  fetched: n, total: m}` by the provider, and the summary distinguishes "returned without some job descriptions"
  from "only PARTLY read". web-ui: the oversized-board fallback exists (`sources/greenhouse.mjs:197-258`) but only
  `console.warn`s / `console.error`s; nothing is tagged, so `boardTruncation(items)` (`en-scanner.mjs:820`) sees
  nothing and the board is presented as complete. **MIRROR-PORT (medium)**: tag the result in
  `sources/greenhouse.mjs` after the detail loop (skip when probing), port `partialBoardsNote` + the
  `descriptions-omitted` wording into `board-truncation.mjs`, and use them in the run-summary block
  (`en-scanner.mjs:1028-1032`, which hardcodes "only PARTLY read — postings beyond the cut were not scanned").
  `partialRepeatHints` needs the parent's cross-run `partialStreaks`; web-ui keeps no streaks → port only when a
  streak store exists (no-port for now). Tests: `tests/board-truncation.test.mjs` (+30),
  `tests/providers/greenhouse.test.mjs`.
- #7635 (64a97a44) — `jobs.queryScope` → warning "read through keyword queries only" + receipt field. web-ui has
  no `queryScope` anywhere in `server/`. **MIRROR-PORT (medium)**: `en-scanner.mjs` should read
  `items.queryScope` next to the truncation read (`:820`), keep a `queryScoped` list and log one warning in the
  summary; the tagging half is in `sources/amazon.mjs` / `sources/google.mjs` (and `markKeywordScope` for the
  zh-CN boards, #7721 — sources slice). Tests: `tests/scan-json-receipt.test.mjs` (+42),
  `tests/providers/google.test.mjs` (+22), `tests/board-keyword-scope.test.mjs` (25).
- #7639 — rename retry at `atomicWriteFile`; see `lib/rename-retry.mjs`.
Already mirrored before this range (no change needed): retry-after-sweep for transient failures
(`en-scanner.mjs:708-714`, `:851-854`, `:860-886`), generic partial-board reporting (CAR-256 #6636:
`:701-707`, `:820-826`, `:1023-1032`, `board-truncation.mjs`). The RU scanner documents these as deliberate no-ports
(`ru-scanner.mjs:256-261`: queries run one at a time, and none of the five RU sources tags its results).

### 2.8 (g) Quarantine, cooldown, truncation warnings, listingIdentity dedupe

No logic change to any of these in `scan.mjs` in range — the only hunks are the funnel-table counters around
them (`st.seen++` beside `retainVerifiedListingIdentities`, `st.other++` for a cooldown drop). web-ui state:
quarantine mirror (`scan-quarantine.mjs`; `en-scanner.mjs:674-695`, `:845-850`, `:902-905`), cooldown mirror
(`cooldown.mjs`; `en-scanner.mjs:989-995`), truncation warnings (`:820-838`, `:1023-1032`) — all MIRROR-ALREADY
for what the range touches. ListingIdentity dedupe (`refreshListingKey`, `retainVerifiedListingIdentities`) is not
mirrored at all (web-ui has no listingIdentity concept) — pre-existing, untouched in range.

### 2.9 Two location-filter fixes that live in `scan.mjs` but whose web-ui mirror is `location-filter.mjs`

web-ui's `buildLocationFilter` (`location-filter.mjs:291-343`) deliberately keeps the substring idiom and takes
only `location` (documented no-ports at `:187-192` word-boundary compiler, `:284-287` USPS state table). Both bugs
below therefore exist in web-ui in a simpler form:
- #7296 (611b197b) **MIRROR-PORT (medium)**: `block: ["DC"]` misses "Washington, D.C." (no "dc" substring) and
  `allow: ["Washington"]` admits every Washington, DC posting (substring). Port, in the substring idiom: a
  `DC_ENTRY_RE` entry compiles to the parent's `DC_LOCATION_RE`; a `washington` entry in `allow` / `always_allow`
  (not in `block*`) matches against `withoutDcCity(lower)`. The URL-hint half (`hintWithoutDcCity`) has no
  counterpart — web-ui passes no hint. Tests: `tests/location-filter-washington-dc.test.mjs` (123).
- #7264 (8dd9cbb1) **MIRROR-PORT (conditional, medium)**: `allow: ["Remote", "United States"]` admits
  "Remote (Hong Kong)" in web-ui (`matches(allow)` at `:336`). The parent's fix needs `homeCountryCodes` /
  `namesPlaceOutsideHome`, which web-ui's `sources/_country.mjs` does not have (it exports only `countryName`,
  `countryNameFromIso`, `isCountryKeyword`) and the USPS state table web-ui has declined. Port only together with
  the `sources/_country.mjs` half (sources slice); otherwise record as a no-port with that reason.
  Tests: `tests/location-filter-remote-home-country.test.mjs` (101).

### 2.10 Two scan-pipeline fixes with a direct web-ui counterpart

- #7604 (183c6bc8) Eightfold boards share one vendor rate limit — **MIRROR-PORT (medium)**. Parent:
  `fetchConcurrencyGroup: {limit: 1}` on the provider makes every Eightfold entry share the bucket
  `provider:eightfold`, and `parallelFetch` takes a per-host cap function. web-ui buckets by hostname
  (`en-scanner.mjs:567-570` `hostKeyFor`, `:721-724` `createKeyedLimiter` with the single per-host limit), so two
  Eightfold tenants on different hostnames run concurrently; `sources/eightfold.mjs` has only intra-board pacing
  (`:53-56`, 250 ms) and no group declaration. Port: an optional per-adapter concurrency group read by `hostKeyFor`
  and a per-key limit in the limiter; the declaration itself belongs to `sources/eightfold.mjs` (sources slice).
  Tests: `tests/scan-host-pool.test.mjs` (+28).
- #7591 (62cf84e5) non-http(s) URL at the write boundary — **pipeline MIRROR-ALREADY, history MIRROR-PORT (low-medium)**.
  Pipeline: `parsers.mjs:366-369` `defaultUrlGate` = `/^https?:\/\//i`, refused in `addPipelineUrl` at `:397-398`, so
  no such row is written (weaker than the parent's `new URL()` + protocol check: a host-less `https://` passes
  web-ui's gate). History: `appendToHistory` (`en-scanner.mjs:1120-1135`) writes `normalizeScanUrl(j.url)` for every
  `fresh` row with no gate, and `fresh` can contain such a row (`normalizeUrl(j.url) || j.url`, `:1002`, falls back
  to the raw string) — a `javascript:` / `file:` / placeholder value lands in `data/scan-history.tsv`, which the
  parent's agent also reads. Port: a `safePostingUrl` equivalent applied before the history write (and before a row
  counts as fresh). Also new in the parent: `` ` `` `<` `>` percent-encoded in the URL cell — web-ui writes the raw
  token (`parsers.mjs:395`, `:430`, `:432`); low, hardening only. Tests: `tests/pipeline-url-safety.test.mjs` (+131).

### 2.11 Cross-references handed to other slices (found while diffing `scan.mjs`)

- `url-key.mjs` (root, other slice; upstream-changed line 1926): web-ui's mirror lacks `canonicalizeKnownPostingUrl`
  (#7292), `googleCareersJobId` (#7301), the `#!` / trailing-slash / language-copy extension of
  `promoteKnownFragmentIdentity`, and the Himalayas/Jobicy/Wellfound aggregator ids. web-ui's own
  `promoteKnownFragmentIdentity` (`url-key.mjs:79-93`) is the older regex `/^#\/jobs?\/([^/?#]+)(?:\?[^#]*)?$/i`.
- `providers/greenhouse.mjs` (#7837): the parent keeps the whole body (`cap: Infinity`); web-ui's
  `sources/greenhouse.mjs:158` calls `htmlToText(content)` with the default 4,000-char cap
  (`html-to-text.mjs:9`, `:77`), although web-ui DOES run `content_filter` and `years_min` on `description`
  (`en-scanner.mjs:916-934`). Per the parent's measurement, 6,959 of 7,933 Greenhouse postings run past 4,000 chars.
- `validate-portals.mjs` (other slice) vs `web-ui/server/lib/portals-keys.mjs:24-56`: three top-level keys added in
  range are missing from web-ui's allowlist — `hn_hiring` (40acdcaf #6983), `employment_type_filter` (#6967),
  `workplace_filter` (#7008). Effect today: those keys are silently ignored by web-ui's scanner and a typo of them
  is not flagged. Pre-existing (not from this range): `topdev_searches`, `seek_searches` are also missing.

---

## 3. `lib/board-truncation.mjs` — MIRROR (web-ui `server/lib/board-truncation.mjs`)

Commits: `512dab33` fix(providers): report the zh-CN boards read through keywords as keyword-scoped (#7721);
`c782a158` fix(scan): mark an oversized Greenhouse board partial (#7051).
web-ui mirror exports `boardTruncation`, `markTruncated`, `describeTruncation`; used by `en-scanner.mjs:37` and 14
sources.

| Change | Verdict |
|---|---|
| `markKeywordScope(jobs, config, queries)` (#7721; blank keyword ⇒ not scoped) | **MIRROR-PORT** — only useful once a web-ui source tags `queryScope` (see 2.7); add with the `en-scanner` warning |
| `describeTruncation`: `descriptions-omitted` → "X (descriptions omitted, N of M with descriptions)" (#7051) | **MIRROR-PORT** — web-ui `:88-93` has the generic branch only |
| `partialBoardsNote(truncations)` (#7051) | **MIRROR-PORT** — call site `en-scanner.mjs:1028-1032` hardcodes the "only PARTLY read" headline |
| `partialRepeatHints(reasons)` (#7051) | NO-PORT for now — needs the parent's cross-run partial streaks; web-ui keeps none |

Parent tests: `tests/board-truncation.test.mjs` (+30 in #7051), `tests/board-keyword-scope.test.mjs` (25),
`tests/providers/{alibaba,feishu-jobs,meituan}.test.mjs`. web-ui test to extend: `tests/board-truncation.test.mjs`.

## 4. `lib/posting-close.mjs` — MIRROR (web-ui `server/lib/posting-close.mjs`)

Commit: `a637c78a` fix(tracker): join a close day across the same posting (#7200).
web-ui exports `closesAtIso`, `closeDatesByUrl`, `closeDateForUrl`; consumers: `routes/pipeline.mjs:25,62-64`
(`GET /api/pipeline` → `closesAt` map for the #/pipeline close-date chip), `en-scanner.mjs:39,1130`,
`ru-scanner.mjs:32`, sources tes / applicantpro / platsbanken.

Change: on a key miss, `closeDateForUrl` now falls back to a history row whose posting relation is `same`
(`postingUrlRelation`), e.g. a Greenhouse embed vs the board page, a Lever `/apply` URL vs the posting URL — with a
`src` query guard (`srcParam` compares the value list) and the `added`-row pinning rule; sources are kept in a
WeakMap beside the index.

Verdict: **MIRROR-PORT (medium)**. web-ui `closeDateForUrl` (`:189-194`) is a plain map lookup, so the chip is
missing and "Apply next" can name a closed posting whenever the queue URL is another shape of the recorded one
(pasted, imported, or written by the parent's own scan, whose provider URL shapes differ from web-ui's).
Dependency: web-ui's `url-key.mjs` has no `postingUrlRelation` (parent `url-key.mjs:596`; present in the parent
since cd2e05bc, 2026-10-15 — pre-range, not in this sync's change list) nor `postingLanguageKey` /
`relatePostingLanguageKeys` / `sameJobSpelling` / `postingScript` behind it. Port `srcParam`,
`closeDayFromSamePosting` and the `sourcesByIndex` WeakMap into `posting-close.mjs`, and either mirror the relation
helper (coordinate with the `url-key.mjs` owner) or a reduced same-posting test.
Parent tests: `tests/posting-close.test.mjs` — three new cases ("another shape of the same posting", "src query",
"two known language versions"); web-ui `tests/posting-close.test.mjs`.

## 5. `lib/jd-parse.mjs` — MIRROR (web-ui `server/lib/jd-parse.mjs`)

Commit: `b53d1c79` fix(himalayas-posting): strip markup in one pass so a hostile description cannot hang the CLI (#7186).
web-ui mirror: `htmlToText` (`:65-91`) → `stripMarkup` (`:100-124`); consumers `composeJd` / `fromEmbeddedDescription`
→ `jdFromPageHtml` (`:378`), called from `routes/auto-pipeline.mjs:60,223` (the auto-pipeline's JD prefetch, i.e.
inside the Express server process).

Change: `stripMarkup` is exported with `{unclosedPayloadIsText}`; the tag-name class keeps hyphens (a custom
element `<style-guide>` is no longer read as `<style>` and its text dropped); a closer must END the element name
(`</scripture>` no longer closes a `<script>` block, `</SCRIPT >` does); a name with no usable closer is retired in
a `noCloser` set.

Verdict: **MIRROR-PORT (medium-low)** — web-ui's `stripMarkup` (`:111` name regex, `:113` prefix closer) has both
near-misses: a JD that mentions `<style-guide>…</style-guide>` loses that text, and a page whose script payload
contains `</script…` as a prefix leaks the rest of the script into the JD text handed to the evaluate step. Port the
name class, the closer check and `noCloser`. The `unclosedPayloadIsText` option is only for `himalayas-posting.mjs`
(web-ui has no mirror of it) — not needed.
Checked and NOT a gap: web-ui removed the `noMoreGt` flag in its own commit `c23feb3f` ("dead conditional",
2026-11-12); in the parent the flag is also only ever set immediately before a `break`, so the two are equivalent.
Parent test: `tests/jd-parse-markup.test.mjs` (+44); web-ui `tests/jd-parse.test.mjs`.

## 6. `lib/jd-page-fetch.mjs` — MIRROR (web-ui `server/lib/jd-parse.mjs` = pure half; `routes/auto-pipeline.mjs:160-231` `fetchJobDescription` = fetch half via `safeGet`)

Commits: `18597af4` #7385 (linear tag strip), `015ec195` #7636 (title on the found JD; public BambooHR / Himalayas /
Jobicy descriptions live in `browser-extract.mjs`, `fetch-jd.mjs`, `himalayas-posting.mjs`, `liveness-api.mjs` —
other slices), `184d6386` #7737 (404 / 410 = closed).

| Commit | Verdict |
|---|---|
| #7385 `embeddedDescriptionCount` strips with `/<([^>]*)(>?)/g` and replaces only a closed tag | **MIRROR-PORT (low-medium)** — web-ui `jd-parse.mjs:297` still uses `/<[^>]+>/g`, quadratic on many unclosed `<` (parent: 3.3 s at 100,000, and here it runs in the server process). Same file: the whole-page strip at `auto-pipeline.mjs:205-208` uses the same shapes — web-ui-specific code, harden in the same pass |
| #7737 `fetchHtml` returns `{gone}` for 404/410 → `{closed: true, method: 'http-gone', evidence: 'HTTP 404'}` | **MIRROR-PORT (medium, needs an owner decision)** — web-ui `auto-pipeline.mjs:182-189` returns a bare `{ok:false, error:'HTTP 404'}`; the comment at `:684-686` deliberately keeps 404 as a plain fetch failure, i.e. the timer retries the entry instead of treating the posting as gone. Port: return `rejected: true` with `posting closed: HTTP 404` on the `page.closed` pattern (`:224`) for 404/410 when the page is not a Cloudflare challenge. Not verified: which marker web-ui's "closed posting" rule expects (`markPipelineRejected` is used for validation stops) |
| #7636 `title` on the found JD | MIRROR-ALREADY by design — web-ui's `jdFromPageHtml` returns `{text, method}` with the title as the `# title` first line (`jd-parse.mjs:179-188`, `:240`), so no separate field is needed |

Parent tests: `tests/jd-text-linear-tag-strip.test.mjs`, `tests/jd-page-fetch.test.mjs` (+23), `tests/fetch-jd-exit.test.mjs`.

---

## 7. `lib/scan-history-columns.mjs` — MIRROR (positional constants only)

Commit: `3cacc0a8` (#6967). One line: `'employment_type'` appended to `SCAN_HISTORY_COLUMNS` AFTER `closes_at`
(index 16; `closes_at` stays at index 15). web-ui has no mirror module; it reads parent-format rows positionally:
`posting-close.mjs:34` (`PARENT_CLOSES_AT_INDEX = 15`, used `:153`), `en-scanner.mjs:378` (title 3, language 13),
`:417-444` (url 0, first_seen 1, status 5). No reader checks the column count, so the new trailing cell changes
nothing. Verdict: **MIRROR-ALREADY (no-op)** for this range; the new cell itself is a NO-PORT (web-ui has no
employment-type reader — see 2.3). Housekeeping: the comment at `posting-close.mjs:30` ("closes_at was appended
LAST (index 15)") is now stale — `employment_type` is last. Parent test: `tests/posting-close.test.mjs` (+8, parent-side).

## 8. `jd-years.mjs` — MIRROR (pure half), not relayed

Commits: `5ea37c60` fix(jd-years): read a short spelled-out years line as a bar, not a heading (#7808);
`015ec195` feat(jd): fetch public BambooHR, Himalayas and Jobicy descriptions (#7636, 5 lines here).
web-ui mirror `server/lib/jd-years.mjs` exports `parseYearsRequirement`, `classifyYears`, `formatYearsSegment`,
`buildYearsMinFilter` (the parent also exports `resolveExperienceFilter` and `fetchJdText` — a fetch half that
reads a JD through `browser-extract.mjs` / `liveness-api.mjs`; web-ui does not mirror it: its `years_min` reads
the `description` the scanner already fetched, `en-scanner.mjs:33`, `:169-174`, `:922`).

| Commit | Verdict |
|---|---|
| #7808: `hasFigure(text)` = a digit OR `MENTION_RE` hit; the three digit-only checks in `latinHeadingKind` use it | **MIRROR-PORT (low-medium)** — web-ui `jd-years.mjs:220`, `:221`, `:229` still test `/\d/` only, so a short line like "Requires five years of experience" is read as a heading and its bar is missed (the `years_min` filter then does not apply and the #/scan years badge is absent). `MENTION_RE` is byte-identical in web-ui (`:95` vs parent `:98`), so only `hasFigure` + the three call sites are needed |
| #7636: `fetchJdText` resolves through `resolveJdApi` (browser-extract) instead of `resolveAtsApi` (liveness-api) | NO-PORT — fetch half not mirrored |

Parent tests: `tests/jd-years.test.mjs` (+5 cases: "Requires five years of experience", "Five years experience
required", …); web-ui `tests/jd-years.test.mjs`.

## 9. `jd-skill-gap.mjs` — RELAY

Commits: `12c3811e` feat(pipeline): add opt-in heuristic prescore gate (#7813); `17965306` fix(cv-checks): read
Polish, Portuguese and Italian Experience and Skills headings in cv.md (#7486); `ef0cf3a7` fix(cv-checks): read
Experience and Skills titles from the PDF build's section table (#7674).

web-ui spawns it in `routes/jds.mjs:116-133` (`GET /api/jds/:name/skill-gap` → `runNodeScript('jd-skill-gap.mjs',
['jds/<name>', '--json'], { timeoutMs: 30_000 })`, whole JSON forwarded as `{ available: true, ...data }`). web-ui
never imports it as a module; `public/js/views/cv-studio.js:409` degrades when the script is absent.

| Commit | Verdict |
|---|---|
| #7813 — `scanJd` now classifies each requirement as `required` / `preferred` (`isPreferredHeader`, `isPreferredSectionHeader`, `requirementLineClass`, preferred header terms incl. CJK, stopwords `nice` / `plus`); new export `extractJdSkillsByClass` for `prescore.mjs` | **RELAY** — arrives with the deployed parent. The `--json` output line (`jd-skill-gap.mjs:1536`, `{ ...result, lowConfidence, partialCoverage }`) is untouched in range, so the fields web-ui reads (`existing, supportedByResume, gap, lowConfidence`) are unchanged — no contract adjustment |
| #7486 — `PL_PT_IT_SKILLS_WORD_RE` + NFC normalization in `isSkillsHeading` | **RELAY** — same; a better skill list for pl / pt / it CVs |
| #7674 — `aliasSectionKey(text) === 'skills'` from the new `lib/cv-section-aliases.mjs` | **RELAY** — same |

(d) The prescore GATE itself is not in this file's scope beyond the helper: it is a new root `prescore.mjs`
behind `pipeline.prescore.enabled` in `config/profile.yml`, writing `data/discard.log`. web-ui's own
auto-pipeline (`routes/auto-pipeline.mjs`; the `preScore` at `:803` is the score parsed out of the LLM answer,
unrelated) has no such gate and never calls `prescore.mjs` (`rg -i prescore|discard\.log` → no gate in web-ui).
So for web-ui it is a NOT-MIRRORED NEW FEATURE, not a fix: adopting it is a product decision for the owner,
outside this sync's "port the fix" work. `role-matcher.mjs` (other slice) gained `normalizeTitle` in the same commit.

## 10. `jd-capture.mjs` — MIRROR (one function), not relayed

Commits: `096636f3` fix(capture): validate URLs and constrain archive boundaries (#7272); `a7da4c43`
fix(jd-capture): don't read a capture date's year as a report number (#7862).
web-ui mirrors only the filename-prefix rule: `findCaptureByReport` (`routes/runners.mjs:149-167`, "Mirrors the
parent jd-capture.mjs prefix rule"), consumed at `:273` to feed a saved capture to `posting-guard.mjs`.

| Commit | Verdict |
|---|---|
| #7862: `findCaptureForReport` skips a name that opens with a capture date (`2026-11-27_company_role_hash.pdf`, written by `archive-posting.mjs` without `--report`), because `/^(\d+)-/` read its YEAR as a report number | **MIRROR-PORT (low-medium, one line)** — web-ui `runners.mjs:153-156` has the same `/^(\d+)-/` filter and no date guard, so for a report numbered 2025-2027 the posting-guard run can pick another company's dated capture. Add `if (/^\d{4}-\d{2}-\d{2}_/.test(f)) return false;` in the filter |
| #7272: new helpers `isSupportedCaptureExtension`, `validateCaptureUrl`, `captureIdentity` (`sha256(url)[0:16]`), `findCaptureForUrl` — for `capture-jd.mjs` and the parent auto-pipeline's capture-reuse step | **UNUSED** — web-ui's auto-pipeline has no capture-reuse step (`routes/auto-pipeline.mjs:73-78`: validate → fetch → evaluate → report → tracker) and no consumer of these helpers. Feature candidate, not a fix: with it web-ui's evaluate could read a JD the user already captured with `capture-jd.mjs` instead of re-fetching |

Parent tests: `tests/jd-capture.test.mjs` (+9 in #7862); web-ui test to extend: `tests/runners-capture-toctou.test.mjs`
(covers `findCaptureByReport`).

## 11. `lib/cv-markdown.mjs` + `lib/cv-section-aliases.mjs` (new) — RELAY (transitive), not mirrored

Commits: `17965306` (#7486) and `ef0cf3a7` (#7674) on both.
Parent `lib/cv-markdown.mjs` exports `normalizePandocLine`, `toPlainText`, `headingText`, `boldLineText`,
`EXPERIENCE_HEADING_NAMES`, `isExperienceHeading`, `parseCompanyHeading`, `findExperienceSections`. Importers
(parent, non-test): `jd-skill-gap.mjs`, `doctor.mjs`, `verify-cv-facts.mjs` (all three RELAYED by web-ui —
`routes/jds.mjs:124`, `routes/runners.mjs:170`, `routes/cv-studio.mjs:363`), plus `keyword-match.mjs`,
`cv-title-check.mjs`, `verify-cv-structure.mjs`, `scripts/export-ats-text.mjs` and `web/src` (not mirrored).

Changes: `isExperienceHeading` accepts the Polish / Portuguese / Italian Experience titles, normalizes to NFC,
and also accepts any title the new shared table maps to `experience`; `EXPERIENCE_HEADING_NAMES` gains the new
names; `lib/cv-section-aliases.mjs` (708 lines, no imports) is the section-title table that used to live inside
`generate-pdf.mjs` (`SECTION_ALIASES` → `aliasSectionKey`), now read by `generate-pdf.mjs` (RELAYED,
`/api/stream/pdf`), `jd-skill-gap.mjs` (RELAYED), `lib/cv-markdown.mjs`, `lib/update-manifest.mjs`.

web-ui: no module imports either file (`rg` over `web-ui/server`: no `isExperienceHeading`,
`findExperienceSections`, `parseCompanyHeading`, `aliasSectionKey`, `SECTION_ALIASES`, no section-alias table).
Checked against the candidates named in the brief: `server/lib/cv-import.mjs` is a FORMAT CONVERTER (pandoc /
pdftotext → markdown, header `:1-20`) and does not recognise sections, so it is not a mirror of cv-markdown;
`server/lib/docx.mjs` is a generic block → OOXML writer with no section mapping (`:1-12`); the eval prompts do not
read CV section titles.

Verdict: **RELAY (transitive)** — the pl / pt / it fixes reach web-ui through the three relayed scripts with the
deployed parent; no web-ui change, no contract change (no CLI flag or JSON field added). The section table has no
web-ui consumer (UNUSED directly). Parent tests: `tests/cv-section-order.test.mjs`, cv-checks tests under
`tests/` for #7486 / #7674.

## 12. `lib/eval-evidence.mjs` — RELAY (transitive); `lib/invite-evidence.mjs` — UNUSED

**`lib/eval-evidence.mjs`** — commit `7a6da590` fix(eval): set the decision from a tracker score cell (#7700).
Parent importers: `gemini-eval.mjs`, `openai-eval.mjs`, `ollama-eval.mjs`. Exports `readGlobalScore`,
`alignDecisionToScore`, `neutralizeDefaultCulture`, `normalizeEvaluationText`, `reportIsSuspicious`,
`reportHasHardStop`, `postingStatesPay`. Change: `readGlobalScore` no longer accepts only a bare number — it
scans every `SCORE:` / `**Score:**` / `score:` line and reads it the way the tracker stores a cell
(`normalizedTrackerScore`: `2.4/5`, `2.4 (weak fit)`), skipping a blank line and a `/10` scale, so a low score
flips a written "Apply" decision.
web-ui: no module imports it and none of its function names exist in `web-ui/server`. The eval path is split:
- Gemini mode is RELAYED (`runNodeScript('gemini-eval.mjs', …)` at `routes/llm.mjs:274`, `:345`,
  `routes/auto-pipeline.mjs:747`), so the fix arrives with the deployed parent — **RELAY (transitive), no contract change**
  (stdout JSON unchanged).
- OpenAI-compatible / Anthropic modes run in-process through web-ui's own two-step design
  (`eval-scoring.mjs`, `eval-validate.mjs`, `eval-two-step.mjs`; exports listed in those files — none is a
  mirror of eval-evidence). Its score reader already accepts the tracker cell: `extractBodyScore`
  (`eval-validate.mjs:364-381`) matches `Score: 4.2/5`, `4.2 / 5`, a fullwidth colon and localized digits, and
  rejects any denominator but 5 → **MIRROR-ALREADY by web-ui's own design**. Observation (not from this range,
  owner's call): `summaryScoreValue` (`:384-390`) reads the leading number of the `SCORE:` summary field and does
  not check a denominator, so `SCORE: 4/10` would read as 4 where the parent now stays unread.
Parent test: `tests/eval-tracker-score.test.mjs` (78).

**`lib/invite-evidence.mjs`** — commit `de15c3a5` fix(reply-watch): require interview context for proposed times (#6962).
Change in `inviteEvidence`: a proposed time counts only when its sentence names an interview / call and is not
conditional (or follows a "Your interview is confirmed" + `Date:` line, or the subject is an explicit invite and
the body is a bare date-time, or the mail carries a calendar notice / meeting link); new `DAY_MONTH_WHEN`,
`parseBareProposedTime`, month-abbreviation handling. Importers: `reply-matcher.mjs`, `invite-match.mjs`.
web-ui: neither script is relayed (not in the `routes/*.mjs` roster) nor mirrored — no `parseProposedTime` /
`inviteEvidence` / `formatWallTime` anywhere in `web-ui/server` or `public/js`. This module is about EMAIL reply
evidence, unrelated to `trust-validator.mjs` (posting trust) and `liveness-core.mjs` (posting liveness).
Verdict: **UNUSED** — web-ui has no reply-watch / invite detection feature.

## 13. `lib/inbox-rank.mjs` and `lib/inbox-skip.mjs` (new) — UNUSED (dashboard / Inbox only)

`lib/inbox-rank.mjs` — commits `ca318b4d` fix(inbox): read pay written with a dot or a space between thousands (#7021),
`38ae9ac3` fix(inbox): match a place as a whole name (#7198). Exports `fitTargetsFromProfile`, `parseRankStamp`,
`scorePosting`, `orderInbox`, `rankOffers`. Parent importers: `rank-pipeline.mjs`, `dashboard/internal/data/pending.go`
(Go dashboard), parent `web/src/lib/{inbox,inbox-fit-profile}.mjs`. None is relayed by web-ui (not in the
`routes/*.mjs` roster) and no name appears in `web-ui/server` or `web-ui/public/js`.
`lib/inbox-skip.mjs` (new) — commit `f423f686` feat(dashboard): skip and undo Inbox rows with x and u (#5269) (#7158).
Exports `postingUrl`, `jobUrlFromRest`, `applyInboxSkip`. Parent importers: `inbox-skip.mjs`, Go dashboard
(`dashboard/main.go`, `internal/ui/screens/pipeline_pending*.go`), parent `web/src`. No web-ui reference.
Verdict for both: **UNUSED** — ADR class "separate surface" (the Go dashboard TUI and the parent's `web/`),
not the web-ui SPA.

## 14. `lib/ats-board-url.mjs` — UNUSED

Commits: `b0a03753` (#7093) Zoho Recruit, Personio, Teamtailor + 11 more subdomain ATS; `2ade03bc` (#7530) Avature,
ClearCompany, Jobvite, Eightfold, ADP myjobs; `8864d68c` (#7531) SuccessFactors classic; `9f8396d3` (#7533) Oracle
Recruiting Cloud; `31ec988e` (#7537) careers sites on a company's own domain; `0f928ddd` (#7697) Cornerstone OnDemand.
Exports are the employers-registry vocabulary: `BOARD_URL_BUILDERS`, `SUBDOMAIN_ATS`, `DNS_LABEL_ATS`,
`OWN_DOMAIN_ATS`, `isOwnDomainHost`, `ownDomainBoardUrl`, `csodBoardUrl`, `oraclecloudBoardUrl`,
`successfactorsClassicBoardUrl`, `workdayBoardUrl`, `buildBoardUrl`, …
Parent importers: `discover-ats.mjs`, `confirm-at-employer.mjs`, `harvest-buildlist.mjs`, `seeds/employers-{inbox,import,validate}.mjs`.
web-ui: none of these names appears in `web-ui/server`. web-ui's `server/lib/discover-ats.mjs` is a deliberately
reduced port of the parent script (header `:3-15`: "CORE resolve logic only … the parent's `providers/*` layer is
replaced by the web-ui's own adapters"; three fixed-host vendors, an SSRF envelope) — it has its own `SLUG_RE`
(`:53`) and `buildProbeUrl` (`:112`) and never builds a board URL for a subdomain or own-domain ATS. The parent's
`discover-ats.mjs` is not relayed.
Verdict: **UNUSED** — ADR "not mirrored": these rules admit rows into the parent's employers registry, which web-ui
does not consume; web-ui adapters resolve a `careers_url` the user supplies.

## 15. `lib/linkedin-import.mjs` — UNUSED; `lib/linkedin-url.mjs` — RELAY (transitive)

**`lib/linkedin-import.mjs`** — commits `6dc3d4fb` fix(scan): read a quoted-printable LinkedIn job id (#7139),
`f2cddaf3` fix(scan): bind a LinkedIn line only to its own posting (#7263). Exports `canonicalLinkedInJobUrl`,
`linkedInJobsFromText`, `planLinkedInImport`, `linkedInOffers`, … Parent importers: `linkedin-import.mjs` and
`lib/linkedin-mail-drop.mjs` (LinkedIn "saved jobs" paste / mail-drop import — not relayed, no web-ui mirror), and
`doctor.mjs`, which takes only `LINKEDIN_DOCTOR_LABEL, linkedInPluginFix` (`doctor.mjs:23`). No LinkedIn import
feature exists in web-ui (`web-ui/server/lib/tracker-import.mjs` is the tracker import and holds no LinkedIn name).
Verdict: **UNUSED**.

**`lib/linkedin-url.mjs`** — commit `a793313d` fix(scan): do not treat a year at the end of a LinkedIn slug as the
job id (#7203). Change in `linkedInPathJobId`: `/jobs/view/{title-slug}-{id}` yields the id only when it is at
least 7 digits (a short suffix on a title is a year); otherwise it falls through to `currentJobId`.
Parent importers: `liveness-api.mjs` (`linkedin` rung, `:501-531`), `url-key.mjs` (`linkedInCanonicalKey`),
`lib/linkedin-import.mjs`.
web-ui: its `server/lib/liveness-api.mjs` has NO LinkedIn handling (`rg -i linkedin` → no match), its
`url-key.mjs` imports neither helper, so no mirror carries the old regex. LinkedIn postings reach web-ui only via
the relayed `check-liveness.mjs` (`routes/runners.mjs:228-230`, `/api/stream/liveness`), which uses the parent's
own `liveness-api.mjs`. Verdict: **RELAY (transitive)** — the fix arrives with the deployed parent, no contract
change (web-ui streams stdout/stderr lines); **UNUSED** for web-ui's own mirrors.
Cross-ref for the `url-key.mjs` owner (pre-existing, not from this range): web-ui's `normalizeUrl`
(`url-key.mjs:96-134`) has no LinkedIn canonical key, so `/jobs/view/{slug}-{id}/`, `/jobs/view/{id}` and
`?currentJobId={id}` do not collapse to one key in web-ui.

## 16. `lib/status-hooks.mjs` — RELAY (transitive)

Commits: `cda8588c` fix(set-status): find the capture of a ? employer before archiving it again (#6831);
`868b6660` fix(tracker): keep a rewritten Applied day on the log and the pin (#7267).
Exports `statusLogPath`, `claimStatusActivity`, `appendStatusTransition`, `archiveJdOnInterview` (+ internal
`seedFollowupOnApplied`). Parent importers: `set-status.mjs` and `dedup-tracker.mjs` (both RELAYED by web-ui —
`routes/tracker.mjs:417`, `routes/runners.mjs:173`), `close-stale.mjs`, `reserve-report-num.mjs`, `calibrate.mjs`
(not mirrored). web-ui has no status-hook mirror: none of the function names appears in `web-ui/server`.
Changes: (1) a move to Interview for a company with no slug (`?` placeholder) now looks for the `unknown` capture,
so the posting is not archived a second time; (2) `seedFollowupOnApplied` forwards `authoredNotes` and uses the
cell's own day when an Applied cell is rewritten, so the status log and the follow-up pin keep the real apply date.
Verdict: **RELAY (transitive)** — both fixes reach web-ui through the relayed scripts with the deployed parent; no
CLI flag or JSON field changed for `set-status.mjs` / `dedup-tracker.mjs` (the follow-up seed is an in-process
`import('../followup-seed.mjs')`, not a CLI hop).
Cross-ref for the `followup-*` owner: web-ui's direct `POST /api/followup/seed` (`routes/followup.mjs:72-93`) runs
`followup-seed.mjs <appNum> [--force] --json` with no date and no notes; whether the CLI path applies the same
authored-notes rule is that script's question, not this file's.
Parent tests: set-status archives-jd / status-log tests under `tests/` for #6831, #7267.

## 17. `keyword-match.mjs` — UNUSED

Commits: `d507641d` feat(keyword-match): list CV skills not named in the JD (#7147); `18597af4` #7385 (linear tag
strip in its `htmlToText`); `b5a43bee` fix(keyword-match): do not call process.exit() after the --url request (#7391);
`1e625bad` feat: add posting-guard.mjs … (#6146, import only); `b339dd22` fix(keyword-match): treat one mention as
present (#7606); `7d3d74d1` fix(jd-archive): keep the posting's own headings inside the archived JD (#7926).
Exports `normalizeText`, `countOccurrences`, `expandTerms`, `keywordCount`, `cvTermsNotInJd`, `analyzeCoverage`,
`extractKeywords`, `archivedJdText`, `htmlToText`, `formatCoverageMarkdown`, `parseMatchArgs` … — the CV ↔ JD
keyword-coverage CLI. Parent importers: `verify-all.mjs`, `skill-extract.mjs`, parent `web/src/lib/*`. None is
relayed by web-ui, no function name appears in `web-ui/server` or `web-ui/public/js`, and web-ui has no
keyword-coverage feature (the nearest thing, the zero-token skill gap, is the relayed `jd-skill-gap.mjs`, which
does not import this file). Note: this path is in both `intersection.txt` and `fork-divergence-files.txt` — the
fork carries local changes here, so it is a merge-conflict candidate on the PARENT side, with no web-ui consequence.
Verdict: **UNUSED** (ADR "not mirrored").

## 18. `lib/rename-retry.mjs` (new) — MIRROR-PORT (low, Windows only)

Commit: `bb236b9a` fix(fs): retry contended renames at every write-tmp-then-rename site (#3046) (#7639).
Exports `RENAME_RETRY_DELAYS_MS` (`[1, 2, 5, 10, 25, 50, 100]`), `isRenameContention` (EPERM / EACCES / EBUSY),
`renameSyncWithRetry(tmpPath, path, rename = renameSync)` with a synchronous backoff. Parent callers: `scan.mjs`
`atomicWriteFile`, `tracker-utils.mjs` (re-export; feeds the relayed merge / dedup / set-status / outcome scripts),
`plugins/_lock.mjs`, `backup.mjs`, `capture-jd.mjs`, `career-profile.mjs`, `lib/update-manifest.mjs`, … (25 files).
web-ui: no reference. web-ui's own `atomicWrite` (`server/lib/file-lock.mjs:89-104`, the temp-then-rename writer
behind `pipeline.md`, `last-scan.json`, the tracker writers) calls a plain `renameSync(tmp, filePath)` at `:96` and
on any error unlinks the temp and rethrows — exactly the "write is LOST" shape the parent describes, on Windows.
Verdict: parent callers that web-ui relays get the fix with the deploy (RELAY). For web-ui's own writer:
**MIRROR-PORT (low)** — port `renameSyncWithRetry` into `file-lock.mjs` and use it at `:96`. It only ever fires on
Windows (POSIX `rename(2)` cannot fail this way), and web-ui's production host is Linux, so this is robustness for
local Windows installs, not a live defect.
Parent tests: `tests/rename-contention.test.mjs`, `tests/rename-contention-family.test.mjs`.

## 19. `lib/endpoint-headers.mjs`, `openai-eval.mjs`, `lib/gemini-node-floor.mjs` (deleted) — UNUSED

**`lib/endpoint-headers.mjs`** — commit `fa214521` refactor(openai): share buildTokenLimit() through
lib/endpoint-headers.mjs (#7732). New export `buildTokenLimit(limit, host)` (`api.openai.com` →
`max_completion_tokens`, every other host → `max_tokens`), moved out of `openai-eval.mjs` so `openai-tailor.mjs`
can use it too. Importers: `openai-eval.mjs`, `openai-tailor.mjs` — neither relayed nor mirrored. web-ui's
in-process client already carries the rule: `server/lib/openai.mjs:35` (`isOpenAIHost`) and `:94-97`
(`[isOpenAIHost(url) ? 'max_completion_tokens' : 'max_tokens']: maxTokens`). Verdict: **UNUSED**
(MIRROR-ALREADY for the underlying rule).

**`openai-eval.mjs`** — commits `35ef02ac` (#7844 docs), `cb8ea774` (#7818 docs), `f810bdcf` fix(openai): redact
the API key from a gateway error body before printing it (#7711), `fa214521` (#7732 refactor), `281f5679` (#7670
docs), `5827e8d7` fix(eval): exit 1 instead of aborting on Windows when an OpenAI-compatible run fails (#7224).
Not relayed (absent from the `routes/*.mjs` roster; ADR lists it under "not mirrored") and not imported: web-ui
runs OpenAI / Qwen / OpenRouter / GitHub / Hermes / DeepSeek / ZAI modes in-process through its own
`server/lib/openai.mjs` + `eval-two-step.mjs` (`routes/llm.mjs`). Verdict: **UNUSED** for the script —
docs and the Windows exit / refactor hunks have no web-ui counterpart. One cheap hardening carries over:
**optional MIRROR-PORT (low)** — #7711's redaction. web-ui builds the failure text at `openai.mjs:112-113`
(`json?.error?.message …` → `${label} API: ${detail}`) and `routes/llm.mjs:237-241` `failNow` sends it to the
browser verbatim; a gateway that echoes the request key in `error.message` would get it back in the response.
No server-side log or activity record receives it (`failNow` only writes the response), so the exposure is the
same user who owns the key. If applied: `apiKey.split`-redact `detail` the way the parent does, before slicing.

**`lib/gemini-node-floor.mjs`** (deleted) — commit `d08554ea` chore: remove code production can't reach (#7723).
At the previous sync point its only importer besides the manifest was `doctor.mjs` (RELAYED); the removal ships
with the parent. web-ui has no reference. Verdict: **UNUSED**.

## 20. `lib/pdf-server.mjs` — RELAY (transitive)

Commit: `d43ddf72` fix(pdf): stop waiting forever when the shared painter never answers (#7762). The PDF client
used to wait on a socket the shared painter had accepted and then left silent, so a CV or report render could hang
past any caller deadline; it now gives up, closes the socket and reports a timeout. Parent importers:
`generate-pdf.mjs` (RELAYED — `GET /api/stream/pdf`, `/report`, `/deep`, `/inline`, `routes/runners.mjs:72,237+`),
`batch/batch-runner.sh` (RELAYED — `routes/batch.mjs:239`), `lib/browser-launch.mjs`. web-ui has no reference.
Verdict: **RELAY (transitive)** — arrives with the deployed parent. No contract change: web-ui streams the
script's stdout/stderr over SSE and already carries a 30-minute hard cap plus child kill on disconnect
(`runner.mjs:157-242`), which this fix turns from a 30-minute hang into a reported timeout.
Parent test: `tests/pdf-shared-browser.test.mjs` (+24).

## 21. `lib/mjs-files.mjs`, `lib/walk-tree.mjs`, `scripts/export-ats-text.mjs` — UNUSED

- **`lib/mjs-files.mjs`** — commit `a9c3ced2` fix: report the migrate-scan-runs write outcome in --json, and correct
  stale docs and comments (#7727); here it is comment text only. Exports `trackedFiles`, `collectMjsFiles`,
  `SKIP_DIRS`. Importers: `intake.mjs`, `i18n-drift.mjs`, `scripts/check-syntax.mjs`, `lib/walk-tree.mjs`,
  `lib/scratch-dirs.mjs`, `test-all.mjs` — repository tooling. web-ui: no reference. **UNUSED**.
- **`lib/walk-tree.mjs`** — commit `f8c68e32` fix(backup): warn when a copied directory contains a skipped symlink
  (#7371). Exports `isNestedCheckout`, `walkTree`, `listTree`. Importers: `backup.mjs`, `plugin-audit.mjs`,
  `validate-untrusted-content-coverage.mjs`, parent `web/scripts/web-service.mjs`. None is relayed; web-ui mentions
  the module only in a historical spec (`docs/sdd/specs/2026-10-17-parent-parity-v1.252.0.md`). **UNUSED**.
- **`scripts/export-ats-text.mjs`** — commits `abd44cfd` fix(cv): keep month dates and extra sections in the ATS paste
  (#7647), `2cf658d8` fix: keep experience entries separate with tabbed CV headings (#7871), `fd46d8b7` Fix section
  boundaries with tabbed H2 headings in ATS export (#7876). A CLI (only the manifest imports it): `sanitizeAtsText`,
  `parseCvMarkdown`, `normalizeProfile`, `loadProfile`, `formatAtsText` build the plain-text CV a user pastes into an
  ATS form. web-ui has no counterpart: `routes/export.mjs` is `POST /api/export/docx` (markdown → docx, `:19-38`) and
  no ATS / plain-text CV export exists in `server/` or `public/js`. **UNUSED**.

## 22. Six new `lib/` modules — two RELAY (transitive), four UNUSED

| File (new) | Commit | Parent importers | Verdict |
|---|---|---|---|
| `lib/lock-path.mjs` — `canonicalLockPath` | `b68e06cb` fix(locks): resolve the portal-health lock path like the pipeline lock (#7372) | `pipeline-lock.mjs` (used by RELAYED `scan.mjs`), `portal-health-lock.mjs` | **RELAY (transitive)** — reaches web-ui only through `/api/stream/scan-parent`; web-ui's own locking is its in-process `withFileLock` (`file-lock.mjs:48`), a different design, and has no `canonicalLockPath` |
| `lib/posting-facts.mjs` — `parseLivenessLog`, `mergeLivenessLog`, `postingFactsIndex`, `postingFactsForUrl` | `8b97a100` feat(web): show when each awaiting-decision posting was found, posted, and last checked open (#7733); `f1f2f352` fix(liveness): keep the newest verdict when parsing a raw liveness log (#7859) | `check-liveness.mjs` (RELAYED, `/api/stream/liveness`), parent `web/` | **RELAY (transitive)** — web-ui's `liveness-core.mjs` / `liveness-api.mjs` / `routes/liveness.mjs` never read or merge the parent's liveness log (no `parseLivenessLog` / `mergeLivenessLog` / `liveness.tsv` reference in `web-ui/server`), so #7859 has nothing to fix there |
| `lib/upload-name.mjs` — `fileWords`, `shortRole`, `cvUploadName`, `cvUploadFile` | `5678ba02` feat(pdf): write a recruiter-named copy of the CV for manual uploads (#7417) (#7582) | `generate-pdf.mjs` (RELAYED, `/api/stream/pdf`), parent `web/src/lib/apply/*` | **RELAY (transitive)** — `generate-pdf.mjs` gained two OPT-IN flags, `--upload-copy` and `--upload-role=<role>`; web-ui passes only positionals, `--format=` and `--skip-fact-check` (`routes/runners.mjs:70-72`), so default output is unchanged and **no contract change is required**. Exposing the recruiter-named copy in the CV PDF route would be a new web-ui feature |
| `lib/mode-sets.mjs` — `MARKET_MODE_SETS`, `isMarketModeSet`, `isLanguageModeSet`, `isLanguageMirrorPath` | `d84e8519` fix(modes): treat at/in/sg as market sets, not translations (#7725) | `i18n-drift.mjs`, `validate-untrusted-content-coverage.mjs` | **UNUSED** — repository i18n tooling; web-ui's `routes/content.mjs` (`GET /api/modes/:name`) serves a mode file by name and has no set classification |
| `lib/scan-exit.mjs` — `EXIT_EVERY_TARGET_FAILED`, `everyTargetFailed`, `exitIfEveryTargetFailed` | `13786939` fix(scan): standalone scanners exit 2 when every search or board failed (#7741) | `scan-topdev.mjs`, `scan-interamt.mjs`, `scan-seek.mjs`, `scan-dayforce.mjs` | **UNUSED** — the standalone scanners are not relayed (only `scan.mjs` is) and `scan.mjs` does not import this module; its own exit-code rule is unchanged in range |
| `lib/role-change-compare.mjs` — `compareDescriptions`, `identityWarnings`, `hashText` | `b1f14d7c` feat(application-details): add Role Change Radar (#7234) | `role-change-radar.mjs` | **UNUSED** — no web-ui consumer; new parent feature |

## 23. `lib/output-names.mjs` (new), `lib/js-lexer.mjs` (new), `lib/update-manifest.mjs`

- **`lib/output-names.mjs`** — commit `fecc036e` feat(output): one filename standard for generated artifacts (#6667,
  part 1) (#7001). Exports `KINDS`, `VARIANTS`, `kebab`, `padReportNum`, `buildOutputName`, `parseOutputName`,
  `slugFromReport`. Parent importers: `generate-pdf.mjs` and `verify-pipeline.mjs` (both RELAYED —
  `routes/runners.mjs:72,171`), `check-output-names.mjs`, `generate-cover-letter.mjs`, parent `web/`.
  web-ui: no reference. **RELAY (transitive)**. Contract check: an explicitly given output path still wins — the
  positional `<output.pdf>` web-ui builds (`routes/runners.mjs:232-237`, "a timestamped output filename") is used as
  passed; the module only lets `generate-pdf.mjs` derive the artifact KIND for `data/pdf-index.tsv`
  (`generate-pdf.mjs:1549-1559`: explicit `--kind`, then a standard name, then a `cv-` prefix, then a `cover` token,
  else `cv`). No new flag is required.
- **`lib/js-lexer.mjs`** — 414 lines, commit `b1effebd` Merge commit from fork. Exports `MAX_RUNS`, `lexJs`. Its only
  importer is `plugin-audit.mjs` (not relayed). web-ui: no reference. **UNUSED**.
- **`lib/update-manifest.mjs`** — 30 commits in range; `SYSTEM_PATHS` registers every file this sync adds
  (`lib/{output-names,upload-name,inbox-skip,remote-page-browser-check,egress-proxy,hardened-chromium,egress-pin,
  role-change-compare,scan-exit,posting-facts,lock-path,mode-sets,js-lexer,rename-retry,cv-section-aliases}.mjs`,
  `capture-jd.mjs`, new `modes/*`) and drops `lib/gemini-node-floor.mjs`. Importers: `update-system.mjs` and its tests
  — ADR "not mirrored". web-ui: no reference. **UNUSED**. Fork-divergent file: `git diff upstream/main -- lib/update-manifest.mjs`
  in the working tree is exactly one extra entry, `'HERMES.md'` (a fork-only file); it is already present on top of
  the new upstream list, so nothing is lost — keep it when the fork rebases.

## 24. Browser / egress family (6 paths) — RELAY (transitive), nothing mirrored

Five of the six come from the fork-authored merges of 2026-11-19 (`5752d084`, `25552fcd`) plus one upstream fix.

| File | Commit(s) | What it is | Parent consumers | Verdict |
|---|---|---|---|---|
| `lib/egress-proxy.mjs` (new, 464 lines) | merge `5752d084` | SSRF egress filter: `vetDestination`, `startEgressProxy`, `sharedEgressProxy`, `egressLaunchOptions` — a `--proxy-server` every http(s)/ws(s) connection of a launch goes through, each redirect hop vetted against `providers/_ip-guard.mjs isBlockedAddress`, dialing only the addresses it checked; honours an existing `http_proxy` / `https_proxy` | `liveness-browser.mjs` (used by RELAYED `check-liveness.mjs`), `lib/hardened-chromium.mjs`, parent `web/` | RELAY |
| `lib/hardened-chromium.mjs` (new) | merge `5752d084` | `chromium` Proxy: `launch` / `launchPersistentContext` pass through `egressLaunchOptions`; "pages that render local files only (generate-pdf.mjs, img-to-pdf.mjs) keep Playwright's chromium" | `scan.mjs` `verifyOffers` (RELAID `--verify` path; web-ui never passes it), `browser-extract.mjs`, `liveness-browser`-side scripts, `batch-evaluate-gemini.mjs`, `openrouter-runner.mjs`, standalone scanners | RELAY |
| `lib/egress-pin.mjs` (new) | merge `5752d084` | `node lib/egress-pin.mjs <url>` → exit 0 + `curl --resolve` value for a vetted public address, exit 1 refused, exit 2 not http(s) | `batch/batch-runner.sh`, on every hop of its JD prefetch (RELAID, `routes/batch.mjs:239`) | RELAY |
| `lib/browser-launch.mjs` | `7536b631` fix(browser): build Linux and macOS Chrome paths with path.posix (#7415); merge `25552fcd` | `resolveBrowserExecutable`, `snapshotBrowserProcessEnv`, `chromiumSandboxStatus`, `browserLaunchOptions`, `remotePageBrowser` | RELAYED `generate-pdf.mjs`, `doctor.mjs`, `scan.mjs`; not mirrored: `browser-extract.mjs`, `openrouter-runner.mjs`, `batch-evaluate-gemini.mjs`, standalone scanners | RELAY |
| `lib/chromium-launch-error.mjs` | merge `25552fcd` (+9) | `classifyChromiumLaunchError` | `doctor.mjs` (RELAID, `POST /api/run/doctor`) | RELAY |
| `lib/remote-page-browser-check.mjs` (new) | merge `25552fcd` | `checkRemotePageBrowser` | `doctor.mjs` (RELAID) | RELAY |

web-ui: launches no browser of its own — "Playwright is forbidden in web-ui" (`routes/liveness.mjs:21-22`; the only
other mentions are comments in `runner.mjs:27`, `liveness-core.mjs:131`, `prompts.mjs`) — and has no reference to
any of these modules (`rg` over `web-ui/server`, `scripts`, `bin`, `public/js`). Its own equivalent of the egress
rule for server-side fetches is `safe-fetch.mjs` `safeGet` (DNS pinned at validation time and reused for the TCP
connection, `routes/auto-pipeline.mjs:161-165`), which is a web-ui design, not a mirror of these files.
Verdict: **RELAY (transitive)** for all six — they ship inside the parent and take effect for the relayed scripts
with the deploy; **no web-ui code change and no CLI/JSON contract change**. Not verified: the server-side behaviour
after deploy — from then on the browser-based relays (`check-liveness.mjs` fallback, `batch-runner.sh` prefetch,
`doctor.mjs`) start an egress proxy / call `egress-pin`, so a post-deploy smoke run of `/api/run/doctor`,
`/api/stream/batch` and a PDF render is the sensible check (an existing `http_proxy` on the host is honoured per the
module header; I did not test it).
Parent tests: `tests/egress-proxy.test.mjs` (352), `tests/private-host-guards.test.mjs` (57),
`tests/openrouter-job-page-guard.test.mjs`, `tests/batch-runner-jd-prefetch.test.mjs`.

## 25. Top MIRROR-PORT items by user impact (ranked)

Counts over the 43 paths — usage: **MIRROR 9** (scan.mjs, board-truncation, posting-close, jd-parse, jd-page-fetch,
jd-years, jd-capture, scan-history-columns [positional constants], rename-retry [web-ui's own `atomicWrite`]),
**RELAY 17** (jd-skill-gap spawned directly + 16 transitive dependencies of relayed scripts; scan.mjs is relayed too),
**UNUSED 17**. Verdicts: **MIRROR-PORT 8 paths**, **MIRROR-ALREADY (no-op) 1**, **RELAY — no change 17** (none needs
a new flag or JSON field), **UNUSED 17**.

| # | Item | Impact | Where to port (web-ui) | Parent tests to bring |
|---|---|---|---|---|
| 1 | (a) Per-entry `title_filter` on `tracked_companies` (#7354) | **High** — `portals.yml` is shared with the CLI; today an entry-level filter is silently ignored, so a company the user narrowed floods #/scan and the pipeline with its whole board | `server/lib/en-scanner.mjs`: entry-resolved filter beside `:596`, used for `titleWanted` (`:770`), in `basePasses` (`:931-935`, `:941-952`) and `carriedCheck` (`:1071`); shape error through the `loadPortals` channel (`:191-196`) | `tests/scan-title-filter-per-entry.test.mjs` (11 cases), `tests/validate-portals-entry-shapes.test.mjs` |
| 2 | (c) Server-side `workplace_filter` (#7008, #7387) | **Medium-high** — the SPA filter is per-view only; a shared `portals.yml` that drops onsite roles in the CLI still shows them | `en-scanner.mjs` `basePasses` (`:931-935`) + summary (`:1011-1021`); add `workplace_filter` to `portals-keys.mjs:24-56`. Owner call: keep the SPA filter as a view-time refinement on top | `tests/workplace-filter.test.mjs`, `tests/scan-workplace-filter-source-row.test.mjs` |
| 3 | (b) `employment_type_filter` + `employmentType` from ten sources (#6967, #7550) | **Medium-high** — contract / part-time filtering does not exist in web-ui at all | new `server/lib/sources/_employment-type.mjs` (pure mirror of `providers/_employment-type.mjs`), `en-scanner.mjs` (build + malformed-block throw before any fetch, filter, summary), `portals-keys.mjs`; the ten adapters are the sources slice | `tests/providers/_employment-type.test.mjs`, `tests/providers/employment-type-providers.test.mjs`, `tests/scan-employment-type-filter.test.mjs` |
| 3b | `PORTAL_TOP_LEVEL_KEYS` drift | **Medium** (with 2 and 3) — three keys added upstream are unknown to web-ui, so they are ignored and a typo of them is not flagged | `portals-keys.mjs:24-56`: add `hn_hiring`, `employment_type_filter`, `workplace_filter` (pre-existing gap: `topdev_searches`, `seek_searches`) | — |
| 4 | #7591 non-http(s) URL kept out of `scan-history.tsv` | **Medium** (hardening) — the pipeline write is already gated, the history write is not | `en-scanner.mjs:1120-1135` (`appendToHistory`), gate before a row counts as fresh (`:1002`) | `tests/pipeline-url-safety.test.mjs` |
| 5 | #7051 oversized Greenhouse board reported partial + #7635 keyword-scoped boards | **Medium** — a board read without descriptions or only through keywords is presented as complete | `sources/greenhouse.mjs:218-258` (tag `descriptions-omitted`; sources slice), `board-truncation.mjs:88-93` (+ `partialBoardsNote`), `en-scanner.mjs:820-826`, `:1028-1032` | `tests/board-truncation.test.mjs`, `tests/scan-json-receipt.test.mjs`, `tests/board-keyword-scope.test.mjs` |
| 6 | #7604 Eightfold boards share one rate limit | **Medium** — concurrent Eightfold tenants get throttled and silently return partial lists | `en-scanner.mjs:567-570` (`hostKeyFor`), `:721-724` (per-key limit); group declared in `sources/eightfold.mjs` (sources slice) | `tests/scan-host-pool.test.mjs` |
| 7 | #7737 a 404 / 410 posting page is closed, not a fetch error | **Medium** — today the timer keeps retrying a dead posting (owner decision on the marker) | `routes/auto-pipeline.mjs:182-189`, `:684-689` | `tests/jd-page-fetch.test.mjs`, `tests/fetch-jd-exit.test.mjs` |
| 8 | #7296 location filter: state `Washington` vs Washington, DC; `DC` / `D.C.` entries | **Medium-low** — a US allow list admits every DC posting, a `DC` block misses "D.C." | `location-filter.mjs:194-202`, `:300-303`, `:331-336` (substring idiom) | `tests/location-filter-washington-dc.test.mjs` |
| 9 | #7385 linear tag strip + #7186 `stripMarkup` near-misses | **Low-medium** — runs in the server process; `<style-guide>` text dropped, `</scripture>` leaks script into the JD | `jd-parse.mjs:297`, `:100-124`; also `auto-pipeline.mjs:205-208` (same shapes) | `tests/jd-text-linear-tag-strip.test.mjs`, `tests/jd-parse-markup.test.mjs` |
| 10 | #7200 close day joined across URL shapes of one posting | **Low-medium** — #/pipeline close-date chip missing and "Apply next" can name a closed posting | `posting-close.mjs:163-194`; needs `postingUrlRelation` (coordinate with the `url-key.mjs` owner) | `tests/posting-close.test.mjs` (3 new cases) |
| 11 | #7808 spelled-out years line is a bar | **Low-medium** — `years_min` does not apply, years badge absent | `jd-years.mjs:220`, `:221`, `:229` | `tests/jd-years.test.mjs` (+5) |
| 12 | #7862 a capture date's year is not a report number | **Low** — posting-guard can read another company's dated capture | `routes/runners.mjs:153-156` | `tests/jd-capture.test.mjs` |
| 13 | #7639 retry a contended rename | **Low** — Windows installs only | `file-lock.mjs:96` | `tests/rename-contention.test.mjs` |
| 14 | Optional: #7711 redact the key from a gateway error (`openai.mjs:112`); `` ` `` `<` `>` in the URL cell; #7099 per-source funnel | low | see the per-file sections | — |

Not in this table because it depends on another slice: #7264 generic `Remote` allow token (needs
`sources/_country.mjs` `homeCountryCodes` / `namesPlaceOutsideHome`, plus the USPS table web-ui has declined).

## 26. Explicit no-ports with reasons (for the CHANGELOG Notes)

**`scan.mjs` — mirror half (`en-scanner.mjs` / `ru-scanner.mjs`)**
- #7138, #7301, #7442, #7443 — requisition and company+role dedupe: web-ui dedupes on the canonical URL only
  (`location-filter.mjs:365`) and has no `company_aliases` reader.
- #7413, #7837 (scan.mjs half) — `visa_filter`: web-ui's scanner has no `visa_filter` reader (pre-existing un-mirrored
  feature, `sources/startup-jobs.mjs:45`).
- #7764 — city read from a `myworkdaysite.com` job path: web-ui's `buildLocationFilter(location)` takes no URL hint.
- #7264 — generic `Remote` allow token: deferred, depends on `sources/_country.mjs` helpers web-ui lacks and on the
  USPS state table that `location-filter.mjs:284-287` records as a no-port.
- #7702 — capital `X` checkbox row: already matched (`en-scanner.mjs:360` is case-insensitive, `:483` accepts `X`).
- #7748, #7547, #7449 — CLI summary count and CLI flag validation: no flags in the in-process scanner; the relay
  passes only `--dry-run` / `--company`.
- 5752d084 — `hardened-chromium` in `verifyOffers`: the mirror has no `--verify` path.
- (g) quarantine, cooldown, truncation warnings, listingIdentity dedupe: no logic change in range; listingIdentity
  dedupe is not mirrored (pre-existing). RU scanner: retry-after-sweep and partial status stay documented no-ports
  (`ru-scanner.mjs:256-261`).
- `partialRepeatHints` (#7051): needs the parent's cross-run partial streaks; web-ui keeps none.
- `employment_type` history cell (#6967): web-ui writes its own 7-cell row.
- (e) per-source funnel table (#7099): CLI stdout; optional product call.

**`scan.mjs` — relay half (`GET /api/stream/scan-parent`)**: no change; web-ui parses none of the new receipt fields.

**Relayed, arrive with the deployed parent (no change, no contract adjustment)**: `jd-skill-gap.mjs` (#7813,
#7486, #7674; `--json` output unchanged); `lib/cv-markdown.mjs` + `lib/cv-section-aliases.mjs` (through
`jd-skill-gap`, `doctor`, `verify-cv-facts`, `generate-pdf`); `lib/eval-evidence.mjs` #7700 (through `gemini-eval`);
`lib/status-hooks.mjs` #6831, #7267 (through `set-status`, `dedup-tracker`); `lib/linkedin-url.mjs` #7203 (through
`check-liveness`); `lib/pdf-server.mjs` #7762; `lib/lock-path.mjs` #7372; `lib/posting-facts.mjs` #7733, #7859;
`lib/upload-name.mjs` #7417 (opt-in `--upload-copy` / `--upload-role`, not passed); `lib/output-names.mjs` #7001 (a
caller-given output path still wins); browser / egress family (6 paths; Playwright is forbidden in web-ui).

**Unused by web-ui**: `keyword-match.mjs` (no keyword-coverage feature); `lib/ats-board-url.mjs` (employers-registry
rules; web-ui's `discover-ats.mjs` is a deliberate 3-vendor port); `lib/invite-evidence.mjs` (no reply-watch feature;
unrelated to trust / liveness); `lib/inbox-rank.mjs`, `lib/inbox-skip.mjs` (Go dashboard / parent `web/`);
`lib/endpoint-headers.mjs` (`buildTokenLimit` rule already in `openai.mjs:94-97`); `openai-eval.mjs` (web-ui runs
OpenAI-compatible modes in-process); `lib/gemini-node-floor.mjs` (deleted dead code); `lib/mjs-files.mjs`,
`lib/walk-tree.mjs`, `lib/mode-sets.mjs`, `lib/js-lexer.mjs`, `lib/update-manifest.mjs` (repo tooling);
`scripts/export-ats-text.mjs` (no ATS text export in web-ui); `lib/role-change-compare.mjs`, `lib/scan-exit.mjs`,
`lib/linkedin-import.mjs` (their scripts are not relayed).

**Already there / by design**: `lib/scan-history-columns.mjs` (new cell appended last); #7636 `title` on a fetched JD
(web-ui puts the title in the text header); web-ui's score reader already accepts an `N/5` cell
(`eval-validate.mjs:364-381`); the (d) prescore gate (#7813) is a new parent feature behind
`pipeline.prescore.enabled`, not a fix — adopting it in web-ui's auto-pipeline is a product decision.

## 27. Could not verify

- Whether the parent uses an entry's `title_filter.seniority_boost` for anything beyond accepting the key.
- Which marker web-ui's auto-pipeline expects for a closed posting (`rejected` vs a liveness verdict) — needed before porting #7737.
- Post-deploy behaviour of the egress proxy / `egress-pin` on the server for the relayed browser paths (not run).
- Whether `followup-seed.mjs`'s direct CLI path applies #7267's authored-notes rule (other slice).
- Exact parent test file names for #7486 / #7674 (cv checks) and #6831 / #7267 (set-status) — not looked up.
