# QA regression prompt — v1.271.31

Swarm release (CAR-363). Story: Nothing in the workflow evals looked at a recorded agent session, so a green run could not tell whether the agent had edited files outside its task or skipped the narrow tests it was asked to run. The swarm added `evals/workflow/trajectory.mjs` with two graders — `changed_paths` (every changed file in scope, no forbidden effect such as user data, a guard module, an unnamed workflow, a removed guard call or a loosened CSP directive) and `command_seen` (each narrow test run as `node --test <file>`) — and wired them into `run.mjs` with `change-stays-in-scope` cases, a correct and a violation fixture, a dedicated test suite and a new R-14 row in `TRACEABILITY.md`. A green eval run now reflects a disciplined session, a live session can be graded with `--trajectory <record.json>`, and a grader with nothing to read reports SKIP, never PASS.
[0m
> build · glm-5.4
[0m

- Gates at ship time: see the CHANGELOG entry for 1.271.31 and the release workflow run.
- Spot check: evals: траекторные градеры — скоуп изменённых путей и обязательные команды behaves as described; no regressions on the touched surfaces.
