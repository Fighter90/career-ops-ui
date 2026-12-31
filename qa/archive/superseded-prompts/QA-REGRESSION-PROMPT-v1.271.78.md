# QA regression prompt — v1.271.78

Swarm release (CAR-319). Story: Kariyer.net was missing from the scanner's source list. The swarm added a source module and adapter, registered it, and updated the scan fallback list, site sources, and localized help docs. Users can now scan Kariyer.net postings with the rest of their sources.

- Gates at ship time: see the CHANGELOG entry for 1.271.78 and the release workflow run.
- Spot check: Add Kariyer.net as a new scan source behaves as described; no regressions on the touched surfaces.
