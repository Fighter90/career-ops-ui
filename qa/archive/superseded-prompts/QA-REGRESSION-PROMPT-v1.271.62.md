# QA regression prompt — v1.271.62

Swarm release (CAR-372). Story: The salary-text mirror had drifted from parent #8313: glued dollar prefixes stayed attached and NT$ was not normalized to TWD, so some salaries were missed or mis-converted. The swarm aligned the helper with the parent fix and added regression coverage for both cases. Users now get correctly parsed dollar amounts and consistent TWD output from scanned postings.

- Gates at ship time: see the CHANGELOG entry for 1.271.62 and the release workflow run.
- Spot check: Sync salary-text parsing with parent #8313 behaves as described; no regressions on the touched surfaces.
