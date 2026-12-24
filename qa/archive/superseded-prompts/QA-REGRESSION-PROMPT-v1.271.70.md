# QA regression prompt — v1.271.70

Swarm release (CAR-318). Story: Talents Connect JobShop postings were outside the scanner's coverage, so roles hosted on that board never reached the results. The swarm added a dedicated source module and portal adapter for it, registered both, regenerated the source counts across the dropdown fallback, landing page and help bundles in every locale, and pinned the behaviour with an isolated test suite. Users can now pick the source, scan Talents Connect JobShop alongside their other boards, and get its vacancies with the usual dedup and filtering.

- Gates at ship time: see the CHANGELOG entry for 1.271.70 and the release workflow run.
- Spot check: Add Talents Connect JobShop scan source behaves as described; no regressions on the touched surfaces.
