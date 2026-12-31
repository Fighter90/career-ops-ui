# Help — career-ops-ui

<p align="center"><img src="https://raw.githubusercontent.com/Fighter90/career-ops-ui/main/images/providers.png" alt="Works with 18 LLM providers — Anthropic, OpenAI, Gemini, Qwen, OpenRouter, GitHub, DeepSeek, Kimi, MiniMax, Mistral, Ollama and more" width="760"></p>

A complete walkthrough of every page, from the moment you launch the
app to landing an interview. Each `##` heading below corresponds to a
sidebar entry or a phase of the workflow. Read top-to-bottom on first
run; jump to a specific section later via the table of contents in the
help sidebar.

> **Getting around (the v2 shell).** The sidebar is organized into
> collapsible groups — **Sourcing**, **Decision**, **Application**,
> **Networking**, **Analytics**, **Setup** (`nav.group.*`) — that open
> when you visit a section and stay where you left them. Star any page
> to pin it under **Favorites**, and press **Cmd/Ctrl+K** (or the
> **Command menu** button at the top of the sidebar, `nav.v2.palette`)
> to fuzzy-jump to any page from anywhere. Every page shows its title
> instantly and fills in grey shimmer rows while data loads, so
> navigation never feels blank. And no page greets you with a bare
> void: the four that start empty — **Auto-pipeline**, **Apply checklist**,
> **Batch**, and **Funded companies** — show a worked
> example plus the one action that fills them (`v2empty.exampleTag`).

> **Audience:** anyone who just dropped this UI inside a `career-ops`
> checkout and ran `bash bin/start.sh`. No prior career-ops knowledge
> assumed.

### About career-ops

