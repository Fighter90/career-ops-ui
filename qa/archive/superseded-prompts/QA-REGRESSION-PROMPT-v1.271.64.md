# QA regression prompt — v1.271.64

Swarm release (CAR-352). Story: The CV Studio add-entry fetch-strip was still quadratic because CAR-285 missed this route. The swarm tightened that stripping path and expanded linearity and parity tests. Users now get the same add-entry flow without quadratic growth in processing cost.

- Gates at ship time: see the CHANGELOG entry for 1.271.64 and the release workflow run.
- Spot check: Fix quadratic CV Studio add-entry fetch-strip behaves as described; no regressions on the touched surfaces.
