# QA regression prompt — v1.271.66

Swarm release (CAR-341). Story: The joinup source was requesting the `/jobs` page while the site serves that listing at `/browse/jobs`, so the fetch kept coming back 404 and joinup produced nothing. The swarm pointed the source and its portal adapter at the live endpoint and reworked the accompanying tests to cover the response the site actually returns. Users running a scan now get joinup listings back instead of an empty source.

- Gates at ship time: see the CHANGELOG entry for 1.271.66 and the release workflow run.
- Spot check: Fix joinup source to read /browse/jobs listing behaves as described; no regressions on the touched surfaces.
