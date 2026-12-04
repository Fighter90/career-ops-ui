# QA regression prompt — v1.271.24

Swarm release (CAR-291). Story: The Teamtailor source stopped at the first 100 vacancies of a board and left location, Remote and label data thin, so large employers were silently under-scanned. The swarm reworked the source to walk the whole feed and carry locations, Remote markers and labels into every job row, locking the behavior with expanded source tests. Users now see the complete Teamtailor board — including postings past 100 — with richer location and label detail on each vacancy.
[0m
> build · glm-5.3-flash

- Gates at ship time: see the CHANGELOG entry for 1.271.24 and the release workflow run.
- Spot check: teamtailor: обход всего фида (больше 100 вакансий), локации и Remote, метки (parent #7340, #7810) behaves as described; no regressions on the touched surfaces.
