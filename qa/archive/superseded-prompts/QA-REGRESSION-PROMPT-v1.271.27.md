# QA regression prompt — v1.271.27

Swarm release (CAR-366). Story: The swarm cycle was not isolated in its own worktree, and nothing checked between phases that HEAD still pointed at the task branch, so a later phase could run against the wrong branch. The orchestrator (scripts/swarm/orchestrator.mjs) now runs the cycle in an isolated worktree and checks that HEAD equals the task branch between phases, with the swarm README, the executor role file and tests/swarm-orchestrator.test.mjs updated alongside. A cycle that has drifted off its task branch is now caught between phases instead of going unnoticed, and the swarm works in its own worktree rather than the shared checkout.
[0m
> build · glm-5.4
[0m

- Gates at ship time: see the CHANGELOG entry for 1.271.27 and the release workflow run.
- Spot check: swarm: цикл в изолированном worktree + guard «HEAD = ветка задачи» между фазами behaves as described; no regressions on the touched surfaces.
