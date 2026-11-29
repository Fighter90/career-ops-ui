# QA regression prompt — v1.271.19

Swarm release (CAR-284). Story: CAR-284 was about workplace type (`workplaceType`) and salary on five scan boards — Lever, LandingJobs, RemoteOK, Remote.com and Recruitee — where the reading of those fields needed correcting. The swarm updated each of the five source parsers and extended its test file, with no adapter, registry or UI change. Jobs from these boards now reach scan results with a more dependable remote, hybrid or on-site status and salary.

- Gates at ship time: see the CHANGELOG entry for 1.271.19 and the release workflow run.
- Spot check: lever, landingjobs, remoteok, remote-com, recruitee: workplaceType и зарплата (#7008, #7765, #7202, #7660, #7605, #7495) (#662)
 behaves as described; no regressions on the touched surfaces.
