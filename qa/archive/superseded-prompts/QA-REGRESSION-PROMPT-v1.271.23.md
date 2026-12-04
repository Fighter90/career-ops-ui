# QA regression prompt — v1.271.23

Swarm release (CAR-290). Story: Scan filters were global-only: a single title filter applied everywhere, workplace filtering wasn't done server-side at scan time, and Washington DC wasn't handled by the location filter. The swarm added per-entry `title_filter` support in `portals.yml`, a workplace filter inside the en-scanner, and DC-aware location matching, each backed by its own test suite. Users now get per-employer filter control, workplace preferences enforced during scans, and correct treatment of Washington DC postings.
[0m
> build · glm-5.3-flash

- Gates at ship time: see the CHANGELOG entry for 1.271.23 and the release workflow run.
- Spot check: фильтры скана: свой title_filter у записи #7354, серверный workplace_filter #7008, Washington DC #7296 behaves as described; no regressions on the touched surfaces.
