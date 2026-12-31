# QA regression prompt — v1.271.38

Swarm release (CAR-374). Story: Before, the swarm pipeline handled one task at a time, so preparing several tasks was slow and the release tail blocked everything behind it. The swarm reworked the orchestrator so multiple tasks can be prepared in parallel while the release tail stays serialized, with new pipeline tests and updated docs. Users get faster progress through queued tasks without changing how releases are cut and shipped.
[0m
> build · deepseek-v4.1-flash

- Gates at ship time: see the CHANGELOG entry for 1.271.38 and the release workflow run.
- Spot check: swarm: конвейер — готовить несколько задач параллельно, релизный хвост сериализовать behaves as described; no regressions on the touched surfaces.
