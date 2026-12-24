# QA regression prompt — v1.271.68

Swarm release (CAR-339). Story: SolidJobs only returned the first 500 offers from its API, so later pages of postings never reached the scanner. The swarm added full pagination over the offers API and covered it with a new page-walk test suite. Users now see the complete SolidJobs catalog rather than just the newest 500 listings.

- Gates at ship time: see the CHANGELOG entry for 1.271.68 and the release workflow run.
- Spot check: SolidJobs: scan all offers API pages behaves as described; no regressions on the touched surfaces.
