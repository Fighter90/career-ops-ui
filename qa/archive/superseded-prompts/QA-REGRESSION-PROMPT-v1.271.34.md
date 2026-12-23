# QA regression prompt — v1.271.34

Patch release. Story: Remote QA run 47523493499 failed because the production viewer ran out of V8 heap while #/scan and #/map re-parsed data/last-scan.json on every /api/scan-results call; the served snapshot is now parsed once per change of last-scan.json/profile.yml. Also: CodeQL #829/#830 (swarm cycle log) and the video overview on the site and in the READMEs.

- Gates at ship time: see the CHANGELOG entry for 1.271.34 and the release workflow run.
- Spot check: #/scan and #/map load repeatedly without a 502; /api/scan-results answers identically across reloads and changes after a new scan; cvstart.org /ru/ opens the Russian video, / the English one.
