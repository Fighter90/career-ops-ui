# DOMAIN — the vocabulary the executor and the reviewer share

> One accepted name per concept, its synonyms marked *avoid*, a 1–2 line
> definition and the file that defines it. An executor and a reviewer work in
> different contexts and must mean the same thing by a task's words: a dispute
> over whether "prescore" is a web-ui feature, or over `source` against
> `adapter`, is a defect of the vocabulary, not of the task.
>
> [`CONTEXT.md`](../CONTEXT.md) stays the canonical text for the two registries —
> `source` against `adapter`, their counts and the five sources without an
> adapter — and keeps the reasoning behind some rows (parent, mirror and relay,
> scanning, the `telegram` pair, the liveness tiers, the release terms). Those two
> rows are repeated here so the vocabulary reads in one place, and CONTEXT.md wins
> if they ever differ; for every other row this page holds the definition and wins
> where the two differ. Code conventions are in
> [`docs/sdd/CONVENTIONS.md`](sdd/CONVENTIONS.md), standing decisions in
> [`docs/adr/`](adr/).

**How to read a row.** *Avoid* lists synonyms and near-misses: a word can be
fine in prose and still be the wrong name for a concept in a task, a test or a
review note. *Canonical source* is the file that defines the term — read it
before redefining the word. To add a term, add a row in the same four columns; a
row that carries two names joins them with `vs`, a `/` or an alias in
parentheses — the shapes the gate reads name by name.
`tests/domain-doc.test.mjs` checks the counts below against the live registry,
and grounds every link and every backticked path here that is shaped like one —
a `::symbol` suffix is dropped first; a directory named alone, a placeholder and
a path written without backticks are not read; what counts as grounded is R-15
in [`docs/sdd/TRACEABILITY.md`](sdd/TRACEABILITY.md). Its other half,
`tests/domain-doc-entry-points.test.mjs`, fails on any entry point that names
`CONTEXT.md` as the vocabulary — `README.md` and its locale mirrors included: each
carries this page's row first and names `CONTEXT.md` only beside it. A renamed
file, a new source, a new locale file or a new route module turns it red until
this page is updated.

## Live counts

Asserted against the tree by `tests/domain-doc.test.mjs`. No script writes this
table: when the registry moves, it is edited by hand in the same change as the
count gates, and verified by the gate — the edit vouches for nothing.

| Count | Value | Read from |
|---|---|---|
| sources | **141** — 136 EN + 5 RU | the registry web-ui boots from, `server/lib/sources/registry.mjs` |
| adapters | **136** | the walk registry, `server/lib/portals/registry.mjs::ALL_ADAPTERS` |
| UI locales | **18** | the dictionary files in `public/js/lib/locales/` |
| route modules | **41** | the modules wired in `server/index.mjs`, one file each in `server/lib/routes/` |

## 1. Sourcing — what a scan walks

