# QA regression prompt — v1.271.76

Swarm release (CAR-325). Story: Descriptions from this batch of sources were cleaned with a pattern whose cost grew quadratically on long text, so large boards could stall a scan. The swarm applied the linear stripping path to each h–p source plus jd-years and pinned the behaviour with per-source tests. Users now get the same cleaned descriptions without the text-processing blow-up.

- Gates at ship time: see the CHANGELOG entry for 1.271.76 and the release workflow run.
- Spot check: Strip source text in linear time for the h–p batch behaves as described; no regressions on the touched surfaces.
