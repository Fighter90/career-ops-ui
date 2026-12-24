# QA regression prompt — v1.271.73

Swarm release (CAR-330). Story: A closed-ad banner on itjobs was being read as proof that a posting had expired. The swarm adjusted liveness classification and added regression tests for the banner. Users now get an accurate expiry result instead of a live ad being flagged as expired.

- Gates at ship time: see the CHANGELOG entry for 1.271.73 and the release workflow run.
- Spot check: Fix itjobs closed-ad banner falsely reading as expired behaves as described; no regressions on the touched surfaces.
