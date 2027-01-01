# QA regression prompt — v1.271.96

Swarm release (CAR-393). Story: The FAQ block on the site had a left-aligned heading and answers long enough to make the page slow to scan. The swarm centered the heading in the FAQ component, tightened the answer text across the 18 locale dictionaries, and added a test guarding the compact FAQ layout. Visitors now get a centered heading and shorter answers in their own language.

- Gates at ship time: see the CHANGELOG entry for 1.271.96 and the release workflow run.
- Spot check: Center the FAQ heading and shorten FAQ answers behaves as described; no regressions on the touched surfaces.
