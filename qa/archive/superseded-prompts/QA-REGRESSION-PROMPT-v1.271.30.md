# QA regression prompt — v1.271.30

Swarm release (CAR-364). Story: After a swarm release, its worktrees and branches stayed behind, so the repository kept collecting stale worktrees release after release. The orchestrator now performs worktree and branch hygiene once a release is done. The repository stays tidy after shipping instead of needing manual cleanup.
[0m
> build · glm-5.4
[0m

- Gates at ship time: see the CHANGELOG entry for 1.271.30 and the release workflow run.
- Spot check: swarm: гигиена worktree и ветвей после релиза (anti «endless worktrees») behaves as described; no regressions on the touched surfaces.
