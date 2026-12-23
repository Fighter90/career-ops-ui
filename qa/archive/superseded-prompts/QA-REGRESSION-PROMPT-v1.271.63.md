# QA regression prompt — v1.271.63

Swarm release (CAR-369). Story: The `#/stats` detail table read a tracker score as a whole number whenever it used a comma decimal, so a stored «4,2/5» was shown and compared as 4. The change together with new tests makes the stats detail path and score-tone parse both dot and comma decimals consistently. Users now see the real fractional score in the detail table instead of a silently rounded-down value.

- Gates at ship time: see the CHANGELOG entry for 1.271.63 and the release workflow run.
- Spot check: Parse comma-decimal scores in stats detail table behaves as described; no regressions on the touched surfaces.
