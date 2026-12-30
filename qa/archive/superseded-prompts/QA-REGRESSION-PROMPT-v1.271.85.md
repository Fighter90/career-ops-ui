# QA regression prompt — v1.271.85

Swarm release (CAR-418). Story: Nothing yet said how the SPA should tell a candidate that a posting is still live, or warn that it looks like a ghost job, so the card and list had no agreed rule. The swarm wrote a design document for CAR-418 covering the «live vacancy» badge and the ghost-job risk signal across the card and list. The team now has a reviewable spec to build from, and user-facing behaviour stays as it was until that follow-up lands.

- Gates at ship time: see the CHANGELOG entry for 1.271.85 and the release workflow run.
- Spot check: Design live-vacancy badge and ghost-job risk signal behaves as described; no regressions on the touched surfaces.
