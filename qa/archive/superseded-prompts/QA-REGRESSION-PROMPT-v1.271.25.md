# QA regression prompt — v1.271.25

Swarm release (CAR-293). Story: Rippling roles advertised across several offices were split into separate scan rows with city-only locations. The swarm folded multi-location entries into a single row per posting and added the country to the location string. Now one row appears per multi-site role, with a full country-bearing location.
[0m
> build · glm-5.3-flash

- Gates at ship time: see the CHANGELOG entry for 1.271.25 and the release workflow run.
- Spot check: rippling: свёртка многолокационных строк, страна в location (parent #7478) behaves as described; no regressions on the touched surfaces.
