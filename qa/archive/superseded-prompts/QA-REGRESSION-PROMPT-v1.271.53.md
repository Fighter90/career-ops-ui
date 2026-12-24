# QA regression prompt — v1.271.53

Swarm release (CAR-309). Story: ITJobs postings were previously invisible to scans because the project had no source or adapter for that board. The swarm added the ITJobs source, wired its board adapter into the portals registry, updated the dropdown fallback, site sources, and help bundles, and covered the parser with a test suite. Users can now enable ITJobs in their scan configuration and see its vacancies alongside the other sources.
[0m
> build · deepseek-v4.1-flash

- Gates at ship time: see the CHANGELOG entry for 1.271.53 and the release workflow run.
- Spot check: itjobs: NEW scan source (ITJobs, parent #7687) behaves as described; no regressions on the touched surfaces.
