# QA regression prompt — v1.271.35

Patch release. Story: the owner asked to remove the Ukrainian language from the whole project. The uk locale is gone from the SPA (switcher, dictionary, help guide, LLM language), the cvstart.org landing (pages, hreflang, sitemap), README/CHANGELOG translations and the wiki. The project now ships 18 locales.

- Gates at ship time: see the CHANGELOG entry for 1.271.35 and the release workflow run.
- Spot check: the language switcher lists 18 languages and no Українська; a stored `uk` choice opens in English; cvstart.org/uk/ is gone and no page links to it; no README links README.uk.md; every other locale still renders.
