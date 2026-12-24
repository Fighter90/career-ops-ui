# QA regression prompt — v1.271.29

Swarm release (CAR-362). Story: The swarm's reviewer role had no explicit requirement for counterexamples, provable findings or a check for tests adjusted just to pass. The reviewer prompt was reworked, with the orchestrator, its README and tests updated alongside. A review is now expected to back its findings with a counterexample and to flag tests bent to go green.
[0m
> build · glm-5.4
[0m

- Gates at ship time: see the CHANGELOG entry for 1.271.29 and the release workflow run.
- Spot check: swarm: ревьюер — контрпримеры, доказуемые находки и проверка тестов-«подгонок» behaves as described; no regressions on the touched surfaces.
