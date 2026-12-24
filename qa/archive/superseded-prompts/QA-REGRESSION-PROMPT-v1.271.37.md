# QA regression prompt — v1.271.37

Coordinator release (CAR-365/CAR-295/CAR-367). Story: PRs #691/#692/#693 squash-merged (owner-authorized admin merges under the LOCAL-GATE: Actions billing-locked). Release cut locally by the coordinator; prod deploy goes over ssh (careerops_ci) instead of the locked deploy.yml.

- Gates at ship time: local gates of the merged cycles (unit test:ci green, review ACCEPT) + the train's LOCAL-GATE browser regression suite.
- Spot check: the merged surfaces behave as described; no regressions on the touched surfaces.
