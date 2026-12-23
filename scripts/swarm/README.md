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
| **Release manager** | no LLM | PR → CI → squash-merge → `npm version patch` → changelog ×18 (label-stub entries) → QA-prompt rotation → tag → Release → publish → Pages → deploy → `ok=true` | orchestrator code |
| **Prod tester** | no LLM | the prod settle wait, then `remote-qa.yml -f perf=true` (live via `SWARM_REMOTE_QA_LIVE=1`) — one retry on the 502 race → job verdicts + the attempt | orchestrator code |

**All LLM roles run on one model — the `opencode` CLI's default** (owner directive: GLM);
only the [quota watchdog](#the-quota-watchdog-and-the-attempt-rule) names another, and only
after a probe confirmed it. The review is independent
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

## A reviewer timeout is not an approval

Round 3/3 of the CAR-366 cycle (2026-12-05) logged `[reviewer] finished code=null` — the
12-minute clock killed the reviewer — and the cycle went on: reviewer → clerk → documenter →
release manager: PR. The killed reviewer had printed no verdict, so the verdict was "missing";
the verdict clerk (the pass that turns a finished analysis lacking a verdict line into one) was
asked about an analysis that did not exist, answered ACCEPT, and a branch went to release with
no review verdict at all. The rules since (`reviewVerdict` in `orchestrator.mjs`, pinned in
`tests/swarm-review-timeout.test.mjs`):

- **A killed review is never read.** A reviewer killed by its clock (`code=null`, or the
  `-999` of the runner's own fallback) is not parsed for a verdict — a killed worker's partial
  text can restate the template's own `VERDICT:` line — and is never handed to the verdict
  clerk.
- **One retry, with a doubled timeout** (12 → 24 minutes), the same review. The retry is judged
  like any finished review: the reviewer's own verdict, else the verdict clerk's reading of
  its analysis.
- **No verdict after the retry — the cycle stops**: `SWARM ERROR: review timeout`, exit 1,
  nothing pushed, opened or tagged. The branch is kept and **the issue returns to Todo**
  (label intact), so the next run picks it up and continues the branch — a timeout is the
  infrastructure's failure, not the task's; unlike every other failure, it does not leave the
  issue In Progress for a human.
- **The release tail checks for itself.** `assertReviewed` runs after the release HEAD
  sentinel and before the push: no `ACCEPT` verdict in hand, no PR — whatever the loop's
  bookkeeping says.
- A finished review that printed nothing has no analysis to approve: the verdict clerk is not
  consulted, and the round is a RETURN.

## The quota watchdog and the attempt rule

From 2026-12-05 to 2026-12-09, 3532 of 3578 cycles ended with the same line — `SWARM ERROR:
clerk failed: … Error: Weekly/Monthly Limit Exhausted. Your limit will reset at 2026-12-11
05:38:17` — about forty relaunches an hour: every cycle was a fresh orchestrator asking the
same exhausted clerk, and nothing paused the train or said so. In the same logs a tree reset
that exited 128 was written down and the cycle went on to the pick.
`scripts/swarm/watchdog.mjs` (pinned in `tests/swarm-watchdog.test.mjs`) answers both.

**The quota — switch, or pause; never a blind switch.**

- **Detection by offset.** `readNewBytes(path, offset)` reads only the bytes a log gained
  since `offset` and answers the offset they end at. The driver appends every cycle to ONE
  file, so an exhaustion anywhere before the offset belongs to an earlier cycle and is never
  judged again.
- **What an exhaustion is.** `detectQuota`: the worker CLI's LAST `Error:` line names
  `Usage limit reached` or `Limit Exhausted` (the reset instant it names is carried along).
  `opencode run` streams tool output, so a phrase quoted in what a worker read is not an
  exhaustion — and a worker that finished, or was killed by its clock, is never judged
  (`guardedWorker`).
- **A fallback is switched to only after a probe confirmed it.** On exhaustion
  `SWARM_FALLBACK_MODEL` (`<provider>/<model>`) is asked `Reply with exactly: OK` on its own
  model. It counts as available only when it exits 0, answers OK and reports no exhaustion of
  its own; then the same work is relaunched on it (`opencode run --model …`) and the switch is
  written to `.task-board/quota-watchdog.json`, so the next cycles start on it — until the
  reset instant, then the default model again.
- **Otherwise the train pauses** — no fallback configured, the probe failed, or the fallback
  itself ran out. The alert is the `SWARM QUOTA: … PAUSED until …` line of the cycle log; the
  pause is in the same state file; the cycle ends as an infrastructure failure, and every
  later orchestrator start refuses before the pick — no worker is started, inside a cycle
  too (`pauseRefusal`: the clerks that would report the pause are workers as well, and each
  would die on the same quota and push the pause further out). The pause lasts
  until the reset instant the worker named — read as UTC, because its zone is the provider's
  and is not known here — and never less than `SWARM_QUOTA_PAUSE_MIN` (default 60) minutes:
  a wrong zone costs one more dead cycle per pause, never a relaunch storm.

**An infrastructure failure is not the task's attempt.**

- `classifyFailure` names the classes by the words they are reported with: `quota`, `tree`
  (a dirty tree, or one that could not be reset to `origin/main`), `head-drift` (the HEAD
  sentinel) and `disk` (a full disk). `cycleVerdict` judges a cycle's LAST `SWARM ERROR:`
  line — the orchestrator's own word on how it ended, never a phrase quoted in a worker's
  tail — and answers `ok`, `task` (the attempt is spent) or `infra` with `attempt: return`:
  the attempt counter does not move, so no number of infrastructure failures brings a task to
  the parking limit or into the skip list.
- The orchestrator holds the rule itself. Before the pick, a paused train, a dirty tree and a
  reset that failed (its exit code is read now) end the run with `infra failure (…)` and touch
  no issue. The HEAD sentinel throws the same tagged error (`SWARM_INFRA`). A red gate is read
  by `gateInfra` — a full disk, by the error Node prints, not by a test's name — BEFORE the
  failure is fed back, so a round is never spent on it. And `reportCycleFailure` returns the
  issue to Todo for an infrastructure failure exactly as it does for a review timeout.
- The run ends with **exit code 3** on an infrastructure failure, and with 1 on every other
  failure.

**The driver's side** (the driver lives outside this repository; this is its one line, run
after a cycle with the offset taken before it):

```
node scripts/swarm/watchdog.mjs cycle --log "$LOG" --offset "$start" [--state <file>]
# SWARM_CYCLE::<ok|infra|task>::<kind|->::<none|return|spend>      exit 3 = infrastructure
```

On `infra` — or on the orchestrator's exit 3 — the attempt is returned. With `--state`, a
cycle that ran out of quota also pauses the train, in the file the next orchestrator reads
before its pick. The CLI never switches to a fallback: a switch needs the probe, and the
orchestrator makes it inside the cycle, where the work can be relaunched on the new model.

What it does not do: a worker killed by its clock, or stopped by a transport error, is still
the task's attempt; and the instant a limit resets at is the provider's to know — the pause is
floored for exactly that reason.

## Cycle, step by step

1. **Pick** — the clerk finds the first Todo issue labeled `swarm` → `SWARM_PICK::id::CAR-xxx::title`.
2. **Claim** — the clerk sets In Progress + a "🎯 Swarm claimed" comment.
3. **Develop** — `git checkout --no-track -B swarm/car-xxx origin/main`; the executor codes red-first and commits everything. What a round leaves uncommitted — when it reported `done`, or had already put work on the branch — is committed by the orchestrator before anything reads HEAD.
4. **Tester** — `npm run test:ci`; green → continue, red → the output tail goes back to the executor. The gates run on HEAD's tree: a working tree that differs from it stops the cycle first.
5. **Review** — the reviewer judges the diff. `ACCEPT` → continue; `RETURN` → notes → the executor (max 3 rounds, then blocked). A reviewer killed by its clock is not a verdict: one retry with a doubled timeout, then `SWARM ERROR: review timeout` and the issue returns to Todo — see [A reviewer timeout is not an approval](#a-reviewer-timeout-is-not-an-approval).
6. **Document** — the documenter writes the changelog bullets + `STORY:`.
7. **Release** — under the [release lock](#the-pipeline-n-tasks-prepared-at-once-one-release-at-a-time), one tail at a time: the fresh main is taken in first when it moved on, then PR → CI → squash → `npm version patch` → changelog ×18 → QA prompt → tag `vX.Y.Z` → Release → publish → Pages → `deploy.yml` → grep `ok=true version=…`.
8. **Prod test** — the [prod settle wait](#prod-settle-wait-and-the-qa-retry), then `remote-qa.yml -f perf=true` → all job verdicts; a run that is red by the 502 / `Failed-to-fetch` race is retried once.
9. **Done** — the clerk: Linear Done + an evidence comment (PR, version, runs, story). Branch deleted, then the [worktree hygiene](#worktree-hygiene-after-done) step removes what the pre-development left behind.

## The pipeline: N tasks prepared at once, one release at a time

The train used to run one task at a time — about an hour each, half of it the gates, the review
and the release tail — while the develop fleet cut its branches in parallel. With ~50 tasks in
the queue that is two days. Since CAR-374 (`runBatch`, `pipelineWidth`, `withReleaseLock` and
`syncWithMain` in `orchestrator.mjs`, pinned in `tests/swarm-pipeline.test.mjs`) a run works in
batches:

- **Prepared together.** A batch of up to `SWARM_PIPELINE_WIDTH` tasks (default **2**) is picked
  and claimed whole, then the phases before the release — executor → gates → review →
  documenter — run for all of it at once. The lanes of one batch never share a checkout: a
  task prepared **beside another** gets a tree of its own, `train/parent/web-ui-<task>` (the
  identifier in lower case), created as a linked worktree at `origin/main` and reused while
  the task lives — an interrupted cycle's tree still holds its journal. Its `node_modules` is
  the train checkout's install, by symlink. A task prepared **alone** runs in the train's own
  checkout, as every task did. The lanes of a batch start together, so the branch checkout
  names no upstream (`--no-track`): a tracking start point writes the repository's shared
  `.git/config`, and one of two lanes checking out at the same instant lost the lock.
- **Released one at a time.** The release tail is strictly sequential — two tails at once bump
  the same version and tag the same commit — and it is cut in the lane's own tree: every file
  it writes (the changelogs, the baselines, the QA prompt) is the tree's, never the train
  checkout's. Each tail takes `.task-board/release.lock` before
  its first side effect: a directory made with one atomic `mkdir`, carrying its holder's `pid`
  in a file of that name. A live holder is waited for; a **stale** lock — its PID is dead, or
  it carries none and is older than a minute — is taken over, claimed by an atomic rename
  before it is removed so two waiters cannot both take it. The lock is released when the tail
  ends, and only when the PID in it is still its holder's; Linear Done follows the lock.
- **The fresh main, before the release.** A second lane releases on top of the first one's
  release. Inside the lock, before anything is pushed, `git fetch` and
  `git rev-list --count HEAD..origin/main` tell whether main moved on since the branch was
  cut; when it did, the branch takes the fresh main in (`git merge --no-edit origin/main`) and
  the **gates run again** on the merged tree — the review and the green gates were for the
  branch as it was. A merge that does not go in cleanly is aborted and is an error, and so is
  a red gate: nothing is pushed, opened or tagged.
- **The width follows the disk.** Every executor is its own `opencode` process in its own tree,
  so a lane is opened only for each `SWARM_MIN_FREE_KB` of free space (default **1 GiB** — a
  tree is a few hundred MB; on 2026-12-04 nine worktrees filled the disk and five agents died
  on `ENOSPC`), never more than `SWARM_PIPELINE_WIDTH`. Short of space the pipeline narrows to
  **one** lane, and a disk that cannot be measured counts as short — the train still runs. The
  space is measured before **every batch**, as the disk is then: a tree an earlier batch kept
  is already taken off.

`--max` stays "tasks this run" (default 1): the pipeline engages from `--max 2`, and a run
pinned with `SWARM_PIN_ISSUE` is one lane wide. What a lane costs when it fails is unchanged —
three develop rounds, then blocked; `--no-release` parks the task after ACCEPT + document —
and the run ends with that batch, as a parked task always ended it; a HEAD sentinel before
every phase that trusts the tree; and every step of a lane is **reported** on its own issue —
making its checkout ready included, so a tree that cannot be opened, retired or created never
leaves a claimed task with nothing but its "claimed" comment: the report is a clerk's worker,
started from the train's own checkout, never in a lane's tree — a tree git failed to create
leaves no directory to start a process in. The lane beside it still ships. The failures are not
lost: after the batch's tails the first one ends the run. A finished task's tree is removed
after Linear Done, or Canceled; a failed or parked task keeps its tree, its branch and its
journal for the next run.

A kept tree holds the task's branch, and git checks a branch out in one worktree at a time:
the next run would be refused that branch in the train's checkout. So a cycle that prepares
the task **alone** has the tree **retired** first (`retireTaskTree`) — its journal goes into the
checkout, then the tree goes; the branch and its commits are the repository's and stay. The
tree is removed with `--force` and no cleanliness check: whatever an interrupted round left
**uncommitted** in it is discarded with it — prepared beside another, the same tree is reused
as it is and the leftovers stay. Before the pipeline those leftovers sat in the train's
checkout and stopped the run instead. A
tree prepared for the task next time takes the checkout's journal along (`carryJournal`): only
the task's own journal moves, only the newer of two, and whole. In other words, the **journal
follows the task** — see [Progress journal](#progress-journal). A directory at the task's path
that **is not a worktree of this repository** — a plain one, or one of another repository — is
refused by name and never reused or removed: `openTaskTree` reads the worktree list before it
reuses a path. And a checkout git refuses stops the round before an executor starts: nothing
is prepared on a HEAD that is not the task's branch.

## Feeding tasks to the swarm

1. Create a Linear issue in the **Carrer-ops-ui** team: a one-line actionable title, the
   description carries the acceptance criteria. Keep it SMALL — one cycle ships one task.
2. Set state **Todo** and add the label **`swarm`** — that label is the ONLY claim trigger.
3. Run the orchestrator (`--max 1` per task, or `--max 3` for a queue — from `--max 2` the
   [pipeline](#the-pipeline-n-tasks-prepared-at-once-one-release-at-a-time) prepares tasks
   side by side, as wide as the free disk space allows). A daemon variant is any scheduler
   that reruns the command (cron / launchd); the lock file makes reruns safe.

## Safety valves

- Only Todo issues labeled `swarm` are claimed — the owner opts each task in.
- `--max N` (default 1) · `--dry-run` (pick + plan only) · `--no-release` (stop after ACCEPT) · `--rounds N`.
- A clean tree is required; the `.task-board/lock` file blocks a second instance, and the
  `.task-board/release.lock` directory keeps the release tails one at a time.
- Any failure → the clerk comments `⚠️ Swarm failed at <step>` on the issue; the issue stays
  In Progress; the branch is kept for a human. The board is the source of truth: the
  orchestrator is restartable and resumes from the board.
- The two exceptions are a **review timeout** and an **infrastructure failure** (a drifted
  HEAD, a dirty tree, a full disk, an exhausted quota — never the task's doing): the issue
  returns to **Todo** (label intact, the branch kept), so the next run continues it — see
  [A reviewer timeout is not an approval](#a-reviewer-timeout-is-not-an-approval) and
  [The quota watchdog and the attempt rule](#the-quota-watchdog-and-the-attempt-rule).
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
- **A run wider than one lane is not for that driver's sentinel.** From `--max 2` without a pin
  the train's checkout stays detached at `origin/main` for the whole batch: the tasks' branches
  are in their [lane trees](#the-pipeline-n-tasks-prepared-at-once-one-release-at-a-time), and
  the checkout and push lines are tagged per task. A sentinel that reads the train's checkout
  sees no task branch there — such a driver keeps its cycles one lane wide (a pin, or
  `--max 1`).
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

## Prod settle wait and the QA retry

Remote QA used to be dispatched the moment the deploy answered `ok=true` (CAR-373). On
2026-12-05 (v1.271.28, run 47476381150) the «prod — all routes × all locales» job then
collected 502s on every route for eight and a half minutes and went red, while the same
job was green on the releases before and after — a race between the dispatch and the
production settle, not a defect of the task. The cycle failed after the release had
already shipped. The prod tester (`remoteQa` in `orchestrator.mjs`, pinned in
`tests/swarm-orchestrator.test.mjs`) does three things about it:

- **Settle wait before every dispatch.** `GET <origin>/api/ping` — the liveness route the
  edge serves without credentials: `{ ok, version }`, where `version` is what the process
  loaded at boot, so a deploy that copied files without restarting answers the previous
  release — is polled until it answers healthy **3 times in a row, 20 s apart**: HTTP 200,
  `ok: true` and exactly the released version. Anything else (a 502, a timeout, the
  previous release) starts the row again. The wait is bounded at **20 min**: a production
  that does not settle is an error (`prod did not settle …`) and nothing is dispatched.
- **One retry on the race.** A red run whose failed-step log carries a `502` or a
  `Failed to fetch` **finding** of the regression report — an `http`, `http-error` or
  `console-error` row; `no-title` / `lang` rows may sit beside them, because that is what
  a page that never loaded leaves behind — is dispatched **once more** after a 3 min pause
  and a fresh settle wait. Only the second result is the verdict: a red second run is an
  error, and a red run without that finding (another status, the live-LLM table, a runner
  failure) is an error at once — never a retry on a guess.
- **The attempt is in the release summary.** The Linear evidence says which attempt the
  QA passed on — `attempt 1 of 1`, or `attempt 2 of 2` with the red first run's id — and
  what the settle wait saw.

`PROD_URL` is read from the orchestrator's own environment: the same name as the
workflow's secret, an `https://` origin and nothing else. Without it the settle wait is
**skipped and said so** in the evidence (`PROD_URL is not set …`) — the retry and the
attempt line still apply, and a cycle is never blocked on a missing variable. The hostname
is never written into this repository.

What the wait cannot see: a production that keeps answering `/api/ping` while it is still
busy passes as settled. The single retry is what covers that case.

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

Since [the pipeline](#the-pipeline-n-tasks-prepared-at-once-one-release-at-a-time) a task
works in more than one checkout — alone in the train's, beside another in a tree of its own —
so the journal moves with it (`carryJournal`): out of a tree before a lone cycle, into a fresh
tree before a prepared one. Only the task's own journal moves, and only the newer of two.

## Deliberate v1 simplifications

- Changelog ×18 locales are **label-stubbed EN entries** (CI parity passes; translation
  remains a separate human step).
- The orchestrator creates a worktree only for a task prepared beside another (see
  *The pipeline* above); a task prepared alone runs in the checkout the driver dedicated to
  the cycle (see *Isolated worktree and the HEAD sentinel* above). After Done or Canceled it
  removes the task's trees (see *Worktree hygiene after Done*).

## What the release step does (v1.5+)

The release phase is deterministic code in `orchestrator.mjs`, executed by the release
manager after ACCEPT:

- `npm version patch`, then CHANGELOG ×18 (the entry lands **below** each locale's
  preamble — the `changelogInsert` guard), QA prompt for the new version (the previous
  one moves to `qa/archive/superseded-prompts/`).
- **README ×18 banner rotation** (`rotateReadmeRelease`): the 🆕 lead takes the new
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
