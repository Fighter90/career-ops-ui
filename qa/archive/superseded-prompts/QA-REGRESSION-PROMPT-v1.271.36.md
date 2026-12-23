# QA regression prompt — v1.271.36

Patch release. Story: external PR #689 by @goldbillka — a ★ toggle on #/tracker rows marks a vacancy «interesting», and a «★ Interesting only» filter shows the starred rows across all pages. Marks live in data/tracker-interesting.json (GET/POST /api/tracker/interesting). Also: the cvstart.org contributors block skips the AI-assistant commit identity.

- Gates at ship time: see the CHANGELOG entry for 1.271.36 and the release workflow run.
- Spot check: star a row on #/tracker → reload → still starred; tick «★ Interesting only» → only starred rows, including ones from later pages; un-star with the filter on → the row leaves; Funnel mode follows the filter; data/applications.md unchanged; all 18 locales show the new labels.
