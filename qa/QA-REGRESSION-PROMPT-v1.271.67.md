# QA regression prompt — v1.271.67

Swarm release (CAR-340). Story: The landingjobs source read only the first page of its feed, so boards with more than 50 postings lost their remaining jobs. The change reworks the feed walk to follow pagination through every page, with expanded tests covering multi-page results. Users now get the complete landingjobs listing in scan results and tracker.

- Gates at ship time: see the CHANGELOG entry for 1.271.67 and the release workflow run.
- Spot check: Read every page of the landingjobs feed behaves as described; no regressions on the touched surfaces.
