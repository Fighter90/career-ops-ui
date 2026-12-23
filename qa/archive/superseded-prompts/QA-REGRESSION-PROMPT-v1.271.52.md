# QA regression prompt — v1.271.52

Swarm release (CAR-429). Story: Some Anthropic models reject the `temperature` parameter outright, and the Settings dropdown still offered model ids that Anthropic had since retired. The change guards the temperature field so it is only sent where the model accepts it, and drops the retired ids from both the client field specs and the server domain map that a drift test keeps in sync. Users now get Anthropic evaluations that run without parameter errors and a model picker that lists only models that still exist.
[0m
> build · deepseek-v4.1-flash

- Gates at ship time: see the CHANGELOG entry for 1.271.52 and the release workflow run.
- Spot check: anthropic: не слать temperature моделям, которые её отклоняют; убрать retired модели (GitHub #702) behaves as described; no regressions on the touched surfaces.
