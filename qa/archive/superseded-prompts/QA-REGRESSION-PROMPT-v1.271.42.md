# QA regression prompt — v1.271.42

Swarm release (CAR-299). Story: The Paylocity source did not pace requests at host level and forgot 429 responses, so a throttled board could be retried too soon during the same scan. The swarm added host-level pacing and 429 memory to the Paylocity source, with test coverage for the new behavior. Scans now back off when Paylocity rate-limits instead of repeatedly hitting it.
[0m
> build · deepseek-v4.1-flash

- Gates at ship time: see the CHANGELOG entry for 1.271.42 and the release workflow run.
- Spot check: paylocity: хост-уровневый темп и запоминание 429 (parent #7735) behaves as described; no regressions on the touched surfaces.