[career-ops](https://career-ops.org) is an open-source job-search system
that runs as slash commands inside any AI coding CLI (Claude Code, Cursor, Codex, OpenCode, Antigravity CLI, Grok Build CLI, Qwen Code, Kimi, GitHub Copilot CLI, Gemini CLI (legacy) — other Claude-compatible CLIs work too via the same slash-command surface). Model-agnostic. It
evaluates each posting against your CV with a 0.0–5.0 rubric of five dimensions plus a holistic
global score, generates tailored PDF résumés, and tracks every application
locally on your machine.

**Canonical reference (read these in order on first install):**

- [What is career-ops](https://career-ops.org/docs/introduction/what-is-career-ops)
  — the system, principles, and concepts inventory.
- [Scan job portals](https://career-ops.org/docs/introduction/guides/scan-job-portals)
  — discover vacancies; populate the Pipeline.
- [Apply for a job](https://career-ops.org/docs/introduction/guides/apply-for-a-job)
  — full submission flow with Playwright form-read.
- [Batch-evaluate offers](https://career-ops.org/docs/introduction/guides/batch-evaluate-offers)
  — score 10+ JDs at once via `batch-runner.sh`.
- [Set up Playwright](https://career-ops.org/docs/introduction/guides/set-up-playwright)
  — install Chromium + register the MCP for PDF and form-fill.
- [How career-ops scores job listings](https://career-ops.org/methodology)
  — the scoring methodology: the five dimensions plus the holistic global score, the 4.0 apply threshold,
  and what the system explicitly refuses to do. Also summarized at
  [cvstart.org/methodology](https://cvstart.org/methodology/) in your language.

**Defining principles** (from
[career-ops.org/docs/introduction/what-is-career-ops](https://career-ops.org/docs/introduction/what-is-career-ops)):

- **Open source, seriously** — MIT, no paid tier, no waitlist, no
  telemetry, no accounts. The system operates without paid tiers,
  accounts, or telemetry. Code contributions undergo community review
  before release.
- **Data sovereignty** — `cv.md`, `config/profile.yml`, `data/`,
  `reports/`, `interview-prep/` never leave your laptop unless you
  explicitly push them. You run it locally on your machine, retaining
  full data sovereignty.
- **AI-agnostic architecture** — career-ops does NOT bundle a model.
  It functions as commands inside existing AI coding CLIs. Switch
  providers (Anthropic ↔ Gemini ↔ OpenAI) and your evaluation history
  stays consistent.
- **Human-controlled submissions** — career-ops drafts answers and
  opens the form, but **you click Submit**. The system never
  auto-applies. The system provides structure and evaluation; humans
  retain final submission authority.
- **Structured search** — built for an active, deliberate job hunt
  with many applications; not a single-submission tool, not a
  recommendation engine. Setup takes ~15 minutes and assumes terminal
  comfort.

**What career-ops is NOT** (explicit non-goals):

- Not an auto-applier. It will not submit forms for you.
- Not a résumé rebuilder. It tailors per-JD; it does not invent
  experience.
- Not a LinkedIn optimizer. Your profile is your business.
- Not a spreadsheet replacement that hides behind a SaaS UI. The data
  is plain markdown on your filesystem.

**Key concepts** (full inventory — every artifact career-ops touches):

| Concept | What it is |
|---|---|
| **Mode** | A prompt template under `modes/<slug>.md`. Built-in: `oferta`, `deep`, `apply`, `pipeline`, `batch`, `contacto`, `followup`, `interview-prep`, `patterns`, `project`, `training`, `ofertas`, `auto-pipeline`, `pdf`, `latex`, `scan`, `tracker`. |
| **Archetype** | A target-role profile in `config/profile.yml`. The rubric weights skill matches against the active archetype — **the single most important field**. |
| **Pipeline** | `data/pipeline.md` — inbox of JD URLs waiting to be evaluated. |
| **Tracker** | `data/applications.md` — historical GFM table of every evaluation + application status. |
| **Report** | `reports/<NNN>-<company>-<DATE>.md` — full A–G evaluation per JD, with score + legitimacy in the header. |
| **Scan history** | `data/scan-history.tsv` — append-only log; prevents duplicates across scans. |
| **Proof points** | STAR+R evidence blocks extracted from `cv.md`, reused across evaluation, apply answers, interview prep. |
| **JD store** | `jds/jd-<date>-<ts>.txt` — verbatim job descriptions saved during evaluation for the audit trail. |
| **Interview-prep** | `interview-prep/<company>-<role>.md` — deep-research briefs and round one-pagers. |
| **Batch additions** | `batch/tracker-additions/*.tsv` — pending rows queued by `batch-runner.sh` for merge into the tracker. |

### career-ops vs career-ops-ui (this app)

| | career-ops (CLI) | career-ops-ui (this app) |
|---|---|---|
| Where it runs | inside Claude Code / Cursor / Codex / OpenCode / Antigravity CLI / Grok Build CLI / Qwen Code / Kimi / GitHub Copilot CLI / Gemini CLI (legacy) | `http://127.0.0.1:4317` in your browser |
| Surface | `/career-ops <mode>` slash commands | sidebar with one page per workflow |
| Form-fill | yes, via Playwright MCP | no — generates the checklist, you finish in the CLI |
| PDF | `generate-pdf.mjs` | `📄 Generate PDF` on `#/cv`, `#/reports/:slug`, `#/evaluate`, `#/deep`, `#/interview-prep` |
| Data files | shared with career-ops-ui | shared with career-ops |


career-ops-ui is **pure additions**. Nothing inside `career-ops/`
changes. Both surfaces share the same `cv.md`, `config/profile.yml`,
`portals.yml`, `data/`, `reports/`, `interview-prep/`, `modes/`.

### Action thresholds by score

Once a JD has an evaluation, the score determines what to do next
(canonical table from
[career-ops.org/docs/introduction/what-is-career-ops](https://career-ops.org/docs/introduction/what-is-career-ops)):

| Score | Next step |
|---|---|
| **≥ 4.5** | Run `/career-ops apply` — high fit, push immediately. |
| **4.0 – 4.4** | Apply, or `/career-ops contacto` for warm intro first. |
| **3.5 – 3.9** | Run `/career-ops deep` — research the company / role before deciding. |
| **< 3.5** | Skip unless you have a specific personal reason. |

career-ops-ui's `#/dashboard` and `#/tracker` highlight every row at or
above 4.0 so you can pick action without re-running anything.

### External docs

Full reference for the underlying career-ops engine
(scanning, evaluation rubric, batch processing, apply flow,
Playwright setup) is at
[career-ops.org/docs](https://career-ops.org/docs):

- [What is career-ops](https://career-ops.org/docs/introduction/what-is-career-ops)
- [Scan job portals](https://career-ops.org/docs/introduction/guides/scan-job-portals)
- [Apply for a job](https://career-ops.org/docs/introduction/guides/apply-for-a-job)
- [Batch-evaluate offers](https://career-ops.org/docs/introduction/guides/batch-evaluate-offers)
- [Set up Playwright](https://career-ops.org/docs/introduction/guides/set-up-playwright)

---

## 1. Quick start — full step-by-step from "create CV" to "applied & messaged"

This is the canonical, button-by-button playbook. Follow it in order
the first time. Every step names the exact route, the exact button,
and what you'll see on success. Sections 2–16 below dive deeper into
each phase.

> **Prefer to just ask?** Open **Ask the docs 💬** (in the sidebar, under Help) and type a question like "How do I scan job portals?" or "How does the two-pager fit score work?". It answers **only** from this guide, in your language, and shows which sections it drew from — it never reads your CV or job search. With an LLM key it answers live; without one it hands you a ready-to-run prompt (already filled with the relevant help sections) to paste into any assistant. The same assistant is also one tap away from **every** page — a robot chat button floats in the bottom-right corner (bottom-left in right-to-left languages); click it to ask without leaving what you're doing.

> **One-command launch & init.** From a terminal you can do the whole
> bootstrap without touching the UI:
>
> ```bash
> career-ops-ui setup      # install deps → doctor → run the server
> career-ops-ui init       # pick LLM provider + paste its key (echo suppressed)
> career-ops-ui doctor     # re-verify any time (exit 0 ⇔ all required green)
> career-ops-ui run        # just launch the server at http://127.0.0.1:4317
> career-ops-ui open       # open + RAISE the dashboard tab in your browser
> ```
>
> After `setup`/`run` the browser tab is opened **and brought to the front**
> automatically (v1.43.0); `career-ops-ui open` does the same on
> demand so you never have to hunt for the dashboard tab. `NO_OPEN=1`
> disables auto-open for headless/CI starts.
>
> `setup` runs the entire chain itself. `init` writes the key to the
> parent `career-ops/.env` through the same validated path the
> `#/config` API-keys tab uses, and sets `LLM_PROVIDER`
> (`auto` | `claude` | `gemini`) which the live evaluate / deep / mode /
> auto-pipeline routes honour. CI form:
> `career-ops-ui init --provider claude --anthropic-key sk-ant-… --yes`.
> Prefer the UI? Continue with the steps below.

### A. Setup (do these once, ~5 minutes)

**career-ops-ui must live at `career-ops/web-ui/`** (nested inside the parent career-ops project). It reads your `cv.md`, `config/`, and `data/` from the parent folder via `../` and does not work standalone. If `career-ops-ui init` is not found after a pull, run `cd career-ops/web-ui && npm install && npx career-ops-ui init`.

**Step 1 — Open the app at `http://127.0.0.1:4317`.** If it isn't
running, in a terminal run `bash bin/start.sh` from the repo root.
The Dashboard (`#/dashboard`) loads.

**Step 2 — Click `❤ Health` in the left sidebar.** Every required
check must be green:

- `cv.md`, `config/profile.yml`, `portals.yml` exist
- API key set (at least one of `ANTHROPIC_API_KEY` / `GEMINI_API_KEY`)
- Playwright installed (only required if you'll use Generate PDF)

If anything is red, the page tells you the exact file or env var to
fix. Don't proceed until Health is green.

**Step 3 — Click `⚒ App settings` in the sidebar.** You land on the
**{{t:config.tabApi}}** tab.
- Paste `ANTHROPIC_API_KEY` (preferred — better long-form scoring)
  and/or `GEMINI_API_KEY`. Get keys from
  <https://console.anthropic.com/settings/keys> or
  <https://aistudio.google.com/apikey>.
- Click **💾 Save**. Then click **▶ Test Anthropic** (or Gemini) — a
  tiny round-trip confirms the key works.

**Step 4 — Switch to the `Profile` tab on the same page.** This is the
direct YAML editor for `config/profile.yml`. Edit at minimum:
- `candidate.full_name` — replace any placeholder ("Jane Smith") with
  your real name
- `candidate.email`, `linkedin`, `github` — used in cover letters
- `target.roles` — the job titles you'll apply to
- `target.comp_total_min_usd` — minimum total comp; offers below this
  get flagged in section D of every evaluation
- `target.archetypes` — the career patterns you accept (single
  most-impactful field)

Click **💾 Save**. Server validates the YAML and stamps the canonical
`# Career-Ops Profile Configuration` header.

### B. CV (do this once, ~10 minutes)

**Step 5 — Click `✎ CV` in the sidebar.** Two columns: editor on the
left, live preview on the right.

**Step 6 — Pick one path to fill the editor:**
- **Upload an existing résumé** — click **📁 Upload CV**, pick any of
  `.docx / .odt / .rtf / .pdf / .html / .txt / .md`. The
  server converts to markdown via pandoc or pdftotext, sanitizes XSS,
  and drops the result in the editor. **Review the conversion** —
  PDFs especially can lose layout fidelity.
- **Paste markdown directly** — the textarea is a markdown editor;
  the right pane is what the LLM (and your future recruiter) will see.
- **Tone tips:** one bullet = one accomplishment with a metric. Keep
  under 1500 words. Sections in this order: Summary, Experience,
  Projects, Education, Skills.

**Step 7 — Click `💾 Save` (top-right of CV page).** The server
sanitizes (`<script>` / `javascript:` / inline handlers stripped) and
writes `cv.md`. Toast: *"Saved"*.

**Step 8 (optional) — Click `📄 Generate PDF`.** Runs
`generate-pdf.mjs` in the parent (Playwright required) and
**the new PDF auto-downloads** to your browser when done. The list at the
bottom of the page keeps every previously generated file.

### C. Find vacancies (~2 minutes per scan)

**Step 9 — Click `🌐 Scan` in the sidebar.** Confirm `portals.yml`
lists the boards you care about (sections 5 of this help). Press the
**🌐 Scan now** button. A live SSE log streams while the scanner
walks Greenhouse / Ashby / Lever / Workable / SmartRecruiters / Workday (English boards) and hh.ru / Habr
Career (Russian boards if enabled).

**Step 10 — When the scan finishes, review results.** Click any
company tag to filter; click the ↗ icon to open the company's
careers page in a new tab. Every vacancy that survived the
title-filter is queued in the Pipeline. Each result row keeps the
posting to two compact lines — title on top, a details line of
small icons underneath (title fit, seniority boost, match score,
source and date) — and long result lists are paginated.

### D. Score the offers (~30 seconds per JD)

**Step 11 — Click `Pipeline` in the sidebar.** You see every URL
the scanner queued. Click an entry to preview the JD inline.

**Step 12 — Click `▶ Evaluate` next to any JD.** This jumps to
`#/evaluate`. With an API key set, it runs live; without one, you
get a manual prompt to paste into your own LLM. Live mode produces a
**0–5 score** against your CV across sections A–G (Role / Company /
Compensation / Risk / Stretch / Cultural fit / Verdict). Save lands
in `reports/<date>-<slug>.md`.

**Step 13 — Click `Reports` in the sidebar** and review the latest
evaluation. Anything below your `comp_total_min_usd` is flagged red
in section D. Anything with `Verdict: pursue` is your shortlist.

### E. Decide & deeply research the shortlisted company (~3 minutes)

**Step 14 — Pick a vacancy worth pursuing. Click `Deep research` in the sidebar.**
Enter the company name and role. The model
produces a 7-section company brief (mission, recent news, tech
stack, hiring signals, comp benchmarks, risks, recommended angle).
Save lands in `interview-prep/<company>-<role>.md`.

### F. Apply (~5 minutes per application)

**Step 15 — Click `Apply checklist` in the sidebar.** Paste the
vacancy URL + JD. The helper generates a step-by-step submission
checklist:
- Tailored cover-letter draft (uses your `cv.md` + `profile.yml`)
- Specific keywords to mirror from the JD
- Files to attach (CV PDF — see step 8)
- Where to apply (the canonical careers URL, not aggregator
  redirects)
- Reminder: **NEVER auto-submit** — final review and submission is
  always manual.

**Step 16 — Open the careers page in a new tab.** Use the apply
checklist as your todo list. Submit through the company's actual
form. Attach the PDF you generated in step 8.

**Step 17 — Reach out to a real human.** Open the **Outreach** mode
(`#/contacto` in the sidebar). The model drafts a short LinkedIn /
email message tailored to the company brief from step 14. Personalize
the opener (one specific detail from your deep-research brief).
Send it.

### G. Track & follow up (continuous)

**Step 18 — Click `Tracker` in the sidebar** and add a row for
the application: company, role, score, status `Applied`, link to the
report, link to the deep-research brief. Date is auto-filled.

**Step 19 — A week later: open `Follow-up` mode** (`#/followup`).
Drafts a polite check-in email referencing the original application.
Send. Update tracker status to `Followed up`.

**Step 20 — When you get an interview invite, run `Interview prep` mode** (`#/interview-prep`).
Generates targeted prep for the
specific company + stage (system design / behavioral / coding).
Pulls from the deep-research brief automatically.

**Step 21 — Got the offer? Update Tracker status to `Offer`** and
revisit the comp section of your evaluation report — your minimum
acceptance number is right there.

### TL;DR — sidebar order matches the workflow

`Health → App settings → Profile → CV → Scan → Pipeline → Evaluate
→ Reports → Deep research → Apply checklist → Outreach → Tracker
→ Follow-up → Interview prep → Activity log`

The sidebar groups these same pages by phase (**Sourcing** →
**Decision** → **Application** → …), so the workflow order and the
menu order stay the same; **Cmd/Ctrl+K** opens the **Command menu**
(`nav.v2.palette`) if you'd rather type three letters than scan the
list. That's it. 21 steps, button-by-button, from zero to offer.

### One-click Auto-pipeline (`#/auto`) — the 21-step shortcut

If you just want to score one specific posting fast, skip the manual
walkthrough. **Sidebar → ✨ Auto-pipeline** (or the ✨ button on the
Dashboard) opens a dedicated screen: paste the job URL, press **Enter**
or click **Run auto-pipeline** (`auto.run`), and the server runs the
whole chain in one observable pass:

1. **Validating URL** (`auto.step.validate`) — SSRF-safe check
   (`isValidJobUrl`); rejects loopback / `file:` / private IPs /
   script chars.
2. **Fetching job description** (`auto.step.fetch`) — `safeGet`
   (DNS-pinned, redirect-revalidated) pulls + sanitizes the JD.
3. **Evaluating against your CV** (`auto.step.evaluate`) — Anthropic
   (preferred) → Gemini fallback → manual-prompt if no key.
4. **Saving report** (`auto.step.report`) — writes `reports/<slug>.md`
   with score + legitimacy in the header.
5. **Adding to tracker** (`auto.step.tracker`) — appends a row to
   `data/applications.md`.

Live feedback is a vertical **stepper** (each step lights up
running → done / failed; `aria-current` marks the active one and a
polite screen-reader live-region announces every transition). On
success the result card deep-links straight to the saved report
(**View report**, `auto.viewReport`) and the **tracker**
(`auto.viewTracker`). A failed step is marked red with its message and
the button re-enables so you can fix the URL and retry without
reloading. Starting a new run while one is still going is safe: the
older run marks itself **{{t:auto.superseded}}**
(`auto.superseded`) instead of double-spending on a stale answer.

The empty page is honest about its one field: an **Example** tag and a
**Try an example URL** button (`v2empty.auto.tryExample`) fill the
input with a sample posting — **nothing runs until you press Run**
(`v2empty.auto.hint`), so exploring costs nothing.

**No API key?** The pipeline runs in **manual mode**: steps 3–5
collapse and you get a ready-to-paste prompt card (copy into Claude
Code / Anthropic / Gemini). No live LLM call, no spend.

`#/auto` is linkable: `#/auto?url=<encoded>&go=1` opens the screen and
auto-starts. The dashboard ✨ button and this sidebar entry both land
here (single coherent flow — the pre-1.34 transient modal was promoted
to this page).
> **CLI (v1.38.0).** One command does the chain: `career-ops-ui setup` (bootstrap → install → start). Standalone verbs: `career-ops-ui doctor` (env/keys/tooling check — same engine as the Health page; exit 1 on any required failure), `career-ops-ui run`, `career-ops-ui init` (provider+key wizard, v1.39.0).
> **Providers (v1.39.0).** API-keys tab adds an `LLM_PROVIDER` select (`auto` = Anthropic→Gemini default · `claude` · `gemini`) and an `OPENAI_API_KEY` field (Codex/OpenCode CLI side). `career-ops-ui init` is an interactive wizard for the same.
>
> **Providers (v1.57.0).** Headless live-eval now spans **Anthropic → Gemini → OpenAI → Qwen → OpenRouter → GitHub Models → Hermes → DeepSeek → GLM (Z.ai) → Kimi (Moonshot) → MiniMax → Mistral → Grok (xAI) → Together → Fireworks → Ollama → BytePlus Ark → Volcengine Ark** (the `auto` order; `LLM_PROVIDER` pins one). **OpenRouter** — one `OPENROUTER_API_KEY` fronts 300+ models; the `OPENROUTER_MODEL` dropdown loads OpenRouter's live catalogue (server-side proxy, curated offline fallback). Also fixed: keys pasted with a trailing newline / surrounding spaces are now trimmed before validation, so `/#/config` no longer shows "validation failed" for any provider.



---

## 2. App settings & API keys (`#/config`)

> **New in v1.55 → v1.56.** With **no** LLM key set, a red banner on every screen explains that ⚡ Run-live is in manual-prompt mode and links here; once a key is set it becomes a quiet chip naming the active provider. Before any ⚡ Run-live button (`#/auto`, `#/evaluate`, `#/deep`, modes) an honest cost ballpark shows (e.g. "Estimated cost: OpenAI gpt-5-codex · ~$0.04/eval", or a no-API-cost note in manual mode). `#/scan` tucks secondary filters behind an **Advanced filters** disclosure; `#/tracker` adds clickable funnel chips + optional server-side pagination; `#/pipeline` virtualizes past 1000 rows.

Three tabs:

1. **{{t:config.tabApi}}** — structured field form over the parent
   project's `.env` (same file the career-ops Node scripts read on
   startup). Grouped: API keys / Runtime / Regional sources. The tab
   also exposes per-provider model selectors — `OPENAI_MODEL`
   (OpenAI/Codex) alongside `ANTHROPIC_MODEL` and `GEMINI_MODEL`.
2. **Profile** — **field-by-field form** over `config/profile.yml`
   (web-ui 1.32.0). Save **merges** into the file — your archetypes,
   proof points, and any custom keys are preserved untouched.
3. **Modes** — **structured field-form** for `modes/_profile.md`
   (web-ui 1.54.3), derived from the documented schema. List-type
   sections — **Target Roles / Adaptive Framing / Comp Targets** —
   render as repeatable line-item inputs (add/remove rows); prose
   sections — **Exit Narrative / Location Policy** — render as
   labelled textareas; any unknown or non-list section falls back to
   a labelled verbatim textarea. Save still **merges by section** —
   the preamble, untouched sections, and any custom sections are
   preserved byte-for-byte. An *Advanced: raw markdown* disclosure
   remains for full-file edits — adding/removing sections or editing
   the preamble.

A save in any tab propagates immediately — no server restart.

**Setting up your LLM provider (step by step).** The web UI's ⚡ live evaluation runs *headless* and uses one API key. It works via "OR" — set **any one** of these and it just works; with several set, `auto` prefers them in this order: Anthropic → Gemini → OpenAI → Qwen → OpenRouter → GitHub Models → Hermes → DeepSeek → GLM (Z.ai) → Kimi (Moonshot) → MiniMax → Mistral → Grok (xAI) → Together → Fireworks → Ollama → BytePlus Ark → Volcengine Ark. (career-ops itself is CLI-agnostic — you also run it inside Claude Code, Cursor, Codex, Gemini, OpenCode, Antigravity, Grok Build, Qwen, Copilot or Kimi; that's separate from this headless key.)

1. Open `#/config` → the **{{t:config.tabApi}}** tab.
2. Pick your provider in **`LLM_PROVIDER`**: `auto` (use whichever key is set), or force one with any provider slug — `claude` / `gemini` / `openai` / `qwen` / `openrouter` / `github` / `hermes` / `deepseek` / `zai` / `kimi` / `minimax` / `mistral` / `grok` / `together` / `fireworks` / `ollama`.
3. Fill the key + model for the provider you chose:
   - **Anthropic** — set `ANTHROPIC_API_KEY` (console.anthropic.com), optionally `ANTHROPIC_MODEL` (default `claude-sonnet-4-6`).
   - **Gemini** — set `GEMINI_API_KEY` (aistudio.google.com/apikey), optionally `GEMINI_MODEL` (default `gemini-3.6-flash`).
   - **OpenAI** — set `OPENAI_API_KEY` (platform.openai.com), optionally `OPENAI_MODEL` (default `gpt-5-codex`).
   - **Qwen** — set `QWEN_API_KEY` (Alibaba Model Studio / DashScope, dashscope.console.aliyun.com), optionally `QWEN_MODEL` (default `qwen-max`). For the mainland-CN endpoint set `QWEN_BASE_URL` in the raw `.env`.
   - **More OpenAI-compatible providers (v1.216.0)** — each is one key away, same ⚡ live eval and monogram tile in the field list: **DeepSeek** (`DEEPSEEK_API_KEY`, platform.deepseek.com), **GLM / Z.ai** (`ZAI_API_KEY`, z.ai — `ZAI_BASE_URL` switches to the China endpoint `open.bigmodel.cn`), **Kimi / Moonshot** (`MOONSHOT_API_KEY`, platform.moonshot.ai — `MOONSHOT_BASE_URL` for the CN endpoint), **MiniMax** (`MINIMAX_API_KEY`), **Mistral** (`MISTRAL_API_KEY`, console.mistral.ai), **Grok / xAI** (`XAI_API_KEY`, console.x.ai), **Together** (`TOGETHER_API_KEY`, together.ai — open-weight models including Thinking Machines' **Inkling**, `thinkingmachines/Inkling`), **Fireworks** (`FIREWORKS_API_KEY`, fireworks.ai), and **Ollama** — fully local, **no key**: set `OLLAMA_BASE_URL` (default `http://localhost:11434/v1`) and run `ollama serve`. Each has an optional `*_MODEL` field with a sensible default.
4. Click **Save**. Keys write to the parent project's `.env`; the change takes effect immediately — no server restart needed.
5. Verify on `#/evaluate`: paste a job URL/description and press **⚡ Run live**. The result header shows which provider ran (`anthropic` / `gemini` / `openai` / `qwen`). No key set anywhere → you get the copy-paste manual prompt instead.

Secrets are masked after saving and never logged. Model-id fields (`*_MODEL`) are not secret.

### Profile tab (field form — v1.32.0)

Before v1.32.0 this tab was a single raw-YAML textarea where every
setting lived in one undifferentiated blob. It is now a structured
form, fields grouped into three collapsible sections:

- **Candidate** — Full name (required), Email, Phone, Location,
  LinkedIn, GitHub, Portfolio URL, X / Twitter.
- **Narrative** — Headline, Exit story.
- **Compensation** — Target range, Currency, Walk-away minimum,
  Location flexibility.
- **Structured array editors** (web-ui 1.35.0) — add/remove-row
  editors for the list-shaped fields, so even these no longer need
  the raw YAML: **Target roles** + **Superpowers** (string lists);
  **Archetypes** (name / level / fit rows); **Proof points** (name /
  url / hero-metric rows). Empty rows are dropped; an emptied list
  removes the key cleanly. Same merge-not-replace guarantee — every
  array you don't touch survives untouched.

How the save is safe:

- The form sends only the 14 modeled scalar paths as
  `{ fields: { "candidate.full_name": … } }`. The server
  **reads the existing `config/profile.yml`, sets/clears only those leaves, and re-serializes the whole object**
  — so nested arrays the form does
  not model (`target_roles.archetypes`, `narrative.proof_points`,
  `narrative.superpowers`) and any custom keys you added by hand
  **survive the round-trip untouched**. Clearing a field removes that
  key cleanly (no `phone: ""` residue).
- Validation still requires a full name; the `# Career-Ops Profile
  Configuration` header is stamped automatically.
- One tradeoff: a field-form save
  **re-serializes the YAML, so inline `#` comments are lost**. To preserve comments or to edit nested
  arrays, use the **Advanced: edit raw YAML** disclosure at the
  bottom of the tab — it is the pre-1.32 full-file editor, unchanged
  (replaces the whole file on save).
- The read-only summary at `#/profile` is the visual companion.

### Recognized keys

The most commonly needed keys. This is a selection, not the registry — `#/config` lists **all** recognized keys, grouped, with a hint on each.

| Key | What it does | Where to get it |
|---|---|---|
| `ANTHROPIC_API_KEY` | Enables live Anthropic SDK calls. Preferred when both Anthropic + Gemini are set — better long-form structured output for JD scoring and deep research. | <https://console.anthropic.com/settings/keys> |
| `ANTHROPIC_MODEL` | Override the default `claude-sonnet-4-6`. Try `claude-opus-4-7` for harder reasoning, `claude-haiku-4-5-20251001` for cheap-and-fast. | — |
| `GEMINI_API_KEY` | Fallback when no Anthropic key. Used by `gemini-eval.mjs` for `oferta` mode. Free tier works for low volume. | <https://aistudio.google.com/apikey> |
| `GEMINI_MODEL` | Override default Gemini model. | — |
| `PORT` | Express bind port. Default 4317. | — |
| `HOST` | Bind address. Default `127.0.0.1`. Setting `0.0.0.0` exposes the UI on the LAN — **no auth gate yet**, see Production-readiness doc. | — |

### Behavior

- **Read** (`GET /api/config`) returns every recognized key. Secret
  keys (`ANTHROPIC_API_KEY`, `GEMINI_API_KEY`) are **masked** — you see
  `sk-ant•••••••a1b2`, never the full value.
- **Save** (`POST /api/config`) validates each value, writes to
  `<parent>/.env`, and immediately applies to the running process.
  No restart needed.
- **Empty value deletes** the key — the setting goes back to *not set*, and the project default applies again.
- **Dropdowns lead with “Use the default (…)”.** Choosing it means the key is *not set* in `.env`: the app uses the project default, and you keep getting the new one whenever the project changes it. Choosing the same value from the list below **pins** it — it stays even after the default moves.
- **A field you never touch is never written.** An unset field shows the default so you can see what the server will use; that displayed value is not saved unless you actually edit the field.
- **Save reports what changed.** The toast counts keys written *and* keys removed, so clearing a field shows `· 1`, not `· 0`.

### Smoke-test buttons

After saving, click **▶ Test Anthropic** or **▶ Test Gemini** — both
fire a tiny prompt (≤256 tokens output) so you spend essentially
nothing while confirming the key is wired up correctly. Returns a
~200-character sample on success.

**AI CLI tools tab.** career-ops is Claude-Code-driven but works with any agent CLI on the open skill standard. The **AI CLI tools** tab lists the ones it knows about — Claude Code, Cursor, Codex, Gemini CLI, OpenCode, GitHub Copilot CLI, Qwen, Antigravity, Kimi CLI, Grok Build CLI — and shows which are **installed on the machine running the server** and where. It's a read-only scan of the server's `PATH`: it only checks whether the binary exists, it **never runs it** (no `--version`, no execution), and writes nothing. If none show up, install one (e.g. Claude Code) to drive the pipeline from your terminal.

**Appearance — company logos.** The **Appearance** card has one toggle: **{{t:appear.logos}}**. Off by default. When on, each scan row shows the company's logo — its **favicon fetched from its own domain** and proxied through the server (`/api/logo`), so no third-party logo service ever learns which employers you're viewing. Postings hosted on a shared job board (Greenhouse, Lever, Ashby, …) show a coloured **letter badge** instead of the board's icon, and any logo that fails to load falls back to the same badge. It's purely cosmetic — nothing is written and no CV/profile data is involved.

### Setup doctor — spot an incomplete CV or profile

The **Setup doctor** tab on `#/config` runs a read-only check that your `cv.md` and `config/profile.yml` are actually filled in — and warns when leftover example or placeholder data, or hardcoded metrics in your prompt files (`modes/_shared.md`, `modes/_writing.md`, `batch/batch-prompt.md`), slip through. It separates **errors** (something the pipeline needs is missing, such as no `cv.md`) from **warnings** (example data still present, a CV that looks too short, a suspicious metric). Nothing is written and nothing is sent anywhere — it only reads and reports. Press **Re-run check** after you edit those files. On a standalone install without the parent project, the tab shows a muted "not available" line instead.

---

## 3. Profile (`#/profile` — also reachable as `#/settings`)

A read-only summary card view of `config/profile.yml`. **To edit**,
go to **App settings → Profile tab** (`#/config` → Profile) — since
web-ui 1.32.0 that is a field-by-field form (Candidate / Narrative /
Compensation), not a raw-YAML blob. Saves merge into the same file;
this page re-parses on reload.

The fields that matter most:

- `candidate.full_name` — used in every prompt.
  **Replace the template `Jane Smith`** before scanning anything for real, or your
  generated cover letters will go out under the placeholder name.
- `candidate.email`, `linkedin`, `github` — referenced in cover-letter
  generation and the apply checklist.
- `target.roles` — accepted job titles. The scanner's positive filter
  uses this implicitly (via `portals.yml::title_filter`).
- `target.comp_total_min_usd` — minimum total comp. Section D of every
  evaluation flags offers below this.
- `target.archetypes` — the *most important field*. These are the
  career patterns you accept (e.g. `Tech-Lead-Backend`,
  `Founding-Engineer`, `Data-Platform`). Every JD is matched against
  them and the best-fit archetype lands in the report header.

The Health page surfaces a **Profile customized** check that fails as
long as `full_name` matches a known placeholder name.

---

## 4. CV (`#/cv`)

Single source of truth for every evaluation, deep research, and cover
letter. Lives in `cv.md` at the parent project root.

### Editing options

- **Paste it directly** — the textarea on the left is a markdown
  editor. The right-hand pane mirrors what the LLM (and your future
  recruiter) sees.
- **📁 Upload CV** — pick a local file in any of these formats and
  the server converts it to markdown for you:
  - **Text formats** — `.md`, `.markdown`, `.txt`, `.html`, `.htm`
    are passed through (HTML goes via pandoc → GFM markdown).
  - **Office formats** — `.docx`, `.odt`, `.rtf` are
    converted via **pandoc** (`brew install pandoc` on macOS,
    `apt install pandoc` on Linux).
  - **PDF** — `.pdf` is extracted via **pdftotext** from Poppler
    (`brew install poppler` / `apt install poppler-utils`).
  - The converted markdown lands in the editor; click **💾 Save**
    to persist. The result is sanitized (same XSS strip as paste).
  - Hard cap: **10 MB** per upload. Larger files → 413.
- **From LinkedIn** — easiest path: open Claude Code in the parent
  project, run `/career-ops`, paste your LinkedIn URL, and ask
  `extract my CV from this and write it to cv.md`.

### What gets sanitized

Server-side, every PUT to `/api/cv` runs through `stripDangerousMarkdown`:

- `<script>`, `<iframe>`, `<object>`, `<embed>`, `<svg>`, `<style>`,
  `<form>` tags — removed entirely.
- Inline event handlers (`onclick=`, `onerror=`, etc.) — stripped.
- `javascript:`, `vbscript:`, `data:text/html` URI schemes — neutered.

The response includes `sanitized: true` whenever any of the above were
removed, so you know if the source had something nasty.

Max body size: 1 MB. Anything larger returns 413.

### Other buttons

- **sync-check** — runs `cv-sync-check.mjs` in the parent project.
  Flags inconsistencies: a project listed in your CV but not in
  `data/applications.md` archetypes, etc.
- **📄 Generate PDF** — streams `generate-pdf.mjs`. Output lands in
  `output/*.pdf`. Requires Playwright (Health page shows whether it's
  installed in the parent's `node_modules`). When generation finishes,
  the **newest** PDF is auto-downloaded to your default Downloads
  folder; the on-page list keeps every previously generated file.

### Tone / format tips

- One bullet = one accomplishment with a metric.
  *"Reduced p99 latency by 38%"* beats *"improved performance"* for
  every evaluation rubric.
- Sections in this order: **Summary** (3–5 lines), **Experience**
  (reverse-chronological), **Projects** (max 5), **Education**,
  **Skills** (deduplicated, no buzzword soup).
- Keep it under 1500 words. The scoring rubric uses dense info; a
  sprawling CV gets penalized for noise.

---

## 5. Portals & sources (`portals.yml`)

The scanner config lives in `portals.yml` at the parent root. Three
sections matter. The SPA's three sections (below) match the canonical
career-ops.org schema from
[scan-job-portals](https://career-ops.org/docs/introduction/guides/scan-job-portals)
1:1.

> **Shortcut:** the `#/portals` URL now resolves straight to **App settings**
> and (when a regional source is configured) jumps to the
> **Regional sources** group — so a bookmarked or typed `#/portals`
> link no longer 404s (v1.42.0).

### `title_filter`

```yaml
title_filter:
  positive: [backend, engineer, senior, tech lead, golang, php]
  negative: [junior, intern, frontend, ios, android, java]
  seniority_boost: [Senior, Staff, Lead, Principal]
```

A scanned vacancy passes when its title contains **at least one positive**
keyword AND **none of the negative** keywords. Tune both.
Keywords are case-insensitive substrings.

`seniority_boost` is the third title-filter key. Keywords listed
here don't filter anything out — they push matching jobs higher in
the results so a "Senior Backend Engineer" lands above an "Engineer".
Default: `["Senior", "Staff", "Lead"]`. Tune to match how your
target roles are titled.

Start with 3–5 positive keywords for clarity; broaden later.

### `location_filter` (optional — web-ui 1.33.0, parent #570)

```yaml
location_filter:
  allow:
    - "Remote"
    - "United States"
    - "Atlanta"
  block:
    - "India"
    - "London"
    - "Germany"
```

Filters scanned vacancies by their **location** string (case-insensitive
substring), applied by both the ATS sweep and the regional sweep.
Semantics, identical to the canonical career-ops `scan.mjs`:

- No `location_filter` key → every location passes (default).
- A vacancy with an **empty/missing** location → passes (missing data
  is not penalized).
- A `block` keyword match → **rejected** (block takes precedence over
  allow).
- An `always_allow` keyword match → **passes** even when a `block` keyword also matches — the escape hatch for multi-country location strings (v1.248.1).
- A `block_hard` keyword match → **rejected**, and `always_allow` cannot override it.
- `allow` empty → passes (block already cleared it).
- `allow` non-empty → must match **at least one** keyword.

Top-level key in `portals.yml` (a sibling of `title_filter`, not nested
under `russian_portals`). Use it to drop jobs that survived the
title filter but are in a region you can't take.

Start with 3–5 positive keywords for clarity; broaden later.

**`content_filter` (optional — web-ui 1.75.0, parent #974).** A top-level
sibling of `location_filter` with the same `positive` / `negative` keyword
lists, but matched against a posting's **description / snippet** text instead
of its location:

```yaml
content_filter:
  positive: ["python", "machine learning"]
  negative: ["security clearance", "on-site only"]
```

Identical semantics to `location_filter`: no key → everything passes; a posting
with an **empty/missing** description passes (missing data isn't penalized); a
`negative` match → rejected; `positive` empty → passes; `positive` non-empty →
must match at least one keyword (case-insensitive substring). Applied by both
the ATS and the regional sweeps. Only sources that ship a description/snippet
(e.g. RSS) are affected — every other posting passes — so enabling it never
silently drops rows from sources that don't carry a body. Use it to drop a
title-passing posting whose body reveals a deal-breaker.

**`trust_filter` (optional — web-ui 1.76.0, parent career-ops v1.13.0).** A
top-level block that **annotates** (never drops) each scanned posting with a
trust score (0–100), a level (`high` / `medium` / `low`) and flags. Off unless
present and not disabled:

```yaml
trust_filter:
  enabled: true
  suspicious_domains: ["bit.ly", "tinyurl.com"]   # optional — overrides the default shortener list
  ats_allowlist: ["greenhouse.io", "ashbyhq.com"] # optional — overrides the default ATS host allowlist
```

Heuristics: missing apply URL (−40), invalid URL (−50), suspicious shortener
domain (−25), company↔domain mismatch (−15, skipped for known ATS hosts).
Postings below `high` get a language-neutral **⚠ score** badge in the `#/scan`
table (the tooltip lists the flag codes), so you can eyeball low-trust rows
without anything being filtered out. Leave the block out entirely to keep the
pre-1.76 behaviour (no annotation, no badge).

### `years_min` (optional — web-ui 1.262.0)

```yaml
years_min: 3
```

Skips postings whose description states a minimum experience below your bar.
The parser reads stated requirements only — a posting without a stated number
always passes (never dropped on a guess). Skipped rows are recorded in
`data/scan-history.tsv` as `skipped_experience`, an observational status that
never pins a URL, so the posting resurfaces on a later scan.

### `search_queries`

```yaml
search_queries:
  - name: "Greenhouse — Rails Engineer"
    query: 'site:job-boards.greenhouse.io "Rails Engineer" OR "Ruby on Rails" remote'
    enabled: true
  - name: "Ashby — Senior Backend"
    query: 'site:jobs.ashbyhq.com "Senior Backend" remote'
    enabled: false
```

`search_queries` drive the AI-powered Option B scan (`/career-ops scan`
inside Claude Code / Cursor / Codex). They are NOT executed by the in-process
`npm run scan` (which only hits public boards APIs). Use them when
you want to discover roles at companies not yet in
`tracked_companies`. Set `enabled: false` to keep an entry without
running it.

### `tracked_companies`

```yaml
tracked_companies:
  - { name: Stripe,     enabled: true, careers_url: https://job-boards.greenhouse.io/stripe }
  - { name: Linear,     enabled: true, careers_url: https://jobs.ashbyhq.com/linear }
  - { name: JetBrains,  enabled: true, careers_url: https://jobs.lever.co/jetbrains }
```

Required fields per entry: `name` and `careers_url`. Optional:
`api` (explicit Greenhouse / Ashby / Lever / Workable / SmartRecruiters / Workday
endpoint), `enabled: true|false` to include/exclude without deleting
the entry. The ATS scanner detects the ATS from the URL pattern
(`job-boards.greenhouse.io/<slug>` → Greenhouse, etc.) and fetches each
company's public boards-api directly. Companies without a recognizable
ATS are skipped (the **Active Companies** card on `/#/scan` shows them
in gray with `○`).

**Per-tenant ATS providers (v1.76.0 — parent career-ops v1.13.0 parity).** Six
more ATSes auto-detect straight from `careers_url` (or an explicit `api:`), no
`provider:` needed:

```yaml
tracked_companies:
  - { name: Acme,    enabled: true, careers_url: https://acme.bamboohr.com }          # BambooHR
  - { name: Foo,     enabled: true, careers_url: https://foo.breezy.hr }              # Breezy HR
  - { name: Bar,     enabled: true, careers_url: https://bar.jobs.personio.de }       # Personio (XML feed)
  - { name: Baz,     enabled: true, careers_url: https://baz.recruitee.com }          # Recruitee
  - { name: SolidCo, enabled: true, careers_url: https://solid.jobs/public-api/offers/it }  # SolidJobs
  # Comeet needs the full careers-api URL (uid + token aren't in the branded page):
  - { name: ComeetCo, enabled: true, api: https://www.comeet.co/careers-api/2.0/company/<uid>/positions?token=<token> }
```

Each pins its host with an anchored regex + `redirect:'error'` (SSRF-safe). See
`docs/portals-examples.md` for fuller copy-paste entries.

**Pinning a Personio tenant (v1.237.0).** Many companies embed their Personio board as
an **iframe** on a branded careers page, so `careers_url` points at the company's own
domain while the feed actually lives at `<slug>.jobs.personio.de`. Without a pin those
boards resolve to nothing. Give the tenant slug explicitly and it wins over
`careers_url`:

```yaml
tracked_companies:
  - { name: Acme, enabled: true, provider: personio, personio: acme, careers_url: https://acme.com/careers }
```

The slug is charset-restricted (letters, digits and hyphens, not starting with a
hyphen, at most 63 characters) and the resulting URL still goes through the same host
allowlist and HTTPS check — a slug containing a dot, slash, `@` or `:` is refused and
the entry falls back to `careers_url`.

**Showing employment type in the title (Jobstreet / SEEK, v1.237.0).** Opt in with
`appendWorkType` and the listing's work types are appended to the title, so title
filters and triage can see them at scan time. Off by default:

```yaml
tracked_companies:
  - name: Acme
    enabled: true
    provider: jobstreet
    jobstreet: { siteKey: AU-Main, appendWorkType: true }   # → "Strategy Consultant [Part time]"
```

`siteKey` selects the market: `ID-Main` (id.jobstreet.com), `SG-Main`, `MY-Main`,
`HK-Main` (hk.jobsdb.com), `AU-Main` (au.seek.com, www.seek.com.au) and `NZ-Main` (nz.seek.com, www.seek.co.nz).
The job link is built per market — only the Indonesian hosts use the `/id/` locale
prefix, so a link built for any other market with it returns 404 (fixed in v1.237.0).

### `rss` (RSS / Atom boards)

```yaml
tracked_companies:
  - { name: LaraJobs, enabled: true, provider: rss, rss: https://larajobs.com/feed }
  - { name: WeWorkRemotely, enabled: true, provider: rss, rss: https://weworkremotely.com/remote-jobs.rss }
  - { name: FreshRemoteRoles, enabled: true, provider: rss, rss: https://freshremoteroles.com/feeds/directions/engineering.xml }
```

Point the scanner at any job board that publishes an RSS/Atom feed (LaraJobs, WeWorkRemotely, RemoteOK, golangprojects, …) by adding an entry with `provider: rss` plus an `rss:` (or `feed_url:`) key — **no code changes**. The RSS adapter parses each `<item>` (CDATA + HTML entities, titles/companies tag-stripped), normalizes it to a job, and runs the same `title_filter` / `location_filter` + dedup + pipeline-append flow as ATS sources. **RSS** then appears as a selectable source in the `#/scan` filter dropdown. (web-ui v1.62.x)


### `telegram_channels` (public Telegram job channels)

```yaml
telegram_channels:
  enabled: true
  max_posts: 100          # default cap per channel (hard cap 300)
  channels:
    - { name: "PHP jobs", channel: rabotaphp }
    - { name: "Salary PM", channel: salary_pm, max_posts: 50 }
```

Scan any **public** Telegram channel by listing it here — no bot token, no API key. Each channel is read from its public web preview at `https://t.me/s/<channel>`, which is plain server-rendered HTML. `channel:` accepts any form (`rabotaphp`, `@rabotaphp`, or a full `t.me/…` link); `max_posts:` caps how many recent posts are read (default 100, hard cap 300). Channels live in their own top-level block rather than in `tracked_companies` because a channel is not an employer and has no careers URL to detect.

**A channel post is prose, not a job record** — there are no structured fields. The source lifts a title from the first substantive line, reads company / location / salary only from explicit labels (`Компания:`, `Локация:`), and leaves the full text in the description. Separating real postings from ads and digests is your `title_filter`'s job. A private or non-existent channel is reported as an **error**, never as "no vacancies". **Telegram** then appears as a selectable source in the `#/scan` filter dropdown. (web-ui v1.228.0)


### `russian_portals`

```yaml
russian_portals:
  sources: ["hh", "habr", "trudvsem", "getmatch", "geekjob"]      # or just one
  area: 113                 # 1=Moscow, 2=SPb, 113=Russia, 1001=remote
  per_page: 50
  only_remote: false
  queries:
    - "Senior PHP"
    - "Senior Go"
    - "Тимлид PHP"
```

`queries` are case-insensitive substring matches against vacancy titles
on hh.ru and Habr Career. **Be careful with overlap with the negative list**
— if `"Senior PHP"` is in `queries` but `"php"` ends up in
`title_filter.negative`, the scan will return zero results and the
console will warn you about the conflict.


### Configuring Russian portals — detailed setup guide

v1.29.0 ships 5 Russian-language adapters. Two need nothing more than the default UA (`habr-career`, HTML scrape; `trudvsem`, government open-data API — no key, no IP gate). Two are HTML scrapes of tech boards (`getmatch`, `geekjob` — also no key). One is the canonical hh.ru API which may 403 from non-Russian IPs unless you set a `HH_USER_AGENT` env var via **App settings → {{t:config.tabApi}}** (or run the server from a Russian IP / VPN exit node).

#### Source inventory

| Source key | Display label | Type | Auth | Geo restriction |
|---|---|---|---|---|
| `hh` | hh.ru | JSON API | optional `HH_USER_AGENT` | non-RU IPs may 403 |
| `habr` | Habr Career | HTML | none | none |
| `trudvsem` | Trudvsem | JSON API (open-data) | none | none |
| `getmatch` | GetMatch | HTML | none | none |
| `geekjob` | GeekJob | HTML | none | none |

#### Step 1 — Open `portals.yml`

The file lives in the parent `career-ops/` root (NOT inside `web-ui/`). If it doesn't exist yet, copy the example shipped with the parent project:

```bash
# from the parent career-ops/ root (NOT web-ui/)
cp templates/portals.example.yml portals.yml
$EDITOR portals.yml
```

#### Step 2 — Enable all 5 sources

Add or update the `russian_portals` block to list every source you want to scan. The order in the array is irrelevant; the scanner walks them in registry order.

```yaml
russian_portals:
  sources: ["hh", "habr", "trudvsem", "getmatch", "geekjob"]
  area: 113                  # 1=Moscow, 2=SPb, 113=Russia, 1001=remote
  per_page: 50               # how many vacancies per query per source
  only_remote: false         # set true to keep only remote postings
  queries:
    - "Senior PHP"
    - "Senior Go"
    - "Backend Senior"
    - "Тимлид PHP"
```

#### Step 3 — Tune queries and filters

`queries` are the strings the scanner uses to search each source. Each query runs once on every source — so 4 queries × 5 sources = 20 calls per scan. Keep the list focused (3–7 queries) to keep scan time under a minute. `area` is the hh.ru region code (other sources ignore it). `per_page` caps how many vacancies each source returns per query. `only_remote: true` filters every result to remote-only at the adapter level (the result table still has a separate Remote chip).

#### Common pitfalls

**Negative-list collision.** If a word from a query (`"php"`, `"senior"`) also appears in `title_filter.negative`, every result is filtered out before you see it. The scanner emits a stderr collision warning at scan time — look for the line `⚠ config: query "Senior PHP" contains "php" which is in the negative list`. Fix by removing the colliding word from `negative`:

```yaml
title_filter:
  positive: [backend, senior, lead, php, go, golang, python]
  negative: [junior, intern, frontend, ios, android]
russian_portals:
  queries:
    - "Senior PHP"     # OK — "php" no longer in negative list
    - "Senior Go"
```

#### Disabling one source temporarily

To disable a source without deleting its data, just drop its key from `sources`:

```yaml
russian_portals:
  sources: ["hh", "habr", "trudvsem"]   # only 3 of 5 sources will run
```

#### Verifying the setup

After saving `portals.yml`:

```bash
# 1. Save portals.yml.
# 2. In the SPA, switch to #/scan.
# 3. Click 🌐 Scan now.
# 4. Watch the SSE log for the per-source line per query:
#       "Senior PHP"
#         hh.ru    18
#         habr     21
#         trudvsem  3
#         getmatch  0
#         geekjob   2
#    A value of 0 is normal for some queries — it just means that
#    source had no matches. A "geo-blocked" or "timeout" line means
#    the adapter reached the site but couldn't read results.
```

### CLI bootstrap flow ([scan-job-portals](https://career-ops.org/docs/introduction/guides/scan-job-portals))

The canonical career-ops setup (run from the parent root once):

```bash
cp templates/portals.example.yml portals.yml
$EDITOR portals.yml
```

That's the entire bootstrap. Edit the three sections (`title_filter`,
`tracked_companies`, `search_queries`, optional `russian_portals`),
save, and you're ready to scan.

### SPA bootstrap behavior

On first run the server appends a documented `russian_portals:` block
to `portals.yml` if it's missing — idempotent (second boot is a no-op
because the literal `russian_portals:` line is now there). The English
sections are NOT auto-injected; they come from the
`templates/portals.example.yml` you copied per the canonical bootstrap
above.

**Re-apply cooldown (v1.84.0).** Add a `re_apply_windows:` block to
`config/profile.yml` to stop the scan from re-surfacing roles you already
applied to. Per company you set `last_apply_date` (`YYYY-MM-DD`),
`same_role_days` (cooldown length), `applied_to:` (a list of role titles you
applied to), and an optional `cross_role_bucket` (underscore keywords, e.g.
`backend_em`). While `today` is before `last_apply_date + same_role_days`, any
scanned role at that company whose title matches `applied_to` (substring) or
the bucket keywords is **skipped** — the scan log shows `Cooldown skipped: N`
and those rows never reach the results table or `pipeline.md`. Company matching
is punctuation-insensitive and word-boundary aware (`Acme Inc` matches
`Acme, Inc.`). No `re_apply_windows:` key → no cooldown (the default).

**Compensation in `pipeline.md` (v1.84.0).** When a scanned offer carries a
salary, it is appended to `data/pipeline.md` as an optional trailing column —
`url | salary` — alongside the URL. The URL stays the dedup key (the salary
column is stripped when the pipeline is read back), the cell is sanitized so it
can't inject a row or a spreadsheet formula, and existing bare-URL pipelines
keep working unchanged.

### Discover a company's ATS board

At the top of `#/portals` there is a **Discover ATS board** box. Type a company name (for example "Stripe") and the app probes Greenhouse, Ashby, and Lever for a public job board under that name — read-only, no AI, no browser. For every vendor that has a board *and* currently lists at least one open role you get a match showing the vendor, the careers URL, and the open-role count. Press **Add to tracked** and that board is appended to `tracked_companies:` in your `portals.yml`, so the scanner starts watching it from the next scan. Duplicates are detected (you will see "Already tracked") and only known ATS hosts can be added — arbitrary URLs are refused. Only Greenhouse, Ashby, and Lever are probed; a company on another portal, or one with no jobs posted right now, will not show a match.

---

## 6. Health (`#/health`)

Every setup gate, in OK / OPTIONAL / FAIL badges. Read this before
filing any "doesn't work" issue.

**AI usage & cost (`#/usage`).** Next to Health in the sidebar, the **AI usage** page shows how many tokens you've spent on **live** AI generations — evaluations, reports, chats — broken down per provider over the last 24 hours, 7 days, 30 days, and all-time, with an **estimated USD** cost. Every live provider call appends a small `{provider, in, out}` record to `data/llm-usage.jsonl`; nothing is sent anywhere. The dollar figure is only an estimate from an editable price table (`server/lib/llm-pricing.mjs`) — token counts are exact, but the prices are approximate list prices you can correct to match your plan. Runs with no API key (manual mode) cost nothing and aren't recorded. A compact **USAGE** meter is also pinned to the bottom of the left sidebar on every page — the same 24h / 7d / 30d token totals and an estimated 24-hour cost, refreshed live; the menu always stays clear above it, and clicking its header collapses it.

### Required checks (system can't function without these)

- `Node version` ≥ 18 — the server uses native `fetch` and
  `node:test`.
- `Project root` — that `CAREER_OPS_ROOT` (env or auto-detected)
  exists.
- `cv.md`, `config/profile.yml`, `portals.yml`,
  `data/applications.md`, `data/pipeline.md`, `modes/oferta.md`.

### Optional checks (warnings only)

- `Profile customized` — `candidate.full_name` is not the template
  placeholder.
- `GEMINI_API_KEY` / `ANTHROPIC_API_KEY` — set in `.env`.
- `Playwright (parent node_modules)` — required for PDF generation
  and `check-liveness.mjs`. Install with
  `cd $CAREER_OPS_ROOT && npm install && npx playwright install chromium`.
- `Parent project dependencies` — `cd $CAREER_OPS_ROOT && npm install`
  if missing.
- `data/`, `reports/`, `output/`, `jds/` directories — auto-created on
  first write.

When the server is exposed beyond loopback (`HOST=0.0.0.0`) the
absolute paths and exact Node version are replaced with `"hidden"` in
the response so a curious neighbor can't fingerprint your install.

### Run buttons

- **▶ Doctor** runs `node doctor.mjs` and shows the output in a modal.
- **▶ Verify pipeline** runs `node verify-pipeline.mjs`.

---

## 7. Scan (`#/scan`)

The scanner crawls every enabled board, deduplicates against your
history, and writes hits into `data/last-scan.json` and
`data/pipeline.md`.

### One-click scan (SPA)

**🌐 Scan** runs every enabled source in a single sweep:

- Greenhouse / Ashby / Lever / Workable / SmartRecruiters / Workday (the ATS sweep) for every company in
  `tracked_companies` with a recognizable ATS URL.
- The v1.75.0 aggregators for every `tracked_companies` entry that opts into one: RemoteOK / Remotive / Working Nomads (board-wide remote feeds, `provider: <slug>`) and IBM / Arbeitsagentur / Glints / Jobstreet · SEEK (config-driven, per-entry `<provider>:` block).
- hh.ru API + Habr Career + Trudvsem + GetMatch + GeekJob for every query in `russian_portals`.

**Two phases, one click (v1.29.2).** The single 🌐 Scan button drives BOTH the ATS sweep and the regional sweep in one SSE stream. You'll see two phase headers in the log, in order:

1. `▶ ATS scan (Greenhouse + Ashby + Lever)` — EN ATS boards.
2. `▶ Regional scan (hh.ru + Habr Career)` — 5 RU sources from the registry.

Each phase ends with a `✓ done · NEW=N` summary. If you only see the ATS phase, your stand is on a pre-v1.29.2 build — upgrade. Pre-v1.29.2 the SSE client closed on the first `done` event and the regional phase was silently dropped (`tests/scan-stream-multi-phase.test.mjs` is the regression net).

Live SSE log streams to the right pane while the scan runs. Click
**Stop** (or just navigate away) to abort — the server cancels
in-flight HTTPS requests via `AbortController`.

### Filtering results

Below the log, the results table renders rows from `data/last-scan.json`.
While the table loads (and on every refresh) you see grey shimmer rows
instead of a blank pane, and the page title is there from the first
frame — a slow scan never reads as a dead page.

The v2 results chrome keeps the controls discoverable:

- **Active filters** (`scan.v2.activeFilters`) — every filter you set shows as a removable chip above the table; click the **✕** on a chip (**Remove filter**, `scan.v2.removeFilter`) to drop just that one, or **Reset all** (`scan.v2.resetAll`) to clear the lot.
- **Sort by** (`scan.v2.sortBy`) — click a column heading (company,
  role, salary, age) to sort by it; click again to flip direction.
- **Quick view** (`scan.v2.quickView`) — click a row to expand its posting description inline (**Description**, `scan.v2.description`) without leaving the page; postings with no captured body say so (`scan.v2.noDescription`) instead of showing a blank card.
- **Log** (`scan.v2.log`) — collapse/expand the streaming scan log to
  give the table the full width.

Every row carries its own actions: **Evaluate** (`scan.v2.evaluate`)
jumps straight into a scored evaluation of that posting,
**To pipeline** (`scan.v2.toPipeline`) queues the URL (with an
already-queued toast, `scan.v2.pipelineDup`), **Open posting ↗**
(`scan.v2.openPosting`) opens the careers page in a new tab, and the
☆ star toggles a favorite.

**Search + Exclude.** The **Search** box is your "roles to find" filter — type one or more terms **separated by commas** and a row shows if it matches **any** of them (OR); a leading `-word` **excludes** that term (`scan.v2.moreHint`). The separate **Exclude** box (`scan.lblExclude`) does the same for whole terms: comma-separated words that **hide** any row whose company / role / location contains them (e.g. exclude `senior, staff, java`). Both are remembered by your saved searches alongside the remote / source / country / posted-within / salary filters.

> **v1.76.0 — no result cap.** Earlier builds stored at most 2000 matching rows
> per region (`MAX_STORED_RESULTS`), silently hiding the tail of a large sweep.
> That cap is **gone**: every matched posting is stored and the table simply
> pages through them (200 per page — use the pager controls under the table).
> Nothing is dropped; you just turn pages.

> **v1.78.1 — live auto-refresh.** The results table now updates automatically
> while a scan runs and once more right after it finishes — no manual reload or
> page switch needed. The cache is reset at the start of each scan and refilled.

> **v1.80.0 — Max per source & source quarantine.** The **Max per source** field
> next to the Scan button caps how many jobs each board contributes (empty/0 =
> unlimited, the default) — handy when one huge board would otherwise dominate.
> Separately, any source that returns a permanent **404 / 410** is written to
> `data/scan-quarantine.json` and skipped on later scans (self-healing: retried
> after 14 days), so dead slugs stop spamming the log. Disable with
> `scan_quarantine: false` in `portals.yml`.

Filters (always visible: search, exclude, type, source, country;
everything else sits behind **Advanced filters**, `scan.advancedFilters` —
the whole panel is grouped under **Result filters**, `scan.filtersGroup`):

- **Free text** — substring match against title / company.
- **Source** dropdown — every source the registry knows (123 at the
  moment: 118 EN + 5 RU, **All sources** by default). It is
  auto-populated live from `GET /api/scan/sources`, so a newly dropped
  adapter appears here without any app change — the list is never
  hard-coded.
- **Remote / Hybrid / Onsite** dropdown.
- **Country** dropdown — a geography filter populated from the countries detected across the current results, each shown with its flag emoji and a count (e.g. `🇩🇪 Germany (12)`). Pick one to keep only roles tied to that country. Detection maps a posting's free-text location (country names/aliases + ~100 major job-market cities) to a country; it's conservative and never guesses, so a posting whose location can't be resolved — or a pure "Remote" listing — stays under **All countries**. Combine it with the work-type dropdown to find country-bound *and* remote roles.
- **Posted within** dropdown — a client-side age filter (Last 24 hours / 7 days / 30 days). Rows whose `pubDate` is older are hidden; rows with **no listed date pass** (missing data isn't penalized).
- **Salary from / Salary to** (`scan.salaryFrom` / `scan.salaryTo`) — plain-number bounds compared against amounts parsed from the posting text (currency ignored, `scan.v2.salaryHint`); tick **Include jobs without salary** (`scan.v2.includeNoSalary`) to stop the salary filter from dropping rows that quote no number at all.
- **Seniority** dropdown (`scan.lblSeniority`) — Lead / Staff / Senior / Mid / Junior / Intern, detected from the title.
- **★ Favorites** — click the ☆ in any row to star a job (stored in `localStorage` by URL); tick **★ Favorites** (`scan.favOnly`) in the filter panel to show only starred rows. Stars survive scans and reloads.
- **Saved searches** (`scan.savedSearches`) — name the current filter set and **Save search** (`scan.saveSearch`), then re-apply it from the list; saved searches are loaded with a single click (`scan.v2.loadSearch`) and deleting one asks first (`scan.v2.deleteSearchConfirm`). Stored in `localStorage`; a corrupt/edited value resets cleanly to empty.
- **Stack chips** (PHP / Go / Backend / Senior / …) — auto-detected
  per row by `Skills.detectTech` and `Skills.detectLevel`. Multi-select
  intersection — selecting `PHP + Senior` shows rows that have BOTH.
- **Dynamic chips** below the static stack ones — top-25 most
  frequent capitalized tokens from titles, so the UI adapts to
  whatever roles you actually scan (marketing, design, finance…)
  instead of being locked to the backend-engineer vocabulary.

### Active Companies card

A collapsible card summarising every company in `portals.yml`, headed
**Active companies** (`scan.activeCo`) with a live `N/M` counter —
*N* is the companies that actually surfaced results in the last scan,
*M* the API-backed companies currently enabled, so both numbers always
describe the same universe (a Russian-boards-only run can't inflate
the numerator past the ATS denominator). The tooltip says the same in
plain words (`scan.activeCo.help`). The list is split into two groups:

- ✓ **Direct API** (`scan.apiBacked`) — the board is fetched directly
  from its public ATS API (one of the 118 EN adapters, from Greenhouse
  / Ashby / Lever / Workable / SmartRecruiters / Workday down to the
  long tail).
- ○ **Web-search only** (`scan.websearchBacked`) — no adapter matches
  the URL, so the CLI's AI scan covers it instead.

**Click the company name** → fills the results filter above with that
name. **Click the ↗ icon** → opens the company's `careers_url` in a
new tab.

### CLI scan flow ([scan-job-portals](https://career-ops.org/docs/introduction/guides/scan-job-portals))

Two ways to scan from the CLI side (both deposit URLs to the same
`data/pipeline.md` that the SPA reads):

**Option A — direct script (~30 s, zero AI tokens):**

```bash
npm run scan                          # all Greenhouse/Ashby/Lever boards
npm run scan -- --dry-run             # preview without persisting
npm run scan -- --company Anthropic   # narrow to one tracked company
```

Works only for Greenhouse / Ashby / Lever / Workable / SmartRecruiters / Workday (recognizable ATS URLs).
No AI tokens consumed — it hits the public boards APIs directly.

**Option B — AI-powered browser scan:**

```
/career-ops scan
```

Inside Claude Code / Cursor / Codex / OpenCode / Antigravity CLI / Grok Build CLI / Qwen Code / Kimi / GitHub Copilot CLI (Gemini CLI legacy). Uses model tokens.
Visits each `tracked_companies` page directly and can discover non-API
boards (career pages, custom ATS, regional portals). Slower but
broader. Useful when an ATS sweep returns nothing for a target you
know is hiring.

**Output (both paths)** — new JD URLs appended to `data/pipeline.md`,
every visited URL logged to `data/scan-history.tsv` (dedup across all
future scans), summary printed: companies scanned · jobs found ·
filtered by title · duplicates skipped · new offers added.

**Action thresholds by score** (apply after `/career-ops pipeline`
batch-scores the new URLs):

| Score | Recommended next step |
|---|---|
| **≥ 4.5** | `/career-ops apply` — high fit, push immediately |
| **4.0 – 4.4** | apply, or `/career-ops contacto` for warm intro |
| **3.5 – 3.9** | `/career-ops deep` — research first |
| **< 3.5** | skip unless you have a specific personal reason |

The SPA's `#/dashboard` and `#/tracker` highlight every row at or
above 4.0 so you can pick action without re-running anything.

### Follow-up commands

After scoring, the canonical follow-ups are:

- `/career-ops apply` — Fill application with tailored answers
- `/career-ops contacto` — Draft LinkedIn / email outreach
- `/career-ops deep` — Research company / role deeply
- `/career-ops tracker` — View pipeline status

---
### hh.ru — scanned from the website (Russian IP required since July 2026)

hh.ru is scanned by reading its public search website (`hh.ru/search/vacancy`), the same way Habr Career is scanned — no key and no configuration. **Since July 2026, however, hh.ru serves HTTP 451 (a regional legal block) to IPs outside Russia**, so the scan only works from a Russian IP — run the server from Russia or through a VPN with a Russian exit node. On the first 451 (or an anti-bot 403) the scanner disables hh.ru for the rest of the run and says so in the log, so the other Russian sources still complete. The JSON API (`api.hh.ru`) is intentionally *not* used: it returns `403 forbidden` to every programmatic client regardless of IP or User-Agent.

Even from a network that *looks* right, hh.ru may flag the egress IP as a VPN/proxy (any datacenter/hosting IP counts) and 302-redirect the scan to a `/vpncheeck` interstitial (“VPN мешает работе сайта”) that returns HTTP 200 with **zero** vacancies. The scanner detects this redirect, disables hh.ru for the rest of the run and says so in the log. The fix is on the network side: make sure traffic really leaves through a residential IP — a system-wide VPN or proxy often stays active even when the browser toggle is off (check your real egress IP, e.g. at api.ipify.org).

## 8. Pipeline (`#/pipeline`)

Inbox of URLs waiting to be evaluated. Lives in `data/pipeline.md`.

**Overview strip.** At the top of the page a compact strip shows your pipeline at a glance — how many URLs are **in inbox** (`pipe.ovInbox`), how many rows are **tracked** (`pipe.ovTracked`), and the counts for **Applied / Responded / Interview / Offer** pulled from your tracker. Each chip links straight to `#/tracker` (the status chips open it filtered). It degrades to just the inbox count if the tracker can't be read.

### Adding URLs

Three ways:

- Type / paste a URL into the input + click **Add URL** (`pipe.add`).
- Use the **command palette**: **Cmd/Ctrl+K** (or the sidebar's **Command menu** button, `nav.v2.palette`), paste any `http(s)://…` link, and the palette offers **Auto-pipeline: {url}** (`nav.v2.evalUrl`) — Enter runs the whole chain on it. Typing any other text and pressing Enter jumps to `#/scan` with that term pre-filled.
- Run a Scan (see above) — fresh hits go to the pipeline
  automatically.

Every URL passes through `isValidJobUrl()` server-side. Loopback
(`localhost`, `127.0.0.1`), `file://`, `javascript:`, IP literals, and
strings with template chars (`<`, `>`, `"`) all 400.

### Server-side preview pane

Click any pipeline row to load a preview on the right. Most ATS boards
don't send CORS headers so the browser can't fetch them directly; the
server proxies the request, strips `<script>` / `<style>` / HTML tags,
and returns up to 8 KB of plain text.

The preview proxy walks redirects manually with **per-hop SSRF validation**
— every `Location` header runs through `isValidJobUrl()`
again, so a hostile board can't bounce you to loopback / private IP
/ `file://`. Capped at 3 hops, 15-second timeout.

### Row actions

- **▶** (`pipe.evaluateBtn`) — jumps to `#/evaluate?url=…` with the URL pre-filled.
- **✕** — removes the URL from `data/pipeline.md` (asks first, `pipe.confirmDel`).

**Grouped view, bulk discard, lossless undo.** Cleaning out a big
inbox after a scan is the page's v2 centrepiece:

- **Grouped** (`pipe.viewGrouped`) / **Compact list** (`pipe.viewFlat`)
  — the toolbar toggles between a flat list and a company-grouped
  board: postings from the same employer collapse under one disclosure
  (biggest group first), so one noisy board no longer buries the rest.
  Unknown companies group under their host — but a shared ATS host
  (say `jobs.lever.co`) only borrows a company name when *every*
  company-bearing entry on that host agrees on it.
- **{{t:pipe.hideTracked}}** (`pipe.hideTracked`) — on by default;
  entries whose posting already has a tracker row drop out of the
  view (and out of bulk selection) so you only ever act on fresh work.
- **Select** (`pipe.selectOne`) any rows, or **{{t:pipe.selectAllShown}}** (`pipe.selectAllShown`) — selection always follows the current filters, never invisible rows. The selection bar shows the count (`pipe.selectedCount`) and offers **✕ Remove selected (N)** (`pipe.bulkRemove`) plus **Evaluate first selected** (`pipe.evaluateSelected`) — bulk removal confirms once for the whole set, not per row.

Nothing is lost by mistake: every removal — single or bulk — returns
an opaque restore token, and a bar at the bottom of the page
(**Deleted: N**, `pipe.deleted`) offers **Undo** (`pipe.undo`) / **Dismiss**
(`pipe.undoDismiss`). Removals stack up to five batches (oldest
dropped); **Undo** restores the most recent one by sending its tokens
to `POST /api/pipeline/restore`, which reinserts the exact original
lines (checklist metadata included — nothing is re-derived or
re-added) and confirms with **Restored to the pipeline**
(`pipe.undone`). The bar is attached outside the page's own markup,
so a re-render (navigation, the quick-add flow) can't swallow a
pending undo; if the server no longer
knows a token (restart), that URL is re-added the plain way rather
than dropped.

### Top-right buttons

- **⚡ Evaluate first** (`pipe.evaluateAll`) — opens the first queued
  URL on the Evaluate page, ready to score (confirms first, since it
  decides which posting you'll spend a run on).
- **Scan** — back to the scanner if you want more URLs.

---

## 9. Evaluate (`#/evaluate`)

Scores a single Job Description against `cv.md` and
`config/profile.yml`. Returns a structured A–G evaluation per
`modes/oferta.md` plus a 0–5 score.

### Input

Paste the JD into the textarea, or arrive here from `#/pipeline` with
`?url=<href>` — the page fetches the URL through the same SSRF-safe
proxy used for pipeline previews and pre-fills the textarea.

Click **💾 Save JD** to persist the JD to `jds/jd-<date>-<ts>.txt`
for the audit trail (or pass `save: true` in the API call — same
effect).

### Fallback chain

1. **Anthropic** — preferred when `ANTHROPIC_API_KEY` is set. The
   server bundles `cv.md`, `config/profile.yml`, `modes/_shared.md`,
   and `modes/oferta.md` into a `<project_context>` block before the
   prompt (caps per file kind — cv 64 KB, mode files 128 KB, others 32 KB — with the full prompt soft-capped at 256 KB). Returns grounded markdown directly to the page.
2. **Gemini** — when only `GEMINI_API_KEY` is set. Server spawns
   `gemini-eval.mjs` with the JD as a temp file. Free-tier model
   (`gemini-3.6-flash`) is fine for routine scoring.
3. **Manual** — no key set. The page returns a fully-formed prompt
   you can paste into Claude Code, ChatGPT, or any other LLM.

### Output sections (A–G — `modes/oferta.md`)

> The current `modes/oferta.md` template emits seven A–G sections. The 0–5 score and short legitimacy status are in the report header; G contains the detailed posting check. H contains draft application answers only for scores of at least 4.5. These section letters are not the five scoring dimensions. Older saved reports are displayed as written.

A. **Role Summary**
B. **Match with CV**
C. **Level and Strategy**
D. **Comp and Demand**
E. **Customization Plan**
F. **Interview Plan**
G. **Posting Legitimacy**
H. **Draft Application Answers**

### Saving the report

Click **💾 Save report** (or use the save toggle in the API call) to
persist the markdown to `reports/<date>-<company>-<role>.md`. The
report's parsed header (Score / Legitimacy / URL) appears on the
**Reports** page and the **Dashboard**.

### Batch-evaluate when you have 10+ JDs

For a single JD this `#/evaluate` page is the right tool. For 10+
URLs queued in the pipeline, the per-JD click-through is impractical
— jump to §14's **Batch evaluate** subsection (running
`./batch/batch-runner.sh` from the parent), let it churn through
overnight, then come back to `#/reports` / `#/tracker` for the
results. Full flow:
[batch-evaluate-offers](https://career-ops.org/docs/introduction/guides/batch-evaluate-offers).

---

## 10. Reports (`#/reports`)

Browse every saved evaluation. The page opens on a **Cards** view
(`rep2.viewCards`) — one card per report: its display title, date,
legitimacy badge and a colour-coded score pill (green ≥ 4.0, yellow
≥ 3.0, red below, with a muted "Score not detected" pill when the
header carries no parseable score) — and can flip to a dense **Table**
view (`rep2.viewTable`) when you want to scan rows instead. Every card
and table row also names the **suggested next step** for its score
band: **Apply now — top fit** (`rep2.actApply`),
**Apply, or find a warm contact first** (`rep2.actContact`),
**Research the company first** (`rep2.actResearch`), or
**Skip unless there is a personal reason** (`rep2.actLow`) — each one a link straight to the right page.
A card with no score shows the muted **Score not detected** pill
(`rep.scoreUnparsed`) with a tooltip pointing at the report itself.

**Finding the right report.** A filter row sits above the list, and
everything composes:

- **Search reports** (`rep2.searchLabel`) — free text matched against
  each report's company, role and display title.
- **Company** (`rep2.companyLabel`) — pick one employer from the
  dropdown.
- **Score band** (`rep2.bandLabel`) — **High (4.5+)** / **Good (4.0+)** / **Mid (3.5+)** / **Below 3.5** (`rep2.bandHigh` … `rep2.bandLow`), plus a bucket for reports whose header carries no parseable score.
- **From date / To date** (`rep2.dateFrom` / `rep2.dateTo`) — bound
  the list to a period.
- **Sort by** (`rep2.sortLabel`) — **Date** / **Score** / **Company** (`rep2.sortDate` …), ascending or descending (`rep2.sortDirAsc` / `rep2.sortDirDesc`).
- A **score-distribution histogram** (`rep2.histogramLabel`) — click a
  column to filter to that band and see the shape of your pipeline at
  a glance.
- **Reset filters** (`rep2.reset`) clears everything; when nothing matches, the page says so (`rep2.noMatches`) instead of showing a blank grid.

Click a card (or table row) to read the full markdown. Pagination:
20 per page, controls at the bottom; every filter change snaps you
back to page 1.

The single-report view also has:

- **← All reports** — back to the grid.
- **🔗 Open JD** — opens the original job posting in a new tab.

### Export a report to PDF

Open a saved report and click **📄 Generate PDF**. It streams
`generate-pdf.mjs` in the parent project and writes the file to
`output/*.pdf` (this needs Playwright — the Health page shows whether it
is installed). Nothing is sent anywhere: review the PDF before you attach
it to an application.

---

### Posting guard — JD integrity check (v1.262.0)

On a report page whose slug carries a report number, the header actions row has
a **Posting guard** button. It runs the parent's deterministic zero-LLM
integrity gate over the report's archived JD (the `jds/` capture) and renders
the findings inline — verdict, checks, and reasons. The gate is local: no
model, no writes. Until the parent checkout ships the `posting-guard.mjs`
script, the button answers with an honest "script not found" note instead of a
failure.

## 11. Tracker (`#/tracker`)

The CRM. One row per application; lives in `data/applications.md` as a
GitHub-Flavored Markdown table.

Every row's status badge is also a **select** — pick a stage and it saves instantly: the server relays the canonical `set-status.mjs` and the row updates in place; a failed save reverts the value and shows a toast. Rows with a hand-edited or unknown status, and backfill rows numbered `N/A`, show a read-only badge instead.

### Status flow

`Evaluated` → `Applied` → `Responded` → `Interview` → `Offer` /
`Hired` / `Rejected` / `Discarded` / `SKIP`.

`Hired` (v1.118.0) is the terminal happy state — the offer was accepted. The tracker marks it with a celebratory badge and greets it with a job-landed banner.

**Stage-tab board (v1.131.0).** Above the table a **stage-tab strip** lets you walk the funnel: an **All** tab plus one tab per canonical status, each showing a live whole-history count — **including zero-count stages**, so the full pipeline is always visible at a glance. Click a stage to filter the table to it; click it again to return to **All**. The tabs (and the counts' folding of localized/legacy status aliases) come from `GET /api/tracker/stages`, which reads the same `templates/states.yml` the server uses — so the tab set stays in sync with the parent's status vocabulary automatically, with no hardcoded list on the page. Search, the score filter, sortable columns and per-row report/PDF/legitimacy are unchanged; with logos enabled, each row's company shows a brand mark.

**Kanban view (rebuilt in v1.269.0).** The drag-and-drop board has become a single funnel view — see **Kanban funnel board** below. The earlier preview-based kanban (board announced as *{{t:track.kanbanBoardAria}}*, moves previewed before anything was written, read-only pipeline columns) is no longer mounted.

The status whitelist is enforced server-side; sending anything else in
a `POST /api/tracker` defaults to `Evaluated`. The canonical
`Evaluated → Applied` transition is automatic when you confirm
`Submitted.` at the end of `/career-ops apply` (see §14).

### Column layout

| Column | What it is |
|---|---|
| `#` | Auto-numbered, zero-padded (`001`, `002`, …). |
| `Date` | ISO date (`YYYY-MM-DD`). Defaults to today. |
| `Company` | Free text. **Pipes and newlines are escaped automatically.** |
| `Role` | Same. |
| `Score` | `N/5` format (e.g. `4.2/5`). |
| `Status` | Whitelisted enum. |
| `PDF` | ✅ once `generate-pdf.mjs` succeeded for this row. |
| `Report` | Markdown link to the matching `reports/*.md`. |
| `Notes` | Free text, capped at 200 chars. |

### Kanban funnel board (v1.269.0)

The tracker's board view was rebuilt as one **kanban funnel**: switch with the **{{t:track.viewTable}} | {{t:kanban.tab}}** toggle above the table — the table stays the default, and your choice is remembered per browser. Instead of rows you get one column per canonical stage, **including empty ones**, each with a live count badge, so the whole funnel is visible at a glance.

**Moving a card.** Drag it into another column — the move is saved at once through the canonical tracker writer (`set-status.mjs` under the applications lock), and if the save fails the card returns to its old column with an honest toast. Every canonical column accepts drops, even an empty one; cards in the trailing **{{t:track.kanbanOther}}** column (a status the canonical vocabulary does not know) can be dragged out to any canonical stage, but that column itself is not a drop target.

**Keyboard and screen readers.** A card is focusable: **←** / **→** move it to the previous / next stage, **Enter** opens its menu. Column counts are announced as they change, and every card carries a spoken label (`#{num} {company}, {role} — {stage}`).

**Notes and interview time.** **Enter** (or the ⋯ button) opens the **{{t:kanban.modalTitle}}** dialog: free-text **{{t:kanban.notes}}** and an **{{t:kanban.interviewAt}}** (date and time). Saving writes them into the row's Notes cell through the canonical notes writer — the status itself does not change — and the dialog always pre-fills the latest recorded values, because notes are append-only journal entries.

**On a phone.** Below 900 px the board becomes a horizontal scroll strip. Dragging works where the platform supports it, and nothing requires it: the **{{t:kanban.status}}** selector inside the card menu moves any card without a drag.

### Filters

- **Status** dropdown.
- **Score** dropdown — `≥ 4.0` (high), `≥ 3.0` (mid), `< 3.0` (low).
- **Search** — substring match across company + role.

Every filter resets the paginator to page 1. 25 rows per page.

### Maintenance buttons

- **▶ Normalize** runs `normalize-statuses.mjs` — re-canonicalizes
  status spellings (`applied` → `Applied`, `interview` → `Interview`).
- **▶ Dedup** runs `dedup-tracker.mjs` — removes case-insensitive
  duplicates by `(company, role)`.
- **▶ Merge** runs `merge-tracker.mjs` — pulls in pending entries from
  `batch/tracker-additions/*.tsv` (where the parent's batch flow drops
  applications submitted via the Apply helper). Deduplicates and
  archives processed files to `batch/tracker-additions/merged/`. See
  [batch-evaluate-offers](https://career-ops.org/docs/introduction/guides/batch-evaluate-offers)
  for the upstream batch flow.

### Adding rows

`POST /api/tracker` — body `{ company, role, score?, status?, url?,
reportSlug?, notes?, date? }`. Dedup by `(company, role)`
case-insensitive. From the UI, the Evaluate page offers an "Add to
tracker" button after a successful score.

### Import another tracker's CSV (v1.262.0)

The toolbar's **Import CSV** button takes another tracker's CSV export
(company/role/status/date/url — column aliases are recognised, RFC-4180
quoting supported), previews every row with its outcome (import, duplicate by
posting URL, skipped) and writes only after you confirm. Unknown stages land
as Evaluated with a note; dates accept ISO, day-first and month-name forms.

### "Still live?" — check whether an ATS posting is still open

Every tracked row that links to an ATS-hosted posting (Greenhouse, Lever, Ashby, Workday, or SmartRecruiters) gets a small **Still live?** button. Click it and the app asks that ATS's own public JSON endpoint whether the posting is still up — no browser, no AI tokens, nothing is saved. You get one of three badges:

- **Live** — the posting is still listed.
- **Expired** — the ATS returned a definitive "gone" (HTTP 404/410), so the role was pulled.
- **Unknown** — the check was inconclusive (the URL is not a recognized ATS posting, or the API was rate-limited, timed out, or answered ambiguously).

The check is deliberately conservative: it only says **Expired** on a hard 404/410, never on a guess, so it will never scare you off a role that is actually still open. Lever's public API is treated as non-authoritative (it hides some confidential postings), so those resolve to **Unknown** rather than Expired.

### Record an outcome

When an application reaches its end — you got the offer, took the job, were turned down, or simply never heard back — click the **Outcome** button on that tracker row to log it. A small preview-then-confirm modal opens:

- **Pick what happened** — Rejected, Offer received, Hired / accepted, Offer declined, {{t:track.outcome.ghosted}}, or {{t:track.outcome.interview}}.
- **Note (optional)** — a short line for yourself.
- **Preview** — the app shows exactly what it will do (e.g. *"Will set #12 Acme → Rejected"*) and writes nothing yet.
- **Record outcome** — confirms it.

Recording does three things at once: it appends the result to an append-only outcome journal, archives the CV and cover letter you submitted into that application's outcome folder, and syncs the row's canonical **Status** — so a **Hired** or **Rejected** shows up in the tracker and the statistics without you editing the table by hand. Like the other tracker tools it stays read-only until you press **Record outcome**, and it needs the parent career-ops project alongside the app (the button is hidden when that project isn't present).

---

## 12. Deep research (`#/deep`)

Generate a structured company brief: snapshot, engineering culture,
recent news, Glassdoor sentiment, interview process, negotiation
leverage points, three smart questions to ask the recruiter.

### Input

Two fields — company name and (optional) role. The mode template
(`modes/deep.md`) is what shapes the structure.

### Output paths

Same fallback chain as Evaluate:

1. **Anthropic live** (preferred) — `bundleProjectContext` inlines
   cv + profile + `_shared.md` + `deep.md`. Output: 10–30 KB of
   grounded markdown saved to
   `interview-prep/<company>-<role>.md`.
2. **Gemini live** — `gemini-eval.mjs` invocation. Same save target.
3. **Manual prompt** — the page hands you a ready prompt for Claude
   Code (which has WebFetch + WebSearch and can do real research).

### Tips

- Anthropic on `claude-sonnet-4-6` typically returns ~13 KB of useful
  text in 1–3 minutes per call.
- The Anthropic SDK has no built-in web search. For roles where you
  need fresh news + Glassdoor sentiment, paste the manual prompt into
  Claude Code and let it use its WebFetch tool.
- Live runs are billed; one Sonnet 4.6 deep-research call costs ≈
  $0.30–0.50.

---

## 13. Mode prompts (the seven `/#/<mode>` pages)

**Cadence board (v1.117.0).** The Follow-up page now opens with a deterministic **cadence board** fed by the parent's `followup-cadence.mjs`: per-application urgency (🔴 urgent / 🟠 overdue / 🟡 waiting / 🔵 cold) with days-to-next, plus a **Seed follow-up dates** button that pins a first follow-up date for every Applied row (`followup-seed.mjs --backfill`). Without the parent scripts the board shows an honest "not available" note.

Seven prompt builders: **Project** ideas, **Training** plans,
**Follow-up** emails, **Batch** evaluations, **Outreach** to
recruiters, **Interview prep** one-pagers, and **Patterns**
retrospectives. Each one wraps a specific `modes/<slug>.md` template:

| Page | Slug | Purpose |
|---|---|---|
| `#/project` | `project` | Tailor a portfolio project for a target role. |
| `#/training` | `training` | Skill-gap analysis → curriculum. |
| `#/followup` | `followup` | After-interview email draft. |
| `#/batch` | `batch` | Multi-JD batch evaluation prompt. |
| `#/contacto` | `contacto` | Outreach message to a recruiter / referral. |
| `#/interview-prep` | `interview-prep` | One-pager prep for a specific interview round. |
| `#/patterns` | `patterns` | "What patterns made me successful?" reflective analysis. |

### Shared shape

Each page has a small form (the fields are mode-specific), a
**{{t:deep.run}}** button (manual), and — when an Anthropic or Gemini
key is present — a **⚡ Run live** button that promotes to primary.

Clicking **{{t:deep.run}}** returns the assembled prompt with your
form values JSON-stringified into a `User-supplied context:` block,
followed by the verbatim `modes/<slug>.md` template. Copy and paste
into your LLM of choice.

Clicking **⚡ Run live** sends the same prompt to Anthropic (or
Gemini), with `cv.md` + `profile.yml` + `_shared.md` inlined via
`bundleProjectContext`. Result is rendered on the page, copyable, and
downloadable as `.md`.

The seven pages are an explicit allowlist — modes that have a
dedicated route (`oferta` → Evaluate, `deep` → Deep research) and
modes the parent project supports only inside Claude Code (`apply`,
`scan`, `pipeline`, `tracker`, `pdf`, `latex`, `ofertas`,
`auto-pipeline`) deliberately stay off this UI.

---

## 14. Apply checklist (`#/apply`)

Once you've decided to apply, this Apply helper page generates a
submission checklist for the actual application step. It does **NOT** auto-fill
forms — that flow stays in `/career-ops apply` inside Claude Code,
which uses Playwright in the parent project.

### SPA checklist mode (`#/apply`)

The SPA's checklist is for users who prefer to fill the form by hand
without invoking Playwright. An empty page doesn't leave you guessing:
it shows **Generate an application checklist** with a worked example
(`v2empty.apply.emptyTitle` / `v2empty.apply.emptyBody`) and, if you
already evaluated the posting, a shortcut to
**pick an evaluated report** (`v2empty.apply.pickReport`) so the checklist starts from
that report's data. It covers:

0. Run `/career-ops apply <url>` in Claude Code to read the form via
   Playwright (skip this step if you're filling by hand).
1. Verify the posting is still live (`check-liveness.mjs`).
2. Confirm CV is the latest (`cv-sync-check.mjs`, then PDF if score ≥ 4.0).
3. Tailor the cover letter / "Why us?" answer using STAR+R proof
   points from `cv.md`.
4. Answer EEO / sponsorship / start-date questions truthfully.
5. Save filled answers to
   `interview-prep/{company}-{role}.md` before submitting.
6. **NEVER auto-submit** — you (the human) click the final button.
7. After submit: add row to `data/applications.md` (or write TSV to
   `batch/tracker-additions/`).

### Manual fill vs Playwright-assisted

Two routes for the actual submission:

- **Manual** — open the careers page in a normal browser tab, follow
  the SPA checklist above, copy/paste answers. No Playwright needed.
  Use when the form is short or you don't have Chromium installed.
- **Playwright-assisted** — run `/career-ops apply <company>` in
  Claude Code (parent project). Playwright opens its own browser,
  reads every form field, returns numbered draft answers. You still
  click Submit. Use when the form is long, dynamic, or you want the
  audit trail of which questions had which answers.

### Full CLI apply flow ([apply-for-a-job](https://career-ops.org/docs/introduction/guides/apply-for-a-job))

**Prerequisites:**

1. Run `/career-ops pipeline` first so the JD has an evaluation report
   under `reports/`. The apply command depends on an existing
   evaluation; without one, run the pipeline initially.
2. Have the report and profile loaded.
3. **Recommended:** Playwright installed
   (`npx playwright install chromium` — see Playwright Setup below).
   Falls back to WebFetch (text-only form preview, no click-fill) when
   missing.

**Numbered flow** (canonical 8 steps):

1. **Run the command** with the company name:

   ```
   /career-ops apply <company>
   ```

   Example: `/career-ops apply Anthropic`. Without an argument, supply
   a screenshot of the form, the form text pasted, or the application
   URL on the next turn.

2. **Locate the report.** The system finds the matching evaluation in
   `reports/` (the one created by `/career-ops pipeline` or
   `#/evaluate` earlier).

3. **Open the form.** Playwright launches a browser window
   **automatically** — you do NOT open it yourself.

4. **Read the fields.** The system reads and parses every form field
   (label, type, required, options for selects).

5. **Generate answers.** career-ops creates tailored responses for each
   field based on your profile, proof points, and the role.

6. **Return numbered list.** You receive answers ordered to match the
   form layout — simple fields (name, email) first, free-text fields
   (cover letter, "Why us?") last. Flagged items point at things
   needing human attention — salary anchor, missing résumé details,
   optional questions.

7. **Manual filling.** You copy and paste each answer into the
   corresponding field. This step is manual, not automated. You
   review every answer first.

8. **User submits.** You click Submit yourself. career-ops **never**
   clicks Submit. Confirm completion by typing in chat:

   ```
   Submitted.
   ```

**Automatic updates on `Submitted.`:**

- Status flips `Evaluated → Applied` in `data/applications.md`.
- The filled answers persist in `## Application Answers` of the report for future
  reference.

**Handoff to tracker:**

```
/career-ops tracker
```

Monitor your entire pipeline's status, regardless of role score.

### Batch evaluate ([batch-evaluate-offers](https://career-ops.org/docs/introduction/guides/batch-evaluate-offers))

When you've got 10+ JDs to score at once (the SPA's one-at-a-time
`#/evaluate` is impractical for that volume), use the batch runner
from the CLI. The `#/batch` page meets you with the same honesty: its
empty state shows **Start with a list of postings**
(`v2empty.batch.emptyTitle`) and a **Paste URL list** helper
(`v2empty.batch.pasteList`) that lifts bare http(s) URLs off your
clipboard straight into the input (`v2empty.batch.pasteAdded`), so
building `batch-input.tsv`-equivalent rows takes seconds before you
drop to the CLI runner.

**Input file — `batch/batch-input.tsv`** (tab-separated):

| Column | Purpose |
|---|---|
| `id` | Unique sequential number |
| `url` | Full job posting link |
| `source` | Origin platform (LinkedIn, Greenhouse, etc.) |
| `notes` | Optional contextual detail |

Example row:

```
1<TAB>https://jobs.example.com/senior<TAB>LinkedIn<TAB>
```

**`./batch/batch-runner.sh` flags:**

- `--dry-run` — Preview pending offers without evaluation. Always run
  this first to validate the TSV.
- `--parallel N` — Run N workers simultaneously (1, 2, or 3
  recommended).
- `--min-score X.X` — Skip persisting offers scoring below the
  threshold. Useful to only keep reports for high-fit roles.
- `--retry-failed` — Reprocess only the offers that errored on the
  previous run (network failures, rate limits).
- `--max-retries N` — Attempt failed offers up to N times (default: 2).
- `--model NAME` — Claude model passed to `claude -p --model` (parent career-ops 1.8.0, #504). Unset = your Claude Max subscription default. Use a cheaper model for large batches, e.g. `claude-sonnet-4-6`. Surfaced in `#/batch` as the **Model** input (web-ui 1.31.0).
- `--start-from N` — Skip offer IDs below N (resume a partially-processed batch). Surfaced in `#/batch` as the **Start from #** input (web-ui 1.31.0).

**Standard sequence:**

1. **Edit** `batch/batch-input.tsv` — one row per JD.

2. **Dry-run** (recommended first):

   ```bash
   ./batch/batch-runner.sh --dry-run
   ```

3. **Run** — sequential or parallel:

   ```bash
   ./batch/batch-runner.sh                       # one at a time
   ./batch/batch-runner.sh --parallel 2          # two concurrent
   ./batch/batch-runner.sh --parallel 3          # three concurrent
   ./batch/batch-runner.sh --parallel 2 --min-score 4.0  # only persist high-fit
   ```

4. **Retry failures** (network / rate-limit):

   ```bash
   ./batch/batch-runner.sh --retry-failed --max-retries 3
   ```

5. **Reports** land in `reports/` as
   `{id}-{company}-{YYYY-MM-DD}.md`. Summary rows append to
   `batch/tracker-additions/`.

6. **Merge into tracker:**

   ```bash
   node merge-tracker.mjs                 # apply the batch additions
   node merge-tracker.mjs --dry-run       # preview the merge
   ```

   The merge command deduplicates entries and archives processed files
   to `batch/tracker-additions/merged/`.

The SPA surfaces the resulting reports under `#/reports` (paginated,
score-pill colored) and the tracker rows under `#/tracker` — exactly
as if you'd added each one through `#/evaluate`. Pair with the
**▶ Merge** maintenance button on `#/tracker` if you prefer not to
drop to the CLI.

### Playwright setup ([set-up-playwright](https://career-ops.org/docs/introduction/guides/set-up-playwright))

Required for two career-ops features:

- **Form-fill** in `/career-ops apply` (step 3 above — Playwright
  opens the browser, reads field labels, suggests answers).
- **PDF generation** via `/career-ops pdf` and the SPA's
  **📄 Generate PDF** button on `#/cv` / `#/reports/:slug` /
  `#/evaluate` / `#/deep` / `#/interview-prep`.

**Fallback when Playwright is missing:** the apply flow falls back to
WebFetch (text-only form preview, no click-fill). PDF generation
simply errors.

**Core setup (run from the career-ops parent root):**

```bash
# Install Chromium for Playwright
npm install
npx playwright install chromium

# Register the Playwright MCP so Claude Code can drive forms
claude mcp add playwright npx @playwright/mcp@latest

# Verify all three components (Chromium, Playwright lib, MCP)
npm run doctor
```

**Alternative MCP registration** — add to
`.claude/settings.local.json`:

```json
{
  "mcpServers": {
    "playwright": {
      "command": "npx",
      "args": ["-y", "@playwright/mcp@latest"]
    }
  }
}
```

**Behavior notes:**

- **Headless by default.** Playwright operates silently. To watch the
  browser in action, tell Claude `open up with playwright the browser
  and fill out the entire form.`
- **Three roles in one package** — the Playwright npm install gives
  you the browser-automation library, the PDF rendering engine for
  `/career-ops pdf`, and (via the MCP) the form-fill workflow inside
  Claude Code.
- **Verify before relying on it** — `npm run doctor` confirms all
  three are operational. The SPA's Health page surfaces a
  `Playwright (parent node_modules)` check that fails fast if missing.

---

## 15. Interview preparation

This is the post-research, pre-interview phase. Three artifacts in
this app converge:

1. **Saved deep-research files** under `interview-prep/`, one per
   company-role pair you ran. Browse from the **Deep research** page
   or directly via `/api/interview-prep`.
2. **Patterns mode** (`#/patterns`) — generates a self-reflective
   prompt: "across my last N interviews / offers / rejections, what
   patterns hold?" Useful when you've accumulated 5+ tracker rows.
3. **Interview-prep mode** (`#/interview-prep`) — pre-fills a
   one-pager for a specific upcoming round (behavioral, technical,
   system design). Output goes into the same `interview-prep/`
   folder.

### Recommended workflow

For each interview you have on the books:

1. **Re-run Deep** (or open the saved file) the day before.
2. **`#/interview-prep`** — generate a one-pager for the specific
   round. Paste into your notes.
3. **System design / coding rounds** — open `#/training` and ask for
   a 30-minute targeted refresher on the specific subsystem the JD
   emphasizes.
4. **Compensation rounds** — open the deep-research file, jump to
   "Negotiation leverage points." Bring 2–3 specific data points
   (Glassdoor band, recent funding, comparable offer at another
   company).
5. **Behavioral rounds** — pull STAR+R stories from your `cv.md` that
   land in section B of the original Evaluate report.

After the interview, immediately:

1. Update the tracker row: status → `Responded` (then `Interview`,
   `Offer`, etc.).
2. Run `#/followup` to draft the thank-you email.
3. If you got new intel (compensation range, team makeup, tech stack
   surprise), edit the saved `interview-prep/<company>-<role>.md`
   with `## Post-round notes` so future-you has it.

---

## 16. Activity log + Troubleshooting

### Activity log (`#/activity`)

Audit trail of every state-changing request hitting the server.
Records: pipeline adds, tracker writes, CV saves, JD saves, evaluate
runs, deep-research runs, scan runs, config changes, mode runs.

Secrets (`ANTHROPIC_API_KEY`, `GEMINI_API_KEY`) are redacted on the
way in; you'll never see a real key value in `data/activity.jsonl`.

Filter by action prefix (`pipeline.`, `cv.`, `evaluate`, `scan.`,
etc.). 25 rows per page; server returns up to 500 most-recent
events.

### Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Health page red on `cv.md` | First run, file doesn't exist yet | `touch $CAREER_OPS_ROOT/cv.md` then refresh. |
| Health red on `Profile customized` | `candidate.full_name` still says `Jane Smith` | Edit `config/profile.yml`. |
| `hh.ru: HTTP 451` or `403` in scan log | The egress IP is outside Russia, or hh.ru flagged it as a VPN/datacenter address | Run from a Russian **residential** IP. No key or User-Agent setting exists — the scanner sends a browser UA itself. |
| `gemini-eval.mjs: ERR_MODULE_NOT_FOUND` | Parent project deps not installed | `cd $CAREER_OPS_ROOT && npm install`. |
| Generate PDF errors | Playwright not installed in parent | `cd $CAREER_OPS_ROOT && npx playwright install chromium`. |
| `/career-ops apply` says "no report found" | Pipeline never scored this JD | Run `/career-ops pipeline` (or `#/evaluate`) first; see §14 prerequisites. |
| `batch-runner.sh: no such file` | Running from wrong directory | `cd $CAREER_OPS_ROOT` before invoking `./batch/batch-runner.sh`. |
| Server reports `EADDRINUSE: 4317` | Old instance still running | `pkill -f 'node server/index.mjs'` then restart. |
| Live LLM call hangs > 2 min | Prompt huge or Anthropic slow | Check `/api/health` Anthropic flag; the server soft-caps prompts at 256 KB and returns 413. |
| Pipeline preview shows `(unsafe redirect)` | Posting redirected to a private IP / loopback | This is a security feature (REVIEW-B1). The redirect target is rejected and the original URL is unchanged. |
| Tracker row text breaks the table | Pipe in company name pre-v1.9.1 | Update to v1.9.1+ — pipes are escaped end-to-end (BF-1). |
| `npm test` fails on fresh clone | Tests assume parent project layout | Use `CAREER_OPS_ROOT=$(mktemp -d)` and bootstrap fixtures. |


For deeper diagnostics: run **▶ Doctor** on the Health page, copy the
output, and search the issue tracker on
<https://github.com/Fighter90/career-ops-ui/issues>.


---

## 17. How to add a new job-portal source

career-ops-ui treats each job board as an **adapter** — a single file under
[`server/lib/sources/<slug>.mjs`](../../server/lib/sources/) that knows
how to fetch + normalize one board's results. Currently the
`server/lib/sources/` registry ships **159** sources — **154 English + 5 Russian**
boards. The English set spans the major ATSes (Greenhouse / Ashby / Lever /
Workable / SmartRecruiters / Workday), board-wide aggregators selected by an
explicit `provider:` (RemoteOK, Remotive, We Work Remotely, NoDesk, Get on Board,
Amazon, …), and per-tenant ATSes auto-detected from a `careers_url` host or an
explicit `api:` URL (BambooHR, Personio, Recruitee, Teamtailor, Avature,
SAP SuccessFactors, …). Boards on the **Deel** job platform (`jobs.deel.com/<slug>` — the multi-tenant board Klarna and others publish on) are auto-detected from the URL, so adding one is a two-line portals.yml entry.
**The complete list never needs to be hand-counted here — it is auto-discovered from `server/lib/sources/` and shown live in the `#/scan` Source dropdown.**
See §5 for the YAML and
`docs/portals-examples.md` for copy-paste entries.

> **v1.69.0 (P-14) — drop-in auto-discovery.** Adding a 12th source is now
> a **pure file drop**. The registry
> ([`server/lib/sources/registry.mjs`](../../server/lib/sources/registry.mjs))
> no longer holds a hand-maintained list — at boot it scans this folder
> (`readdirSync` + dynamic `import()`) and collects the `export const meta`
> block from every `*.mjs`. Write the adapter, declare its `meta`, and it is
> instantly visible to the scanner, the `#/scan` filter dropdown, and the RU
> dispatcher — **no edit to `registry.mjs` required**. (RU sources still need
> one line in the parent's `portals.yml`; see Step 5.)

### Step 1 — Write the adapter

Create `server/lib/sources/<slug>.mjs`. Two patterns work depending on
whether the source has a JSON API or only renders HTML:

**API-backed source** (cleanest — use this whenever the site has an
open data endpoint):

```js
// server/lib/sources/example.mjs
const ENDPOINT = 'https://example.com/api/v1/vacancies';
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ...';

// v1.69.0 (P-14) — self-describing metadata. The registry auto-discovers
// this block at boot; THIS is what registers the source (see Step 2).
export const meta = {
  value: 'example',          // ← must equal job.source written below
  label: 'Example.com',      // ← shown in the #/scan filter dropdown
  region: 'ru',              // ← 'en' (ATS sweep) | 'ru' (regional dispatcher)
  configKey: 'example',      // ← RU only; the key used in portals.yml
};

export async function searchExample(query, opts = {}) {
  const { onlyRemote = false, fetchImpl = fetch, signal } = opts;
  const res = await fetchImpl(`${ENDPOINT}?text=${encodeURIComponent(query)}`, {
    signal,
    headers: { 'User-Agent': UA, Accept: 'application/json' },
  });
  if (!res.ok) {
    const err = new Error(`Example: HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }
  const data = await res.json();
  return (data.items || []).map(normalizeExample);
}

function normalizeExample(item) {
  return {
    id: `example-${item.id}`,
    title: item.title || '',
    company: item.company?.name || '',
    url: item.url || '',
    salary: item.salary || '',
    location: item.location || '',
    isRemote: !!item.remote,
    workplaceType: item.remote ? 'Remote' : 'Onsite',
    relocates: false,
    date: item.posted_at || '',
    snippet: (item.description || '').slice(0, 240),
    source: 'example',           // ← must match the registry `value` exactly
  };
}
```

**HTML-scrape source** (when there is no API — see
[`getmatch.mjs`](../../server/lib/sources/getmatch.mjs) and
[`geekjob.mjs`](../../server/lib/sources/geekjob.mjs) for full examples):

```js
const BASE = 'https://example.com';

export async function searchExample(query, opts = {}) {
  const { fetchImpl = fetch, signal } = opts;
  const res = await fetchImpl(`${BASE}/vacancies?q=${encodeURIComponent(query)}`, {
    signal,
    headers: { 'User-Agent': UA, Accept: 'text/html' },
  });
  if (!res.ok) {
    throw Object.assign(new Error(`Example: HTTP ${res.status}`), { status: res.status });
  }
  return parseExampleCards(await res.text());
}

export function parseExampleCards(html) {
  // …regex-based card extraction. Return [] on parse failure (DON'T throw):
  // a healthy 200 with no parseable cards is "no results", not "error",
  // so the multi-source scanner can keep going.
}
```

Three contracts every adapter MUST honor:

- **Export a valid `meta` block** (see Step 2). Without it the registry
  silently skips the file (one `console.warn` at boot) and the source
  never appears.
- **Accept `{ onlyRemote, fetchImpl, signal }` in `opts`.** `fetchImpl`
  is what makes adapters testable without network; `signal` is required
  for client-disconnect propagation (REVIEW-B3).
- **Return records with the common shape** —
  `{ id, title, company, url, salary, location, isRemote, workplaceType,
  relocates, date, snippet, source }`, where `source` matches the
  `meta.value`.

### Step 2 — Declare the adapter's `meta` (auto-registration)

This is the whole registration step. **You do not edit `registry.mjs`.**
Just make sure the adapter exports a `meta` block — the registry
auto-discovers it at boot:

```js
// at the top of server/lib/sources/example.mjs
export const meta = {
  value: 'example',          // job.source value AND #/scan option.value
  label: 'Example.com',      // display label in the dropdown
  region: 'ru',              // 'en' | 'ru'
  configKey: 'example',      // RU only — key in portals.yml::russian_portals.sources
};
```

How discovery validates it (a file failing any rule is skipped, with one
`[sources/registry]` warning, so a half-migrated branch stays diagnosable):

- `value` — non-empty string. MUST match `job.source` from your adapter.
- `label` — non-empty string.
- `region` — exactly `'en'` or `'ru'`; anything else is rejected.
- `configKey` — **required** for `region: 'ru'`, ignored for `'en'`.

`region: 'en'` joins the ATS sweep (auto-discovers from `tracked_companies`
URL patterns); `region: 'ru'` joins the regional dispatcher. The public API
(`SOURCES`, `SOURCES_BY_REGION`, `RU_CONFIG_KEYS`, `getRegionalSources`) is
rebuilt from every discovered `meta`, ordered `en` first then `ru`,
alphabetical by label inside each region — so the dropdown order stays
stable for users.

### Step 3 — Wire into the dispatcher (RU only)

EN ATS sources auto-discover from `tracked_companies` URL patterns —
no further wiring needed. For RU sources, open
[`server/lib/ru-scanner.mjs`](../../server/lib/ru-scanner.mjs), find
the `RU_DISPATCH` table, and add a row:

```js
import { searchExample } from './sources/example.mjs';
// …
const RU_DISPATCH = {
  // …existing…
  example: { label: 'example.com', search: searchExample },
};
```

The dispatcher loop calls `entry.search(query, opts)` for every key
present in `cfg.sources`. No further code change needed.

### Step 4 — Test (mocked, never live)

Drop a file under `tests/sources-<slug>.test.mjs`. Real network is
**forbidden** in tests (CI-isolation contract):

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { searchExample } from '../server/lib/sources/example.mjs';

test('searchExample normalizes one record', async () => {
  const fetchImpl = async () =>
    new Response(
      JSON.stringify({ items: [{ id: 1, title: 'Backend Engineer' }] }),
      { status: 200, headers: { 'content-type': 'application/json' } }
    );
  const out = await searchExample('q', { fetchImpl });
  assert.equal(out.length, 1);
  assert.equal(out[0].source, 'example');
});
```

### Step 5 — Enable in your `portals.yml`

The parent project's `portals.yml` is the user-owned config. Add the
new source's `configKey` to the array:

```yaml
russian_portals:
  sources: ["hh", "habr", "trudvsem", "getmatch", "geekjob", "example"]
  area: 113
  per_page: 50
  only_remote: false
  queries:
    - "Senior PHP"
    - "Senior Go"
```

Reload `#/scan` in the browser. The source-filter dropdown picks the
new entry up automatically (single source of truth via
[`GET /api/scan/sources`](../../server/lib/routes/scan.mjs) →
[`registry.mjs`](../../server/lib/sources/registry.mjs)). The
🌐 Scan button now includes the new source on every regional sweep.

### Reference adapters (mirror these for new sources)

| Adapter file | Type | Notes |
|---|---|---|
| [`hh.mjs`](../../server/lib/sources/hh.mjs) | JSON API | Canonical RU API adapter; geo-aware UA fallback. |
| [`trudvsem.mjs`](../../server/lib/sources/trudvsem.mjs) | JSON API | Russian government open-data; no IP gate. |
| [`habr.mjs`](../../server/lib/sources/habr.mjs) | HTML scrape | Russian tech board; regex-based card parser. |
| [`getmatch.mjs`](../../server/lib/sources/getmatch.mjs) | HTML scrape | Defensive parser, `[]` on parse miss. |
| [`geekjob.mjs`](../../server/lib/sources/geekjob.mjs) | HTML scrape | Same defensive style as GetMatch. |
| [`greenhouse.mjs`](../../server/lib/sources/greenhouse.mjs) | JSON API | Canonical EN ATS adapter; uses `tracked_companies` URL pattern. |

### Common pitfalls

- **Forgetting the `meta` export.** Since v1.69.0 the `meta` block is the
  *only* thing that registers a source. No `meta` (or a malformed one) =
  the file is silently skipped at boot with a single
  `[sources/registry] <file> has no valid \`export const meta\` — skipped`
  warning, and the source never reaches the dropdown. Check the server log
  if a brand-new adapter doesn't show up.
- **`source` field mismatch.** The string written by your adapter MUST
  match the `meta.value` exactly. If they drift, the
  `#/scan` filter dropdown will show the source but selecting it will
  filter out every row (because the equality check is `r.source === fs`).
- **Throwing on parse failure.** HTML scrapers MUST return `[]` on a
  healthy 200 with no parseable cards. Throwing breaks the multi-source
  dispatcher loop — one bad HTML structure kills every other source for
  the same query.
- **Forgetting `fetchImpl` / `signal`.** Without them, your adapter
  cannot be unit-tested without hitting live network, and client
  disconnects don't propagate (background fetch stays alive after the
  user closes the tab).
- **Trusting `tracked_companies` for RU.** That list is for EN ATS
  sources only. RU adapters drive themselves from
  `russian_portals.queries` instead — no per-company entries.

---

## 18. Notifications (🔔 in the top bar)

> v1.58.34 — every toast that appears in the bottom-right corner is also captured
> into an in-memory journal (cap 50, oldest dropped). Click the 🔔 bell in the
> top bar to open the right-slide **Notifications** drawer and re-read anything
> you missed. The journal is per-tab, per-session — closing the tab clears it.

The drawer **only opens when you click the bell** (or activate it with Enter /
Space when it's keyboard-focused). It never appears on its own. The red badge on
the bell counts entries you haven't seen since the last open; opening the drawer
clears the badge.

### Notification categories

| Category | When it fires | Visual cue |
|---|---|---|
| **Success** | `Saved`, `Copied`, `Refreshed`, scan complete, CV imported, apply-checklist actions ("Copied unchecked", "Reset"), profile saved, pipeline URL added | green left border in the drawer; green toast background |
| **Error** | URL validation failure (must start with `http://` / `https://`, no script/template characters), API errors with the `(METHOD /path · HTTP NNN)` postfix, network failures (server down), pipeline-400 duplicates, doctor / verify-pipeline non-zero exit | red left border; red toast background; technical postfix tucked into the `Details` `<details>` block (U-4 / v1.58.24) |
| **Info / progress** | `Running doctor.mjs…`, `Running verify-pipeline.mjs…`, `Refreshing…`, `Loading…`, `Generating prompt…`, scan progress lines | grey left border; default toast background |

Every drawer entry shows:

- **Timestamp** (`HH:MM:SS` localized to the active SPA language).
- **Message** (the human sentence, with the technical postfix stripped from the headline per U-4).
- **Details** (when present — the API call's `(METHOD /path · HTTP NNN)` postfix or any other technical aside, monospace).

### What is NOT a notification

- The Doctor / verify-pipeline **result modal** (full stdout / stderr) — that's a modal, not a toast, and not journaled.
- SSE log lines on `#/scan` and `#/auto` — those stream into the page body, not into the toast pipeline.
- Spinner-only loading states (those use `UI.withSpinner` without a toast).

### Keyboard

- **Click** or focus + **Enter / Space** on the bell → opens the drawer.
- **Esc**, click the **×** close button, or click the bell again → closes the drawer; focus returns to the bell.
- **Tab** while the drawer is open → moves through the close button and any focusable details inside; the drawer is `aria-modal="false"`, so Tab does not trap (you can still reach the rest of the page).


## 19. Localizing the app into your language

The interface ships in 18 languages (English, Español, Français, Português, 한국어, 日本語, Русский, 简体中文, 繁體中文, Polski, Dansk, العربية, Deutsch, Italiano, Türkçe, हिन्दी, தமிழ், Tiếng Việt). Every on-screen label comes from a translation dictionary, and you can add or correct a language without touching the app logic.

**Where the translations live.** Since v1.60.0 each language is its own file under `public/js/lib/locales/` — `i18n-dict.en.js`, `i18n-dict.es.js`, `i18n-dict.ru.js`, and so on — a simple list of `'key': 'text'` pairs. A shared `i18n-dict.aliases.js` lets keys that must always read identically (a sidebar label and its page title) point at one translation. `i18n-dict.js` merges them all at page load; you never edit it.

**Fix or add a phrase.** Open the file for your language, find the key (e.g. `'nav.scan'`) and edit the text. To add a brand-new label, add the same key to **all 18** language files with the translated value, then reference it in the page via `t('your.key')`. Run `npm test` — it fails if any language is missing the key, so nothing ships half-translated.

**Add a whole new language.** Copy `i18n-dict.en.js` to `i18n-dict.<code>.js`, translate every value, then register the code in `i18n.js` (the language list + browser auto-detect), in the `i18n-dict.js` assembler, and add a `<script>` line in `index.html`. The full checklist — including the test snapshot and the help / README companion files — is in `docs/LOCALIZATION.md`.

**Good to know.** The language switcher is in the sidebar footer; your choice is remembered per browser. Server diagnostic messages stay in English on purpose (so logs read consistently) — only the on-screen interface is translated.

See **`docs/LOCALIZATION.md`** in the repository for the complete, step-by-step localization guide.

## 20. Statistics by target roles (`#/stats`)

The **Analytics → Target-role stats** page turns the sparse data your scans already collect into a market picture for the roles you are actually targeting — vacancy counts and salary levels by country, plus a trend you can track over time. Nothing is fabricated: it only aggregates what the scanners found, and it is honest about how thin the sample is.

### Where the numbers come from

- **Target roles** are read from your Profile (`config/profile.yml` → target roles) — never hard-coded. Set them on `#/profile` first; with no roles the page shows a "set your target roles" prompt instead of empty charts.
- **The postings** come from your latest scan (run one on `#/scan` first). Each job's location is mapped to a country (the same detector as the Scan country filter) and its salary string is parsed and normalized to **USD** through an approximate FX table.
- Everything is aggregated **in your browser** — no data leaves your machine, and the only thing the page ever writes is a snapshot you explicitly save.

### Reading the charts

- **Vacancies by country** — how many matched postings sit in each country. Use the **Role** and **Country** filters at the top to narrow to one target role or one country.
- **Median salary by country (USD)** — the middle parsed salary per country. Only postings with a parseable salary are counted; the sample size is shown next to the chart, and amounts are converted at rough rates, so read it as *indicative*, not exact. A bare `¥` (ambiguous between Japanese yen and Chinese yuan) is dropped rather than guessed, to avoid a large FX distortion.
- When the current scan has no parseable salaries, the salary chart says so instead of inventing numbers.

### Saving snapshots & tracking the trend

- Click **Save snapshot** to append the current aggregate to `data/role-stats.jsonl`. Each snapshot is timestamped on the server; snapshots are the only thing this page writes and they never touch your CV or profile.
- The **trend** chart plots vacancy counts across your saved snapshots — save one periodically (for example after each weekly scan) to watch how the market for your target roles moves over time.

## 21. Your two-pager — candidate market fit (`#/two-pager`)

Most of career-ops-ui asks "does this job match my CV?". The **two-pager** answers the other half: "does this job match what *I actually want*?". It is modelled on the **"Mnookin two-pager"** from *Never Search Alone* — a short, first-person statement of what energizes you, what you require, and what you will not accept. Open it from **Setup → Two-pager 🎯**.

### What you fill in

- **Who I am** — a few first-person sentences on your track record and the shape of role you thrive in.
- **Target environment** — the company size, stage, and culture you want.
- Five chip-lists — type and press **Enter** (or comma) to add each item, click **×** to remove it:
  - **What I love** — energizers (remote, ownership, greenfield, mentoring…).
  - **Must-haves** — hard requirements (a comp floor, a country, a stack…).
  - **What I hate** — drainers (on-call, endless meetings, legacy-only…).
  - **Deal-breakers** — absolute nos (onsite only, no sponsorship, below a number…).
  - **Non-negotiables** — boundaries (location, remote, comp floor…).

Click **Save two-pager** to persist it. It is written to your **parent career-ops project's user layer** at `config/two-pager.yml`, so — like your CV and profile — it is **never** overwritten when you update the system.

### The AI fill assistant

Not sure how to phrase it? Click **{{t:twoPager.aiFill}}** and it drafts the whole two-pager for you. When you have an **LLM provider configured** (see §3), it runs live: it reads **only** your own CV and profile, drafts every field — who you are, your loves, must-haves, hates, deal-breakers, non-negotiables, and target environment — and fills the form in place. Nothing is filed automatically: you **review, edit, and click Save** like any hand-typed two-pager. It never invents facts about you; it only reshapes what your CV and profile already say. With **no API key set**, it falls back to the old behavior — it shows the ready-to-run Mnookin prompt in a dialog so you can run it in any LLM and paste the YAML back.

**Preview & export (PDF / DOCX / Markdown).** Click **{{t:twoPager.preview}}** to see your two-pager rendered as a clean, formatted document. From the preview you can **Download .md**, **Save as PDF**, **Save as DOCX** (a real Word file — handy for sharing with a coach or recruiter), or **Copy** it to the clipboard. The same export bar now also appears on the **market report**, **career plan**, and **career orientation** pages. The `.docx` is built entirely in-app — no external service ever sees your two-pager.

### The fit-to-what-you-want score

Once you have saved a two-pager, every posting on **`#/scan`** gains a small **`◎ N`** badge (0–100). It compares each job's **work-type** (remote/hybrid/onsite), **country**, **salary floor**, and **relocation** against your two-pager — a green badge means strong fit, red means a deal-breaker fired. Hover for the specifics (✓ what matched, ✗ what a deal-breaker violated).

It is deliberately honest: when a posting gives **no matchable signal** (for example your preferences are all free-text that a scan row cannot confirm), **no badge is shown at all** — the system never invents a number. A hard **deal-breaker** violation weighs more heavily than a soft **hate** of the same thing. Beyond the badge, your saved two-pager is inlined into every LLM **evaluation**, so your stated preferences shape the written verdict too, not just the CV-vs-JD match.

## 22. Mock interview (`#/mock-interview`)

Reading interview prep is one thing; *saying the answers out loud* is another. The **Mock interview** page (open it from **Interview prep → Mock interview 🎤** in the sidebar) runs a turn-by-turn rehearsal against a specific role, grounded in your own CV, profile, two-pager, and story bank. It is not a canned question list — the interviewer reacts to what you actually say.

### Starting a session

- Enter a **target role** (and optionally a **company**). Paste the **job description** too if you have it — the questions get noticeably sharper.
- Click **Start interview**. The interviewer opens with one focused question tailored to the role and your background.
- Type your answer and click **Send answer**. Repeat for as long as you like — it is a conversation, not a fixed quiz.

### What each turn gives you

After every answer, the interviewer replies with three parts:

- **Feedback** — what landed (strengths) and what was missing, framed in **STAR+R** terms (Situation, Task, Action, Result, Reflection). It names the specific dimension you skipped.
- **Score** — a quick `N/5` with a one-line justification, so you can feel progress across a session.
- **Next question** — a follow-up that deliberately probes the weakest part of your last answer.

Everything is grounded in your real materials: `cv.md`, `config/profile.yml`, `config/two-pager.yml`, and your STAR+R story bank (`interview-prep/story-bank.md`) are all inlined into the prompt. The interviewer will push on genuine gaps but never invents experience you don't have. If no LLM key is set, the page hands you a ready-to-run prompt to paste into any assistant — the same honest fallback used elsewhere in the app.

### Saving and revisiting sessions

Click **Save transcript** to keep a finished rehearsal. It is written to your parent project's user layer at `interview-prep/mock-{company}-{role}-{date}.md`, so it lives alongside your other interview-prep notes and is never overwritten by system updates. The **Saved sessions** list at the bottom of the page lets you re-open any transcript or delete it. Use **New interview** to start over with a different role.

## 23. Networking & deep company research (`#/networking`)

Applying through the front door is only half the game — the other half is *knowing someone*, or at least knowing who to reach and what to say. The **Networking** page (open it from **Deep research → Networking 🤝** in the sidebar) turns a company into a concrete plan to get an interview, grounded in your own CV, profile, and two-pager.

### Building a plan

- Enter a **company** (required) and optionally a **role** and the **job description**. The JD sharpens the "why I fit" hooks.
- Click **Build plan**. With an LLM key it runs live and renders the plan inline; with no key it hands you a ready-to-run prompt to paste into any assistant (the same honest fallback used across the app — nothing is invented).

### What the plan contains

The plan comes back in four sections:

- **Company dossier** — a tight brief on what the company does, recent signals worth citing, and two or three "why I fit" hooks pulled from your real background.
- **Who to contact** — three to five target personas (the hiring manager for the team, an in-house recruiter, a senior engineer on the team, a warm or alumni connection) with a concrete **LinkedIn search string** to find each one. It never fabricates real names — it tells you how to find the right people.
- **Warmest intro path** — the single most realistic warm route in for *your* background: a shared employer, school, or community; a second-degree connection; or a high-signal cold message when that is genuinely the best option.
- **Outreach drafts** — short, specific messages (three to five sentences, no fluff) for your top personas, grounded in your real proof points so they don't read as generic.

### Saving and revisiting plans

Click **Save plan** to keep one. It is written to your parent project's user layer at `networking/net-{company}-{role}-{date}.md` — your own file, never overwritten by system updates. The **Saved plans** list at the bottom of the page lets you re-open or delete any plan. Because the drafts and personas are grounded only in your real materials, treat them as a strong first draft to personalize — not a script to send blind.

## 24. CV Studio (`#/cv-studio`)

**Add to CV (v1.117.0).** A new card turns a project, publication, or portfolio page (URL or pasted text) into ATS-ready bullet points grounded ONLY in that source — metrics, employers, or dates not present in the source are omitted, never invented. You review the suggestions and paste what you accept into the CV editor yourself; nothing is written automatically, and URL sources are fetched through the same SSRF-safe validator as the pipeline.

The `#/cv` page is where you *write* your CV; **CV Studio** (open it from **Setup → CV Studio 🎨** in the sidebar) is where you *sharpen* it. It gives your `cv.md` three honest tools, two of which never leave your browser.

### Résumé diagnostics

The moment you open the page it scores your CV out of 100 and lists per-check findings, each with a short explanation so *you* decide what to change (it never rewrites silently):

- **Length** — is the CV in a healthy one-to-two-page range?
- **Quantified impact** — what share of your bullets include a real number or metric? Recruiters skim for these.
- **Strong action verbs** — flags weak phrasing like "responsible for" or "helped".
- **Buzzwords** — flags empty clichés ("results-driven", "team player").
- **Core sections** — checks for Summary, Experience, Education, and Skills.
- **Contact info** — makes sure an email is present.

This runs entirely in your browser with no LLM — the numbers are deterministic and nothing is fabricated.

### Privacy mask

Before you share your CV as a writing sample or a screenshot, the **Privacy mask** redacts personally-identifying data: email, phone, links/handles, and street address, plus your **name → initials** if you opt in and enter it. Toggle each category, copy the masked version, and share it safely. It happens entirely in-browser, reports exactly how many items it redacted, and never stores or transmits the original.

### Make it human (voice match)

Paste a stiff line or paragraph — the kind of generic AI phrasing that reads as boilerplate — and **Make it human** rewrites it in *your* voice. The rewrite is grounded server-side in your `voice-dna.md` (how your writing reads) and your `writing-samples/` (your real prose). The hard rule: it may reorder, tighten, and re-voice, but it will **never** introduce a fact, metric, or achievement that isn't already in the text you pasted. With an LLM key it rewrites live; with no key it hands you a ready-to-run prompt to paste into any assistant. Then edit your CV on the `#/cv` page as usual — CV Studio suggests, you decide.

**Tailor to a job.** Paste a job description into the **Tailor to a job** card and CV Studio produces a **résumé tailored to that posting plus a matching cover letter**, then runs both through a **recruiter-grade checklist gate** before it hands them over. The mechanic is distilled from career-coaching practice into generic rules — a recruiter reads in seconds, so relevant experience goes to the top, the headline matches the vacancy's role, results carry specific numbers, and the cover letter stays a short teaser with a single "requirement ↔ your matching fact" bridge. The checklist reports each item as PASS/FAIL: **errors block** (they're fixed before you see the result), **warnings advise**. Everything is grounded only in your own CV, profile, and two-pager — it reorders and reframes what you already have but **never fabricates** an employer, metric, or claim. With an LLM key it runs live; with no key you get the ready-to-run prompt. Optionally type a target role/headline to steer it. Export the result as Markdown, PDF, or DOCX with the buttons on the result card.

### Voice check (v1.262.0)

The **Voice check** card lints the pasted text against 27 stock résumé phrases
("passionate about", "proven track record", "leveraged", "spearheaded", …) and
highlights the exact matches — a year range like 2022–2024 is a date, not a
tell, while `20–30%` is. Read-only: nothing is written anywhere. The Tailor
checklist treats stock phrasing as a sixth invariant.

### "Reuse a past CV?" hint

When you pick a saved job description in CV Studio, a muted one-line hint tells you whether you have already tailored a CV for a similar role. The app compares the selected JD against your other saved JDs (a deterministic word-overlap score plus a seniority guard — no AI, nothing saved) and surfaces the single best match as one of three verdicts:

- **reuse** — very similar to a saved JD; you can likely reuse that CV as-is.
- **reuse with edits** — similar; reuse that CV but touch it up.
- **regenerate** — no closely similar saved JD, so tailor a fresh CV.

The hint appears automatically once you have at least two saved JDs, and refreshes when you switch the selected JD. It is a nudge only — it never changes your CV or your JDs.

## 25. Memory (`#/memory`)

Every other page starts fresh each time. **Memory** (open it from **Setup → Memory 🧠** in the sidebar) is the one place you tell the assistant something *once* and have it stick. It holds a short, editable "remember this about me" note that is fed into **every** AI request.

### What it's for

Use it for durable preferences and working style, for example:

- The kinds of roles and companies you're targeting (and the ones you never want to see).
- How you like answers written — terse or detailed, senior tone, no filler.
- Hard constraints worth repeating — remote only, a comp floor, no on-call.

Keep it to preferences and steering. It is **not** the place for facts about your experience — your skills, employers, and achievements live in your CV, profile, and two-pager, which remain the only sources for anything that appears in your CVs and cover letters. The memory note shapes *how* the assistant works with you, never *what* it claims about you.

### How it reaches everything

When you click **Save memory**, the note is written to your parent project's user layer at `config/memory.md` and inlined into the shared project context. That means it automatically travels with **every** AI request — evaluations, mock interviews, networking plans, CV Studio rewrites — and across **every** provider you've configured. Write it once; you don't have to repeat yourself on each page. Like your other user-layer files, it is never overwritten when you update the system, and it only ever leaves your machine inside the LLM prompts you choose to run.

### Suggest from your data

Not sure what to write? **✨ Suggest from my data** reads your application tracker and drafts a set of behavioural bullets — the patterns in what you pursue, accept, and reject. Run the prompt it gives you in any LLM, review the suggestions, and paste an edited version into the note. It mines only your own tracker and never invents facts; you always review before anything is saved.

## 26. Statistics (`#/stats`)

**Rejection patterns tab (v1.117.0).** A fourth tab runs the parent's `analyze-patterns.mjs` (read-only) and shows your outcome mix, actionable recommendations, and the per-ATS-vendor advance rate (the "algorithmic monoculture" signal — Bommasani et al., FAccT 2026). Vendors below the minimum sample are marked with an asterisk; without the parent project the tab shows an honest note.

The **Statistics** page brings three views together under one section: an AI-generated market report, analytics on your own pipeline, and the target-role vacancy trend from your scans. Switch between them with the tabs at the top.

### Market report

The **Market report** tab asks the model for a salary and labour-market analysis of *your* target roles — it reads your CV and profile to know which roles and seniority to cover. Type a **Region / market** (for example `Russia`, `EU-remote`, `US`, or `Germany`), pick a **Currency**, and click **Generate market report**. You get a structured report with an executive summary, salary by grade (median plus P10/P25/P75/P92), top employers, an in-demand skills table, benefits frequency, the office/hybrid/remote split, 12–24 month trends including AI impact, and negotiation guidance. Every figure is a **directional estimate from the model's training knowledge** — not scraped or live data — and the report says so; treat the numbers as ranges, not quotes. With no API key set you get a copy-paste prompt instead of a fabricated report. Use **Download .md**, **Save as PDF**, or **Copy** to take the report out of the app.

### My pipeline

The **My pipeline** tab charts your own application tracker — nothing external. It shows how many roles you've tracked, your score distribution, the status funnel, your top companies and roles, applications over time, and conversion rates (what share of applications reach Applied, Responded, Interview, and Offer). It's the honest mirror of your search: it only ever reflects what's already in `data/applications.md`.

### Target-role trend

The **Target-role trend** tab is the original view: vacancy counts and median salary by country for your target roles, aggregated from your latest scan, with a currency selector and a **Postings by target role** overview. **Save snapshot** records the current aggregate so you can watch how vacancy counts move over time, and the trend line reads those snapshots back. Sparse data is expected and labelled as indicative — it is never padded with invented numbers.

### Detailed statistics (v1.269.0)

The **{{t:statsd.tab}}** tab turns every application and scanned posting into one filterable dataset — salary in the currency you pick, four charts, and a sortable table that deep-links into `#/reports`.

- **{{t:statsd.currency}}** — USD→EUR/RUB/GBP/CNY conversion at documented approximate rates; every figure, chart axis and table column follows it (an unknown currency falls back to USD instead of guessing).

- **{{t:statsd.period}}** — last month / last quarter / last year / all time. Entries without a usable date are excluded from bounded periods (honest, not guessed) and counted only in "all time".

- **{{t:statsd.search}}** and facet chips — substring search over company and role, plus **{{t:statsd.facet.country}}** / **{{t:statsd.facet.status}}** / **{{t:statsd.facet.source}}** chips with live counts. Chips compose: within a group any one chip matches, across groups all must match; **{{t:statsd.reset}}** clears everything.

- **Four charts** — {{t:statsd.chart.salary}} (minimum / median / maximum per country), {{t:statsd.chart.funnel}}, {{t:statsd.chart.monthly}} and {{t:statsd.chart.companies}}.

- **Drill-down** — a sortable per-vacancy table under KPI cards (entries, entries with a parsed salary, countries, companies); the company cell is a real link into `#/reports/{slug}` when the row carries a report.

The display currency and period persist across reloads (`career-ops-ui:statsCurrency` / `career-ops-ui:statsPeriod` in localStorage).

### Lifetime & compensation

The **Lifetime** tab (v1.118.0) relays two zero-token parent scripts, read-only: `stats.mjs` — your lifetime tracker roll-up, cumulative funnel rates (response / interview / offer), scanner totals, and portal coverage — and `salary-gap.mjs` — desired vs advertised vs actual compensation per application, folded from report Machine Summaries and `data/salary-observations.tsv`. Small samples are labelled as indicative; without the parent project the tab shows an honest note.

### Skills self-assessment log (`#/assessments`)

`#/assessments` is a simple log for skills assessments you take — a coding test on a company's platform, a take-home, a certification quiz. Record one event — the **company**, the **platform**, the **skill**, an optional pass **threshold %** and your **score %**, plus a free-text note — and it is appended, one row per event, to `data/assessments.tsv` in the parent project. The page also lists everything you have logged and rolls it up by platform so you can see how you are doing over time. It is an explicit write that you trigger; when the parent project is not present the page shows a muted "not available" line.

## 27. Career plan (`#/career-plan`)

The **Career plan** page turns your CV and profile into a concrete, personalized development plan — the kind you'd build with a career coach, but generated from your own materials and yours to edit.

### Generating a plan

Pick a **Horizon** (6, 12, or 24 months), optionally type a **Focus** (for example "move into management", "go remote", or "switch to Go"), and click **Generate plan**. The model reads your CV, profile, two-pager, and memory note (via the shared project context) and writes a structured plan: an honest starting-point snapshot, a strengths-and-growth SWOT, goals expressed as SMART / OKR / WOOP, alternative career trajectories with trade-offs, a hard/soft skill plan, a month-by-month roadmap for your chosen horizon, how to track progress, likely pitfalls, and support moves. Every recommendation is grounded in what your materials actually show — it plans forward, it never invents facts about your history. With no API key set you get a copy-paste prompt instead.

### Editing and saving

The plan lands in an editable text area — tweak anything, then click **Save plan**. It's written to your parent project's user layer at `config/career-plan.md`, so it survives system updates and is only ever sent inside the LLM prompts you choose to run. **Preview** renders your Markdown so you can read it formatted before saving.

### Exporting

Use **Download .md**, **Save as PDF**, or **Copy** to take the plan out of the app — the same export controls used across the app's AI reports. The PDF goes through the existing inline-PDF generator; the Markdown is a direct download.

### Career tasks board

**{{t:nav.tasks}}** (`#/tasks`, in the **Growth** nav group) is a personal kanban for your own career work — interview prep, learning plans, outreach follow-ups — separate from the applications tracker, which keeps tracking job postings. The board has three columns — **{{t:tasks.col.backlog}}**, **{{t:tasks.col.inProgress}}** and **{{t:tasks.col.done}}**, each with a live count — and dragging a card between them *is* the status change: the move is saved at once through one canonical API call, and if the save fails the card returns to its column with an honest toast. The keyboard path mirrors it — **←** / **→** move the focused card, **Enter** opens the details dialog — and below 900 px a per-card status select does the same without a drag.

Create a task with the **{{t:tasks.add}}** button in the column where it belongs. The details dialog holds **{{t:tasks.field.title}}**, free-text **{{t:tasks.field.notes}}**, a three-step **{{t:tasks.field.priority}}** (high / normal / low) and up to eight comma-separated **{{t:tasks.field.tags}}**; save with **{{t:tasks.save}}** or delete behind a confirmation with **{{t:tasks.delete}}**. Everything persists to `data/career-tasks.json` in your parent project's data folder — local-first, no cloud.

- **Where** — `#/tasks`, the **{{t:nav.tasks}}** item under Growth.
- **Move** — drag between the three columns (or **←** / **→** on a focused card) = one canonical status move, optimistic with revert.
- **Create / edit** — per-column **{{t:tasks.add}}**; details: title, notes, priority, tags (≤ 8, comma-separated); **{{t:tasks.delete}}** asks first.
- **Storage** — `data/career-tasks.json` (user layer, survives updates).

## 28. Career orientation (`#/orientation`)

The **Career orientation** page answers "which directions actually fit me?" — the kind of read you'd get from a vocational test, but inferred from your own CV and profile rather than a questionnaire.

### What it produces

Click **Generate profile** and the model reads your CV, profile, two-pager, and memory note and writes a career-orientation profile: your **best-fit career vectors** (which of the eight archetypes — Functionalist, Administrator, Communicator, Specialist, Analyst, Innovator, Manager, Entrepreneur — fit best, with evidence from your CV), a **career-type leaning**, a set of **recommended roles**, your **professional strengths** tied to what the CV shows, **working-style tendencies** ("how your CV reads" on a few axes), and **development recommendations** to broaden your fit.

### How it's generated

It is an **AI reflection of how your CV reads — not a psychometric test.** The prompt is grounded entirely in your own materials: it does not invent achievements and it never reports numeric test scores as if they were measured. With no API key set you get a copy-paste prompt to run in any LLM instead of a live profile. Nothing is written to disk — the profile is generated fresh each time.

### Exporting

Use **Download .md**, **Save as PDF**, or **Copy** to keep the profile — the same export controls used across the app's AI reports. The PDF goes through the existing inline-PDF generator; the Markdown is a direct download.

## 29. {{t:footer.manifesto}}

career-ops — the parent project this app fronts — is the first reference implementation of [the CareerOps Manifesto](https://career-ops.org/manifesto) (parent v1.20.0). The manifesto names the practice this whole toolchain exists for: running a job search the way engineers run production — with evidence, with discipline, and with tools on the candidate's side of the table.

### What it says

Six principles — "apply better to fewer", "signal over volume", "evidence over keywords", "a human decides", "local-first", "dignity on both sides of the table" — plus a bill of candidate rights for the age of AI-mediated hiring: you are invisible by default, no one proposes you without your yes, your yes is human and cannot be delegated to an agent, you never pay, your data is yours. The app follows these rules by design: nothing is ever auto-submitted, everything runs locally, and every claim in a generated CV traces back to your own materials.

### Reading and signing it

The link in the sidebar footer opens the manifesto page. You can also read `MANIFESTO.md` in the parent project, or run `npm run manifesto` there to open the signing page. Signing is optional and takes ten seconds — your signature becomes a public commit in the parent repository's `SIGNATURES.md` ledger. Nothing in the app depends on whether you sign.

**How this app itself is built.** The manifesto is about how to run a job search; the
software fronting it is built with coding agents, and that practice has its own
catalogue: [Agentic Coding Design Patterns](https://mokevnin.github.io/agentic-coding-design-patterns/en/)
by Kirill Mokevnin ([Russian edition](https://mokevnin.github.io/agentic-coding-design-patterns/ru/)).
career-ops-ui follows it deliberately — executable guardrails in a committed pre-commit
hook, packaged workflows as skills, isolated parallel fan-outs, a domain dictionary,
ADRs, a progress log and workflow evals. What is actually implemented, and what is not,
is audited on the project wiki's *Agentic Practices* page.

## 30. Hermes & Telegram

**Nous Research's Hermes** is an open autonomous agent — tool-calling, skills, and 20+ messaging channels, Telegram among them. **As of v1.151.0, Hermes is a wired LLM provider:** run its OpenAI-compatible API Server (`hermes gateway`), set `HERMES_API_KEY` in **App settings**, and career-ops-ui runs its live evaluations through your local Hermes. This section also covers running the app on a cloud server and bridging its events to Telegram through Hermes — those two are operator how-to, not app features. The full guide is `docs/integrations/HERMES.md`, and the `hermes-bridge` skill walks the steps.

### What Hermes is

Hermes is an agent runtime that connects to your own LLM providers — and it also exposes an **OpenAI-compatible API Server**: `hermes gateway` serves `POST /v1/chat/completions` at `http://127.0.0.1:8642/v1` with a Bearer key (its `API_SERVER_KEY`). That is why career-ops-ui treats it as just another provider (the "Shape A" path in the guide): the app POSTs to that local endpoint exactly as it does for OpenAI or Qwen, and Hermes routes the request to whatever model you configured inside it. It sits **last** in the auto provider order, so it never overrides an existing Anthropic/Gemini/OpenAI/Qwen setup.

### Running on a cloud server

career-ops-ui binds to `127.0.0.1` by default. To reach a Hermes agent that lives on a server you move off loopback — carefully. Keep the app bound to loopback and put a reverse proxy (nginx or Caddy) in front that terminates HTTPS; run it under systemd or pm2 as a non-root user; and keep the read-only parent-career-ops contract intact on the headless box. The security envelope has to survive the move: a Content-Security-Policy with no inline scripts, the SSRF guard on every user-supplied URL fetch, the markdown/XSS boundary, and no secrets in logs. The guide has the full checklist — never expose `0.0.0.0` to the public internet directly.

### Telegram via Hermes

The bridge lets app events — a finished scan, a new report, a follow-up that just went urgent — reach a Telegram chat through Hermes. The Telegram bot token lives in Hermes's own config, never in career-ops-ui. Send only the minimum that is useful: "Scan finished — 12 new matches" plus a link you open yourself. **Never send** CV text, salary numbers, raw report bodies, API keys, or internal URLs to the channel — the guide's threat-model "what NOT to expose" list is the rule. This page is reachable from `#/help`, and the in-app docs assistant answers questions grounded in it.

## 31. Running the whole stack in the cloud

Most people run career-ops on their own laptop. But the pipeline is at its best when it is **always on** — scanning boards while you sleep, keeping the tracker fresh, ready in a browser from any device. This section is the end-to-end recipe for putting the **whole stack** on a small cloud server: the parent **career-ops** pipeline, this **career-ops-ui** viewer, and the **engine** that runs the AI — either your **Claude subscription** (through the Claude Code CLI) or a local **Hermes** gateway. It builds on the Hermes cloud notes in §30; the complete operator checklist is `docs/integrations/HERMES.md`.

### The three moving parts

The stack is three cooperating pieces, and it helps to keep them straight. **career-ops** (the parent) is the AI job-search pipeline — it owns your `cv.md`, `config/`, `reports/`, and `portals.yml`, and it is driven by an **agent CLI**. **career-ops-ui** (this app) is a read-mostly web viewer that sits *inside* career-ops as `web-ui/` and surfaces the same files in a browser; it writes back only on explicit actions. The **engine** is whatever actually answers the AI prompts. Two of the three are the same on a server as on your laptop — only the engine choice and the network exposure change.

### Provision and install

Rent a small VPS (1 vCPU / 1 GB RAM is plenty for the viewer) running a current Linux, and install **Node ≥ 18** (22.5+ is recommended — it enables the parent's SQLite tracker index). Install `git`. Then do exactly what a local install does: clone the parent `career-ops`, and clone this repo inside it as `career-ops/web-ui/`. Put provider keys in the parent's `.env` (never commit it — `.env` / `.env.*` are gitignored; start from `.env.example`). Run the viewer with `npm start` — but keep it bound to `127.0.0.1`; you will expose it through a proxy, not directly (see below).

### Pick your engine

career-ops is CLI-agnostic, so you have three honest options for the AI. **Your Claude subscription** — install the **Claude Code** CLI on the box and `claude login` with your Pro/Max plan; the parent's agent runs then use your subscription, with no per-token API bill. **Hermes** — run `hermes gateway` on the same box (it exposes an OpenAI-compatible API at `http://127.0.0.1:8642/v1`) and set `HERMES_API_KEY` in **App settings**; career-ops-ui's live evaluations route through it (last in the auto provider order). **API keys** — set `ANTHROPIC_API_KEY` (or any of the providers: Anthropic → Gemini → OpenAI → Qwen → OpenRouter → GitHub Models → Hermes → DeepSeek → GLM (Z.ai) → Kimi (Moonshot) → MiniMax → Mistral → Grok (xAI) → Together → Fireworks → Ollama → BytePlus Ark → Volcengine Ark) in the parent `.env`, and the ⚡ live actions work headlessly. You can mix them: a Claude subscription for the parent's heavy agent work, and a cheap or local provider for the viewer's quick evaluations.

### Expose it safely

Moving off `127.0.0.1` means the safety the loopback gave you for free must now be built explicitly — **the code is identical; only the exposure changes.** Keep the app bound to loopback and put a reverse proxy (**nginx** or **Caddy**) in front that terminates **HTTPS** (Let's Encrypt / automatic TLS) and forwards to `127.0.0.1:4317`; run it under **systemd** or `pm2` as a dedicated **non-root** user with `Restart=on-failure`. Put **authentication** in front — the app has no login of its own, so the proxy (basic-auth, an SSO forward-auth, or a private network / VPN) is what keeps strangers out. When you set `HOST=0.0.0.0` so the proxy can reach it, the built-in hardening that was a no-op on loopback switches on and becomes load-bearing: the LLM rate-limit, the `safeGet` DNS-rebind defense, and path-name sanitizing. Four invariants must survive the move, and you must not relax them: the **CSP** (no inline scripts, `frame-ancestors 'none'` — the proxy must not strip these headers), the **SSRF guard** on every user-supplied URL fetch, the **markdown/XSS boundary** (`stripDangerousMarkdown()` server-side + escape-first `UI.md()` client-side), and **no secrets in logs**. The parent's read-only contract still holds on the headless box — the server only reads your `cv.md` / `config/` / `reports/` and writes on explicit actions.

## 32. Run it from OpenWorker (AI coworker)

Prefer a desktop AI coworker over the browser? **[career-ops-coworker](https://github.com/Fighter90/career-ops-coworker)** is an **[OpenWorker](https://github.com/andrewyng/openworker)** coworker (Andrew Ng's open-source, local-first AI coworker app) that drives this whole pipeline for you — scan boards, score fits against your CV, tailor a grounded CV + cover letter, track applications, draft follow-ups — and it can **launch this dashboard** on request. It's a single, code-free Markdown "persona"; OpenWorker runs none of it as a program, the instructions just steer the agent. Its guide ships in all 19 languages.

### What the coworker does

Working inside your `career-ops` project folder, the coworker runs the same steps the pipeline does: it scans the boards in your `portals.yml` (zero-token), rates each posting 0–5 against your `cv.md` + `config/profile.yml`, and — on request — tailors a role-specific CV + cover letter grounded **only** in facts already in your CV (it never invents an employer, date, or metric). It updates `data/applications.md`, drafts follow-up emails, and can place interview slots — with every send or write **approval-gated**, exactly like career-ops's own doctrine. To open this viewer, it runs `bash web-ui/bin/start.sh` (or `npm start`) and hands you `http://127.0.0.1:4317`.

### Install and launch

Install OpenWorker and add a model key (Anthropic / OpenAI / Google, or a local Ollama). Fastest is **one command** — it sets up the `career-ops` pipeline the coworker drives and is idempotent, reusing an existing `career-ops` / `web-ui` without overwriting your data:

```bash
curl -fsSL https://raw.githubusercontent.com/Fighter90/career-ops-coworker/main/install.sh | bash
```

Then add the coworker in OpenWorker's **Install a coworker** panel — by **GitHub URL** (`https://github.com/Fighter90/career-ops-coworker`), by **.zip** (from [Releases](https://github.com/Fighter90/career-ops-coworker/releases)), or by **importing** `career-ops.md`. Open a **Job-Search Coworker** session, pick your `career-ops` folder, and ask *"scan my boards and give me the top 5 fits this week"* or *"open the dashboard."* Connectors (Gmail, Google Calendar, GitHub) and the full guide are in the coworker repo's [help guide](https://github.com/Fighter90/career-ops-coworker/tree/main/help). Verified installable against OpenWorker's own loader and its repo installer.

## 33. Job map (`#/map`)

The map shows scan results, the pending pipeline and your tracker on an OpenStreetMap map. A **filled dot** is an evaluation score (tracker); a **ring** is a title-fit hint for a posting you have not evaluated yet (pipeline, scan). A **number** groups nearby postings and shows the best visible score/fit; zoom in to spread them. The sequential teal-to-grey scale makes the strongest jobs largest and most prominent while weak jobs recede. 📍 marks an employer address found in OpenStreetMap, otherwise the dot sits at the place's centre.

The toolbar filters layers, evaluated score (**All / 3.0+ / 3.8+ / 4.2+**) and, when `career-ops-plugin-commute` v0.2.0 data is present, maximum drive time. Unevaluated jobs and unknown commutes have independent, inclusive-by-default toggles. Choices are kept in this browser; **Reset** restores the defaults and **Fit results** is the only filter action that reframes the map. A configured home is shown as a neutral reference marker and is never counted or clustered. On phones the map fills the usable viewport: **Filters** opens one bottom sheet, and the first marker tap peeks at company + title, score/fit and commute; tap the card to open the job.

The UI reads the plugin's stable `config/plugins.yml` + `data/commute.tsv` contract through a no-store endpoint. Router URLs, geocoder email and other private plugin settings never reach the browser. The same commute preference drives the Tracker's optional Location/Drive columns, filter and sort.

### How to use the map

<p align="center"><img src="https://raw.githubusercontent.com/Fighter90/career-ops-ui/main/images/job-map-en.png" alt="Job map: scan results, pipeline and tracker postings on an OpenStreetMap map" width="760"></p>

1. **Run a scan first** (`#/scan`) — the map draws what the last scan, the pipeline and the tracker hold; an empty project shows an empty map.
2. **Open `#/map`.** The line under the title counts progress: *Places located: N/M* fills up as places are looked up (cached places appear at once), and *{{t:map.noLocation}}* counts postings that name no place (remote-only, "Anywhere").
3. **Read the colours.** Filled = your evaluation score (green good · yellow ok · blue medium · red weak). Ring = title fit before evaluation (same colours, grey = no fit signal).
4. **Zoom in** on a number to split a group; at street level postings on the same spot fan out so each can be clicked.
5. **Click a dot** to open the posting, or the evaluation report for a tracker entry.
6. **Switch layers** (top right) to compare, for example, only the tracker against fresh scan results.

A posting that lists several places ("Berlin Office · Berlin · Germany · Bosnia · …", "Berlin; Munich", "Remote U.S. · Toronto") is placed at its **first real place**; "Remote …" segments, "(HQ)" and a trailing "Office" are skipped. The map frames where most postings are, so a few far-away ones do not shrink the view — zoom out to see them.

### Data and privacy

The map is the only view that talks to outside services, and only while you have it open: the browser loads map tiles from the tile server, and the server sends each posting's **location and company name** (never your CV or profile) to the Nominatim geocoder. Answers are cached in `web-ui/.cache/geocode.json`, so each place is looked up once. To keep these requests on your own infrastructure, point the variables below at self-hosted servers.

### Configuration

| Variable | Default | Purpose |
|---|---|---|
| `NOMINATIM_URL` | `https://nominatim.openstreetmap.org` | Geocoder base URL (self-hosted Nominatim) |
| `NOMINATIM_EMAIL` | — | Contact address sent to the public Nominatim, as its usage policy asks |
| `NOMINATIM_GAP_MS` | `1100` | Minimum gap between lookups on the public host (raise it when several instances share one IP) |
| `MAP_TILE_URL` | `https://tile.openstreetmap.org/{z}/{x}/{y}.png` | Leaflet tile template; its host is added to the CSP `img-src` |
| `MAP_TILE_ATTRIBUTION` | OpenStreetMap | Attribution shown for custom tiles |
