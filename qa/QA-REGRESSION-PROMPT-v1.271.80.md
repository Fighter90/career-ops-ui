# QA regression prompt — v1.271.80

Swarm release (CAR-320). Story: The scanner had no Wellfound source, so those jobs could not be collected with the other boards. The swarm added the Wellfound source module and adapter, wired it into the portal registry, updated counts, help docs, and tests. Users can now scan Wellfound postings from the same interface as the rest of the sources.

- Gates at ship time: see the CHANGELOG entry for 1.271.80 and the release workflow run.
- Spot check: Add Wellfound scan source behaves as described; no regressions on the touched surfaces.
