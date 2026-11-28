# 03 — Unmirrored `providers/` paths and the `employers/` registry

**Scope analyst 3 of the parent-sync scoping (read-only).**
Range: `eaa74c4b..upstream/main` = `eaa74c4b` (2026-11-12) → `e1987a97` (2026-11-28), 703 commits.
Report date: 2026-11-28.

**Status of this file:** final (2026-11-28). Every item is closed; what was
not checked, and why, is listed in B.8.

How to read the evidence tags used below:

- **[read]** — read from a diff, a file, or a commit message in the parent or web-ui.
- **[ran]** — verified by a tiny in-memory `node -e` (stubbed fetch or pure functions; no file written).
- **[orchestrator]** — supplied by the orchestrator, not re-derived here.
- **[live]** — a few unauthenticated requests per host from this machine (Section A.5).
- **NOT VERIFIED** — stated explicitly wherever something could not be checked.

---

## 0. Headline findings

| # | Finding | Tag |
|---|---|---|
| 1 | **web-ui's board-response cache has the bug upstream fixed in #7215.** The cache key covers method + URL + *credential* headers + body. web-ui's `adp-myjobs` source names the tenant only in the `orgoid` request header (not a credential header) against a tenant-independent list URL, so a second ADP tenant in the same scan run is answered with the first tenant's pages. Reproduced in memory: 3 tenants asked, 1 network call, tenants B and C both received tenant A's body. | [ran] |
| 2 | **web-ui's private-address classifier lacks the IPv6 transition forms blocked by #7367**: NAT64 local-use `64:ff9b:1::/48` carrying a private IPv4 (allowed in web-ui), IPv4-translated `::ffff:0:0:0/96` (allowed), whole-prefix NAT64 refusal, and `2002::x` (6to4 embedding `0.0.0.0`). 22 of 61 edge inputs differ: 13 are spellings that can reach web-ui's classifier (12 distinct addresses), 1 is unreachable (a zone id), 8 are contract differences or forms the URL parser normalises first. | [ran] |
| 3 | **`agentic-jobs` is not unmirrored.** web-ui has it as `agenticjobs` (source + adapter, same board, same REST API). Upstream never renamed it; web-ui named it differently. Its one in-range change (#7384, linear tag strip) is missing in web-ui. | [read] |
| 4 | **`echojobs` is retired on both sides** (upstream #2976 2026-08-21; web-ui v1.212.0 2026-08-21). The range only deletes upstream's dead code. | [read] |
| 5 | **Two in-range transport fixes have no web-ui counterpart**: the Cloudflare-challenge classification (#7195) and the ALPN-omitting TLS connector (#7785/#7843), the latter aimed precisely at Workday CXS endpoints, which web-ui's `workday.mjs` walks with built-in fetch. | [read] |
| 6 | **`employers/` is pure data** (43,264 rows in 519 ndjson files, plus schema, manifests and docs; no code inside the directory). It grew from 53 rows at `eaa74c4b`. | [read] |
| 7 | **#7942's "50 boards" are 50 employer career-site rows** (15 ashby, 18 greenhouse, 2 join, 14 lever, 1 personio), not provider slugs. No web-ui source or adapter is affected. One retired board (`browserbase` on Ashby) is still the worked example in web-ui's `docs/portals-examples.md`. | [read] |
| 8 | Across the whole range, **2 of the 422 boards retired upstream are in the user's `portals.yml`** (`physicsx`, `speechmatics`), both retired as `moved` to the EU host; the board slug is unchanged and both greenhouse implementations call the host-agnostic boards API, so scanning is not affected. Confirmed live. | [read] [live] |
| 9 | **The Agentic Engineering Jobs board is not answering.** `agentic-engineering-jobs.com` (API, OpenAPI document and site root) returned HTTP 404 `DEPLOYMENT_NOT_FOUND` from Vercel with two User-Agents. web-ui's `agenticjobs` pins that host; upstream has not retired it. Not a sync item, but it decides the #7384 port: retire or keep first. | [live] |
| 10 | **For the registry: PORT-CONCEPT for one narrow use, NO-PORT otherwise.** Only worth building if "find employers to track" is a wanted feature — a name lookup in `discoverAts` that reaches 18 more ATS with no probe. web-ui reads 33 of the 37 admitted ATS and 18 of the 19 that hold rows. | [read] [ran] |
| 11 | **Side finding (another slice): web-ui still ships `torre`, retired upstream on 2026-10-11.** One live `POST {}` to its search endpoint returned HTTP 400 `Invalid request`, as upstream's note says. Not in the user's `portals.yml`. | [read] [live] |

Counts for this slice: 17 paths inventoried (16 assigned + `_tls-connect.mjs`, the only one new in the range); 5 job-board providers without a web-ui source plus `agentic-jobs`, which has one under another name; 9 shared helpers compared (the 8 assigned plus `_tls-connect.mjs`). Verdicts (A.6): **PORT** 7 items (two of them the same touch), plus `agenticjobs.stripHtml`, conditional on keeping the board; **PORT-CONCEPT** 1 (ALPN, deferred); **NO-PORT** 9 — 5 helper or doc paths, `echojobs`, and `inrecruiting` / `jobscz` / `pracecz` by default; `clearcompany` PORT-optional; 1 fork divergence to decide (`agenticjobs` 200 vs 2000). Task B: **PORT-CONCEPT** for one narrow use, **NO-PORT** otherwise.

---

## Task A — unmirrored `providers/` paths and the shared helpers

### A.1 Inventory

Exact names confirmed with `git diff --name-status eaa74c4b..upstream/main -- providers/`
(121 paths: 101 M, 20 A). The 16 assigned paths below, plus `_tls-connect.mjs`,
which is new in the range — the ninth shared helper compared (the eight
assigned plus this one).

| Path | First added upstream | Added before/after `eaa74c4b` | Commits in range | Range diffstat |
|---|---|---|---|---|
| `ADDING_A_PROVIDER.md` | `c748faa3` 2026-09-02 #3528 | before | 6 | 84 lines |
| `_config-utils.mjs` | `61643847` 2026-07-27 #2084 | before | 2 | +22 |
| `_connection-scope.mjs` | `b03db0a4` 2026-10-11 #4841 | before | 1 | 29 lines |
| `_html-to-text.mjs` | `83d3ac6a` 2026-08-22 #3175 | before | 4 | 182 lines |
| `_http.mjs` | `988f7bb2` 2026-05-15 #602 | before | 3 | 85 lines |
| `_http-cache.mjs` | `7bd516b9` 2026-11-03 #6105 | before | 1 | 18 lines |
| `_ip-guard.mjs` | `d8d4d94a` 2026-08-21 #3096 | before | 1 | 120 lines |
| `_trust-validator.mjs` | `ef07461a` 2026-06-26 #985 | before | 5 | +5 |
| `_types.js` | `988f7bb2` 2026-05-15 #602 | before | 12 | 123 lines |
| `local-parser.mjs` | `b3ef0ae3` 2026-05-22 #595 | before | 1 | 139 lines |
| `agentic-jobs.mjs` | `e0a8dc73` 2026-07-20 #1808 | before | 1 | 5 lines |
| `clearcompany.mjs` | `fea7d9b6` 2026-10-27 #5918 | before | 1 | 5 lines |
| `echojobs.mjs` | `95098823` 2026-07-07 #1655 | before | 1 | −96 |
| `inrecruiting.mjs` | `f75baa8b` 2026-10-26 #5984 | before | 1 | 2 lines |
| `jobscz.mjs` | `9b4be8cd` 2026-10-25 #5631 | before | 3 | 29 lines |
| `pracecz.mjs` | `9b4be8cd` 2026-10-25 #5631 | before | 2 | 22 lines |
| `_tls-connect.mjs` | `5d5e611a` 2026-11-27 #7785 (#7843) | **after — new in range** | 1 | +140 (new file) |

So every assigned path predates the previous sync point; only `_tls-connect.mjs`
is new. Nothing here was "missed at the last sync" by date; what the range adds
is fixes on top of files that already had no mirror.

Other `providers/` helpers with no web-ui mirror that the range adds but that
are **not in this analyst's list** (flagged so they are not dropped):
`_department-team.mjs` (`c2a80684` #7611), `_employment-type.mjs` (`3cacc0a8`
#6967), `_workplace-type.mjs` (`3bb9fde1` #6909/#7008). web-ui has no mirror of
their identifiers either (`rg` for `normalizeEmploymentType`,
`employmentTypeField`, `workplaceTypeField`, `departmentTeamFields` under
`web-ui/server/lib` → nothing) **[read]**. web-ui's source list
does contain mirrors of `_country.mjs` and `_salary-text.mjs`, which the range
also modifies.

### A.2 Recorded web-ui decisions

`rg -n -i '<slug>'` over `CHANGELOG.md`, `docs/sdd`, `CONTEXT.md`, `docs/adr`:

| Slug | Recorded decision | Where |
|---|---|---|
| echojobs | **Retired in web-ui**: "Its public feed is now behind bot protection and returns nothing" | `CHANGELOG.md` v1.212.0 (2026-08-21), lines 2267–2280 |
| echojobs (history) | added as one of 9 providers (v1.118.0, 2026-07-09); hybrid marker mirrors #2258 (v1.130.0, 2026-07-31) | `CHANGELOG.md:3597`, `:3393` |
| pracecz | "pracecz test restore (#6957) — web-ui has no pracecz source" — a no-port note with no reason beyond absence | `CHANGELOG.md:16` (v1.271.16) |
| jobscz | nothing recorded | — |
| clearcompany, inrecruiting | nothing recorded | — |
| agenticjobs | added v1.124.0 (2026-07-21, parent v1.22.0 parity, #1808); scraper → REST API v1.127.0 (#2167/#2143); keeps its own `countryName` copy | `CHANGELOG.md:3491`, `:3437`; `docs/sdd/specs/2026-10-08-upstream-ports-v1.246.0.md:71` |
| `_connection-scope` | **documented no-port**: "the scan-ats-full infrastructure (fetchListing/listingIdentity/_connection-scope — web-ui has no reverse-ATS sweep)" | `CHANGELOG.md:1009` (v1.248.8); `docs/sdd/specs/2026-10-11-parent-parity-v1.248.8.md:47` |
| `_http.mjs` / `_ip-guard.mjs` / `_dns-cache.mjs` | **documented no-port** of trusted-proxy egress: "web-ui scans through its own `http-json.mjs` transport" | `CHANGELOG.md:1450` (v1.240.0) |
| board cache (#6105) | ported v1.267.0; key documented as "method + URL + credential headers + body"; in-memory is "a deviation recorded" | `CHANGELOG.md:310` |
| IPv4-embedded IPv6 | ported v1.238.0 ("Parent `_ip-guard.mjs`"); NAT64/6to4 in FULL-M6 v1.261.0 | `CHANGELOG.md:1601`, `:665` |
| trust-validator | a named **mirror** class (ADR-0003) | `docs/adr/0003-mirror-vs-relay.md:19`; `CONTEXT.md:54–57, 80` |
| local-parser, `_tls-connect`/ALPN, `_config-utils` | nothing recorded | — |

ADR-0003 rule 2 requires every no-port to be written down with its reason; the
pracecz note has no reason, and jobscz, clearcompany and inrecruiting have no
entry at all.

### A.3 Job-board providers without a web-ui source

| Provider | Kind | Region / language | Reads | Looks alive? | web-ui decision | Recommendation |
|---|---|---|---|---|---|---|
| `clearcompany` | per-company ATS (tenant = `siteId` GUID) | vendor is US (Boston); employers mostly US — **NOT VERIFIED**, inferred from the vendor | JSON API `careers-api.clearcompany.com/v1/<siteId>?pageIndex&pageSize`; explicit pin (API URL or embed script `?siteId=`); a branded careers page is never claimed | [live] API host and widget script answer; a real tenant board not checked (A.5); registry admission in #7530 | none | **PORT (optional, low cost)** — ~245 lines, JSON, same shape as `adp-myjobs`; only worth it if a tracked employer uses ClearCompany |
| `echojobs` | board-wide aggregator | — | **retired**: feed behind a Vercel bot checkpoint (HTTP 429), robots.txt disallows `/api` | no — retired upstream #2976 (2026-08-21); [live] still HTTP 429 from Vercel (A.5) | retired in web-ui v1.212.0 | **NO-PORT** — nothing to port; range only removes dead code (#7723/#7726) |
| `inrecruiting` | per-company ATS (Zucchetti, `<tenant>.intervieweb.it`) | Italy; Italian UI with `/en/` etc. | server-rendered HTML, 15 cards/page, then a guest AJAX **POST** carrying a CSRF token minted into the page | measured live upstream 2026-10-26 on 4 tenants; [live] one tenant answers with postings and paging config (A.5) | none | **NO-PORT (default)** — no Italian-market source exists in web-ui (regions are `en` ×136, `ru` ×5); brittle (POST + guest token); port only if Italian employers are targets |
| `jobscz` | board-wide keyword search | Czechia; Czech | HTML listing `www.jobs.cz/prace/?q[]=…`, 30/page | upstream keeps fixing it (3 commits in 16 days); [live] HTTP 200, 234 offers for "python" (A.5) | none | **NO-PORT (default)** — Czech-language board with no recorded demand; **PORT if Czechia is in scope** (cheap: one HTML parser) |
| `pracecz` | board-wide keyword search | Czechia; Czech | Next.js RSC payload JSON (`self.__next_f.push`), 40/page | as jobscz; [live] HTTP 200, upstream's own extractor returns 54 offers / 40 items on page 1 (A.5) | "web-ui has no pracecz source" (no reason) | same as jobscz |

#### `agentic-jobs` (upstream) vs `agenticjobs` (web-ui) — the same board

- Same site `https://agentic-engineering-jobs.com`, same documented REST API
  `GET /api/v1/jobs?page=N` (50/page, 30 req/60 s), same host pin, same
  `normalizeAgenticLocation` / `normalizeAgenticSalary` logic, same
  "0 jobs = shape changed" canary. **[read]**
- **Upstream did not rename.** Its id has been `agentic-jobs` since `e0a8dc73`
  (#1808, 2026-07-20); it is wired as `provider: agentic-jobs`. **web-ui named
  it differently**: `server/lib/sources/agenticjobs.mjs` has
  `meta = { value: 'agenticjobs', label: 'Agentic Jobs', region: 'en' }` and the
  adapter id is `agenticjobs`. **[read]**
- It is therefore **not** an unmirrored path; it appears in both web-ui lists
  under the other name. The one in-range change (`a4c62eb4` #7384) is missing in
  web-ui: `stripHtml` still uses `/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi` and
  `/<[^>]+>/g` (lines 102–103). → **PORT (small)**, together with the shared
  fix in A.4.5.
- Standing divergences (not in range, listed for the record): upstream caps at
  `MAX_JOBS = 2000`, web-ui at `MAX_RESULTS = 200`; web-ui tolerates a
  later-page failure and keeps partials, upstream throws; web-ui's `countryName`
  uses `Intl.DisplayNames`, upstream shares `_country.mjs`.
- **Live status [live] (A.5):** on 2026-11-28 the whole domain
  `agentic-engineering-jobs.com` answered **HTTP 404 `DEPLOYMENT_NOT_FOUND`
  from Vercel** — the API, the OpenAPI document and the site root alike, with
  two different User-Agents. web-ui's `agenticjobs` pins that host, so the
  source currently fails on page 1. Upstream has not retired the board at
  `upstream/main` (its last touch is #7384 on 2026-11-20). Verdict on the
  in-range change: **decide first whether to retire `agenticjobs`; port #7384
  only if the source is kept.** Single vantage point — if the board is known to
  be up elsewhere, treat this as an outage rather than a retirement.

### A.4 Shared helpers — upstream vs web-ui

#### A.4.1 `_http.mjs`

Exports **[read]**: `resolveDefaultTimeoutMs`, `BROWSER_LIKE_USER_AGENT`,
`MACOS_BROWSER_LIKE_USER_AGENT`, `DEFAULT_MAX_BODY_BYTES`,
`MAX_ERROR_BODY_BYTES`, `fetchJson`, `fetchTextHead`, `fetchText`,
`fetchTextStream`, `fetchResponse`, `sleep`, `abortableSleep`,
`parseRetryAfterMs`, `isRefusedRedirectError`, `isCloudflareChallenge` (new),
`isRetryableError`, `fetchJsonWithRetry`, `fetchTextWithRetry`,
`fetchResponseWithRetry`, `makeHttpCtx`. Who uses it **[read]**: of the 159
non-underscore providers at `upstream/main`, 105 import it directly and 51
more fetch only through the `ctx` that `makeHttpCtx()` builds; the last three
(`echojobs`, `torre` — both retired stubs that throw — and `local-parser`, which
spawns a process) make no HTTP request. It is the transport behind every
provider request.

In range **[read]**:

- `f7cc820c` #7195 — reads the `cf-mitigated` response header on a non-2xx,
  names a challenge in the error message, keeps it as `err.cfMitigated`, adds
  `isCloudflareChallenge()`, and `isRetryableError()` returns false for it
  (even as 429/503).
- `b43cb667` #7368 — `isRetryableError()` returns false when
  `err.code === 'ECAREEROPS_BLOCKED_ADDRESS'` **or** `err.cause.code` is. The
  comment records the cost it removes: three attempts and about 1.7 s of backoff
  per blocked host.
- `5d5e611a` #7785 (#7843) — unstubbed native `fetch` is routed through an
  undici `Agent` built on `directConnect` (no `ALPNProtocols`); the proxy agent
  gets the same connector; test stubs of `globalThis.fetch` are left alone.

web-ui equivalents: `server/lib/http-json.mjs`, `server/lib/fetch-timeout.mjs`,
`server/lib/safe-fetch.mjs`, `server/lib/board-response-cache.mjs`.

#### A.4.2 `_http-cache.mjs` ↔ `board-response-cache.mjs`

- Exports **[read]**: `resolveHttpCacheTtlMs`, `formatHttpCacheWindow`,
  `withHttpCache`, `httpCacheStats`, `cachedText`; `scan.mjs:61` imports it.
- Upstream stores bodies on disk — the module uses `node:fs/promises` with a
  `dir` option and a prune pass; web-ui's module header names the directory as
  `data/cache/http/` (that path was not read on the upstream side). web-ui:
  in-memory per scan run, opened by `en-scanner.mjs:740` around the
  company-fetch loop (recorded deviation, v1.267.0).
- In range, `82ae89aa` #7215 replaced `credentialMaterial()` with
  `headerMaterial()`: **every** request header is part of the key. The commit
  records the live measurement: three ADP myjobs boards in one scan returned
  the same 200 rows with the cache on, and 93 / 85 / 571 distinct titles with
  `CAREER_OPS_HTTP_CACHE=0`.
- web-ui's key is still `${method}\n${url}\n${credentialMaterial(opts.headers)}\n${body}`
  (`board-response-cache.mjs:116–118`), and `orgoid` is not a credential header.
- web-ui's `sources/adp-myjobs.mjs` has the same shape upstream fixed:
  `buildListUrl(skip)` (`:173–179`) builds a tenant-independent URL and the
  tenant rides only in `headers.orgoid` (`:389`), fetched through
  `fetchJsonWithRetry` → `fetchJson` → `cachedBoardText`.

Reproduction **[ran]**, inside one `withBoardResponseCache()` scope with a stub
fetch that echoes the `orgoid` it was asked for:

```
asked tenant TENANT_AAAA -> got TENANT_AAAA | network calls so far: 1
asked tenant TENANT_BBBB -> got TENANT_AAAA | network calls so far: 1
asked tenant TENANT_CCCC -> got TENANT_AAAA | network calls so far: 1
```

Exposure today: **latent for this user**. `portals.yml` (1,226 lines) has 0
`provider: adp-myjobs` entries and 0 `myjobs.adp.com` mentions (counted, not
read). It triggers for any installation with two or more ADP myjobs tenants in
one scan, auto-detected or pinned.

Also pre-existing, not from the range: upstream's key includes `maxBytes`,
web-ui's does not.

#### A.4.3 `_ip-guard.mjs` ↔ `security.mjs` `isPrivateOrLoopbackHost`

Upstream exports **[read]**: `providerFetchContext`, `inProviderFetch`,
`isTrustedProxyLookup`, `isBlockedAddress`, `SINKHOLE_ADDRESSES`,
`blockedAddressError`. Users **[read]**: 19 non-test modules import it, among
them `providers/_http.mjs`, `providers/_dns-cache.mjs`, `lib/egress-proxy.mjs`,
`lib/egress-pin.mjs`, `lib/jd-page-fetch.mjs`, `liveness-browser.mjs`,
`verify-portals.mjs`, `robots-check.mjs`, `plugins/_net.mjs`, and five
providers (`eightfold`, `peoplesoft`, `rexx`, `talentlink`, `talents-connect`).

Design difference (pre-existing, documented at `CHANGELOG.md:1450`): upstream
validates the address **at lookup time** inside `providerFetchContext` (a
patched `dns.lookup`), so the address checked is the address dialled; web-ui
pre-resolves in `guardResolvedHost` (`http-json.mjs:66`) and
`makeTimeoutFetch` (`fetch-timeout.mjs:185`), which leaves the window between
its lookup and fetch's own. web-ui says so itself ("defence-in-depth"); the
user-URL path pins the connection in `safe-fetch.mjs`.

In range, `d99f5e41` #7367 rewrote the IPv6 half of `isBlockedAddress` around
`expandV6()` and `normalizeDottedTail()`. Comparison **[ran]** of
`isBlockedAddress` against `isPrivateOrLoopbackHost` on 61 inputs: 22 differ.
Sorted by what can actually reach web-ui's classifier (a `dns.lookup` answer or
`new URL().hostname`, both already canonical):

| Input | Meaning | Upstream | web-ui | Origin |
|---|---|---|---|---|
| `64:ff9b:1::a9fe:a9fe` | NAT64 local-use embedding 169.254.169.254 | block | **allow** | #7367 (in range) |
| `64:ff9b:1::7f00:1` | NAT64 local-use embedding 127.0.0.1 | block | **allow** | #7367 (in range) |
| `64:ff9b:1::1.2.3.4` | NAT64 local-use, public embedded IPv4 | block | allow | #7367 (in range; stricter upstream, not a private bypass) |
| `::ffff:0:7f00:1` (= `::ffff:0:127.0.0.1`) | IPv4-translated, RFC 2765 | block | **allow** | #7367 (in range) |
| `64:ff9b::1.2.3.4` | NAT64 well-known, public embedded IPv4 | block | allow | #7367 (in range; stricter upstream) |
| `2002::7f00:1` | 6to4 embedding `0.0.0.0` | block | **allow** | #7367 (in range; web-ui's regex needs a hextet right after `2002:`) |
| `224.0.0.1`, `239.1.1.1` | IPv4 multicast | block | **allow** | pre-existing |
| `192.0.0.1` | IETF protocol assignments | block | **allow** | pre-existing |
| `ff02::1`, `ff0e::1` | IPv6 multicast | block | **allow** | pre-existing |
| `::1%eth0` | loopback with a zone id | block | allow | pre-existing, **not reachable**: `new URL()` throws `ERR_INVALID_URL` on a zone id and `dns.lookup` never returns one **[ran]** (A.5) |
| `example.com`, `""`, `not-an-ip`, `0177.0.0.1`, `2130706433`, `127.1` | not a resolved literal | block | allow | contract difference, not a gap: upstream's function takes a resolved literal and fails closed; web-ui's takes a hostname. The non-canonical IPv4 spellings are normalised by `new URL()` before web-ui classifies them |

What already agrees **[ran]**: loopback, RFC1918, link-local/metadata, CGNAT,
broadcast, `::`, `::1` in four spellings, IPv4-mapped and IPv4-compatible in
dotted, hex and expanded forms, NAT64 well-known with a private embedded IPv4,
6to4 with a private embedded IPv4, ULA, link-local, and four public addresses.

Severity, in upstream's own words: these forms "reach loopback and the cloud
metadata endpoint **on a host that has a translator**". They are
defence-in-depth gaps, not an open door on a typical host.

#### A.4.4 `_trust-validator.mjs` ↔ `trust-validator.mjs`

Same exports and the same logic **[read]**: `classifyTrustLevel`,
`validateUrl`, `matchesDomainList`, `asciiFoldForHostname`,
`companyMatchesHostname`, `buildTrustValidator`. A named mirror (ADR-0003).

Only `DEFAULT_ATS_ALLOWLIST` differs. Upstream's list has 26 entries, web-ui's 20:

- Added upstream in range, missing in web-ui (exactly the five-line diff):
  `myworkdaysite.com` (`0c362ca5` #7841), `paycomonline.net` (#7731),
  `taleez.com` (#7060), `kula.ai` (#7291), `wellfound.com` (#7353).
- Already upstream before the range, missing in web-ui: `paylocity.com`,
  `careers.hibob.com`, `join.com`, `hirehive.com`, `recruitmentplatform.com`.
- In web-ui only: `comeet.co`, `personio.de`, `personio.com`, `solid.jobs`.

Effect: with `trust_filter` enabled, a posting from a Paylocity, HiBob, JOIN or
HireHive board whose company name is not a substring of the hostname is flagged
`company_domain_mismatch` (−15, "medium" instead of "high"). web-ui has all four
sources. The in-range part is one line (`myworkdaysite.com`); the four
pre-existing entries are the larger miss. → **PORT**.

#### A.4.5 `_html-to-text.mjs` ↔ `html-to-text.mjs`

Upstream exports **[read]**: `DESCRIPTION_CAP`, `HTML_TAG_RE`,
`stripHtmlComments` (new), `replaceScriptStyleBlocks` (new), `htmlToText`,
`visibleText`.

In range, four commits, three of them about **quadratic regexes on text with an
unclosed opener**:

- `aaf14de9` #7289 — `HTML_TAG_RE` excludes `<` inside a tag body.
- `3970a515` #7386 — script/style blocks removed with `indexOf`, not a lazy regex.
- `a4c62eb4` #7384 — adds `stripHtmlComments`, `replaceScriptStyleBlocks`, and
  rewrites `visibleText`; 32 provider files switched to them.
- `d65a2529` #7837 — comment-only in this file; the behaviour change is
  `greenhouse.contentToText()` → `htmlToText(content, { cap: Infinity })`,
  because "on 7,933 public Greenhouse postings, 6,959 ran past the cut".

web-ui's `server/lib/html-to-text.mjs` is **already linear** in its shared
pipeline **[read]**: its `HTML_TAG_RE` excludes `<`, `stripMedia()` skips a tag
name with no closer, and `INPUT_CAP = 200_000` bounds the input. It exports
`DESCRIPTION_CAP`, `INPUT_CAP`, `htmlToText` only.

What web-ui lacks is the **shared** `stripHtmlComments` /
`replaceScriptStyleBlocks` / `visibleText`, so per-source copies still carry the
quadratic patterns **[read]**:

- `/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi` — `sources/agenticjobs.mjs:102`,
  `jd-years.mjs:179`.
- `/<!--[\s\S]*?-->/g` — `sources/itviec.mjs:119`, `senjob.mjs:85`,
  `rexx.mjs:119`, `careerviet.mjs:91,116`, `telegram.mjs:121`,
  `startup-jobs.mjs:184`, `germantechjobs.mjs:190`, `cv-voice.mjs:112`.
- `/<[^>]+>/g` (rescans from every unclosed `<`) — 13 code sites, among them
  `sources/occ.mjs:129`, `neogov.mjs:164`, `applitrack.mjs:149`,
  `hackernews.mjs:123`, `jobbankca.mjs:307`, `jd-years.mjs:183`,
  `jd-parse.mjs:297`, and `routes/pipeline.mjs`, `routes/auto-pipeline.mjs`
  (twice) — 12 files in all.

These sources are mirrored ones and belong to other analysts' slices; recorded
here because the fix is a shared helper. → **PORT the helper** (three exports,
~150 lines, plus upstream's `tests/providers/linear-tag-strip.test.mjs` cases).

#7837 (whole Greenhouse body) has a web-ui counterpart to close **[read]**:
web-ui's `sources/greenhouse.mjs:157–158` still calls `htmlToText(content)` with
the default `cap = DESCRIPTION_CAP` (4,000), where upstream now passes
`{ cap: Infinity }` (`providers/greenhouse.mjs:251`). The cut matters in web-ui
for the same reason it mattered upstream: `en-scanner.mjs` runs its optional
`content_filter` over `description ?? snippet` (`:914`, `:170`) and
`parseYearsRequirement` walks the whole description (`:726`), so wording that
sits at the end of a long Greenhouse JD — upstream measured 6,959 of 7,933
postings past the cut — is not seen. The server-side 4,000-char wire cap
(v1.271.12) is separate and stays. → **PORT (one line)**; it rides with the
`greenhouse.mjs` slice.

#### A.4.6 `_config-utils.mjs`

Exports **[read]**: `intInRange` (pre-range), `hasControlChar` (new,
`9f75f1b2` #7668/#7742), `boundedPositiveInt` (new, `ed9d4b8b` #7676). Both new
ones are behaviour-preserving refactors that moved existing per-provider copies
into one module.

web-ui has no shared module; it has private copies **[read]**: `intInRange` in
`mycareersfuture`, `adp-myjobs`, `adp-workforcenow`, `ultipro`, `sitemap`,
`vdab`; `boundedPositiveInt` in `computrabajo`, `magneto`; `hasControlChar` in
five route files (`stats`, `assessments`, `runners`, `outcome`, `tracker`).
→ **NO-PORT** as a file; optional dedup.

#### A.4.7 `_connection-scope.mjs` and `_tls-connect.mjs`

- `_connection-scope.mjs` exports `currentConnectionScope`, `withConnectionScope`,
  `withAbortScope`, `currentAbortSignal`, `_resetConnectionScopeForTests`. Its
  only in-range change wires `createDirectConnect()` into the per-board
  `undici.Agent`. web-ui: documented no-port (no reverse-ATS sweep). → **NO-PORT**.
- `_tls-connect.mjs` (new) exports `createDirectConnect`, `directConnect`: an
  undici-compatible `connect(opts, callback)` built on `node:net`/`node:tls`
  that omits `ALPNProtocols`. The header records the finding: "Cloudflare WAFs
  on Workday CXS endpoints challenge ClientHellos that advertise
  `ALPNProtocols: ['http/1.1']` with HTTP 429, while standard `node:https`
  (which omits ALPNProtocols) receives 200 OK (#7785)". Users upstream:
  `_http.mjs`, `_connection-scope.mjs`.
- web-ui has **no ALPN handling** (`rg -i ALPN server/` → nothing) **[read]**.
  `sources/workday.mjs` walks CXS endpoints with built-in fetch and works around
  Cloudflare with browser-like headers (`:288–300`). `safe-fetch.mjs` already
  uses `node:https` directly and so is ALPN-free by construction.
- `undici` is not a web-ui dependency (`safe-fetch.mjs:25–31` records the
  "no new runtime deps lightly" rule), and Node's built-in fetch does not let
  you set the connector. The fix needs either the `undici` package as a
  dispatcher or a `node:https` transport for Workday CXS
  POSTs. **Latent for this user [read]**: `portals.yml` has **no active
  Workday board** — its only `myworkdayjobs.com` mention is a comment
  ("fallback only"), so nothing this installation scans today is exposed.
  web-ui's own `workday.mjs:22` already classes 429 as "CAPTCHA or
  tenant-not-public", i.e. it meets the symptom but attributes it to the
  tenant. Not reproduced live: it needs a tenant that is being challenged at
  this moment, upstream names none, and a negative result on an unchallenged
  tenant would prove nothing. → **PORT-CONCEPT, defer** the implementation
  until a Workday board is configured or a 429 is observed; take upstream's
  `tests/providers/tls-alpn.test.mjs` (382 lines) when it is picked up.

#### A.4.8 `local-parser.mjs`

Exports **[read]**: `normalizeParserJob` and the default provider object
(`detect` / `fetch`), which runs a user's own parser script for `parser:` entries. The single in-range
commit `7d11e093` #7170 lets a private parser live in the data root's `local/`
folder (a plugin install replaces the code root on update), resolves each
validated path to an absolute one, and runs it with that root as cwd.
web-ui: no equivalent (`rg -i 'local-parser|execFile' server/` → only
`runner.mjs`, `cv-import.mjs`, `routes/batch.mjs`, which spawn parent scripts).
→ **NO-PORT** (CLI-only plugin surface), but record the reason.

#### A.4.9 `_types.js` and `ADDING_A_PROVIDER.md`

No runtime code. `_types.js` is the JSDoc typedef of `Job`/`Provider`; in range
it gains `workplaceType`, `locations`, `country`, `employmentType`,
`department`, `team`, salary `period`/`posted`, `listingIdentity`,
`queryScope`, `fetchConcurrencyGroup`. `ADDING_A_PROVIDER.md` documents the
same fields plus `providerStats` (per-source drop counts). web-ui has no
authoring guide of its own. → **NO-PORT as files**; the fields are ports to the
individual sources that produce them (other slices).

### A.4.10 Behaviour table — upstream transport vs web-ui transport

| Behaviour | Upstream at `upstream/main` | web-ui | Verdict |
|---|---|---|---|
| Default timeout | `CAREER_OPS_HTTP_TIMEOUT_MS`, fallback 10 000 ms, validated 1…2^31−1 | same env, fallback 60 000 ms, same validation (`fetch-timeout.mjs:45`) | no gap; 60 s is a recorded choice (v1.68.1) |
| Body inside the timer | yes (`consume` under the timer) | yes (`armBodyDeadline`) | no gap |
| Redirects | `redirect: 'error'` by default, never followed | helpers default to `'error'`; `makeTimeoutFetch` follows by hand: https only, no private host, ≤5 hops | design difference, not a gap |
| Private-address guard | at lookup time (rebind-safe) + literal check | pre-resolve, fail-closed, every answer; window remains on the scanner path | pre-existing, documented |
| IPv6 transition forms | #7367 group-based | regex-based | **gap, in range** — A.4.3 |
| IPv4/IPv6 multicast, 192.0.0.0/24 | blocked | allowed | pre-existing gap |
| Cache key | method + URL + all headers + maxBytes + body | method + URL + credential headers + body | **gap, in range** (#7215) + pre-existing maxBytes — A.4.2 |
| Header set | `user-agent` default unless set; `accept-encoding: gzip, deflate, br` | `accept-encoding` pinned; no default UA in the transport | minor |
| Cloudflare challenge | named on the error; never retried (#7195) | not read; 429/503 retried | **gap, in range** |
| Blocked address not retried | `err.code` or `err.cause.code` (#7368) | `ssrfRefused` in the two shared retry helpers only; 17 per-source retry loops inline the old classification | partial gap, in range |
| `response_too_large` not retried | yes | yes in `fetchJsonWithRetry`; not in `fetchTextWithRetry` (text bodies are uncapped there) | pre-existing deviation |
| TLS | no `ALPNProtocols` on direct undici (#7785) | built-in fetch | **gap, in range** — A.4.7 |

On the per-source loops **[read]**: `adp-workforcenow`, `applitrack`, `bwi`,
`computrabajo`, `eploy`, `itviec`, `jazzhr`, `jobbankca`, `magneto`, `neogov`,
`occ`, `paylocity`, `peoplesoft`, `taleo`, `techinasia`, `ultipro`,
`zoho-recruit` each define `transient` as `status === undefined || 429 || >= 500`
(with the redirect-refusal exclusion); none checks `ssrfRefused`, and only
`occ` and `computrabajo` mention `cf-mitigated` at all.

### A.5 Live check

Method **[live]**: Node v22.21.1 `fetch`, one unauthenticated GET per URL,
redirects not followed, a Chrome-like User-Agent, from this machine at
2026-11-28T19:16–19:17Z (Vercel's edge reported `fra1`). A single vantage point
at a single moment: it shows what a scanner sees from here, not a guarantee.

| Target | Result | Reading |
|---|---|---|
| `agentic-engineering-jobs.com/api/v1/jobs?page=1` | **HTTP 404**, 107 B, `server: Vercel`: "The deployment could not be found on Vercel. DEPLOYMENT_NOT_FOUND" | **The Agentic Engineering Jobs board is not answering.** |
| same, site root `/` and `/api/v1/openapi.json`; API again with a non-browser UA | all three **HTTP 404**, same 107 B body | Not a path move and not a UA block: the whole domain has no deployment attached on Vercel. |
| `echojobs.io/api/jobs` | **HTTP 429**, 21 KB HTML, `server: Vercel`, no `cf-mitigated` header | Matches upstream's retirement note ("Vercel bot-protection checkpoint"). Dead for scanners. |
| `www.jobs.cz/prace/?q[]=python` | **HTTP 200**, 249,645 B; the page reports "Našli jsme 234 nabídek" | Alive; the result-count line upstream's parser reads is present. |
| `www.prace.cz/nabidky/?q=python` | **HTTP 200**, 577,203 B; upstream's own `extractResults()` run on the page returned `{chunks: 1, ok: true, total: "54", items: 40}` | Alive, and the Next.js RSC contract the provider reads holds live (54 offers for "python", 40 on page 1). |
| `careers-content.clearcompany.com/js/v1/career-site.js` | **HTTP 200**, `application/javascript`, 13,808 B | The career-site widget script is served. |
| `careers-api.clearcompany.com/v1/<nil GUID>?pageIndex=0&pageSize=1` | **HTTP 404**, empty body | The API host answers (404 for an unknown site id). **A real tenant board was not checked** — none is known to this analyst and the registry holds no ClearCompany row. |
| `zucchetti.intervieweb.it/it/career` (a tenant upstream measured) | **HTTP 200**, 675,324 B; 30 `intervieweb.it/jobs/` link matches; the `url-for-announces` input is present | Alive; the page carries the posting links and the paging config the provider reads. |
| `boards-api.greenhouse.io/v1/boards/physicsx/jobs` | **HTTP 200**, 44 jobs; first `absolute_url` is on `job-boards.eu.greenhouse.io` | Confirms upstream's `moved` retirement: the board answers, and its postings name the EU host. |
| `boards-api.greenhouse.io/v1/boards/speechmatics/jobs` | **HTTP 200**, 8 jobs; first `absolute_url` on `job-boards.eu.greenhouse.io` | Same. |

What this changes:

- **`agenticjobs` / `agentic-jobs` — the board looks dead today.** Upstream still
  lists it as an active API board (`docs/SUPPORTED_JOB_BOARDS.md:13`) and
  touched it on 2026-11-20 without a retirement. web-ui's `agenticjobs` source
  pins the same host, so a scan today gets `HTTP 404` on page 1 and throws. Not
  an upstream-sync item — nothing in the range retires it — but it decides the
  verdict on the #7384 port (A.6).
- **pracecz is alive and its contract holds**, so a port would work; the
  recommendation is still driven by whether Czechia is in scope.
- **echojobs** stays retired, now confirmed from here.

**Side finding, outside this slice — web-ui still ships `torre`, which upstream
retired on 2026-10-11.** Upstream `providers/torre.mjs` is a retirement stub
(#4859; commit `95709261`): "The public opportunity search … now answers HTTP
400 `{"meta":{"message":"Invalid request"}}` to every body, including `{}`";
the range only deletes its dead code (`d08554ea`, the same chore as echojobs).
web-ui has `torre` in both the source and the adapter list, pointed at
`POST https://search.torre.co/opportunities/_search` (`sources/torre.mjs:51`),
and its CHANGELOG records only the addition (`:2126–2129`) **[read]**.
**[live]** one `POST {}` to that endpoint at 19:32Z returned **HTTP 400
`{"meta":{"message":"Invalid request"}}`**. The user's `portals.yml` has no
`torre` entry (counted), so it costs nothing unless the source is selected in
the scan dropdown. For whoever owns the `torre` slice: **retire or record**.

Zone ids **[ran]**: `new URL('http://[::1%eth0]/')` (and the `%25`-encoded
form, and `fe80::1%25eth0`) all throw `ERR_INVALID_URL`, so the `::1%eth0` row
of A.4.3 cannot reach web-ui's classifier through URL parsing, and
`dns.lookup` never returns a zone id. Not reachable; the row stands as a
contract difference only.

### A.6 Task A recommendations

| Item | Verdict | Size |
|---|---|---|
| Board cache keyed by every request header (#7215) | **PORT** — correctness bug, reproduced | ~10 lines + upstream's `tests/providers/http-cache.test.mjs` case |
| `isPrivateOrLoopbackHost` transition forms (#7367) | **PORT** — defence in depth | ~60 lines |
| Cloudflare-challenge classification (#7195) in `http-json.mjs` + the 17 per-source loops | **PORT** | ~25 lines shared, then dedup the loops onto it |
| Blocked-address and challenge classification in per-source loops (#7368) | **PORT** (same touch as above) | included |
| `_tls-connect` / ALPN (#7785) | **PORT-CONCEPT — defer** (latent here: no active Workday board; needs `undici` or a `node:https` path) | design first; upstream test is 382 lines |
| trust-validator allowlist | **PORT** — 1 in-range entry + 4 pre-existing | 5 lines |
| Shared `stripHtmlComments` / `replaceScriptStyleBlocks` / `visibleText` (#7384/#7386/#7289) | **PORT** helper; then per-source swaps | ~150 lines |
| Greenhouse whole body (#7837) | **PORT** — web-ui's `content_filter` and years parsing miss the end of long JDs | 1 line |
| `agenticjobs.stripHtml` (#7384) | **Decide first: retire or keep.** The board's domain answered HTTP 404 `DEPLOYMENT_NOT_FOUND` on 2026-11-28 (A.5); port only if kept | 2 lines once the helper exists |
| `agenticjobs` `MAX_RESULTS` 200 vs upstream 2000 | fork divergence — **defend or align, decide** | — |
| `_config-utils`, `_connection-scope`, `local-parser`, `_types.js`, `ADDING_A_PROVIDER.md` | **NO-PORT**; write the reasons in the release Notes (ADR-0003 rule 2) | — |
| `echojobs` | **NO-PORT** (retired both sides) | — |
| `clearcompany` | **PORT (optional)** | ~245 lines |
| `inrecruiting` | **NO-PORT (default)** | ~340 lines if wanted |
| `jobscz`, `pracecz` | **NO-PORT (default), PORT if Czechia is in scope** | ~215 + ~250 lines |

---

## Task B — the `employers/` registry

### B.1 What it is

**Pure data plus its own documentation and schema. No code lives in the
directory.** **[read]**

```
employers/
├── README.md               the rules (row format, contribution, validation, removal)
├── LICENSE                 CC BY 4.0
├── THIRD_PARTY_NOTICES.md
├── OWN_DOMAIN_CONTRIBUTORS
├── CHANGELOG.md            one credit line per contribution
├── schema.json             JSON Schema of a row and of a manifest
├── contributions/          one manifest (JSON) per contribution
└── boards/<ats>/<initial>.ndjson
```

At `upstream/main`: 519 `.ndjson`, 198 `.json` (schema + 197 manifests), 3 `.md`,
`LICENSE`, `OWN_DOMAIN_CONTRIBUTORS`. No `.mjs`/`.js`. There is no `inbox/`
directory at the tip (it exists only while contributions wait).

A row is one JSON object per line: `{"ats","region"?,"board","workday_host"?,"careers_url","name","website"?,"countries"?,"source","contribution","added","retired"?,"retired_reason"?}`.
`careers_url` is the unique key and must equal `buildBoardUrl()` of the other
fields. A retired row is **never deleted**: it stays with `retired: true` and a
reason (`gone`, `owner_request`, `moved`, `duplicate`, `policy`), "so the same
board cannot be added again by another contribution".

Size in the range: `720 files changed, 47146 insertions(+), 42 deletions(-)`
(679 A, 41 M). The registry held **53 rows in 37 files at `eaa74c4b`** and
**43,264 rows in 519 files at `upstream/main`** — 422 retired, 42,842 live —
9.4 MB of ndjson (the registry's own CI warns at 25 MB).
Essentially the whole registry is new in this range (102 commits touch it).

19 ATS directories hold rows: applicantpro, ashby, breezy, greenhouse, homerun,
jazzhr, join, lever, oraclecloud, personio, phenom, pinpoint, recruitee,
rippling, smartrecruiters, successfactors, teamtailor, workable, workday.

### B.2 The code that consumes it (all outside `employers/`)

`git grep -l 'employers/' upstream/main -- '*.mjs'` → 25 files, 13 outside `tests/` **[read]**:

| File | Role |
|---|---|
| `lib/ats-board-url.mjs` | the one definition of a board's canonical URL (`buildBoardUrl`, builders, regexes) — dependency-free; it only **builds**, and mentions `employers/` in comments |
| `discover-ats.mjs` | ATS discovery; builds probe candidates with `BOARD_URL_BUILDERS`, re-exports `buildBoardUrl` and `SLUG_RE`. Unchanged in the range; mentions `employers/` only in a comment — it does not read the registry |
| `seeds/employers-import.mjs` | also exports **`parseBoardUrl(raw)`** (`:251`), the URL → `{ats, board, …}` reader the importer and `employers-gap.mjs` use |
| `employers-gap.mjs` | **new in range** (#7688): lists boards in the user's own files that the registry lacks |
| `seeds/employers-validate.mjs`, `employers-fold.mjs`, `employers-import.mjs`, `employers-inbox.mjs` | validator, inbox fold, importer, inbox reader — CI gate and maintainer tools |
| `lib/update-manifest.mjs` | the updater ships `boards/`, manifests, `LICENSE`, notices to installs |
| `plugins/h1b-sponsor/check.mjs`, `plugins/h1b-sponsor/lib/api.mjs`, `providers/careerpuck.mjs` | read registry rows for their own purposes |
| `test-all.mjs`, `validate-system-paths-coverage.mjs` | harness / coverage listing |

The README is explicit about the scanner's relationship to the registry: "An
install uses its copy only to compare …; **the scanner does not read boards
from it**." It is a pointer list (employer → ATS → board); postings are always
read from the employer's own board.

### B.3 The named commits

| Commit | Date | What it does to the registry |
|---|---|---|
| `2ade03bc` #7530 | 2026-11-21 | admits **avature** (`<id>.avature.net`), **clearcompany** (career-site GUID on the vendor API host), **jobvite** (company path on `jobs.jobvite.com`), **eightfold** (`<id>.eightfold.ai`), **adp-myjobs** (site path on `myjobs.adp.com`). Builder, importer, validator, schema and README; no rows yet. |
| `8864d68c` #7531 | 2026-11-21 | admits **successfactors-classic** as `label/eu\|com/company`. No rows yet. |
| `9f8396d3` #7533 | 2026-11-21 | admits **oraclecloud** as `host/siteNumber`; a careers site on the company's own domain is not admitted. 16 rows. |
| `84adbe7f` #7688 | 2026-11-23 | adds `employers-gap.mjs` (+330 lines) and its test; README "Boards your install knows"; the registry now ships with each release (`lib/update-manifest.mjs` +14). |
| `0f928ddd` #7697 | 2026-11-23 | admits **csod** as `tenant/site/corp` with reserved and test tenants refused. No rows yet. |
| `e1987a97` #7942 | 2026-11-28 | retires 50 rows (B.4) |

Each "admit" commit changes `lib/ats-board-url.mjs` (+16, +28, +25, +32
lines) and the seed tools; only #7533 brought rows with it. The registry's
admission rule and the URL builder are one definition, so a row and a
discovered board cannot drift apart.

### B.4 #7942 in detail

Commit `e1987a97` (the tip), "chore(employers): retire 50 boards that no longer
exist at their source (#7942)". Message **[read]**: "Each board answered 404
(410 on one system) to two checks more than an hour apart." A follow-up in the
same PR: "two of the retired boards moved, they are not gone — BuildOps and
Thoughtworks left Greenhouse for a board on another system that the registry
already lists."

Stat: 31 files, **50 insertions / 50 deletions** under
`employers/boards/<ats>/<initial>.ndjson`. A row is one line, so this is 50
rows rewritten in place, none deleted — the retirement protocol of the README.

Parsed from the diff **[read]**: 50 rows, all `retired: true`; by reason
`gone` 48, `moved` 2; by ATS ashby 15, greenhouse 18, join 2, lever 14,
personio 1.

**What a "board" is here: an employer career-site row** — one tenant on an ATS
(e.g. `https://jobs.ashbyhq.com/browserbase`) — **not a provider slug**. The
provider slugs behind them (ashby, greenhouse, join, lever, personio) are
untouched and remain live upstream.

The 50 (ats | board | name | reason):

- **ashby (15):** aditude | Aditude; boam | Boam AI; browserbase | Browserbase; cernel | Cernel; complement | Complement; genmo | Genmo; intrinsic-safety | Variance; linkt | Linkt; magical | Magical; nectar-social | Nectar; norm-ai | Norm Ai; p2p.org | P2P.org; prophecygov | Prophecy Gov; seismic-change.com | Seismic; tribalhealthconnections | Tribal Health Connections — all `gone`.
- **greenhouse (18):** aperaaiinc | Apera AI; axiad | Axiad; blockrenovation | Block Renovation; brightsign | BrightSign; **buildops | BuildOps (`moved`)**; getscale | GetScale; gropyus (eu) | GROPYUS; growe (eu) | GROWE; growetalents (eu) | Growe Talents; inorsa | Inorsa; phiture, phiture2, phitureinc (eu) | Phiture GmbH / Inc; pilotbase | Pilotbase; policysaverinsurance | Policy Saver Insurance; shein | SHEIN; shorelightllc | Shorelight; **thoughtworks | Thoughtworks (`moved`)** — the other 16 `gone`.
- **join (2):** alestetics | alestetics® GmbH; cra | CR Assekuranz Makler GmbH — `gone`.
- **lever (14):** curio.gg | Curio; invohealthcare | Invo Healthcare; joyrideautos | Joyride Autos; lahaus | La Haus; mednow | Mednow; mirai-foods | MIRAI FOODS; momenti-inc | Momenti; quixel | Quixel; secureframe | Secureframe; spine-media | Spine Media; tonic | Tonic; trackvfx | Track VFX; vedatechlabs | Veda; waterfall | Waterfall — all `gone`.
- **personio (1):** hoerzentrum-boehler | Hörzentrum Böhler — `gone`.

**Upstream data-hygiene gap [orchestrator]:** none of `parloa`,
`getyourguide`, `diabeloop`, `Naturgy (C0000880172P)` appears in the #7942
diff, nor anywhere under `employers/` at `upstream/main` — four companies that
are in the parent's `portals` template are absent from upstream's own registry.
A test in the parent (`tests/portals-template-in-registry.test.mjs`) compares
the template against `HEAD^1`; on the fork's merge commit it therefore reports
those four.

### B.5 Cross-check against web-ui

- **Sources and adapters:** none affected. The 50 are tenant rows on five ATS;
  `ashby`, `greenhouse`, `join`, `lever`, `personio` are all live in web-ui
  (present in both `webui-sources.txt` and `webui-adapters.txt`) and none was
  retired upstream.
- **web-ui tree** (`rg` over the working tree, code, tests, docs; no
  `node_modules`) **[read]**: no hit on any retired board's host + path. Keyed
  on the employer *name* there is one: `docs/portals-examples.md:171–173`
  still uses Browserbase as its worked example —
  `careers_url: https://www.browserbase.com/careers`,
  `api: https://api.ashbyhq.com/posting-api/job-board/browserbase?includeCompensation=true` —
  and `browserbase` on Ashby is one of the 50 (`gone`, 404 at source).
  `README.md:338` lists "Browserbase" among example companies. Both are prose
  examples, not configuration; the example is now stale.
- **User's `portals.yml`** (matched by URL, contents not read) **[read]**: 0 of
  the 50.
- **Whole range, all 422 retired rows** (reasons: moved 260, policy 80, gone
  66, duplicate 16), matched by URL against both targets **[read]**: 0 hits in
  the web-ui tree; **2 hits in `portals.yml`**, both `greenhouse` rows retired as
  `moved`:
  - `:605  careers_url: https://job-boards.greenhouse.io/speechmatics`
  - `:897  careers_url: https://job-boards.greenhouse.io/physicsx`

  These come from `5d1d5a4c` #7411 (2026-11-19), which retired 258 Greenhouse
  rows that had been listed twice: "The board's own postings name the EU host,
  so the us row is retired with `retired_reason: moved`." The EU rows
  (`job-boards.eu.greenhouse.io/physicsx`, `…/speechmatics`) are live in the
  registry. For scanning this is benign: upstream and web-ui both fetch
  `boards-api.greenhouse.io/v1/boards/<slug>/jobs` regardless of the
  job-boards host (`providers/greenhouse.mjs:106`,
  `web-ui/server/lib/portals/adapters/greenhouse.mjs:113`), and the slug is
  unchanged. Confirmed **[live]** (A.5): both boards answer that API today —
  physicsx 44 jobs, speechmatics 8 — and the first posting of each names
  `job-boards.eu.greenhouse.io`, which is exactly upstream's reason for the
  `moved` retirement.

Note that `web-ui/` is not tracked by the parent's git (0 entries at
`upstream/main` and at `HEAD`; it has its own `.git`), so cross-checks were run
against the working tree.

### B.6 What the parent offers programmatically vs web-ui's `discover-ats.mjs`

#### The parent side

**`lib/ats-board-url.mjs`** — dependency-free, **+270 / −5 in the range**,
9 exports → 38. **[read]**

- Already at `eaa74c4b`: `SLUG_RE` (`/^[A-Za-z0-9._-]+$/`, mixed case on
  purpose — Ashby ids are case-sensitive), `BOARD_URL_BUILDERS` with **11**
  vendors (greenhouse, ashby, lever, workable, smartrecruiters, rippling, join,
  recruitee, breezy, bamboohr, pinpoint), `REGIONAL_BOARD_URL_BUILDERS`,
  `REGIONS`, `WORKDAY_HOSTS`, `WORKDAY_SEGMENT_RE`, `WORKDAY_INSTANCE_RE`,
  `BOARD_ATS`, `workdayBoardUrl`, `buildBoardUrl`.
- Added in range: **19 more builders** (applicantpro, hibob, hirehive, homerun,
  jazzhr, keka, personio, prevueaps, schoolspring, taleez, teamtailor,
  trakstar, turbohire, zoho-recruit, avature, clearcompany, jobvite,
  eightfold, adp-myjobs); optional regions (`OPTIONAL_REGION_BOARD_URL_BUILDERS`,
  `regionsOf` — Personio `.com`, seven Zoho Recruit data-centre domains);
  subdomain-board rules (`SUBDOMAIN_ATS`, `DNS_LABEL_ATS`, `SUBDOMAIN_LABEL_RE`,
  `SUBDOMAIN_RESERVED_LABELS`, `isSubdomainBoard`); `CLEARCOMPANY_SITE_RE`,
  `ADP_MYJOBS_RESERVED`; three multi-coordinate builders with their regexes
  (`successfactorsClassicBoardUrl`, `csodBoardUrl`, `oraclecloudBoardUrl`);
  own-domain rules (`OWN_DOMAIN_ATS`, `OWN_DOMAIN_MARKS`, `OWN_DOMAIN_HOST_RE`,
  `VENDOR_DOMAINS`, `isOwnDomainHost`, `ownDomainBoardUrl`); `BOARD_ATS`
  12 → 37.
- `buildBoardUrl({ ats, region, board, workday_host })` → the canonical URL, or
  `null` when a coordinate does not fit. Samples **[ran]**:
  greenhouse/us/vercel → `https://job-boards.greenhouse.io/vercel`;
  greenhouse/eu → `https://job-boards.eu.greenhouse.io/vercel`;
  lever/eu → `https://jobs.eu.lever.co/acme`;
  personio/com → `https://acme.jobs.personio.com`;
  workday `nvidia/wd5/NVIDIAExternalCareerSite` →
  `https://nvidia.wd5.myworkdayjobs.com/NVIDIAExternalCareerSite`;
  csod `acme/4/acme` → `https://acme.csod.com/ux/ats/careersite/4/home?c=acme`;
  adp-myjobs `ExampleSite` → `https://myjobs.adp.com/ExampleSite/cx/job-listing`.

**Detector functions.** There is no "which ATS is this URL?" function in
`lib/ats-board-url.mjs` — it only builds. The reader is **`parseBoardUrl(raw)`,
exported from `seeds/employers-import.mjs:251`** (URL → `{ats, region?, board,
workday_host?}`), used by the importer and by `employers-gap.mjs`. The
scanner's own detectors are the providers' `detect()` functions.

**`discover-ats.mjs`** — **unchanged in the range** (0-line diffstat). It
imports `BOARD_URL_BUILDERS` and `SLUG_RE` from the lib, re-exports
`buildBoardUrl` and `SLUG_RE`, and mentions `employers/` **only in a comment**
(`:73`): it does not read the registry. 22 exports, among them `deriveSlug`,
`parseCompanyInput`, `buildCandidateUrls`, `parseWorkdayHint`,
`buildWorkdayCandidates`, `probeVendor`, `resolveWorkday`, `resolveCompany`,
`partitionBlacklisted`, `runDiscovery`, `insertIntoTrackedCompanies`.

**`employers-gap.mjs`** — new, 330 lines, a CLI. It reads the user's own files
(`portals.yml`, `data/pipeline.md`, `data/scan-history.tsv`, optionally
applications and reports), sends every URL through `parseBoardUrl()`, and lists
boards no registry row has (retired rows included); by default it then asks each
one, through the scanner's provider, whether it lists jobs now. `--out` writes
board addresses only. Exports: `NOT_PUBLIC_RULES`, `NOT_PUBLIC_NAME`,
`notPublicReason`, `readBoard`, `urlsIn`, `slugKey`, `loadRegistrySlugs`. It is
a contribution tool: its output is what a user would send upstream.

**`scan-ats-full.mjs`** (the reverse sweep, +207/−40 in range) is **not** in the
list of files that mention `employers/` — the sweep does not read the registry
either.

#### The web-ui side

**`server/lib/discover-ats.mjs`** (325 lines) **[read]**:

- `VENDORS` = **greenhouse, ashby, lever** — three, all on the US host.
- `SLUG_RE = /^[a-z0-9-]+$/` — lowercase only, no dots (upstream's is mixed
  case and allows dots).
- `deriveSlugs(name)` → up to two guesses (hyphenated, concatenated);
  `buildProbeUrl(vendor, slug)`; `discoverAts(name)` → at most 3 × 2 live GETs
  through `safeGet` and the real adapter (`resolveAdapter`), `MAX_PROBES = 12`,
  returning `{ vendor, label, slug, careers_url, jobCount }`.
- `renderPortalEntry`, `insertIntoTrackedCompanies`,
  `isDuplicateCompany` write a snippet into `tracked_companies:`.
- `KNOWN_CAREERS_HOSTS` is exactly those three hosts, and the file says a
  tracked-company write may reference no other.
- Workday is deliberately absent (the file explains: a name alone cannot derive
  the site).

So web-ui's discovery reaches one kind of board: a US-host Greenhouse, Ashby or
Lever board whose id is the company name lowercased in one of two spellings. It
cannot reach EU-host boards, case-sensitive Ashby ids (`AlephAlpha`, `DeepL`),
subdomain vendors (Personio, Recruitee, Breezy, BambooHR, …), any
multi-coordinate board (Workday, CSOD, Oracle, SuccessFactors classic), or a
site on a company's own domain.

**`tracked_companies`** is where web-ui keeps employer → ATS → board today:
one user-authored row per employer (`name`, optional `provider:` pin,
`careers_url:` / `api:`), and each adapter's `matches(company)` resolves it by
pin or by careers-URL host rule, then `buildEndpoint(company)` (read in the
`agenticjobs` and `adp-myjobs` adapters). There is no cross-company index and
nothing that knows whether a board still exists.

#### How well the registry's contents fit web-ui **[ran]**

| Measure | Value |
|---|---|
| ATS admitted upstream (`BOARD_ATS`) | 37 |
| of which web-ui has both a source and an adapter | 33 — missing `homerun`, `taleez`, `clearcompany`, `successfactors-classic` |
| ATS that actually hold rows | 19 |
| of which web-ui can read | 18 (all but `homerun`, 283 rows) |
| admitted ATS with **zero** rows | 18 — bamboohr, hibob, hirehive, keka, prevueaps, schoolspring, taleez, trakstar, turbohire, zoho-recruit, avature, clearcompany, jobvite, eightfold, adp-myjobs, successfactors-classic, csod, peoplesoft |
| rows / size | 43,264 rows (42,842 live), **9.4 MB** of ndjson (CI warns at 25 MB) |

### B.7 Recommendation

**PORT-CONCEPT (narrow) for one use; NO-PORT for the registry itself and for
all of its tooling.**

**NO-PORT**

- **The registry as something to copy or mirror.** The parent's own scanner
  does not read it (README: "the scanner does not read boards from it"); the
  features built on it — `employers-gap`, importer, validator, inbox fold, the
  release manifest — are maintainer and CLI surfaces; web-ui has no reverse-ATS
  sweep (the standing documented no-port). It is also still moving: 53 → 43,264
  rows in 16 days, 422 rows retired, 18 ATS admitted with nothing behind them.
  Redistribution would carry the CC BY 4.0 attribution terms.
- **Retired-row mechanics.** Their only scan-relevant signal — "a board you
  track is gone or moved" — touched 2 of this user's rows in the whole range,
  both benign (B.5).
- **`lib/ats-board-url.mjs` as a module.** web-ui adapters already own
  `buildEndpoint`; nothing in web-ui consumes a generic builder today.
- **Record it** in the release Notes under ADR-0003 rule 2.

**PORT-CONCEPT — decide with the user; build only if "find employers to track"
is a wanted web-ui feature**

1. **Registry lookup in `discoverAts(name)`.** Before guessing slugs and
   probing, look the name (and website) up in `employers/boards/*.ndjson`,
   which is already on disk in the parent checkout web-ui treats as read-only,
   and return the row's exact `ats`, `board`, `region`, `careers_url`, skipping
   `retired: true`. This is the one thing the registry gives web-ui that it
   cannot get today: boards on 18 more ATS, EU hosts, case-sensitive Ashby ids
   and Workday coordinates, with **no network probe**. Cost: a ~60–80-line lazy
   reader with an mtime-keyed cache (43k rows, 9.4 MB), a name normaliser, and
   — the real design work — widening the explicit-add write path, which today
   accepts only three US careers hosts (`KNOWN_CAREERS_HOSTS`). Every registry
   `careers_url` is on a vendor host from a closed list, so the SSRF surface
   grows only by those hosts, each of which still needs a web-ui adapter to be
   scannable (33 of 37 today). Fall back to the existing probe path when there
   is no row. Caveats: a row is "checked live" on the day it was contributed,
   not after; and the path is `PROJECT_ROOT/employers/boards`, which is the
   parent checkout only when that is the project root.
2. **Retirement hint on `tracked_companies` (optional, only with 1).** Mark a
   row whose `careers_url` is retired upstream: `gone` → probably dead,
   `moved` → offer the live row's URL. For this user that is two rows, both
   `moved`, neither needing action — low value on its own.

If the answer is no, Task B is a NO-PORT in full.

### B.8 Resolved items and what was not checked

Closed in this pass: the live check (A.5), web-ui's Greenhouse cap (A.4.5),
the zone-id reachability (A.4.3), whether this installation is exposed to the
ALPN issue (A.4.7 — it is not), and the two `moved` boards (B.5).

Deliberately **not** checked, with the reason:

- A real ClearCompany tenant board — none is known and the registry holds no
  row; only the API host and the widget script were probed.
- Whether a Workday CXS endpoint challenges web-ui's ClientHello — needs a
  tenant that is being challenged now; upstream names none, and this
  installation tracks no Workday board.
- The four template companies' absence from the registry and the `HEAD^1`
  behaviour of `tests/portals-template-in-registry.test.mjs` are taken from
  the orchestrator; only the test's header (which states the `HEAD^1` base and
  "only companies new against the base … are checked") was read here.
- Where ClearCompany's employers are — "US" is general knowledge about the
  vendor, not something read in either repo.
