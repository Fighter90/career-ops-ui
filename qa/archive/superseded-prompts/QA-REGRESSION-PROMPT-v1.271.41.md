# QA regression prompt — v1.271.41

Swarm release (CAR-297). Story: Avature career boards were parsed imperfectly, missing or misreading listings that use the JobOpenings path and div-based markup. The swarm reworked the Avature source and its tests to handle those page shapes, including locations, IDs, listing pages, duplicates, and labels. Users now get fuller, more accurate Avature job results when scanning.
[0m
> build · deepseek-v4.1-flash

- Gates at ship time: see the CHANGELOG entry for 1.271.41 and the release workflow run.
- Spot check: avature: JobOpenings-путь, div-строки, локации, id, listing-страница, повторы и метки (parent #7339, #7384) behaves as described; no regressions on the touched surfaces.
