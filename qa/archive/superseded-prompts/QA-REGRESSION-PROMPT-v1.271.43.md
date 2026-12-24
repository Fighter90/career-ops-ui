# QA regression prompt — v1.271.43

Swarm release (CAR-300). Story: Several job sources and the shared country helper had small correctness gaps. The swarm applied targeted fixes to the affected source modules and their adapter. Users now get more reliable scan results and country labels from those sources.
[0m
> build · deepseek-v4.1-flash

- Gates at ship time: see the CHANGELOG entry for 1.271.43 and the release workflow run.
- Spot check: мелкие фиксы B: oraclecloud #7583, adp-workforcenow #7069/#7032, bamboohr #7629, breezy #7838, cryptocurrencyjobs #6999, dover #7290, _country #7532 behaves as described; no regressions on the touched surfaces.
