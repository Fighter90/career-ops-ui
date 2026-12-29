# QA regression prompt — v1.271.81

Swarm release (CAR-375). Story: Dry-run scans could lose their SSE connection mid-run and abort with "ATS — connection lost", while /api/scan-results and /api/logo intermittently returned 502. The swarm added a heartbeat to the scan stream and covered it with a new test suite. Users now get a stream that stays alive through quiet periods, with scan results and logos loading reliably.

- Gates at ship time: see the CHANGELOG entry for 1.271.81 and the release workflow run.
- Spot check: Keep scan SSE stream alive with heartbeats behaves as described; no regressions on the touched surfaces.
