# QA regression prompt — v1.271.45

Swarm release (CAR-302). Story: Consider postings previously lacked labels, workplace classification from its two flags, annual salary normalization, and an opt-in posting-date filter. The swarm updated the Consider source and its tests to add those fields and controls. Users now get richer Consider metadata and can enable posted_since when they want fresher results without changing default scans.
[0m
> build · deepseek-v4.1-flash

- Gates at ship time: see the CHANGELOG entry for 1.271.45 and the release workflow run.
- Spot check: consider: метки, workplace по двум флагам, годовая зарплата, opt-in posted_since (parent #7130, #7661, #7698) behaves as described; no regressions on the touched surfaces.
