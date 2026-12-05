# Agent Swarm — architecture

> A swarm of agents for career-ops-ui: a task from Linear automatically passes the full
> lifecycle — develop → test → review → release → deploy → prod verification — with no
> human in the loop. Run: `node scripts/swarm/orchestrator.mjs --max 1` (from `web-ui/`).
> Spec: `docs/sdd/specs/2026-11-08-agent-swarm.md`. Process prototype: the "Swarm over one
> environment" talk (Podlodka AI Crew, Oct 2026).

## How it works

```
                    LINEAR (Carrer-ops-ui, Todo + label `swarm`)
                                        │  pick
                                        ▼
┌───────────────────────────────────────────────────────────────────────────┐
│  ORCHESTRATOR  scripts/swarm/orchestrator.mjs                             │
│  a deterministic state machine: git / npm / gh / marker parsing.          │
│  It NEVER decides what code to write.                                     │
└───┬───────────────┬───────────────┬───────────────┬──────────────┬────────┘
    │ claim         │ diff          │ texts         │ git+gh       │ gh run
    ▼               ▼               ▼               ▼              ▼
┌─────────┐   ┌───────────┐   ┌───────────┐   ┌────────────┐  ┌─────────────┐
│ CLERK   │   │ EXECUTOR  │   │ REVIEWER  │   │ DOCUMENTER │  │ RELEASE MGR │
│ (GLM)   │   │ (GLM)     │   │ (GLM,     │   │ (GLM)      │  │ + PROD TESTER│
│ Linear: │   │ red-first │   │ fresh     │   │ changelog  │  │ (no LLM)    │
│ InProg/ │   │ coding on │   │ context,  │   │ + story    │  │ PR→CI→merge │
│ Done    │   │ a branch  │   │ ACCEPT/   │   └────────────┘  │ →tag→Release│
└─────────┘   └───────────┘   │ RETURN    │                   │ →deploy→    │
      ▲             │         └─────┬─────┘                   │ verify      │
      │             ▼               │ RETURN (≤3 rounds)      └──────┬──────┘
      │      ┌────────────┐         │ back to EXECUTOR          ┌────────────┐
      │      │ TESTER     │◀────────┘   npm run test:ci        │ PROD TESTER │
      │      │ (no LLM)   │────────▶                           │ remote-qa   │
      │      │ gates      │                                    │ (perf/live) │
      │      └────────────┘                                    └────────────┘
      │         Linear: Done + evidence comment
      └──────────────────────────────────────────────────────────────────────┘
```

## Roles

