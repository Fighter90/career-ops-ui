# QA regression prompt — v1.271.44

Swarm release (CAR-301). Story: The a16z-speedrun-talent source lacked parent parity for page-cap signaling, `workplace_type`, annual salary ranges, opt-in filters, and details. The swarm updated the a16z-speedrun-talent source and its test suite to port those changes. Users now get clearer workplace and annual compensation details for these listings, with opt-in filtering available.
[0m
> build · deepseek-v4.1-flash

- Gates at ship time: see the CHANGELOG entry for 1.271.44 and the release workflow run.
- Spot check: a16z-speedrun-talent: метка page-cap, workplace_type, годовая вилка, opt-in фильтры и детали (parent #7133, #7661, #7699) behaves as described; no regressions on the touched surfaces.