| Term | Definition | Canonical source | Avoid |
|---|---|---|---|
| **posting** | One vacancy at one URL: what a scan finds, the pipeline queues, an evaluation scores and a liveness check opens. Known by its dedup key, never by its title. | `CONTEXT.md`, `server/lib/url-key.mjs` | vacancy, opening, listing (prose synonyms — in a task say *posting*); *job* is the code's row object (*scan row*) |
| **scan row** | One posting as a source returns it and the snapshot serves it to `#/scan`: `url`, `title`, `company`, `location`, `salary`, `source`, `description`. The code calls this object a *job*. | `server/lib/sources/greenhouse.mjs`, `server/lib/en-scanner.mjs` | posting (the vacancy itself), result, item, record |
| **job board** | The third-party site that lists postings — Greenhouse, hh.ru, a company's careers site. Never our own row for it. | `CONTEXT.md` | portal, provider, source (a board is the site; a *source* is our module for it) |
| **portal entry** | One row of the user's `portals.yml` under `tracked_companies:` — the employer board the EN scanner walks. | `CONTEXT.md`, `server/lib/portals/registry.mjs::resolveAdapter` | company, ATS, board (an entry *points at* a board) |
| **source** | One module under `server/lib/sources/` exporting `meta { value, label, region }`, auto-discovered at boot. A source is `region: 'en'` or `'ru'` and drives the `#/scan` Source dropdown. | `CONTEXT.md`, `server/lib/sources/registry.mjs` | provider (in web-ui code a provider is an LLM provider), adapter, scraper |
| **adapter** | One EN fetch walk: a module under `server/lib/portals/adapters/` plus its row in `ALL_ADAPTERS`, implementing `matches(company)` and `buildEndpoint(company)`. There is one per EN source; the RU sources are dispatched by `RU_DISPATCH` and have none. | `CONTEXT.md`, `server/lib/portals/registry.mjs`, `server/lib/ru-scanner.mjs` | source (every adapter has a source; the RU sources have no adapter), provider |
| **telegram** vs **telegram-channel** | Two deliberately different sources over the same `t.me` channel-preview pages, not duplicates. `telegram` is the recall-leaning reader: a post becomes a scan row when it has a text body and a line that reads as a title — no employer and no vacancy link is required (an unlabelled post is attributed to the channel) — while a service message, a media-only post or one with no readable line is no row; the scanner's `title_filter` is what separates postings from the channel's ads and chatter. `telegram-channel` is the strict one: a post becomes a row only when it names an employer *and* links to a vacancy page. Both are kept on purpose against upstream, which consolidated onto one (ADR-0001). | `CONTEXT.md`, `docs/adr/0001-keep-both-telegram-sources.md`, `server/lib/sources/telegram.mjs`, `server/lib/sources/telegram-channel.mjs`, `tests/sources-telegram.test.mjs` | duplicate sources, "the telegram source" (say which of the two), channel |
| **scan** | One run of the in-process EN and RU scanners over the configured sources: it appends new URLs to the pipeline, rows to the scan history and the result to the snapshot. `GET /api/stream/scan` (an SSE stream); view `#/scan`. | `CONTEXT.md`, `server/lib/en-scanner.mjs`, `server/lib/ru-scanner.mjs` | crawl, sweep, "the results" (what `GET /api/scan-results` serves is the *snapshot*) |
| **snapshot** | The saved result of the last scan, `data/last-scan.json` — per scanner kind, `fresh` and `filtered` rows — served by `GET /api/scan-results`. An aborted, failed or single-company scan never replaces it with an emptier one (R-12); rows whose source failed this run are *carried* from the previous one. | `server/lib/en-scanner.mjs::saveLastScan`, `tests/scan-snapshot-safety.test.mjs` | cache, results, history (that is the *scan history*) |
| **scan history** | The append-only log of every scanned URL, `data/scan-history.tsv`: the dedup set for later scans and the input of the repost detector. A web-ui row is `date, source, id, company, title, url, closes_at`; a parent row leads with the URL and carries a status. | `server/lib/detect-reposts.mjs`, `server/lib/posting-close.mjs` | activity log (`data/activity.jsonl`), history, log |
| **quarantine** | The list of portal entries whose source returned a *permanent* failure (404/410), `data/scan-quarantine.json`; skipped on later scans and retried after `RETRY_AFTER_DAYS`. A temporary failure is never quarantined. | `CONTEXT.md`, `server/lib/scan-quarantine.mjs` | blacklist, blocklist |
| **partial board** | A board read only in part — a page cap, a 429, a fetch error. A source reports it as `jobs.truncated = { reason, fetched, total }` (the legacy `<name>Truncated` tags still count) and the scan lists it in `partialSources`. | `server/lib/board-truncation.mjs`, `server/lib/en-scanner.mjs` | truncated source (a legacy tag name), incomplete scan |
| **scan filters** | The `portals.yml` predicates a scan row must pass to be kept: `title_filter`, `location_filter`, `content_filter`, `workplace_filter`, `years_min`, `skip_tiers`. Annotations — trust score, title fit — are not filters: they never drop a row. | `server/lib/location-filter.mjs`, `server/lib/jd-years.mjs`, `server/lib/classify-tier.mjs`, `server/lib/en-scanner.mjs` | rules, exclusions, gates (a *gate* is a command that must pass) |
| **title fit** | A free keyword estimate of a scan row's title against the profile's target roles — band `strong`, `related` or `weak` — attached as `fit` when the snapshot is *served*, never stored and never a filter. Not an evaluation and not a score. | `server/lib/title-fit.mjs` | fit score (the ◎ two-pager heuristic, `public/js/lib/fit-score.js` — a different concept, and one scan tooltip's name for the evaluation's A–G *score*), prescore (the parent's name for a different gate — see *prescore*), relevance |
| **cooldown** | The re-apply window: a scanned row is skipped while the `re_apply_windows` of `config/profile.yml` say the same company was applied to recently for that role. | `server/lib/cooldown.mjs` | dedup (that is the dedup key's job), mute, block |

## 2. Judging a posting

| Term | Definition | Canonical source | Avoid |
|---|---|---|---|
| **dedup key (`url-key`)** | The canonical form of a posting URL, `normalizeUrl()` — under-stripped on purpose so that two postings never share a key. Two URLs with one key are one posting; an empty key means *unknown* and matches nothing. | `CONTEXT.md`, `server/lib/url-key.mjs::normalizeUrl`, `public/js/lib/url-key.js` | canonical URL, normalized URL, hash |
| **repost** | The same opening listed again at a new URL: same company and role (a fuzzy title match), two or more different URLs, the same source, inside a rolling window and at least a day apart. Not a *duplicate* — one posting reached by two URLs, which the dedup key collapses. | `CONTEXT.md`, `server/lib/detect-reposts.mjs`, `server/lib/role-matcher.mjs` | duplicate, re-listing, ghost posting (what a cluster suggests) |
| **liveness check** | "Still live?" on one posting — `GET /api/liveness`, zero tokens: fetches the ATS's public endpoint and answers `live`, `expired` or `uncertain`. Read-only; anything ambiguous stays `uncertain`, because a false *expired* hides a real job. | `CONTEXT.md`, `server/lib/liveness-core.mjs`, `server/lib/routes/liveness.mjs` | liveness test, expiry check, open/closed check |
| **hard expired / soft expired** | The two body-text tiers of the liveness classifier. *Hard* (`expired_body`) is checked before the Apply control and beats a visible Apply button; *soft* (`expired_body_soft`) is checked after it, so a live posting wins. | `CONTEXT.md`, `docs/adr/0004-liveness-hard-vs-soft-tiers.md`, `server/lib/liveness-core.mjs` | expired (unqualified — say which tier), closed |
| **trust score** | An annotation on every scanned row — 0–100, `flags`, level `high`/`medium`/`low` — that never drops the row. Off unless `portals.yml` enables `trust_filter`. | `CONTEXT.md`, `server/lib/trust-validator.mjs` | trust filter (the opt-in key, not the score), trust gate, trust rating |
| **salary-text** | The one reading of a written amount — "80-90k", "$123,684—$254,644 USD", "45.000,00" — into number, currency and period: `parseAmount`, `compensationCurrency`, `compensationPeriod`, `parseAnnualCompensation`, shared by every source whose payload carries salary only as free text. | `server/lib/sources/_salary-text.mjs` | salary parser (a per-source re-implementation is what it replaced), comp parser |

## 3. Pipeline, evaluation, tracker

| Term | Definition | Canonical source | Avoid |
|---|---|---|---|
| **pipeline** | The inbox of URLs waiting to be evaluated, `data/pipeline.md`, read and written in both formats — fenced URL lines and the parent's `## Pending` / `## Processed` checklist. `GET`, `POST` and `DELETE /api/pipeline`; view `#/pipeline`. | `CONTEXT.md`, `server/lib/parsers.mjs::parsePipeline`, `server/lib/routes/pipeline.mjs` | queue, auto-pipeline (the orchestrator — say *auto-pipeline*), tracker (the *applied* side) |
| **rejected** | A pipeline entry the auto-pipeline refused: its URL line moves out of the code fence into a `## Rejected` section with the reason and the date, so the evaluation timer skips it naturally. Idempotent — re-rejecting never duplicates the line. | `CONTEXT.md`, `server/lib/routes/auto-pipeline.mjs::markPipelineRejected` | deleted (the URL is kept, annotated), discarded (a tracker *state*), skipped; `rejected` is a tracker *state* as well — the word names both, say which |
| **auto-pipeline** | `POST /api/auto-pipeline` — the server-side SSE orchestrator that runs the canonical five steps for one URL: validate the URL, fetch the JD, evaluate against the CV, save the report, append the tracker row. It stops at the first failed step; a refused entry (not a posting, no company or role, an invalid report) is also *rejected*. | `server/lib/routes/auto-pipeline.mjs`, `public/js/lib/auto-pipeline.js` | pipeline (the inbox), auto mode |
| **evaluate** | `/api/evaluate` — the two-step contract: a scoring step (English JSON, deterministic) and a render step (the locale's prose), then a server-side assembly and validation. `/api/deep` produces a company *brief*, not an evaluation. | `server/lib/routes/llm.mjs`, `server/lib/eval-two-step.mjs::runTwoStepEvaluation` | "run the model", scoring (one step), prescore |
| **score** | A report's global 0–5 number, computed once by `computeFinalScore()` from the block sub-scores (A–F weigh 1, G weighs 0) — the model never writes it. Read back only from the `---SCORE_SUMMARY---` block. | `server/lib/eval-scoring.mjs::computeFinalScore`, `server/lib/eval-validate.mjs` | rating, grade, fit (*title fit* is not a score) |
| **report** | The saved evaluation, a markdown file under `reports/`: H1 `# Evaluation: {Company} — {Role}`, the A–G blocks and the machine-readable `---SCORE_SUMMARY---` block. Saved exclusively — a duplicate slug answers 409. | `server/lib/eval-scoring.mjs::assembleReport`, `server/lib/report-save.mjs::saveReportExclusive`, `server/lib/routes/reports.mjs` | evaluation file (the *evaluation* is the act), summary, brief |
| **prescore** | **Not a web-ui concept.** In the parent it is an opt-in heuristic gate (`pipeline.prescore.enabled`, #7813) that spares the LLM an obvious no; web-ui has no such gate and does not call the script. The only look-alike here is auto-pipeline's local `preScore` — the score read from the model's answer before the report is accepted. | `docs/sdd/specs/2026-11-28-parent-sync-wave/04-mirror-libs-and-scan.md`, `server/lib/routes/auto-pipeline.mjs` | title fit, the scoring step, any web-ui "prescore" feature (a task that says *prescore* means the parent's gate: mirror it deliberately or record a *no-port*) |
| **tracker** | `data/applications.md` — the markdown table of every evaluation and application; `GET` and `POST /api/tracker`, view `#/tracker`. One line of it is a *tracker row*; its status cell is raw text, which *folds* to a *state*. | `server/lib/routes/tracker.mjs`, `server/lib/parsers.mjs::parseApplications` | pipeline, CRM, applications (the file's name — the *tracker* is the view and the route) |
| **state** | One canonical application status from the parent's `templates/states.yml`, read live by `server/lib/states.mjs`; web-ui's fallback copy mirrors ten of them (`evaluated`, `applied`, `responded`, `assessment`, `interview`, `offer`, `rejected`, `discarded`, `skip`, `hired`), but the live file decides. Other spellings are aliases that fold into a state for display. | `server/lib/states.mjs`, `public/js/lib/tracker-stages.js::foldStatus` | status (the raw cell text, which only *folds* to a state), stage (the UI's grouping of states), assessment log (unrelated — next row) |
| **assessment log** | The parent's `assessment-log.mjs`: an append-only log of *received skills assessments*, one TSV row per event in `data/assessments.tsv`, relayed by `GET` and `POST /api/assessments` (fail-soft when the script is absent). An event type of its own — not a score, not a report, and not the `assessment` tracker state. | `server/lib/routes/assessments.mjs` | assessment (the tracker *state* — an online assessment or screening), skills score, evaluation |

## 4. The user's files — CV, profile, memory, JDs

| Term | Definition | Canonical source | Avoid |
|---|---|---|---|
| **CV** | `cv.md` at the parent root — the résumé markdown, the grounding of every AI prompt (`bundleProjectContext`). Edited through `GET` and `PUT /api/cv`; its markdown passes `stripDangerousMarkdown()` on the way in. | `server/lib/prompts.mjs::bundleProjectContext`, `server/lib/routes/content.mjs`, `server/lib/security.mjs::stripDangerousMarkdown` | resume file, profile (the *profile* is the YAML), candidate |
| **profile** | `config/profile.yml` — the structured candidate config: `candidate`, `target_roles` (`primary[]` and the `archetypes[]` nested under it), `re_apply_windows`, `compensation`. `GET` and `PUT /api/profile`. Not the *modes profile*: `modes/_profile.md`, the "career framing" prose (framing, exit narrative, comp targets) behind `GET` and `PUT /api/modes/_profile`. | `server/lib/routes/content.mjs`, `server/lib/title-fit.mjs` | `_profile` (ambiguous — two files answer to it), persona, CV, modes profile (a different file) |
| **memory** | `config/memory.md` — a short, user-editable "remember this about me" note (preferences and steering, never new facts), inlined into every AI request. `GET` and `PUT /api/memory`; `POST /api/memory/suggest` drafts it from the tracker. | `server/lib/routes/memory.mjs`, `server/lib/prompts.mjs::bundleProjectContext` | notes, persona, CV |
| **JD** | The job-description text of a posting — what an evaluation runs on, after `sanitizeJobDescription()`. The *posting* is the page; the *JD* is its text. | `server/lib/security.mjs::sanitizeJobDescription`, `server/lib/jd-parse.mjs` | posting, vacancy text |
| **saved JD** | One JD text the user kept in `jds/`, managed by `GET`, `POST` and `DELETE /api/jds`; the UI calls it a *job description*. Distinct from the *archived JD* — the `## Job Description (archived verbatim)` section `assembleReport` appends to a report. | `server/lib/routes/jds.mjs`, `server/lib/eval-scoring.mjs::assembleReport` | JD archive (in this tree the word names both — say which), cache |

## 5. The parent project

| Term | Definition | Canonical source | Avoid |
|---|---|---|---|
| **parent** | The `career-ops` CLI project this UI sits in: the checkout at `CAREER_OPS_ROOT`, resolved once per process by `server/lib/paths.mjs`. Read-only for web-ui except an authorised sync. | `CONTEXT.md`, `server/lib/paths.mjs` | upstream (where the *fork* syncs from), "the project" (either one), career-ops-ui (this repo) |
| **fork** | `Fighter90/career-ops`, our copy of the parent; it carries fixes upstream does not have, and they are defended on every merge (ADR-0002). | `CONTEXT.md`, `docs/adr/0002-defend-fork-divergences.md` | origin (a git remote, not the project), repo |
| **upstream** | `career-ops-hq/career-ops`, the original project the fork is synced from. What arrives from it is checked against the fork's own divergences before the merge (ADR-0002). | `CONTEXT.md`, `docs/adr/0002-defend-fork-divergences.md` | origin, source of truth (the *fork* is what web-ui runs against), parent |
| **mirror** | Parent logic re-implemented in `server/lib/` so the HTTP API never shells out — `server/lib/role-matcher.mjs`, `server/lib/detect-reposts.mjs`, `server/lib/trust-validator.mjs`, `server/lib/liveness-core.mjs`, every module under `server/lib/sources/`. A parent fix to a mirror **must be ported**, with its test cases. | `CONTEXT.md`, `docs/adr/0003-mirror-vs-relay.md` | copy, vendored code, relay |
| **relay** | A parent script web-ui shells out to and whose JSON it forwards (`server/lib/parent-relay.mjs`). A parent fix to a relay needs **no** web-ui change — it arrives with the deployed parent. | `CONTEXT.md`, `server/lib/parent-relay.mjs`, `docs/adr/0003-mirror-vs-relay.md` | mirror, wrapper, "ported" (a relayed fix is not ported) |
| **no-port** | A parent change web-ui deliberately does not mirror or call — *not mirrored* or *separate surface* in ADR-0003 — recorded with its reason in the CHANGELOG **Notes**. A silent no-port is indistinguishable from an oversight at review. | `docs/adr/0003-mirror-vs-relay.md` | skipped, ignored, "not done" (without a recorded reason it is an oversight) |
| **parity release** | A release whose content is a parent delta, produced by the parent-sync skill: divergence snapshot, fork sync, scoping, provider ports, regenerated count gates, docs, ship. | `CONTEXT.md`, `.claude/skills/parent-sync/SKILL.md` | sync (what happens to the fork), update |
| **count gates** | The five tests that pin registry counts — `adapter-registry`, `scan-sources-endpoint`, `scan-fallback-sources`, `site-sources`, `help-source-counts`. Their lists are regenerated from the live registry, never hand-edited. (A sixth count-pinning gate reads this page: the Live counts table above, edited by hand with them and read back by `tests/domain-doc.test.mjs`.) | `tests/adapter-registry.test.mjs`, `tests/scan-sources-endpoint.test.mjs`, `tests/scan-fallback-sources.test.mjs`, `tests/site-sources.test.mjs`, `tests/help-source-counts.test.mjs` | snapshot test, "the count test" (five tests share the name) |
| **FALLBACK_SOURCES** | The static source list painted into the `#/scan` dropdown before the live registry answers, kept equal to it by the `scan-fallback-sources` gate. | `CONTEXT.md`, `public/js/lib/scan-results.js`, `tests/scan-fallback-sources.test.mjs` | hard-coded sources, "the source list" (name which one) |

## 6. App surface

| Term | Definition | Canonical source | Avoid |
|---|---|---|---|
| **route module** | One file under `server/lib/routes/` exporting `register<Topic>Routes(app)`, wired in `server/index.mjs`. Inputs are validated at the handler; an error is JSON, never a process exit. | `docs/sdd/CONVENTIONS.md`, `server/index.mjs` | controller, handler (one function inside a module), endpoint (one URL — a module registers several) |
| **SSE stream** | A long-running `GET /api/stream/<verb>` answered as `text/event-stream` with `start`, `log`, `done` and `error` events, consumed through `API.stream` — the scan and the batch runner; the auto-pipeline answers with an SSE stream too, over its POST. | `docs/sdd/CONVENTIONS.md`, `server/lib/routes/scan.mjs`, `server/lib/routes/batch.mjs`, `public/js/api.js` | websocket, poll, job (a *scan* is one stream) |
| **view** | One SPA screen: a file under `public/js/views/` that calls `Router.register('<name>', …)` and renders behind the hash route `#/<name>` (the route table lives in `public/js/router.js`). A vanilla script exposing globals — there is no build step. | `public/js/router.js`, `public/js/views/health.js`, `docs/sdd/CONVENTIONS.md` | page (prose only), component, route (server-side — a *route module*) |
| **UI.md** | The escape-first markdown-to-HTML renderer in `public/js/api.js`: every byte of the source is HTML-escaped before any tag is emitted. It is the SPA's XSS boundary — all markdown goes through it; never bypass it with the `html` attribute or raw `innerHTML`. | `public/js/api.js`, `docs/sdd/CONVENTIONS.md` | markdown renderer (any other one), sanitizer (it escapes; `stripDangerousMarkdown` is the server-side strip) |
| **UI.el** | The DOM builder in `public/js/api.js` — `el(tag, attrs, children)`, where an `on*` attribute becomes `addEventListener`. With CSP there are no inline handlers. | `public/js/api.js`, `docs/sdd/CONVENTIONS.md` | createElement chains, template strings into `innerHTML` |
| **locale** | One UI language: a dictionary file under `public/js/lib/locales/` named `i18n-dict` followed by the language code; `ar` is RTL. Not the *language of a report* (the output language sent to an LLM) and not a source's `region`. | `public/js/lib/locales/`, `public/js/lib/i18n.js` | language, translation, region |
| **i18n key** | A dotted key resolved by `I18n.t('key', 'English fallback')`; the fallback stays in code, and a new key goes into every locale file or `tests/i18n-coverage.test.mjs` fails. | `public/js/lib/i18n.js::t`, `tests/i18n-coverage.test.mjs` | label, string id, text |
| **provider** | An LLM provider — `server/lib/llm-dispatch.mjs` picks the active one; `GET /api/status/providers` lists them. The parent keeps its scrapers under `providers/`; when porting, a parent *provider* becomes a web-ui *source* (and, for an EN board, an *adapter*). | `CONTEXT.md`, `server/lib/llm-dispatch.mjs`, `server/lib/routes/health.mjs` | source, adapter, model (a provider serves models), vendor |

## 7. How the agents work

| Term | Definition | Canonical source | Avoid |
|---|---|---|---|
| **gate** | A command that must pass before a PR: `npm run test:ci`, the browser suite, the workflow evals, the coverage gate. In the swarm, *the gates* is the Tester's `npm run test:ci` on the task branch. | `docs/sdd/HANDOFF.md`, `scripts/swarm/README.md` | check, CI (where the same gates run again on the PR), test (one file; a gate is the command) |
| **red-first** | Every fix starts with a failing test: write it under `tests/`, watch it fail, then make it pass. A fix whose test was never red proves nothing. | `docs/sdd/HANDOFF.md`, `scripts/swarm/roles/executor.md` | test-after, "tests added" |
| **spec** | The written contract of a release — goal, scope, out of scope, acceptance criteria, then the real verification output — in the only specifications folder, `docs/sdd/specs/`, from `docs/sdd/specs/_TEMPLATE.md`. Immutable once Done. | `docs/sdd/specs/_TEMPLATE.md`, `docs/sdd/README.md` | ticket (the Linear issue is the *task*), design doc, PRD |
| **ADR** | An architecture decision record under `docs/adr/`: context, decision, consequences, and what would make us revisit it. Numbered and immutable; a superseded one is marked, never deleted. | `docs/adr/README.md` | design doc, decision log, RFC |
| **QA prompt** | `qa/QA-REGRESSION-PROMPT-v<version>.md` — the per-release human sign-off checklist, mandatory for every release, patches included; the previous one moves to `qa/archive/superseded-prompts/`. | `CONTEXT.md`, `docs/sdd/HANDOFF.md`, `qa/archive/superseded-prompts/` | test plan, checklist (say which), release notes |
| **ship train** | The fixed release sequence every release runs, patches included: gates, PR, CI, squash-merge, tag, Release, publish, Pages, the resumecraft.ru deploy and its verify, the wiki. In the swarm, *the train* is everything after the executor: Tester, Reviewer, Documenter, Release manager, Prod tester. | `docs/sdd/HANDOFF.md`, `scripts/swarm/README.md` | deploy (one step of it), release pipeline (*pipeline* is the inbox), rollout |
| **stand** | One of the two running instances the regression is run on: local (`127.0.0.1:4317`) and prod (resumecraft.ru). Every release is checked on both. | `docs/sdd/HANDOFF.md`, `CLAUDE.md` | environment, env (that is the `.env` file), server |
| **executor** | The agent that implements one Linear issue on the task branch — already checked out, and HEAD must stay on it — red-first, runs the narrow tests as `node --test <file>`, commits, and prints `DEV_SUMMARY`. | `scripts/swarm/roles/executor.md`, `scripts/swarm/README.md` | developer, coder, agent (say which role) |
| **reviewer** | The agent that judges the diff in a fresh context: it sees the diff and the issue, never the executor's reasoning. Its verdict is `ACCEPT` or `RETURN`; every finding names a defect, the condition under which it shows, and a proof. A reviewer killed by its clock leaves no verdict and is no approval: one retry, then the cycle stops and the issue returns to Todo. | `scripts/swarm/roles/reviewer.md`, `scripts/swarm/README.md`, `tests/swarm-review-timeout.test.mjs` | linter, QA, approver |
| **round** | One executor pass over the task. A `RETURN` starts the next round with the findings and the progress journal; after three the task is blocked. | `scripts/swarm/roles/executor.md`, `scripts/swarm/README.md` | attempt, iteration, cycle (the whole pick-to-Done run of one task) |
| **progress journal** | `.swarm/progress.md` — the executor's memory between rounds: state, next step, known problems, discarded approaches. Gitignored, so it never reaches a diff or `main`. | `scripts/swarm/README.md`, `scripts/swarm/roles/executor.md` | changelog, PROGRESS.md (the project-wide state file), notes |
