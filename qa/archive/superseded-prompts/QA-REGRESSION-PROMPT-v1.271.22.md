# QA regression prompt — v1.271.22

Swarm release (CAR-289). Story: The repost detector could split clusters across the lookback-window boundary and treated aggregator-board listings like any other source, surfacing false repost alerts. The swarm added a minSpan gate between listings, made clustering skip aggregator sources, and locked the behaviour with new tests. Users now see repost warnings only for genuine re-listings.
[0m
> build · glm-5.3-flash

- Gates at ship time: see the CHANGELOG entry for 1.271.22 and the release workflow run.
- Spot check: detect-reposts: minSpan и пропуск агрегаторов (преддиапазонный дрейф P-R1) behaves as described; no regressions on the touched surfaces.
