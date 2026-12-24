# QA regression prompt — v1.271.60

Swarm release (CAR-316). Story: The scan registry had no Kula source, so roles posted on Kula boards never appeared in scan results. The swarm added a Kula source and adapter, wired it into the portal registry, and synced the counts/help surfaces that drift-gate the registry. Users can now scan Kula boards alongside the existing sources.

- Gates at ship time: see the CHANGELOG entry for 1.271.60 and the release workflow run.
- Spot check: Add Kula scan source behaves as described; no regressions on the touched surfaces.
