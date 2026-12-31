# QA regression prompt — v1.271.77

Swarm release (CAR-324). Story: Titles from eleven scan sources carried leftover Linear issue tags, which polluted titles and could skew title filters. The swarm stripped those tags in each source a–h, added per-source regression tests plus a shared guard suite, and left the registries untouched. Users now get clean job titles and filters that match on the real role text.

- Gates at ship time: see the CHANGELOG entry for 1.271.77 and the release workflow run.
- Spot check: Strip Linear tags from scan source titles, wave 1 behaves as described; no regressions on the touched surfaces.
