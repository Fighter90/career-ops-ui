# QA regression prompt — v1.271.82

Swarm release (CAR-425). Story: There was no worked-out path for importing vacancies from spreadsheets and other trackers without losing existing application history. The swarm added a design document for an import wizard that sets out how that history is carried across. Users get a documented design to build the importer from; no importer code ships in this change.

- Gates at ship time: see the CHANGELOG entry for 1.271.82 and the release workflow run.
- Spot check: Document vacancy import wizard design behaves as described; no regressions on the touched surfaces.
