# QA regression prompt — v1.271.28

Swarm release (CAR-354). Story: The swarm orchestrator went from one executor round to the next with no dedicated record of round progress, so it could only be followed through console output. It now writes a round progress journal to `.swarm/progress.md` between executor rounds, covered by the orchestrator tests, described in the swarm README and executor role, with the journal kept out of git. Someone following a swarm run can now open one file to see its round-by-round progress without re-reading the whole log.
[0m
> build · glm-5.4
[0m

- Gates at ship time: see the CHANGELOG entry for 1.271.28 and the release workflow run.
- Spot check: swarm: прогресс-журнал раундов — .swarm/progress.md между раундами исполнителя behaves as described; no regressions on the touched surfaces.
