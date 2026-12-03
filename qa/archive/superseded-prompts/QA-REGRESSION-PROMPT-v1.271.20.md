# QA regression prompt — v1.271.20

Swarm release (CAR-285). Story: Stripping markup from long job descriptions used to rescan the string in a loop, so one oversized posting could burn CPU and stall the pipeline routes. The swarm added linear strip helpers in `html-to-text.mjs` and pointed `auto-pipeline`, `pipeline`, `cv-voice` and `jd-parse` at them, backed by new tests for the linear path. Users now get the same cleaned text, just fast and predictable even on very long inputs.
[0m
> build · deepseek/deepseek-v4.1-flash-1017

- Gates at ship time: see the CHANGELOG entry for 1.271.20 and the release workflow run.
- Spot check: html-to-text: линейные хелперы + DoS-фикс квадратичного strip в routes/auto-pipeline и routes/pipeline (parent #7384, #7385, #7289, #7386) behaves as described; no regressions on the touched surfaces.
