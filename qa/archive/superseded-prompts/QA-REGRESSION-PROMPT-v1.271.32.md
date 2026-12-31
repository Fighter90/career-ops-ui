# QA regression prompt — v1.271.32

Swarm release (CAR-373). Story: Remote QA started right after a deploy, while production was still coming up, so every route answered 502 and the QA run failed on timing rather than on the release. The swarm orchestrator now holds remote QA until production has settled, with the behaviour covered by the orchestrator tests and described in the swarm README. The user gets a remote QA verdict that reflects the deployed build instead of a server that was not ready yet.
[0m
> build · glm-5.4
[0m

- Gates at ship time: see the CHANGELOG entry for 1.271.32 and the release workflow run.
- Spot check: swarm: remote QA стартует раньше, чем прод устоится после деплоя — 502 по всем маршрутам behaves as described; no regressions on the touched surfaces.
