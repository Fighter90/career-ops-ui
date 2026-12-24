# QA regression prompt — v1.271.55

Swarm release (CAR-311). Story: Paycom job postings were not covered by the scanner's source set. The swarm added a dedicated Paycom source and adapter, registered it in the portals registry, wired it into the source list and trust validation, and updated the documentation. Scans now collect Paycom vacancies and show them alongside the other tracked boards.

- Gates at ship time: see the CHANGELOG entry for 1.271.55 and the release workflow run.
- Spot check: Add Paycom scan source behaves as described; no regressions on the touched surfaces.
