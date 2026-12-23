# QA regression prompt — v1.271.51

Swarm release (CAR-308). Story: InHire-hosted career sites were invisible to scans because no source or adapter recognized them. The swarm added the InHire fetch module and its portal adapter, registered it in the adapter registry, and synced the scan-dropdown fallback, cvstart.org sources list, help bundles and DOMAIN/CONTEXT counts, backed by a dedicated CI-isolated test suite. Users can now scan boards hosted on InHire alongside every existing source.
[0m
> build · deepseek-v4.1-flash

- Gates at ship time: see the CHANGELOG entry for 1.271.51 and the release workflow run.
- Spot check: inhire: NEW scan source (InHire, parent #7276) behaves as described; no regressions on the touched surfaces.
