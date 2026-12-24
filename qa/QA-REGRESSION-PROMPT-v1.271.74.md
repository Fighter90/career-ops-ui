# QA regression prompt — v1.271.74

Swarm release (CAR-327). Story: Recruitee, Rippling and Workday results could surface the same posting in several locations as separate jobs because those adapters lacked the shared listing-identity contract. The swarm wired listingIdentity into the three adapters, mirroring parent changes #7309, #6958 and #7347, and added adapter tests for each. Users now get de-duplicated, consistently identified postings from those boards that match how the parent pipeline already treats them.

- Gates at ship time: see the CHANGELOG entry for 1.271.74 and the release workflow run.
- Spot check: Add listingIdentity to Recruitee, Rippling and Workday behaves as described; no regressions on the touched surfaces.
