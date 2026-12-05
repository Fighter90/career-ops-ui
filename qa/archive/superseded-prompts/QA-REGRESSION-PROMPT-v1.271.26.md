# QA regression prompt — v1.271.26

Swarm release (CAR-294). Story: Greenhouse postings did not give `content_filter` their full job text, there was no `descriptions-omitted` marker, and the scan summary's wording needed correcting. The swarm updated the Greenhouse source, the shared HTML-to-text helper and the board-truncation and scanner modules, and extended the Greenhouse-offices and board-truncation test suites. Users now get content filtering over the whole Greenhouse posting and a scan summary that says plainly when descriptions were left out.
[0m
> build · glm-5.4
[0m

- Gates at ship time: see the CHANGELOG entry for 1.271.26 and the release workflow run.
- Spot check: greenhouse: весь текст вакансии для content_filter, метка descriptions-omitted, офиса; формулировка в сводке (parent #7837, #7051, #6911) behaves as described; no regressions on the touched surfaces.
