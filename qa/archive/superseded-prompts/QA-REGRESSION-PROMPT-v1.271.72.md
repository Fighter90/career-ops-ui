# QA regression prompt — v1.271.72

Swarm release (CAR-331). Story: Greenhouse board-list requests that hit a rate limit used to fail that employer's scan instead of trying again. The swarm added rate-limit retry with backoff to the shared http-json transport and wired the Greenhouse source to use it for board-list calls. Scans now hold onto Greenhouse postings through transient 429 responses instead of losing the whole board.

- Gates at ship time: see the CHANGELOG entry for 1.271.72 and the release workflow run.
- Spot check: Retry Greenhouse board-list rate limits behaves as described; no regressions on the touched surfaces.