| Role | Runs on | Does | Prompt file |
|---|---|---|---|
| **Orchestrator** | Node, no LLM | The state machine: picks the task, checks out a branch, drives workers, parses markers, runs git/gh | `orchestrator.mjs` |
| **Clerk** | GLM (`opencode run`) | The only role that touches Linear: pick, claim → In Progress, Done/Canceled + evidence comment | `roles/clerk.md` |
| **Executor** | GLM | Implements the issue red-first on branch `swarm/<id>`; keeps the [progress journal](#progress-journal) (`.swarm/progress.md`) between rounds; commits everything — what a round that reported `done` (or had already committed something) leaves uncommitted is committed by the orchestrator ([the tree sentinel](#the-tree-sentinel-one-tree-for-the-tests-the-review-and-the-release)); prints `DEV_SUMMARY: status: done\|already-implemented\|…` | `roles/executor.md` |
| **Tester** | **no LLM** | Deterministic gates `npm run test:ci`; a red run feeds its output tail back to the executor | — |
| **Reviewer** | GLM, **fresh context** | Sees ONLY the diff and the issue (never the executor's reasoning). Verdict `VERDICT: ACCEPT` / `VERDICT: RETURN: notes`, plus a non-blocking `style:` list — see [the review contract](#the-review-contract) | `roles/reviewer.md` |
| **Documenter** | GLM | The human story: changelog bullet + a Notes bullet with the deliberate non-goal + 3-sentence `STORY:` | `roles/documenter.md` |
| **Release manager** | no LLM | PR → CI → squash-merge → `npm version patch` → changelog ×19 (label-stub entries) → QA-prompt rotation → tag → Release → publish → Pages → deploy → `ok=true` | orchestrator code |
| **Prod tester** | no LLM | `remote-qa.yml -f perf=true` (live via `SWARM_REMOTE_QA_LIVE=1`) → job verdicts | orchestrator code |

**All LLM roles run on one model, GLM-5.3** (owner directive). The review is independent
because of the **fresh context**: the reviewer receives only the task and the diff, never
the executor's reasoning. (The talk's ideal "reviewer from another model family" degrades
honestly: a second authenticated CLI would restore it — codex/claude/qwen are unavailable
on this machine today.)

## The review contract

The review exists to refute the author's assumptions, not to confirm them — CAR-287 and
CAR-293 each spent a cycle on a RETURN that carried no counterexample (`roles/reviewer.md`;
the template and its assembly are pinned in `tests/swarm-orchestrator.test.mjs`):

- For the critical logic the diff touches, the reviewer hunts a **counterexample**: a
  concrete input on which the requirement breaks, with the sequence of operations that
  reaches it.
- Every finding is three parts — the **defect**, the **condition** under which it shows,
  the **proof** (a diff line as `file:line`, or a test). A remark without all three is not
  reported.
- **Style remarks are a separate list** (`style:` in the verdict block) and never decide
  the verdict.
- **Zero findings is a legitimate verdict**: there is no minimum number of remarks.
- Its own axis: a **tautological oracle** — a test whose expectations are derived from the
  implementation it tests — is a RETURN.
- The diff reaches the reviewer once, between a single structural `<DIFF>` pair: the
  template owns the tags, `reviewerVars()` supplies the bare diff (capped at 60 KB), and
  `fillTemplate()` inserts every value verbatim.

## Cycle, step by step

1. **Pick** — the clerk finds the first Todo issue labeled `swarm` → `SWARM_PICK::id::CAR-xxx::title`.
2. **Claim** — the clerk sets In Progress + a "🎯 Swarm claimed" comment.
3. **Develop** — `git checkout -B swarm/car-xxx origin/main`; the executor codes red-first and commits everything. What a round leaves uncommitted — when it reported `done`, or had already put work on the branch — is committed by the orchestrator before anything reads HEAD.
4. **Tester** — `npm run test:ci`; green → continue, red → the output tail goes back to the executor. The gates run on HEAD's tree: a working tree that differs from it stops the cycle first.
5. **Review** — the reviewer judges the diff. `ACCEPT` → continue; `RETURN` → notes → the executor (max 3 rounds, then blocked).
6. **Document** — the documenter writes the changelog bullets + `STORY:`.
7. **Release** — PR → CI → squash → `npm version patch` → changelog ×19 → QA prompt → tag `vX.Y.Z` → Release → publish → Pages → `deploy.yml` → grep `ok=true version=…`.
8. **Prod test** — `remote-qa.yml -f perf=true` → all job verdicts.
9. **Done** — the clerk: Linear Done + an evidence comment (PR, version, runs, story). Branch deleted, then the [worktree hygiene](#worktree-hygiene-after-done) step removes what the pre-development left behind.

## Feeding tasks to the swarm

1. Create a Linear issue in the **Carrer-ops-ui** team: a one-line actionable title, the
   description carries the acceptance criteria. Keep it SMALL — one cycle ships one task.
2. Set state **Todo** and add the label **`swarm`** — that label is the ONLY claim trigger.
3. Run the orchestrator (`--max 1` per task, or `--max 3` for a queue). A daemon variant is
   any scheduler that reruns the command (cron / launchd); the lock file makes reruns safe.

## Safety valves

- Only Todo issues labeled `swarm` are claimed — the owner opts each task in.
- `--max N` (default 1) · `--dry-run` (pick + plan only) · `--no-release` (stop after ACCEPT) · `--rounds N`.
- A clean tree is required; the `.task-board/lock` file blocks a second instance.
- Any failure → the clerk comments `⚠️ Swarm failed at <step>` on the issue; the issue stays
  In Progress; the branch is kept for a human. The board is the source of truth: the
  orchestrator is restartable and resumes from the board.
- A HEAD sentinel before every phase that trusts the tree (tester, reviewer, documenter,
  release): HEAD must be the task branch, or the cycle aborts before any push, PR or tag —
  see *Isolated worktree and the HEAD sentinel* below.
- A tree sentinel beside it: after every executor round the edits a round left uncommitted are
  committed when it reported `done` or had already put work on the branch (an unfinished merge
  stops the cycle instead), and before each of those four phases the working tree must be
  HEAD's — the gates, the review and the push see one tree; see *The tree sentinel* below.

## Isolated worktree and the HEAD sentinel

In the 2026-12-04 incident (CAR-294) the orchestrator ran in the human's checkout. An
interactive session in the same directory cherry-picked another task's commits into the task
branch and switched the checkout to another task's branch: the gates went green on the
foreign tree, and the reviewer was handed a diff reverting a released version. Two walls
keep that from happening again:

- **The operator's driver runs each cycle from a dedicated git worktree** — never the
  human's checkout — and resets it to `origin/main` before every cycle. Whatever an
  interactive session does to another checkout cannot move the cycle's HEAD.
- **A HEAD sentinel guards the tree.** The driver runs one between the cycle's checkout line
  and its push line. The orchestrator runs its own (`assertOnBranch`:
  `git symbolic-ref --short HEAD` must equal the task branch) before every phase that trusts
  the tree — tester, reviewer, documenter, release — and before the reflog rescue's
  cherry-pick. A mismatch throws before the phase starts, ahead of every push, PR and tag,
  and the failure is commented on the issue.

The executor is held to the same rule (`roles/executor.md`, rule 9: work only on the current
branch; another task's commits in the diff is an automatic review RETURN; a branch left behind
`origin/main` is merged forward by name — `git merge origin/main`, never `git pull` — because
the review diff is two-dot and would otherwise show the inverse of every newer release), and
the reflog rescue never re-applies another task's commits, nor anything of a task that is
already released (`salvageDecision` in `orchestrator.mjs`).

## The tree sentinel: one tree for the tests, the review and the release

In the CAR-294 cycle (round 2, 2026-12-05) the executor ended its round `blocked` with six
modified files uncommitted. The orchestrator counts commits, so it went "using done", and the
tester ran the gates on the **working tree** — the leftovers included — while the reviewer's
two-dot diff of the branch's commits and the push saw the commits alone. One tree was tested,
another was reviewed and shipped; only the PR's CI could have caught it, and only by failing.
The HEAD sentinel did not see it: the checkout was on the task branch the whole time.

The invariant: **the gates, the review and the push see one tree** — the commits on the
branch, nothing else. Two sentinels hold it (`orchestrator.mjs`, pinned in
`tests/swarm-orchestrator.test.mjs` and re-proven there against a real git in a temporary
repository):

- **`commitLeftovers` — once per executor round, before anything reads HEAD.** The moment the
  round is over, the tree is read (`git status --porcelain --untracked-files=normal`: the
  untracked-files mode is git's default, pinned on the command, so a config that hides
  untracked files cannot hide a file the executor forgot to commit). A round that *declares
  its tree the task's work* — it committed something on the branch, or it reported `done`
  (`declaresWork`) — has every leftover committed under one deterministic message
  (`chore(swarm): commit the executor's uncommitted edits — CAR-NNN`; the subject ends with
  the identifier, so the reflog rescue reads the commit as this task's own work) before the
  commit count, the rescue's cherry-pick, the gates, the review or the push run. A round that
  declares nothing — with nothing committed, `blocked` is the executor's stop signal, and
  `already-implemented` / `not-reproducible` say the issue needs no change — leaves its
  edits where they are: the cycle ends as before (failed or canceled on the issue), the edits
  stay visible in the working tree, and nothing of them is tested, reviewed or pushed.
- **`assertCleanTree` — before the tester, reviewer, documenter and release phases**, right
  after each HEAD sentinel. The working tree must be HEAD's, or the cycle aborts ahead of the
  gate, the push, the PR and the tag. By the tester it means the gates run on exactly what
  will be pushed; by the later phases it means the tree the gates ran on is still the one
  about to be reviewed and pushed. Nothing legitimate dirties the tree in between, so a
  commit there would only ship edits the gates never ran on — it aborts instead.

The commit is the remedy on purpose; the other candidate was a **return round** asking the
executor to commit. A return spends the dearest phase of a cycle (an executor round, about 25
minutes) on asking the same model again, and on the last round there is nothing to return to;
the commit is deterministic, costs nothing, and makes *tested == shipped* by construction.
The gates and the review stay the arbiters of what it carries — as they already are for an
executor that commits half-finished work. Three states are refused rather than committed, and
each stops the cycle before the gates:

- **An unfinished merge** — an unmerged path in the status (`UU`). `git add -A && git commit`
  exits 0 there and bakes the conflict markers into a merge commit, leaving a tree that
  *reads* clean; rule 9 has the executor merge `origin/main`, so the state is a real one.
  Nothing is staged, nothing is committed.
- **A commit git or the pre-commit hook refuses** — a secret, `.env`, a syntax error. The
  sentinel never passes `--no-verify`; the refusal is the failure.
- **A tree still dirty after the commit** — the status is read again, and what is not clean
  is not passed on.

The executor is told the same (`roles/executor.md`, rule 10: uncommitted edits reach neither
the review nor the release; `git status --porcelain` must print nothing before the summary).
The sentinel is the net under that rule, not a substitute for it: the executor's own commit
is where the change is explained.

## Worktree hygiene after Done

The pre-development of a task — the operator's develop queue, outside this repository —
checks the task out in its own worktree on `dev/<task>`. Nothing removed that worktree or
that branch once the task was Done: on 2026-12-04 nine worktrees of 140–370 MB filled the
disk to 100%, five agents died on `ENOSPC` and the train stopped at a release tail. The
queue's own disk gate stayed; the train cleans up from its side (`cleanupWorktrees` in
`orchestrator.mjs`, pinned in `tests/swarm-orchestrator.test.mjs`):

- After Linear Done — on both exits that close an issue as Done, the release tail and the
  already-merged one — the orchestrator removes the task's worktree (the linked one on its
  `dev/<task>` branch, or in the queue's `develop/wt/<task>` directory; `--force`, because
  an interrupted agent leaves untracked files and a clean-only removal refuses them), runs
  `git worktree prune` for the stale registrations of every worktree, and deletes the local
  `dev/<task>` branch.
- Each step runs only on what exists, so a second run finds nothing and still ends well.
- The main checkout is never a target, whatever branch it is on. A refusal is reported in
  the cycle log, never thrown: the issue is already Done, and the pipeline's failure comment
  on a shipped task would be false.

## Progress journal

Between the executor's rounds the task keeps a memory: `.swarm/progress.md` in the task
branch's checkout — state, next step, known problems, rejected approaches. Round 2/3 and a
reviewer RETURN start from a fresh context, and an executor without that record repeats the
experiments an earlier round had already rejected (CAR-287, attempts 2 and 3). The executor
reads the journal at the start of a round and rewrites it before it finishes
(`roles/executor.md`); from round 2 on the orchestrator also pastes it into the prompt next
to the RETURN notes (`roundContext` in `orchestrator.mjs`) — and only when it names the task:
the worktree outlives a cycle, so the file present may be the previous task's
(`progressJournal`). `.swarm/` is gitignored: the journal never reaches a diff or `main`.

## Deliberate v1 simplifications

- Changelog ×19 locales are **label-stubbed EN entries** (CI parity passes; translation
  remains a separate human step).
- No worktree isolation inside the orchestrator — cycles are sequential, and parallelism is
  a follow-up. The isolation from the human's checkout is the driver's dedicated worktree
  (see *Isolated worktree and the HEAD sentinel* above). The orchestrator creates no
  worktree, and removes only the task's own after Done (see *Worktree hygiene after Done*).

## What the release step does (v1.5+)

The release phase is deterministic code in `orchestrator.mjs`, executed by the release
manager after ACCEPT:

- `npm version patch`, then CHANGELOG ×19 (the entry lands **below** each locale's
  preamble — the `changelogInsert` guard), QA prompt for the new version (the previous
  one moves to `qa/archive/superseded-prompts/`).
- **README ×19 banner rotation** (`rotateReadmeRelease`): the 🆕 lead takes the new
  version, the old lead is demoted into the trail line, the release/tests badges and the
  lead's trailing localized test count follow. The user directive «при каждом пуше
  актуализировать Readme» is also enforced out-of-band by
  `tests/readme-version-gate.test.mjs` (TRACEABILITY R-13): any push where a README
  lead/badge lags `package.json` fails CI.
- SDD baselines (`docs/sdd/CONVENTIONS.md`, `.claude/PROJECT-CONTEXT.md`) are bumped
  from the gated tree's own test count (`captureTestCount` + `baselineBump`).
- The salvage path refuses an "already merged" Done unless the commit subject carries a
  PR-squash marker `(#N)` — the false-Done guard (CAR-269 was closed as Done twice by
  infra commits that merely mentioned the identifier).
