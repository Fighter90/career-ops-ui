# QA regression prompt — v1.271.71

Swarm release (CAR-332). Story: The dedup key treated the apply-form, iframe and click-id spellings of one posting as separate URLs, so the same job could appear more than once. The swarm extended the shared URL-key logic on both server and client to normalize those spellings into one key, with matching tests on each side. Users now see one row per posting and repost detection stops miscounting the same role.

- Gates at ship time: see the CHANGELOG entry for 1.271.71 and the release workflow run.
- Spot check: One dedup key for all URL spellings of a posting behaves as described; no regressions on the touched surfaces.
