# QA regression prompt — v1.271.48

Swarm release (CAR-305). Story: SAP SuccessFactors classic career sites were not scannable, so employers on that flavor of the ATS never surfaced as jobs. The swarm added a dedicated `successfactors-classic` source with its adapter and parser, registered it in the source and adapter registries, and regenerated the count gates and docs that pin those totals. Users can now select the new source and pull postings from those boards alongside the existing SuccessFactors source.
[0m
> build · deepseek-v4.1-flash

- Gates at ship time: see the CHANGELOG entry for 1.271.48 and the release workflow run.
- Spot check: successfactors-classic: NEW scan source (SAP SuccessFactors classic career site, parent #7341) behaves as described; no regressions on the touched surfaces.
