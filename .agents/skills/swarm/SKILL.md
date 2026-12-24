---
name: swarm
description: "Launch the career-ops-ui agent swarm: tasks from Linear (state Todo + label `swarm`) are carried automatically through develop → gates → review → document → release (PR, CI, version, tag, deploy) → prod-QA, and Linear is updated at every step. Use when the user says «запусти рой», «запусти навык Рой», «run the swarm», «swarm run», or asks to process swarm-labeled Linear tasks."
---

# Swarm run

You are launching the agent swarm of this repository (career-ops-ui). The machinery lives in
`scripts/swarm/` (orchestrator + role prompts, architecture in `scripts/swarm/README.md`).
Your job is to preflight, launch, babysit, and report — the orchestrator does the rest.

## 1. Preflight (all must pass)

```bash
git -C <repo> status --porcelain        # must be EMPTY
git -C <repo> worktree list             # <repo> must be a DEDICATED worktree, not a checkout an interactive session shares
opencode --version                      # the worker CLI must exist
```

`<repo>` is this repository root. If the tree is dirty, commit or stash FIRST (never launch
the swarm on a dirty tree — it self-checks and aborts). The current branch does not matter:
the orchestrator fetches and detaches to `origin/main` itself. The worktree does: CAR-294
(2026-12-04) ran a cycle in the human's own checkout, an interactive session switched HEAD
mid-cycle, and the gates went green on a foreign tree. If tasks should come from a queue of
N, note the user's N (default 1).

## 2. Launch

```bash
node scripts/swarm/orchestrator.mjs --max <N> 2>&1 | tee /tmp/swarm-run-$(date +%H%M).log
```

- Flags you may pass through: `--max N` (tasks this run), `--rounds N` (dev/review rounds,
  default 3), `--dry-run` (pick + plan only), `--no-release` (stop after review ACCEPT).
- `SWARM_REMOTE_QA_LIVE=1` env adds the 19-locale live LLM leg to the prod QA (expensive).
- Run it in the background; stream the log to the user (`tail -f` path) — the user asked to
  see the trace in real time.

## 3. Babysit (the swarm talks through its log)

Milestones to relay: `picked <ID>` → claim → `round n: develop` → `gates green` →
`verdict: ACCEPT|RETURN` → `story:` → `merged:` → release chain (`ok=true version=…`) →
`remote-qa` verdicts → `=== DONE ===`. Read `.task-board/log/<cycle>.log` for worker tails.

## 4. On failure — fix forward, do not shrug

Every failure mode so far was an orchestrator bug that a regression test now pins
(placeholder echo, permission-denied edits, lost branch commits, already-merged work).
When a run fails:

1. Read the latest `.task-board/log/*.log` and the failed issue's Linear comments.
2. Classify: **orchestrator bug** → fix it red-first (extend
   `tests/swarm-orchestrator.test.mjs` or add a suite), commit, push, watch CI, relaunch.
   **Task-side problem** (ambiguous issue, scope creep) → report to the user, leave the
   issue In Progress — never fabricate a close.
3. Known landmines (do not re-learn them the hard way):
   - `git push` on a branch without upstream silently no-ops — always push `origin main`
     explicitly from your own commits;
   - always run the swarm in a dedicated worktree: a task branch with salvaged commits is
     continued, not recreated (`developCheckout`), and the reflog rescue re-applies only
     that task's own, unreleased commits (`salvageDecision`);
   - every role runs as `opencode run` under the config the launch inherits — the
     orchestrator passes no `--auto` and gates no role; a permission an agent lacks comes
     from that config, not from its role;
   - exit code 3 and `SWARM ERROR: infra failure (<kind>)` are the infrastructure's failure
     (a dirty tree, a drifted HEAD, a full disk, an exhausted quota): the issue is returned
     to Todo and the attempt is not the task's — there is nothing to fix in the diff;
   - `SWARM QUOTA: … PAUSED until …` means the plan's limit is exhausted and no worker will
     start before that instant: wait, or set `SWARM_FALLBACK_MODEL=<provider>/<model>` (it is
     probed before any work runs on it).

## 5. Report

When the run ends, summarize to the user in THEIR language: which issues were picked,
what shipped (version, PR, CI runs, prod-QA verdicts), what was closed and why. Linear is
the source of truth — quote its final states. Then stop; never start another run without
the user asking (or a queued `--max` they requested).
