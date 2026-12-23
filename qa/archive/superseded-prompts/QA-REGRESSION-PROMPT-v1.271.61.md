# QA regression prompt — v1.271.61

Swarm release (CAR-370). Story: The swarm could run its gates against a working tree that differed from what the reviewer diffed and what was eventually pushed. The orchestrator now requires a clean tree before gates run, with the rule documented in the swarm README and executor role and covered by orchestrator tests. Tests, the reviewer diff, and the push now all see one committed tree.

- Gates at ship time: see the CHANGELOG entry for 1.271.61 and the release workflow run.
- Spot check: swarm: require a clean tree before gates behaves as described; no regressions on the touched surfaces.
