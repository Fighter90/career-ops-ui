# SPEC — parent-sync wave of 2026-11-28 (upstream `eaa74c4b..e1987a97`, executed by the agent swarm)

- **Status:** In progress
- **Release:** the swarm's patch releases, one per task, from v1.271.17 upward (each cycle ships its own version, tag and prod deploy — `scripts/swarm/README.md`)
- **Related:** ADR-0002 (defend fork divergences), ADR-0003 (mirror vs relay), ADR-0004 (liveness tiers); fork merge `d40707c2` on `Fighter90/career-ops`; web-ui PRs #651 (Remote QA runner pin) and #652 (secrets on the `production` environment); `.claude/skills/parent-sync/SKILL.md`; scope reports in [`2026-11-28-parent-sync-wave/`](2026-11-28-parent-sync-wave/README.md)
- **Owner:** Fighter90

## Goal

Everything the parent gained between `eaa74c4b` and `e1987a97` (703 commits) that matters to a web-ui user is ported, gated and
shipped: 16 new scan sources, the correctness and security fixes to the mirrored sources and libraries, and nothing else —
every deliberate non-port is written down with its reason.

## Context

- The fork `Fighter90/career-ops` was 703 commits behind `career-ops-hq/career-ops`. It was merged as `d40707c2`
  (6 conflicts, all in fork-divergent files; ADR-0002 markers verified after the merge: telegram-channel Cyrillic
  boundaries ×22, `providers/telegram.mjs`, `hermes` in `web/src/lib/clis.ts`, `vpFixtureEnv` ×9). Parent suite on
  Node 22: 27 276 passed, 11 failed — 6 load flakes (green in isolation), 3 environment (no `tectonic`, no
  `web/node_modules`), 1 merge-shape artifact (`portals-template-in-registry` compares against `HEAD^1` and finds four
  template companies absent from upstream's own registry). Fork CI after the push: CodeQL ✓, Web CI ✓.
- Range content: 409 fix / 137 feat / 62 chore; `providers/` 20 added (16 providers + 4 helpers), 101 modified;
  `employers/` grew from 53 to 43 264 rows (pure data).
- web-ui contract facts the classification rests on (verified in code, see the scope reports): the EN scan walks
  `tracked_companies` through `ALL_ADAPTERS` and never iterates `job_boards:`; a scan row is
  `{ id, title, company, url, salary, location, isRemote, workplaceType, relocates, date, snippet, description, source }`
  with no `employmentType` / `department` / `team` / `locations[]` / `country` / `queryScope` consumer; a partial board
  is visible to the user only through `markTruncated`; the scanner never passes `opts.maxPages` or a probe context;
  `workplaceType` is read by the SPA filter.
- Seven read-only scope reports classified the range: 250 logical changes in the mirrored sources (PORT 139, ALREADY 24,
  NO-PORT 74, ADAPTER 13), 43 root-level paths (MIRROR 9 → 8 PORT, RELAY 17, UNUSED 17), the cross-cutting mirrors
  (15 PORT, 3 ALREADY, 15 NO-PORT, plus a larger pre-range drift), and the unmirrored paths (PORT 7, PORT-CONCEPT 1,
  NO-PORT 9).
- Two web-ui defects outside the parent diff were found while scoping and are part of this wave: a cross-tenant
  board-cache hit (`board-response-cache.mjs` keys on credential headers only; `adp-myjobs` names its tenant in
  `orgoid`) and a quadratic HTML strip on user-supplied pages in `routes/auto-pipeline.mjs` and `routes/pipeline.mjs`
  (a 200 KB body of `<` blocks the event loop for about a minute).

## Scope

47 Linear tasks (team Carrer-ops-ui, label `swarm`), executed by `scripts/swarm/orchestrator.mjs` one per cycle in the
order below. The first cycle's deploy also ships the new parent (`d40707c2`) to prod. Each task's Linear description
carries the goal, the files, the upstream PRs and the matching scope-report sections.

| # | Linear | Priority | Task |
|---|---|---|---|
| 1 | [CAR-281](https://linear.app/carrer-ops-ui/issue/CAR-281) | Medium | smartrecruiters: предел страниц 100 → 300 (parent #7346) |
| 2 | [CAR-282](https://linear.app/carrer-ops-ui/issue/CAR-282) | High | liveness + url-key: паттерны #7097/#7382, ранги Greenhouse/Lever/SmartRecruiters/myworkdaysite #7526/#7476, ключи hashbang и Microsoft #7140/#7292 |
| 3 | [CAR-283](https://linear.app/carrer-ops-ui/issue/CAR-283) | High | адаптеры: jobstreet PH #7614, workable /j/ #7498, softgarden href #7373, greenhouse EU-embed #7776 |
| 4 | [CAR-284](https://linear.app/carrer-ops-ui/issue/CAR-284) | High | lever, landingjobs, remoteok, remote-com, recruitee: workplaceType и зарплата (#7008, #7765, #7202, #7660, #7605, #7495) |
| 5 | [CAR-285](https://linear.app/carrer-ops-ui/issue/CAR-285) | Urgent | html-to-text: линейные хелперы + DoS-фикс квадратичного strip в routes/auto-pipeline и routes/pipeline (parent #7384, #7385, #7289, #7386) |
| 6 | [CAR-286](https://linear.app/carrer-ops-ui/issue/CAR-286) | Urgent | транспорт: ключ кэша по всем заголовкам #7215, IPv6-переходные формы #7367, Cloudflare-challenge #7195/#7368 |
| 7 | [CAR-287](https://linear.app/carrer-ops-ui/issue/CAR-287) | High | гигиена записи и зеркала JD: #7591, #7737, CRLF #7941, jd-parse #7186, jd-years #7808, jd-capture #7862 |
| 8 | [CAR-288](https://linear.app/carrer-ops-ui/issue/CAR-288) | High | liveness: преддиапазонный дрейф — HARD-паттерны, 11 рангов, trust-allowlist (P-L1, P-L2, P-T1) |
| 9 | [CAR-289](https://linear.app/carrer-ops-ui/issue/CAR-289) | Medium | detect-reposts: minSpan и пропуск агрегаторов (преддиапазонный дрейф P-R1) |
| 10 | [CAR-290](https://linear.app/carrer-ops-ui/issue/CAR-290) | High | фильтры скана: свой title_filter у записи #7354, серверный workplace_filter #7008, Washington DC #7296 |
| 11 | [CAR-291](https://linear.app/carrer-ops-ui/issue/CAR-291) | Urgent | teamtailor: обход всего фида (больше 100 вакансий), локации и Remote, метки (parent #7340, #7810) |
| 12 | [CAR-292](https://linear.app/carrer-ops-ui/issue/CAR-292) | High | radancy: заголовки и локации, http-ссылки, метки, linear strip (parent #7338, #7709, #7047, #7384) |
| 13 | [CAR-293](https://linear.app/carrer-ops-ui/issue/CAR-293) | High | rippling: свёртка многолокационных строк, страна в location (parent #7478) |
| 14 | [CAR-294](https://linear.app/carrer-ops-ui/issue/CAR-294) | High | greenhouse: весь текст вакансии для content_filter, метка descriptions-omitted, офиса; формулировка в сводке (parent #7837, #7051, #6911) |
| 15 | [CAR-295](https://linear.app/carrer-ops-ui/issue/CAR-295) | Urgent | google: «новизна» по ссылкам, формы href, URL без slug, непарсимые страницы, opt-in full_board (parent #7320) |
| 16 | [CAR-296](https://linear.app/carrer-ops-ui/issue/CAR-296) | High | themuse: ридер /search вместо закрытого JSON API, именованный Cloudflare-challenge (parent #6887, #7011, #7149, #7384) |
| 17 | [CAR-297](https://linear.app/carrer-ops-ui/issue/CAR-297) | High | avature: JobOpenings-путь, div-строки, локации, id, listing-страница, повторы и метки (parent #7339, #7384) |
| 18 | [CAR-298](https://linear.app/carrer-ops-ui/issue/CAR-298) | Medium | sitemap: соблюдение Crawl-delay из robots.txt (parent #7369) |
| 19 | [CAR-299](https://linear.app/carrer-ops-ui/issue/CAR-299) | Medium | paylocity: хост-уровневый темп и запоминание 429 (parent #7735) |
| 20 | [CAR-300](https://linear.app/carrer-ops-ui/issue/CAR-300) | Medium | мелкие фиксы B: oraclecloud #7583, adp-workforcenow #7069/#7032, bamboohr #7629, breezy #7838, cryptocurrencyjobs #6999, dover #7290, _country #7532 |
| 21 | [CAR-301](https://linear.app/carrer-ops-ui/issue/CAR-301) | Medium | a16z-speedrun-talent: метка page-cap, workplace_type, годовая вилка, opt-in фильтры и детали (parent #7133, #7661, #7699) |
| 22 | [CAR-302](https://linear.app/carrer-ops-ui/issue/CAR-302) | Medium | consider: метки, workplace по двум флагам, годовая зарплата, opt-in posted_since (parent #7130, #7661, #7698) |
| 23 | [CAR-303](https://linear.app/carrer-ops-ui/issue/CAR-303) | Medium | germantechjobs: семья из четырёх бордов (parent #7685) |
| 24 | [CAR-304](https://linear.app/carrer-ops-ui/issue/CAR-304) | Medium | eightfold: последовательные тенанты, метки page-cap (parent #7604, #7282) |
| 25 | [CAR-305](https://linear.app/carrer-ops-ui/issue/CAR-305) | High | successfactors-classic: NEW scan source (SAP SuccessFactors classic career site, parent #7341) |
| 26 | [CAR-306](https://linear.app/carrer-ops-ui/issue/CAR-306) | Medium | bolt: NEW scan source (Bolt, parent #7337) |
| 27 | [CAR-307](https://linear.app/carrer-ops-ui/issue/CAR-307) | Medium | taleez: NEW scan source (Taleez, parent #7060) |
| 28 | [CAR-308](https://linear.app/carrer-ops-ui/issue/CAR-308) | Medium | inhire: NEW scan source (InHire, parent #7276) |
| 29 | [CAR-309](https://linear.app/carrer-ops-ui/issue/CAR-309) | Medium | itjobs: NEW scan source (ITJobs, parent #7687) |
| 30 | [CAR-310](https://linear.app/carrer-ops-ui/issue/CAR-310) | Medium | goldman: NEW scan source (Goldman Sachs, parent #7319) |
| 31 | [CAR-311](https://linear.app/carrer-ops-ui/issue/CAR-311) | Medium | paycom: NEW scan source (Paycom, parent #7731) |
| 32 | [CAR-312](https://linear.app/carrer-ops-ui/issue/CAR-312) | Medium | careerpuck: NEW scan source (CareerPuck, parent #7126) |
| 33 | [CAR-313](https://linear.app/carrer-ops-ui/issue/CAR-313) | Medium | bizneo: NEW scan source (Bizneo HR, parent #7334) |
| 34 | [CAR-314](https://linear.app/carrer-ops-ui/issue/CAR-314) | Low | viterbit: NEW scan source (Viterbit, parent #7335) |
| 35 | [CAR-315](https://linear.app/carrer-ops-ui/issue/CAR-315) | Medium | jobindex: NEW scan source (Jobindex, parent #7768) |
| 36 | [CAR-316](https://linear.app/carrer-ops-ui/issue/CAR-316) | Low | kula: NEW scan source (Kula, parent #7291) |
| 37 | [CAR-317](https://linear.app/carrer-ops-ui/issue/CAR-317) | Low | velorahr: NEW scan source (VeloraHR, parent #7336) |
| 38 | [CAR-318](https://linear.app/carrer-ops-ui/issue/CAR-318) | Low | talents-connect: NEW scan source (Talents Connect JobShop, parent #7811) |
| 39 | [CAR-319](https://linear.app/carrer-ops-ui/issue/CAR-319) | Low | kariyer: NEW scan source (Kariyer.net, parent #7164) |
| 40 | [CAR-320](https://linear.app/carrer-ops-ui/issue/CAR-320) | Low | wellfound: NEW scan source (Wellfound, parent #7353) |
| 41 | [CAR-321](https://linear.app/carrer-ops-ui/issue/CAR-321) | Medium | частичные чтения, волна 1: gupy, himalayas, hirehive, ibm, jobbankca, kalibrr, magneto, meituan, mokahr, mycareersfuture |
| 42 | [CAR-322](https://linear.app/carrer-ops-ui/issue/CAR-322) | Medium | частичные чтения, волна 2: neogov, occ, schoolspring, techinasia, tencent, thehub, vdab, successfactors |
| 43 | [CAR-323](https://linear.app/carrer-ops-ui/issue/CAR-323) | Medium | частичные чтения, волна 3: alibaba, arbeitsagentur, computrabajo, deutschebahn, feishu-jobs, getro, glints |
| 44 | [CAR-324](https://linear.app/carrer-ops-ui/issue/CAR-324) | Medium | linear strip, волна 1 (a–h): applitrack, agenticjobs, beesite, builtin, careerviet, csod, dassault, deutschebahn, factorial, gem, hackernews (parent #7384) |
| 45 | [CAR-325](https://linear.app/carrer-ops-ui/issue/CAR-325) | Medium | linear strip, волна 2 (h–p): habr, hh, hecklerkoch, itviec, jobbankca, jd-years, neogov, occ, oraclecloud, personio, peoplesoft, phenom (parent #7384) |
| 46 | [CAR-326](https://linear.app/carrer-ops-ui/issue/CAR-326) | Medium | linear strip, волна 3 (r–z) + repo-wide guard: remotli, rheinmetall, rss, senjob, successfactors, telegram, rexx, tkms, routes/cv-studio (parent #7384) |
| 47 | [CAR-327](https://linear.app/carrer-ops-ui/issue/CAR-327) | Low | listingIdentity: recruitee, rippling, workday (parity, parent #7309, #6958, #7347) |

Owner decisions (no `swarm` label, the swarm never claims them): [CAR-328](https://linear.app/carrer-ops-ui/issue/CAR-328) and [CAR-329](https://linear.app/carrer-ops-ui/issue/CAR-329).


## Out of scope

Recorded so nobody "finishes" them by accident (ADR-0003 rule 2). The CHANGELOG Notes of every release in the wave
point here.

- **Fields the web-ui row does not have** — `employmentType` (parent #6967, #7550), `department` / `team` (#7611),
  `locations[]` / `country` (#7017, #7745), `queryScope` (#7721 and friends), `providerStats`, the per-source funnel
  (#7099). No consumer exists; adding one is an owner decision (Linear, no `swarm` label).
- **Probe paths** — every `ctx.maxPages` / `probing` / health-probe hunk: web-ui's scanner never passes them.
- **ALPN-omitting TLS connector** (`_tls-connect.mjs`, #7785 / #7843) — needs `undici` or a `node:https` path; latent
  here (no active Workday CXS board). Owner decision.
- **`employers/` registry** — pure data, maintainer/CLI surfaces, still moving; PORT-CONCEPT for one narrow use only (a
  name lookup in `discoverAts`), otherwise no-port. #7942's "50 boards" are employer career-site rows, not provider
  slugs — no web-ui source is affected.
- **Relayed scripts** (17 paths: `jd-skill-gap`, `doctor`, `verify-cv-facts`, `posting-guard`, `generate-pdf`,
  `set-status`, `check-liveness`, …) — the fix arrives with the deployed parent; no CLI contract web-ui depends on changed.
- **Not mirrored** (17 paths: browser/egress/chromium/pdf infrastructure, `keyword-match.mjs`, `linkedin-import`,
  `inbox-*`, `mode-sets`, `update-manifest`, `export-ats-text`, …) — no web-ui consumer.
- **Conditional ports that need a design decision** — `posting-close` #7200 (needs `postingUrlRelation`), location
  filter #7264 (needs `homeCountryCodes`), `_salary-text` modernisation (no production importer in web-ui),
  `rename-retry` (Windows only), `agenticjobs` (the board's domain answered 404 on 2026-11-28 — retire or keep first),
  Czech boards `jobscz` / `pracecz` and `inrecruiting` (no such market in web-ui), `clearcompany` (optional).
- **Parent-only surfaces** — Go TUI dashboard, parent `web/` (appearance settings, apply flow, Role Change Radar UI),
  CLI mode prompts (`offer-prep`), `pii-workspace`, Skill Proof Builder, `writing-profile`.

## Acceptance criteria

1. Every task ships red → green: the parent's test cases ported into `tests/`, seen failing, then passing
   (`node --test <files>`), then `npm run test:ci` exit 0.
2. New sources: the live registry count moves by exactly one per source and all five count gates are regenerated from it
   (`tests/adapter-registry.test.mjs`, `tests/scan-sources-endpoint.test.mjs`, `tests/scan-fallback-sources.test.mjs`,
   `tests/site-sources.test.mjs`, `tests/help-source-counts.test.mjs`); `CONTEXT.md` and the 19 help bundles agree.
3. `node evals/workflow/run.mjs` is green on every release commit; `npm run test:coverage:gate` stays at or above the
   ratchet (new sources are covered like `rexx` in v1.271.16).
4. Each cycle's deploy log carries `ok=true version=<v>` and the public check answers `401`; Remote QA (routes ×19,
   perf probe, site, links) is green after each release.
5. Linear is the source of truth: a task is Done only with the evidence comment the clerk writes (PR, version, runs).

## Plan

The driver `swarm-driver.sh` (kept outside the repo) runs the orchestrator once per task with `SWARM_PIN_ISSUE`, in the
order of the table, and stops at the first failure (fix forward, then relaunch from that task).

1. **Smoke + small ports** (tasks 1–9): one-constant change first, so the first deploy validates the new parent on prod
   in isolation; then liveness / URL key, adapters, lever & salary, the linear-HTML helpers and the DoS fix, transport
   hardening, write hygiene and JD mirrors, liveness drift, reposts.
2. **Scan filters and the critical source fixes** (tasks 10–24): per-entry `title_filter`, `workplace_filter`, the
   Washington DC filter; Teamtailor, Radancy, Rippling, Greenhouse, Google, The Muse, Avature, sitemap, Paylocity and
   the small-fix bundles.
3. **New sources** (tasks 25–40): successfactors-classic first (it edits the existing RMK adapter), then the S-sized
   ports, then M and L.
4. **Waves** (tasks 41–47): partial-board marks in three slices, the quadratic tag strip in three slices ending in the
   repo-wide guard, the `listingIdentity` parity ports.

Independent by construction (disjoint files, sequential cycles). Raiser for big ports: `SWARM_EXECUTOR_TIMEOUT_MIN=45`.

## Risks and invariants touched

- **SSRF envelope** — the own-domain providers (bizneo, viterbit, talents-connect) and the IPv6 transition forms
  (`security.mjs`) touch `TRACEABILITY` R-rows on private-address refusal: tests must only ever *add* refusals.
- **Count gates** — a new source that is not wired into `ALL_ADAPTERS` / `FALLBACK_SOURCES` / help ×19 fails CI by design.
- **R-12 (a failed source never replaces the snapshot with an emptier one)** — the partial-mark waves only add
  `markTruncated` calls; they must not change what a source returns on failure.
- **Wire weight (v1.271.2)** — the Greenhouse whole-body port keeps the 200 KB input cap and the route-level 4 000-char
  wire cap (`tests/scan-wire-weight.test.mjs`).
- **Executor model** — GLM via `opencode run`; a cycle that cannot reach ACCEPT in 3 rounds stops the driver with the
  branch kept.

## Verification

Filled in when the wave ends, with the real output: releases shipped, CI runs, deploy verifies, Remote QA verdicts,
Linear final states. Until then this section is intentionally empty.
