# QA regression prompt — v1.271.59

Swarm release (CAR-315). Story: Jobindex was not available as a scan source, so postings from that board never entered scan results. The swarm added the Jobindex source and portal adapter, wired it into the registry, refreshed the source lists and localized help, and covered it with tests. Users can now enable Jobindex and scan its postings alongside existing sources.

- Gates at ship time: see the CHANGELOG entry for 1.271.59 and the release workflow run.
- Spot check: Add Jobindex scan source behaves as described; no regressions on the touched surfaces.
