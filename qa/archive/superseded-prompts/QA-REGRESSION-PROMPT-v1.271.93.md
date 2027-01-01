# QA regression prompt — v1.271.93

Swarm release (CAR-337). Story: Boards that rate-limited scans were silently treated as empty, hiding gaps in coverage. The swarm added per-host pacing, deferred board retries, and explicit unread-board reporting across the scanner and transport. Scans now recover more boards automatically and clearly flag any board that still could not be read.

- Gates at ship time: see the CHANGELOG entry for 1.271.93 and the release workflow run.
- Spot check: Retry rate-limited boards and report unread boards behaves as described; no regressions on the touched surfaces.
