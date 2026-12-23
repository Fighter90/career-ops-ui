# QA regression prompt — v1.271.56

Swarm release (CAR-312). Story: CareerPuck job boards were not covered by the scanner. The swarm added a dedicated CareerPuck source module and portal adapter, wired them into the registry, and updated the source-count gates, docs and localized help. Users can now see CareerPuck postings in scan results.

- Gates at ship time: see the CHANGELOG entry for 1.271.56 and the release workflow run.
- Spot check: Add CareerPuck scan source behaves as described; no regressions on the touched surfaces.
