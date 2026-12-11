# Upstream sync scope — MODIFIED providers, slice 0 (`_country` … `google`)

Status: COMPLETE — all 29 entries of the slice file are classified (28 real providers/helpers plus the `bambooohr` typo, and the `bamboohr` addendum that belongs to it).
Range: `eaa74c4b..upstream/main` (= `e1987a97`, 703 commits). Method: read-only `git log/diff/show`, `rg`, file reads, tiny `node -e` one-liners. No tests were run, no file in either repo was touched.

## 0. Facts the coordinator needs first

1. **List-file typo: `bambooohr` (triple o) does not exist.** `mod-slice-0` line 11 is `bambooohr`. There is no `providers/bambooohr.mjs` in the parent (working tree, `upstream/main` tree or any history) and no `web-ui/server/lib/sources/bambooohr.mjs`. `providers-changed.txt:25` reads `M providers/bamboohr.mjs` (double o) and `webui-sources.txt` has `bamboohr`. **The real `bamboohr` is in none of the three slices** (slice-1 starts at `greenhouse`, slice-2 at `recruitee`), so it would have been silently dropped. I classified `bamboohr` here as a clearly-labelled addendum (section 11b).
2. **Truncation marking is a real web-ui concern.** web-ui has `server/lib/board-truncation.mjs` (`markTruncated(jobs, reason, counts)` sets `jobs.truncated = { …counts, reason }`) and `en-scanner.mjs:813-825` turns it into `partialSources` + the "board(s) only PARTLY read" stderr line. So every upstream "mark the board partial" PR is a PORT for any mirror that returns untagged partials.
3. **web-ui has no production probe path.** `en-scanner.mjs:762-764` calls fetchers with `{fetchImpl, signal, company, titleWanted, dedupIncludeLanguage}` — no `maxPages`. Some mirrors honour `opts.maxPages` (occ, mycareersfuture, taleo, tes, amazon, adp-workforcenow, getro …) but only tests pass it. Hunks whose only subject is `ctx.maxPages` / verify-portals probes are therefore NO-PORT.
4. **`markKeywordScope` / `jobs.queryScope` has no web-ui consumer.** In the parent it is read only by `scan.mjs:5795-5796, 6592-6595, 6682` (the "read through keyword queries only" summary line and the `query_scoped` JSON field). web-ui has no `queryScope` anywhere and no `markKeywordScope` helper → NO-PORT (#7721, #7635).
5. **#7384 (linear tag strip) is cross-cutting and un-ported in web-ui.** `/<[^>]*>/g` and `/<[^>]+>/g` are quadratic on text with many unclosed `<` (each opener rescans to the end of input). Measured here with a one-liner: 20,000 unclosed `<` → old form 1089 ms, linear form 0.21 ms, identical output. The parent now uses `/<[^>]*(>?)/g, (tag, close) => (close ? ' ' : tag)` (and `/<([^>]*)(>?)/g, (tag, body, close) => (close && body ? ' ' : tag)` for the `+` form) and guards it with the new `tests/providers/linear-tag-strip.test.mjs`. **web-ui still has the quadratic shape in 38 files / 41 code occurrences** (43 raw hits in 39 files by `rg "/<\[\^>\][\*+]>/" web-ui/server --glob '*.mjs'`; two hits are comments only — `sources/telegram.mjs:99`, `sources/jobbankca.mjs:297` — and the parent's guard blanks comments): 32 source mirrors plus `jd-parse.mjs:297`, `jd-years.mjs:183`, `cv-voice.mjs:117`, `routes/pipeline.mjs:189`, `routes/auto-pipeline.mjs:145,208`, `routes/cv-studio.mjs:287`. In this slice: applitrack, avature, beesite, builtin, csod, dassault, deutschebahn, factorial (computrabajo's mirror has no such regex). The other 24 source mirrors belong to other slices — flagging for the coordinator.
6. **web-ui's row contract has no `employmentType`, `department`, `team`, `locations[]` or `country` fields** (the scanner reads `location`, `isRemote`, `workplaceType`, `salary`, `date`, `description ?? snippet`). Parent Job fields of those names have no web-ui consumer → NO-PORT.
7. **web-ui's shared `_salary-text.mjs` has no production importer** (only `tests/sources-salary-text.test.mjs`). `applicantpro.mjs` has its own numeric parser; `zoho-recruit.mjs:331-490` inlines a private copy. Its PORT items are mirror parity with zero live impact today.
8. **PR number anomaly:** commit `a571a45b` carries `(#2466)` — a 4-digit number among 7xxx ones. Quoted as written in the commit subject.

## 1. Summary table

| slug | #changes | PORT | ALREADY | NO-PORT | ADAPTER | gist |
|---|---|---|---|---|---|---|
| `_country` | 5 | 2 | 0 | 3 | 0 | Add 10 country aliases (feeds `isCountryKeyword`); `isAssignedCountryCode` export; rest is workplace policy web-ui lacks |
| `_salary-text` | 6 | 5 | 0 | 1 | 0 | Whole parser modernised (#2466, #7680); mirror is byte-identical to the OLD parent; but no production importer |
| `a16z-speedrun-talent` | 7 | 5 | 1 | 1 | 0 | page-cap mark, `workplace_type`, pay-band salary, opt-in filters and detail reads |
| `adp-workforcenow` | 2 | 2 | 0 | 0 | 0 | Hourly guard before pay grade; number regex no longer reads a lone comma as 0 |
| `alibaba` | 5 | 2 | 1 | 2 | 0 | Mark fetch-error and page-cap partials; keyword-scope and probe parts do not apply |
| `amazon` | 2 | 0 | 1 | 1 | 0 | Non-board throw already covered by `_shape`; keyword scope is summary-only |
| `applitrack` | 1 | 1 | 0 | 0 | 0 | Linear tag strip (#7384) |
| `arbeitsagentur` | 1 | 1 | 0 | 0 | 0 | Mark board partial when a keyword / remote pass fails |
| `ashby` | 5 | 0 | 1 | 4 | 0 | workplaceType already read; salary period/locations/employmentType/department have no web-ui field |
| `avature` | 10 | 8 | 0 | 1 | 1 | JobOpenings list path (adapter-equivalent), div rows, listing-page check, partial marks, posting id, linear strip |
| `bambooohr` | 0 | – | – | – | – | **Typo in list file; no such provider. See `bamboohr`** |
| `bamboohr` (addendum) | 2 | 1 | 1 | 0 | 0 | Non-board throw already covered; remote opening keeps its place (`atsLocation`, `locationType`) |
| `beesite` | 1 | 1 | 0 | 0 | 0 | Linear tag strip (#7384) |
| `breezy` | 2 | 1 | 1 | 0 | 0 | Hybrid position read as Hybrid, not Remote |
| `builtin` | 2 | 1 | 0 | 1 | 0 | Linear tag strip; probe hunk does not apply |
| `comeet` | 1 | 0 | 1 | 0 | 0 | Non-board throw already covered |
| `computrabajo` | 5 | 2 | 1 | 2 | 0 | Tag every short walk (page-cap / fetch-error / challenge); full page landing on max_jobs is a cap; `boundedPositiveInt` and strip refactor do not map |
| `consider` | 5 | 5 | 0 | 0 | 0 | Mark fetch-error and page-cap partials; hybrid flag; yearly salary; opt-in posted-since window |
| `cryptocurrencyjobs` | 2 | 2 | 0 | 0 | 0 | Location (and remote flags) read from the teaser clause instead of "everything is remote" — a tightening |
| `csod` | 1 | 1 | 0 | 0 | 0 | Linear tag strip (#7384) |
| `dassault` | 1 | 1 | 0 | 0 | 0 | Linear tag strip (#7384) |
| `deutschebahn` | 3 | 2 | 0 | 1 | 0 | Mark each warned stop (fetch-error / empty page inside total / page-cap); linear strip; probe hunk does not apply |
| `dover` | 3 | 1 | 0 | 1 | 1 | Second URL form `app.dover.com/jobs/<slug>` (adapter + slug lookup at fetch time); probe hunk does not apply |
| `eightfold` | 4 | 3 | 0 | 1 | 0 | Serialize all Eightfold tenants (vendor rate limit); page-cap marks with and without `count`; probe hunk does not apply |
| `factorial` | 1 | 1 | 0 | 0 | 0 | Linear tag strip (#7384) |
| `feishu-jobs` | 5 | 2 | 1 | 2 | 0 | Mark fetch-error and page-cap partials; missing-count walk already tolerated; keyword scope and probe do not apply |
| `germantechjobs` | 4 | 3 | 0 | 0 | 1 | Host pin widened to the 4-board family; adapter must honour a family `feed_url`; per-board link trust; `£`/`CHF` salary bracket |
| `getro` | 3 | 2 | 1 | 0 | 0 | Mark fetch-error and page-cap partials; `work_mode` handling already equivalent |
| `glints` | 2 | 2 | 0 | 0 | 0 | Mark the board partial on a later-page failure or an unknown-shape page |
| `google` | 11 | 8 | 1 | 2 | 0 | Opt-in `full_board` walk; looser anchor regex; link-count novelty; `unparsable-page` / `unread-postings` marks; keyword scope and `locations` do not apply |

**Totals (computed from this table): 30 rows, 102 logical changes — PORT 65 · ALREADY 11 · NO-PORT 23 · ADAPTER 3.** Of the 65 PORT: 21 add a truncation mark (a16z 1, alibaba 2, arbeitsagentur 1, avature 2, computrabajo 2, consider 2, deutschebahn 1, eightfold 2, feishu-jobs 2, getro 2, glints 2, google 2), 8 are the #7384 linear tag strip, 4 are opt-in features (a16z filters and detail reads, consider posted-since, google full_board), 5 are the dormant `_salary-text` parser (no production importer), 1 is conditional (`isAssignedCountryCode`); the remaining 26 are always-on field, parser or adapter fixes (google 5, avature 5, germantechjobs 3, a16z 2, adp-workforcenow 2, cryptocurrencyjobs 2, consider 2, `_country` 1, bamboohr 1, breezy 1, dover 1, eightfold 1).

## 2. Per-slug sections

### 2.1 `_country` — 4 commits: #7264 (8dd9cbb1), #7384 (a4c62eb4), #7532 (c3bafbe8), #7745 (b0365b59)

web-ui mirror: `web-ui/server/lib/sources/_country.mjs` (144 lines) = `countryName`, `countryNameFromIso`, `ALPHA3_TO_ALPHA2`, `isCountryKeyword`. Its header (lines 10-17) documents the prose matcher `countries()` and the workplace-policy gate as a deliberate no-port. Consumers: `location-filter.mjs:27,320` (`isCountryKeyword`), `sources/gem.mjs:31,194` (`countryNameFromIso`).

| # | PR | Class | Change → what to do |
|---|---|---|---|
| C1 | #7532 | **PORT** | Ten `COUNTRY_ALIASES` added upstream: `['TR','turkey'], ['CZ','czech republic'], ['CI','ivory coast'], ['AE','uae'], ['HK','hong kong'], ['MO','macau'], ['MO','macao'], ['PS','palestine'], ['MM','myanmar'], ['MM','burma']` (CLDR says "Türkiye"/"Czechia"/…). web-ui `COUNTRY_ALIASES` (`_country.mjs:120-124`) has only the original 9. `isCountryKeyword` (lines 140-144) uses that table, and `location-filter.mjs:319-320` requires `[...alwaysAllowKeywords, ...allowKeywords].every(isCountryKeyword)` for `countryOnlyAllow` → an entry with `allow: [Turkey]` (or `Hong Kong`, `UAE`, `Czech Republic`, `Ivory Coast`, `Macau`, `Palestine`, `Myanmar`, `Burma`) never gets the worldwide-label fallback (`location-filter.mjs:340`) in web-ui. **Fix:** add the ten pairs to the array at `_country.mjs:120-124` (keep `fold(name)` mapping). |
| C2 | #7745 | **PORT (conditional)** | New export `isAssignedCountryCode(code)` = `COUNTRY_KEYWORD_CODES.has(code)`; rejects aggregates such as EU/UN. Only consumer upstream is `providers/weworkremotely.mjs:96` (Job.country from the country flag). web-ui has `COUNTRY_KEYWORD_CODES` at `_country.mjs:130` but no such export. **Fix:** 3-line export after line 130. Needed only if the weworkremotely #7745 port (slice-2) goes ahead; harmless otherwise. |
| C3 | #7264 | NO-PORT | `homeCountryCodes()`, `namesPlaceOutsideHome()`, `PLACE_ALIASES`, `AMBIGUOUS_CITIES`, `REGION_LABEL`, `US_MARKER` … — the "generic Remote allow token no longer admits a place outside the home country" gate. Consumed upstream only by `scan.mjs:841-843`. web-ui has no workplace-policy machinery (documented `_country.mjs:10-17`). |
| C4 | #7532 | NO-PORT | `REMOTE` regex gains `home[ -]?based` ("Home based - Worldwide" on Greenhouse boards). Part of `buildWorkplacePolicy`, not mirrored. |
| C5 | #7384 | NO-PORT (here) | `plain()` tag strip made linear. That function belongs to the unmirrored workplace policy. |

Parent tests: the aliases are pinned upstream only through `tests/workplace-policy.test.mjs` (+20: "TR policy: everyday English country names restrict like CLDR names…", "home based is remote; office based stays onsite") — a policy test web-ui does not mirror. `tests/location-filter-worldwide.test.mjs` (the one test that imports `isCountryKeyword`) did NOT change in the range, so upstream has no direct `isCountryKeyword('Turkey')` case. For web-ui add the cases to the existing `tests/sources-country.test.mjs` (and a `countryOnlyAllow` case in `tests/location-filter.test.mjs`). Verified: web-ui's `location-filter.mjs:373-378` only reads `location_filter.workplace_policy` to infer a dedup-key switch ("no in-repo consumer reads this switch yet"); it builds and applies no policy, so #7264's tightening has nothing to tighten in web-ui.

### 2.2 `_salary-text` — 2 commits: #2466 (a571a45b), #7680 (da6105bf)

web-ui mirror: `web-ui/server/lib/sources/_salary-text.mjs` (243 lines) is the pre-sync parent text unchanged. **No production importer** (see fact 7). Parent test files: `tests/salary-text-parse.test.mjs` (+76), `tests/salary-text-currency-codes.test.mjs` (new, +65).

| # | PR | Class | Change → what to do |
|---|---|---|---|
| C1 | #2466 | **PORT (dormant)** | `const ISO_4217_CODES = new Set(Intl.supportedValuesOf('currency'))` + `export function isCurrencyCode(token)`. Node here: v22.21.1, `Intl.supportedValuesOf` present, 162 currencies. Add after `canonicalizeSeparators` (line 47). |
| C2 | #2466 | **PORT (dormant)** | `parseAmount` (web-ui lines 136-186): (a) decide the period on the WHOLE string before cutting anything — `const period = compensationPeriod(s); if (period && period !== 'annual') return null;` ("Monthly salary: 5,000 USD" must not read as annual); (b) strip a leading label = text up to the last `:` that precedes the first digit; (c) `s = s.split('•')[0]`; (d) a bracketed magnitude `(in thousands)`/`(K)`/`(millions)`/`(mm)`/`(mn)` sets `scale` 1000 / 1,000,000 and is removed; (e) a trailing digit-less parenthetical note is removed; (f) `toNum` returns null when `kFlag && scale !== 1` and otherwise multiplies by `scale`. |
| C3 | #2466 | **PORT (dormant)** | Trailing 3-letter token is stripped only when it is a real currency code (or RMB) — "100k tax" → null (was 100,000). Web-ui line 166. |
| C4 | #2466 | **PORT (dormant)** | `compensationPeriod` recognises `weekly` (`/week`, `per week`, `weekly`) and `daily` (`/day`, `per day`, `daily`); return type widened. Web-ui lines 194-205. |
| C5 | #7680 | **PORT (dormant)** | `canonicalCurrencyCode(token)` (RMB → CNY, else ISO code or null) used in: `parseChineseAmount` (only real codes stripped from the number, line 105), leading `kr`/code strip (line 155), trailing token (line 166), `compensationCurrency` (line 222: non-ISO uppercase words such as "OTE" no longer count as a code), `parseAnnualCompensation` (line 242). |
| C6 | #2466 | NO-PORT | `salary-gap.mjs` `reportToObservation` currency guess. web-ui has no salary-gap module (`ls web-ui/server/lib | grep -i salary` → only the sources helper). |

Tightening to note (intended upstream): "100k tax"-style strings and non-ISO 3-letter labels now fail closed instead of producing a figure.

### 2.3 `a16z-speedrun-talent` — 4 commits: #7133 (916bc4bf), #7283 (f2872858), #7661 (1b3fa563), #7699 (a74a8c57)

web-ui mirror: `web-ui/server/lib/sources/a16z-speedrun-talent.mjs` (327 lines); adapter `portals/adapters/a16z-speedrun-talent.mjs` (matches `provider: a16z-speedrun-talent`, endpoint `FEED_URL`). Parent test: `tests/providers/a16z-speedrun-talent.test.mjs` (+233).

| # | PR | Class | Change → what to do |
|---|---|---|---|
| C1 | #7133 | **PORT** | `markTruncated(out, 'page-cap', { fetched: out.length })` when `max_pages` cuts the feed. web-ui `fetchSpeedrunTalent` warns (lines 316-323) but never marks, so the board is reported as whole. **Fix:** import `markTruncated` from `../board-truncation.mjs`; set a `capCut` flag in the `if` at line 318; and mark the RETURNED array — note line 326 `return jobs.slice(0, MAX_RESULTS)` creates a new array, so a tag on `jobs` would be lost. |
| C2 | #7133 | ALREADY | `console.error("⚠️ a16z-speedrun-talent: … truncated at max_pages=…")` — web-ui lines 316-323 (same text). |
| C3 | #7283 | NO-PORT | Health probe: `probing = ctx.maxPages`, `pagesToFetch`, `!probing &&` on the warning. web-ui mirror has no probe parameter (`opts` = fetchImpl/signal/company/pageDelayMs). |
| C4 | #7661 | **PORT** | `workplaceType` from the feed's `workplace_type` ("Remote", "Hybrid", "OnSite", "Onsite" or null) via `workplaceField()`; `remote` boolean no longer decides. web-ui `normalizeSpeedrunJob` (lines 173-191) uses only `j.remote === true` and emits `workplaceType: isRemote ? 'Remote' : 'Onsite'` → every hybrid role is shown as Remote or Onsite. **Fix:** read `j.workplace_type` (case-insensitive; `onsite`/`on-site` → Onsite); fall back to the `remote` boolean; set `isRemote = workplaceType === 'Remote'`. web-ui has no `_workplace-type.mjs` helper — inline a 4-line normaliser or add the helper. (Parent omits the field when null; web-ui convention always sets one — keep web-ui's.) |
| C5 | #7699 | **PORT (opt-in feature)** | New entry block `a16z_speedrun_talent: { filters: {…} }` passed through to the feed query on every page (list / flag / int / enum filters, `loc` city names, `metro` ≤ 5, `company` key; unknown name or bad value throws BEFORE any request). web-ui `fetchSpeedrunTalent` builds the page URL in `pageUrl` (lines 226-232) with only `page`, `source`, `q`. web-ui threads the whole entry as `opts.company`, so the block is reachable. Only matters for an entry that sets it. |
| C6 | #7699 | **PORT (opt-in feature)** | `fetchDetails: true` / `detailLimit` (default 25, max 100): read `/api/v1/jobs/<id>` five at a time with a 250 ms pause; `description_text` → description, and for an `external` https apply url not on the feed host, that url REPLACES the job url (`applyUrlOf`). A failed detail keeps the listed job. Map `description_text` to web-ui `snippet` (and `description`). web-ui has `delay` (http-json.mjs) and `_safe-url.mjs`. |
| C7 | #7699 | **PORT** | New `salaryOf(j)`: an ANNUAL pay band (`comp_period` is "year" or null) from `comp_min` / `comp_max` / `comp_currency` (upper-cased 3 letters). Always on upstream. web-ui emits `salary: ''` (line 183). **Fix:** render a display string in web-ui's convention (e.g. `"90000 - 120000 EUR"`, cf. `adp-workforcenow.mjs:258 formatSalary`). |

Parent cases to port: "marks the board page-cap when max_pages truncates the feed", "leaves a sweep that exactly covers total_pages unmarked", "sets workplaceType from workplace_type", "leaves workplaceType unset for a null, absent or unknown workplace_type", "passes documented filters to the feed query", "sends only page and source when the entry has no filters", "throws on an unknown filter, an invalid value or a filters that is not a map, before any request", "reads no job detail unless fetchDetails is true", "reads at most detailLimit details", "reads details five at a time", "pauses between detail batches, not before the first", "sets url to the employer apply url and description to description_text", "keeps a job as listed and warns once when its detail fails", "caps detailLimit at 100", "sets no salary for a non-annual band, no numbers, zero, text, non-finite or negative bounds", "carries the feed comp band through as salary". Adapter: no change.

### 2.4 `adp-workforcenow` — 2 commits: #7032 (a6f64d87), #7069 (1eef6f4c)

web-ui mirror: `web-ui/server/lib/sources/adp-workforcenow.mjs` (`extractSalary` lines 221-252, `formatSalary` 258-265). Parent test: `tests/providers/adp-workforcenow.test.mjs` (+17).

| # | PR | Class | Change → what to do |
|---|---|---|---|
| C1 | #7069 | **PORT** | The hourly guard moves to the TOP of `extractSalary`: read the `SalaryRange` string custom field first; if it matches `/\bhour(?:ly)?\b\|\bper\s+hour\b/i` return null BEFORE the `payGradeRange` branch. web-ui has the guard only inside the free-text branch (line 238), so a pay grade `{min:0,max:21}` with text " Up to 21 (USD) Hourly" renders "0 - 21 USD" as an annual salary. **Fix:** hoist lines 235 + 238 above line 222. |
| C2 | #7032 | **PORT** | Number regex `[\d,]+(?:\.\d+)?` → `\d[\d,]*(?:\.\d+)?` (web-ui line 239). Verified here: old form on "Competitive, DOE" → `[0]` → `{min:0,max:0}`; on "$50,000.00 - $70,000.00, annually" → `[50000, 70000, 0]` → `min: 0` (the trailing comma reads as a zero bound). New form → `[]` and `[50000, 70000]`. |

Parent cases to port: "extractSalary() reads no figure from a comma between words", "extractSalary() reads no annual salary from an hourly payGradeRange". Adapter: no change.

### 2.5 `alibaba` — 3 commits: #7040 (b95543ee), #7129 (484b322a), #7721 (512dab33)

web-ui mirror: `web-ui/server/lib/sources/alibaba.mjs` (`parseAlibabaResponse` 116-161, `fetchAlibaba` 170-236). Structurally behind the parent: the parent already had a page-cap warning and probe variables at `eaa74c4b` (`providers/alibaba.mjs:131-134,185-186`); the mirror has neither. Parent test: `tests/providers/alibaba.test.mjs` (+86).

| # | PR | Class | Change → what to do |
|---|---|---|---|
| C1 | #7040 | **PORT** | A later request that fails (HTTP, or in-band `success:false`) returns `markTruncated(jobs, 'fetch-error', { fetched })`. web-ui line 221 returns `[...seen.values()]` untagged → the scanner presents a cut board as whole. |
| C2 | #7129 | **PORT** | Page-cap marking: `partialReason ??= 'page-cap'` when `page === maxPages && rawCount >= PAGE_SIZE`, and `markTruncated(result, 'page-cap', { fetched })` at the end; warning text drops " of N" when no total. Requires `parseAlibabaResponse` to return `rawCount: list.length` (web-ui line 160). The mirror has no cap detection at all. |
| C3 | #7129 | ALREADY (structurally different) | Upstream: a missing `totalCount` used to end the walk after page 1; now `total > 0 ? page * PAGE_SIZE >= total : rawCount < PAGE_SIZE`. In web-ui a missing `totalCount` cannot occur silently — `parseAlibabaResponse` throws (`requireContainer(json, 'Alibaba search response', 'content.totalCount')`, lines 121-122): page 1 → dead board; a later page → partials kept (via C1 once ported). Only the `rawCount >= PAGE_SIZE` half of the cap condition is needed. |
| C4 | #7129 | NO-PORT | `probeMaxPages > entryMaxPages` ("stay quiet when the cap is the probe's"). No probe path in this mirror. |
| C5 | #7721 | NO-PORT | `markKeywordScope(result, 'keywords', keywords)` → `jobs.queryScope`. Scan-summary only; no web-ui consumer (fact 4). |

Parent cases to port: "marks the board partial when a later request fails", "marks the board partial when a later request answers success:false", "leaves the board unmarked when every request answers", "marks the board page-cap when max_pages truncates it", "treats a short page at max_pages as the end of the board: no warning, no mark", "marks a full page cut by max_pages page-cap when the source sends no totalCount". Adapter: no change.

### 2.6 `amazon` — 2 commits: #7048 (4e274c20), #7635 (64a97a44)

web-ui mirror: `web-ui/server/lib/sources/amazon.mjs` (`fetchAmazon` 146-213). Parent test: `tests/providers/amazon.test.mjs` (+27).

| # | PR | Class | Change → what to do |
|---|---|---|---|
| C1 | #7048 | ALREADY (intent-level) | Upstream throws when `jobs` is not an array, naming an in-band `error` string. web-ui `fetchAmazon` lines 176-177: `requireContainer(json, 'Amazon search', 'jobs')` + `requireArray(json.jobs, …)` (`_shape.mjs`: `null` counts as absent) → page 0 throws; a later page keeps partials and is marked `fetch-error` (lines 178-184, 209-210); `jobs: []` still reads as an empty board. Only the diagnostic differs: parent quotes the in-band error ("Result limit cannot be greater than 100…"), web-ui's `_shape` message lists keys. Optional polish: include `json.error` in the message. No change to fetched/parsed output. |
| C2 | #7635 | NO-PORT | `jobs.queryScope = { config: 'amazon.base_query', queries: [keyword] }`. Scan-summary only (fact 4). |

Adapter: no change (the diff touches only `fetch`).

### 2.7 `applitrack` — 1 commit: #7384 (a4c62eb4)

| # | PR | Class | Change → what to do |
|---|---|---|---|
| C1 | #7384 | **PORT** | web-ui `applitrack.mjs:149` `String(s).replace(/<[^>]+>/g, ' ')` → `/<([^>]*)(>?)/g, (tag, body, close) => (close && body ? ' ' : tag)`. |

Parent test: `tests/providers/linear-tag-strip.test.mjs` (new in range) — its first case scans every provider file for `/<[^>][*+]>/`; the web-ui equivalent should scan `server/lib/sources`.

### 2.8 `arbeitsagentur` — 1 commit: #6984 (42ad0f16)

| # | PR | Class | Change → what to do |
|---|---|---|---|
| C1 | #6984 | **PORT** | When any keyword request or the remote pass (Pass B) fails but another answers, the parent now returns `markTruncated(jobs, 'fetch-error', { fetched })` next to its `console.warn`. web-ui `fetchArbeitsagentur` (lines 305-309) returns `[...byRef.values()].map(...)` with neither the warn nor the mark. **Fix:** build `jobs` first, then `if (errors.length) markTruncated(jobs, 'fetch-error', { fetched: jobs.length })`. |

Parent cases to port: "marks the board partial (fetch-error) when one keyword fails and another answers", "leaves a board unmarked when every keyword answers", "marks the board partial when the remote pass (Pass B) fails". Adapter: no change.

### 2.9 `ashby` — 5 commits: #6992 (f9cecc21), #7008 (3bb9fde1), #7017 (e973825b), #6967 (3cacc0a8), #7611 (c2a80684)

web-ui mirror: `web-ui/server/lib/sources/ashby.mjs` (396 lines). Structurally different from the parent: no `parseCompensation()` — salary is Ashby's own `compensationTierSummary` / joined `summaryComponents` string (`normalize`, lines 364-372). Parent test: `tests/providers/ashby.test.mjs` (+126).

| # | PR | Class | Change → what to do |
|---|---|---|---|
| C1 | #7008 | ALREADY | `workplaceField(j.workplaceType)` on both paths. web-ui: `normalize` lines 357-362 (`workplaceType` wins over `isRemote`), embed path lines 271-272 and 289, `formatLocation` 351-353 appends "Remote". |
| C2 | #6992 | NO-PORT | `parseCompensation` gains `period` ('hour'/'day'/'week'/'month'/'year' only for base units) and `posted` bounds. web-ui has no structured Ashby salary to attach them to (pre-existing divergence, outside this range). |
| C3 | #7017 | NO-PORT | New `resolvePlaces(j)` → `Job.locations` (deduped `location` + `secondaryLocations[].location`, work-model-only labels dropped). web-ui rows carry no `locations` field and nothing reads one (fact 6). (`Job.country` half of the PR is Lever/Greenhouse only.) |
| C4 | #6967 | NO-PORT | `employmentTypeField(j.employmentType)` ("FullTime" | "PartTime" | "Intern" | "Contract" | "Temporary") on API and embed paths. No `employmentType` row field or filter in web-ui. |
| C5 | #7611 | NO-PORT | `departmentTeamFields(j.department, j.team)`. No `department` / `team` row field in web-ui. |

Adapter: no change.

### 2.10 `avature` — 2 commits: #7339 (10b69201), #7384 (a4c62eb4)

web-ui mirror: `web-ui/server/lib/sources/avature.mjs` (302 lines); adapter `portals/adapters/avature.mjs` (50 lines; `tenantUrl` passes the entry's `api`/`careers_url` through unchanged, `buildEndpoint` = that URL). Parent test: `tests/providers/avature.test.mjs` (+215).

| # | PR | Class | Change → what to do |
|---|---|---|---|
| C1 | #7339 | **ADAPTER** | List-path detection: a per-country opening page (`/careers/JobOpeningsSpain`, optionally behind a locale prefix) is honoured as the list path, like `/SearchJobs`. Upstream: `/\/(?:SearchJobs\b\|JobOpenings[^/]*\/?$)/i`. web-ui's endpoint builder is `resolveSearch` (`avature.mjs:207-224`); its regex at line 211 (`/\/SearchJobs\b/i`) rewrites such an entry to `/careers/SearchJobs`, which tenants without SearchJobs do not serve → today that board reads as empty/broken. **Fix:** change the regex on line 211 to the upstream one. The adapter file itself needs no edit. |
| C2 | #7339 | **PORT** | `<div class="article article--result">` rows with no closing `</article>` (Enel opening pages): `CARD_START = /<(article\|div) class="(?:article )?article--(?:result\|jobs)\b[^"]*"/g`, `divCardEnd()` (nested-div count) and `splitCards()` replace `ARTICLE_PATTERN`; a div row ends at its own `</div>` so the last row does not swallow the page footer. web-ui: `ARTICLE_RE_SOURCE` (line 90), `countAvatureArticles` (99-105) and `parseAvature`'s loop (129-131) match `<article …>…</article>` only. |
| C3 | #7339 | **PORT** | `parseLocation` gains `block.match(/subtitle--location[^>]*>([\s\S]*?)<\/span>/i)` as the second matcher (after `list-item-location`). web-ui `parseLocation` lines 76-83 lacks it. |
| C4 | #7339 | **PORT** | `postingId(url)`: id from the path only (`/JobDetail/<slug>/<id>` or `/JobDetail/<id>`) or `?jobId=` from the query only, so an id inside another parameter (`returnUrl=/JobDetail/123`) is never taken. web-ui line 182 (`idM`) still uses the old regexes → wrong/duplicate ids feed the walk's `seen` set (lines 288-291) and the row id. |
| C5 | #7339 | **PORT** | `isListingPage(html)`: every real listing page (no-results pages included) carries the `list-controls` toolbar; a row-less page without it is a challenge / login / "Oops" page and THROWS (`notListingPage: true`) on every page. web-ui `fetchAvature` line 284 `if (raw === 0) break;` → a 200 challenge page reads as "no open roles". Needs comment + script/style stripping before the class-token test; web-ui has no shared `stripHtmlComments` / `replaceScriptStyleBlocks` (only local `visibleText` helpers in itviec/careerviet/senjob). |
| C6 | #7339 | **PORT** | Pages are read with `fetchTextWithRetry`; a still-failing TRANSIENT error (429/5xx/transport) on a page past the first keeps the pages collected, warns and returns `markTruncated(jobs, 'fetch-error', { fetched })`; page 0, a non-transient error (403), a non-listing page and a probe throw. web-ui uses plain `fetchText` (line 268) and keeps partials untagged (lines 275-279). web-ui already has `fetchTextWithRetry` (`http-json.mjs:717`) and `isTransientFetchError` (`fetch-error-kind.mjs:37`). |
| C7 | #7339 | **PORT** | `capped` + `markTruncated(jobs, 'page-cap', { fetched })` with advice text when the budget stops a full page (`page === maxPages - 1`); a short last page within budget is complete. web-ui loop (264-300) ends silently at `maxPages`. |
| C8 | #7339 | **PORT (minor)** | `max_pages` is floored to a whole number ≥ 1 (`Math.max(1, Math.floor(v))`). web-ui `resolveMaxPages` (238-242) requires `Number.isInteger` → `max_pages: 2.5` silently reads 50 pages (the default) instead of 2. |
| C9 | #7339 | NO-PORT | `probing = Number(ctx.maxPages) > 0`: never tolerate, never mark, never advise under a verify-portals probe. No probe path in this mirror (`opts` = fetchImpl/signal/company). |
| C10 | #7384 | **PORT** | `clean()` (web-ui line 59) `/<[^>]*>/g` → linear form. |

Parent cases to port (from the +215): "requests exactly the given JobOpenings path at offsets 0 and 6 with redirect:error (no rewrite to /careers/SearchJobs)", "walks a JobOpenings<Country> list page (8 jobs, row location kept)", "parseArticles() reads <div class="article article--result"> rows and their subtitle location", "div card ends at its own </div>…", "prefers list-item-location over an earlier subtitle--location", "reads the posting id from the path or from jobId, not from another query parameter", "throws a named error when the first page is a 200 challenge page, not []", "returns [] for a real no-results page", "does not count a list-controls class inside a script or a comment as the toolbar", "throws on a challenge page after several good pages", "throws on a non-transient 403 instead of returning a partial board", "retries a transient 503 on a listing page and loses nothing", "keeps the pages read and tags the board partial when a later page keeps failing", "marks page-cap and advises raising max_pages when the budget stops a full page", "leaves the board complete when its last page within max_pages is short", "rounds a fractional max_pages down to whole pages and still marks the cap".

Pre-existing divergence outside this range (for awareness): the parent's `offset_param` self-heal to the fallback key `offset` and `assertParsedSomething` already existed at `eaa74c4b`; neither is in the web-ui mirror.

### 2.11a `bambooohr` — 0 changes

Typo in the list file (fact 1). `git log eaa74c4b..upstream/main -- providers/bambooohr.mjs` is empty because the file has never existed. Nothing to classify.

### 2.11b `bamboohr` (addendum for the typo) — 2 commits: #6990 (0b239bee), #7629 (99973c39)

web-ui mirror: `web-ui/server/lib/sources/bamboohr.mjs` (214 lines; `parseBambooHRResponse` 116-156). No web-ui adapter for this slug. Parent test: `tests/providers/bamboohr.test.mjs` (+78).

| # | PR | Class | Change → what to do |
|---|---|---|---|
| C1 | #6990 | ALREADY | Non-board body throws. web-ui lines 117-118: `requireContainer(json, 'BambooHR careers list', 'result')` + `requireArray(json.result, …)`; `{ result: [] }` → empty board. |
| C2 | #7629 | **PORT** | New `locationOf(j)`: place = office `location.city/state`, else when the office is empty the hire's place in `atsLocation` (`city`, `state` or `province`, `country`); remote = `Boolean(j.isRemote) || String(j.locationType) === '1'` (live boards mark remote with `locationType: "1"` and leave `isRemote` null); "Remote" appended unless the place already says it. web-ui lines 128-132 read only `location` + `isRemote` → a remote opening gets `location: ''` and `workplaceType: 'Onsite'`, so `allow: [Remote]` drops it and a place-based filter cannot rescue it. **Fix:** add `locationOf`, use it at line 130, derive `isRemote` from it (line 132). |

Parent cases to port: "reads a remote opening (locationType "1") with its place from atsLocation", "reads atsLocation.province when atsLocation.state is empty", "keeps the office of an opening that is not remote", "keeps the office when atsLocation names another place", "gives a remote opening with no place the location "Remote"", "does not append Remote to a place that already says it".

### 2.12 `beesite` — 1 commit: #7384 (a4c62eb4)

| # | PR | Class | Change → what to do |
|---|---|---|---|
| C1 | #7384 | **PORT** | web-ui `beesite.mjs:119` (`PositionTitle` strip) → linear form. |

### 2.13 `breezy` — 2 commits: #6990 (0b239bee), #7838 (83062d76)

web-ui mirror: `web-ui/server/lib/sources/breezy.mjs` (`parseBreezyResponse` 62-118). Parent test: `tests/providers/breezy.test.mjs` (+89).

| # | PR | Class | Change → what to do |
|---|---|---|---|
| C1 | #6990 | ALREADY | web-ui line 66 `requireArray(json, 'Breezy positions')`. |
| C2 | #7838 | **PORT** | Live boards set `is_remote` on a HYBRID position too; the work model is `location.remote_details.value` ("remote", "remote-location", "hybrid"). Upstream: `workModel = loc.remote_details?.value === 'hybrid' ? 'Hybrid' : loc.is_remote ? 'Remote' : ''`, appended to the place unless it already contains that word. web-ui lines 81-90 and 100: `isRemote = !!loc.is_remote …`, `workplaceType: isRemote ? 'Remote' : 'Onsite'` → hybrid roles are labelled Remote (and pass `allow: [Remote]`). **Fix:** read `remote_details.value` (value, not label); hybrid → location gets "Hybrid", `isRemote: false`, `workplaceType: 'Hybrid'`. |

Parent cases to port: "says Hybrid, not Remote, for a hybrid position", "reads the work model from remote_details.value, not its label", "keeps Remote for a remote position, within a place or not", "keeps Remote for is_remote without remote_details", "does not append Hybrid to a place that already says it", "gives a hybrid position with no place the location "Hybrid"".

### 2.14 `builtin` — 2 commits: #7189 (70c2ed2d), #7384 (a4c62eb4)

web-ui mirror: `web-ui/server/lib/sources/builtin.mjs` (`stripTags` 187-189, `fetchBuiltin` 486-588). Parent test: `tests/providers/builtin.test.mjs` (+18).

| # | PR | Class | Change → what to do |
|---|---|---|---|
| C1 | #7384 | **PORT** | web-ui `builtin.mjs:188` `stripTags` → linear form. |
| C2 | #7189 | NO-PORT | Under a verify-portals probe (`ctx.maxPages`) a page rejection is rethrown instead of swallowed into `[]`. web-ui `fetchBuiltin` has no probe path (`opts` = fetchImpl/signal/company); it already rethrows a page-1 failure with nothing collected (line 537) and keeps partials afterwards. |

### 2.15 `comeet` — 1 commit: #6990 (0b239bee)

| # | PR | Class | Change → what to do |
|---|---|---|---|
| C1 | #6990 | ALREADY | web-ui `comeet.mjs:83` `requireArray(json, 'Comeet positions')`. |

### 2.16 `computrabajo` — 3 commits: #7041 (61ab33f2), #7384 (a4c62eb4), #7676 (ed9d4b8b)

web-ui mirror: `web-ui/server/lib/sources/computrabajo.mjs` (`fetchComputrabajo` 278-361). Its walk is close to the parent's with one deliberate web-ui difference (see C3). Parent test: `tests/providers/computrabajo.test.mjs` (+28/-? in range).

| # | PR | Class | Change → what to do |
|---|---|---|---|
| C1 | #7041 | **PORT** | Every walk that stops short is marked, with its reason: `markTruncated(jobs, stopReason === 'cap' ? 'page-cap' : stopReason, { fetched })` when `stopReason !== 'complete'`. web-ui tags only `'cap'`, with the legacy boolean `jobs.computrabajoTruncated = true` (line 358, read by the scanner as the vague reason `cap-or-fetch-error`); a later-page fetch failure (line 314, `'fetch-error'`) and a later-page anti-bot challenge (line 328, `'challenge'`) return UNtagged partials, so the board is presented as whole. **Fix:** after the `if (stopReason === 'cap') {…}` block (356-359) add `if (stopReason !== 'complete') markTruncated(jobs, stopReason === 'cap' ? 'page-cap' : stopReason, { fetched: jobs.length });` and import `markTruncated` from `../board-truncation.mjs` (the legacy tag may stay; the canonical one wins). |
| C2 | #7041 | **PORT (minor edge)** | "A full page that brought the walk to `max_jobs` is a cap stop even when its last cards repeat ids already seen (featured postings recur)". Upstream inserts, before the first `break` test: `if (stopReason === 'complete' && cards.length >= OBSERVED_PAGE_SIZE && jobs.length >= maxJobs) stopReason = 'cap';`. In web-ui the same hole exists only on the LAST allowed page: lines 349-352 set `'cap'` just when `page < maxPages`, so a full page at `page === maxPages` that lands exactly on `max_jobs` with trailing repeated cards leaves `'complete'` → untagged although the page cap bit. **Fix:** insert the upstream line (without `!probing`) before line 344. Do NOT otherwise rewrite 344-352: web-ui deliberately (and with its own test, "a walk landing exactly on max_jobs with pages remaining is a cap stop") treats landing on `max_jobs` before the last page as a cap even on a SHORT page, where the parent treats it as the natural end — the mirror is stricter there, a pre-existing web-ui decision outside this range. |
| C3 | #7384 | ALREADY (different implementation) | Upstream makes the local `clean()` linear. web-ui's `clean` (line 99) is `htmlToText(String(s ?? ''))` from `server/lib/html-to-text.mjs`, whose `HTML_TAG_RE` (line 24: `/<[a-zA-Z!?/](?:[^<>"']\|"[^"]*"\|'[^']*')*>/g`) keeps `<` out of the tag body and handles quoted attributes — not the quadratic shape (the repo-wide scan in fact 5 does not list it). |
| C4 | #7676 | NO-PORT | Pure refactor: the local `boundedPositiveInt()` moves to the shared `providers/_config-utils.mjs` (identical body). web-ui has no `_config-utils.mjs` (its shared files are `_country`, `_override`, `_safe-url`, `_salary-text`, `_shape`) and keeps an identical local copy at line 102. |
| C5 | #7041 | NO-PORT | `!probing` guards (`ctx.maxPages` probe stays unmarked). No probe parameter in this mirror (`opts` = fetchImpl/signal/company/delayMs/retries/retryDelayMs). |

Parent cases to port: `{ fetched: 15, reason: 'page-cap' }`, `{ fetched: 1, reason: 'challenge' }`, `{ fetched: 1, reason: 'fetch-error' }`, "a walk that reached a short page is complete, so unmarked", "a full page that reaches max_jobs is a cap stop even when its last cards repeat earlier ids". Adapter: no change.
### 2.17 `consider` — 3 commits: #7130 (bbc34447), #7661 (1b3fa563), #7698 (52edfdaf)

web-ui mirror: `web-ui/server/lib/sources/consider.mjs` (`normalizeConsiderJob` 212-252, `fetchConsider` 271-382). Parent test: `tests/providers/consider.test.mjs` (+82).

| # | PR | Class | Change → what to do |
|---|---|---|---|
| C1 | #7130 | **PORT** | A page past the first that still fails after its retries returns `markTruncated(rows, 'fetch-error', { fetched })`. web-ui lines 336-348 log and `break` with the rows untagged (page stays below `maxPages`, so the cap block does not fire either). **Fix:** set a flag in the `catch`, and after the loop `markTruncated(rows, 'fetch-error', { fetched: rows.length })`. |
| C2 | #7130 | **PORT** | `markTruncated(rows, 'page-cap', { fetched })` when `max_pages` ends the walk with a cursor left. web-ui has the matching warning (lines 374-380) but no mark. **Fix:** call `markTruncated` inside that `if`. (A read that ends exactly at `max_pages` must stay unmarked — the `break`s at line 367 already keep `page` below the ceiling.) |
| C3 | #7661 | **PORT** | `workplaceOf(job)`: `remote === true && hybrid !== true` → remote; `hybrid === true && remote !== true` → hybrid; both flags or neither → no type (a role with both can be done either way; neither can be onsite or an unflagged hybrid). web-ui `normalizeConsiderJob` lines 232-234 reads only `job.remote` (`true → 'Remote'`, `false → 'Onsite'`), so a hybrid role shows as **Onsite** and a both-flags role as Remote. **Fix:** read `job.hybrid` there and set `isRemote`/`workplaceType` accordingly. **This changes a pinned web-ui behaviour** — `tests/sources-consider.test.mjs:175` "derives workplaceType Onsite from remote:false" must be rewritten. `locationString` (line 176-183) is unchanged upstream (still `remote ? 'Remote' : ''`). |
| C4 | #7698 | **PORT** | `salaryOf(job)`: from `job.salary` only when `period.value === 'year'` (hourly/monthly are not converted), `currency.value` must be 3 letters, `minValue`/`maxValue` > 0, a one-sided range fills the other bound. Always on upstream. web-ui emits `salary: ''` (line 243) → render a display string (e.g. `"120000 - 150000 USD"`). |
| C5 | #7698 | **PORT (opt-in feature)** | New entry key `consider_posted_since` (ISO 8601 duration such as `"P7D"`, validated by `ISO_DURATION`; a bad value throws BEFORE any request; empty = not set), sent as `query.postedSince` on every page so a large board (Lightspeed ≈ 17,700 jobs) is read for the window instead of cut at `max_pages`. web-ui builds the body at line 324 (`query: { promoteFeatured: true }`) and already reads `company.consider_size` (line 280), so `company.consider_posted_since` is reachable. |

Parent cases to port: "marks the board partial when a later page fails after its retries", "marks the board page-cap when max_pages ends the walk with a cursor left", "leaves a board read to its end unmarked", "leaves a board that ends exactly at max_pages unmarked", "sets workplaceType from the remote and hybrid flags", "sets no workplaceType for both flags, neither flag or no flags", "maps a yearly salary with its currency and as-posted bounds", "fills a one-sided salary range…", "sets no salary for an hourly or monthly figure, a zero or text bound, a missing currency or no salary", "sends consider_posted_since as query.postedSince on every page and reads the window to its end", "sends no postedSince without consider_posted_since", "refuses a consider_posted_since that is not an ISO 8601 duration, before any request", "accepts ISO 8601 durations for consider_posted_since", "treats an empty consider_posted_since as not set", "marks a windowed read page-cap…". Adapter: no change.
### 2.18 `cryptocurrencyjobs` — 1 commit: #6999 (7d95512c)

web-ui mirror: `web-ui/server/lib/sources/cryptocurrencyjobs.mjs` (`teaserLocationClause` 129, `parseCryptocurrencyJobsRss` 145-205). The mirror's baseline already differs from the OLD parent: the parent set `location: 'Remote'` for every item; web-ui sets `location: ''`, `isRemote: true`, `workplaceType: 'Remote'` for every item (lines 194-196, the "remote-only board convention"). Parent test: `tests/providers/cryptocurrencyjobs.test.mjs` (+85).

| # | PR | Class | Change → what to do |
|---|---|---|---|
| C1 | #6999 | **PORT** | New exported `locationFromClause(clause)` (+ `splitPlaces`, `cityRegion`): "is 100% remote with no geographical restrictions" → `Remote (worldwide)`; "is based in New York NY" → `New York, NY`; "can be based in London, or New York NY" → `London; New York, NY`; "is remote or can be based in Palo Alto CA" → `Remote; Palo Alto, CA`; "can be done remotely anywhere in the United States, or Canada" → `Remote (United States, Canada)`; "can be done remotely anywhere in North America or on-site in Chicago" → `Remote (North America); Chicago`; anything else → `''` (a trailing ". Work remotely from anywhere." is dropped first; the output never contains "on-site"). Copy the three functions verbatim above `parseCryptocurrencyJobsRss`. `Remote (worldwide)` is already in web-ui's `WORLDWIDE_LOCATION_LABELS` (`location-filter.mjs:257-261`), so a country-only allow-list keeps accepting it. |
| C2 | #6999 | **PORT** | Row mapping: `location: locationFromClause(eligibilityText)` instead of a constant. web-ui line 194 must use it. Because web-ui also hard-codes the remote flags (195-196), derive them from the result: a location beginning with `Remote` → `isRemote: true`, `workplaceType: 'Remote'` (a mixed "Remote (…); Chicago" keeps its remote option, which is why upstream avoids "on-site"); a place-only location (`New York, NY`, `London; New York, NY`) → `isRemote: false`, `workplaceType: 'Onsite'`. For `''` upstream sets no type ("'Remote' would be a guess: one live item is titled 'Product Designer (New York only)'"); for web-ui that case is a porter's decision between today's `true/'Remote'` and unknown — not dictated by the diff. |

**Tightening to flag:** today every listing on this board is `isRemote: true` with `location: ''`, so it passes every `allow`/`block` list unless `strict` (an empty location is "nothing to judge") and is shown as remote. After the port, a US-only or city-based listing carries its place: `block: [United States]` starts rejecting it, `allow: [Remote]` stops matching a place-only listing, and it is no longer labelled remote. This is the intended fix but it will remove results some web-ui users currently see. **Pinned web-ui behaviour that changes:** `tests/sources-cryptocurrencyjobs.test.mjs:196` "every listing is flagged remote" and the header comment at lines 16-18 must be rewritten.

Parent cases to port: "locationFromClause maps every live clause shape to a location_filter-readable location", "keeps "on-site" out of a mixed remote/on-site location", "returns "" for a missing or unrecognised clause", "parseCryptocurrencyJobsRss sets location from the teaser, and "" without one", "location_filter reads the provider's location". Adapter: no change.

### 2.19 `csod` — 1 commit: #7384 (a4c62eb4)

| # | PR | Class | Change → what to do |
|---|---|---|---|
| C1 | #7384 | **PORT** | web-ui `csod.mjs:174` (`displayJobTitle` strip) → linear form. |

### 2.20 `dassault` — 1 commit: #7384 (a4c62eb4)

| # | PR | Class | Change → what to do |
|---|---|---|---|
| C1 | #7384 | **PORT** | web-ui `dassault.mjs:141` (`content_title` strip) → linear form. |

### 2.21 `deutschebahn` — 3 commits: #7042 (8eced031), #7285 (8e65a4bc), #7384 (a4c62eb4)

web-ui mirror: `web-ui/server/lib/sources/deutschebahn.mjs` (`fetchDeutschebahn` 228-306). The mirror already has every warning the PR marks, but none of the marks. Parent test: `tests/providers/deutschebahn.test.mjs` (+25).

| # | PR | Class | Change → what to do |
|---|---|---|---|
| C1 | #7042 | **PORT** | "Mark the board partial on each stop it warns about": `markTruncated(result, partial, { fetched })` with `partial` = `'fetch-error'` (a later page failed), `'source-reports-more'` (a page came back empty while the reported total says more remain), or `'page-cap'` (max_pages ran out while the reported count is larger; a capped walk that already covered the reported total stays unmarked). web-ui: line 254 sets `'fetch-error'`, lines 268-270 warn on the empty page but leave `stopReason = 'complete'`, lines 299-303 warn on the cap, and line 305 returns `jobs.slice(0, MAX_JOBS)` untagged (a NEW array — mark the return value, not `jobs`). **Fix:** add `stopReason = 'source-reports-more';` inside the `if` at line 268; set `capCut = true` at line 302; replace line 305 with the upstream `result`/`partial`/`markTruncated`/`return result` block (without `!probing`). `'max-jobs'` (line 286) is not marked upstream either. |
| C2 | #7384 | **PORT** | `clean()` (web-ui line 62) → linear form. |
| C3 | #7285 | NO-PORT | Health probe: `probing`, `pagesToFetch`, `&& !probing` on the cap check and the mark. No probe parameter in this mirror (`opts` = fetchImpl/signal/company). |

Parent cases to port: "marks the board partial when a later page fails", "marks the board partial when a page inside the reported total is empty", "marks the board partial when max_pages cuts the walk", "leaves a board that ended on its own unmarked", "leaves a capped walk that covered the reported total unmarked". web-ui's own `tests/sources-deutschebahn-blanked-page.test.mjs` covers the warning, not the mark. Adapter: no change.
### 2.22 `dover` — 2 commits: #7279 (d08ff1f1), #7290 (eeee2008)

web-ui mirror: `web-ui/server/lib/sources/dover.mjs` (`resolveBoard` 90-109, `apiUrlFor` 117-122, `fetchDover` 235-292 — already marks `page-cap` / `fetch-error` at line 289); adapter `web-ui/server/lib/portals/adapters/dover.mjs` (`matches` → `resolveBoard`, `buildEndpoint` → `apiUrlFor(board.board, 0)`). Parent test: `tests/providers/dover.test.mjs` (+211).

| # | PR | Class | Change → what to do |
|---|---|---|---|
| C1 | #7290 | **ADAPTER** | A second public URL form is detected: `https://app.dover.com/jobs/<slug>` (slug = `/^[A-Za-z0-9](?:[A-Za-z0-9_-]{0,98}[A-Za-z0-9])?$/`, checked before it is interpolated into an API path). Upstream `resolveBoard` returns `{ company, board, slug: null }` for the `<Company>/careers/<uuid>` form (checked FIRST, so a company literally named "jobs" is not read as slug "careers") or `{ company: <slug>, board: null, slug }` for the new form; `detect()` returns `https://app.dover.com/api/v1/careers-page-slug/<slug>` for a slug board. web-ui `resolveBoard` (dover.mjs:100-108) accepts only `<company>/careers/<uuid>`, so today such an entry is not matched by the adapter (`matches` → `resolveBoard` null) and `buildEndpoint` returns null even with an explicit `provider: dover` — the company is silently skipped. **Fix:** add `SLUG_RE` and `slugUrlFor()` to `dover.mjs`, extend `resolveBoard`, then in `portals/adapters/dover.mjs:41-44` return `board.slug ? slugUrlFor(board.slug) : apiUrlFor(board.board, 0)`; update the adapter's header comment (lines 4-7, 32-35). |
| C2 | #7290 | **PORT** | At fetch time a slug board is resolved first: `GET https://app.dover.com/api/v1/careers-page-slug/<slug>` → `{ id, slug, name }` with `redirect: 'error'` and the normal retry policy; `id` must be a uuid, else throw naming what came back (an unknown slug is a 404 → an error, never an empty board). The board list is then walked with the resolved uuid (`apiUrlFor(boardId, page)`), and the apply-URL company segment uses the lookup `name`, falling back to the slug. web-ui `fetchDover` uses `board.board` / `board.company` directly (lines 239-243, 254). **Fix:** insert the lookup block after line 240; keep `assertDoverUrl` on the lookup URL (same host). |
| C3 | #7279 | NO-PORT | A probe (`ctx.maxPages`) on a `max_pages: 1` entry must not report `page-cap` (`&& !probing`). web-ui's mirror has no probe budget by design (`dover.mjs:228-229`: "web-ui's scanner has no probe path, so the entry's own max_pages is the only cap here"); for a real scan the cap is still marked (line 279-290). |

Parent cases to port: "resolveBoard returns { slug, board: null } for the /jobs/<slug> form", "detect() claims app.dover.com/jobs/<slug> (trailing slash and query ignored)", "detect() reads /jobs/careers/<uuid> as company "jobs" with a board uuid, not slug "careers"", "returns null (no throw) for malformed /jobs/<slug> URLs", "fetch() resolves /jobs/<slug> through the slug lookup, then reads the board list", "pages a /jobs/<slug> board by offset using the resolved board uuid", "surfaces an unknown slug (404) as an error, not an empty board", "throws on a slug lookup response that carries no board uuid", "passes redirect:"error" on the slug lookup too (SSRF guard)", "on a slug entry: company from entry name, apply URL segment from the lookup name", "falls back from entry name to lookup name to slug", "keeps the page-cap truncated signal on a slug board". (The probe cases do not apply.)
### 2.23 `eightfold` — 2 commits: #7282 (baedd214), #7604 (183c6bc8)

web-ui mirror: `web-ui/server/lib/sources/eightfold.mjs` (`fetchEightfold` 240-328). **Structurally behind the parent, including from before this range:** the parent at `eaa74c4b` already had a 429 branch (`rateLimited` → warn + `eightfoldTruncated`), a v2→v1 API fallback (`api = 'v2'`), a page-cap warning + tag and a probe variable (`probeLimited`); the web-ui mirror has none of them — it returns untagged rows on a later-page failure (line 283) and when the loop simply runs out at `maxPages` (line 325). Parent test: `tests/providers/eightfold.test.mjs` (+50).

| # | PR | Class | Change → what to do |
|---|---|---|---|
| C1 | #7604 | **PORT (cross-layer)** | Provider declares `fetchConcurrencyGroup: { limit: 1 }` ("tenant subdomains and branded hosts share a vendor rate limit"); the parent's `scan.mjs` (+31) then keys such boards as one host (`provider: eightfold`) with a per-key cap of 1, so several Eightfold tenants are read one at a time. web-ui has no such concept (`rg fetchConcurrencyGroup` → nothing); `en-scanner.mjs:567-570 hostKeyFor` keys the limiter by the endpoint HOSTNAME with one shared limit (`CAREER_OPS_SCAN_HOST_CONCURRENCY`, default 10), so `a.-eightfold…` and `b.-eightfold…` tenants and branded hosts all run concurrently and trip the shared limit → 429s → in this mirror a silently cut board (line 281-283). **Fix:** map every entry whose adapter type is `eightfold` to one key (e.g. `provider:eightfold`) in `hostKeyFor`, and give that key a limit of 1 (`createKeyedLimiter`, line 533, takes a single limit today → needs a per-key limit or a second single-slot limiter). The one-line declaration belongs in the source header only as documentation unless the scanner reads it. |
| C2 | #7282 | NO-PORT | Probe: `probing = Number(ctx?.maxPages) > 0` replaces `probeLimited = maxPages < resolveMaxPages(entry)` (on a `max_pages: 1` entry the probe's one page is also the entry's last). No probe path in this mirror (`opts` = fetchImpl/signal/company). |
| C3 | #7282 | **PORT (intent-level)** | Page-cap WITH a `count`: still warn + tag, but only when the walk actually stopped at `max_pages` on a FULL page (`pagesRead === maxPages && lastPageFull`) — "`count` is the pre-filter total on some tenants, so a board that ends on a short page under it is complete, not cut". A tightening that removes a false "partial". The mirror has no cap branch at all, so port the END state: count `pagesRead` and `lastPageFull = positions.length >= PAGE_SIZE` per page; after the loop `if (total !== null && seen.size < total && maxPages * PAGE_SIZE < total && pagesRead === maxPages && lastPageFull)` → warn + `markTruncated(jobs, 'page-cap', { fetched, total })`. |
| C4 | #7282 | **PORT** | Page-cap WITHOUT a `count` (new branch): `total === null && pagesRead === maxPages && lastPageFull` → warn ("…the response gave no count") + tag. Same place as C3. |

Parent cases to port: "does not report a max_pages cut when the board ends on a short page under its count", "warns and tags a max_pages cut when the response gives no count, and not a short last page". (Probe cases do not apply.) Note for the coordinator: the pre-existing gaps (429 branch, v2→v1 API fallback, probe budget) are outside this range and would need their own port. Adapter: no change.

### 2.24 `factorial` — 1 commit: #7384 (a4c62eb4)

| # | PR | Class | Change → what to do |
|---|---|---|---|
| C1 | #7384 | **PORT** | web-ui `factorial.mjs:135` (html strip) → linear form. |

### 2.25 `feishu-jobs` — 3 commits: #7040 (b95543ee), #7129 (484b322a), #7721 (512dab33)

web-ui mirror: `web-ui/server/lib/sources/feishu-jobs.mjs` (`fetchFeishuJobs` 140-220). **Structurally different from the parent:** the parent walks each keyword in concurrent batches with `probeMaxPages`/`entryMaxPages` and a page-cap warning — all already present at `eaa74c4b` — while the mirror is a plain sequential `for page = 1..maxPages` loop with no probe, no cap warning and no mark. Parent test: `tests/providers/feishu-jobs.test.mjs` (+109).

| # | PR | Class | Change → what to do |
|---|---|---|---|
| C1 | #7040 | **PORT** | A later request that fails (HTTP error, or an in-band `code != 0`) returns `markTruncated(jobs, 'fetch-error', { fetched })`. web-ui lines 181-189: throws when nothing is collected yet, else logs and returns `[...seen.values()]` UNTAGGED. **Fix:** mark the returned array. |
| C2 | #7129 | **PORT** | Page-cap marking (`partialReason ??= 'page-cap'`, final `markTruncated(result, 'page-cap', { fetched })`): the cut counts only when the page budget ran out on a FULL page (`lastRawRows >= PAGE_SIZE`); an empty or short page at the cap is the board's natural end — no warning, no mark. The mirror has no cap detection. **Fix (sequential form):** after the break checks at line 215 add `if (page === maxPages && pageRows.length >= PAGE_SIZE && !(total > 0 && Math.min(offset + PAGE_SIZE, total) >= total)) { console.error(...truncated...); capCut = true; }` and mark before returning. |
| C3 | #7129 | ALREADY (intent-level) | Upstream bug: with no `count`, `lastPage = Math.min(maxPages, Math.ceil(total / PAGE_SIZE))` left a budget of ZERO pages; fixed to `total > 0 ? … : maxPages` with a short page ending the keyword. web-ui's loop never sizes its budget from `total` — it runs to `maxPages` or an empty page (lines 162, 204, 212-215: "A missing/zero `count` must not end pagination after page 1"). Cannot occur. |
| C4 | #7129 | NO-PORT | `probeMaxPages > entryMaxPages` (quiet under a probe). No probe path in this mirror. |
| C5 | #7721 | NO-PORT | `markKeywordScope(result, 'keywords', keywords)` → `jobs.queryScope`. Scan-summary only (fact 4). |

Parent cases to port: "marks the board partial when a later request fails", "marks the board partial when a later request answers code!=0", "leaves the board unmarked when every request answers", "marks the board page-cap when max_pages truncates it", "treats an empty page at max_pages as the end of the board: no warning, no mark", "reads full pages up to max_pages without a count and marks the cut page-cap", "ends a keyword on a short first page without a count, unmarked". Adapter: no change.
### 2.26 `germantechjobs` — 1 commit: #7685 (85289b98)

web-ui mirror: `web-ui/server/lib/sources/germantechjobs.mjs` (`assertGermantechjobsUrl` 90-99, `splitTitle` 119-135, `cleanUrl` 146-158, `parseGermantechjobsFeed` 211, `fetchGermantechjobs` 322); adapter `web-ui/server/lib/portals/adapters/germantechjobs.mjs` (`GERMANTECHJOBS_HOST_RE` line 28, `buildEndpoint` 36-40). `feed_url` itself was already supported on both sides before this range. Parent test: `tests/providers/germantechjobs.test.mjs` (+49).

| # | PR | Class | Change → what to do |
|---|---|---|---|
| C1 | #7685 | **PORT** | The source's host pin is widened from one host to a fixed family: `FAMILY_HOSTS = ['germantechjobs.de', 'swissdevjobs.ch', 'devitjobs.uk', 'devitjobs.nl']` and `familyHost(hostname)` (the host itself or a dot-bounded subdomain); `assertFeedUrl` accepts https on any of them. web-ui `assertGermantechjobsUrl` (lines 98-99) still rejects everything but `germantechjobs.de`. **Fix:** add the constant + helper, replace the check, update the error text to name the list. **Relaxation to note:** the SSRF pin is deliberately loosened from 1 host to 4 (still a fixed allowlist, https only, `redirect: 'error'`); tests refuse `swissdevjobs.ch.evil.example`, `evilswissdevjobs.ch` and `devitjobs.com`. |
| C2 | #7685 | **ADAPTER** | Endpoint: with `feed_url: https://swissdevjobs.ch/rss` the parent reads that board. web-ui's adapter pins `feed_url`/`api` to `GERMANTECHJOBS_HOST_RE` (line 28, one host) and silently falls back to `FEED_URL` (lines 37-39) — the user asks for SwissDevJobs and gets the GermanTechJobs feed with no error. **Fix:** make the adapter's regex a family regex (e.g. `/^(?:[^.]+\.)*(?:germantechjobs\.de\|swissdevjobs\.ch\|devitjobs\.uk\|devitjobs\.nl)$/i`, or export one helper from the source and use it on both sides) and update the header comment (lines 7-11, 23-27). `matches` is unchanged (explicit `provider: germantechjobs` only). |
| C3 | #7685 | **PORT** | `cleanUrl(value, boardHost)`: a link is trusted only when its family host equals the board being read (rows link to their own board; another family board's link drops the row). `parseGermantechjobsFeed(xml, boardHost = TRUSTED_HOST)` threads it and `fetch` passes `familyHost(new URL(feedUrl).hostname)`. web-ui `cleanUrl` (155) trusts `TRUSTED_HOST` only and `parseGermantechjobsFeed(xml)` (211, 246) has no board parameter → on a family board every row would be dropped. |
| C4 | #7685 | **PORT** | `splitTitle`: the salary bracket is stripped for the board's currency — `/\s*\[[^\]]*(?:€\|£\|CHF)[^\]]*\]\s*$/` ("[CHF ? - ?]" when no figure). web-ui line 122 only recognises `€` → on SwissDevJobs / DEVITjobs UK the bracket stays inside the role and web-ui's `salary` string is ''. web-ui's `splitTitle` also RETURNS the bracket text as `salary` (a web-ui addition) — keep that, only widen the pattern. |

Parent cases to port: for each family board, "fetch(): feed_url on <host> reads that board" with `"Platform Engineer @ Acme AG [CHF 100'000 - 130'000]"`, `"[CHF ? - ?]"`, `"[£35,000 - 60,000]"`, `"[€52.824 - 76.680]"`, and `"Systeembeheerder [m/v/x] @ BigCo B.V. [€40.000 - 50.000]"` (a bracket inside the role survives); the three refused hosts above; "parse: a link to another family board is dropped when reading this board"; "parse: without a board host, only germantechjobs.de links are kept".
### 2.27 `getro` — 2 commits: #7130 (bbc34447), #7661 (1b3fa563)

web-ui mirror: `web-ui/server/lib/sources/getro.mjs` (`deriveWorkplace` 250-260, `fetchGetro` 390-509). Parent test: `tests/providers/getro.test.mjs` (+31).

| # | PR | Class | Change → what to do |
|---|---|---|---|
| C1 | #7130 | **PORT** | A later page that still fails after its retries sets `partialReason ??= 'fetch-error'` and the walk returns `markTruncated(out, partialReason, { fetched })`. web-ui line 450 logs and `break`s; line 508 returns `out` untagged. **Fix:** add `let partialReason = null` beside `lastPageRows` (line 420), set it in the `catch` and in the cap `if`, and mark before `return out`. |
| C2 | #7130 | **PORT** | `partialReason ??= 'page-cap'` when `getro_max_pages` ends the walk with postings left. web-ui has the matching warning (lines 498-506, with `lastPageRows >= HITS_PER_PAGE` and `page * HITS_PER_PAGE < total`) but no mark. Same fix as C1. A walk that ends at the cap on a short page, or on the age cutoff (`reachedOld`, line 488), keeps `page` below `maxPages` and stays unmarked, as upstream. |
| C3 | #7661 | ALREADY | Upstream sets `workplaceType` only for `work_mode === 'remote'` ("on_site" is also what a posting gets when nobody chose one, so it gives no type). web-ui `deriveWorkplace` already treats `work_mode === 'remote'` as remote (line 254) and never reads `'on_site'`; a non-remote job gets `'Onsite'` only when a location string exists (web-ui's "missing = pass" convention, lines 256-258). No change needed. |

Parent cases to port: "marks a failed later page fetch-error", "marks the board page-cap when getro_max_pages ends the walk with postings left", "leaves the board unmarked when it ends at the cap, a probe cuts it, or the age cutoff ends it" (probe clause does not apply). Adapter: no change.
### 2.28 `glints` — 1 commit: #7046 (5bb61b98)

web-ui mirror: `web-ui/server/lib/sources/glints.mjs` (`fetchGlints` 166-244). **Structurally different from the parent:** pages are 0-based (`page === 0` is the first page; parent `page === 1`) and the mirror reads the `data.opportunities` envelope (array, or a container with `.data`), where the parent reads `data.searchJobsV3.jobsInPage`. The two early exits the PR marks exist in both. Parent test: `tests/providers/glints.test.mjs` (+41).

| # | PR | Class | Change → what to do |
|---|---|---|---|
| C1 | #7046 | **PORT** | A page past the first whose fetch fails: `partialReason = 'fetch-error'`, then `markTruncated(allJobs, partialReason, { fetched })` before returning. web-ui lines 210-213 `break` silently and line 243 returns untagged. |
| C2 | #7046 | **PORT** | A page past the first that answers an unknown shape: warn ("returned an unexpected response — keeping the N jobs read so far"), `partialReason = 'unrecognised-page'`, mark. web-ui has two such exits, both untagged: `!opportunities` (216-219) and a container without a `data` array on a later page (225-229, read as `[]` → `break` at 231). |

**Fix (both):** `let partialReason = null` beside `totalCount` (line 189); set it at the three later-page exits; `if (partialReason) markTruncated(allJobs, partialReason, { fetched: allJobs.length })` before line 243. Parent cases to port: "keeps page 1 and marks the board partial when page 2 fails", "keeps page 1 and marks the board partial when page 2 has an unknown shape", "leaves a board that ended on its own unmarked". web-ui's own `tests/sources-glints.test.mjs` has no truncation case. Adapter: no change.
### 2.29 `google` — 2 commits: #7320 (00149e8d), #7635 (64a97a44)

web-ui mirror: `web-ui/server/lib/sources/google.mjs` (`ANCHOR_RE` 91, `POSTING_LINK_RE` 100, `parseGoogleConfig` 132, `resolveMaxPages` 150, `buildQueryUrl` 167, `parseResultsPage` 197-220, `normalize` 222-240, `fetchGoogle` 259-356 — already marks `page-cap` and `fetch-error` at 350/353). Adapter `portals/adapters/google.mjs:41-43`: `buildEndpoint` = first query's URL; it only pins the host (each page URL is rebuilt in the fetch) and upstream left `detect()` untouched → no adapter change. Parent test: `tests/providers/google.test.mjs` (+189).

| # | PR | Class | Change → what to do |
|---|---|---|---|
| C1 | #7320 | **PORT (parser fix, always on)** | `ANCHOR_RE` loosened to accept the same quoting as `POSTING_LINK_RE` and an optional slug: `/<a\b[^>]*?\bhref\s*=\s*["']?(?:[^"'\s>]*\/)?jobs\/results\/(\d+)(?:-([^"'\s>?#/]*))?[^>]*>/gi`. web-ui line 91 still requires a double-quoted href AND a slug. A single-quoted / unquoted link, or an id with no slug, is invisible to web-ui today — with the effect in C4. |
| C2 | #7320 | **PORT** | New `postingLinkIds(html)` (a `Set` keyed by the numeric id) and `countPostingLinks(html)` over a new global `POSTING_LINK_RE = /\bhref\s*=\s*["']?(?:[^"'\s>]*\/)?jobs\/results\/([^"'\s>?#/]+)/gi` — every posting a page links to, BEFORE card parsing; the bare listing link is skipped. web-ui's constant of that name (line 100, `/jobs\/results\/\d+/`) is a different, simple "is a results page" test used at line 317 for `sawNoResults` — keep it under another name and add the upstream trio. |
| C3 | #7320 | **PORT** | A card with no title anywhere (no h3, no aria-label, empty slug) is left out ("not a row the scan's filters can judge"). web-ui `parseResultsPage` pushes it (line 217). Add `const [tag, id, slug = ''] = a;` and `if (!title) continue;` — required once C1 makes the slug optional, otherwise a title-less row is emitted. |
| C4 | #7320 | **PORT (data loss)** | Novelty and "last page" are judged by posting LINKS, not parsed cards: `newThisQuery` counts unseen link ids; the walk stops on `cards.length === 0 || newThisQuery === 0 || postingLinks < PAGE_SIZE`. web-ui lines 321-328 use `cards`, so one card the parser cannot read on a page whose only new posting it is reads as "Google re-served an earlier page" → the walk stops early and later postings are never fetched; one unparsable card on a full page reads as "short page" → same. |
| C5 | #7320 | **PORT** | URL without slug: `slug ? `${BASE}${id}-${slug}` : `${BASE}${id}`` (web-ui `normalize` line 230). |
| C6 | #7320 | **PORT** | A page past the first that links to postings but parses no card: warn, stop, `markTruncated(jobs, 'unparsable-page', { fetched })`. web-ui has no such mark (a later unparsable page is just `cards.length === 0` → untagged). |
| C7 | #7320 | **PORT** | `unreadIds`: postings a page linked to that no card on any page returned; any left at the end → warn and `markTruncated(jobs, 'unread-postings', { fetched })`. New in web-ui. |
| C8 | #7320 | **PORT (opt-in feature)** | `google: { full_board: true }`: one walk of the UNQUERIED listing (`queries = ['']`, `q` omitted from the params; `location` and `sort_by=date` kept; `queries` ignored) with its own budget — `FULL_BOARD_DEFAULT_MAX_PAGES = 200`, `FULL_BOARD_MAX_PAGES_CAP = 300`, `max_pages` overrides — because the whole board (3,127 worldwide on 2026-11-19) needs far more pages than one query; hitting it marks `page-cap` with a full-board message. web-ui: `parseGoogleConfig` (132) / `resolveMaxPages` (150-154: 10 / 50 only) / `buildQueryUrl` (168: always sets `q`) / `fetchGoogle` (265-266). |
| C9 | #7320 | ALREADY (intent-level) | Page 1 links to postings but no card parses → throw (markup change must not read as an empty board). web-ui lines 340-345 already throw when every query answered 200 and nothing parsed, unless a page said "0 results" (`sawNoResults`). Two differences, neither part of this range's intent to change: web-ui judges across ALL queries (upstream throws on the one query's page 1 even when an earlier query returned cards), and web-ui is stricter for a page with no posting links and no "0 results" text (upstream returns `[]`). When C2 is ported, upstream's exact per-page check can replace the aggregate one. |
| C10 | #7320 | NO-PORT | `locations` array added to the row. No `locations` field in web-ui's row contract (fact 6). |
| C11 | #7635 | NO-PORT | `jobs.queryScope = { config: 'google.queries', queries }` unless an unrestricted page was returned. Scan-summary only (fact 4). |

Parent cases to port: "parseResultsPage reads every link shape countPostingLinks counts", "a repeated page with one new single-quoted posting returns it and walks on", "a posting link with no slug keeps a working URL", "a full page with one unparsable posting link is not read as short", "a page that only repeats earlier postings still ends the walk", "a later page with no posting links is the normal end (no marker)", "page 1 with posting links but no parsed cards throws", "page 1 with no posting links still returns []", "an unparsable later page ends the walk, warns, and marks the result partial", "a linked posting no card returned marks the result partial and warns", "a posting a later page returns is not left marked unread", "postingLinkIds keys a posting by its numeric ID", "countPostingLinks counts distinct postings and skips listing links", "resolveMaxPages() gives full_board its own budget (default 200, cap 300) and leaves query mode at 10/50", "full_board requests the listing with no q, keeps location and sort_by=date, redirect:…", "full_board walks one listing past the 50-page query cap to its short last page, and ignores queries", "full_board that reaches the end of the listing is not marked partial", "full_board at its page cap marks page-cap and names the full-board budget". (Probe and keyword-scope cases do not apply.)

## 3. Behaviour removed or tightened, and caveats

**Upstream changes that remove or tighten behaviour a web-ui user sees today** (all intended upstream; listed so the port is not a surprise):

- `cryptocurrencyjobs` #6999 — every listing is `isRemote: true` / `location: ''` in web-ui today, so all pass every `allow`/`block` list unless `strict`. After the port a region- or city-limited listing carries its place: `block: [United States]` starts rejecting it, `allow: [Remote]` stops matching a place-only listing. Pinned web-ui test `tests/sources-cryptocurrencyjobs.test.mjs:196` changes.
- `bamboohr` #7629 and `breezy` #7838 — hybrid roles stop being labelled Remote, so `allow: [Remote]` drops them (upstream tests assert exactly that).
- `consider` #7661 — `remote: false` no longer means Onsite when `hybrid` is true; both flags or neither give no type. Pinned web-ui test `tests/sources-consider.test.mjs:175` changes.
- `avature` #7339 — a 200 page with no rows and no `list-controls` toolbar now THROWS instead of reading as an empty board: a tenant that today shows "0 jobs" on a challenge/login page will be reported as a failed board.
- `eightfold` #7282 — a capped walk that ended on a short page is no longer reported partial (fewer false "PARTLY read" lines); a walk that used all pages on a full page without a `count` now is.
- `_salary-text` #2466 / #7680 — "100k tax" and non-ISO uppercase labels now fail closed instead of yielding a figure (dormant in web-ui today).

**No board was dropped and no host pin was narrowed in this slice.** One pin was deliberately RELAXED: `germantechjobs` #7685 accepts the four-host family (section 2.26).

**Pre-existing divergences noticed (NOT part of this range; listed for the coordinator, not classified):** avature's `offset_param` self-heal and `assertParsedSomething`; eightfold's 429 branch and v2→v1 API fallback; feishu-jobs' concurrent batch walk and cap warning; ashby's structured `parseCompensation`; alibaba's page-cap warning (all present in the parent at `eaa74c4b`, absent from the web-ui mirror).

**Not verified:** live behaviour of any board. Every statement is from code and tests in the two repos. No test was run. Regex claims in 2.10, 2.26 and 2.29 were checked with `node -e` one-liners; the timing in fact 5 likewise.

## 4. Top PORT items by user impact (ranked)

1. **google — postings silently missing (#7320; C1, C4, C3, C5, then C2).** web-ui's `ANCHOR_RE` (`google.mjs:91`) cannot see a single-quoted / unquoted posting link or one without a slug, and the walk's novelty and "last page" tests count parsed CARDS (`google.mjs:321-328`). One unreadable new card on a page reads as "Google re-served an earlier page" or "short page" and ends that query's walk, so later postings are never fetched. Verified here: old regex misses `<a href='jobs/results/77777-site-reliability'>` and `<a href=jobs/results/88888>`. Always on. Then add the `unparsable-page` / `unread-postings` marks (C6, C7).
2. **avature — whole boards read as empty or broken (#7339; C1 then C5, C2, C3, C4).** `resolveSearch` (`avature.mjs:211`) rewrites a `careers_url: …/careers/JobOpeningsSpain` entry to `/careers/SearchJobs`, which such tenants do not serve; and a 200 challenge / login / "Oops" page is read as "no open roles" (`avature.mjs:284`). Plus `<div class="article article--result">` rows (Enel) are not parsed at all.
3. **bamboohr — remote openings shown as Onsite and dropped (#7629; C2).** `bamboohr.mjs:128-132` reads only `location` + `isRemote`; live boards mark remote with `locationType: "1"` and put the hire's place in `atsLocation`. Those rows get `location: ''` / `'Onsite'` today, so `allow: [Remote]` drops them.
4. **breezy — hybrid roles labelled Remote (#7838; C2).** `breezy.mjs:81-90,100` trusts `is_remote`, which live boards also set on hybrid positions; the work model is in `remote_details.value`.
5. **adp-workforcenow — wrong salaries shown (#7032, #7069; C1, C2).** `adp-workforcenow.mjs:239` turns a lone comma into a 0 bound ("$50,000.00 - $70,000.00, annually" → min 0; "Competitive, DOE" → "0 USD"), and an hourly pay grade is shown as an annual figure because the hourly guard sits below the pay-grade branch.
6. **Cut boards presented as whole — 21 truncation-mark PORTs across 12 sources.** web-ui's scanner already reports `partialSources`; these mirrors return untagged partials on a failed later page or a page cap: alibaba, feishu-jobs (`fetch-error`, `page-cap`), arbeitsagentur (a keyword or the remote pass fails), computrabajo (`fetch-error`, `challenge`), consider, getro, deutschebahn (also "page inside the reported total is empty"), glints, a16z-speedrun-talent, avature, eightfold, google. Each is a few lines calling `markTruncated` from `board-truncation.mjs`.
7. **#7384 linear tag strip — 8 mirrors in this slice, 38 files in web-ui.** `/<[^>]*>/g` is quadratic on unclosed `<` (measured: 20,000 chars → 1089 ms; a 1 MiB posting would stall for minutes). One-line change per site, identical output on well-formed markup; port `tests/providers/linear-tag-strip.test.mjs`'s file-scan guard over `web-ui/server/lib`.
8. **germantechjobs — family boards, and an adapter that returns the wrong board (#7685; C2 then C1, C3, C4).** With `feed_url: https://swissdevjobs.ch/rss` the web-ui adapter silently falls back to the GermanTechJobs feed (`portals/adapters/germantechjobs.mjs:28,37-39`). `£` / `CHF` salary brackets currently stay inside the role title.
9. **dover — `/jobs/<slug>` entries are silently skipped (#7290; C1, C2).** `resolveBoard` (`dover.mjs:100-108`) and the adapter's `buildEndpoint` return null for the second URL form, so the company never scans.
10. **cryptocurrencyjobs — location from the teaser (#6999; C1, C2).** US-only or city-based listings stop passing country filters and stop being labelled remote. A tightening; see section 3.
11. **eightfold — one vendor rate limit for all tenants (#7604; C1).** Tenant subdomains and branded hosts are separate limiter keys in web-ui (`en-scanner.mjs:567-570`), so they run concurrently and get rate-limited. Needs a small scanner feature (a per-provider group key with limit 1).
12. **New fields: consider hybrid flag + yearly salary (#7661, #7698), a16z `workplace_type` + pay band (#7661, #7699).** Better labels and salaries on two boards.
13. **Opt-in features (matter only when configured): google `full_board` (#7320, the largest — the whole board instead of query-matched titles), a16z `filters` / `fetchDetails` (#7699), consider `consider_posted_since` (#7698).**
14. **`_country` aliases (#7532; C1).** Ten everyday country names for `isCountryKeyword`; an `allow: [Turkey]` / `[Hong Kong]` / `[UAE]` entry gets the worldwide-label fallback. A two-line change.
15. **`_salary-text` (#2466, #7680; 5 PORTs).** Mirror parity only — the shared parser has no production importer in web-ui today.
16. **Minor:** avature fractional `max_pages` (C8), computrabajo cap on the last allowed page (C2).
