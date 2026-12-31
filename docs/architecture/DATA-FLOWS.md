# Data Flows — career-ops-ui ↔ parent career-ops

> Every place the UI reads or writes a file owned by the parent project. Reads are unrestricted. Writes are explicit-user-action only — the table below is the complete list. Adding a new write requires a row here in the same PR.

## Project-root resolution

`server/lib/paths.mjs::resolveProjectRoot()` finds the parent in this order:

1. `CAREER_OPS_ROOT` env var (absolute or relative to `process.cwd()`).
2. `..` relative to the web-ui repo (the case where this lives at `career-ops/web-ui/`).
3. `process.cwd()` (the case where the server is launched from inside career-ops directly).

The first candidate that contains either `cv.md` or `portals.yml` wins. If none match, the first candidate is returned and the user discovers via Health page warnings.

All filesystem access goes through `PATHS.<thing>` — never literal `..`.

## Reads (safe, no constraint)

| Path | Read by | Surface |
|---|---|---|
| `cv.md` | `/api/cv` | CV view. |
| `config/profile.yml` | `/api/profile` | Profile view, Health "Profile customized" check. |
| `portals.yml` | `/api/portals`, `/api/portals/health`, `/api/portals/toggle`, `ru-scanner`, `en-scanner` | Settings, portals health, scan pages. |
| `data/applications.md` | `/api/tracker`, `/api/dashboard`, `/api/map/jobs`, followup/stats relays | Tracker + Dashboard + Map. |
| `data/pipeline.md` | `/api/pipeline`, `/api/dashboard` | Pipeline + Dashboard. |
| `data/activity.jsonl` | `/api/activity` | Activity log view. |
| `data/follow-ups.md` | `/api/followup` (cadence relay + seed) | Follow-up cadence board. |
| `data/assessments.tsv` | `/api/assessments` | Skills-assessment log. |
| `data/scan-history.tsv` | `ru-scanner`/`en-scanner` (append + dedup filter), `/api/scan/reposts` | Scan view. |
| `data/last-scan.json` | `/api/scan-results` | Scan view results table. |
| `data/llm-usage.jsonl` | `/api/usage` | Token/cost rollups (appended by live LLM calls). |
| `data/role-stats.jsonl` | `/api/stats/trend` | Target-role trend. |
| `reports/*.md` | `/api/reports`, `/api/reports/:slug` | Reports view. |
| `jds/*` | `/api/jds`, `/api/jds/:name`, skill-gap/reuse | JDs view, Evaluate. |
| `interview-prep/*.md` (incl. `story-bank.md`) | `/api/interview-prep`, `/api/mock-interview/*`, `/api/interview/weekly-digest` | Deep research, mock interview, digest. |
| `modes/*.md` | `/api/modes`, `/api/modes/:name`, `/api/mode/:slug`, GET/PUT `/api/modes/_profile` | Mode pages, modes form. |
| `output/*.pdf` | `/api/output/pdfs[/:name]` | Generated-PDF list/download. |
| `config/two-pager.yml`, `config/memory.md`, `config/career-plan.md` | `/api/two-pager`, `/api/memory`, `/api/career-plan` | Two-pager fit badge + AI context; memory note (every AI request); career plan. |
| `networking/*.md`, `voice-dna.md`, `writing-samples/` | `/api/networking/*`, `/api/cv-studio/*` | Networking plans; CV Studio voice matching. |
| `.cache/geocode.json` (inside web-ui) | `/api/geocode`, `/api/geocode/batch`, `#/map` | Geocode cache (web-ui's own file, not the parent's). |
| `package.json`, `VERSION` | `/api/health` | Footer / Health. |
| `.env` | `loadEnvFile`, `/api/config` | Boot, App Settings. |
| `node_modules/playwright`, `node_modules/js-yaml` | `/api/health` | Health setup hints. |

### Parent files we deliberately do NOT read

The parent project (career-ops v1.7.0+) ships extra surfaces this UI does not currently consume:

