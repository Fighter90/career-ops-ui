# career-ops-ui — Agent Instructions (Codex / generic CLI shim)

> Read `CLAUDE.md` for the full project-level instructions, hard rules, conventions, and SDD pipeline. Everything in `CLAUDE.md` applies equally to Codex, Cursor, Aider, OpenAI's CLI, or any other agent driving this repo. This file exists so non-Claude CLIs find a canonical entry point.

## OpenCode and other agents — start here

`opencode.json` loads the working set automatically (AGENTS/CONTEXT/PROGRESS + Claude's
`.claude/PROJECT-CONTEXT.md` + the five `docs/sdd/` manuals). The operating manual for any agent is
**`docs/sdd/HANDOFF.md`** (rules, gates, the full ship train including the resumecraft.ru deploy);
open work is in `docs/sdd/BACKLOG.md`, the order in `docs/sdd/PLAN.md`. OpenCode agents:
`.opencode/agent/{fixer,locale-docs,release}.md` + the three reviewers mirrored from
`.claude/agents/` (`spa-view-reviewer`, `test-isolation-reviewer`, `web-ui-route-reviewer`);
commands: `/continue`, `/ship X.Y.Z`, `/parent-sync`, `/sdd-status`, `/codebase-tour`, `/swarm`.

## Quick orientation

- This is `career-ops-ui` (version: `package.json`) — an Express + vanilla-JS SPA that puts a polished web interface on top of [`Fighter90/career-ops`](https://github.com/Fighter90/career-ops).
- It runs as a regular Node ≥18 process. It is **CLI-agnostic** at runtime — the choice of agent CLI affects only the *development* workflow inside this repo, not the deployed UI.
- Hard rules and parent-project boundary live in `CLAUDE.md` (root). Codex's CODEOWNERS-style additions, if any, layer on top.

## CLI-specific notes

| CLI | Entry point | Notes |
|---|---|---|
| Claude Code | `CLAUDE.md` | Native. Subagents in `.claude/agents/`, slash commands in `.claude/commands/`. SDD via `gsd-*` skills (superpowers@claude-plugins-official). |
| OpenAI Codex | `AGENTS.md` (this file) | Points to CLAUDE.md. No additional Codex-specific config required. |
| Gemini CLI | `GEMINI.md` | Points to CLAUDE.md. |
| Cursor / Continue | `CLAUDE.md` | Both honor CLAUDE.md by convention. |
| Aider | `CLAUDE.md` | Pass `--read CLAUDE.md` on first run if your aider version doesn't auto-detect. |

## Things every CLI must respect

1. **Never edit anything outside `web-ui/`.** Parent career-ops files (`../cv.md`, `../config/`, `../modes/`, `../data/`, `../reports/`, …) are off-limits.
2. **Never weaken security headers.** CSP excludes `'unsafe-inline'` from `script-src` on purpose.
3. **Never bypass `isValidJobUrl()` for SSRF-relevant routes.** Same for `stripDangerousMarkdown()` (CV markdown).
4. **Never commit `.env`.** Use `.env.example` placeholders only.
5. **Tests must be CI-isolated.** Don't assume the parent project layout exists outside `tests/fixtures/` or `mktemp -d`.
6. **English commits.** Write all commit messages, PR titles and PR descriptions in English, even when the task or issue is in another language.

The full list lives in `CLAUDE.md` under "Hard rules — do NOT violate".

## Spec-Driven Development

This project uses the GSD pipeline (Claude-Code-native skills). Non-Claude CLIs can still follow the same discipline manually:

```
discuss → spec → plan → execute → verify → review
```

See `docs/sdd/SDD-GUIDE.md` for the full workflow + which artifacts to produce at each step. Specifications live in **one** folder, `docs/sdd/specs/` (template `_TEMPLATE.md`); the program plan is `docs/sdd/PLAN.md` and the invariant→gate matrix `docs/sdd/TRACEABILITY.md`. Codex / Gemini / Aider users: write the artifacts as plain Markdown under `.planning/phases/P-NN-<slug>/` and run them through whatever review loop your CLI supports.

## Quick reference

| Command | Purpose |
|---|---|
| `npm start` | Run server on `127.0.0.1:4317` |
| `npm test` | Full unit suite (the current count is in `docs/sdd/CONVENTIONS.md`) |
| `npm run test:e2e:browser` | Playwright browser smoke (opt-in) |
| `bash bin/start.sh` | One-shot launcher with browser open |

For deeper architecture: `docs/architecture/OVERVIEW.md`.

## Working practice

This project follows [Agentic Coding Design Patterns](https://mokevnin.github.io/agentic-coding-design-patterns/en/) ([ru](https://mokevnin.github.io/agentic-coding-design-patterns/ru/)) — executable guardrails, packaged workflows, a domain dictionary, ADRs, a progress log and workflow evals. Read `PROGRESS.md` for state and abandoned approaches, and `docs/adr/` for standing decisions before changing anything they cover. The wiki's *Agentic Practices* page audits which patterns are actually in place.

**Terms — `docs/DOMAIN.md`.** The vocabulary an executor and a reviewer share: one accepted name per concept, the synonyms to avoid, and the file that defines each term. (`CONTEXT.md` remains the canonical text for the two registries, `source` against `adapter`.)
