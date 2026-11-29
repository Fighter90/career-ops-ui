# QA regression prompt — v1.271.17

Swarm release (CAR-281). Story: SmartRecruiters boards stopped their page walk after 100 pages, so unusually large tenants could be silently truncated before the board ended. The swarm ported parent #7346, raising the cap to 300 pages and extending the SmartRecruiters test suite to pin the new limit. Users now get fuller scans of big SmartRecruiters boards instead of an early, silent cutoff.
[0m
> build · z-ai/glm-5.3-flash

- Gates at ship time: see the CHANGELOG entry for 1.271.17 and the release workflow run.
- Spot check: smartrecruiters: предел страниц 100 → 300 (parent #7346) behaves as described; no regressions on the touched surfaces.