- `dashboard/` — a separate Go-based dashboard program shipped by the parent. Coexists with our SPA; no integration today.
- `analyze-patterns.mjs`, `followup-cadence.mjs`, `generate-latex.mjs`, `liveness-core.mjs`, `update-system.mjs`, `test-all.mjs` — utility scripts not bound to any `/api/run/*` route. Promote to a runner only when there's a UI page that needs them.
- `modes/{de,fr,ja,pt,ru}/` — translated mode files. The UI surfaces only the canonical English `modes/<slug>.md`. Locale routing for prompts is a future phase.
- `modes/{apply,auto-pipeline,latex,ofertas,pdf,pipeline,scan,tracker}.md` — modes available only via Claude Code today. Not in `MODE_ALLOWLIST`. Add an entry there + a UI page in `mode-page.js::MODES` to promote.

## Writes (explicit user action only)

Every row below corresponds to a documented HTTP action initiated by a UI control. No background jobs and no opportunistic writes; the one append side-effect (`data/llm-usage.jsonl`) rides a user-initiated live LLM call, never a timer.

| Path | Triggered by | Route | Notes |
|---|---|---|---|
| `cv.md` | "Save" in CV view | `PUT /api/cv` | Sanitized via `stripDangerousMarkdown` (v1.22.0 M-4: entity-decoded before regex strip). 1 MB cap. |
| `data/applications.md` | "Add to tracker" | `POST /api/tracker` | Dedup by (company, role) case-insensitive. Bootstraps header if file empty. **v1.21.0 (H-6):** read-modify-write serialized via `withFileLock(PATHS.applications, fn)` from `server/lib/file-lock.mjs` — concurrent POSTs no longer drop rows. |
| `data/applications.md` (Company cells) | Repair runners | `POST /api/runners/company-fix` (CAR-232) | Dry-run default; apply rewrites ONLY the Company cell from the linked report's H1 (line-surgical, `|` flattened, `fixed: null` rows never guessed), under the tracker lock + timestamped `.bak-…` + atomic temp-then-rename. |
| `reports/*.md` (header `**Date:**`) | Repair runners | `POST /api/runners/report-dates` (CAR-233) | Dry-run default; apply rewrites ONLY the date line to the filename stamp (CAR-101 `fixReportHeaderDate`), one `.bak-…` snapshot per run, atomic temp-then-rename. |
| `data/pipeline.md` | "Add URL" / paste in global search | `POST /api/pipeline`, `DELETE /api/pipeline?url=` | URL gated by `isValidJobUrl`. Dedup. **v1.21.0 (H-6):** both POST and DELETE wrapped in `withFileLock(PATHS.pipeline, fn)`. |
| `data/scan-history.tsv` | Scan run | `GET /api/stream/scan?source=ats\|regional\|both` (v1.18.0+) | Append-only. Skipped on `dryRun=1`. |
| `data/last-scan.json` | Scan run | (same) | Replaced atomically. Skipped on `dryRun=1`. |
| `data/activity.jsonl` | Every state-changing request | `activityMiddleware` | Append. Redacts `SECRET_KEYS`. |
| `data/role-stats.jsonl` | "Save snapshot" on `#/stats` | `POST /api/stats/snapshot` (v1.86.0) | Append-only. Server-stamped `ts`; payload sanitized + size-bounded by `toCompactSnapshot`. Read back by `GET /api/stats/trend`. |
| `jds/<slug>.txt` | "Save JD" in Evaluate, `save: true` in `/api/evaluate` | `POST /api/jds`, `POST /api/evaluate` | Slug sanitized; falls back to `jd-<date>-<ts>.txt`. |
| `interview-prep/<company>-<role>.md` | "Run live" in Deep | `POST /api/deep { run: true }` | Only on successful live-LLM response. |
| `interview-prep/mock-*.md` | "Save session" on `#/mock-interview` | `POST /api/mock-interview/save` (v1.90.0) | Saved mock-interview transcripts. |
| `networking/net-*.md` | "Save plan" on `#/networking` | `POST /api/networking/save` (v1.91.0) | One `net-<slug>-<date>.md` file per saved networking plan. |
| `data/assessments.tsv` | "Add" on `#/assessments` | `POST /api/assessments` | Explicit append via parent `assessment-log.mjs` (array-args spawn, control-char-guarded). |
| `data/follow-ups.md` | Seed on tracker → Applied | `POST /api/followup/seed` (v1.117.0) | Pins the first follow-up date; append via parent script. |
| `data/outcomes/**` + tracker sync + artifact archive | "Record outcome" | `POST /api/outcome` | `dryRun: true` previews without writing; the real write goes through parent `outcome.mjs`. |
| `portals.yml` (per-entry `enabled` flip) | "Disable/Enable" on `#/portals` | `POST /api/portals/toggle` (v1.144.0) | Comment/order-preserving surgical text edit + parse-validate; keyed by `careers_url`. |
| `config/two-pager.yml` | "Save" on `#/two-pager` | `PUT /api/two-pager` (v1.89.0) | Candidate two-pager (bounded YAML). Inlined into eval prompts + `◎` fit badge on scan. |
| `config/memory.md` | "Save" on `#/memory` | `PUT /api/memory` (v1.93.0) | About-me note; inlined into every AI request via `bundleProjectContext`. |
| `config/career-plan.md` | "Save" on `#/career-plan` | `PUT /api/career-plan` (v1.95.0) | AI or manual development plan (horizon + focus). |
| `data/llm-usage.jsonl` | Any user-initiated live LLM call | `recordUsage` via `runActiveProvider` + `routes/llm.mjs` (v1.105.0) | Append-only token/cost log; read back by `GET /api/usage`. An append side-effect of a live eval, not a background job. |
| `.cache/geocode.json` (inside web-ui) | `#/map` lookups | `GET /api/geocode` / `POST /api/geocode/batch` (CAR-105, CAR-381) | Web-ui's own cache dir — the one write target outside the parent tree; lat/lon results (including known misses) persist across restarts. |
| `output/web-jd-*.txt`, `web-deep-*.txt`, `gemini-smoke-*.txt` | Live runs (Gemini path) | `POST /api/evaluate`, `POST /api/deep`, `POST /api/evaluate/test-gemini` | Tmp files for `gemini-eval.mjs --file`. Not user-facing; never cleaned up automatically (acceptable — small text files). |
| `portals.yml` | First boot only | `ensureRussianPortalsDefaults()` at startup | Append `russian_portals:` block if missing. Idempotent — second boot is a no-op. **The only automatic write the UI performs** (every other portals.yml write is an explicit user action). |
| `.env` (parent root) | "Save" in App Settings | `POST /api/config` | Only `KNOWN_KEYS`. Empty string deletes. Updates `process.env` in-place — no restart needed. |

