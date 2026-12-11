# HANDOFF — how any coding agent (OpenCode, Claude Code, Codex…) continues this project

This is the operating manual. Read it, then `PLAN.md` (order) and `BACKLOG.md` (what is left).

## State (2026-11-13, v1.271.16)

- Released: **v1.271.16** (2026-11-13) — the parent-sync wave against upstream `eaa74c4b` (32 commits; fork `f4709886`, divergences defended): **NEW rexx-systems source** (registry **141 = 136 EN + 5 RU · 136 adapters**, explicit `provider: rexx` pin, coverage 98.5/93.1 with no exemption), Lever salaryRange annualization (Ashby basis), workable/bamboohr listingIdentity (the smartrecruiters/join contract), avature scheme-guard + stall-rework, gupy confidential drop. Executed by a **6-agent swarm** (worktrees, red→green, disjoint file ownership; orchestrator wired the shared registry/gate files and regenerated the count gates from the live registry). Deliberate no-ports: modes/in+at (parent prompts), dashboard Inbox (Go TUI), the greenhouse/ashby/lever non-board throw (web-ui's `_shape.mjs` has thrown since v1.242.0), seek_searches typo-key, pracecz test.
- Gates: CI **8583/8561/0** × Node 18/20/22 · browser **210/209/0** · evals **16 pass / 0 fail** · changelog parity ✓ ×18 · README-гейт 40/40 · verify ✓ (`ok=true version=1.271.16 parentVersion=1.40.0`).
- README automation's **first live run**: `rotateReadmeRelease` rotated ×18 and immediately exposed a Tamil-class miss (the end-anchored count regex used `\p{L}`, but Tamil virama is `\p{M}` — fixed to `[\p{L}\p{M}]+` with a red-first test case). 8 of the 18 locale-narrative agents hit the provider rate limit at 9+ parallel; the orchestrator translated those inline. Lesson: cap locale fan-out at ~9 agents.

## State (2026-11-12, v1.271.15)

- Released: **v1.271.15** (2026-11-12) — CAR-269 closed: the coverage debt paid down and the exemptions removed (jd-parse 78.77→98.62 % branches, talentlink/tkms/tkms-adapter/_salary-text/posting-close/states → 100 %; +39 tests; node:coverage ignore markers on dead defensive branches; the exempt list carries no product source). Also: the swarm salvage-Done now requires a PR-squash marker in the commit subject (CAR-269 was closed as Done twice by infra commits that merely mentioned the identifier). Parent fork `da28ef95` (upstream d8b292df, 88 commits — the parent-sync wave v1.271.13 shipped 16 provider ports: ashby/smartrecruiters/successfactors/amazon/join/oraclecloud/darwinbox/jobstreet/platsbanken/thehub/a16z/arbeitnow/greenhouse + scanner bounds + _salary-text).
- Gates: test:ci **8467/8464/0** · browser **210/209/0** · evals **0 ✗** · coverage gate green with **zero** product-source exemptions · remote-qa routes×18/site/links ✓ · prod **ok=true version=1.271.15 parentVersion=1.40.0** (the disk-full outage root-fixed: deploy.yml prunes old deploy backups — keep 3 + <7 days).
- Queue: **empty** — the CAR-258…269 wave fully Done in Linear; v1.271.13/.14/.15 shipped the same day.
- Swarm fixes landed this week: developCheckout (empty stale branch → -B reset; salvaged commits → continue), changelogInsert (entries below the locale preamble — the ×18 preamble breakage closed at the root), captureTestCount + baselineBump (the release manager bumps the SDD baselines from the gated count — no more babysitter pushes), the release-commit add-list covers the baselines and the lock, and the README banner lead is rotated by the release manager (see the README-BANNER gate).

## State (2026-11-10, v1.271.3)

- Released: **v1.271.3** (2026-11-10) — the parent-sync wave (career-ops fork @ **298d2282**, upstream/main 24da28e8, PR #642): 3 new scan providers — **turbohire** (#6712), **adp-myjobs** (ADP Recruiting Management, #6678), **sitemap** (#6631) — registry **135 → 138 (133 EN + 5 RU)**; the provider-fix wave (jobicy full-feed walk + filters #6612, workday true-board-size #6672, adp-workforcenow lang #6679, applicantpro close-day #6716, mokahr robots #6726, computrabajo sort #6739, apple country #6452, dover/oraclecloud/platsbanken parity); the scanner wave (partly-read boards report `partial` #6636, transient-error retry-after-sweep #6675, posting close date in the pipeline #6597, uppercase ISO codes case-sensitive #6616, robots-check mirror). ADR-0002 divergences defended. Tests 7933 → **8126** (+193). Built by the **agent swarm** (v2.1 orchestrator, multi-round cycles in parallel worktrees).
- Gates: test:ci **8126 tests / 8104+ pass / 0 fail** · browser **210 pass / 0 fail / 1 opt-in skip** · coverage re-ratcheted (**177 exempt files**, line 98 / branch 90) · parity ✓ ×18 · /api/health **1.271.3 / parent 1.39.0**.

## State (2026-11-08, v1.271.2)

- Released: **v1.271.2** (2026-11-08) — the perf patch (CAR-250): `/api/map/jobs` **pipeline section capped at the newest 1000 rows by default** — a prod-sized pipeline.md accumulated ~19K rows (674 KB of file) and made the endpoint the heaviest page-load on prod (**4.4 MB** post-tracker-slim, the root of the CAR-249 weight left open); `pipelineTotal` reports the true count, `?pipeline=all` restores the full list, **titleFit is computed only on the shipped section** (the ×18K fit churn is gone with the cap). `/api/pipeline` deliberately NOT changed (the lazy/paging follow-up is tracked as CAR-250 data-owner design work). (+2 tests in the map-jobs-cache suite: cap+total, `?pipeline=all` opt-in.)
- Gates: test:ci **7925 tests / 7922 pass / 0 fail / 3 skip** · browser **209 pass / 0 fail / 1 opt-in skip** · coverage **98.59/90.56** · changelog parity ✓ ×18 at 1.271.2, **494 releases each** · /api/health **1.271.2 / parent 1.39.0**.
- History: **v1.271.1** (2026-11-07) and earlier — see the state blocks below.

## State (2026-11-07, v1.271.1)

- Released: **v1.271.1** (2026-11-07) — the perf patch (CAR-249): `/api/map/jobs` slim by default — tracker rows project to the 11 map-consumed fields (notes fold server-side into workplace), `?full=1` restores everything; `/api/pipeline` deliberately NOT changed. Prod baseline before the fix: the perf probe measured map/jobs at **4.6 MB / 696 ms median**. (+2 tests in the map-jobs-cache suite: slim projection + full opt-in.)
- Gates: test:ci **7923 tests / 7920 pass / 0 fail / 3 skip** · browser **209 pass / 0 fail / 1 opt-in skip** · coverage **98.59/90.56** · changelog parity ✓ ×18 at 1.271.1, 493 releases each · /api/health **1.271.1 / parent 1.39.0**.
- History: **v1.271.0** (2026-11-07) and earlier — see the state blocks below.

## State (2026-11-07, v1.271.0)

- Released: **v1.271.0** (2026-11-07) — the Career tasks kanban feature release: new **#/tasks** view (Growth group) — 3 columns Backlog / In-Progress / Done with live counts, drag=PUT optimistic+revert, keyboard ←/→/Enter, mobile select, per-column «+», details modal; `data/career-tasks.json` (locked + atomic, rate-limited); 24 keys ×18; help §27 «Career tasks board» ×18 (H3 132); README ×18; CodeQL wave 22 (hirehive includes-check, avature dead branch unwrapped, unused import/helper dropped, archival writes documented); remote-qa `perf` dispatch (perf-probe.mjs, ROUNDS=5, exit 1 on SLOW); routes 39 → **40** (+47 tests).
- Gates: test:ci **7921 tests / 7918 pass / 0 fail / 3 skip** · browser **209 pass / 0 fail / 1 opt-in skip** · coverage **98.59/90.57** (tasks.mjs added to the exempt baseline) · changelog parity ✓ ×18 at 1.271.0, 492 releases each · /api/health **1.271.0 / parent 1.39.0**.
- History: **v1.270.0** (2026-11-07) and earlier — see the state blocks below.

## State (2026-11-07, v1.270.0)

- Released: **v1.270.0** (2026-11-07) — the parent-sync features wave: six new sources (ALDI Nord, HiBob, HireHive, Factorial, Polymer, Remote — registry **135 = 130 EN + 5 RU · 130 adapters**, count gates regenerated), Consider whole-board walk + worldwide country labels, per-entry `timeout_ms` + per-request `CAREER_OPS_HTTP_TIMEOUT_MS` + configurable scan concurrency (defaults 32/10 kept), telegram strict Habr links + positional employers + DISCLOSED_HIDDEN, description passthrough ×6 boards + nodesk/jobicy decode, avature/arbeitsagentur/getro fixes, contributors list fix. Fork synced `31a29b30` → **`b859214b`** (148 commits, ADR-0002 divergences defended).
- Gates: test:ci **7874 tests / 7871 pass / 0 fail / 3 skip** · browser **201 pass / 0 fail / 1 opt-in skip** · coverage **98.59/90.55** (ratchet raised, +6 exempt new files) · changelog parity ✓ ×18 at 1.270.0, 491 releases each · /api/health **1.270.0 / parent 1.38.0**.
- History: **v1.269.2** (2026-11-07) and earlier — see the state blocks below.

## State (2026-11-07, v1.269.2)

- Released: **v1.269.2** (2026-11-07) — the review-fix patch on v1.269.1: `saveReportExclusive` (`server/lib/report-save.mjs`) — exclusive-create (`wx`) on BOTH the first attempt and the epoch-suffix dedup path, backed by a behavioral race suite (fresh write / concurrent second writer never clobbers / distinct slugs independent / 512KB round-trip); `POST /api/reports` saves through the exclusive path — duplicate slug → **409**, `overwrite: true` still replaces; EN README banner chain fixed (the lead was stale at v1.268.0).
- Gates: test:ci **7704 tests / 7701 pass / 0 fail / 3 skip** · browser **201 pass / 0 fail / 1 opt-in skip** · evals 0 ✗ (16 pass, 1 skip) · coverage **98.55/90.42** (above ratchet) · changelog parity ✓ ×18 at 1.269.2, 490 releases each · /api/health **1.269.2 / parent 1.38.0**.
- History: **v1.269.1** (2026-11-07) and earlier — see the state blocks below.

## State (2026-11-07, v1.269.1)

- Released: **v1.269.1** (2026-11-07) — the docs + perf-paging patch on top of v1.269.0's features: help ×18 kanban+stats sections (H3 131 — §11 "Kanban funnel board" CAR-237 + §26 "Detailed statistics" CAR-247 in every localized guide); live verification numbers recorded — evaluate locale-parity spread **0.0** / repeatability **0.0** (the v1.268.0 failure-mode 1.5-spread confirmed gone, the determinism graders pass offline); SPA tracker pagination — one shared read per mount, server-side table paging (`GET /api/tracker?page=N&pageSize=200`, route caps pageSize at 500, answers `{rows, total, page, pageSize, funnel}`), the kanban board reads ALL rows; tracker-v2 relabel.
- Gates: test:ci **7699 tests / 7696 pass / 0 fail / 3 skip** · browser **201 pass / 0 fail / 1 opt-in skip** · evals 0 ✗ (16 pass, incl. locale-parity 0.0 + repeatability 0.0 offline) · coverage **98.55/90.41** (above ratchet) · changelog parity ✓ ×18 at 1.269.1, 489 releases each · /api/health **1.269.1 / parent 1.38.0**.
- History: **v1.269.0** (2026-11-06) and earlier — see the state blocks below.

## State (2026-11-05, v1.268.0)

- Released: **v1.268.0** (2026-11-05) — the evaluate two-step contract: CAR-229 turns `/api/evaluate` into a two-step pipeline — an English scoring-JSON step + a localized render step, with the server building the report header/SCORE_SUMMARY/yaml machine block (temperature 0.1; 120 s scoring clock, ≤300 s render clock); SSE stage progress with real p50/p90 ETA (CAR-230); a prompt-cache stable shared prefix (CAR-111); data-migration runners (CAR-232/233); a Permissions-Policy header. (+38 tests.)
- Gates: test:ci **7439/7436/0** · evals 0 ✗ · coverage **98.49/90.31**.
- History: **v1.267.2** (2026-11-04, день) and earlier — see the state blocks below.

## State (2026-11-04, день — v1.267.2)

- Released: **v1.267.2** — getro truncation-warning parity (#6465, the fork-sync tail career-ops @ `31a29b30`): the board walk retries transient per-page failures through the shared `fetchJsonWithRetry`; the truncation warning names the failed page (1-based), the real request count (`err.attempts`) and the partials kept; `fetchJsonWithRetry` stamps `err.attempts` and takes an injectable `sleep`. The rest of the 11-commit fork-sync tail is deliberately not ported (parent-side: Ctrl+K #6084, onboarding CLI #6432, ua modes #6445, verify-ats perf #6442). PR **#621** → `edb21a22` = tag `v1.267.2`.
- Before it: **v1.267.1** (PR #619 → `d4642b4e`) and **v1.267.0** (PR #618 → `09d5b520`) — see the 2026-11-04 night state below for the train details.
- Gates: test:ci **7401/7398/0** · Playwright **0 fail / 1 opt-in skip** · evals 0 ✗ · coverage **98.51/90.36** · changelog parity ✓ ×18 · wiki-banner gate OK ×18.
- Deployed: run **41822767291** ✓ (prod 1.267.1 → **1.267.2**, public 401) · verify **41823216340** ✓ (routes 200, caddy 502/24h: 0) · **remote-QA 41823554782 ✓ SUCCESS** (prod routes × 18 locales 8m58s, site × 19 3m52s, links ✓).
- Parent fork: local main = origin/main = **31a29b30** (GitHub Sync fork carried 11 upstream commits; the local duplicate merge was dropped via `checkout -B main origin/main`). Parent suite on Node 22: **20205 passed / 0 failed** (`env -u OPENCODE` — the marker tripped 2 doctor inline checks; `pdfjs-dist` installed --no-save in web/).
- Hygiene: **Linear 0 active** (CAR-223…228 Done with evidence). Next parent-sync trigger: a new upstream tail beyond `31a29b30`.

## Non-negotiable rules

1. The parent project at `../` (Fighter90/career-ops) is **read-only** except an authorised
   `git pull`/merge of upstream `career-ops-hq/career-ops` + push to the fork, done with the
   ADR-0002 divergence checks (`docs/adr/0002-defend-fork-divergences.md`).
2. **Every fix starts with a failing test** (red → green). Tests are CI-isolated: dynamic
   `await import()` inside `before()`, `CAREER_OPS_ROOT` = a temp dir containing `cv.md`, injected
   `fetchImpl`, no network, servers bound to `127.0.0.1`.
3. **One branch = one release = one concern.** When a release ships, its branch is merged into
   `main` and deleted; no other branches are left in the repo (maintainer's rule).
4. **First command of any session:** `git fetch origin && git log --oneline origin/main -5` and
   `gh pr list` — another session may already have shipped the version you are about to cut.
5. Counts (sources/adapters/tests) come from the live registry and the test run, never by hand.
6. Done = gates + deploy verify, not "tests pass" (see *Ship train*).

## Environment

```bash
export PATH=/opt/homebrew/bin:$PATH        # gh lives here
source ~/.nvm/nvm.sh && nvm use 22          # Node 22 (site build and node:sqlite need it)
```

## Gates (all must be green before a PR)

```bash
npm run test:ci                 # unit + integration + .also check + changelog parity + i18n audit
npm run test:e2e:browser        # Playwright (a whole-suite failure = missing browser: npx playwright install chromium)
node evals/workflow/run.mjs     # release-workflow graders
npm run test:coverage:gate      # coverage ratchet (scripts/coverage-baseline.json)
```

## Ship train (every release, patch included)

1. `npm version X.Y.Z --no-git-tag-version`; EN `CHANGELOG.md` entry (Added/Fixed/Notes — Notes
   must name what is deliberately *not* done); README banner (new lead, previous = old lead, drop
   the older previous); badges ×18 by script; `qa/QA-REGRESSION-PROMPT-vX.Y.Z.md` (archive the old
   one to `qa/archive/superseded-prompts/`); `docs/sdd/CONVENTIONS.md` test baseline;
   `.claude/PROJECT-CONTEXT.md` repo state; `PROGRESS.md`.
2. 18 locale files ×2 (`README.<L>.md`, `CHANGELOG.<L>.md`) — one sub-agent per locale; English
   source of truth; the file's own section labels; exactly one `## [X.Y.Z]` per file.
   If the source count changed: help ×18 §17 sentence, `CONTEXT.md`, `docs/DOMAIN.md`
   (its Live counts table — `tests/domain-doc.test.mjs` fails until it is edited; the same
   table pins the UI locales and the route modules, so a new locale file or a newly wired
   route module reddens the same gate).
3. `cd site && npm run build` **after** all 18 changelogs are final; then
   `grep -L 'X.Y.Z' site/src/content/changelog/*.md` must print nothing.
4. Gates (above). Commit (`Co-Authored-By:` trailer), push branch, `gh pr create`.
5. `gh pr checks <n> --watch`; fix failures (CodeQL: real findings get fixed; the known
   false-positive classes `js/http-to-file-access`, `js/missing-rate-limiting` on this loopback app are
   dismissed with a reason after merge).
6. `gh pr merge <n> --squash --delete-branch`; `git checkout main && git pull`.
7. `git tag vX.Y.Z <merge sha> && git push origin vX.Y.Z` → Release workflow.
8. `gh workflow run publish-package.yml --ref vX.Y.Z` (never auto).
9. cvstart.org: Pages deploys on `site/**` pushes; otherwise `gh workflow run deploy-pages.yml --ref main`.
10. **resumecraft.ru:** `gh workflow run deploy.yml --ref main -f mode=deploy -f ui_ref=vX.Y.Z -f parent_ref=<parent sha>`;
    watch it; the log must show `version=X.Y.Z` and the public check `401` (basic auth) — a `421`
    means `ALLOWED_HOSTS` is wrong. Then `-f mode=verify`.
11. Wiki: fresh clone of `Fighter90/career-ops-ui.wiki`, Home ×18 banners, Scanner-Providers rows,
    Testing-and-QA / Release-Process counts; push.
12. Delete the release branch locally and remotely; update `PROGRESS.md`.

## Post-release standing rules (user-mandated 2026-10-07 — never skip, never trim)

Every release — patch included — also carries ALL of the following. If any step is missed,
the release is not done:

1. **Full regression on BOTH stands**: local `127.0.0.1:4317` AND prod (resumecraft.ru).
   All views, all 18 locales, LLM providers live (`gh workflow run remote-qa.yml -f live=true`),
   scanner (`-f scan=true`), plus an adversarial browser pass (Playwright; creds via env,
   never committed). Findings become Linear issues (Russian) in the carrer-ops-ui workspace
   immediately — then they are executed in order until done.
2. **A QA regression prompt per release**: `qa/QA-REGRESSION-PROMPT-vX.Y.Z.md`, with the
   real counts; the previous prompt moves to `qa/archive/`.
3. **CHANGELOG ×18**: EN entry first, then all 18 locale files (one agent per locale,
   English is the source of truth, exactly one `## [X.Y.Z]` per file) — changelog parity
   and the `locale-fanout-integrity` grader must be green.
4. **A spec per phase/release in `docs/sdd/specs/`** (`_TEMPLATE.md`): goal, scope, out of
   scope, acceptance criteria, Verification filled with REAL output before the PR merges.
5. **Wiki refresh in the same release**: Home ×18 banners + test floor, Scanner-Providers,
   Testing-and-QA / Release-Process counts, Roadmap page mirror of Linear.
6. **Site freshness**: `cd site && npm run build` only after all 18 changelogs are final;
   `grep -L 'X.Y.Z' site/src/content/changelog/*.md` must print nothing (sync-assets keeps
   them in the build).
7. **Linear statuses move with the work**: In Progress when an agent starts, In Review when
   the PR is up, Done only when the release is deployed and verified — with a comment
   carrying the evidence (counts, run links).
8. **Every PR is merged into `main`** as soon as its CI is green — no PR lingers open, no
   work lives only on a branch across sessions. Squash-merge (`--delete-branch`), continue
   from a fresh `git checkout main && git pull`; if a later finding appears, it is a new
   commit/PR on top of main, never a stranded branch.

## Parent sync

Use `.claude/skills/parent-sync/SKILL.md` (it is plain Markdown — any agent can follow it): divergence
snapshot → merge upstream → resolve → parent suite on Node 22 → push fork → scope
`<last-sync>..origin/main` → port providers (one agent per provider, three files each, never the
shared registry/gate files) → wire registry + regenerate gate lists from the live registry → docs → ship.

## Where things are

| What | Where |
|---|---|
| Vocabulary (`source` vs `adapter`, `mirror` vs `relay`) | `docs/DOMAIN.md`; `CONTEXT.md` for the two registries and the notes behind the terms |
| Decisions | `docs/adr/` |
| Specs (the only folder) | `docs/sdd/specs/` (template `_TEMPLATE.md`) |
| Invariant → gate matrix | `docs/sdd/TRACEABILITY.md` |
| Open fixes | `docs/sdd/BACKLOG.md` |
| Program order | `docs/sdd/PLAN.md` |
| Code conventions | `docs/sdd/CONVENTIONS.md` |
