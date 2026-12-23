# QA regression prompt — v1.271.54

Swarm release (CAR-310). Story: Goldman Sachs postings were missing from the scanner because no dedicated source or adapter existed for its careers board. The swarm added the Goldman source and adapter, wired them into the registry, and updated the count gates, tests, help docs, and site source list. Users can now scan Goldman Sachs roles directly from the app.
[0m
> build · deepseek-v4.1-flash

- Gates at ship time: see the CHANGELOG entry for 1.271.54 and the release workflow run.
- Spot check: goldman: NEW scan source (Goldman Sachs, parent #7319) behaves as described; no regressions on the touched surfaces.
