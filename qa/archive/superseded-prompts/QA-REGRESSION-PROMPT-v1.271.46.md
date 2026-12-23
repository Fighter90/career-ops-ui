# QA regression prompt — v1.271.46

Swarm release (CAR-303). Story: GermanTechJobs support previously did not cover the full family of four boards. The swarm extended the source and adapter logic and added tests for the new board variants. Users can now scan jobs across all four GermanTechJobs boards.
[0m
> build · deepseek-v4.1-flash

- Gates at ship time: see the CHANGELOG entry for 1.271.46 and the release workflow run.
- Spot check: germantechjobs: семья из четырёх бордов (parent #7685) behaves as described; no regressions on the touched surfaces.
