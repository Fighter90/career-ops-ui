# QA regression prompt — v1.271.39

Swarm release (CAR-296). Story: Themuse relied on a closed JSON API, and Cloudflare-blocked responses appeared as generic failures. The swarm moved the Themuse reader to `/search` and made Cloudflare challenges explicit in the HTTP layer. Users now get Themuse scan results again, with blocked requests clearly identified.
[0m
> build · deepseek-v4.1-flash

- Gates at ship time: see the CHANGELOG entry for 1.271.39 and the release workflow run.
- Spot check: themuse: ридер /search вместо закрытого JSON API, именованный Cloudflare-challenge (parent #6887, #7011, #7149, #7384) behaves as described; no regressions on the touched surfaces.
