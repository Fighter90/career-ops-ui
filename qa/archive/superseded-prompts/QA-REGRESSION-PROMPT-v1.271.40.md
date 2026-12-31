# QA regression prompt — v1.271.40

Swarm release (CAR-298). Story: The sitemap source ignored Crawl-delay directives from robots.txt when pacing fetches. The swarm extended the robots checker and sitemap source to read and apply those directives, with regression tests. Sitemap scans now respect site crawl pacing, reducing the risk of overloading or being blocked by hosts.
[0m
> build · deepseek-v4.1-flash

- Gates at ship time: see the CHANGELOG entry for 1.271.40 and the release workflow run.
- Spot check: sitemap: соблюдение Crawl-delay из robots.txt (parent #7369) behaves as described; no regressions on the touched surfaces.