## Spawned scripts (parent's Node)

`server/lib/runner.mjs` spawns `node <script>` inside the parent project for the routes in `API.md::Buffered script runners` and `Streaming script runners`. The spawned script's environment includes the parent's `.env` values (loaded into our `process.env` at boot and inherited).

Watch-outs:

- The spawned script may write anywhere inside the parent project — that's outside our auditing surface. Trust comes from the user owning the parent code.
- Hard timeout: 60 s buffered; the LLM-bound `gemini-eval.mjs` calls get their own budget — both `/api/evaluate` and auto-pipeline thread the shared `evalTimeoutMs(lang)` ceiling (480 s for every locale since CAR-218; the evaluate side once had its own 120 s cap); no fixed cap on streaming runners (they live until client disconnect or natural exit).
- On client disconnect (SSE), the runner sends `SIGTERM` and falls through to `SIGKILL` after a grace period.

## Outbound URL fetches (DNS-rebind-safe)

**v1.21.0 (B-1).** Two endpoints fetch user-supplied URLs from the public internet: `/api/pipeline/preview` (HTML snippet for the preview pane) and `/api/auto-pipeline` (JD body for the LLM call). Both go through `server/lib/safe-fetch.mjs::safeGet`.

The previous implementation did one explicit `dnsLookup()` for the privacy check, then let `fetch()` do its own independent lookup — a DNS-rebind attacker with TTL=0 could return a public IP on lookup #1 and a private IP on lookup #2. The new `safeGet`:

1. Resolves the hostname **once** via `dns.promises.lookup`.
2. Checks the address against `isPrivateOrLoopbackHost` — rejects RFC1918, loopback, link-local 169.254/16 (AWS IMDS), CGNAT, IPv6 ULA / link-local.
3. Issues the request via `node:http`/`node:https` with `host`/`hostname` set to the validated IP — **no second lookup**. Sets `servername` (TLS SNI) and the `Host` header to the original hostname so cert validation and virtual hosting still target the right name.
4. Follows up to 3 HTTP redirects, re-validating each `Location` through `isValidJobUrl` + `isPrivateOrLoopbackHost`.
5. Streams the body and caps at `opts.maxBytes` (preview: 32 KB raw / 8 KB after strip; auto-pipeline: 256 KB raw / 64 KB after strip). v1.22.0 (M-2) confirmed via `tests/ssrf-redirect-rebind.test.mjs` cap test.

