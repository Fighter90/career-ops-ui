# QA regression prompt — v1.271.79

Swarm release (CAR-321). Story: Several scan sources discarded jobs already fetched when a later results page failed, so a partly reachable board could look empty. This wave updates partial-page handling across the ten listed sources, with matching tests. Users now keep jobs from pages that loaded even when a later page errors.

- Gates at ship time: see the CHANGELOG entry for 1.271.79 and the release workflow run.
- Spot check: Keep fetched jobs when a later scan page fails behaves as described; no regressions on the touched surfaces.
