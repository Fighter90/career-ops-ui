# QA regression prompt — v1.271.84

Swarm release (CAR-435). Story: The no-blanket-version-sweep workflow grader miscounted five-digit test totals and failed the evals gate, blocking releases. The swarm updated its parsing in `evals/workflow/run.mjs` and added a regression test for the large-count case. Suites with 10,000+ tests now pass the grader instead of stalling the release train.

- Gates at ship time: see the CHANGELOG entry for 1.271.84 and the release workflow run.
- Spot check: Fix no-blanket-version-sweep grader for 5-digit counts behaves as described; no regressions on the touched surfaces.