**Fail-CLOSED on DNS errors** — reverses the pre-v1.21 fail-OPEN catch in `pipeline.mjs:68-71`. Test stubs that need to bypass real DNS use the `_setTransport(fn)` injection point.

## LLM endpoint rate-limiting

**v1.21.0 (H-5).** `/api/evaluate`, `/api/deep`, `/api/mode/:slug`, `/api/auto-pipeline` wear `llmRateLimit` from `server/lib/rate-limit.mjs`. The middleware:

- **No-op on loopback** (`HOST=127.0.0.1` or default unset).
- **Active on public bind** (`HOST=0.0.0.0` or any non-loopback): 10 req/min/IP token bucket. Returns 429 with `Retry-After`, `X-RateLimit-Limit`, `X-RateLimit-Reset` headers on overflow.
- Configurable via `LLM_RATE_LIMIT="N/Ws"` (or `N/Wms`).

This is interim defense ahead of v2.0 P-12 auth gate.

## In-process portal fetches (NOT spawned)

`server/lib/ru-scanner.mjs` and `server/lib/en-scanner.mjs` perform HTTPS calls to the boards configured in `portals.yml`:

- **RU (5 sources):** hh.ru search website (HTML scrape — the `api.hh.ru` JSON API 403s programmatic clients), Habr Career API, Trudvsem, GetMatch, GeekJob.
- **EN (116 adapters):** ATS boards (Greenhouse, Ashby, Lever, Workable, SmartRecruiters, Workday, …) plus board-wide/aggregator sources (RSS, RemoteOK, Jobstreet/SEEK, …) — every fetch through the shared `http-json.mjs` / `fetch-timeout.mjs` transport envelope (see `SERVER.md`).

These are read-only HTTP calls. Outputs land in `data/scan-history.tsv` and `data/last-scan.json` (see writes table).

## LLM outbound (18 providers + one subprocess)

| Endpoint | When called |
|---|---|
| `https://api.anthropic.com/v1/messages` | `runAnthropic()` — Anthropic branch of the cascade (optionally with prompt caching via `cachePrefix`, CAR-111). |
| `https://generativelanguage.googleapis.com/...` | `runGemini()` — zero-dep `generateContent` client (v1.73.0). |
| OpenAI-compatible `/v1/chat/completions` | `runOpenAICompatible()` — the shared core behind OpenAI, Qwen, OpenRouter, GitHub Models, Hermes, DeepSeek, GLM (Z.ai), Kimi, MiniMax, Mistral, Grok, Together, Fireworks, Ollama, BytePlus Ark, Volcengine Ark (each with its own base URL / key from `#/config`). |
| Parent `gemini-eval.mjs` subprocess | **`/api/evaluate` only** (CAR-92): the oferta-tuned A–G evaluation flow deliberately stays on the parent's tuned subprocess, not the generic `runGemini` client. |

Provider selection happens exactly once — `resolveProvider()` + `runActiveProvider()` in `server/lib/llm-dispatch.mjs` (auto order `env-config.mjs::AUTO_ORDER`, force-pin fallback, no key ⇒ manual mode). Every live call appends to `data/llm-usage.jsonl`. Everything else stays loopback.

## Boundaries we never cross

1. **No write outside `PROJECT_ROOT`.** All writes resolve through `PATHS.*`.
2. **No write outside `data/`, `jds/`, `output/`, `reports/`, `interview-prep/` (and the two single-file exceptions: `cv.md`, `portals.yml`, `.env`).** Anything else is off-limits.
3. **No symlink writes.** If a target path resolves through a symlink, we don't follow it for write — we error out. (Add a test if you wire up new write paths to validate this.)
4. **No execution of arbitrary user-supplied scripts.** Buffered / streaming runners only invoke a hardcoded list of `.mjs` filenames in `runner.mjs`.

When adding a new data flow, update this doc and add a row to the appropriate table in the same PR. Reviewers (`web-ui-route-reviewer`) verify presence.
