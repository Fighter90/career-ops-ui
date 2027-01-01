# QA regression prompt — v1.271.92

Swarm release (CAR-334). Story: Salary strings in job postings were parsed too narrowly, so currencies, units, pay periods and range wording could be missed or misread. The parser in `server/lib/sources/_salary-text.mjs` was extended, with matching coverage in `tests/sources-salary-text.test.mjs`. Users now get correct salary readings from the same postings without any change to scanning or filters.

- Gates at ship time: see the CHANGELOG entry for 1.271.92 and the release workflow run.
- Spot check: Read currencies, units, periods and ranges in salary text behaves as described; no regressions on the touched surfaces.
