# QA regression prompt — v1.271.33

Swarm release (CAR-371). Story: Before, when the swarm's reviewer timed out, the orchestrator carried on as if the change had been approved, which is how CAR-366 reached its release without any verdict. Now a reviewer timeout is treated as a missing verdict, never as a pass, and this behaviour is pinned by a dedicated test suite with the swarm README updated to match. A change can no longer be released unreviewed just because the reviewer ran out of time.
[0m
> build · glm-5.4
[0m

- Gates at ship time: see the CHANGELOG entry for 1.271.33 and the release workflow run.
- Spot check: swarm: таймаут ревьюера не должен засчитываться как одобрение — CAR-366 ушёл в релиз без вердикта behaves as described; no regressions on the touched surfaces.
