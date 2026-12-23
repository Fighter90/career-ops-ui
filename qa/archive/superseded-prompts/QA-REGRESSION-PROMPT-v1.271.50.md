# QA regression prompt — v1.271.50

Swarm release (CAR-307). Story: Taleez boards were not among the scan sources, so postings hosted there never reached the pipeline. The swarm added a Taleez source module and portal adapter, wired it into the registry, regenerated the count gates from the live registry, and covered it with a dedicated test suite plus help and domain-doc updates. Users can now enable Taleez in their scan configuration and see its jobs alongside existing boards.
[0m
> build · deepseek-v4.1-flash

- Gates at ship time: see the CHANGELOG entry for 1.271.50 and the release workflow run.
- Spot check: taleez: NEW scan source (Taleez, parent #7060) behaves as described; no regressions on the touched surfaces.
