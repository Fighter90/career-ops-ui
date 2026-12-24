# QA regression prompt — v1.271.65

Swarm release (CAR-317). Story: VeloraHR was missing from the scanner's source registry, so users could not discover or scan its jobs through the app. The swarm added the VeloraHR source and portal adapter, wired the registry, fallback list, site sources, trust validation, documentation, and tests. Users can now scan VeloraHR postings and see the source represented consistently in the UI, docs, and supporting gates.

- Gates at ship time: see the CHANGELOG entry for 1.271.65 and the release workflow run.
- Spot check: Add VeloraHR scan source and adapter behaves as described; no regressions on the touched surfaces.
