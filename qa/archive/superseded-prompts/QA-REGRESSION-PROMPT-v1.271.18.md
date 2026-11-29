# QA regression prompt — v1.271.18

Swarm release (CAR-283). Story: Four adapters built broken or misread job URLs: Jobstreet used the wrong market path for the Philippines, workable missed its `/j/` form, softgarden hrefs were not extracted, and Greenhouse rejected EU embed slugs. The swarm corrected each URL contract and pinned the behaviour with new tests. Users now get live links and complete listings from those boards instead of dead or dropped postings.
[0m
> build · deepseek/deepseek-v4.1-flash-1017

- Gates at ship time: see the CHANGELOG entry for 1.271.18 and the release workflow run.
- Spot check: адаптеры: jobstreet PH #7614, workable /j/ #7498, softgarden href #7373, greenhouse EU-embed #7776 behaves as described; no regressions on the touched surfaces.
