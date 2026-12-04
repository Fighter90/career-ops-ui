# QA regression prompt — v1.271.21

Swarm release (CAR-286). Story: The scanner transport had three blind spots: cached board responses could collide across tenants when request headers differed, IPv6 transition forms could smuggle private addresses past the SSRF guard, and Cloudflare challenge pages were parsed as if they were job listings. The swarm closed each gap test-first — header-aware cache keys, full IPv6 transition-form coverage in the private-range guard, and loud refusal of challenge pages. Scans now return real board data or a clear failure instead of silently wrong, empty, or bypassed results.
[0m
> build · glm-5.3-flash

- Gates at ship time: see the CHANGELOG entry for 1.271.21 and the release workflow run.
- Spot check: транспорт: ключ кэша по всем заголовкам #7215, IPv6-переходные формы #7367, Cloudflare-challenge #7195/#7368 behaves as described; no regressions on the touched surfaces.
