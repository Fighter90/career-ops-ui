# Registro de cambios

> **Nota i18n** — desde v1.12.0 en adelante las entradas están localizadas en cada idioma. Las entradas anteriores (v1.11.x, v1.10.x) permanecen en ruso por convención del proyecto; el contenido normativo inglés está en [🇬🇧 CHANGELOG.md](CHANGELOG.md).
> **Nota de traducción (v1.22.0)** — este archivo está ahora íntegramente traducido al español técnico. Se han retirado los avisos provisionales "ver CHANGELOG.md en inglés" que aparecían en las entradas v1.13.0 a v1.21.0.
> ⏳ **Nota de cobertura** — este archivo incluye ahora el historial completo; las entradas anteriores a la v1.12.0 aparecen en el original inglés a la espera de traducción.
> _Las entradas a partir de [1.271.3] están pendientes de traducción — el original en inglés aparece abajo._

## [1.271.96] — 2027-01-01

### Corregido
- **Fixed** the site FAQ: its heading is now centered and the answers are shorter across all 18 locale files, making the FAQ quicker to scan.

### Notas
- Deliberately NOT changed: the FAQ questions themselves and the overall FAQ structure stay as they were.


## [1.271.95] — 2027-01-01

### Corregido
- **Added** a «before and after» story block on the cvstart.org landing that tells the job seeker's story instead of listing features, localized for every site locale and linked from the landing and help docs.

### Notas
- Deliberately NOT changed: the existing landing feature cards and section order stay as they are — the new story block is additive, not a page rewrite.


## [1.271.94] — 2027-01-01

### Corregido
- **Fix** NAT64 well-known prefix is now classified by its embedded IPv4 address, like the parent, so private and loopback targets hidden in NAT64 forms are rejected by the SSRF guard.

### Notas
- Deliberately NOT changed: other IPv6 transition prefixes and the rest of the address-guard logic; only NAT64 well-known prefix handling was aligned.


## [1.271.93] — 2027-01-01

### Corregido
- **Fixed** scan now retries rate-limited boards with per-host pacing and deferred retry, and reports boards it could not read instead of treating them as empty.

### Notas
- Deliberately NOT changed: retry stays bounded; a board that keeps failing is still reported as unread rather than retried indefinitely.


## [1.271.92] — 2027-01-01

### Corregido
- **Fixed**: salary-text now recognises currencies, units, pay periods and range words, so salary figures in job postings parse reliably instead of being misread.

### Notas
- Deliberately NOT changed: downstream scanning and filters — only the salary-text parser and its tests were extended.


## [1.271.91] — 2026-12-31

### Añadido
- **Evaluar: Solo guardar** (#762, contribución de [@codeser](https://github.com/codeser)) — la página Evaluar puede guardar una descripción de puesto en `jds/` sin ejecutar una evaluación. Un nuevo botón **Solo guardar** con un campo opcional de nombre de archivo hace POST a `/api/jds`; si el archivo ya existe, pregunta antes de reemplazarlo. Nuevas cadenas `eval.saveOnly` / `eval.saveName` / `eval.replaceJd` / `eval.savedAs` en las 18 locales de la interfaz. Cierra #751.
- **Presupuesto de puntuación configurable** (#761, contribución de [@codeser](https://github.com/codeser)) — `EVAL_SCORE_MAX_TOKENS` fija el presupuesto de salida del paso de puntuación de la evaluación en dos pasos (por defecto 2000, limitado al rango 256–32768 de los proveedores). Cierra #728.
- **The Jobs API (`thejobsapi`) — una NUEVA fuente de escaneo** (#763, contribución de [@codeser](https://github.com/codeser)) — un feed estadounidense compartido opcional de hasta cinco páginas × 100 vacantes, sin credenciales. Pin de host a `https://api.thejobsapi.com/v1/demo/jobs` (`redirect: 'error'`), descarta anuncios caducados y enlaces no seguros, y aporta tipo de lugar de trabajo, etiqueta salarial y snippet. Registro **159 = 154 EN + 5 RU · 154 adaptadores**.
- **IT-jobbank (`itjobbank`) — una NUEVA fuente de escaneo** (#772) — el tablón de carreras danés IT-jobbank (it-jobbank.dk), leído a través del gemelo RSS de una URL de búsqueda (`/jobsoegning.rss`, recorrido `page=N`, `max_pages` por defecto 20 / máximo 250); `careers_url` se autodetecta en el host fijado, `provider: itjobbank` lo selecciona de forma explícita.
- **Documento de canales de empleo de Telegram** (#769) — `docs/telegram-channels.md`: una lista verificada de canales de empleo de Telegram que publican vistas previas públicas `t.me/s/` (adición solo de configuración — sin cambios en el código del escáner).
- **Estados Timeout y Offline del tracker** (#770) — dos nuevos estados canónicos del tracker traídos del padre: **Timeout** (sin respuesta durante más de 6 meses tras aplicar; alias `timed_out`, `no_response`, `no reply`, además de variantes multilingües) y **Offline** (la oferta quedó offline o cerrada tras aplicar; alias `closed`, `expired`, `posting_closed`, además de variantes multilingües), ambos en el grupo `rejected`, seleccionables en el selector inline de estado (no son destinos de arrastre en el kanban); etiquetas en los 18 idiomas de la interfaz.

### Corregido
- **Notación salarial india y sufijos anuales** (#733) — `_salary-text.mjs` lee la agrupación india 3-2-2 (`12,00,000`), acepta «a year» / «p.a.» como sufijos anuales, pone en lista blanca los códigos de moneda ISO-4217 para que `12 LPA` / `8-12 CTC` se rechacen en lugar de leerse como un importe de moneda falso, y maneja periodos semanales/diarios (también en `zoho-recruit`).
- **Fallos de páginas posteriores de thejobsapi** (#767) — una página fallida después de la primera conserva los parciales ya obtenidos en lugar de descartar el tablero; los conteos de `CONTEXT.md` sincronizados a 159 / 154.
- **Ola de liveness (paridad con el padre)** (#771) — `liveness-core.mjs` / `liveness-api.mjs` incorporan el endurecimiento de avisos de cierre del padre: reglas de sujeto y guardas de cierre, detección de prórroga de plazo («closed from 1 January» → «cerrado desde el 1 de enero»), manejo de la frase «filled with», prosa «no longer», verbos de cierre en francés, avisos de cierre del gobierno del Reino Unido, i18n de avisos de cierre, manejo de caídas de Workday, manejo de redirecciones de GitHub `?jid=` (cerrado / otro tablón) y un lector de URL de publicaciones de Telegram (`telegram-url.mjs`).
- **Dependencias** — `js-yaml` actualizado 4.3.2 → 4.3.3 (#765); el sitio cvstart.org sobrescribe `domutils` (^4.1.2) y `css-what` (^8.1.0) a versiones parcheadas (#766).
- **Guard de pruebas tras #761** (#768) — el guard estático de fuente de CAR-229 acepta el nuevo helper `scoringMaxTokens()` y el valor por defecto `: 2000;`.

### Notas
- Deliberadamente NO cambiado: el presupuesto de puntuación por defecto sigue en 2000 tokens cuando `EVAL_SCORE_MAX_TOKENS` no está definido; las etiquetas `LPA`/`CTC` se rechazan en lugar de adivinarse; `thejobsapi` es opt-in explícito (`provider: thejobsapi`, sin auto-reclamación de tableros de empresa).

## [1.271.90] — 2026-12-31

### Corregido
- **Added** a design doc plus clickable mockup for a cvstart.org Cloud waitlist, so demand for the hosted version can be measured before any build starts.

### Notas
- Deliberately NOT changed: no live landing page, backend, database or email capture was shipped — this is design and mockup only.


## [1.271.89] — 2026-12-30

### Corregido
- **Added** a design spec for the landing first screen that leads with the job seeker's outcome and pain rather than the technology, giving the implementation a concrete reference.

### Notas
- Deliberately NOT changed: no landing page code, copy, translations, or layout — this release adds the design document only.


## [1.271.88] — 2026-12-30

### Corregido
- **Added** a design and HTML mockup for the three main screens — onboarding profile → vacancies → applications — plus cross-linking for the remaining 40 pages, and refined the connect-AI wizard design.

### Notas
- Deliberately NOT changed: no production UI, routes, or onboarding flow were implemented — this change is design documentation and a mockup only.


## [1.271.87] — 2026-12-30

### Corregido
- **Added** design package for the "Connect AI" wizard: an HTML mockup and a design document covering a two-minute guided flow for obtaining and connecting an AI API key.

### Notas
- Deliberately NOT changed: no runtime code, SPA views, routes, or onboarding flow were modified — this change is design artifacts only.


## [1.271.86] — 2026-12-30

### Corregido
- **Added** a CVStart name check covering trademark, domains, and naming risk, plus a disclaimer in NOTICE and README so the current name is used with clear caveats before any rename.

### Notas
- Deliberately NOT changed: the product name and branding; no rename or domain migration was made, only the assessment and disclaimer.


## [1.271.85] — 2026-12-30

### Corregido
- **Added** a design for a «live vacancy» badge and ghost-job risk signal in the job card and list, so stale postings can be flagged before a candidate applies.

### Notas
- Deliberately NOT changed: no card or list UI, scanner check, filter or API was touched — this release ships only the design document, with implementation left to a follow-up.


## [1.271.84] — 2026-12-30

### Corregido
- **Fix** the no-blanket-version-sweep workflow grader so it recognises 5-digit test counts, stopping false failures from release-blocking the workflow evals.

### Notas
- **Deliberately NOT changed:** the grader's existing rules for shorter test counts and its pass/fail thresholds.


## [1.271.83] — 2026-12-29

### Corregido
- **Docs** Added a 404-line design document for CVStart comparison pages against Teal, Huntr, Simplify and career-ops, targeting both search and Product Hunt.

### Notas
- Deliberately NOT changed: no comparison pages, routes or site code were implemented — only the design document landed.


## [1.271.82] — 2026-12-29

### Corregido
- **Added** a design document for a vacancy import wizard that brings jobs in from spreadsheets and other trackers without losing existing application history.

### Notas
- Deliberately NOT changed: no importer UI, API, or migration code was implemented — only the design document was added.


## [1.271.81] — 2026-12-29

### Corregido
- **Fix** — the scan SSE stream now sends periodic heartbeats, keeping dry-run scans from aborting with "ATS — connection lost" and addressing the concurrent 502s on /api/scan-results and /api/logo.

### Notas
- Deliberately NOT changed: scanner fetch logic or the `/api/scan-results` and `/api/logo` route handlers; only the scan SSE stream and its tests were touched.


## [1.271.80] — 2026-12-24

### Corregido
- **Added** Wellfound as a new scan source, with source module, adapter, registry entry, updated source counts, localized help docs, and tests so users can scan Wellfound listings alongside existing boards.

### Notas
- Deliberately NOT changed: existing scan sources, their adapters and configurations were not modified.


## [1.271.79] — 2026-12-24

### Corregido
- **Fix** partial page reads in the listed scan sources (gupy, himalayas, hirehive, ibm, jobbankca, kalibrr, magneto, meituan, mokahr, mycareersfuture) so later-page failures keep already-fetched jobs instead of dropping the board.

### Notas
- Deliberately NOT changed: the other scan sources and shared scanner infrastructure; this wave only fixes partial-read handling in the listed sources.


## [1.271.78] — 2026-12-24

### Corregido
- **Added** Kariyer.net as a new scan source with its adapter, registry wiring, and localized docs, so Turkish job seekers can scan that board alongside existing sources.

### Notas
- Deliberately NOT changed: existing scan sources, adapters, and scan filters remain untouched.


## [1.271.77] — 2026-12-24

### Corregido
- **Fix** — Strip Linear issue tags from titles in the agenticjobs, applitrack, beesite, builtin, careerviet, csod, dassault, deutschebahn, factorial, gem and hackernews sources, keeping titles clean and filters accurate.

### Notas
- Deliberately NOT changed: source registries, adapter routing and parent career-ops files — only the eleven sources and their tests were touched.


## [1.271.76] — 2026-12-24

### Corregido
- **Fix** linear-time text stripping applied to the h–p source batch (habr, hh, hecklerkoch, itviec, jobbankca, neogov, occ, oraclecloud, peoplesoft, personio, phenom) and jd-years, avoiding quadratic regex cost on long descriptions.

### Notas
- Deliberately NOT changed: the a–g and q–z source batches, which keep their current stripping until their own wave.


## [1.271.75] — 2026-12-24

### Corregido
- **Fix** quadratic HTML-to-text stripping in the shared helpers and route sanitizers, and guard the r–z scan sources (remotli, rheinmetall, rss, senjob, successfactors, telegram, rexx, tkms) plus CV-studio routes against the same DoS class.

### Notas
- Deliberately NOT changed: scanner transport policy and adapter endpoints — this wave only hardens HTML-strip helpers and per-source parsing, not fetch behavior.


## [1.271.74] — 2026-12-24

### Corregido
- **Added** listingIdentity to the Recruitee, Rippling and Workday scan sources, matching the parent, so multi-location postings fold by their listing identity instead of surfacing as separate rows.

### Notas
- Deliberately NOT changed: the other scan sources, the source registry and the shared count-gate files — listing identity was wired only into these three adapters.


## [1.271.73] — 2026-12-24

### Corregido
- **Fixed** liveness classification so the itjobs closed-ad banner is no longer reported as expired, preventing live postings from being wrongly marked expired during checks.

### Notas
- Deliberately NOT changed: itjobs scanning, source parsing, and liveness rules for other job boards.


## [1.271.72] — 2026-12-24

### Corregido
- **Fix** Greenhouse board-list scans now retry on rate limits instead of aborting, so transient 429 responses no longer drop whole employer boards; consistent backoff is handled in the shared http-json layer.

### Notas
- Deliberately NOT changed: retry policy for other scan sources and the Greenhouse detail-fetch path stay as they are.


## [1.271.71] — 2026-12-24

### Corregido
- **Fix**: the dedup key now collapses apply-form, iframe and click-id spellings of the same posting into one canonical URL key, server and client alike, so duplicates no longer slip through.

### Notas
- Deliberately NOT changed: distinct roles or separate postings that legitimately share a board path are still kept as different keys; only same-posting URL spellings are folded.


## [1.271.70] — 2026-12-24

### Corregido
- **Added** the Talents Connect JobShop scan source with its portal adapter, registry and count-gate updates, dropdown fallback entry, localized help notices, and a dedicated test suite.

### Notas
- Deliberately NOT changed: existing source adapters, scan scheduling, filters, or runtime dependencies — the new board plugs into the current registry as its own source.


## [1.271.69] — 2026-12-24

### Corregido
- **Fix** — appending a URL to a `pipeline.md` that already uses CRLF line endings now writes the new entry with CRLF too, so the file stays consistent instead of getting mixed endings or a malformed line.

### Notas
- Deliberately NOT changed: the existing line endings of the rest of `pipeline.md` are left untouched — only newly appended entries adopt the file's CRLF convention, and files that use LF keep writing LF.


## [1.271.68] — 2026-12-23

### Corregido
- **Fix** SolidJobs scanning now walks every page of the offers API instead of stopping at the first 500 results, so older and lower-ranked listings are no longer silently dropped.

### Notas
- Deliberately NOT changed: the SolidJobs API endpoint, request shape and result filtering; only pagination past the first 500 results was added.


## [1.271.67] — 2026-12-23

### Corregido
- **Fix** landingjobs scanning now walks every page of the feed instead of stopping at the first 50 postings, so users see the full set of open roles.

### Notas
- Deliberately NOT changed: the adapter's host pinning, filtering, and job-row schema; only the pagination walk was reworked.


## [1.271.66] — 2026-12-23

### Corregido
- **Fix** joinup now reads the working `/browse/jobs` listing instead of the dead `/jobs` endpoint, so its board listings resolve again instead of returning 404 and empty results.

### Notas
- Deliberately NOT changed: other scan sources, the adapter registry, and the scan-result filtering pipeline — only the joinup request path and its parser were touched.


## [1.271.65] — 2026-12-23

### Corregido
- **Added** VeloraHR as a new scan source with its portal adapter, registry and fallback wiring, localized help/docs, trust-validator integration, and tests, so users can scan and discover VeloraHR jobs alongside existing boards.

### Notas
- Deliberately NOT changed: existing scan sources and unrelated adapter contracts; this change adds only VeloraHR plus its shared registry, documentation, trust, and test wiring.


## [1.271.64] — 2026-12-23

### Corregido
- **Fix** the CV Studio add-entry fetch-strip, which remained quadratic after CAR-285 missed this route, so processing no longer scales quadratically with input size.

### Notas
- Deliberately NOT changed: other CV Studio routes outside the add-entry path.


## [1.271.63] — 2026-12-23

### Corregido
- **Fix** stats detail table now parses comma-decimal tracker scores like «4,2/5» correctly instead of truncating them to 4, matching dot-separated scores.

### Notas
- Deliberately NOT changed: score-tone thresholds, colour bands, and how scores are stored or formatted elsewhere in the app.


## [1.271.62] — 2026-12-23

### Corregido
- **Fix**: salary-text parser now splits glued dollar prefixes and maps NT$ to TWD, matching parent #8313 so scanned salaries parse and convert consistently.

### Notas
- Deliberately NOT changed: scanner transports, adapters, and registry counts — the salary-text helper is the only surface touched.


## [1.271.61] — 2026-12-23

### Corregido
- **Fixed** the swarm now refuses to run gates on a dirty tree, so tests, the reviewer diff, and the push all see the same committed tree.

### Notas
- Deliberately NOT changed: the gate commands themselves and the reviewer criteria; only the clean-tree precondition before them is enforced.


## [1.271.60] — 2026-12-23

### Corregido
- **Added** new Kula scan source: auto-discovered source, host-pinned adapter, registry entry, and tests bring the source count in sync across the app, help docs, and site.

### Notas
- Deliberately NOT changed: existing scan-source counts and behaviour of all other adapters; Kula is additive only and no unrelated sources were touched.


## [1.271.59] — 2026-12-23

### Corregido
- **Added** a new Jobindex scan source with portal adapter, registry wiring, updated source lists/help in all locales, and dedicated tests.

### Notas
- Deliberately NOT changed: existing scan sources and their adapters, plus parent project files outside web-ui.


## [1.271.58] — 2026-12-23

### Corregido
- **Added** Viterbit scan source (parent #7335), registered for the EN portal walk, count gates regenerated and help mirrors updated so scans now discover Viterbit boards.

### Notas
- Deliberately NOT changed: the Telegram sources, liveness tiers, and #/scan results layout beyond the registry count update.


## [1.271.57] — 2026-12-23

### Corregido
- **Added** Bizneo HR as a new scan source with a host-pinned adapter, registry entry, localized help updates and source tests, so users can scan Bizneo-hosted job boards.

### Notas
- Deliberately NOT changed: existing scanner behavior and other job-board adapters; this change only adds Bizneo support.


## [1.271.56] — 2026-12-23

### Corregido
- **Added** CareerPuck as a new scan source: a dedicated source module and portal adapter fetch its postings, registry gates and docs/help are updated, so scanned results now cover CareerPuck boards.

### Notas
- Deliberately NOT changed: existing scan sources and their request/parsing logic; this change only adds CareerPuck coverage plus the matching docs and count gates.


## [1.271.55] — 2026-12-23

### Corregido
- **Added** the Paycom scan source, with its adapter, trust-validator entry, and source-list wiring, so scans can now pick up Paycom job postings from tracked companies.

### Notas
- Deliberately NOT changed: existing scan sources, adapter detection rules, and trust scoring for other boards remain untouched; the new source covers Paycom only.


## [1.271.54] — 2026-12-23

### Corregido
- **Added** Goldman Sachs as a scan source with a dedicated adapter, registry wiring, tests, and help/docs updates so users can scan its careers board.

### Notas
- Deliberately NOT changed: other employers' scan sources or parent career-ops behavior; this change only adds the Goldman Sachs source.


## [1.271.53] — 2026-12-23

### Corregido
- **Added** a new ITJobs scan source (ITJobs career boards) with its registry entry, scan fallback list, site sources facts, help docs, and dedicated tests, so scans now cover ITJobs postings that were previously out of reach.

### Notas
- Deliberately NOT changed: existing sources, their adapters, and scan filter behaviour; no existing provider logic was touched.


## [1.271.52] — 2026-12-23

### Corregido
- **Fix** Anthropic requests no longer send `temperature` to models that reject it, and retired model ids are removed from the Settings model lists and their drift-gated domain map, so evaluations stop failing on parameter errors.

### Notas
- Deliberately NOT changed: the provider cascade, pricing/usage accounting, and other providers' request parameters — only Anthropic request construction and the offered Anthropic model ids were adjusted.


## [1.271.51] — 2026-12-23

### Corregido
- **Added** the InHire job-board source — new fetch module plus portal adapter, wired into the registry, scan-dropdown fallback, cvstart.org sources list and help ×18 counts, so InHire-hosted boards now appear in scans.

### Notas
- Deliberately NOT changed: existing sources, adapters and scan filtering — no other board's detection or endpoint was touched; the change only adds InHire and raises the documented registry counts.


## [1.271.50] — 2026-12-23

### Corregido
- **Added** the Taleez scan source (parent #7060): source module, portal adapter, and dedicated test suite, plus regenerated count gates, help bundles ×18, and DOMAIN/CONTEXT docs to cover the new board.

### Notas
- Deliberately NOT changed: no existing sources, adapters, or scanner behaviour were altered; only the registry, count gates, and docs were extended for the new board.


## [1.271.49] — 2026-12-23

### Corregido
- **Added** Bolt as a new scan source, with a dedicated source module and portal adapter so Bolt job postings appear alongside other boards; registry, source dropdown, docs, site listings, and tests now cover it.

### Notas
- Deliberately NOT changed: no existing scan sources or portal matching rules were altered; this release only adds Bolt and its supporting wiring.


## [1.271.48] — 2026-12-23

### Corregido
- **Added** a new zero-auth `successfactors-classic` scan source for SAP SuccessFactors classic career sites (parent #7341), wiring its registry entry, adapter, host-pinned parsing and tests so those boards now return jobs.

### Notas
- Deliberately NOT changed: the existing `successfactors` source and its host guards — the classic career site ships as its own separate, opt-in source entry.


## [1.271.47] — 2026-12-23

### Corregido
- **Fix** eightfold: tenants are now scanned sequentially, and boards cut off by the page limit are labelled as page-capped so truncated results are visible instead of silent.

### Notas
- Deliberately NOT changed: the shared scan page-cap configuration or any other source scanner — only eightfold's tenant walk and its page-cap labelling.


## [1.271.46] — 2026-12-23

### Corregido
- **Added** support for the four-board GermanTechJobs family in the source and adapter, with expanded tests covering the new board variants.

### Notas
- Deliberately NOT changed: other job-board adapters and the shared registry wiring were left untouched; only GermanTechJobs handling was extended.


## [1.271.45] — 2026-12-23

### Corregido
- **Added** consider source labels, workplace detection from two flags, annualized salary, and opt-in posted_since filtering, so Consider postings carry richer metadata and can be limited by posting date.

### Notas
- Deliberately NOT changed: no default posting-age cutoff; posted_since remains opt-in, so existing scans keep their current results unless the setting is enabled.


## [1.271.44] — 2026-12-23

### Corregido
- **Added** page-cap labeling, `workplace_type`, annual salary ranges, opt-in filters, and details handling to the a16z-speedrun-talent source (parent #7133, #7661, #7699), improving listing accuracy and filtering.

### Notas
- Deliberately NOT changed: other scan sources and their adapters; this change is scoped to a16z-speedrun-talent only.


## [1.271.43] — 2026-12-23

### Corregido
- **Fix** small scanner defects in oraclecloud, adp-workforcenow, bamboohr, breezy, cryptocurrencyjobs and dover, plus shared country-alias handling, keeping source results and country labels more reliable.

### Notas
- Deliberately NOT changed: no new sources, registry wiring or broad scanner redesign.


## [1.271.42] — 2026-12-23

### Corregido
- **Fix** Paylocity scans now pace requests per host and remember 429 responses, so rate-limited boards back off instead of burning the sweep.

### Notas
- Deliberately NOT changed: other board sources keep their existing pacing and 429 handling; only Paylocity gains the host-level memory.


## [1.271.41] — 2026-12-23

### Corregido
- **Fix** Avature scanning now follows the JobOpenings path and parses div-based listings, capturing locations, IDs, listing pages, duplicates, and labels so more Avature-hosted roles are found accurately.

### Notas
- Deliberately NOT changed: no new scan source was added, and other job-board adapters were left untouched.


## [1.271.40] — 2026-12-23

### Corregido
- **Fix**: Updated the sitemap source and robots checker to honor Crawl-delay directives from robots.txt, so fetches are paced according to each site's policy.

### Notas
- Deliberately NOT changed: request pacing for other scan sources; only the robots checker and sitemap source were touched.


## [1.271.39] — 2026-12-22

### Corregido
- **Fix**: Themuse reads `/search` instead of the closed JSON API, and Cloudflare challenges are named, keeping scans working and blocked requests diagnosable.

### Notas
- Deliberately NOT changed: other job-board sources and their readers; this work is scoped to Themuse and the HTTP error naming it relies on.


## [1.271.38] — 2026-12-22

### Corregido
- **Added** parallel task preparation in the swarm pipeline while serializing the release tail, so independent tasks no longer wait on each other for prep and releases still happen one at a time.

### Notas
- Deliberately NOT changed: the serialized release tail itself — releases remain one at a time, and only task preparation now runs in parallel.


## [1.271.37] — 2026-12-12

### Corregido
CAR-365: docs — домен-словарь агентов (docs/DOMAIN.md), общий язык исполнителя и ревьюера; CAR-295: google — «новизна» по ссылкам, формы href, URL без slug, непарсимые страницы, opt-in full_board; CAR-367: swarm — плановое обслуживание агентской обвязки + watchdog квоты
- Deploy to resumecraft.ru is not performed by the locked Actions — it goes over ssh (careerops_ci) from the coordinators machine; no port/provider changes and no data migrations in this release.

### Notas
PRs #691/#692/#693 squash-merged (owner-authorized admin merges under the LOCAL-GATE: Actions billing-locked). Release cut locally by the coordinator; prod deploy goes over ssh (careerops_ci) instead of the locked deploy.yml.




## [1.271.36] — 2026-12-07

### Corregido
- **Tracker — lista ★ de interesantes** (gracias @goldbillka, #689): una estrella en cada fila de `#/tracker` marca una vacante como interesante, y el filtro «★ Solo interesantes» muestra solo las filas marcadas en todas las páginas (también en modo Embudo). Las marcas se guardan en `data/tracker-interesting.json` vía `GET/POST /api/tracker/interesting` (con límite de frecuencia, bloqueo de archivo + escritura atómica); `applications.md` nunca se reescribe.
- **Sitio**: el bloque de colaboradores de cvstart.org ya no muestra la identidad de commits del asistente de IA.

### Notas
- Deliberadamente NO cambiado: las marcas usan el # de fila del tracker, así que renumerar filas a mano puede mover una estrella; el botón de estrella solo existe en el modo Tabla.


## [1.271.35] — 2026-12-07

### Corregido
- **Eliminado**: el idioma ucraniano (uk) se ha quitado de todo el proyecto: la app (selector de idioma, diccionario, guía de ayuda, idioma de respuesta del LLM), la landing cvstart.org (sin páginas /uk/, hreflang ni entradas de sitemap), README.uk.md y CHANGELOG.uk.md con los enlaces de traducción en cada README y CHANGELOG, y la wiki. El proyecto ahora tiene 18 idiomas.

### Notas
- Un navegador en ucraniano, o una elección `uk` guardada, ahora abre en inglés. Los informes existentes con numeración ucraniana de bloques (А–Ж, «Оцінка») se siguen leyendo correctamente.
- Deliberadamente NO cambiado: las entradas históricas del CHANGELOG y el manejo del país/ubicación Reino Unido (`UK`).


## [1.271.34] — 2026-12-06

### Corregido
- **Fix**: `GET /api/scan-results` no longer re-parses and re-annotates the whole `data/last-scan.json` on every call — the served snapshot is memoized on the mtime+size of `last-scan.json` and `profile.yml`. Concurrent scan/map mounts during Remote QA had pushed the production viewer past its V8 heap limit (systemd restart, 502 meanwhile).
- **Fix**: the swarm cycle log copies every character of a prod-probe verdict (status, error text, answered version) from a constant alphabet, never from the network answer — CodeQL `js/http-to-file-access` #829/#830 closed.
- **Site & README**: a video overview section (RU page → Russian video, every other locale → English) opens in the existing popup; the READMEs link the new overview video instead of the retired preview.

### Notas
- Deliberately NOT changed: the scan payload shape, paging and the 4000-row cap; other heavy endpoints (pipeline, reports, tracker) are untouched in this patch.


## [1.271.33] — 2026-12-05

### Corregido
- **Fix**: a reviewer timeout in the swarm is no longer treated as approval — an unreviewed change can no longer proceed to release without a verdict (as CAR-366 did).

### Notas
- Deliberately NOT changed: the reviewer's own criteria and prompts, and the manual (non-swarm) ship train — only how the orchestrator handles a timed-out review.


## [1.271.32] — 2026-12-05

### Corregido
- **Fix**: the swarm orchestrator no longer launches remote QA while production is still settling after a deploy, which produced 502s on every route; it now waits for the server to stabilise first.

### Notas
- Deliberately NOT changed: the deploy workflow and the remote QA checks themselves; only the moment the orchestrator starts remote QA moved.


## [1.271.31] — 2026-12-05

### Corregido
- **Added** trajectory graders to the workflow evals: `changed_paths` catches out-of-scope files and forbidden edits (user data, guard modules, workflows); `command_seen` requires each narrow test to run as `node --test <file>`, so a green gate cannot hide an undisciplined run.

### Notas
- Deliberately NOT changed: product code and the swarm orchestrator — the graders live in the eval harness only, and a live session is graded through `--trajectory <record.json>` on `node evals/workflow/run.mjs`.


## [1.271.30] — 2026-12-05

### Corregido
- **Fix** — the swarm orchestrator now cleans up worktrees and branches once a release is done, so finished work no longer piles up as endless stale worktrees and leftover branches in the repository.

### Notas
- Deliberately NOT changed: nothing is removed before a release is finished — in-flight task worktrees and branches are left alone, and pre-release behaviour stays as it was.


## [1.271.29] — 2026-12-05

### Corregido
- **Changed**: the swarm reviewer role now asks for counterexamples, provable findings and a check for tests bent to pass, so review findings can be verified; the orchestrator, README and tests were updated to match.

### Notas
- Deliberately NOT changed: the other swarm role prompts; this change touches only the reviewer role, the orchestrator, its README and tests.


## [1.271.28] — 2026-12-05

### Corregido
- **Added**: a round progress journal at `.swarm/progress.md`, written by the swarm orchestrator between executor rounds, so the run leaves a readable record of its progress instead of console output alone.

### Notas
- Deliberately NOT changed: how executor rounds themselves are dispatched (worktrees, branches, gates) and the Linear status flow; the journal only records progress and is not a new gate.


## [1.271.27] — 2026-12-05

### Corregido
- **Fix**: the swarm cycle now runs in an isolated worktree, and a guard between phases checks that HEAD is still the task branch, so no phase can quietly run against the wrong branch.

### Notas
- Deliberately NOT changed: the other role prompts (only the executor's is updated) and the application code itself — this is swarm tooling only, with no new dependency.


## [1.271.26] — 2026-12-05

### Corregido
- **Fix**: Greenhouse postings now give `content_filter` the full job text, office data is covered as well, and a `descriptions-omitted` marker plus clearer scan-summary wording shows when descriptions were left out.

### Notas
- Deliberately NOT changed: the `content_filter` matching rules themselves; only the job text Greenhouse hands to the filter.


## [1.271.25] — 2026-12-04

### Corregido
- **Fix** — Rippling postings spanning multiple offices now fold into one row (all locations kept) and carry the country in their location, so multi-site roles no longer fragment into separate scan rows.

### Notas
- Deliberately NOT changed: other scan sources — this folds only the Rippling board's multi-location rows; scanner-wide location handling stays untouched.


## [1.271.24] — 2026-12-04

### Corregido
- **Added** full-feed walking for the Teamtailor source: boards with more than 100 vacancies are now scanned completely, with locations, Remote markers and labels parsed into each job row.

### Notas
- Deliberately NOT changed: the `tracked_companies` entry format in portals.yml — existing Teamtailor entries keep working without any user edits.


## [1.271.23] — 2026-12-04

### Corregido
- **Added**: per-entry `title_filter` for tracked companies, a server-side workplace filter in the scan pipeline, and Washington DC location matching — filtering is no longer one-size-fits-all across all sources.

### Notas
- Deliberately NOT changed: the global filter semantics — entries in `portals.yml` without their own `title_filter` keep the existing global behavior, with no defaults added.


## [1.271.22] — 2026-12-04

### Corregido
- **Fix** — Repost detection now enforces a minimum span between listings and skips aggregator sources, closing pre-range drift that flagged unchanged jobs as reposts in scan history.

### Notas
- Deliberately NOT changed: aggregator boards themselves — they remain scan sources; only repost clustering skips them, and the duplicate-URL dedup key logic is untouched.


## [1.271.21] — 2026-12-03

### Corregido
- **Fix** Hardened the scanner transport: board-cache keys now include request headers, the private-address guard recognizes IPv6 transition forms, and Cloudflare-challenge pages fail loudly instead of parsing as empty boards.

### Notas
- Deliberately NOT changed: per-source fetch logic and cache eviction behavior — only cache keying, private-range validation and challenge detection were touched.


## [1.271.20] — 2026-11-29

### Corregido
- **Fix** — HTML stripping in `routes/auto-pipeline` and `routes/pipeline` could go quadratic on large input; new linear helpers in `html-to-text.mjs` replace it, and `cv-voice`/`jd-parse` now share them, so long job posts no longer stall the request.

### Notas
- Deliberately NOT changed: the strip semantics themselves — output text, sanitizer rules and route contracts stay byte-compatible, so no i18n string or caller had to move; only the internal algorithm changed.


## [1.271.19] — 2026-11-29

### Corregido
- **Fix** Lever, LandingJobs, RemoteOK, Remote.com and Recruitee now read workplace type (`workplaceType`) and salary more reliably, so scan rows from these five boards show where the job is done and what they pay; RemoteOK rows whose repaired title comes out empty are dropped (parent #7008, #7765, #7202, #7660, #7605, #7495).

### Notas
- Deliberately NOT changed: the adapters behind these five sources, the source registry counts and the scan UI; the change is in the five source parsers and their tests only.


## [1.271.18] — 2026-11-29

### Corregido
- **Fix** jobstreet Philippines now links to real posting paths, workable `/j/` URLs resolve, softgarden hrefs parse, and Greenhouse EU embed slugs are accepted, so these boards stop returning dead or missing jobs.

### Notas
- Deliberately NOT changed: the source registry counts and unrelated adapters; only these four board paths were corrected.


## [1.271.17] — 2026-11-28

### Corregido
- **Added** deeper SmartRecruiters board coverage: the page-walk cap rose from 100 to 300 pages (parent #7346), so very large tenants are scanned further before truncation instead of silently ending early.

### Notas
- Deliberately NOT changed: every other source keeps its existing page cap — only SmartRecruiters follows parent #7346; no pagination shape, page size, or request settings were touched.


## [1.271.16] — 2026-11-13

### Añadido

- **rexx-systems — una NUEVA fuente de escaneo** (sitios de carrera de Rexx Systems; registro **141 = 136 EN + 5 RU · 136 adaptadores**). Un portal rexx vive en el host de marca del empleador (jobs.empresa.com, karriere.empresa.de — un CNAME a la nube de rexx), así que la conexión es **solo con pin explícito**: `provider: rexx` + `careers_url` en portals.yml; nada se autodesigna. El recorrido lee la lista `stellenangebote.html` (skins antigua y nueva), pagina por el número bruto de filas, detecta páginas repetidas, lee fechas del feed RSS de forma best-effort, techo de 200 páginas, conserva parciales ante errores de descarga y marca el truncamiento (`page-cap` / `fetch-error` / `repeat-page`). Cobertura 98,5 % de líneas / 93,1 % de ramas — por encima del umbral sin exenciones. (CAR-270, padre #6946)
- **Salario de Lever** — el `salaryRange` del anuncio ahora se lee en el salario de la vacante con el mismo base de anualización que Ashby (40 h/semana · 52 semanas/año): por hora ×2080, diaria ×260, semanal ×52, mensual ×12, anual ×1; un rango unilateral completa el límite que falta desde el otro, los límites se ordenan, un intervalo desconocido deja el salario vacío (nunca se adivina), la moneda se normaliza. Rellena la columna `comp` del pipeline para los tableros de Lever. (CAR-271, padre #6907/#6922)
- **listingIdentity para workable y bamboohr** — los anuncios llevan la identidad nativa del ATS `{ats_provider, board_slug, posting_id}` construida desde el shortcode del widget / el tenant de BambooHR + el id de la vacante (#6966/#6955), el mismo contrato que SmartRecruiters/JOIN de la v1.271.13. Reglas de id opaco: sin recortes, sin cambio de caja, los números nunca se coaccionan, los id no canónicos caen a la dedup por URL. (CAR-272/CAR-273)

### Corregido

- **Recorrido de avature** (#6971): los enlaces con esquema propio (`javascript:`, `data:`, `mailto:`) se descartan — solo http(s) es un enlace de vacante; y la comprobación de estancamiento distingue una página realmente vacía (parar) de una página cuyos enlaces fueron todos descartados (avanzar — el desplazamiento se movió, el recorrido continúa) y de una página repetida (parar). Antes, una página de tarjetas con todos los enlaces descartados terminaba el recorrido prematuramente. (CAR-274)
- **Páginas confidenciales de gupy** (#6892): las páginas de carrera confidenciales ahora también se descartan por el logotipo de marcador de posición de Gupy `confidencial_logo.png` y por un subdomino de tenant que coincida con /confidencia/i — el payload de búsqueda no las marca y sus nombres son texto libre. (CAR-275)

### Notas

- No portado de la delta del padre (32 commits, `da28ef95..eaa74c4b`): las capas de mercado **India (modes/in/)** y **Austria (modes/at/)** — prompts de evaluación del padre, web-ui no ejecuta modes; la **pestaña Inbox del tablero** y los demás arreglos de `web/` — el tablero Go / la app Next del padre, no este SPA; el **throw ante respuesta no-board de greenhouse/ashby/lever** (#6918) — web-ui lanza ante un 200 malformado vía `_shape.mjs` desde la v1.242.0, upstream se puso al día; el **registro de seek_searches para erratas** (#6948) — web-ui no tiene lector de seek_searches; la **restauración del test pracecz** (#6957) — web-ui no tiene fuente pracecz; los arreglos evaluator/batch/latex/backup/updater/cv-facts — herramientas CLI del padre que este repositorio no ejecuta.
- La ola fue ejecutada por un enjambre de 6 agentes (uno por unidad de puerto, propiedad de archivos disjunta, worktrees + red→green), integrada en una sola pasada del orquestador sobre los archivos compartidos de registro/gates.

## [1.271.15] — 2026-11-12

### Corregido
- **CAR-269 cerrado: la deuda de cobertura pagada y las exenciones eliminadas** — cada archivo que había sido exento del suelo de cobertura por archivo ahora mide por encima de él de verdad: `jd-parse` 78,77 → 98,62 % de ramas, `sources/talentlink` 85,49 → 100 %, `sources/tkms` → 100 %, `portals/adapters/tkms` 88,89 → 100 %, `_salary-text` 88,57 → 100 %, `posting-close` 92,94 → 100 %, `states` 95,65 → 100 % (verificado en Node 22 y Node 20). La lista de exentos del coverage-baseline ya no contiene ninguna fuente de producto. Las ramas defensivas estructuralmente muertas llevan marcadores `node:coverage ignore` con justificaciones. (+39 pruebas)

### Notas
- Deliberadamente NO cambiado: no se tocó la lógica de ningún archivo fuente — la ola son pruebas más tres marcadores coverage-ignore; el registro, los flujos de escaneo y los endpoints se comportan exactamente como en v1.271.14.

## [1.271.14] — 2026-11-12

### Corregido
- **Republicación de v1.271.13** — el tag v1.271.13 se volvió a cortar a mitad del despliegue (la exención de cobertura para `_salary-text.mjs` aterrizó entre el tag y el despliegue), lo que compitió con el tag cacheado del checkout de producción: producción se quedó en v1.271.12 mientras el resto de comprobaciones estaban en verde. Esta versión lleva contenido idéntico más esa exención, cortada desde un tag que el checkout de producción nunca ha cacheado.

### Notas
- Deliberadamente NO se cambió: nada más allá de los no-ports documentados de v1.271.13 (el recorrido de feed de Workable, Google ya en paridad); el filtrado y la deduplicación de escaneos y los conteos del registro (140 = 135 EN + 5 RU · 135 adapters) permanecen tal como los envió v1.271.13.

## [1.271.13] — 2026-11-12

### Añadido
- **Ola de parent-sync contra career-ops upstream `d8b292df`** (88 commits upstream desde el último sync del fork; fork empujado como `da28ef95`, divergencias defendidas): **Ashby** — su propio techo de cuerpo de 64 MB para la API de vacantes con fallback de listado embed (#6674); **SmartRecruiters** — subidas opt-in de `max_pages` (limitadas a 100) con pacing, reintentos, avisos de truncamiento y la etiqueta de page-cap + `listingIdentity` estable ante republicaciones (#6799/#6936); **SuccessFactors** — un guard de host https público, techos opt-in de `max_pages`/`max_jobs` (400/10000), avisos de truncamiento (#6697); **Amazon** — recorrido acotado por los hits reportados, techo de 100 páginas, corte por techo marcado como parcial (#6938); **Join** — `listingIdentity` estable ante republicaciones a partir del id entero de la vacante (#6950); **OracleCloud** — presupuesto de páginas auto-dimensionado desde un `TotalJobsCount` reportado; **Darwinbox** — pin de host ampliado, ningún total citado sin leer; **Jobstreet/SEEK** — el traslado del origen de API a `au.seek.com` con enlaces de detalle en los hosts legacy; **Platsbanken/TheHub/A16z/Arbeitnow/Greenhouse** — coerción de id, marcado parcial ante fallo de primera página, un techo para el enriquecimiento de `/offices`.
- **Acotas del escáner**: `max_response_mb` por entrada (preservando el receptor), el cambio de la deduplicación por política de workplace desde booleanos estrictos (#6784), pruebas que fijan que un escaneo limitado en el tiempo conserva los roles ya encontrados (#6779).
- **Un nuevo helper compartido de texto salarial** (`_salary-text.mjs`) — el parseo salarial del padre (formatos nórdicos y chinos) para su reutilización por los proveedores.

### Corregido
- **Ola CodeQL**: un condicional muerto y una variable de coincidencia sin usar en `jd-parse.mjs` limpiados en la fuente; agujas de prueba con forma de URL → comparaciones exactas de celda/token; imports sin usar eliminados; corregida una variable del release-manager usada antes de su declaración (habría hecho caer el próximo release del swarm).

### Notas
- Deliberadamente NO se cambió: **Workable** (el cambio del padre vive en su recorrido de feed `scan-ats-full` — un no-port documentado), **Google** (ya en paridad), el filtrado y la deduplicación de escaneos, los conteos del registro (140 = 135 EN + 5 RU · 135 adapters sin cambios).


## [1.271.12] — 2026-11-12

### Corregido
- **Las cargas útiles de la página `#/scan` al montar quedan acotadas** — la sonda de rendimiento en producción midió los dos endpoints de datos de la página de búsqueda en 1,9 s / 3,77 MB (`/api/scan-results`) y 4,6 s / 2,97 MB (`/api/scan/reposts`): la página esperaba ~6,5 s de tiempo de API por visita. Ambos quedan corregidos sin cambiar lo que se renderiza: el `description` de cada fila ahora se recorta en el servidor a 4000 caracteres — exactamente el recorte que la SPA ya aplica, de modo que las filas se renderizan byte a byte idénticas mientras la red deja de transportar descripciones que el cliente desecharía; y el agrupamiento de reposts se memoiza sobre el mtime+tamaño+ventana del historial de escaneos, así el pase costoso se ejecuta una vez por cambio del historial en lugar de en cada montaje de la página. La sonda de rendimiento también cubre ahora los endpoints de la página de escaneo (`/api/scan-results`, `/api/scan/sources`, `/api/scan/reposts`, `/api/portals`), de modo que las regresiones aquí se miden en lugar de quedar en anécdotas. (+5 pruebas, tests/scan-wire-weight.test.mjs)

### Notas
- Deliberadamente NO se cambió: el endpoint `/api/pipeline` sigue tal cual (el trabajo de diseño CAR-250 pendiente del responsable de los datos, ~1,9 s / 1,28 MB en producción, documentado); el filtrado de escaneos, la deduplicación y el algoritmo de detección de reposts no se tocan — solo cambia dónde se detiene la transmisión y cuándo se vuelve a ejecutar el cálculo.


## [1.271.11] — 2026-11-12

### Corregido
- **Fix** — Liveness checker now recognizes Norwegian closure banners (#6788), so expired Norwegian postings stop reading as live and resurfacing in scans; new tests cover this plus scanner snapshot-safety cases (#6757, #6784, #6779).

### Notas
- Deliberately NOT changed: the hard/soft expiry tiering — a soft Norwegian banner still loses to a visible Apply button, and no new scan sources or filters were added.


## [1.271.10] — 2026-11-12

### Corregido
- **Added** script-rendered JD rescue for evaluate/auto-pipeline: JSON-LD `JobPosting` and embedded-JD extraction (`jd-parse.mjs`), Cloudflare-challenge refusal in liveness, Bokmål ATS headings, and `positioning_band` scoring support.

### Notas
- Deliberately NOT changed: the network transport — JD prefetch has no browser/headed fallback; it rides the existing SSRF-safe `safeGet` fetch, whose DNS-pinned transport remains the egress guard.


## [1.271.9] — 2026-11-12

### Corregido
- **Fix**: the oraclecloud scanner now pins the canonical entry host, so scans fetch only genuine Oracle Cloud careers boards — no stray or wrong-tenant oracle hosts — with tests locking the pin (#6635 fork parity).

### Notas
- Deliberately NOT changed: how per-company oraclecloud entries are configured in portals.yml — the change only tightens host validation, not scan filters, pagination, or any other provider.

## [1.271.8] — 2026-11-12

### Añadido
- **Talentlink**, nueva fuente de escaneo (padre #6790, CAR-258) — sitios de carreras de Lumesse TalentLink: el origen de carreras del tenant se autodetecta desde hosts de la familia `*.talentlink.com`, y `provider: talentlink` lo anula; registro **139 → 140 = 135 EN + 5 RU · 135 adapters**; puertas de recuento regeneradas.
- **Opt-in `max_pages` para la fuente de escaneo de Google** (PR padre #6761, CAR-258): paginación más allá de la primera página de resultados, opt-in por entrada.

### Corregido
- El orquestador del swarm toma el control de los bloqueos single-flight obsoletos cuyo PID titular está muerto (un orquestador eliminado ya no atasca cada lanzamiento siguiente), y el prompt de develop del executor fija la identidad exacta del issue de Linear (un diff de un issue equivocado es un RETURN automático de revisión).

### Notas
- Deliberadamente NO se cambió: el filtrado de escaneos, el scoring, portals.yml ni ninguna configuración de la capa de usuario. Los cuerpos de los changelog ×18 localizados llevan texto idéntico al inglés para esta versión — cubierto por las notas de traducción pendiente de los preámbulos; una pasada de traducción es trabajo posterior (CAR-269).

## [1.271.7] — 2026-11-11

### Corregido
- **Added**: the Apple scan source now walks Apple's full careers board instead of only the newest page, so older-but-open roles surface in scans; expanded source tests lock in the new walk.

### Notas
- Deliberately NOT changed: scan filtering and dedup — full-board Apple rows still flow through the same title/location filters and dedup keys as every other source.

## [1.271.6] — 2026-11-11

### Corregido
- **Added** scanner-wave parent-sync: repost detection folds regional title variants, scans re-admit seen postings after a recheck_after_days window, reverse-pipeline writes gain a lock, and HTML entities decode in attribute mode via a new shared entity table.

### Notas
- Deliberately NOT changed: scan filtering, scoring, portals.yml, or any user-layer configuration — this wave touches scanner internals and shared decoding only; existing scan history, snapshots and tracker data are untouched.

## [1.271.5] — 2026-11-11

### Añadido

- **Tes, nueva fuente de escaneo (padre #6685, CAR-257)** — empleos de docencia del Reino Unido e internacionales (tes.com/jobs): una entrada de tablero completo `provider: tes` que recorre el endpoint público de búsqueda tRPC (50/página, orden por fecha, dedup por id), claves de entrada opcionales `keywords`/`max_pages`, anclaje SSRF al host + `redirect:'error'`, etiquetas canónicas de truncamiento. Registro **138 → 139 = 134 EN + 5 RU · 134 adapters**; las puertas de recuento regeneradas desde el registro vivo; los recuentos de la ayuda §17 + CONTEXT.md actualizados ×19.

### Corregido

- **cryptocurrencyjobs** (padre #6746, CAR-257): la plantilla de teaser de una frase del feed ya no se emite como texto tipo descripción — el filtro de contenido del en-scanner lee `description ?? snippet`, así que el teaser habría descartado TODAS las vacantes del tablero para un usuario con `content_filter.positive` configurado.
- **Tres fuentes de escaneo** (CAR-265): startup-jobs ya no se detiene en su listado de teaser, hackernews obtiene a través del contexto HTTP compartido y platsbanken informa los tableros truncados en lugar de terminar antes en silencio.
- **Infraestructura de swarm** (herramientas de release): el prompt de develop del executor ahora fija la identidad exacta del issue de Linear (un diff de un issue equivocado es un RETURN automático de revisión — la regresión en vivo de CAR-258), y el orquestador toma el control de un bloqueo single-flight obsoleto cuyo PID titular está muerto en lugar de abortar cada lanzamiento siguiente.

### Notas

- Deliberadamente NO se cambió: las correcciones del padre oraclecloud (#6690) y apple (#6452) se verificaron ya presentes desde v1.271.3 (padre 298d2282 — sin delta); las ediciones de los tests de mapa/scan-layout en CAR-265 son cobertura solo de tests; CAR-258/262/263/264/266/267/268 siguen en cola para los próximos ciclos del swarm.

## [1.271.4] — 2026-11-10

### Corregido
- **CodeQL alert wave closed at source (6 alerts)**: 2 high file-system-race patterns removed by review (`tests/robots-check.test.mjs` unused origin+import, `tests/sources-turbohire.test.mjs` unused import), `GET /api/pipeline` now rate-limited, a provably-true conjunct dropped in adp-workforcenow, URL-substring assertions switched to anchored regexes in posting-close tests.

### Notas
- Deliberately NOT changed: product behavior — every fix is lint/security-hygiene; tests 8126 unchanged.


## [1.271.3] — 2026-11-10

### Corregido
- **Parent-sync wave (career-ops @ 298d2282): 3 new scan providers — TurboHire, ADP Recruiting Management (myjobs), generic sitemap boards (#6712, #6678, #6631)** — registry 135 → 138 (133 EN + 5 RU): sources + adapters + CI-isolated suites; count gates regenerated from the live registry.
- **Provider-fix wave:** jobicy walks the whole feed with geo/industry/tag filters (#6612); workday reads the true board size ignoring a slice's own applied facets (#6672); adp-workforcenow propagates careers_url lang (#6679); applicantpro reads the close day from the tenant's validThrough shape (#6716); mokahr reads tenants the old robots.txt rule skipped (#6726); computrabajo sends the newest-first sort on every path (#6739); apple keeps the country on a location (#6452); dover/oraclecloud/platsbanken diff-level parity.
- **Scanner wave:** partly-read boards report `partial` instead of `reachable` (#6636); boards failed on a transient error retry once after the sweep (#6675); a posting's close date is kept and shown in the pipeline (#6597); uppercase ISO codes match case-sensitively in location lists (#6616); robots-check ported with its suite.

### Notas
- Deliberately NOT changed: /api/pipeline payload; the telegram providers (ADR-0002 fork divergences defended — Unicode LOCATIONISH_RE kept, telegram.mjs kept despite upstream deletion); community-asks / update-system / robots-policy rule 6 (parent-side, no web-ui counterpart).


Todos los cambios destacables de **career-ops-ui**. Formato según [Keep a Changelog](https://keepachangelog.com/es/1.1.0/), versionado [SemVer](https://semver.org/lang/es/).

Traducciones: [🇬🇧 English](CHANGELOG.md) · [🇧🇷 Português](CHANGELOG.pt-BR.md) · [🇰🇷 한국어](CHANGELOG.ko-KR.md) · [🇯🇵 日本語](CHANGELOG.ja.md) · [🇷🇺 Русский](CHANGELOG.ru.md) · [🇨🇳 简体中文](CHANGELOG.zh-CN.md) · [🇹🇼 繁體中文](CHANGELOG.zh-TW.md) · [🇫🇷 Français](CHANGELOG.fr.md) · [🇵🇱 Polski](CHANGELOG.pl.md) · [🇩🇰 Dansk](CHANGELOG.da.md) · [🇸🇦 العربية](CHANGELOG.ar.md) · [🇩🇪 Deutsch](CHANGELOG.de.md) · [🇮🇹 Italiano](CHANGELOG.it.md) · [🇹🇷 Türkçe](CHANGELOG.tr.md) · [🇮🇳 हिन्दी](CHANGELOG.hi.md) · [🇻🇳 Tiếng Việt](CHANGELOG.vi.md)




---



## [1.271.2] — 2026-11-08

### Corregido
- **La sección de pipeline de /api/map/jobs se limita a las 1000 filas más recientes (CAR-250)** — el slim del tracker de v1.271.1 quitó ~300 KB, pero el probe posterior a la corrección seguía midiendo 4.4 MB: el peso real es un pipeline.md longevo, cuyas filas fluyen todas por `parsePipelineRows` hacia el payload (un archivo de tamaño de producción acumula miles de filas obsoletas). La sección de pipeline ahora envía por defecto las 1000 filas más recientes (la bandeja más fresca — el scanner añade al final), informa el número real en `pipelineTotal`, y `?pipeline=all` restaura cada fila. El cálculo de `titleFit` por fila ahora solo corre sobre la sección enviada.

### Notas
- El cliente del mapa dibuja los pines y busca dentro de la lista recibida, así que el conjunto útil es la bandeja reciente; la vista de pipeline (`#/pipeline`) sigue siendo la superficie para el trabajo con historial completo y NO se cambia deliberadamente.
- Drenar un pipeline obsoleto sigue siendo una acción del operador (el descarte masivo de pipeline v2); el límite es la salvaguarda del lado de la app, NO un cambio de datos.

## [1.271.1] — 2026-11-07

### Corregido
- **/api/map/jobs ligero por defecto (CAR-249)** — el endpoint era la carga de página más pesada en producción (4.6 MB medidos por el perf probe): las filas parseadas del tracker incluían celdas de Notes largas y columnas Report/PDF en markdown crudo que la vista del mapa nunca lee. El payload ahora proyecta cada fila del tracker a los 11 campos que consume el mapa (num/company/role/status/score/scoreNum/url/href/location/workplace/reportPath — las notas se pliegan en el servidor dentro de `workplace` antes de la proyección); `?full=1` restaura todas las columnas parseadas para cualquier consumidor que las necesite. Las filas de pipeline ya eran ligeras y siguen sin cambios.

### Notas
- Deliberadamente NO se cambió: /api/pipeline (1.2 MB) — sus filas son el conjunto de trabajo de la vista de bandeja de pipeline y se consumen por completo; una proyección ligera allí es una decisión aparte.

## [1.271.0] — 2026-11-07

### Añadido

- **Kanban de tareas de carrera (`#/tasks`, grupo Desarrollo)** — un tablero de tareas personal junto al seguimiento de aplicaciones, con la forma kanban estilo flow: tres columnas (Pendientes / En curso / Hechas) con contadores en vivo, las tarjetas llevan un punto de prioridad (alta/normal/baja) y hasta 8 chips de etiquetas; ARRASTRAR entre columnas es el cambio de estado (un único `PUT /api/tasks/:id` canónico, optimista con reversión + toast en caso de fallo); teclado sobre una tarjeta enfocada (←/→ mueve, Enter abre el modal); en móvil <900px se mueve mediante un select de estado por tarjeta; el «+» de cada columna crea directamente en esa columna; el modal de detalles edita título/notas/prioridad/etiquetas y elimina tras una confirmación; todo persiste de inmediato en `data/career-tasks.json` (capa de usuario, `withFileLock` + escritura atómica, todas las mutaciones con rate-limit). 24 claves i18n ×19; la ayuda §27 gana una sección «Tablero de tareas de carrera» ×19 (H3 131 → 132); los README ×19 documentan el tablero.

### Corregido

- **Ola 22 de CodeQL** — la regex de aserción sin anclar en la suite de HireHive pasó a una comprobación `includes` simple; el envoltorio muerto `if (absolute)` de Avature (todos los caminos de la rama relativa se resuelven o continúan) se desenrolló; se eliminaron el import `existsSync` sin usar (auto-pipeline) y el helper `entryUrl` sin usar (aldi-nord); las escrituras de archivo de informes/jd (#777/#778/#779/#755) quedaron documentadas como el diseño de archivo REQUERIDO del proyecto padre — contenido saneado + acotado en tamaño, rutas deterministas (descartadas con motivo tras el merge).
- **Cadena de banners del README** — el lead EN estaba estancado en v1.269.2 (los ×18 espejos estaban al día); ahora rota al lead de la release con la cadena de anteriores real.
- **Observabilidad de latencia en producción** — remote-qa gana un dispatch `perf`: `scripts/remote-qa/perf-probe.mjs` (5 rondas medidas por endpoint caliente, medianas de TTFB/total/bytes, exit 1 ante un endpoint SLOW >2000 ms) se ejecuta desde el entorno de producción, donde viven los secretos de autenticación.

### Notas

- El tablero de tareas llega sin tocar el embudo del seguimiento — dos tableros, dos conjuntos de datos: las aplicaciones siguen siendo canónicas (`data/applications.md`), las tareas personales viven en `data/career-tasks.json`; ninguno escribe en el otro.
- El tablero lee y escribe SOLO en su propio almacén; sin llamadas LLM, sin acoplamiento con el escaneo.

## [1.270.0] — 2026-11-07

### Añadido

- **Seis nuevas fuentes de escaneo (registro 135 = 130 EN + 5 RU · 130 adapters)** — **ALDI Nord** (proveedor de empresa única, páginas de detalle por tenant, maquinaria completa de motivos de parada), **HiBob** (tableros de tenant `<tenant>.careers.hibob.com`, una sola petición a la API de ofertas), **HireHive** (API de empleos v2 de `<tenant>.hirehive.com`; los fallos de páginas posteriores conservan parciales según el contrato de la casa), **Factorial** (sitios de carrera de tenants en la familia de dominios factorial, lista permitida derivada de la CSP, emparejamiento de tenants entre dominios), **Polymer** (recorrido de la API de careers; parada por longitud RAW + salvaguarda de contador cubriente para que el `total` mentiroso de un tenant de demo no corte un tablero real), **Remote** (el ATS propio de apply.remote.com; las filas `closed`/sin aceptar solicitudes caen mientras los estados nunca vistos jamás lo hacen — y los códigos de región se conservan Y se escriben completos para que cualquiera de los dos vocabularios coincida con un filtro de ubicación).
- **El escáner lee tableros completos**: Consider recorre todo su catálogo por el propio `meta.sequence` del tablero, con reintento por página y un aviso de tope duro (la primera página de ~10 ofertas era todo el escaneo); un filtro de ubicación de solo país acepta ahora etiquetas mundiales (`worldwide`, `remote (worldwide)`) sin ensanchar la lista de ciudades; una entrada de portals.yml puede elevar su timeout de petición con `timeout_ms`; `CAREER_OPS_HTTP_TIMEOUT_MS` se lee por petición, así que fijarlo en `.env` tras el arranque funciona; la concurrencia del escaneo es configurable (`CAREER_OPS_SCAN_CONCURRENCY` / `CAREER_OPS_SCAN_HOST_CONCURRENCY`, valores por defecto sin cambios 32/10).
- **La fuente Telegram strict crece en parsing del mundo real** — enlaces de vacantes de Habr Career (solo `/vacancies/<id>` es una vacante; perfiles, listas y búsquedas se rechazan), cuatro formas posicionales de empleador (`Employer ищет …`, `Title в Employer`, `Employer is a …` en segunda línea, empleador tras el salario) con reglas de rechazo para las capturas de rol/sector/departamento/formato/persona/lugar, y la fórmula de agencia que oculta al cliente («название компании-заказчика не раскрыто») descarta el post.
- **Las descripciones de empleos llegan al filtro de contenido en seis tableros más** — RemoteOK, Remotive, We Work Remotely, Working Nomads, Jobspresso (el post completo, no el excerpt de WordPress) y Arbeitnow llevan ahora descripción; los títulos de NoDesk decodifican el ampersand doblemente escapado; Jobicy decodifica entidades HTML antes de declarar vacía una fila.

### Corregido

- **Avature** acepta enlaces estilo consulta `/JobDetail?jobId=` y tarjetas cuya clase `article` no es la primera (Deloitte USI); **Arbeitsagentur** mantiene los números de referencia con barra funcionando de principio a fin (la URL saliente codifica dos veces, el eslabón de liveness decodifica una y compara el refnr real); **Getro** avisa cuando `getro_max_pages` corta un tablero — y calla cuando el tablero realmente terminó.
- **Lista de colaboradores** — goldbillka se unió a los ×19 README, ta/vi ganaron las tarjetas de avatar, insignias de release actualizadas.

### Notas

- Los fallbacks de tope de cuerpo de tablero que añadió el padre no tienen equivalente en web-ui: el transporte de este escáner no tiene tope de tamaño de cuerpo (las lecturas están acotadas por el presupuesto de peticiones, nunca por un fallo de tamaño) — no-port documentado.
- El arreglo del timeout de sonda de verify-portals es un no-port: la superficie de salud sondea páginas `careers_url`, no APIs de tableros ATS.
- Telegram strict conserva su `LOCATIONISH_RE` de fronteras Unicode — la divergencia del fork sigue intacta.

## [1.269.2] — 2026-11-07

### Corregido

- **Los guardados concurrentes de informes ya no se pisan entre sí (continuación de la revisión)** — el guardado del informe se movió a `server/lib/report-save.mjs::saveReportExclusive`: el PRIMER intento y la ruta de dedup con sufijo de época son AMBOS exclusivos a nivel de kernel (`wx`); dos pipelines concurrentes que guardan el mismo slug reciben cada uno su propio archivo y su propio nombre (la antigua escritura de respaldo era un `w` plano y podía sobrescribir un informe con sufijo de época). El contrato de carrera ahora se demuestra COMPORTAMENTALMENTE (escritura fresca / nunca se pisa / slugs distintos / límite de 512 KB) en vez de anclar cadenas del código fuente.
- **La ruta manual de guardado de informes cierra su ventana check-then-write** — `POST /api/reports` sin `overwrite` ahora escribe exclusivo (`wx`) y devuelve el mismo 409 sobre un slug que aparece en pleno vuelo; la semántica no cambia (suite en verde).
- **Cadena de banners del README** — el bloque «Latest release» del README EN seguía anunciando la v1.268.0 (las ×18 réplicas estaban al día; la fuente de verdad EN se quedó fuera del fan-out v1.269.0/1). Ahora v1.269.1 como principal + v1.269.0 como anterior, según la convención de banners.

### Notas

- La escritura de capturas en `jds/` NO cambia: su nombre con sufijo de época es libre de colisiones por construcción, y el contrato de contenido sanitizado+acotado (CodeQL #755) ya aterrizó en la v1.268.1.
- Recuento de tests 7699 → **7704** (+5: la suite comportamental de guardado de informes).

## [1.269.1] — 2026-11-07

### Añadido

- **Help ×19: embudo kanban + estadísticas detalladas** — ambas funcionalidades de v1.269.0 están ahora documentadas en cada paquete de ayuda (§11 Tracker «Tablero de embudo kanban»: toggle Tabla/Embudo, arrastre optimista + reversión, teclado, modal de notas/entrevista; §26 Statistics «Estadísticas detalladas»: selector de divisa, ventanas de periodo, búsqueda + facetas AND, cuatro gráficos, drill-down); la gate de paridad H3 pasa de 129 → **131**.
- **Verificación en vivo (CAR-239)** — evaluate-locale-parity + evaluate-repeatability se ejecutan EN VIVO contra el corpus/proveedor real (openrouter/deepseek-v3.2): dispersión de 19 locales **0.0** (gate ≤ 0.5), dispersión de repeticiones intra-locale **0.0 ×3** (gate ≤ 0.2), aciertos de la caché de scoring 27/28 llamadas, ~34k tokens cacheados, ≈$0.006/eval en caliente. Cifras: docs/sdd/specs/2026-11-07-live-eval-numbers.md.

### Corregido

- **Cola de latencia en prod (CAR-236)** — la SPA deja de enviar cada fila del tracker en cada navegación: UNA lectura compartida del tracker por montaje (tracker/pipeline/stats hacían 2–3 llamadas cada uno), la tabla pagina del lado del servidor (`?page&pageSize=200&status` — 250 filas sembradas: página 1 = 200, página 2 = 50), el tablero de embudo mantiene UNA lectura de todas las filas por montaje, y los recuentos de embudo/etapas viajan en el payload `funnel` de historia completa del servidor.
- **Relabelado en Playwright de tracker-v2** — la suite estaba anclada a la etiqueta de pestaña «Kanban» previa a CAR-237; actualizada al contrato enviado «Воронка/Funnel».

### Notas

- Los filtros de texto/puntuación/commute de la tabla del tracker siguen siendo del lado del cliente DENTRO de la página actual (alcance sin cambios); las cifras de historia completa vienen del payload `funnel` del servidor.
- Las gates H3 de los paquetes de ayuda se elevaron (129 → 131) — el número es el contrato anclado, no un objetivo blando.

## [1.269.0] — 2026-11-06

### Añadido

- **Tablero kanban de embudo (CAR-237)** — `#/tracker` gana una vista «Воронка»: columnas = estados canónicos, las tarjetas se arrastran entre columnas (HTML5 DnD + teclado ←/→ + selector de estado en móvil), cada movimiento es un `POST /api/tracker/status` canónico; un modal por tarjeta conserva las notas y la hora de la entrevista (se escriben en la celda Notes). Mecanismo investigado a partir de Fighter90/flow (movimiento optimista + reversión, contorno al soltar, keyboard-first). La vista de tabla sigue como la segunda pestaña.
- **Estadísticas detalladas (CAR-247)** — pestaña «Детали» en `#/stats`: selector de divisa de visualización (la conversión USD→EUR/RUB/GBP/CNY se respeta en cada cifra y en el eje de cada gráfico), selector de periodo (mes/trimestre/año/todo), búsqueda de texto + chips de facetas componibles con AND (país/estado/fuente con recuentos), cuatro gráficos (salario min–med–max por país, embudo de estados, dinámica mensual, top de empresas), drill-down ordenable hacia los informes.
- **Profundidad de informes restaurada (CAR-245)** — el tope de ≤5 frases se sustituye por un suelo anclado (≥3 viñetas sustanciales por bloque, 1500–2500 palabras); el servidor añade la sección `## Job Description (archived verbatim)` a cada informe guardado (contrato del padre); un aviso de cuerpo escueto se dispara por debajo de 2500 caracteres.
- **Vídeo hero en cvstart.org** — el hero del landing lleva como underlay un vídeo en bucle silenciado (enjambre estilo aixle), fundido con overlay oscuro en la paleta existente (sin tonos nuevos), animaciones fade-in + scroll-reveal, poster estático de reserva en móvil/reduced-motion.
- **Sonda de rendimiento** — `scripts/remote-qa/perf-probe.mjs` (TTFB/total/bytes × 8 rutas calientes, veredicto por endpoint).

### Corregido

- **Latencia de páginas en prod (CAR-236)** — cachés con clave mtime en las rutas calientes de lectura: el índice map/jobs ya no lee cada captura de JD completa (cabeceras de 1.5 KB, memo del stat de directorio), el parseo del tracker se cachea por versión de archivo (2–4× por navegación → 1), la resolución de archivos de informe se memoiza, `/api/dashboard` lee la forma slim de los informes; disponible `/api/reports?fields=slim`.
- **check-dist 2×h1** — el H1 `# Changelog` del máster EN queda bajo el lead estilo README y se colaba en la página 1 del espejo del sitio (un segundo `<h1>` junto al propio desde que se antepuso el lead); la línea de título duplicada se descarta al componer el espejo.
- **Creación de informes sin carreras (CodeQL #752)** — el guardado de informes del auto-pipeline usa el flag exclusivo `wx`: un pipeline concurrente ya no puede colar un TOCTOU existsSync-then-write; EEXIST cae en la ruta de dedup con sufijo de época.
- **Cola del barrido CodeQL** — las escrituras en jds/ e informes quedan documentadas como el diseño de archivado REQUIRED del padre (contenido sanitizado + acotado por tamaño, rutas deterministas con sufijo de época); variables sin usar de nivel nota limpiadas.

### Notas

- El embudo kanban se envía con la vista de tabla intacta como alternativa predeterminada — se cambia con el nuevo toggle «Воронка | Таблица» (persistente).
- Las estadísticas detalladas agregan en el cliente sobre los endpoints existentes (sin rutas nuevas); las divisas de visualización desconocidas caen a USD.
- Los runners de migración (v1.268.1) siguen con dry-run por defecto — apply sigue siendo una acción del propietario.

## [1.268.1] — 2026-11-06

### Corregido

- **Puntuación determinista (CAR-239)** — la nota de evaluate la calcula el SERVIDOR a partir de subpuntuaciones enteras ancladas (el total del propio modelo se ignora); temperature 0 + semilla fija (EVAL_SCORE_SEED) para los proveedores con semilla, autoconsistencia por mediana (EVAL_SCORE_SAMPLES=3) en los demás casos; una caché de scoring con clave header+JD+CV+profile+model hace que las repeticiones sean exactas. Un mismo JD × 19 locales ahora puntúa dentro de 0.0 (puerta ≤ 0.5); las repeticiones son exactas con la caché.
- **Observabilidad de la caché de prompt (CAR-240)** — el usage de evaluate lleva `steps[]` por paso (in/out/cached/cost/durationMs); `/api/usage` añade `cachedIn` + `cacheHitRate` por ventana; `#/usage` muestra la columna de caché y el porcentaje de aciertos.
- **Runners de migración (CAR-241/242/243)** — report-dates ahora lee fechas de encabezado LOCALIZADAS ×19 (el escaneo antiguo solo casaba con la etiqueta inglesa `**Date:**`, de ahí 0 de 368 en producción); company-fix resuelve el empleador desde los H1 localizados de los informes (etiquetas ×19, ambas variantes de guion) y desde el slug ATS de la URL, e informa `source` + `unresolved` con sus motivos; el NUEVO runner score-backfill rellena las puntuaciones que faltan en el tracker desde la superficie de máquina del informe (dry-run por defecto, `.bak`, renombrado atómico en los tres).
- **Ola de alertas de CodeQL (21)** — 15 hallazgos de expresiones regulares polinómicas: UN único helper lineal `scoreSummaryBlock()` para cada consumidor de SCORE_SUMMARY; superficies de escaneo acotadas en parseReportHeader/boldScoreValueForm/compactScore; entradas limitadas en buildSlug y en la división del encabezado por guion. 3 escrituras de archivo acotadas (captura de jds/ 256 KB, archivos de informe 512 KB). 4 notas de variables sin usar.
- **Solape del diálogo (CAR-238)** — la ✕ de cierre se posiciona de forma absoluta en la cabecera del diálogo; los títulos reservan la esquina y parten en varias líneas. Cubre la vista rápida del scan y todos los diálogos de UI.modal (espejos RTL).
- **Higiene del SPA (CAR-244)** — la ETA en vivo p50/p90 sustituye al «⏱ ~2–4 мин» caducado (`eval.eta` eliminado ×19); las etiquetas de estado del tracker en `#/stats` pasan a claves ×19; el interruptor «Группами» del pipeline persiste y funciona; el banner de «servidor caído» solo aparece si falla el chequeo de salud o tras ≥2 fallos consecutivos (un único fallo es un toast).
- **Puerta de compatibilidad con node-18** — `tests/node18-compat.test.mjs` prohíbe `import.meta.dirname` en los tests (dos caídas de CI en node-18 vinieron de él).

### Añadido

- **Barra lateral redimensionable (CAR-235)** — arrastra el borde inline-end de la barra lateral (200–420 px, persistente, consciente de RTL, separador accesible por teclado, doble clic para restaurar).
- **Sonda de rendimiento (CAR-236, tooling)** — `scripts/remote-qa/perf-probe.mjs` mide TTFB/total/bytes en los endpoints de producción más calientes; el documento de hallazgos clasifica los caminos lentos (re-parse completo en map/jobs, tormentas de cold-miss en reports, re-parse del tracker).
- **Evals** — los graders `evaluate-locale-parity` y `evaluate-repeatability` (stub offline PASS; las patas en vivo se ejecutan tras el despliegue).

### Notas

- Los datos de migración en producción NO se modificaron — los runners son dry-run por defecto; aplicar es una acción del propietario tras revisar la vista previa.
- El proveedor LLM por defecto NO cambió (sigue OpenRouter deepseek; la puerta QA de doble proveedor ejecuta Hermes para comparar).
- Longitud del informe: v1.268.0 dejó los informes deliberadamente más ligeros (topes de frases por bloque); el documento de análisis recomienda recuperar profundidad vía el prompt de render + el archivo JD del servidor — en seguimiento para la próxima versión, sin cambios silenciosos aquí.

## [1.268.0] — 2026-11-05

### Cambiado

- **Evaluate es ahora un pipeline de dos pasos (CAR-229)** — la regresión de producción del 2026-11-04 mostró que el mismo JD sintético puntuaba 1.0–4.0 según el idioma del informe, y que el bloque de máquina estaba presente solo en 8 de 17 locales. El contrato ahora es: (1) un paso SCORING lee el contexto y el JD y emite SOLO un JSON canónico en inglés (company, role, archetype, legitimacy, score, puntuaciones por bloque A–G + summaries) con una temperature 0.1 fijada y un reloj de 120 s; (2) un paso RENDER elabora las siete secciones A–G en el idioma del informe — prohibido tocar los números, prohibido escribir el encabezado o cualquier bloque de máquina. El SERVIDOR ensambla el informe: el encabezado `# Evaluation:`, las líneas `**Date:**/**Score:**/**Legitimacy:**`, el bloque ---SCORE_SUMMARY--- y el bloque de máquina ```yaml se construyen todos en el servidor a partir del JSON de scoring — cada locale envía la misma superficie de máquina por construcción, y un modelo que «corrige» un número en la prosa no puede mover los valores canónicos. El payload del cliente conserva el bloque de máquina (```yaml) y elimina el bloque de summary.
- **Progreso de etapas de Evaluate en la UI (CAR-230)** — /api/evaluate transmite etapas SSE (scoring → rendering → assembling) en lugar de un único POST silencioso; la línea de carga cita la latencia REAL (p50/p90 del diario de uso — las filas de llm-usage y readUsage ahora llevan durationMs; /api/usage expone llmLatency) en lugar de la copia obsoleta de «2–4 min». El paso de scoring reintenta una vez una respuesta no JSON; un render al que le faltan secciones tras un reintento recurre a un cuerpo construido en el servidor (warning conservado, la superficie de máquina sigue completa).
- **Caché de prompt para cada locale (CAR-111)** — ambos pasos comparten UN encabezado de instrucciones en inglés estable byte a byte (el bundle de contexto + las instrucciones compartidas abren cada prompt, idéntico byte a byte en los 19 locales); la directiva de idioma, el JSON de scoring y el JD van en la cola sin caché. Un test fija prefijos estables idénticos byte a byte en todos los locales — el cache miss por locale (cached_tokens 0 en non-en) desaparece estructuralmente.
- **Runners de migración de datos (CAR-232/233)** — `POST /api/runners/report-dates` y `POST /api/runners/company-fix` (dry-run por defecto, apply con una copia .bak con marca de tiempo): fechas de los encabezados de informes reconciliadas con la fecha del nombre de archivo (368 filas anteriores a 2026-10-26), y celdas Company del tracker que contenían un nombre de fuente («hh» — 123 filas) o un título de rol (14 filas) resueltas al empleador desde el H1 de su informe. Primero dry-run; apply toca solo las celdas nombradas, con cirugía por línea.
- **Cabecera Permissions-Policy** — `camera=(), microphone=(), geolocation=(), payment=(), usb=()`: las superficies que esta app nunca usa quedan explícitamente denegadas (QA 2026-11-04).

### Notas

- **Deliberadamente no en esta versión (P2/P3 del programa de correcciones del 2026-11-04):** el mecanismo de placeholders `{{t:key}}` de la guía de ayuda y la localización de etiquetas de deep-link (colas del CAR-107), la limpieza del glosario del dashboard (cola del CAR-108), los agregados del mapa + geocodificación de área de hh.ru (CAR-105), el menú de cabecera del tracker para operaciones destructivas (cola del CAR-117), el blur de la cabecera del sitio + copy feedback (colas del CAR-132/141), la paridad README ar/pl/uk/vi y los fragmentos de diccionario por locale (cola del CAR-104). Están acotados y en cola — esta versión envía el conjunto obligatorio P0+P1.
- Las migraciones de datos de producción (fechas de informes, compañías del tracker, backfill de puntuaciones) son ACCIONES DEL PROPIETARIO: ejecutar el dry-run de los nuevos runners, revisar y luego aplicar — la herramienta llega aquí, los cambios de datos no se ejecutan automáticamente.
- El tag v1.267.0 sigue apuntando al commit de merge rojo — no se re-apunta; v1.267.1/1.267.2/1.268.0 son los vehículos de despliegue.

- Pruebas 7395 → **7510**; cobertura 98.49 línea / 90.31 rama.

## [1.267.2] — 2026-11-04

### Corregido

- **getro: el aviso de truncado nombra la página fallida y el recuento real de intentos (#6465)** — el recorrido del board reintenta los fallos transitorios por página a través del fetchJsonWithRetry compartido (429/5xx/red, backoff exponencial respetando Retry-After; el fetch por página era de un solo intento), y un fallo de página posterior tras ≥1 éxito registra el aviso con números de página 1-based («truncated at page 2 of 5»), las peticiones realmente hechas («after 3 attempts» — un rejection que no es objeto dice «an unknown number of attempts») y los parciales conservados. fetchJsonWithRetry ahora estampa err.attempts en cada rethrow y acepta un sleep inyectable para que los tests se salten el backoff de reloj.
- Pruebas 7395 → **7398**; ratchet de cobertura sin cambios (98.51 línea / 90.35 rama).

### Notas

- La sincronización del fork (career-ops @ `31a29b30`, 11 commits upstream) no necesita ningún otro cambio en web-ui: el resto de la cola es lado padre — la propia app web Next.js del padre (paleta Ctrl+K #6084, chequeo CLI de onboarding #6432), la redacción de los modos de entrevista ua (#6445 — llega con el padre desplegado), un pase de rendimiento de verify-ats (#6442 — implementación propia), commits de tests/CI/docs. La etiqueta v1.267.0 sigue apuntando al commit rojo del merge; v1.267.1 y este parche son los vehículos de despliegue.

## [1.267.1] — 2026-11-04

### Corregido

- **Reparación del tren de releases (los gates de CI de v1.267.0)** — la cadena de conteos de tests en PROJECT-CONTEXT ya no se rompe en la cabecera de v1.267.0 (el formato de flecha que matchea el eval grader), los prompts de QA se reorganizan (un prompt vivo por release, v1.266.0 archivado) y la cobertura por archivo se eleva por encima del ratchet 98/90: el renderizador de salario de applicantpro pierde un fallthrough inalcanzable (salaryRangeOf devuelve, de forma demostrable, undefined, {min}, {max} o {min,max}) con las ramas unilaterales ≥/≤ ahora fijadas a través del flujo de fetch, y la suite board-response-cache fija el bypass de no-store, el 304 suministrado por el llamador contra un board sin guardar y la expulsión en MAX_ENTRIES.
- Pruebas: el recuento en vivo es **7395** (las suites de la ola v1.266.0/1.267.0 llevan más specs de lo que las notas anteriores seguían — la cadena se re-ancla al nivel medido: 7392 tras la ola, + 3 pruebas de gate en este parche); cobertura 98.51 línea / 90.35 rama.

### Notas
- La etiqueta v1.267.0 se deja apuntando al commit rojo del merge — no se re-apunta (el servidor rechaza etiquetas re-apuntadas); v1.267.1 es el vehículo de despliegue.

- Reparación en parche del tren v1.267.0: gates de CI en verde, el árbol de código no cambió en lo sustancial.

## [1.267.0] — 2026-11-04

### Añadido

- **Cuatro nuevas fuentes de escaneo — GermanTechJobs, Darwinbox, Keka, ApplicantPro/isolved (registro 125 → 129 = 124 EN + 5 RU · 124 adapters)** — la segunda ola de parent-sync contra career-ops @ `7d8feb6d` (87 commits upstream). **GermanTechJobs** (#6346): RSS de todo el tablero en `germantechjobs.de/rss` (~626 elementos en una sola petición); el empleador es el último segmento ` @ ` del título — un título sin él se descarta, nunca se archiva bajo el tablero; selección solo mediante `provider:` explícito. **Darwinbox** (#6416): JSON `alljobs` sin autenticación detrás de `<tenant>.darwinbox.in`, el id de empresa sale de la URL de carreras, recorrido paginado por POST (50/página, `max_pages` 20/200) con el alto por página corta leído del propio recuento de filas de la fuente. **Keka** (#6199): dos peticiones — una shell de carreras con `redirect:'manual'` cuyo script nombra el UUID del feed (un tenant desconocido redirige 302 a `TenantNotFound.html` y se lee como un 404 con nombre), y después todo el inventario abierto en un único array embed-jobs. **ApplicantPro / isolved** (#6252): el `domainId` numérico del bootstrap y después `{success, data:{jobs, jobCount}}`; `jobCount > rows` avisa que la lista está incompleta; el opt-in `applicantpro: { fetchDetails: true }` enriquece desde JSON-LD con pausa de 250 ms.
- **Reutilización de respuestas de tablero vía ETag (#6105)** — dentro de un mismo escaneo, una respuesta de tablero obtenida en los últimos 15 minutos se reutiliza tal cual y las más antiguas se revalidan con `If-None-Match` (el 304 conserva el cuerpo); la clave de caché cubre método + URL + cabeceras de credenciales + cuerpo, las lecturas solapadas se pliegan sobre la promesa en vuelo, y `CAREER_OPS_HTTP_CACHE=0` / `_TTL_MS` lo anulan. En memoria por ejecución de escaneo (web-ui no tiene contrato de caché en disco) — desviación registrada.

### Corregido

- **Fechas en cuatro tableros (#6274)** — remoteok, remotive, workingnomads e IBM emiten ahora fecha de publicación, así que el filtro «Posted within» funciona allí; el timestamp naive de remotive se normaliza a UTC (su bug de edad por máquina estaba vivo), y el `_source` de IBM realmente pide `dcdate`.
- **Una clave mal escrita de portals.yml se rechaza (#6107)** — el escaneo EN lanza ahora un error con nombre (archivo + clave + sugerencia de la clave más cercana, Levenshtein ≤ 2) antes de cualquier petición, en lugar de ignorar en silencio `titel_filter:`.
- **getro sigue recorriendo más allá de un pin destacado antiguo (#6406)** — una oferta fijada caducada se sigue descartando, pero ya no corta la paginación; el recorrido termina en una página corta real.

### Notas

- Deliberadamente no hecho: el filtro de vistos del escáner RU no distingue idioma y su ruta de parseo de portals no pasa por la puerta de claves mal escritas (hand-offs registrados en la spec de la ola — ningún tablero RU emite aún filas por idioma); remoteok conserva su cadena de fecha con offset en lugar de normalizarla a UTC (su forma viva es determinista). Tests 7096 → **7243**; Playwright 173 pass / 0 fail / 1 opt-in skip; registro **129 = 124 EN + 5 RU · 124 adapters** (todas las puertas de recuento regeneradas desde el registro vivo).

## [1.266.0] — 2026-11-01

### Añadido

- **Las versiones por idioma de Personio dejan de comerse entre sí (CAR-223: parent #4789 + #5044 + #5285)** — la pila aplazada, ejecutada como release propio. **Lado de escaneo (#4789)**: `scan_history.dedup_include_language: true` (strict opt-in — con OFF es byte-idéntico) hace que las versiones por idioma de una misma oferta sobrevivan al dedup vía la maquinaria de variantes del historial de vistos (`languageFormsFromUrl` / `recordUrlVariant` / `isUnseenLanguageVersion`); la clave canónica elimina los parámetros `language/lang/locale`. **preferred_languages (#5285)**: ordena las filas de versiones de una oferta con la preferida primero (estable, orden de proveedor en empates) — independiente del interruptor (con OFF se conserva la versión preferida, con ON se conservan todas en ese orden), con un port `validatePreferredLanguages` de validate-portals. **Fan-out de personio (#5044)**: la página de carreras se pide sin el force `?language=en` (se honra el `?language=xx` propio del tenant) y emite una fila por versión de idioma con URLs `language` + `?language=<code>`; `dedupIncludeLanguage` añade peticiones por idioma (tope 5, con pausa); los fallbacks /xml y job-link sin cambios. **recruitee** gana la misma emisión `language` + `preferred_languages` (opts o entrada). Los helpers compartidos viven en `server/lib/language-preferences.mjs`.

### Notas

- Hand-offs registrados, deliberadamente no hecho: el filtro de vistos del escáner RU no distingue idioma y ningún tablero RU emite aún filas por idioma; el espejo cliente `url-key.js` y el cableado de validación de la ruta de portals siguen abiertos. Tests 7096 → **7203**; registro sin cambios 125 = 120 EN + 5 RU · 120 adapters.

## [1.265.0] — 2026-11-01
### Añadido

- **Dos nuevas fuentes de escaneo — Apple y Bulldogjob (registro 123 → 125 = 120 EN + 5 RU · 120 adapters)** — ola de parent-sync contra career-ops @ `fe857ecf`. **Apple** (`jobs.apple.com`, #5496 + #6196): el sitio es una app React Router SSR sin una API JSON utilizable, así que la fuente lee el blob de hidratación de la ruta de búsqueda ordinaria (`window.__staticRouterHydrationData`); el descubrimiento lo define la entrada (`apple.queries` con orden por relevancia + ejes `apple.teams`, sin valores por defecto — una entrada sin ninguno lanza error), las páginas se acotan con `max_pages` (2 por defecto, techo 50) con pausa de 200 ms, cada segmento de URL se codifica a prueba de surrogates y una oferta marcada **PIPE** por Apple lleva en el snippet la nota «puede ser un talent pipeline» — nada se filtra por ello. **Bulldogjob** (`bulldogjob.pl`, #6253): el tablero polaco tampoco tiene API JSON — los listados llevan `__NEXT_DATA__` (50/página, `totalCount`); el `careers_url` de la entrada es la búsqueda construida en el sitio (los filtros viven en la ruta), cada petición lleva un `/page,N` explícito y el recorrido se detiene en una página corta, el total declarado o `max_pages` (25 por defecto, techo 100) con etiqueta de truncamiento en tableros parciales.
- **Rework de la paginación de IBM (#6273)** — el recorrido fijo de 600 registros pasa a `max_pages` (20 por defecto, techo 300, override por entrada) con pausa de 200 ms entre páginas y reintento por página vía `fetchJsonWithRetry`; una primera página fallida lanza error, una página posterior fallida conserva lo recogido y nombra la página, y solo una página completa en el techo propio de la entrada avisa «raise max_pages».

### Corregido

- **justjoin fecha las ofertas por `lastPublishedAt` (#6254)** — el `publishedAt` de la API de candidatos avanza cada vez que el empleador refresca la oferta, así que la mayor parte del tablero llevaba la fecha de hoy y `max_posting_age_days` dejaba pasar ofertas de semanas; ahora gana la fecha de publicación anterior, con fallback cuando falta o no parsea.
- **jobvite pliega las filas que comparten un posting URL (#6127)** — un feed público devuelve una fila `<job>` por ciudad para un único detail URL; el parser conservaba la primera ciudad y contaba el resto como duplicados. Ahora los hermanos aportan solo localizaciones, unidas con ` · ` en orden de feed, se mantienen el primer título/fecha y «remote» se reevalúa sobre la localización unida.
- **Liveness: un rung para UltiPro (#6090)** — UKG no tiene endpoint JSON por oferta y responde 200 en las cerradas, así que las 57 ofertas UltiPro cerradas leían *uncertain*. La página de detalle incrusta el registro: `OpportunityIsClosed` true/false → expired/active, el aviso «opportunity unavailable» → expired, cualquier otra cosa queda para el navegador. **El banner de Built In «Sorry, this job was removed» es hard-expired (#6336)** — la página conserva el JD completo y el control APPLY; ahora gana el banner, y el badge hermano «Job removed» sin «sorry» no coincide.

### Notas

- Deliberadamente no hecho: la mitad parent-side del fix de jobvite sobre el compilador de localizaciones de scan.mjs (web-ui documenta el compilador USPS como no-port) y el campo `note` del padre para la pista PIPE de Apple (el job shape de web-ui no tiene `note`; viaja en `snippet`). Tests 7096 → **7135** (+39); Playwright 173 pass / 0 fail / 1 opt-in skip; coverage gate ≥ 98/89; registro **125 = 120 EN + 5 RU · 120 adapters** (todas las puertas de recuento regeneradas desde el registro vivo).
## [1.264.3] — 2026-11-01

### Corregido

- **Ola de endurecimiento de rate-limit (LOW nº 1–3 de `REVIEW-2026-10-31-v1.264.1`)** — `writeRateLimit()` (express-rate-limit@7.5.1, 60 req/min route×IP, 429 JSON + Retry-After) cubre ahora **los 47 endpoints de mutación** (antes 2): 9 guardas de `llmRateLimit` mal acotadas se sustituyen (`/api/config` — ¡reescritura de `.env`!, `PUT /api/batch`, `/api/batch/merge`, outcome, followup/seed, assessments, stats/snapshot, mock-interview/save, networking/save), 3 se apilan **antes** del bucket de LLM en las rutas más caras (`/api/evaluate`, `/api/deep`, `/api/auto-pipeline`) y 33 registros desnudos se conectan (editores CV/profile/modes, todas las escrituras del tracker, pipeline POST/restore/DELETE, jds, 7× `/api/run/*` con una sola edición del bucle, posting-guard, Playwright-PDF inline, portals toggle/health/track, discover, reports, export/docx, two-pager, career-plan, memory y las tres rutas DELETE). `/api/apply-helper` sigue en allowlist sin límite (cómputo local puro, fijado); 16 rutas puramente LLM conservan el bucket condicional de LLM por diseño. Un **tripwire de completitud** (`tests/rate-limit-coverage.test.mjs`, red-first con 27 desnudos) hace fallar el CI ante cualquier futura registro de mutación sin throttling.
- **`TRUST_PROXY` opt-in + validaciones rearmadas (LOW nº 1–2)** — `app.set('trust proxy', N)` acepta un **hop-count** del env (nunca boolean `true` — cifraría con el extremo izquierdo del XFF controlado por el atacante); sin valor por defecto, loopback conserva la degeneración documentada con clave por socket. `validate: false` pasa a un `writeValidateConfig()` dirigido: solo se desactiva `xForwardedForHeader` (el XFF de Caddy se ignora *por diseño* sin trust proxy); las demás validaciones — incluida `trustProxy` — vuelven a ser ruidosas, así que una futura configuración errónea `trust proxy: true` se manifestará como `ERR_ERL_PERMISSIVE_TRUST_PROXY` y no en silencio. El `keyGenerator` personalizado se eliminó deliberadamente: express-rate-limit ata sus validaciones de proxy al generador por defecto, y el aislamiento por ruta no cambia (un `MemoryStore` por llamada de fábrica).
- **La confirmación de copia de cvstart.org dura 2 s (CAR-141)** — el estado «Скопировано ✓» se mantiene ahora 2 segundos según el criterio de aceptación (antes 1,5 s), con pin red-first en `tests/site-copy-feedback.test.mjs`. Cierra el último criterio de CAR-141 reparable por agente; la regrabación del vídeo demo queda aplazada por decisión del propietario.

### Cambiado

- **La ayuda dice 19 idiomas (×19)** — las frases de §19 «Localizing the app» y §32 «Run it from OpenWorker» ya no van dos localizaciones por detrás: cada bundle dice ahora **19**, con தமிழ் y Tiếng Việt añadidos a cada enumeración en su propio estilo (ar lo hace con la cifra escrita «التسع عشرة»), y el resto «cả-17» del §32 de `vi.md` también queda corregido. Las puertas de estructura (33 H2 / 125+ H3) se mantienen byte-estables.
- **Higiene de estado** — `AGENTS.md` indica v1.264.2 / 7082 tests (antes v1.86.x / 1566); `PLAN.md` marca las entregas 1–7 como **Shipped** y su párrafo del tren dice docs ×19; el comentario de `StatsBar.astro` describe lo que `facts.adapters` really contiene (123 = total de fuentes, nombre histórico de la clave conservado); la cabecera de `i18n.js` dice 19 idiomas; el QA prompt v1.264.2 lleva la cobertura real (98.45/90.05) y la aritmética de Playwright (176 = 174 harness + 1 opt-in skip + 2 suites a nivel de script).

### Notas

- Deliberadamente no hecho: la **ola de parent-sync** según la port-list registrada sigue en BACKLOG — el fork debe sincronizarse primero past upstream `a9476866` (7 de los 10 commits de la lista aún no están en el árbol local del padre; IBM/UltiPro/Bulldogjob/apple con alcance S–M, personio language-dedup aplazado a su propia entrega). La regrabación del vídeo demo de CAR-141 queda aplazada conscientemente por el propietario («видео не надо пока», 2026-11-01).
- Tests 7082 → **7096** (+9 tripwire de cobertura + 5 trust-proxy); Playwright **173 pass / 0 fail / 1 opt-in skip** (+2 pines de chevron dentro de casos existentes); coverage 98.46 line / 90.10 branch; evals 14/0/1skip; registro sin cambios 123 = 118 EN + 5 RU · 118 adapters.

## [1.264.2] — 2026-11-01

### Corregido

- **Las cabeceras de grupo de la barra lateral se suman al contrato de truncamiento (CAR-219)** — las etiquetas de los toggles de grupo (`.nav-v2-toggle > span`) ahora truncan con elipsis y llevan un tooltip **localizado** a través del mismo mecanismo `syncLabelTitles()` que los elementos de navegación de CAR-203; el chevron nunca se encoge, el toggle sigue siendo clicable y el RTL se mantiene. Pin rojo primero en `tests/nav-v2.test.mjs` (+1 → 7082 tests).

### Cambiado

- **El texto de cvstart.org se envía en los 19 idiomas (CAR-220)** — `meta.helpDesc`, `helpTeaser.c1.desc` y `faq.a2` están traducidos en cada locale del sitio (en v1.264.1 eran solo EN por diseño); GitHub Pages ya sirve la copia mejorada en cvstart.org.
- **Higiene del backlog y de la revisión (CAR-221/222)** — los seis puntos «port when merged upstream» quedan cerrados: los siete PRs upstream están fusionados, cuatro puntos ya estaban portados y dos son del lado del padre. Aterriza `docs/reviews/REVIEW-2026-10-31-v1.264.1.md` (0 HIGH / 0 MED, tres seguimientos LOW registrados en BACKLOG) y queda registrada la **lista de puertos del parent-sync** (6 PORT / 3 VERIFY / el hueco de la fuente apple; cola upstream de 118 commits @ VERSION 1.38.0).

### Notas

- La corrección del sello-espejo del changelog (`92a05fcf`) viaja en este tag: cada espejo paginado de cvstart.org lleva ahora la versión del release que lo generó, así que el grader `site-build-after-fanout` por fin ejercita su lógica real en lugar de saltarse la prueba.
- Deliberadamente no hecho: limitar los POSTs mutantes restantes (LOW №3 de la revisión) y el acoplamiento de buckets con trust-proxy — quedan registrados en BACKLOG para la próxima ola de endurecimiento. CAR-141 (vídeo de demo) sigue siendo del propietario.
- Tests 7081 → 7082 (pin CAR-219); Playwright 176; registro sin cambios 123 = 118 EN + 5 RU · 118 adapters.

## [1.264.1] — 2026-10-31

### Corregido

- **Las píldoras de la barra lateral truncan con elegancia las etiquetas localizadas largas (CAR-203)** — el span de la etiqueta de navegación es ahora un ciudadano flex de pleno derecho (`min-width: 0` + `overflow: hidden` + `text-overflow: ellipsis` + `nowrap` en `v2-nav.css`), y `syncLabelTitles()` en `nav-v2.js` refleja la etiqueta **localizada** en el tooltip a través de la misma clave `data-i18n` (cero claves i18n nuevas) — la larga «Профинансированные компании» vuelve a ser legible al pasar el ratón en lugar de quedar recortada en seco por el `overflow: hidden` de la fila. El objetivo táctil de 44 px, el pintado del estado activo y el espejo RTL quedan intactos; pin rojo primero en `tests/nav-v2.test.mjs`.
- **Un único techo de evaluación de 480 s para todas las locales (CAR-218)** — el remote-QA de v1.264.0 captó evaluaciones transitorias `502 · 300 s · 0 ch` en `es` y `zh-CN` (la repetición puntual pasó, pero el muro era real). `EVAL_TIMEOUT_MS` es ahora `480_000` y `evalTimeoutMs(lang)` lo devuelve incondicionalmente — `GEMINI_EVAL_TIMEOUT_MS` y el auto-pipeline lo heredan. El presupuesto de **tokens** por locale de CAR-174 (16384 / 32768) sigue siendo la única división por locale.

### Cambiado

- **La FAQ de cvstart.org lleva los recuentos exactos de sources (CAR-217)** — `{sources} job-board sources: {sourcesEn} international boards plus {sourcesRu} Russian ones` se sustituye desde `facts.json`, generado a partir del registro vivo (123 = 118 EN + 5 RU), así que los números jamás pueden derivar; las locales que aún mantienen la redacción antigua `~{adapters}` siguen redondeando vía `adaptersRounded`. Las mejoras del texto EN vienen de regalo (`meta.helpDesc`, `helpTeaser.c1.desc`, `faq.a2` nombran el menú de comandos, el pipeline agrupado con undo y el tracker kanban).

### Notas

- Deliberadamente no hecho: las mejoras de texto i18n del sitio (`meta.helpDesc` / `helpTeaser.c1.desc` / `faq.a2`) siguen siendo solo EN en esta versión — las demás locales conservan una redacción correcta pero más redondeada hasta la siguiente ola de documentación (su `faq.a7` gana los placeholders de recuento exacto donde esté traducido). CAR-141 (vídeo de demo) sigue siendo del propietario; la rama sustituida `car136/m141` se eliminó con sus ideas registradas en la tarea de Linear (recuperables vía el tag `archive/car136-m141`).
- Tests 7041 → 7081 (pin CAR-203 + reescrituras del pin CAR-218); Playwright 176; registro sin cambios 123 = 118 EN + 5 RU · 118 adapters.

## [1.264.0] — 2026-10-31

### Añadido

- **Edición en línea del estado del tracker** — el badge de estado de cada fila de `#/tracker` es un `<select>` compacto con las etapas canónicas (de `GET /api/tracker/stages`, nunca una lista blanca hardcodeada). `POST /api/tracker/status` transmite el `set-status.mjs` canónico del padre bajo el candado de `applications.md` (lista blanca de estados vía `states.mjs`, paso a través de `--dry-run`/`--note`, 502 fail-soft con detalle saneado, spawn con array argv). El éxito actualiza la fila in situ (clase de tono + contadores de pestañas, foco conservado); el fallo revierte y muestra un toast. Las filas que el relay no puede direccionar — un estado desconocido editado a mano, un sentinela de backfill `#` — conservan el badge de solo lectura (correcciones route-review LOW; revisor: sin hallazgos HIGH/MED).
- **Advertencias del servidor visibles en cada página de IA** — `evaluate`, `deep`, `auto-pipeline` (página **y** modal), `career-plan`, `market`, `cv-studio` (humanize + tailor) ahora renderizan el array `warnings` del servidor (truncamiento de tokens de salida, deriva de idioma, correcciones de fechas) como una banda `badge-warn` (`role="status"`); el modal de auto-pipeline ya no pierde las advertencias del frame done. Nueva clave `llm.truncatedNotice` ×19.
- **Ola de cobertura (+111 tests)** — `routes/map.mjs` 100/94.9, `geocode.mjs` 96.3/92.9, `content.mjs` 99/84.9, `networking.mjs` 96.4/89.1, `sources/habr.mjs` 100/98.2 (nuevos `tests/cov-*-routes.test.mjs` ×3, `tests/sources-habr.test.mjs`); el suelo de ramas se mantiene en ≥ 90 %.
- **Paquete de cierre de Linear CAR-191…216** (`docs/reviews/2026-10-30-linear-car191-216-closure-bundle.md`) — cierre para el propietario listo para pegar, con SHAs de commit por CAR y comentarios de evidencia.

### Corregido

- **Fuente de scan Trudvsem** — una página vacía (`results: {}`, también «pasado del final») ya no mata todo el scan (cero filas, limpio); los sobres de error de la API (HTTP-200 con `status: 500`) lanzan con el texto de la propia API; la paginación recorre offsets de **registro** (antes índice de página — páginas duplicadas en silencio, ~52 vacantes en lugar de cientos); el recorrido se detiene antes de la zona de fallo de deep-offset de la API (`offset × limit ≥ 10000`). Verificado de extremo a extremo en vivo.
- **habr** — títulos/empresas se limpian de etiquetas **después** de decodificar entidades (paridad con hh.mjs): un `&lt;script&gt;` en el título de una tarjeta ya no puede llegar a las filas del scan como markup vivo; los `>>` legítimos en títulos sobreviven.
- **PUT /api/profile (ruta en crudo)** — un bloque `candidate:` sin un `full_name` no vacío se rechaza, en la misma línea que la ruta de fusión de campos (antes persistía `full_name: null`).
- **Veracidad de los hints** — `.doc` se retira de la lista de aceptación de subida de CV y `cv.uploadHint` ×19 (el parser nunca lo admitió); `config.openaiModelHint` ×19 nombra `gpt-5` (el servidor mapea a él cualquier id `*-codex`); `config.anthropicModelHint` ×19 y el **valor por defecto de Anthropic** ahora reflejan los niveles del padre — por defecto `claude-sonnet-5-5`, premium `claude-opus-5-5`.
- **Enlace a la documentación de Claude Code** → `code.claude.com` (la antigua URL `docs.anthropic.com/en/docs/claude-code` lanzaba TypeError en la puerta de enlaces).
- help ×19: la viñeta de densidad de fila ha desaparecido (el toggle salió de la UI en v1.263.0) y 18 familias de spans `**bold**` rotos quedaron reparadas — más la clase de fuga del renderizador corregida ×19 (segunda línea en blanco tras cada tabla-antes-de-párrafo; el glifo de tubería fuera de las celdas de negrita): **0 `**` literales en el render de los 19 bundles de ayuda**.

### Notas

- **El modelo por defecto de Anthropic cambió** a `claude-sonnet-5-5` (el nivel estándar del padre). Los despliegues que dependían del antiguo valor por defecto silencioso (`claude-sonnet-4-6`) se actualizan automáticamente — fija `ANTHROPIC_MODEL` en `.env` para evitarlo.
- Deliberadamente no hecho: los dos detalles LOW de la revisión quedan abiertos a propósito (el select en línea no refleja la degradación `movesReady` del kanban — el toast honesto en cada fallo es el comportamiento elegido; la rama `code: 'timeout'` sigue cubierta por el contrato del fake-writer, no por un test de >30 s). CAR-141 (vídeo de demo) sigue siendo del propietario.
- help ×19 recibió la pasada de prosa post-lanzamiento (viñeta de densidad fuera, clase de fuga del renderizador corregida) en `main` después de que v1.263.0 saliera — esta versión es la primera etiqueta que la lleva.
- También en esta etiqueta: la base del chip de evidencia (parsers de informes + insignias de vista), el runner fix-report-links (`POST /api/runners/report-links`, tarjeta «Reparar» en `#/health`) y la estimación/confirmación de coste del lote con registro de uso — llegaron a main entre el corte de rama y la etiqueta.

Tests 6905 → 7041 (+136) · Playwright 176 (173 pass / 1 opt-in skip) · cobertura 98.5 % líneas / 90.1 % ramas · registro sin cambios: 123 sources = 118 EN + 5 RU · 118 adapters.

## [1.263.0] — 2026-10-30

### Añadido

- **Capa de pulido de movimiento** — nuevo `motion.css` (la última hoja de la app): entradas de modal/popover (escala .97 + fade, 130–180 ms), spring-in de toast + estado suave de salida, spring de pulsación del theme-toggle, escala .97 en la pulsación de chip/tab, infraestructura de stagger (pasos de 50 ms, tope 12), fade `.page-enter` en cambio de ruta (router), transiciones de halo de foco en chips/tabs. Toda regla es segura con `prefers-reduced-motion` (el movimiento baja a none; la opacidad y el color se mantienen).
- **Corrección táctil** — 68 reglas de hover-lift iban sin guardia: los dispositivos táctiles se quedaban con una tarjeta "levantada" atascada tras un tap. Todos los hovers de transform están ahora bajo `@media (hover:hover)` (neutralizador de motion.css), y el lift de tarjeta se aplica solo a tarjetas genuinamente interactivas (`.card:has(a)`, `a.card`, `button.card`, `[role=button].card`) — nada más de affordance falsa en tarjetas estáticas.
- **A11y: cada control tiene un nombre programático.** El nuevo helper `A11yDump` nombra los 16 volcados de salida LLM de solo lectura; 12 campos solo con placeholder (CV Studio ×6, config ×2, búsqueda de scan, select de score del tracker, nota de outcome, editor de plan, URL de auto, bug report) recibieron `aria-label`s; la puerta `a11y-form-wires` ahora lo exige para toda la clase (antes 26 sitios sin nombre, ahora 0 + allowlist con razones documentadas).

### Corregido

- **#/scan**: la cabecera pegajosa de la tabla ya no pinta sobre la búsqueda de la topbar al hacer scroll por debajo de ella (su z igualaba al de la topbar y el DOM posterior ganaba — ahora derivada de tokens, por debajo); los inputs de "Зарплата от/до" vuelven a tener tamaño normal (una regla flex de `.v2-scan-bar .input` se colaba en el flex de columna del popover y ponía flex-basis 200 px como ALTURA — ahora con ámbito `>` + guardia de popover); el botón de alternar densidad se elimina por decisión del propietario (la fontanería se conserva, claves i18n eliminadas ×19).
- **Endurecimiento del deploy workflow (F1–F6)**: la entrada `provider` se valida por charset antes de cualquier empalme en shell; los diagnósticos de hermes redactan valores (filtro de claves case-insensitive + máscara de valores + corte a 80 caracteres en los tres sumideros, `?token=` también enmascarado); el paso de hermes respeta `inputs.app_dir`; public_url con puerta https; la guardia anti-downgrade tiene 6 pins ejecutables (sin defaults, orden guardia-antes-de-Deploy, regex estricta de refs).
- **Cola de revisión, rojo primero**: el viaje de ida y vuelta de la barra invertida en la importación CSV (reimportar vuelve a deduplicar), strip de `<head>` de cv-voice 4827 ms → 13 ms, `statedYearsMin` calculado perezosamente, TOCTOU de captura del posting-guard, wildcard CN de MiniMax, salto de tokens deel, guardias de tamaño del picker de importación antes de leer. Modal de importación: nav-guard armado, input de archivo eliminado al cancelar, lectura de duplicados con guardia, `num` vía reduce.
- **Lote UX del propietario**: ritmo vertical del hero del dashboard (los hijos de nivel inline se pegaban en una sola caja de línea); desplazamiento de −8 px de la fila activa del TOC de ayuda (canal en línea por fila + columna de número); drawer móvil (cierre ✕ visible, reset de scrollTop, el fade fantasma de --paper bajo la guardia `.has-hud`); la página de docs-assistant ya no desborda con una URL larga en una respuesta (cadena de `min-width` del grid + `overflow-wrap: anywhere`); «Недавние» explicado (hint) + borrable; el Save de career-plan se rearma tras una carga fallida; el prefill de URL de evaluate ya no quema una llamada LLM con el placeholder de pegado; el Enter de auto-pipeline respeta la composición IME.
- **Contraste (auditoría WCAG, 296 pares)**: gradiente del docs-fab 2.43 → 6.4:1, toast.success → par ok-soft (1.75 → AA en oscuro), btn-dark del banner → giro a `--ink`, variantes claras de scan-logbtn/reposts-badge/fab-chip/close, y bordes de controles de formulario a 3:1 (`--cv3-input-line`, WCAG 1.4.11 — antes 1.2:1).
- **Barrido visual**: el estado vacío del tracker es una tarjeta a todo el ancho (antes se recortaba dentro de la tabla de 760 px a 390); la línea de la consola de scan elipsifica en vez de recortarse a medias; el FAB flotante de chat ya no tapa contenido a 390 (objetivo de 44 px, inset 12); el estado vacío «Application statuses» del dashboard sigue el patrón v2-empty; el hint «?» de stats recibe un divisor + objetivo de 44 px; la pestaña Input de career-plan explica dónde aterriza el resultado; markdown del §1 de ayuda (18 spans de negrita rotos).

### Cambiado

- **Azul de acento → rojo carmesí (petición del propietario, coherente con el logo, hue 15)** — 5 tokens cv3 × 3 bloques de tema; el texto de la burbuja de chat de `docs-assistant` cabalga sobre `--accent-ink` (antes #fff literal, 2.39:1 en oscuro); el lavado de funded cabalga sobre `--accent-soft`. Danger se queda en hue 25 con sus propios tratamientos.
- Docs: conteo de la tabla de pruebas del README ×17 (un drift de la era v1.248), §1 de ayuda + 18 spans de markdown, «118» de ayuda fr/it/ta, precios de proveedores CHECKED_ON 2026-10-30, hechos de HANDOFF/CONTEXT/TRACEABILITY.

### Notas

- Deliberadamente no hecho: el rework del barrido de skeletons se queda fuera (el contrato car112 fija el fade actual al pie de la letra); el crossfade del icono del theme-toggle sigue siendo un swap de `display` (el contrato Playwright del theme-toggle lo observa); la escala de `.btn:active` no se duplicó (la posee app.css); el stagger de movimiento es solo infraestructura — las teselas del dashboard lo adoptan más adelante; la prosa de help ×19 (mención de densidad, markdown del §1, «118») viaja en el próximo fan-out.
- Evidencia remote-QA completa: spot de ja en verde (376 s / A–G ✓) sobre v1.262.4; en/it en verde antes, en la era token-dense.

Tests 6869 → 6905 (+36) · Playwright 176 · cobertura 98.4 % líneas / 89.9 % ramas · registro sin cambios: 123 sources = 118 EN + 5 RU · 118 adapters.

## [1.262.4] — 2026-10-30

### Corregido

- **ja se une a las locales densas en tokens para evaluación** (`ja` → el techo de 32768 tokens + el reloj de 480 s). La re-corrida puntual de 5 locales en prod v1.262.3 separó los cuatro timeouts `502 · 300 s · 0 ch` de la noche en transitorios y deterministas: ar (250 s), ko (291 s) y zh-CN (259 s) pasaron sus re-corridas, el drift de lenguaje puntual de ru no se repitió — pero `ja` chocó dos veces con el techo estándar con cero salida (la corrida completa ×19 40981578549 y la puntual 41012725839). La misma clase de forma que it/pl. Pin rojo primero: `evalMaxTokens('ja') = 32768`, `evalTimeoutMs('ja') = 480_000`, las demás locales mantienen 300 s.

### Notas

- Deliberadamente un parche de propósito único: el arreglo de `ja` es el único cambio que trae esta versión — no empaqueta nada más. ar/ko/zh-CN se quedan en el techo estándar según la evidencia de esta noche (pasan; los fallos de la noche fueron transitorios de carga del proveedor), y el drift de ru fue un flake de generación puntual.

Tests 6868 → 6869 (+1) · Playwright 176 · registro sin cambios: 123 sources = 118 EN + 5 RU · 118 adapters.

## [1.262.3] — 2026-10-30

### Corregido

- **pl se une a las locales densas en tokens para evaluación** (`pl` → el techo de 32768 tokens + el reloj de 480 s). La remote-QA completa en prod v1.262.1 pilló la evaluación polaca muriendo en el techo estándar — `502 · openrouter · 300 s · 0 ch` — y la re-corrida puntual despachada con v1.262.2 lo reprodujo exactamente (corridas 40960568766 y 40968958062): 18/19 locales pasaron A–G, `it` terminó en 302 s dentro del reloj token-dense de 480 s, y `pl` chocó dos veces con el muro con cero salida. Un timeout determinista, no un flake — la misma clase de forma que movió a `it` en v1.262.1. Pin rojo primero: `evalMaxTokens('pl') = 32768`, `evalTimeoutMs('pl') = 480_000`, las 18 locales estándar mantienen 300 s.

### Notas

- Deliberadamente un parche de propósito único: el arreglo de `pl` es el único cambio que trae esta versión — no empaqueta nada más; el contenido de la cola de revisión de v1.262.2 salió por separado.

Tests 6867 → 6868 (+1) · Playwright 176 · registro sin cambios: 123 sources = 118 EN + 5 RU · 118 adapters.

## [1.262.2] — 2026-10-30

### Corregido

- **Cola de la revisión por oleadas — 7 hallazgos de severidad baja, cada uno rojo primero.** El viaje de ida y vuelta de la barra invertida en la importación CSV: una `\` en una celda se escribía duplicada y se leía duplicada, así que reimportar el mismo CSV se saltaba el dedup de company+role y podía crear una fila duplicada — el lector ahora desescapa `\\` tras el split (el ciclo escritura→lectura es sin pérdidas, la reimportación deduplica). El strip de `<head>` de cv-voice era cuadrático con etiquetas sin cerrar — 4827 ms → 13 ms en la entrada de 64 KB que la ruta topa. `statedYearsMin` ejecutaba el parser completo de años para cada oferta de cada fuente aunque `years_min` no estuviera configurado — ahora es perezoso, los segundos de CPU por escaneo grande desaparecen. Una captura borrada entre readdir y statSync tumbaba el listado del posting-guard (TOCTOU — los archivos desaparecidos se saltan). El default CN de MiniMax solo reconocía `api.minimax.cn` exacto — cualquier base URL `*.minimax.cn` recibe ahora el modelo CN. Los tokens `$` de Deel que no son refs hex ya no se cuelan en el snippet como literales. El picker de importación comprueba `file.size` ANTES de `file.text()` — el tope de servidor de 512 KB respondía 413 solo después de que el navegador hubiera parseado un archivo posiblemente enorme — con un toast localizado `import.tooLarge` ×19.
- **Endurecimiento del deploy workflow (revisión de workflows F1–F6).** `provider` era la única entrada interpolada en la shell remota sin validación de charset — una `'` en el valor rompía las comillas y ejecutaba código arbitrario en prod; ahora se lista en blanco `^[A-Za-z0-9_-]+$` antes de cualquier empalme, y el grep de la guardia de clave ya no puede pasar en falso. El paso de diagnóstico de hermes imprimía journalctl crudo + volcados de units al log público; su filtro se perdía los `*_API_KEY=` en mayúsculas y no enmascaraba nada — ahora un redact compartido case-insensitive + enmascaramiento de valores + truncado a 80 caracteres en los tres sumideros, y las query strings `?token=` también se enmascaran. El paso de hermes ignoraba `inputs.app_dir` y hardcodeaba `/opt/career-ops/src/.env`. `public_url` llegaba a curl sin comprobación https (inyección de opción mediante un `-` inicial). Y la guardia anti-downgrade — el arreglo del incidente v1.238.0 — no tenía puerta ejecutable: seis pins nuevos en ci-workflows (refs sin defaults, la guardia corre antes de Deploy, regex estricta de refs).
- **Cola del modal de importación (revisión SPA).** El modal arma la misma guardia de navegación que el modal de outcome — alejarse de la página ya no lo deja huérfano encima de otra vista. El input de archivo oculto se elimina en `cancel`, no solo en `change` — los cierres repetidos ya no filtran inputs a document.body. `plan.duplicates` se lee por la forma con guardia en la vista previa. La asignación de `num` del tracker usa `reduce` en lugar de `Math.max(...spread)` — el spread alcanza el límite de argumentos alrededor de ~100k filas.

### Cambiado

- Docs: la viñeta «118 EN adapters» de la guía de help ahora lleva el conteo en fr/it/ta (las otras 15 locales ya lo tenían). Los precios de los proveedores en cvstart.org se reverificaron contra las páginas oficiales de precios — los cuatro sin cambios, CHECKED_ON → 2026-10-30. Un barrido de deriva post-release arregló 42 líneas obsoletas de conteo/versión entre README ×19, CONTEXT.md, CLAUDE.md y los manuales SDD (restos de la era 109/104 y de la v1.262.0).

### Notas

- No-acción deliberada: el `window.confirm` nativo de cv-studio (era CAR-179) se queda — convertirlo a `UI.confirm` es trabajo posterior, no un ítem de parche; el tooltip de frases hechas `<mark title>` sigue siendo solo tooltip (suelo de a11y aceptable); `remote-qa.yml` conserva `cancel-in-progress: true` — re-despachar sustituye deliberadamente una regresión en curso.
- remote-QA completo en prod v1.262.1: routes ×19 ✓ · site ×19 ✓ · links ✓ · LLM en vivo 18/19 locales A–G ✓ — `pl` pilló un único timeout de proveedor `502 · 300 s · 0 ch` (no es territorio denso en tokens; la re-corrida puntual viaja con este release).
- Tests 6841 → 6867 en la rama de release (6864 pass / 0 fail / 3 skip, +26 vs v1.262.1) · Playwright 176 · cobertura 98.42 % líneas / 89.94 % ramas · registro sin cambios: 123 sources = 118 EN + 5 RU · 118 adapters.

## [1.262.1] — 2026-10-29

**El parche de evaluación en italiano: `it` se une a las locales densas en tokens (techo de 32768 tokens + reloj de 480 s) después de que la era OpenRouter la pillara cortando el informe justo antes del bloque SCORE_SUMMARY — y la herramienta de cambio de proveedor que hizo posible el diagnóstico llega en el deploy workflow.**

### Corregido

- **Evaluación en `it` cortada antes de SCORE_SUMMARY (cola de CAR-190)**: remote-QA 40928864980 (primera corrida con los créditos recargados) — una evaluación en `it` corrió 264 s y volvió con 15 045 caracteres y `tok ~15635` en el techo de 16 384: bloques A–G intactos, `---SCORE_SUMMARY---` desaparecido. La misma clase de forma que le ganó a `ta` su techo en v1.261.1 (CAR-174). `it` entra en `TOKEN_DENSE_EVAL_LOCALES` (`ta`, `hi` → `ta`, `hi`, `it`): se aplican tanto el presupuesto de 32 768 tokens como el reloj de 480 s, y `/api/evaluate` + auto-pipeline siguen sobre la única fuente de verdad en `llm.mjs`.
- **Informe en en sin bloques — un flake de generación puntual**: en la misma corrida una única evaluación en `en` volvió con el idioma correcto pero **sin ninguno** de los bloques A–G; una re-corrida dirigida pasó limpia (21 091 caracteres, A–G ✓). No se añade al conjunto denso en tokens — un flake no es un historial.

### Añadido

- **Deploy workflow: `mode=hermes` y `mode=provider`** (cola operativa de CAR-190): `mode=hermes` reinicia la pasarela Hermes e imprime un diagnóstico completo (unit file con los secretos limpiados, listeners antes/después, journal de sudo, sondas por puerto, la propia vista de `HERMES_BASE_URL` de la app, saldo de créditos de OpenRouter); `mode=provider` cambia `LLM_PROVIDER` con una guardia de presencia de clave (se niega cuando falta el `*_API_KEY` del proveedor destino) y reinicia la app — así fue como prod pasó a `openrouter` cuando los créditos de Hermes se agotaron en pleno vuelo. La guardia de refs del deploy-mode solo se valida para `mode=deploy`, así que los despachos de recon/verify vuelven a funcionar (el cambio de la era v1.261.3 de inputs requeridos los había silenciado).

### Notas

- No-acción deliberada: `en` **no** se añade al conjunto denso en tokens — un informe sin bloques es un flake de generación, no un historial de volumen.
- No-acción deliberada: la directiva de idioma reforzada de ta **no** se extiende a `it` — no se observó deriva de idioma en italiano.
- No-acción deliberada: grabar el nuevo vídeo demo de UI-v2 sigue siendo cosa del propietario (CAR-141) — la landing ahora incrusta vía `youtube-nocookie.com` de todos modos.
- Tests 6841 → 6841 en la rama de release.

## [1.262.0] — 2026-10-29

**El minor de funciones upstream: el board de empleo Deel se une al escáner (registro 123), el CSV de otro tracker se importa directamente en `#/tracker`, la verificación de integridad del JD del posting-guard y el chequeo de voz del CV aterrizan como relays/lints, el escáner aprende un filtro de años de experiencia, y los botones de Apply en siete idiomas más dejan de leerse como ausentes — además, el modelo por defecto retirado de MiniMax se reemplaza y los reposts dejan de fabricarse entre fuentes.**

### Añadido

- **Fuente del board Deel (CAR-184)**: registro **123 fuentes = 118 EN + 5 RU · 118 adaptadores** — autodetecta boards de tenants `jobs.deel.com/<slug>` (Klarna y otros); el payload flight de Next.js trae todo el inventario en una sola petición (títulos, ubicaciones, modalidad, fechas, descripción), la ruta `/api/` prohibida jamás se toca, y un tenant que publica sus carreras en otro lugar responde con una redirección que la fuente rechaza **por nombre**; la compensación se deja deliberadamente sin mapear (importes sin intervalo de pago serían una adivinanza); gates de recuento ×5 + help §17 ×19.
- **Importación CSV del tracker (CAR-181)**: `POST /api/tracker/import-csv` con vista previa de dry-run y un commit bajo lock — entrecomillado RFC-4180, fechas en formatos ISO / día-primero / nombre de mes, etapas de trackers ajenos plegadas hacia los estados canónicos (una etapa desconocida aterriza como Evaluated con una nota, nunca se descarta), dedup por URL de publicación normalizada leída de la celda del enlace markdown o de la columna Notes, límites de 512 KB / 2000 filas; `#/tracker` gana un botón Import CSV con modal de vista previa, i18n ×19.
- **Relay del posting guard (CAR-182)**: `POST /api/runners/posting-guard` — la compuerta determinista y sin LLM de integridad del JD del proyecto padre, resuelta por número de informe mediante la regla de prefijo de las capturas de `jds/` (con relleno o sin él, comparada como entero) o una ruta saneada explícita; el hijo recibe solo argv, un techo de 30 s y un contrato fail-soft; una acción «Posting guard» en `#/reports/:slug` renderiza los hallazgos, i18n ×19.
- **Chequeo de voz del CV (CAR-188)**: 27 frases hechas de currículum (`passionate about`, `proven track record`, `leveraged`, `spearheaded`, `delve`…) más heurísticas de guiones (un rango de años como 2022–2024 no es señal; `20–30%` sí lo es) como un `POST /api/cv-studio/voice-check` de solo lectura y una tarjeta `#/cv-studio` que resalta las coincidencias exactas; la lista de verificación de Tailor crece hasta seis invariantes; i18n ×19.
- **Filtro de años de experiencia del scan (CAR-180)**: el parser jd-years (65 formulaciones, nunca descarta cuando no está seguro) lee el mínimo declarado en las descripciones de las ofertas, una nueva opción `years_min:` de portals salta las ofertas sin cualificación suficiente como `skipped_experience` (un estado de historial observacional que jamás fija una URL), y `yearsMin` viaja en el snapshot del scan para una futura UI.
- **Controles de Apply en siete idiomas más (CAR-185/189)**: vietnamita `Nộp đơn ứng tuyển`, búlgaro `Кандидатствай`/`Кандидатстване`/`Външно кандидатстване` (el sustantivo anclado al inicio de la etiqueta — los enlaces a artículos de consejos no son Apply), neerlandés `Solliciteer`/`Solliciteren`, español `¡Apúntame!`/`Postularse` (etiquetas, no el verbo — los enlaces de FAQ dejan de importar), chino `申请职位`/`投递` (anclado al control completo) — las ofertas activas de esos boards dejan de leerse como `no_apply_control`.

### Corregido

- **Modelo por defecto de MiniMax (CAR-187)**: el `MiniMax-Text-01` retirado como defecto se reemplaza por `MiniMax-M3.1-Flash` en `api.minimax.io` y `MiniMax-M3` en `api.minimax.cn`; la URL base queda anclada al proveedor (un host ajeno al proveedor se rechaza en runtime y la clave jamás llega hasta él); la ayuda de ajustes ×19 nombra los nuevos defectos.
- **Los reposts exigen la misma fuente (CAR-186)**: un rol publicado en LinkedIn y en el Greenhouse del empleador ya no se reporta como repost — los clústeres ahora se dividen por `sourceHost()`, que pliega subdominios regionales solo en sitios conocidos (`de.linkedin.com` ≡ `www.linkedin.com`, pero `ca.example.com` queda aparte), pliega los alias de host de Greenhouse en una sola fuente y elimina un punto final suelto.
- **Deriva de idioma en evaluaciones en tamil (CAR-183)**: una directiva de tamil reforzada vive ahora en la cola volátil del prompt junto al presupuesto de volumen (el hueco de CAR-174) — los informes de remote-QA vuelven a aterrizar en tamil tras la deriva intermitente vista en v1.261.2.

### Notas

- No-acción deliberada: el relay del posting-guard se entrega en fail-soft — el fork todavía **no** lleva el `posting-guard.mjs` del proyecto padre (el PR upstream #6146 sigue abierto), así que el endpoint responde `{available:false, reason:"script-not-found"}` hasta que un sync del padre lo traiga.
- No-acción deliberada: `yearsMin` **no** se expone como chip de UI en `#/scan` en este release — el campo viaja en el snapshot y el filtro vive solo en la configuración de portals.
- No-acción deliberada: los cambios de Machine Summary de modes/reports upstream (#6161/#6160/#6157) **no** se portan — llegan con el proyecto padre desplegado, no como mirrors de web-ui.
- Tests 6734 → 6841 en la rama de release; la clave de dedup del escáner no se toca (el comportamiento de normalización de URLs **no** cambió).

## [1.261.3] — 2026-10-28

**El parche de cierre de diseño: fase 3 del diseño Lovable (densidad + retirada completa del coral), el host-pool del scan (32 empresas, 10 por host), seis correcciones de location en proveedores upstream, la fuente Trakstar Hire (registro 122), undo + guarda de cambios sin guardar en CV Studio — más las correcciones P3 de la regresión final y la paridad de documentación.**

### Corregido

- **Etiqueta «related» de los clústeres del mapa 3.16:1 → 4.68:1 (ambos temas)**: el `--map-score-mid` claro se oscureció a `#567b75` (el `#5f7f7a` sugerido solo medía 4.37 — hacía falta un paso más oscuro); el lado oscuro ya estaba en 4.98:1, intacto. Pin rojo-primero en `map-cluster-visual`.
- **Anillo de foco del skip-link**: el último contorno literal `#ff385c` → `var(--accent-c)` — los 78 anillos de foco siguen ahora el token de acento.
- **Topología de acento de `.tab-btn.is-active`** (#584, fase 3): el control mezclaba tres familias de color (tinte coral + texto danger + borde azul); ahora un único par accent-soft.
- **Correcciones de location en proveedores upstream ×5 (#580, CAR-176)**: flag `Fully Remote` de workday (no es un lugar), fan-out de telecommuting de workable + estado solo cuando no hay ciudad, coma final de successfactors, frontera de palabra para remote en lever, etiquetas con prefijo `Location` en icims.
- **http-json: sin reintento en un timeout agotado (#580)** — un aborto por deadline es no transitorio en ambos helpers de reintento (upstream midió ~94 s en un board de Ashby con 30 s×reintentos).
- **Paridad de documentación (#587)**: los últimos contadores de la era 17/18 en HANDOFF/CONVENTIONS/README (uk recibió su sección Локалізація que faltaba; la historia de § extendida hasta §32/§33 — aritmética de 33 H2 verificada).

### Añadido

- **Fase 3 del diseño Lovable (#584)**: tokens de densidad activos — filas de tabla ≈32px, controles 30px, chips 24px (excepción de espaciado WCAG 2.5.8); cada residuo rgba coral movido a pares cv3 (`.dash-hero`, `.badge-bad`, halos, `.tab-btn.is-active`); `--ease-out` declarado, TOKEN_HANDOFF vacío; contrato `.callout--ok/--danger`.
- **Fuente Trakstar Hire (#583, CAR-177)**: registro **122 fuentes = 117 EN + 5 RU · 117 adaptadores** — anclado al host jsapi.recruiterbox.com, recorrido por offset con paradas cortas/vacías/repetidas, parciales conservados, etiquetado `trakstarTruncated`; gates de recuento ×5 + help §17 ×19.
- **Host-pool del scan (#579, CAR-178)**: hasta 32 empresas en concurrencia, con tope de 10 por host (patrón keyed-limiter de upstream) — snapshot byte a byte idéntico a la ejecución secuencial (gate rojo-primero con mock de tiempos).
- **Undo + guarda de cambios sin guardar en CV Studio (#582, CAR-179)**: pila de undo acotada (30) sobre los resultados de ejecuciones de IA con `Cmd/Ctrl+Z` seguro en teclados no QWERTY, guarda de cambios sin guardar al salir de la ruta (dirty por live-probe, confirm/rewind/beforeunload), i18n ×19.
- **Correcciones de proveedores upstream probadas ×17** (parte de CAR-176); el resumen de remote-QA nombra las fuentes de escaneo que fallan + `tok ~N` por eval (#567, ya en v1.261.2 — la observabilidad se usó para el triage de este release).

### Notas

- **El acento es ahora azul** (concepto Lovable): acciones primarias/estados activos/anillos de foco siguen `--cv3-accent`; el rojo queda reservado para danger (`.btn-danger`, `toast.error`, texto de danger). El coral sobrevive solo en el asset PNG del logo (decisión del propietario).
- **Densidad**: filas de tabla ≈32px / controles 30px / chips 24px — excepción de espaciado WCAG 2.5.8 documentada; el canary de 44px de v1.26.1 se reescribió sobre el contrato de tokens.
- CodeQL: las 10 alertas abiertas cerradas (4 descartadas como FP con justificación: clases documentadas llmRateLimit/atomicWrite; 6 corregidas en el código fuente).
- Tests 6655 → 6734 en la rama de release; ningún comportamiento de fuentes de escaneo cambió aparte de la nueva fuente Trakstar.

## [1.261.2] — 2026-10-28

**El parche de estabilidad + pulido: la caché de geocodificación sobrevive a un crash a mitad de escritura (CAR-173), UI.md renderiza continuaciones de viñetas y listas anidadas, las fugas de claves en el texto renderizado de los archivos de help quedan cerradas ×17, evaluate recibe un techo de tokens por idioma para ta (CAR-174), el chrome RTL se refleja mediante propiedades lógicas (85 hallazgos), las capturas del mapa se reencuadran ×19 y los clústeres del mapa pasan el contraste en oscuro — más la primera fase de la integración de diseño Lovable (hoja pasiva `tokens-v3.css`), backfill de documentación (revisión de release + specs) y exenciones de cobertura por varianza de nodos de CI.**

### Corregido

- **Pérdida de la caché de geocodificación por escritura rasgada (CAR-173, #562)**: ambas rutas de vaciado (insert-flush con debounce, exit-flush) escribían `.cache/geocode.json` con un `writeFileSync` desnudo — truncate-then-write — así que un crash, OOM o SIGKILL a mitad de escritura dejaba un archivo rasgado y el `JSON.parse` del siguiente arranque lanzaba, descartando en silencio **toda la caché persistente** (semanas de presupuesto de Nominatim), no solo la del día. Ambos puntos de escritura pasan ahora por `file-lock.mjs::atomicWrite` (temporal en el mismo directorio → rename → unlink en caso de fallo) — el mismo contrato que FULL-R1/FULL-M1 aplicaron a `pipeline.md`, `cv.md`, `profile.yml`, `career-plan`, la entrada de batch y memory. La maquinaria de vaciado de CAR-142 en sí (insert-flush con debounce, exit-flush, apagado acotado) quedó verificada intacta rojo→verde: los tests (a)/(b) fijan que los inserts llegan al archivo dentro de la ventana `GEOCODE_SAVE_MS` y que este sigue siendo JSON válido; (c) es una puerta de mecanismo más ejecuciones conductuales de ambas rutas de vaciado que afirman que no queda basura temporal y que el archivo es parseable.
- **Continuación de listas en UI.md (#563)**: el manejador de listas solo consumía líneas `- `/`* ` consecutivas, así que una línea de continuación indentada tras una viñeta caía fuera del `<ul>` emitido y la pasada de párrafos se saltaba el fragmento — la continuación se fugaba como prosa cruda con marcadores `**`/backticks literales (~95 tramos colgantes por locale en los archivos de help; en.md 95, ru.md 104). Una línea de continuación — espacio en blanco inicial, no un bloque nuevo (encabezado, viñeta, placeholder de fence envuelto en NUL, en blanco) — se une ahora al `<li>` anterior como texto unido con `<br/>`, con `inline()` ejecutado por línea para que los marcadores de énfasis nunca se emparejen a través de la unión; la guarda del placeholder de fence es por primer carácter NUL, no por coincidencia de token desnudo. Las viñetas anidadas `  - `, las listas numeradas, los fences dentro de listas y los encabezados dentro de listas siguen siendo un hueco documentado aparte (próxima ola de docs).
- **Fugas de claves en el texto renderizado de help ×17 (#561)**: remote-QA encontró 85 claves i18n crudas visibles en el help renderizado (causa raíz probada con repro: el mismo consumo de viñetas de una sola línea de UI.md — una continuación ajustada emitida como texto crudo mantenía sus backticks literales; las secciones de help de v1.260/261 escribían viñetas multilínea). 163 viñetas desplegadas a una sola línea en 17 locales — solo espacios en blanco, ni una palabra traducida tocada (verificado viejo-contra-nuevo). Nueva puerta `tests/help-rendered-keys.test.mjs` que renderiza cada bundle por la cadena real (`stripGithubOnlyBlocks` + `UI.md` cargado en vm) y falla si cualquiera de las 1711 claves aparece en el texto; 17 locales rojo→verde. Las herramientas de repro se envían en el repo: `scripts/remote-qa/help-render-scan.mjs` (vm) + `help-render-crosscheck.mjs` (DOM real).
- **El Ctrl+K de remote-QA afirma el contrato de paleta de CAR-122 (#561)**: `prod-regression.mjs` espera ahora la paleta de comandos tras Ctrl+K (`.nav-v2-palette[role=dialog]` + foco en `nav-v2-input`) O el foco de búsqueda legacy como fallback, en lugar de aceptar silenciosamente cualquiera; el unit `tests/remote-qa-ctrl-k.test.mjs` fija 6 escenarios sobre un DOM simulado, 0/6 → 6/6 rojo→verde.
- **Encuadre de las capturas del mapa ×19 (#560)**: informe del propietario sobre `images/job-map-en.png` — media búsqueda de la topbar + un h1 cortado arriba, una franja gris de la lista lateral en el borde derecho, un clúster de marcadores cortado por el marco cerca de Londres y una línea blanca horizontal sobre el mapa a ~2/3 de altura. `capture-map-screenshots.mjs` espera ahora el drenaje de la cola de geocodificación (`located + noLoc === total`, no el contador N/N — las filas Remote están estructuralmente sin ubicación, así que la espera antigua nunca podía completarse), oculta `header.topbar` y `#notif-drawer` para la toma, recorta la caja exacta de `.job-map-page` (ningún panel cortado por el borde del marco), aleja el zoom dos pasos para que ningún clúster quede medio cortado, fija la altura del mapa y toma una captura de viewport plana (`captureBeyondViewport` remuestrea la capa de tiles compuesta y pinta franjas blancas en los límites de fila de tiles), y alinea el contenedor del mapa a enteros. Las 19 capturas de job-map re-tomadas.
- **Burbujas de clúster del mapa — contraste en tema oscuro + ajuste de etiqueta (#572)**: barrido del propietario P2/P3 — los anillos de clúster en tema oscuro reposaban sobre un relleno blanco fijo (1,83:1); los anillos toman ahora `var(--paper)` con dígitos de la paleta de puntuación (medido 4,98:1+, relleno 9,53:1; la banda más baja es matemáticamente incolorable en oscuro y mantiene 6,1:1 mediante una ruta honesta `data-dim`), y la etiqueta `related` cabe en su burbuja (ajuste de fuente por rAF, los números nunca se encogen).
- **#/scan cambio de idioma — re-armado de skeletons (seguimiento de #534, agente en vuelo, aterriza antes del tag)**: seguimiento del fix del propietario en v1.261.0 (#534) — los skeletons re-armados en un repintado por cambio de idioma ya no sobreviven a un refetch completado.
- **Deriva de docs (CAR-139, agente en vuelo, aterriza antes del tag)**: contadores de README ×19, HANDOFF ×19, hechos de CONVENTIONS resincronizados con el estado vivo del registro/tests.

### Añadido

- **Revisión de release + backfill de specs (docs, #559/#558)**: `docs/reviews/REVIEW-2026-10-28-v1.261.1.md` (la ola v1.261.0/v1.261.1 revisada contra sus specs) y el backfill de specs SDD para la misma ola — la cola del BACKLOG nombra ahora el hueco restante (tests dedicados para `sources/habr.mjs`).
- **Barrido profundo RTL (#571)**: el harness de AR recorre 39 rutas × LTR-vs-RTL (espejo X, desbordamiento, recortes, firmas de text-align) — 85 hallazgos corregidos: el chrome fijo (toast, sidebar, drawer + su × de descarte, docs-FAB, usage-HUD, skip-link) movido a `inset-inline-*`/`border-inline-*`, las tablas a `text-align: start/end` en 17 archivos de vistas + 2 libs, el genérico `[dir=rtl] text-align:right` retirado (peleaba con el centrado de la columna de estrellas del scan), y el aislamiento de la columna de puntuación de CAR-58 movido a un span `ltrNum`.
- **Harness de a11y de teclado (#570)**: `tests/playwright-a11y-keyboard.mjs` recorre 11 rutas (orden/trampas de Tab, indicadores de foco, overlays con Escape, Enter/Espacio) — 0 defectos de producción; la cobertura de regresión es nueva.
- **Barrido de sin-traducir en i18n (#565)**: 36 valores idénticos a en traducidos ×9 locales (`*.rolePh`, claves de config, manifiesto ta) + una guarda de barrido de allowlist cerrada; auditoría i18n del site (cvstart.org) (#568): 20 claves × 18 locales traducidas (todo el bloque `demo.*`/`stats.t.*`/`showcase.tab*` estaba en inglés en todas partes), 1 clave muerta retirada ×19.
- **Observabilidad de remote-QA (CAR-175, #567)**: el resumen nombra las fuentes de escaneo que fallan (`muestras de stderr`, redactar-antes-de-truncar) e imprime `tok ~N` desde el uso del proveedor; la lógica vive en un `summary-parts.mjs` puro con una puerta de deriva.
- **Listas de marcador anidadas en UI.md (un nivel, #564)**: las viñetas `  - ` se renderizan como un `<ul>` anidado (seguro frente al placeholder de fence) — los últimos 2 tramos de prosa colgantes por locale desaparecen.
- **Integración de diseño Lovable — fase 1 (#566) / fase 2 (en rama, aterriza antes del tag)**: `public/css/tokens-v3.css` porta el concepto Lovable al pie de la letra (superficies oklch 0–3, pares de tinta anotados AA, familia de acento, soft+ink para ok/warn/danger/info/neutral, bandas de puntuación A–G ×2 temas, densidad + foco + sombras); la fase 2 lo activa sobre los nombres de token existentes (acento dividido blue/danger, bandas de puntuación + callouts sobre tokens cv3) con las puertas de contraste/rol/oscuro actualizadas.
- **Techo de tokens por idioma en evaluate (CAR-174, #569)**: `evalMaxTokens(lang)` — ta/hi piden 32768 (los tres clientes SDK re-acotaban a 16384; ambas capas corregidas), más un presupuesto de volumen tamil en el prompt (≤5 frases por bloque, ≤900 palabras) — el informe ta del remote-QA de v1.261.1 quedó cortado en el límite de tokens de salida (sin Block B–G + SCORE_SUMMARY).
- **Continuación de fixes reales de CodeQL**: la nueva herramienta de render de QA sustituyó el manejo manual de entidades por pasadas de división estructurales + `htmlToText({cap: Infinity})`; las aserciones de redacción fijan la salida enmascarada exacta; constantes sin uso del harness RTL retiradas.
- **Política de exención de cobertura para la varianza de nodos de CI (habr #558, states #561)**: `sources/habr.mjs` (branch 87.23 en la node-matrix de CI vs local ≥89) y `states.mjs` (CI 86.49 vs local ≥89) se suman a las exenciones en `scripts/coverage-baseline.json` — los archivos cuya cobertura de branch medida en CI queda estructuralmente por debajo del suelo local por varianza de versión de node quedan exentos en lugar de bajar el trinquete de toda la puerta.

### Notas

- **Contrato de Ctrl+K (CAR-122)**: el acorde abre la **paleta de comandos** — NO enfoca directamente la caja de búsqueda; la búsqueda se enfoca desde la paleta. La regresión de prod de remote-QA afirma ahora exactamente esto (#561).
- **Descarte de FP de CodeQL ×5**: las alertas `js/missing-rate-limiting` en main esperan el token `security_events` — acción del operador, no un cambio de código.
- Aterrizados tras el corte de rama: #561/#562/#563/#564/#565/#566/#567/#569/#570/#571/#572 están todos fusionados en main; los agentes #534-skeleton y CAR-139 se fusionan antes del tag. Las listas de marcador anidadas a más de un nivel y la geometría de vistas densa en inline siguen siendo huecos documentados.
- Tests 6609 en la rama de release (+15 desde v1.261.1; ~13 más de #561 al fusionar — 2 archivos de puertas nuevos); los únicos tests en rojo antes del fan-out son las puertas de paridad de CHANGELOG ×19 (el fan-out de locales es el siguiente paso del orquestador); no se toca ninguna fuente del escáner (registro 121 = 116 EN + 5 RU · 116 adaptadores).

## [1.261.1] — 2026-10-28

**El parche de cliente del QA en producción: una corrección P1 de crash en `#/two-pager`, Ctrl+K funcionando en distribuciones de teclado no QWERTY, la ola móvil de 390px (desbordamiento de docs-assistant, solapamiento de chips del mapa, un harness de 39 rutas), la finalización de CAR-137 (errores específicos, v2empty ×5, hints ×13 + mode pages) y CAR-140 aterrizando capturas v2 reales en todas partes.**

### Corregido

- **TDZ de two-pager (CAR-170, P1, #554)**: `Cannot access 'previewTimer' before initialization` — el editor de etiquetas guardadas disparaba `onChange` durante la construcción por cada chip restaurado mientras el bucle de construcción quedaba léxicamente por encima de `let previewTimer`, así que todo el render de `#/two-pager` crasheaba (sin h1, ×19 locales). El scheduler + el binding viven ahora por encima del bucle; un test conductual ejecuta el módulo real de la vista — el error exacto de producción antes del fix, una página renderizada después — más una puerta de deriva de orden léxico.
- **Ctrl+K en distribuciones de teclado no QWERTY (CAR-172, #554)**: ambos manejadores de acorde comparaban solo `e.key` — en una distribución rusa el acorde llega como `key='л' code='KeyK'` y no hacía nada. Ahora se compara por `e.code === 'KeyK'` en nav-v2.js y app.js; reproducido en un navegador real con un acorde sintético 'л'/KeyK. El contrato de CAR-122 se reafirma (ver Notas).
- **Desbordamiento de docs-assistant a 390px (CAR-172, #554)**: los chips iniciales de CAR-136 eran `.btn` (nowrap, `flex-shrink: 0`) — un elemento indivisible de 418px empujaba `#/docs-assistant` 56px más allá de un viewport de 390px; el patrón de encogimiento de CAR-146 (en v2-llm.css, las puertas CSS de 800 LOC quedan intactas) lo lleva a 0.
- **Solapamiento de chips del mapa a 390px (#552)**: en un viewport de 390px los chips meta del mapa se solapaban con la fila de CTA (map.css).
- **CAR-137 — errores específicos + v2empty ×5 (#550)**: cinco fallbacks de error genéricos ('Error' / 'failed') pasaron a ser claves específicas y accionables — fallo del POST de evaluate, stream de auto-pipeline sin evento terminal, añadido desde scan→pipeline, carga de clústeres de reposts, undo del pipeline; los últimos cinco estados vacíos planos (`#/reports`, `#/usage`, `#/portals`, `#/activity`, `#/dashboard`) se suman al patrón v2empty de CAR-124 (explicación + ejemplo etiquetado aria-hidden + acción pre-conectada; 15 claves `v2empty.*` nuevas, cuatro claves muertas de una línea retiradas) — todo ×19 diccionarios, snapshot regenerado.
- **CAR-137 — HelpHint ×13 + kit de mode-pages (#550)**: la hint contextual «?» vive ahora en el H1 de cada página restante (pipeline, reports, dashboard, cv, portals, usage, activity, assessments, map, health, docs-assistant, settings) y en las 8 mode pages vía el kit (cada cfg de MODES lleva un `hintKey`, renderizado a través de `HelpHint.title`).

### Añadido

- **Harness móvil-390 (#552)**: un barrido de Playwright por cada ruta del SPA (31 canónicas + 8 mode pages = 39 hashes) a 390×844 con un corpus sembrado — comprobación de desbordamiento horizontal por ruta (scrollWidth vs clientWidth, tolerancia de 1px, nombra al infractor más ancho) más una comprobación de impacto en CTA (ninguna barra sticky/drawer/FAB cubre un CTA primario); opt-in, skip elegante sin binario de navegador, sin red.
- **Capturas v2 frescas ×48 (CAR-140 fase A, #551)**: capturas de pantalla reales de la UI v2 desde un fixture CI-aislado sembrado — dashboard ×19 + job-map ×19 (job-map-ta primera aparición, job-map-vi nueva) + scan/pipeline/tracker/reports × en/ru — que alimentan el README, el help y la landing.
- **Capturas reales en cvstart.org (CAR-140 fase B, #553)**: los huecos placeholder de CAR-140 desaparecieron — la landing muestra las capturas v2 reales (showcase del job-map + filas de capturas, ×19 locales de la landing).
- **Hints de CAR-137 (#550)**: 21 claves traducidas nuevas ×19 (`help.hint.*` ×20 + los `hintKey` de las mode pages) — cada página se explica ahora in situ.

### Notas

- **Contrato de Ctrl+K (CAR-122)**: el acorde abre la **paleta de comandos** — NO enfoca directamente la caja de búsqueda; la búsqueda se enfoca desde la paleta. La línea «Ctrl+K фокусит поиск» del checklist de QA de v1.261.0 queda sustituida; el QA prompt de v1.261.1 lleva la comprobación actualizada.
- **Fixes reales de CodeQL (#547)**: 4 alertas cerradas (la iteración por claves literales en content.mjs hecha estructural, barrido de lint) — aterrizaron post-release en el main de v1.261.0 antes de este parche; listadas aquí por completitud.
- Tests 6582 (+51); suite de navegador 171–172 pases / 0 fallos / 1 skip opcional; el harness móvil-390 se ejecuta de forma independiente (`node tests/playwright-mobile-390.mjs`). No se toca ninguna fuente del escáner (registro 121 = 116 EN + 5 RU · 116 adaptadores).

## [1.261.0] — 2026-10-28

**Ola de revisión completa cerrada (aterrizaron todos los hallazgos HIGH + MEDIUM), la corrección del cambio de idioma reportada por el propietario, correcciones de calidad de la evaluación, fan-out de help ×18, la landing v2 de cvstart.org — más 4 specs SDD/OpenSpec que documentan la ola. Cada corrección aterrizó mediante un fix-forward rojo→verde y una revisión GLM-5.3-Flash con contexto fresco.**

### Seguridad

- **FULL-R1 — puerta CSRF para acting-GET + escrituras atómicas del pipeline bajo bloqueo (#519)**: puerta `Sec-Fetch-Site`/Origin/Referer en `/api/stream/*`, `/api/run/*`, `/api/geocode` (`ACTING_GET` exportado, puerta de cobertura estática); toda lectura-modificación-escritura de `data/pipeline.md` / `data/last-scan.json` bajo `withFileLock` + el nuevo `atomicWrite` (temporal en el mismo directorio → rename → unlink en caso de fallo).
- **FULL-R2 — clúster SSRF en las fuentes (#514)**: rss.mjs con https + rechazo de privadas; ~25 fuentes con `fetchImpl` desnudo → transportes protegidos; mirrors fijados; validación de redirecciones para habr/hh/geekjob/getmatch; `delay(ms, signal)` compartido.
- **FULL-R4 — corrupción de prosa en stripDangerousMarkdown (#513/#518)**: el borrado de esquemas ocurre solo en contextos de enlace/atributo; las entidades se descodifican en una copia de solo detección («JavaScript: React, Node» y «R&amp;D» sobreviven).
- **FULL-M2 — endurecimiento del transporte (#520)**: `safeGet` honra `timeoutMs` junto a la señal del llamador (controlador puente); `guardResolvedHost` falla CERRADO ante un error de DNS. #525 añade el borrado de cabeceras de credenciales en redirecciones cross-origin, el desacoplamiento del listener del transporte en cada ruta de asentamiento y la corrección de un crash con señal pre-abortada.
- **FULL-M4 — logo/batch (#523)**: el logo fija los magic bytes en TODAS las rutas (un `image/png` mentiroso no puede llevar un SVG), acota el content-type a `image/*` al almacenar, caché privada + nosniff; batch: `--parallel` acotado a 1–8, `--min-score` validado, BATCH_BUSY en single-flight, `llmRateLimit` en las mutaciones de config/batch.

### Añadido

- **CAR-147 — techo de evaluación consciente del idioma (#524)**: `evalTimeoutMs(lang)` — ta/hi obtienen 480 s en lugar de 300 s (las escrituras índicas tokenizan varios tokens por sílaba; el muro anterior producía 502 + un informe vacío); el cliente de remote-QA espera 540 s.
- **CAR-133 — landing v2 de cvstart.org (#532)**: hero parallax con puerta de reduced-motion, una demo SIMULADA claramente etiquetada del flujo scan→evaluate→tracker, secciones scroll-reveal con recuentos verificados en vivo, huecos placeholder para las capturas de CAR-140.
- **CAR-135 — help reescrito para la UI v2, fan-out ×18 completo (#533, #540, #541, #542)**: los 19 archivos de help describen el shell v2 (nav plegable, paleta Cmd/Ctrl+K, skeletons, estados vacíos de ejemplo+acción, chrome del scan v2, pipeline agrupado+undo, reports v2, kanban); las etiquetas de la UI citan sus claves i18n; la frase de las 121 fuentes se genera en vivo desde el registro.
- **Specs (SDD/OpenSpec) (#535)**: backfill de la wave-two del oct27 + tres specs prospectivas (fan-out de help, hand-offs de escritura, invariantes del cambio de idioma).

### Corregido

- **El cambio de idioma ya no deja #/scan en blanco (#534)** — reportado por el propietario: el estado de escaneo local de la vista (resultados, chips de facetas) es ahora a nivel de módulo; harness conductual de Playwright con un refetch retrasado 4 s (rojo en la forma antigua).
- **CAR-148/149 — los informes ru con «missing Block G» (#530)**: el prompt enseñaba tres mapas A–G incoherentes entre sí; esqueleto + lista + ejemplo concuerdan ahora con oferta.md (G = Posting Legitimacy); puerta de deriva conductual.
- **CAR-150 — el undo del pipeline conserva los metadatos de comp (#537)**: DELETE responde `comp`, POST acepta un `comp` opcional con puerta, la vista arrastra `{token, comp}` por todas las ramas de fallback.
- **FULL-M3 — fuentes muertas informando tableros honestos (#522)**: getro/mycareersfuture/meituan/mokahr/glints lanzan error ante una page-1 malformada (una API muerta ya no se lee como «saludable, 0 vacantes»); `pinnedOverride` fija los overrides de `company.api` de 18 adaptadores.
- **FULL-M5 — una sola cascada de proveedores (#521)**: routes/llm.mjs pasa por `runActiveProvider` (+`cachePrefix`, señal); intercepción del subprocess de Gemini; contratos de respuesta byte-idénticos.
- **FULL-M1 — escrituras de archivos compartidos bajo bloqueo (#526, #539)**: `runTrackedScript` + roster `TRACKER_MUTATING`; los spawns de outcome/followup retienen el bloqueo; tracker.mjs escribe vía `atomicWrite`; los PUT guardan con bloqueo+atomicidad.
- **FULL-M6 — consolidación de servidor + cliente (#531, #536, #525)**: dotenv con prototipo nulo + rechazo de `__proto__`; isPrivateOrLoopback cubre NAT64/6to4/benchmark/reserved; caché mtime en env-config; GC real de slots en file-lock; safeGet con timeout+señal; guarda DNS fail-closed; SSE ×4 → `API.postStream`; libs de focus/labels/status; clipboard con await; tinte Hired en el dashboard.
- **R3 — deriva de tokens CSS (#527)**: `--accent` resuelto (los anillos de foco del mapa estaban muertos en silencio); 11 duraciones fuera de token plegadas; puerta de deriva.
- **R4 — rezagados de la carga (#538)**: assessments/mode-page/pipeline preview renderizan los skeletons de CAR-112.
- **Lote de CodeQL + CI (#517, fix #539)**: imports sin usar, la puerta ACTING_GET importa la regex real, slice de lifecycle re-anclado.

### Notas

- A propósito no hecho: el pinning de DNS en el momento de la conexión (requiere undici — fuera de las dependencias, residual documentado); las capturas de CAR-140 (necesitan la UI v2 desplegada); CAR-137/138/141 (próxima pasada de docs); la clase `js/missing-rate-limiting` de CodeQL es un falso positivo documentado (el limitador propio no recibe crédito).
- Fan-out de help ×18: la wave-1 de es/de se saltó la nota de intro y el delta de la tarjeta Active Companies (de aterrizó su propia intro; es recibe un seguimiento de una línea).

## [1.260.0] — 2026-10-26

**Tren de endurecimiento por revisión, ocho fusiones (#491–#498) de las rondas opus-5-5 y AI-review sobre la flota de v1.259.0: normalización salarial, fechas de informe acotadas al preámbulo, robustez del geocodificador, cache-busting del bundle r2+r3 y la corrección del desbordamiento de deep — más dos v2 de interfaz (pipeline, reports). Cada corrección aterrizó mediante un fix-forward rojo→verde.**

### Corregido

- **Normalización de la comparación salarial (CAR-143 rev-2)**: los marcadores de periodo se reconocen solo junto a la cifra a la que pertenecen — «6 month contract, $120k» ya no se anualiza ×12, y las formas de periodo RU/ES adosadas («за месяц» junto al número) ganan a las palabras incidentales; la familia de símbolos `$`/`¥` se reconoce pero queda sin mapear salvo que un código ISO explícito comparta la línea (los dólares AUD/CA/SG ya no se facturan como USD, y una forma ¥ RMB recibe un aviso explícito en lugar de una conversión a JPY desviada ~20×); los números desnudos 19xx/20xx son siempre años; las cifras de un rango heredan el periodo de su pareja; el `minimum` y el `target_range` del perfil nunca se empalman en un solo rango.
- **Acotado de fixReportDate (CAR-144 rev-2)**: la corrección de fecha fijada por el servidor se aplica solo al preámbulo anterior al primer encabezado `## ` (un informe con título H2 recibe un no-op conservador — una fecha desfasada es aceptable, una inventada no); dentro del preámbulo: un candidato único se corrige; si no, un único `**Date:**` en negrita; si no, nada (dos candidatos en negrita o dos en texto claro no reescriben ninguno). La puerta FIX-5 de etiquetas PDF lee ahora el diccionario ensamblado real — si falta un idioma, lanza error en lugar de pasar en silencio con el fallback inglés.
- **Chip de ubicación de Habr + robustez del geocodificador (CAR-142 rev-2)**: un chip meta de Habr se convierte en ciudad solo con evidencia estructural (un enlace de filtro de ciudad o un icono de ubicación) — los avisos de reubicación («Возможна релокация») y los tipos de empleo nunca se hacen pasar por ubicaciones; la caché del geocodificador sobrevive ahora a un reinicio (volcado en `beforeExit`/`exit`/SIGTERM+SIGINT con re-lanzamiento de la señal, la marca dirty se limpia solo cuando la escritura se ha asentado), el apagado es acotado (latch del bucle de salida, contador de generación, LRU por recencia) y un presupuesto de geocodificación agotado responde 503 + Retry-After en lugar de un 502 genérico.
- **Cache-busting del bundle (CAR-145 r2+r3)**: el shell cita `/js/bundle.js?v=<content-hash>` — inmutable si coincide, no-store si no — matando la ventana de 5 minutos del despliegue en la que un shell recién servido se emparejaba con un bundle antiguo cacheado. El hash y el flujo comparten un único descriptor de archivo (sin lecturas rotas); una lectura corta responde null en lugar de un hash de fallback por stat que podía envenenar un despliegue entero; `make-bundle` escribe la identidad y los compañeros .br/.gz mediante un temporal con punto delante + rename, así que una build eliminada a mitad no puede servir bytes a medio escribir ni filtrar su archivo temporal.
- **Desbordamiento de deep (CAR-146)**: un brief de investigación guardado cuyo nombre de archivo por sí solo excede el viewport de un teléfono ya no puede empujar `#/deep` más allá de 390px — la tarjeta se limita a su fila, el título se ajusta con salto de línea y la fecha permanece en una sola línea; el barrido de viewport estrecho recorre ahora `#/deep` con un fixture sembrado demasiado largo (el único hallazgo de las dos ejecuciones de remote-QA, cerrado).
- **Endurecimiento del pipeline v2 (revisión de CAR-116)**: los borrados confirman y se pueden deshacer (con un texto de deshacer honesto), sin fabricación de la empresa anfitriona en las tarjetas, ids de fila FNV-1a, recuentos masivos verdaderos y una guarda de reentrada en las operaciones masivas.

### Añadido

- **Pipeline v2 (CAR-116)**: tarjetas enriquecidas, una vista agrupada y descarte masivo con deshacer; 17 claves `pipe.*` nuevas llegaron traducidas en los 19 diccionarios.
- **Reports v2 (CAR-118)**: búsqueda en vivo con filtros por banda de puntuación/legitimidad/empresa/fecha, encabezados ordenables (`aria-sort`), una vista de tarjetas persistente con botones de acción por banda, un histograma de puntuaciones con clic-para-filtrar y el renderizado unificado «Company — Role» / «x.x/5» (`window.ReportOps`); 31 claves `rep2.*` llegaron traducidas en los 19 diccionarios.

### Notas

- Cada corrección pasó una ronda de revisión con evidencia rojo→verde; los dos hallazgos HIGH de AI-review sobre el primer bundle r2 (hash de lectura corta, atomicidad de los compañeros) quedan cerrados por r3, y las rondas de CAR-143/CAR-144/CAR-142 reverificaron cada una los hallazgos abiertos de su predecesora.
- A propósito no hecho: la vista de clústeres del mapa sigue siendo CAR-125 (en cola); la restauración en el servidor de los metadatos del pipeline es un ticket aparte; sin correcciones retroactivas para el contenido guardado bajo los estados pre-rev-2 de v1.259.0.
- Tests 5988 (+165); suite de navegador 152 pases / 0 fallos / 1 skip opcional. No se toca ninguna fuente del escáner (registro 121 = 116 EN + 5 RU · 116 adaptadores); las 48 claves i18n nuevas aterrizaron con su fan-out ×19 dentro de los propios PR de funcionalidad.

## [1.259.0] — 2026-10-25

**Segundo tren de la flota de agentes, seis correcciones: las fechas de los informes las fija el servidor, el geocodificador del mapa cachea y lee ciudades rusas (RU), la ayuda ×18 cita las etiquetas de botón localizadas, las frases de la interfaz dejan de mezclar idiomas, las comparaciones salariales se calculan en el servidor — y el bundle de JS se distribuye precomprimido (carga en frío 3.1 MB → 598 KB).**

### Corregido

- **Fechas de informe inventadas (CAR-101)**: el prompt de evaluación fija ahora la fecha de hoy del lado del servidor («el campo **Date:** DEBE ser exactamente <fecha> — cópiala verbatim; nunca la inventes»), y `fixReportDate` reescribe una fecha desviada a hoy en cada punto de aceptación (rama Anthropic, subproceso Gemini, cola compatible con OpenAI, /api/deep, auto-pipeline) con un aviso + registro de actividad — una corrección, nunca un rechazo. 349/789 informes en producción llevaban fechas inventadas; los nuevos ya no pueden.
- **Geocodificación del mapa (CAR-105)**: las cadenas de ciudad en cirílico de las filas de hh.ru/Habr llegan ahora al geocodificador; una caché acotada y persistente (`data/geocode-cache.json`, withFileLock) hace que una ciudad ya resuelta nunca vuelva a golpear al proveedor; las llamadas de geocodificación llevan presupuesto por petición, así que el mapa se llena progresivamente en lugar de bloquearse 13.9 s.
- **UI en idiomas mezclados (CAR-108)**: 23 fugas con clave corregidas en 17 de 19 diccionarios (85 valores) — «все matching», «только remote», «Открыть Scan», el embudo «Evaluated → Applied…» y más pasaron a ser frases localizadas completas que reutilizan el vocabulario de producto de cada idioma. `i18n-no-latin-leaks` ampliado con la tabla de fragmentos + la sonda del embudo (rojo→verde).
- **Inversión del veredicto por divisa (CAR-109)**: la comparación salarial se calcula en el servidor en `comp-compare.mjs` y se incrusta de forma canónica (`Candidate minimum: … per YEAR (raw: …)` frente a `JD offer: …`); las formas mensuales ×12, k/к/тыс/萬 y con coma decimal se normalizan antes de comparar; una conversión incierta no puede por sí sola invertir el veredicto (el caso zh-TW «€80–100k ниже минимума» ha muerto). El modelo nunca multiplica.
- **Etiquetas de botón en la ayuda ×18 (CAR-107)**: los paquetes de ayuda localizados citaban etiquetas en inglés («⚡ Run live», «Save», «Scan now») que la interfaz ya no muestra — 263 sustituciones en 18 idiomas, mapeadas desde los fuentes de las vistas; el docs-assistant hereda la corrección.

### Añadido

- **Bundle precomprimido + carga en frío cacheable (CAR-104)**: `make-bundle.mjs` emite `bundle.js.br` (brotli q11) + `.gz` en el momento del release; un middleware acotado al bundle negocia br > gz con `Vary: Accept-Encoding`, `public, max-age=300, must-revalidate` + ETag/304; con guarda de frescura (un compañero nunca se sirve más antiguo que el bundle de identidad), las peticiones directas de los artefactos devuelven 404, CSP byte a byte idéntica. Carga en frío: 3.1 MB → ~0.6 MB por el cable (−80%); las visitas repetidas dentro de los 5 minutos transfieren ≈0 bytes.

### Notas

- Todas las correcciones llegaron de la flota de agentes con evidencia rojo→verde (13 + 28 + 1 + 30 + 7 casos nuevos en sus suites) y pasaron rondas de revisión (CodeQL #579/#580/#584 corregidos en código — URLs stub parseadas vía `new URL().host`, una cadena muerta del prompt eliminada).
- Las cifras del backfill de puntuaciones de v1.258.0 están ahora registradas en CAR-129 (`updated: 22`, `reportScoreless: 159`).
- A propósito no hecho: sin corrección retroactiva de fechas para los 349 informes históricos (un backfill sería una operación de ops aprobada por el propietario), sin vista de clústeres en el mapa (CAR-125 sigue en cola detrás de esta corrección de geocodificación).
- Tests 5823 (+74). No se toca ninguna fuente del escáner (registro 121 = 116 EN + 5 RU · 116 adaptadores); sin claves i18n (CAR-108 edita solo los valores de las claves existentes).

## [1.258.0] — 2026-10-25

**Seis correcciones de la flota de agentes en un solo tren: el contador de empresas de #/scan deja de mezclar universos, la investigación a fondo exige fuentes, los errores de formulario iluminan el campo, los estados de carga ganan skeletons y un h1 instantáneo, y las evaluaciones cachean su prefijo de prompt de 37k tokens.**

### Corregido

- **Contador «Active companies» de #/scan (CAR-100)**: el numerador contaba empresas distintas entre TODAS las filas de resultados (1554 en producción — solo hh.ru aporta cientos) mientras el denominador contaba las empresas rastreadas con soporte de API (~90) — dos universos en una sola fracción. Emparejamiento (a): el numerador cuenta ahora las empresas entre las filas que el propio escaneo de empresas rastreadas con soporte de API obtuvo (se emparejan por `_entry ?? company`; las filas de empleadores de hh.ru/telegram quedan fuera); el fallback previo al escaneo se movió al mismo universo (podía llegar a mostrar «104/90»).
- **Fabricación en la investigación a fondo (CAR-110)**: el prompt de deep lleva ahora un contrato estricto — toda afirmación fáctica termina con `[source: domain.com]` (si no puedes nombrar la fuente → no enuncies el hecho; inventar un marcador es peor que escribir «unknown»), los hechos desconocidos se escriben `unknown`, y el informe DEBE terminar con una sección `## Data freshness`. Anclas de frescura: la fecha UTC de hoy + una `url` de empresa opcional en `POST /api/deep` (acotada, nunca se recupera del lado del servidor).
- **Los errores de formulario resaltan el campo (CAR-130)**: un POST fallido marca el primer campo del formulario con `aria-invalid` + `.is-error` y le da el foco (WCAG 3.3.1); se limpia al editar. La pista de error de red es consciente del despliegue — en loopback se conserva la pista del comando de desarrollo; un origen desplegado recibe «el servidor no responde» en lugar del consejo `bash web-ui/bin/start.md` (el banner de conexión llevaba el mismo hardcode).
- **Estados de carga (CAR-112)**: #/map y #/tracker renderizan su h1 al instante (el objetivo de foco del router solo existía cuando ya habían llegado los datos) y un helper compartido de skeleton (`Skeleton.rows`, filas shimmer aria-hidden dentro de una región `role="status"` que reutiliza `common.loading`) sustituye el texto pelado «Cargando…» en tracker, resultados del scan y el contenedor del mapa; `prefers-reduced-motion` detiene el pulso.
- **Caché del prompt de evaluación (CAR-111)**: `buildEvaluationPromptParts` divide el prompt de ~37k tokens en un prefijo estable byte a byte (CV + perfil + archivos de modos + instrucciones) y la cola del JD; la ruta Anthropic envía `[prefix + cache_control: ephemeral] + [JD]` — el prefijo se factura a la tarifa de lectura de caché (≈10× más barato) en cada llamada posterior a la primera. Un prefijo ausente o que no coincide hace fail-open hacia la petición antigua idéntica byte a byte; la cascada compatible con OpenAI queda intacta (allí la caché es del lado del servidor).

### Notas

- Las seis correcciones llegaron de la flota de agentes con evidencia rojo→verde (5 + 7 + 7 + 7 + 8 casos nuevos) y rondas de revisión; las primeras alertas CodeQL de CAR-111 (#579/#580) se corrigieron en código — el stub del test parsea el host de la URL en lugar de comparar subcadenas, y se eliminó una cadena muerta con el prompt completo.
- **El backfill de puntuaciones se ejecutó en producción** (endpoint de v1.256.0, con aprobación del propietario): `updated: 22`, `missingReport: 0`, `reportScoreless: 159` — 159 filas sin puntuación apuntan a informes cuyos encabezados son anteriores al bloque de máquina o llevan formatos de puntuación no parseables; solo recuperables mediante re-evaluación o una pasada de parser más amplia (anotado en CAR-129).
- A propósito no hecho: sin cambio de nulos-al-final en la columna de commute (rareza preexistente de `Infinity` en descendente), sin re-tarificación retroactiva de los registros de uso antiguos, sin resaltado al estilo `.is-error` para los formularios de filtros del scan (CAR-130 acotado al helper compartido de submit de mode-page + la pista de api.js).
- Tests 5749 (+36). No se toca ninguna fuente del escáner (registro 121 = 116 EN + 5 RU · 116 adaptadores); sin claves i18n (la pista de CAR-130 reutiliza `conn.down`; la región de skeleton reutiliza `common.loading`).

## [1.257.0] — 2026-10-25

**Dos correcciones de la flota de agentes: el asistente de ayuda integrado entiende devanagari y tamil, y la página de uso muestra lo que Hermes cuesta de verdad.**

### Corregido

- **Recuperación del asistente de ayuda para hi/ta (CAR-103)**: la clase de palabra del tokenizador de palabras clave de docs-assistant era `[\p{L}\p{N}\u30fc]+` — sin marcas de combinación. Las matras del devanagari (ा ै ्…) y los signos vocálicos del tamil (ே ை ்…) partían las palabras en fragmentos; la regla de longitud descartaba los fragmentos cortos (una consulta en hindi coincidía con 0 secciones) y las palabras más largas quedaban decapitadas en basura que colisionaba con secciones no relacionadas. La clase conserva ahora `\p{M}`; la ruta de bigramas CJK queda intacta. hi «मैं स्कैन कैसे चलाऊं?» y ta «ஸ்கேன் எப்படி இயக்குவது?» recuperan las secciones correctas de los paquetes incluidos.
- **Coste de uso para Hermes (CAR-106)**: `normalizeUsage()` colapsaba el uso del proveedor a `{in, out}` y descartaba en silencio el `cost` reportado por la pasarela — `#/usage` mostraba $0.0000 sobre 9.5 M de tokens de Hermes (su fila en la tabla de precios es 0/0). La forma del registro de uso gana un `cost?` opcional y retrocompatible; el agregador prefiere el coste reportado por el proveedor en cada registro y solo recurre a la estimación de la tabla de precios cuando falta; los valores basura o negativos se descartan, nunca se fabrican.

### Notas

- Ambas correcciones llegaron de la flota de agentes con evidencia rojo→verde (3 + 5 casos nuevos; 14/14 y 10/10 en verde; vecinos 78/78 y 61/61). Los primeros PR (#470/#471) llevaban una base de worktree obsoleta que entraba en conflicto con el v1.256.0 ya fusionado por squash — se sustituyeron por cherry-picks limpios (#472/#473).
- A propósito no hecho: sin re-tarificación retroactiva de las líneas históricas de `data/llm-usage.jsonl` (no llevan campo de coste; solo se benefician los registros nuevos).
- Tests 5713 (+8: docs-assistant ×3, usage ×5). No se toca ninguna fuente del escáner (registro 121 = 116 EN + 5 RU · 116 adaptadores); sin claves i18n.

## [1.256.0] — 2026-10-25

**Calidad de los datos del tracker: el rol nunca se archiva como empresa, un tablero de ofertas nunca se archiva como empleador, las filas sin puntuación dejan de aparecer primero — y un endpoint one-shot rellena (backfill) las puntuaciones que faltan a partir de los propios informes.**

### Añadido

- **Relleno de puntuaciones (backfill, CAR-129)**: `POST /api/tracker/backfill-scores` rellena la celda Score de las filas cuyo informe enlazado lleva una puntuación parseable (181 filas evaluadas tenían informe pero ninguna puntuación). Las filas ya puntuadas, los centinelas explícitos (`N/A`), las filas sin informe y los informes sin puntuación no se tocan nunca; solo se reescribe la celda Score, bajo el file lock; la forma de la puntuación se valida en el punto de escritura y se normaliza a la convención `X.X/5` del tracker; la ejecución es idempotente y devuelve `{ok, updated, missingReport, reportScoreless}`.

### Corregido

- **El rol nunca es la empresa (CAR-128)**: `guessCompanyRole` trataba el lado IZQUIERDO de una línea de encabezado con guion como la empresa, pero los tableros escriben ambos órdenes — «Senior Frontend Engineer - Grafana Labs» archivaba el rol COMO la empresa (13 filas: Grafana, CircleCI…). Una heurística de palabras clave de rol con límites de palabra elige ahora el lado del rol, y un tipo de empleo nunca se convierte en el empleador («Senior Engineer - Remote (EU)» no archiva nada en lugar de «Remote (EU)»).
- **Un tablero de ofertas nunca es el empleador (CAR-127)**: el fallback de slug de dominio archivaba las filas de hh.ru como «hh» (120 filas). Los slugs `hh`/`habr` se unen a la lista de no-empleadores; la inferencia de empleador a mitad de frase («в компании X», «X ищет») se ejecuta ahora también para los hosts de tableros de ofertas (hh.ru/kz/uz/by, habr.com) — donde el texto de la página nombra al empleador real. Causa raíz encontrada por el camino: los `\b`/`\w` ASCII de esos patrones de inferencia nunca coincidieron con el cirílico en absoluto — muertos en silencio desde v1.248.4; los sustituyen lookbehinds Unicode y clases `\p{L}`.
- **Las filas sin puntuación se ordenan al final (CAR-129)**: la ordenación por puntuación del tracker usaba un centinela `-1`, así que con la ordenación ascendente por defecto cada fila sin puntuación aparecía antes que todas las puntuadas. Los nulos ahora se ordenan al final en ambas direcciones (el FILTRO de puntuación conserva su `-1` — «sin puntuación no pasa un filtro ≥4» es la semántica correcta ahí).

### Notas

- Las filas históricas NO se migran con esta versión: las correcciones del parser se aplican a las evaluaciones nuevas; las puntuaciones se recuperan vía el endpoint de backfill, mientras que las 120 celdas de empleador «hh» necesitan re-evaluación, no una reescritura.
- Se incorpora una ronda de revisión opus-5-5: el patrón sin anclar «X ищет» se descartó antes del envío (cualquier secuencia con inicial mayúscula antes del verbo se habría archivado como empleador — el invariante de no fabricación), se añadieron anclas «В…» a inicio de frase, y el escritor del backfill re-verifica la celda objetivo (existen filas `#` duplicadas tras ediciones manuales), conserva el número de columnas de una fila corta malformada a mano y se detiene en la primera línea fuera de la tabla. El punto dentro de un nombre con punto («Сбер. IT») es indistinguible de un punto de frase para la ancla «в компании» — se archiva el prefijo conservador («Сбер»); el patrón anclado al verbo captura la forma completa.
- A propósito no hecho: sin extracción del comparador de `tracker.js` a una lib testeable con unitarios (la puerta estática sobre el fuente se queda; anotado en CAR-129 como seguimiento), sin cambio de nulos-al-final en la columna de commute (rareza preexistente de `Infinity` en descendente), sin migración de datos para las filas «hh».
- Tests 5705 (+10: 5 de identidad en `auto-pipeline-jd-gate`, 2 de CAR-128, la puerta de ordenación de CAR-129, 4 de backfill incl. el pin de ruta hostil — menos los casos v1.248.x sustituidos). No se toca ninguna fuente del escáner (registro 121 = 116 EN + 5 RU · 116 adaptadores); sin claves i18n.

## [1.255.2] — 2026-10-24

**Tres correcciones visibles para el usuario procedentes de la regresión en vivo y de un informe de caída en producción: el crash de renderizado de #/scan, la comprobación de idioma vietnamita ciega y la pérdida recurrente del bloque de resumen en zh-TW.**

### Corregido

- **Crash de #/scan (CAR-99)**: la regeneración de las puertas de conteo desde v1.253.0 escribió el literal `FALLBACK_SOURCES` con una doble coma final en cada entrada — 120 huecos de elisión en el array. `new Set(FALLBACK_SOURCES.map((s) => s.value))` en la vista de scan contenía entonces `undefined`, y el `id.length` del clasificador de empresas lanzaba `TypeError: Cannot read properties of undefined (reading 'length')` en cada render de página (capturado por logbuf en producción). Los huecos se han eliminado y una nueva puerta (4 specs, verificada en rojo) ejecuta el archivo y falla ante cualquier hueco, entrada inservible o `undefined` en el Set de IDs de adaptadores — la puerta de drift solo textual no podía ver esta clase.
- **Comprobación de idioma vi ciega (CAR-97)**: el vietnamita es escritura latina y no tenía entrada en la tabla de palabras de parada de la QA en vivo, así que las «palabras de parada de vi» contaban aciertos en inglés y una respuesta en vietnamita se leía como `report not in vi` (regresión en vivo: vi 2, en 2). El vietnamita ya tiene su propia tabla de diez palabras funcionales — un informe puramente vietnamita pasa, y uno en inglés sigue fallando.
- **zh-TW perdía el bloque SCORE_SUMMARY (CAR-98)**: el recordatorio final de idioma solo decía que el formato de máquina no debe traducirse, nunca que el bloque de resumen debe existir — un informe corto en zh-TW (5,983 caracteres) llevaba los bloques A–G pero omitía el bloque por completo (una recurrencia de la clase v1.239.2). La directiva inicial y el recordatorio final ahora afirman que el bloque es obligatorio y que sin él el informe no es válido.

### Notas

- Esta versión no cambia a propósito ninguna fuente del escáner, el recuento del registro (121 = 116 EN + 5 RU · 116 adaptadores) ni el cableado de proveedores — es solo de correcciones, así que las puertas de conteo quedan intactas.
- Tests 5695 (+9: `car99-fallback-holes` ×4, `car97-vi-lang-check` ×4, el invariante del prompt de CAR-98 ×1). Navegador 143/143. La re-verificación en vivo de vi/zh-TW viaja con la regresión posterior al despliegue.

## [1.255.1] — 2026-10-24

**Dos rondas de correcciones tras revisión: la revisión Opus del idioma vietnamita (9 hallazgos) y la segunda pasada sobre las correcciones CAR-91/92 (5 must-fix) — ambas cerradas con tests rojo→verde.**

### Corregido

- **Ronda de revisión del locale vi (seguimiento de CAR-88)**: el glifo hangul (`신`) que se coló en `project.subtitle` / `project.roleHint` queda corregido (`độ khớp tín hiệu`), con una puerta que falla ante cualquier glifo CJK/Kana en un valor de vi que el diccionario EN no lleve; las seis URLs markdown con espacios en docs/help/vi.md (`what-is career-ops`, `apply for a job`, `set up playwright` y tres más) llevan guiones hasta los slugs reales de las guías, con una puerta sin-espacios-en-URLs.
- **Límites de los encabezados de evaluación (CAR-92 r2 H1)**: `&`, `.`, `/`, `'` son ahora caracteres de palabra en el límite izquierdo de la letra de bloque — `## Q&A`, `## Plan B`, `## Ph.D. requirement`, `## E-commerce` ya no se registran como bloques A/B/D/E; el terminador pelado de fin de línea solo se acepta tras un token de palabra de bloque (Block/блок/블록/…); el `-` ASCII salió de las clases de terminador escrito para que los encabezados `E-commerce`/`ई-मेल` sobrevivan.
- **Informes numerados en ucraniano/ruso (CAR-92 r2 H2)**: el detector de la secuencia А Б В Г Д Є Ж es ahora un helper compartido; cuando encuentra 3+ letras de la secuencia en un nivel de encabezado, ese nivel se convierte en el nivel de referencia del cortador — las subsecciones con letra `### A.` ya no truncan el informe en el bloque Б.
- **Ciclo de vida de las filas arrastradas (CAR-92 r2 M1)**: las filas que una fuente fallida arrastra al siguiente escaneo se sellan con `carriedSince`, se descartan tras 30 días o 5 arrastres consecutivos, y se añaden después de las filas frescas en lugar de re-acumularse en silencio para siempre.
- **Denominador de la síntesis Gemini + legitimacy (CAR-92 r2 M2) y la ruta de body-score del subprocess (M3)**: leídos del archivo de hallazgos, corregidos con tests rojos.
- **Puerta de deriva del bundle de carga en frío** actualizada para el diccionario vi (90 script tags / 87 bundlable) y su binding de test sin usar eliminado (CodeQL 572).

### Notas

- La redacción del recuento de adaptadores del banner «Latest» de README.vi que la revisión señaló vive en el banner **Anterior** y ya replica el README EN byte a byte — se deja intacta para mantener la paridad EN↔vi (documentado en el cuerpo del commit).
- Tests 5686 (+26: `eval-validate-opus-r2`, `scanner-carryover-r2`, aserciones de la puerta vi). Registro sin cambios en **121 fuentes (116 EN + 5 RU) · 116 adaptadores**.

## [1.255.0] — 2026-10-24

**El vietnamita (Tiếng Việt) se une como el 19.º idioma de la interfaz — un diccionario de 1525 claves con paridad completa con el EN, detección de vi/vi-VN, el paquete de ayuda completo, réplicas de README y CHANGELOG, integración en la landing de cvstart.org y la 🇻🇳 en el selector de idioma.**

### Añadido

- **Vietnamita (`vi`) — 1525/1525 claves** con paridad completa con `en`; `detect()` acepta `vi` y `vi-VN`; el vietnamita es LTR (nunca se añade a `RTL_LANGS`). «Pipeline» sigue siendo «Pipeline» — un préstamo técnico estándar, en la lista blanca.
- **docs/help/vi.md completo** (33 H2 / 125 H3), más las réplicas README.vi.md y CHANGELOG.vi.md, y las cadenas de andamiaje en vietnamita en `prompts.mjs` (`LOCALE_NAMES` + `SCAFFOLD_STRINGS`) para que la salida LLM en vietnamita funcione de fábrica.
- **Landing de cvstart.org en vietnamita** — `site/src/i18n/vi.json`, la entrada de locale en el sitemap y una captura `dashboard-vi.png`; el selector de idioma gana la 🇻🇳 (19 posiciones).
- **Puertas de enumeración 18 → 19** — LANGS, sondas de detect, auditoría i18n, paridad de changelog, bloque de traducciones del README, barrido de locales — más el `tests/i18n-vi-locale.test.mjs` rojo-primero (139 líneas).

### Notas

- La landing de cvstart.org gana el vi — una desviación deliberada del precedente de ta (esa versión mantuvo la landing en 17 a propósito); documentado en la especificación de la versión.
- vi es de escritura latina, así que la puerta no-latin-leaks no aplica (custodia los idiomas no latinos); el vocabulario técnico latino es la norma.
- Suelo de pruebas: 5634 → **5642** (1 omitida = la prueba opcional de captura de maquetación del navegador, sin cambios).

## [1.254.0] — 2026-10-24

**Una versión de endurecimiento desde la ronda de revisión con el modelo máximo: el snapshot del escáner nunca más pierde filas, once violaciones invariantes de la capa LLM están corregidas, veintitrés must-fix del SPA aterrizan, y el ATS Paylocity se une al escáner — el registro ahora entrega 121 fuentes (116 EN + 5 RU) con 116 adaptadores.**

### Añadido

- **Paylocity ATS** (padre #5687): tableros por tenant `recruiting.paylocity.com`, tablero muerto 302 → JobNotFound mapeado a 404 para que la cuarentena retire la entrada, tope `max_jobs` con bandera de truncamiento. Registro: **121 fuentes = 116 EN + 5 RU · 116 adaptadores**; los gates de recuento regenerados.

### Corregido

- **Seguridad del snapshot del escáner (R-12)**: un escaneo que no intenta nada ahora CONSERVA el snapshot (`nothing scanned`); un reemplazo completo arrastra las filas antiguas de las fuentes fallidas — selladas por entrada — re-pasadas por los filtros ACTUALES, aterrizando solo en `filtered`.
- **Once invariantes de la capa LLM**: directiva de idioma que abre Y cierra los prompts deep/mode; subprocess Gemini con `--lang`, 502 en salida no cero, stderr sin filtrar al cliente, 300 s y usage registrado; manual fallback con URL; truncamiento visible en `/api/mode`; el spend tier ya no lo cambia el cliente; la desconexión del cliente aborta la llamada al proveedor; el cortador de encabezados repetidos ya no destruye reportes válidos; extractores score/legitimacy alineados; falsos-aceptes uk y árabe tensionados.
- **Una ronda de revisión Opus 5-5 SOBRE las correcciones** (8 imperativos): registro multi-letra del cortador, terminadores más amplios, abort del subprocess Gemini, atribución sellada del arrastre, re-filtrado de filas arrastradas, nivel de referencia por letras distintas.
- **Veintitrés must-fix del SPA** en las vistas de sourcing y de asistencia (pager de una página, teclado de pipeline, restauración de filtros, resets de select, fugas de listeners, cierre SSE, teardown del runner, fetch pelado, cargas fallidas que parecían vacías, colisión global, preservación de foco; deep-link de help muerto, fugas de help, re-armado de blank-overwrite, single-flight de ejecuciones pagas, fines silenciosos de stream, spinners eternos, filas fantasma, duplicados de docs-fab + idioma).

### Notas

- Toda la ronda fue revisada por Opus 5-5 con máxima exigencia — los puertos pre-merge (21 hallazgos, 13 corregidos) y los propios fixes post-hoc (8 imperativos, todos aquí con tests rojo→verde).
- Piso de tests: 5262 → **5634** (372 specs nuevas en fuentes, escáneres, capa LLM y SPA).

## [1.253.1] — 2026-10-24

**Dos hallazgos HIGH de seguridad de la revisión con el modelo máximo están corregidos: las URLs literales IPv6 ya no sortean el guardia SSRF del escáner, y el regex de escape del markdown del CV ya no retrocede cuadráticamente.**

### Corregido

- **Los literales IPv6 burlaban el guardia SSRF** (`http-json.mjs`): un literal IPv6 entre corchetes (`[::1]`, `[::ffff:169.254.169.254]`, `[fd00:ec2::254]`) hacía que `dns.lookup` lanzara y el guardia fallara abierto. Ahora se quitan los corchetes y el literal se clasifica vía `isIP` — sin DNS, sin fail-open.
- **ReDoS en el escape del markdown CV** (`security.mjs`): el patrón retrocedía cuadráticamente — `<` + ~100k espacios costaban ~16 s; ahora ~1 ms con una clase plana acotada. Todo lo escapado antes sigue escapándose.

### Notas

- Ambos fijos llevan tests rojo→verde (3 casos IPv6 nuevos + ReDoS con cota temporal; 5511 tests, +7).
- Los archivos fuente del escáner no están afectados — el guardia vive en el transporte compartido.

## [1.253.0] — 2026-10-24

**Diez nuevas fuentes de empleo se unen al escáner — Atlassian, BWI, Computrabajo, Dover, Google, Kalibrr, Magneto365, Platsbanken, Tech in Asia y Zoho Recruit — el registro ahora entrega 120 fuentes (115 EN + 5 RU) con 115 adaptadores, y el role matcher mantiene separados los títulos que difieren solo por un código corto en mayúsculas.**

### Añadido

- **10 fuentes portadas del padre 1.38.0**, cada una con su adaptador de fetch-walk y una suite aislada de CI (fetchImpl falso, cero red): **Atlassian** (feed JSON único sin auth, URLs iCIMS, allowlist https+icims.com), **BWI** (ItemList JSON-LD, JSON.parse-first), **Computrabajo** (LATAM, decodificación de entidades, «remoto» lee remote), **Dover** (paginación DRF por tenant, render `Remote (International)`, tableros validados por UUID), **Google Careers** (primeras páginas por frase, el empleador de la tarjeta gana, dedup entre consultas), **Kalibrr** (agregador SEA, id del feed como id de fila), **Magneto365** (LATAM, ritmo inter-página fijo), **Platsbanken** (API JobTech de Suecia, ventanas por palabra clave), **Tech in Asia** (claves Algolia descubiertas del build del sitio), **Zoho Recruit** (board de hidden-input, enriquecimiento de detalle acotado, moneda solo ISO-4217).
- Recuento del registro: **120 fuentes = 115 EN + 5 RU · 115 adaptadores**; los cinco gates de recuento regenerados del registro vivo; el fallback del dropdown `#/scan`, los enlaces de cvstart.org y help §17 ×18 siguen.

### Corregido

- **role-matcher (puerto #5688)**: los títulos que difieren solo por un código corto en mayúsculas («HR BP» vs «HR GP», «AWS» vs «GCP», incluso en escrituras mixtas) ya no se emparejan por fuzz como la misma vacante; los códigos se leen del título crudo con exclusiones de palabras-ruido y el guard va justo antes del ratio de Jaccard.
- **Los puertos sobrevivieron a una revisión Opus 5-5 de máxima exigencia** (21 hallazgos): throws en tableros silenciosamente vacíos por deriva de marcado (google/bwi), un escaneo pre-abortido lanza en vez de devolver `[]`, orden decode-then-strip en los scrapers LATAM (la forma XSS strip-then-decode), https+allowlist en las URL de fila de atlassian, asserts de host que rechazan puertos, parse de páginas tardías dentro del try (los parciales sobreviven) y honestidad de tests (presupuestos contados exactamente, contratos de coerción fijados con verdad). 13 hallazgos corregidos; la cola [spec] se rastrea aparte.

### Notas

- Los cinco RU siguen siendo web-ui-only (sin adaptadores upstream — a propósito); cada fuente EN tiene su adaptador.
- Ratchet de cobertura: los seis puertos mayores subidos a ≥95 % branch (27 casos nuevos); el código muerto defensivo restante queda documentado por archivo.
- Las fuentes nuevas se seleccionan con `provider: <slug>` en portals.yml — nada cambia para configuraciones existentes.

## [1.252.1] — 2026-10-17

**El banner de versión de la wiki ahora lo verifica un script en lugar de un barrido manual — la regresión v1.252.0 solo lo detectó a mano — y la directiva de locale anula explícitamente el language.output del perfil y el idioma de la vacante.**

### Añadido

- **`scripts/wiki-banner-check.mjs`** — el gate que pedía la regresión: lee cada `Home*.md` en un clon de la wiki y compara el banner con `package.json` y con los contadores VIVOS del registro (scanner adapters del registro de portales — 105, no los 109 caducos del banner; route modules de `server/lib/routes/`; UI locales del conjunto CHANGELOG). El regex del banner es agnóstico de idioma por FORMA: las páginas Home localizadas traducen la etiqueta y los contadores («Текущий релиз», «Aktuel udgivelse», «адаптеров сканера», «enhedstests») y sus cifras habían derivado más (5177) que la página EN (5245). `--tests N` toma el número que el `test:ci` recién impreso; `--check-only` prohíbe el clon implícito para uso offline. Test de fixture offline en `tests/wiki-banner-check.test.mjs`.

### Corregido

- **El banner de la wiki Home ×18 vuelve a estar sincronizado** (se envía con esta versión): el barrido de v1.252.0 cambiaba badges y enlaces pero nunca la línea del banner, y nada mecánico lo señalaba. El gate de arriba lo convierte en comprobación bloqueante de release.
- **La directiva de locale fija la prioridad del idioma** (`buildLocaleDirective`): «This UI locale overrides the profile's `language.output` setting and the job posting's own language». La propia regla 6 del padre manda escribir en `language.output` — sin la frase de prioridad el modelo resolvía las dos instrucciones contradictorias de forma inconsistente según el locale, que era la dispersión de la columna de idioma en v1.252.0. Fijado por `tests/locale-directive-language-output.test.mjs` sobre el texto de la directiva (17 locales no-EN + EN vacío).

### Notas

- **Observación de FORMA en ta evaluate (§3, vigilar)**: la primera ejecución en vivo de v1.252.0 produjo un evaluate de 48 336 caracteres sin Block G ni SCORE_SUMMARY — con forma de bucle, no de idioma (CAR-70 es de idioma). Si se repite en el próximo release, tendrá su propia tarea en Linear, separada de CAR-70.
- Según el FIX-PROMPT: el padre queda en solo-lectura; la anulación vive enteramente en la directiva de la UI.

## [1.252.0] — 2026-10-17

**El fork del padre está sincronizado con career-ops-hq/career-ops — 264 commits de upstream, padre 1.36.0 → 1.37.0 — con ambas divergencias del fork defendidas, y el despliegue vuelve a fijar el padre en ejecución a esa base.**

### Añadido

- **Modo de mercado vietnamita (vi)** desde upstream (`modes/vi/`, `tuyen-dung` / `ung-tuyen`): BHXH/BHYT/BHTN, thử việc, lương tháng 13, trợ cấp thôi việc — el mercado nº 21 en la tabla de modos del padre.
- **Proveedor del tablero Tech in Asia** (upstream): lee el índice Algolia público `job_postings` que la propia UI de empleo de techinasia.com consulta — un tablero SEA de startups, ~300 vacantes vivas en el muestreo, 273 indonesias. Las claves se descubren en cada ejecución desde el build del sitio, el enlace propio del empleador gana a la página del tablero y el salario se queda sin adjuntar (los campos de salario del índice son banderas, no dinero).
- Ocho nuevos documentos de señales de legitimidad Block G (`modes/oferta-signals/08–17`): país en terminología de beneficios, etiqueta de ubicación de plataforma de terceros, licencias de agencias, exceso de requisitos migratorios, contenido prohibido por jurisdicción, amplitud del rango pay-transparency, pregunta al abogado sobre salario mínimo, divulgación de AI-screening, divulgación de contrato fijo, poder adquisitivo en reubicación.

### Cambiado

- **Endurecimientos del padre que viajan con la base**: la comprobación story-provenance funciona por unidades y frases y mantiene las cifras `user-cannot-confirm` fuera de negociación, ATS y salida de entrevista; el fact-gate del CV se ejecuta en cada renderizador y lee afirmaciones reformuladas y estructuradas; LaTeX rechaza slots extraídos caducados antes de escribir; el barrido launchd de follow-ups se omite cuando los follow-ups están apagados; update-system mantiene su escaneo de ediciones locales dentro del límite de argv.
- **Las divergencias del fork sobrevivieron al merge**: `providers/telegram.mjs` (parser exclusivo del fork, ADR-0001) y el `LOCATIONISH_RE` Unicode lookaround en `telegram-channel.mjs` (ADR-0002). El documento de tableros ahora enumera la fila `telegram-channel` mejorada de upstream, la fila `telegram` exclusiva del fork, Tech in Asia y el `max_pages` por defecto de Tencent subido 20 → 100.

### Notas

- **Sin cambios de comportamiento del SPA en esta versión**: es el tren de documentación más la re-fijación del padre. El despliegue ahora corre el padre 1.37.0; la tabla de estados canónicos no es tocada por el delta del padre — los estados del tracker se renderizan igual que antes.
- En el merge de upstream se resolvieron dos conflictos: `docs/SUPPORTED_JOB_BOARDS.md` (ambas filas telegram conservadas) y `test-all.mjs` (el `copyDirSync` basado en walkTree de upstream subsume el guard manual de checkouts anidados por `.git` del fork; la lista de import es la unión).

## [1.251.1] — 2026-10-12

**El filtro de especialización ahora coincide solo con palabras DISTINTIVAS del rol — la antigüedad y los sustantivos genéricos de trabajo ya no coinciden una vacante por sí mismos — y remote-qa separa forma de idioma para que un deriva nunca marque en rojo A–G.**

### Corregido

- **El filtro de especialización elimina la antigüedad y los sustantivos genéricos de su comparador**: «Senior PHP Developer» coincidía con «Senior Java Developer» por el Senior/Developer compartido. El comparador conserva solo los tokens distintivos (PHP, Go, Platform, SRE, Backend…); un rol sin tokens distintivos («Software Engineer») retrocede a la coincidencia de frase completa. Los límites de palabra se mantienen: «Go» nunca coincide con «Golang» ni «Google».
- **remote-qa separa forma de idioma**: el indicador A–G se juzga solo por códigos de bloques/SCORE_SUMMARY/looping; un deriva `report not in <locale>` pasa a su propio indicador y columna de warnings (la tabla gana la 4ª columna que faltaba; los códigos se guardan por fila).
- **La barra del mapa es un verdadero 50/50 a 390 px** (la división 58/42 dejaba el buscador en 124 px y truncaba su marcador), y la regla CSS muerta `.job-map-job-select` se ha eliminado.
- **CodeQL 552** — la variable sin uso `OVERLAYS` en el test design-qa eliminada.

### Notas

- Las millas siguen aplazadas por el propietario. El deriva de idioma ta queda como limitación DOCUMENTADA del backend hermes (2–26 % de prosa entre corridas; A–G se sostiene): remote-qa la reporta como hallazgo esperado. La lista de tokens genéricos es mínima a propósito — ampliarla es una línea por idioma.
## [1.251.0] — 2026-10-12

**El select del mapa ahora filtra por ESPECIALIDAD de los ajustes (config/profile.yml → target_roles.primary): elige «Product Manager» o «Backend Engineer (Go / PHP)» y el mapa conserva solo las vacantes cuyo título lleva las palabras de ese rol. El localizador de lista de vacancias de v1.250.0 se elimina — era la herramienta equivocada (corrección del propietario).**

### Añadido

- **Filtro de especialización**: el select lista las especializaciones de los ajustes (target_roles.primary); elegir una conserva solo las vacantes cuyo título lleva uno de los tokens distintivos del rol (por límites de palabra, sin mayúsculas — «Go» nunca coincide con «Google»); Reset devuelve todas.
- **El localizador de lista de v1.250.0 se elimina** — el sustituye: filtro por especialización, no lista de vacantes (corrección del propietario).
### Cambiado

- Two mobile-map height specs: the floor moves 600 -> 540 px (the toolbar takes ~90 px of the viewport).
### Notas

- Las millas siguen aplazadas por el propietario. El matching es deliberadamente SOLO por título con las palabras de los ajustes: empresas o descripciones meterían vacantes ajenas en la especialización. Una vacante fuera de todos los roles configurados sigue visible en «Todas».


## [1.250.0] — 2026-10-12

**La página del mapa se vuelve operativa: un localizador de vacancias sobre el mapa vuela hacia cualquier vacante visible y abre su tarjeta emergente (también en escritorio), y una búsqueda de texto acota el mapa por empresa o puesto — ambas sobreviven a la recarga.**

### Añadido

- **Localizador de vacancias**: un select sobre el mapa lista las vacantes visibles (post-filtro) ordenadas por empresa+título; elegir una vuela al círculo y abre su tarjeta — también en escritorio.
- **Búsqueda de texto**: reduce el mapa por empresa+puesto (sin mayúsculas en la comparación; el campo guarda el caso escrito), persiste en map-prefs y Reset lo limpia.
- **El FAB ya no cubre la atribución en `#/map`** a todos los anchos.
### Corregido

- Dos especificaciones de altura móvil: el suelo pasa a 540 px (la barra toma ~90 px del viewport).
### Notas

- Las millas quedan aplazadas por el propietario al siguiente release. Las 4 claves i18n nuevas entran en los 18 diccionarios y el snapshot ensamblado se regenera. El localizador siempre abre la pre vista (navegar lo derrotaría); el círculo se encuentra por la referencia inversa __job — no _point, que L.Circle ya posee.

## [1.249.0] — 2026-10-11

**El mapa de empleos ahora prioriza la relevancia: una escala tranquila de turquesa a gris destaca las mejores ofertas, los filtros de puntuación y trayecto se conservan, el móvil usa un mapa a pantalla completa con vista previa al tocar y el tracker comparte filtro y orden de trayecto.**

## [1.248.8] — 2026-10-11

**Paridad con el padre: el fork y web-ui se sincronizan con el delta de 115 commits del upstream — una nueva fuente PageUp, las celdas URL del rastreador se analizan como enlaces markdown, el estado Assessment — más el trabajo de idioma ta/ja: los informes en bucle se cortan y se nombran, el esqueleto de encabezados mantiene A–G estable, y la cuota de escritura se lee solo en prosa.**

### Añadido

### Corregido

- **Nueva fuente PageUp** (105 adaptadores EN / 110 fuentes); las celdas URL del rastreador se analizan como enlaces markdown (el href es la clave de deduplicación); el estado Assessment llega vía states.yml.
- **Informe en bucle cortado y nombrado** (`report looping (block B repeated)`), esqueleto de encabezados `## A) … ## G)` para no-EN.
- **La cuota de escritura lee solo prosa** (tablas, SCORE_SUMMARY, código y URLs fuera) — un informe japonés con tablas latinas ya no flaquea.
- **/api/evaluate avisa `report not in <locale>`** y remote-qa imprime los códigos en una columna.
### Notas

- No portado (documentado): la infraestructura scan-ats-full (fetchListing/listingIdentity/_connection-scope — web-ui no tiene barrido reverse-ATS), el grabador de historial de vencidos en liveness (web-ui no escribe scan-history; el planificador puro se porta cuando aparezca un escritor), coverage-check/discover/story-bank/pdf --ats/text mode/domain_filter (solo CLI), el fix de req-id en dedup-tracker (web-ui no tiene dedup-tracker), README.vi.md (el conjunto de locales de web-ui es propio). El fork del padre defiende ADR-0001/0002: telegram.mjs sobrevive, LOCATIONISH_RE Unicode se mantiene (el upstream lo revirtió a \b ASCII).

## [1.248.7] — 2026-10-11

**La función de la cabecera del informe ahora lee la convención real del padre — `# Evaluation: {Company} — {Role}` — en lugar de asumir `# <Función> — <Empresa>`, así que el rastreador ya no lleva «Evaluation: <Empresa>» como función; un informe en el idioma equivocado avisa en lugar de guardarse en silencio; y la charla del modelo antes del H1 desaparece de los informes guardados.**

### Corregido

- **La etiqueta localizada se quita primero** (`Evaluation:`, `Оценка вакансии:` y 16 variantes más); tras la etiqueta `Company — Role` → la función es el lado derecho; sin etiqueta `Role — Company` → la izquierda; la parte que nombra a la empresa decide; la función nunca es la empresa ni una palabra de etiqueta — el respaldo es la línea de la publicación limpia.
- **cleanup-plan suma los N de las líneas** (`— N dirty-URL line(s)`), no cuenta archivos — un archivo con 5 URLs sucias daba 1, no 5.
- **Un informe en el idioma equivocado avisa**: el prompt abre Y cierra con la instrucción obligatoria de idioma (todo el informe, tablas incluidas), y el pipeline valida el idioma del informe guardado — el deriva aparece como aviso `report not in <locale>`.
- **Sin charla del modelo antes del H1** — el informe empieza en su línea de encabezado.
### Notas

- No portado y sin tocar (verificado en el regression v1.248.6): el fetch embed, la estructura de líneas del post («Компания : X»), el dedup «## Rejected», el rechazo de la raíz de dominio antes del fetch, la honradez de recon/link-check y los modos cleanup. La validación de idioma es un aviso — el informe (ya validado en contenido A–G + puntuación) se guarda; el operador ve la deriva y puede repetir la evaluación.

## [1.248.6] — 2026-10-10

**Pulido posregresión de la cadena de Telegram: una publicación real conserva su estructura de líneas (la etiqueta «Компания : X» y la línea del rol se encuentran donde realmente están), el rol del rastreador proviene del encabezado del informe en lugar de una línea cruda de la publicación, y las superficies operativas (recon, cleanup-plan, link-check) informan lo que dicen que informan.**

### Corregido

- **Una publicación de t.me ya no se pega en una sola línea**: `<br>` (y `</blockquote>`) ahora se convierten en salto de línea antes de quitar las etiquetas, y las entidades HTML numéricas se decodifican; el patrón de la etiqueta de empresa acepta «Empresa : X» con espacio antes de los dos puntos.
- **El rol del rastreador viene del encabezado del informe**: el H1 sigue la convención `# <Rol> — <Empresa>` (se toma el lado del rol); la línea de respaldo se limpia — sin hashtags, sin emojis, ≤80 caracteres.
- **`## Rejected` ya no se duplica**: la sección se crea una vez; cada rechazo añade su línea dentro de la sección existente.
- **La raíz de dominio se rechaza antes de la solicitud**: la comprobación de `pathname` se ejecuta antes del fetch — una URL basura no cuesta nada.
- **Recon calcula la señal del contrato en lugar de afirmarla**: `honours rejected:` es `yes` solo si el `auto-pipeline.mjs` desplegado contiene `markPipelineRejected`; el contador de marcas ya no imprime `0` dos veces.
- **cleanup-plan informa números por categoría**: informes t-role a mover, líneas dirty-URL en pipeline, filas test-row en el rastreador — en lugar de un único `grep -c` que contaba su propia línea de éxito.
- **link-check trata los 5xx de github.com como no verificados**: tres ejecuciones seguidas dieron 503 en enlaces blob desde los runners de Actions mientras otras redes los veían 200 — detrás del muro de bots, no como enlaces rotos.
### Notas

- No portado y sin tocar (verificado en el regression de v1.248.5): el propio embed-fetch, el contrato de salto en pipeline, los tests offline _setLookup, la aceptación de ordinales uk, los límites de palabra en el filtro de rol y el modo cleanup-apply. El conteo por categorías de cleanup-plan lee las etiquetas de salida del propio script — renombrarlas rompería los contadores en silencio.

## [1.248.5] — 2026-10-10

**Reforzamiento posregresión: las entradas individuales de t.me ahora obtienen el propio texto del post (forma embed), una entrada rechazada sale del pool del temporizador de evaluación del lado del servidor, y la numeración nativa de bloques en un informe ucraniano es aceptada — además, un test que usaba la red en secreto queda offline para siempre.**

### Corregido

- **Las entradas de t.me por fin se evalúan**: la página de un solo post solo sirve el encabezado del canal en HTML plano (~0,2 KB — «View in Telegram» y nada más), el modelo recibía una descripción vacía y cada entrada de Telegram moría en la evaluación. La obtención ahora reescribe `t.me/<canal>/<id>` (y la forma de feed `t.me/s/…`) a la forma embed (`?embed=1&mode=tme`) — mismo host, validación SSRF sin cambios — y lee el post de `.tgme_widget_message_text` (respaldo: `og:description`). Sin texto del widget → rechazo en el paso fetch (`telegram post has no text`, `rejected: true`) antes de gastar tokens del LLM.
- **El temporizador de evaluación deja de pagar de nuevo por las entradas rechazadas (contrato del lado del servidor)**: una entrada rechazada se marca ahora en `data/pipeline.md` — su línea sale de la valla de URLs y aterriza en una sección `## Rejected` con un motivo corto (idempotente, nunca duplicado). El temporizador toma URLs desnudas de la valla, así que una entrada marcada se salta de forma natural — sin depender de las interioridades del script del temporizador. Recon imprime `pipeline rejected marks: N` + `honours rejected: yes (server-side)` en lugar de buscar en el script.
- **Los informes ucranianos vuelven a pasar la validación A–G**: un modelo uk numera los bloques según el orden de su propio alfabeto (А Б В Г Д Є Ж), y el paso de lookalike solo contaba А/В/Е — exactamente los bloques C, D, F, G faltaban en producción (2/2 reproducciones). El validador ahora acepta la secuencia ordinal ucraniana cuando los encabezados aparecen en orden (la misma disciplina que abjad para ar y devanagari para hi), y el prompt de evaluación para cada locale exige explícitamente `A`–`G` latinas.
- **La puerta de palabras clave de rol se activa por palabras, no por subcadenas**: las raíces `linkedin.com/` y `x.com/` pasaban la puerta porque `lead`/`it` vivían dentro del texto de interfaz de la página. Las palabras clave ahora coinciden en límites de palabras Unicode, y una raíz de dominio (URL sin ruta) se rechaza antes de la llamada al LLM.
- **Un test unitario ya no necesita la red en vivo**: el test no-hints (`tests/auto-pipeline-jd-gate.test.mjs`) sustituía el transporte HTTP pero seguía haciendo una consulta DNS real — verde en CI solo porque el runner tenía conectividad. safe-fetch ganó un hook `_setLookup()` (el propio resolvedor es reemplazable en tests; el código de producción nunca lo sobreescribe), y el test resuelve offline.

### Añadido

- **Modos de workflow `cleanup-plan` / `cleanup-apply` en deploy.yml**: la limpieza de basura QA en producción (post-qa-cleanup) se ejecuta del lado del servidor sin SSH desde un portátil. El registro lleva solo números — sin nombres de archivo ni vistas previas de líneas, porque el registro es público y los nombres de archivo contienen nombres de empresas. El paso Verify se omite para los modos de limpieza.

### Notas

- No portado: el compilador de ubicaciones por límites de palabras y la tabla de estados USPS del padre (documentado desde v1.248.1). El contrato de salto de entradas rechazadas vive en el servidor (marcado en data/pipeline.md), no en el script del temporizador — está fuera del repositorio y no se modifica a propósito.


## [1.248.4] — 2026-10-10

**La cadena de resolución de rol para entradas de Telegram: una publicación cirílica con una vacante real ahora produce un informe con nombre en vez de un archivo `unknown-role` rechazado — y la llamada al LLM solo se dispara para entradas que vale la pena evaluar.**

### Corregido

- **La cadena de rol funciona para publicaciones cirílicas**: la lista de palabras clave suma desarrollador/programmista/ingeniero/analista/manager/руководитель/timlid/lid/diseñador/tester/QA/arquitecto/especialista/director/DevOps/SRE (la antigua era solo EN: 0 de 40 publicaciones reales obtenían un rol), se consulta la cabecera del informe (`parseReportHeader` — el modelo escribe el rol en el H1) y la primera línea con sentido del post es el último recurso.
- **La puerta de identidad se movió ANTES de la llamada al LLM**: una entrada sin empresa ni rastro de rol falla en el paso fetch (`rejected: true`) — no se gastan tokens en una evaluación que se iba a rechazar de todos modos.
- **`t.me/s/<canal>/<id>` ya no nombra la empresa «S»** — se salta el segmento de vista previa; ambas formas de enlace resuelven al canal.
- **Las autoetiquetas «Компания: X» en publicaciones de Telegram** se respetan (y «…в компании X» a mitad de frase para hosts de mensajería).

### Añadido

- **Los fallos del auto-pipeline llevan `rejected: true` en el error SSE** — el temporizador de evaluación del servidor usa la marca para saltarse la entrada del pipeline en vez de reintentarla cada 2 horas.

### Notas

- No portado: el compilador de localización con límites de palabra del padre y su tabla USPS (documentado desde v1.248.1).
- El bloque «Translations» del README se genera desde una lista canónica, con un test de paridad en CI (17 enlaces por archivo, el propio nunca enlazado) — ar/pl/uk ganaron el bloque; se eliminó la deriva de separadores `|`/`·`.

## [1.248.3] — 2026-10-10

**Continuación de la ronda de regresión: el temporizador de evaluación ya no puede archivar bajo ningún concepto basura de Telegram sin nombre, la limpieza QA ya no borra ofertas reales de Telegram, la atribución del mapa vuelve a verse y los chips del panel leen ≥ 4.5:1.**

### Corregido

- **El auto-pipeline valida ANTES de guardar**: un informe sin puntuación 0–5 o sin bloques A–G termina la ejecución en el paso evaluate (`rejected: true` en la carga SSE) — sin archivo de informe ni fila del tracker. Las entradas de t.me que superaban la puerta de longitud de v1.248.2 produjeron dos basuras más tras esa versión; ahora las entradas sin nombre se rechazan con `company/role not identifiable`.
- **`guessCompanyRole` ya no inventa una empresa desde hosts de mensajería**: `t.me`, `telegram.me`, `vk.com`, `linkedin.com` y amigos están en EMPTY_DOMAINS; una publicación de Telegram retrocede al nombre del canal, y una entrada sin nombre se rechaza en vez de archivarse como `unknown-role`.
- **`post-qa-cleanup` lee primero la puntuación de la cabecera**: auto-pipeline elimina el bloque SCORE_SUMMARY antes de guardar, así que la vieja comprobación solo-summary marcaba cada oferta de Telegram guardada como basura — en producción 8 de 41 llevan puntuación en la cabecera y `--apply` las habría borrado. La puntuación de cabecera (vía `parseReportHeader`) es ahora la señal primaria; el bloque queda como respaldo. El dry-run imprime el motivo por archivo.
- **La atribución de Leaflet se ve en #/map** — el FAB de docs la cubría (violación de la licencia OSM); la esquina se eleva 96px.
- **Los chips del panel superan 4.5:1** — las etiquetas `dash-chip` y la variante `--manual` pasan a `--foggy-strong` (antes 4.31:1).

### Añadido

- **Los fallos del auto-pipeline llevan `rejected: true` en el error SSE** — el temporizador de evaluación del servidor usa el indicador para saltarse la entrada del pipeline en vez de reintentarla cada 2 horas.

### Notas

- El desvío ar/ja **no se repitió** en la re-ejecución (ver v1.248.2).
- La limpieza de producción sigue esperando un sí explícito del usuario (CAR-61c); con esta corrección la limpieza ya no puede borrar las ofertas reales de Telegram.

## [1.248.2] — 2026-10-10

**Ronda de regresión: el temporizador de evaluación ya no convierte basura del pipeline en «Last evaluation», el análisis de SCORE sobrevive a formatos reales y el tracker por fin habla tu idioma.**

### Corregido

- **Los informes con JD vacío ya no se escriben.** La puerta de JD del auto-pipeline sube de 50 a 200 caracteres antes de la llamada al LLM: las páginas-placeholder (`example.com/qa-v167-…`) terminan en un error SSE + aviso en consola en vez de un informe `…-t-role-<ts>.md` que el panel mostraba como «Last evaluation» (42 archivos en producción).
- **El análisis de SCORE_SUMMARY sobrevive a formatos reales**: «4,2/5», «4.2 / 5», «**4.2**», «SCORE :» validan; una coma con 1–2 dígitos es decimal, con 3 es millares (el código antiguo leía «4,200» como 4.2 y pasaba la puerta 0–5). Un fallo registra solo la línea `SCORE:` — nunca el contenido del informe (los logs de CI son públicos).
- **Los estados del tracker se traducen**: pestañas y badges muestran etiquetas localizadas en las 18 locales; el valor canónico en datos, filtros y URL no se toca.
- **ETA honesta**: «⏱ ~30s» pasó a «~2–4 min» en evaluate/advisor/informe de mercado (el rango real es 86–285 s), y el subtítulo de evaluate lee **A–G**.
- **Accesibilidad**: el contador de API-keys de config y el del pipeline superan 4.5:1 (antes 4.31:1); un chip de faceta con valor vacío ya no se renderiza sin nombre accesible.
- **Pulido de UI**: el botón Delete de búsquedas guardadas se ve destructivo solo con una búsqueda seleccionada (si no, deshabilitado); la tarjeta EMAIL del perfil no se recorta a 1440 px; la píldora live-evals ganó espaciado icono/texto incluido RTL; el FAB de docs no cubre la atribución de Leaflet; el «?» de help ya no salta bajo las pestañas de stats; usage ganó aire entre subtítulo y pestañas; health ahora dice **career-ops-ui**.

### Añadido

- **`scripts/post-qa-cleanup.mjs`**: dry-run por defecto, `--apply` con copias automáticas (`*.bak-<ts>`, informes movidos a `qa/cleanup-backup-<ts>/`): filas ZZ-QA-TEST del tracker, informes `*-t-role-*` sin SCORE válido y entradas `example.com` del pipeline.

### Notas

- El desvío ar/ja de la ronda de regresión **no se repitió** en la re-ejecución (ambos: lang ✓ + A–G ✓) — la entrada ta del language-check y el análisis de SCORE se envían como defensa en profundidad.
- La **limpieza de producción espera un sí explícito del usuario**: primero el plan en dry-run, luego `--apply`.

## [1.248.1] — 2026-10-09

**`location_filter` gana los niveles `always_allow` y `block_hard` del padre (CAR-60): una cadena de ubicación multipaís sobrevive a una lista de bloqueo de hermanos, y un bloqueo explícito duro ya no puede rescatarse.**

### Corregido

- `always_allow` vence a `block`: con `block: [romania, poland, croatia]` y `always_allow: [united kingdom]`, la celda combinada de workable «London, United Kingdom · Romania · Poland · Croatia» pasa: la región propia es una opción (el caso consumidor de workable #4806, ahora en forma paterna).
- `block_hard` vence a `always_allow`: términos de nivel país que nunca deben rescatarse por un acierto de always_allow en otra parte de la cadena.
- `strict: true` ya cuenta `block_hard` como nivel restrictivo; la sección `location_filter` de docs/help documenta ambos niveles ×18.

### Notas

- No portado esta vez a propósito: el compilador de palabras clave de ubicación con límites de palabra del padre y su tabla de estados USPS (web-ui mantiene coincidencia de subcadena; la tabla sirve a configuraciones centradas en EE. UU. — archívalo bajo CAR-60 si hace falta). La forma de lista de permisos del test consumidor de workable queda como segundo veredicto junto al nuevo de forma paterna.

## [1.248.0] — 2026-10-09

**Paridad con el padre: cinco correcciones de proveedores/liveness portadas — los tableros que movieron su API siguen funcionando y un banner de cierre en su propia línea ya no se pasa por alto.**

### Corregido

- **Gupy sigue a la API hasta `portal.gupy.io`** y envía los nombres de filtro que la API lee de verdad (`workplaceType`/`type`): los nombres plurales antiguos se ignoraban en silencio; `country` ya no se envía (un país configurado genera un aviso con el nombre en vez de enviarse). Los empleadores confidenciales caen por coincidencia exacta de etiqueta («Confidencial Seguros» sobrevive) y `max_pages` se limita a 100: la API responde 400 pasado el offset 10 000, y el aviso de truncado ahora sugiere acotar palabras clave.
- **Workable conserva todos los países de una oferta multicountry**: los hermanos bajo la misma URL de empleo se pliegan en una fila («London, United Kingdom · Romania · Poland · Croatia») en lugar de ganar el primer país.
- **Liveness: un banner en su propia línea no es parte de la línea superior**: «Sign in if you want to apply» / «Get notified when this position is filled» bajo una oferta se lee como la cláusula de cierre que es, mientras un genuino «until filled» a través de líneas sigue leyéndose activo.
- **Radancy lee un elemento hermano `job-location`** en el marcado antiguo de tarjetas (los layout de la familia Barclays ponen la localización tras `</a>`): las filas sin localización propia quedan vacías en vez de tomar la del vecino.
- **Los enlaces de respaldo de SmartRecruiters conservan el slug configurado**: una oferta sin `ref` fiable sintetiza su URL pública desde el slug del tenant, nunca desde el nombre visible.

### Añadido

- No portados, documentado: el arreglo `_http` de proxy `fetchImpl` del padre (web-ui no tiene rama de proxy: portarlo anularía la comprobación de identidad del guardia DNS-rebinding y añadiría una dependencia undici que el repo evita a propósito); `verify-ats` (+226 líneas) y `cv-facts` del padre (web-ui implementa su propio scoring ATS y parseo de CV); el dashboard Go TUI y scripts CLI del padre; un reorden de imports en Teamtailor (cosmético).

### Notas

- Brecha conocida como seguimiento: el tier `always_allow` del filtro de ubicación del padre (el test consumidor de workable sobrevive a un bloque UK gracias a él) no existe en web-ui; el puerto expresa el mismo veredicto vía un test de allow-list. Archivado para un cambio aparte.

## [1.247.0] — 2026-10-09

**La cola del barrido de diseño CAR-49…58 está completa: todos los menores y pulidos restantes, más el mapa oscuro que la versión anterior aplazó a propósito.**

### Corregido

- **El mapa renderiza un tema oscuro real.** Zoom/capas/atribución se oscurecieron en v1.246.0; ahora los mosaicos también siguen: el modo oscuro dibuja la capa OSM con una inversión CSS (sin claves de proveedor) y hay un preajuste Carto-dark con clave vía `MAP_TILE_DARK_URL` (su host está permitido en el CSP `img-src`). La capa se remonta en vivo al cambiar de tema.
- **Los callouts amarillos tienen variante oscura** (`config`, `batch`, aviso del hero) con la mecánica de tokens de v1.246.0 — y se cazó una regresión: `.callout a` pisaba a `.btn-primary`; ahora con ámbito `:not(.btn)`.
- **La URL de la tarjeta de información de Apply ya no se corta** a mitad de palabra.
- **Los botones de cabecera del CV usan un solo sistema de iconos** (texto; fuera el mezclillo 📁/📄/💾).
- **Las pestañas de estado del tracker tienen un solo estilo de caja** — frase normal, con matices por locale (CJK/ar/hi/ta sin formas de género).
- **Los iconos de la barra superior son un único set de SVG de trazo** — fuera 🔔/🌙/🩺; el botón de tema dibuja sol/luna con CSS.
- **La tarjeta Pipeline del panel pierde su resaltado rosa** (anillo solo en hover/focus).
- **Borrar búsquedas guardadas se ve destructivo** (`.btn-danger`, no un fantasma neutro).
- **La vista previa de pipeline tiene estado vacío real** (título + pista + CTA, patrón tracker).
- **El metadato de tiempo/costo es un patrón único**: `UI.pageMeta` pinta ⏱ + costo en una línea bajo el título (evaluate/deep/auto/mode-page/orientation).
- **Auto-pipeline pierde su ✨** — el único h1 decorado vuelve al borde izquierdo común.
- **La URL de docs de batch es un enlace en línea**.
- **interview-digest / orientation tienen estados vacíos diseñados** (título + pista + CTA).
- **Export de career-plan queda deshabilitado sin plan**, acciones en una fila.
- **stats: fuera el encabezado duplicado «Market report»** y el placeholder de región ya cabe (texto más corto ×18, ancho fijo).
- **Config ya no filtra rutas absolutas** — `displayPath()` del servidor muestra `~/…` o el nombre del archivo.
- **El helper de LLM_PROVIDER son tres líneas cortas** (×18 + `pre-line`), no un muro mono de 150 caracteres.
- **La tarjeta EMAIL del perfil mantiene la dirección en una línea** (puntos suspensivos; salto solo ≤480px).
- **El texto de Health ya no parte palabras** («Run buttons» entero; overflow-wrap anywhere).
- **El código en línea de help sobrevive en RTL** (aislado LTR, nowrap, desplazable).
- **La píldora «Live evals» del hero ya no colisiona** en ru/ar (flex-wrap, iconos no reducibles).

### Añadido

- **Preajuste de mosaicos oscuros** (`MAP_TILE_DARK_URL` + attribution) documentado en código; la ampliación del CSP `img-src` cubre el host de Carto.

### Notas

- El modo oscuro por defecto es una inversión CSS de OSM: Carto sin clave cerró sus mapas tras una API key (verificado), así que el preajuste con clave es opcional, no el defecto.

## [1.246.0] — 2026-10-09

**Los diez hallazgos principales del barrido de diseño sénior CAR-48 están corregidos, incluidos el bloqueante y los siete mayores.**

### Corregido

- **Apply oscuro: el enlace de la tarjeta de información vuelve a verse.** La tarjeta mantenía su superficie clara en modo oscuro; el enlace «Need Playwright? See …» quedaba en ≈1.0:1. `.callout--info` con tokens por tema (surface/border/text/link) sitúa el enlace oscuro en ≈7.3:1.
- **RTL ya no invierte las composiciones numéricas.** Las píldoras de puntuación («1.5 / 5»), las bandas de informes («≥ 4.5», «< 3.5») y el «/ 5.0» del panel reciben aislamiento direccional (spans LTR); el diccionario ar reformula los rangos numéricos con palabras donde la prosa lo pide.
- **El markdown del CV permanece LTR.** El textarea y la vista previa se renderizan con `dir="ltr"` en árabe; el resto sigue RTL.
- **La columna DATE de informes no parte nunca más** una fecha ISO (nowrap + cifras tabulares).
- **La barra lateral termina sobre el HUD de uso** (reserva del scrollport + desvanecido): el último elemento de navegación ya no queda debajo del panel; espejado para RTL.
- **Escaneo móvil @390: «Save search» se ve completo**: la fila de controles salta y se comprime en vez de recortarse en el borde.
- **Los controles del mapa siguen el tema oscuro** (zoom, capas, atribución). Los mosaicos no cambian a propósito: su origen está fijado por la directiva CSP `img-src` del servidor.
- **El FAB de chat ya no tapa contenido interactivo**: el padding de desplazamiento lo despeja (botones Disable de Portals, píldora de puntuación de Reports, entrada de two-pager, atribución de Leaflet).
- **El registro de actividad habla el idioma de la interfaz**: 22 slugs de acción localizados ×18 locales (con fallback al id crudo) y chips de filtro traducidos; la columna TARGET permanece (la llena auto-pipeline).
- **Los formularios de assessments tienen etiquetas reales** (frase normal, enlace `htmlFor`/`id`) en lugar de solo marcadores.

### Notas

- No en esta versión: mosaicos oscuros del mapa (requiere ampliar el CSP `img-src`; cambio del servidor, no hecho en cliente a propósito); variantes oscuras de los callouts amarillos (`config`, `batch`): la mecánica de tokens ya queda lista.

## [1.245.0] — 2026-10-09

**El tamil (தமிழ்) se une como el 18.º idioma de la interfaz: el primer idioma nuevo desde la ola de 17, con paridad completa de claves.**

### Añadido

- **Tamil (`ta`): 1449/1449 claves** con paridad completa respecto a `en`, sin marcadores perdidos, con las convenciones índicas-técnicas al estilo hi (proveedores, modelos, rutas y comandos permanecen en latino). `detect()` acepta `ta`, `ta-IN`, `ta-LK`; el tamil es LTR (fijado por prueba).
- **docs/help/ta.md completo** (33 H2 / 125 H3, recuentos de fuentes verificados contra el registro vivo, anclas canary de Hermes, YAML literal), más los espejos README.ta.md y CHANGELOG.ta.md.
- **Puertas de enumeración 17 → 18**: LANGS, pruebas de detect, auditoría i18n, paridad de changelogs, guarda RTL, `langs` de CI — que también incorpora `hi`, antes ausente de la lista.

### Notas

- El landing de cvstart.org sigue en 17 locales por ahora — traducirlo es una tarea aparte; la sincronización de contenido del sitio ya publica docs/help/ta.md y el changelog ta.
- REPORT_LABELS de `report-header.js` sigue en 17: el análisis de informes tamiles llegará con la generación de informes tamiles en el repo padre.

## [1.244.2] — 2026-10-08

**El pulido de la página de escaneo: el lanzador, la barra de estado, el panel de reposts y los filtros se rediseñan como un chrome consistente — y la tabla de resultados ya no puede ser estirada por datos del board.**

### Corregido

- **Las celdas de salario muestran solo el rango monetario.** Algunos boards ponen toda la descripción de beneficios en el campo del salario — la celda visible ahora muestra solo el tramo económico y mueve el texto al tooltip (antes: una celda de 6 líneas que estiraba cada fila).
- **Las filas con título vacío muestran la empresa** (y luego un guion neutro) en lugar de una celda gigante en blanco.
- **El badge de seniority nunca se parte** en su columna de ancho fijo.
- **Las filas sin puntuación muestran un «◎ —» atenuado** con tooltip explicando que la comparación con el dos-páginas no encontró coincidencias (antes: nada, lo que parecía roto junto a filas con puntuación).

### Añadido

- **Rediseño del chrome: tarjeta lanzadora (fila de controles alineada, botón primario dominante), barra de estado del terminal con punto de estado (reposo/ejecutando/listo/error) safe para reduced-motion, panel de reposts con tope de altura y cabecera sticky (un dataset de 1,560 clústeres renderizaba un panel de 155,000 px), y el bloque de filtros como cuadrícula responsiva uniforme con pie alineado.**

### Notas

- Todo lo demás en #/scan es idéntico a v1.244.1 — solo cambiaron el pulido del chrome y las cuatro correcciones anteriores. Tests 5045 → 5068 unit.

## [1.244.1] — 2026-10-08

### Corregido

- **Scan icons announce real values.** The boost/fit/score icons' accessible names leaked the raw dict templates ("Fit: {band}", "Boosted by {by}") — `{band}`/`{by}`/`{score}` are now substituted (band word, booster keyword, numeric score). [HIGH a11y, caught live in the v1.244.0 regression round]
- **Title pipes split correctly.** A 4-segment title like «C++ | Rust | Go Developer | Onsite» no longer lifts "Go Developer" out as a "country" — the split demands the segment resolves to a real country (conservative `Countries.detectCountry`).
- **Meta dates render for every row.** `daysSince` accepted date-only ISO, but the API serves full timestamps for ~83% of dated rows — those rows showed no date segment.

### Notas

- Todo lo demás en #/scan es idéntico a v1.244.0 — solo cambiaron las tres correcciones anteriores.
- Deliberadamente no hecho: estado de filtros en el hash, navegación de filas por teclado y el parseo de `5 lakhs INR` (pendientes previos).

## [1.244.0] — 2026-10-08

**Los resultados del escaneo se leen como una lista, no como un muro: una vacante = dos líneas, las señales son iconos, y un escaneo de 700 filas es una tabla paginada en vez de una página de 37,000 px.**

### Corregido

- **Anatomía de la fila.** Cada vacante se muestra como una fila acotada de dos líneas: línea 1 el título, línea 2 `company · location · source · date · work-type`. El badge de boost, la banda de encaje del título y la puntuación se convirtieron en iconos con nombres accesibles localizados y tooltips (los lectores de pantalla leen «Соответствие: сильное» / "Fit: strong", no un muro de palabras); los badges de confianza y reubicación se plegaron en el mismo raíl. Seniority y salario quedan como columnas auxiliares solo de escritorio.
- **Higiene del título.** Un segmento final `| Germany | Remote` se separa del título hacia la línea de metadatos — consciente de Unicode, solo cuando el final es un marcador real de modalidad y el segmento medio tiene forma de lugar (las barras legítimas como "C++ | Rust | Go Developer" nunca se dividen).
- **Fin del desbordamiento horizontal.** Layout de tabla fijo, `min-width: 0`, título/metadatos de una línea con elipses y el texto completo en el tooltip: cero desbordamiento de página y cero scroll interno de tabla a 1440 px y 390 px (la página antigua desbordaba 675 px en móvil).
- **Paginación.** Los resultados se muestran a 50 por página (25/50/100/200 seleccionables) — un escaneo de 700 filas mide ahora ~4,600 px en vez de ~37,000 px, y el DOM contiene ~1,000 nodos en lugar de 5,500+.

### Añadido

- **Pruebas de contrato de layout**: la fila de dos líneas, los nombres accesibles de los iconos (en + ru), el presupuesto de nodos de paginación y el guardia de conteo/orden de title-fit corren en la suite del navegador — el rediseño no puede regresar en silencio.

### Notas

- Tests **5036 → 5045** unit, la suite del navegador ganó los contratos de layout, cobertura media **98.14 % líneas / 89.34 % ramas** (suelo 96/86).
- Lo que el escáner encuentra, las fórmulas de puntuación y `last-scan.json` no se tocan — title-fit sigue siendo una anotación.
- No está en esta release: estado de filtros en el hash de URL y navegación de filas por teclado (siguiente); el parseo de `5 lakhs INR` (preexistente).

## [1.243.2] — 2026-10-08

### Corregido

- **Versión desplegable cortada como v1.243.2.** El tag git v1.243.1 fue re-apuntado después de publicarse, y el `git fetch --tags` del servidor rechaza correctamente sobrescribir un tag existente — así que v1.243.1 nunca fue desplegable. Este tag lleva el árbol idéntico (el fix del listener window del modal en v1.243.0) más este incremento de versión. Nada más cambió; el tarball de npm 1.243.1 ya contenía el fix.
### Notas

- El código de la aplicación es idéntico a v1.243.1 — solo la etiqueta desplegable es nueva (el `git fetch --tags` del servidor rechazó la v1.243.1 re-apuntada).
- Deliberadamente no hecho: forzar la actualización del tag en el servidor (nunca se mueve un tag publicado).

## [1.243.1] — 2026-10-08

### Corregido

- **El modal «Registrar resultado» ya se cierra de verdad al navegar.** El guardia de v1.243.0 escuchaba `hashchange` en `document`, donde ese evento nunca se dispara — el arreglo llegó muerto y el modal seguía bloqueando la vista siguiente (detectado en producción por la ronda de regresión v1.243.1). El guardia escucha en `window`; la prueba también despacha allí y se verificó roja contra el código roto.

## [1.243.0] — 2026-10-08

**La capa del navegador protege tu trabajo y habla tu idioma: ninguna edición se pierde sin avisar, ningún fallo en silencio, ningún inglés residual en una interfaz traducida, contraste AA en todas partes.**

### Corregido

- **Las ediciones sin guardar sobreviven a los re-renderizados.** El editor de CV mantiene un búfer sucio y lo restaura en cada render — Cancelar, un cambio de idioma o navegar a CV Studio ahora avisan en lugar de descartar; el plan de carrera conserva su texto generado igualmente. Los fallos de carga en Config/CV Studio/career-plan/memory/two-pager muestran un error y deshabilitan Guardar en lugar de sobrescribir el archivo con blanks.
- **El modal «Registrar resultado» ya no sobrevive a la navegación.** Abrirlo en `#/tracker` y pulsar otra vista lo dejaba bloqueando la página entera (detectado en la regresión de dos entornos de v1.242.1) — ahora se cierra al cambiar de ruta; sus hermanos de scan también detienen sus flujos SSE y sueltan los listeners al navegar.
- **El análisis de salarios y palabras clave lee todos los alfabetos.** Los chips de palabras clave usan límites de palabra Unicode (cirílico, `c++`, `.net` filtran correctamente en vez de a cero filas); un parser de salario compartido arregla `$182.9K - $240K`, `от 100 000 руб`, `100 тыс. руб.`, `50 000 Kč` (era 50M USD) y la semántica de rangos (`$100-150K`); «Germany or Netherlands» obligatorio ya no cuenta como cumplido Y violado a la vez.
- **Los streams se asientan exactamente una vez.** Una conexión SSE caída entregaba el error dos veces y podía dejar Generar deshabilitado para siempre; cada estado terminal (done/error/cierre/throw, incluido un proceso hijo muerto) asienta un único camino y reactiva el botón. El auto-pipeline vuelca su último fotograma bufferizado en lugar de descartarlo.
- **Privacidad y corrección en los caminos pequeños.** El cuerpo del bug-report ya no lleva la URL de la vacante evaluada ni slugs de informes; la privacidad del CV enmascara enlaces `linkedin.com/in/…` desnudos, nombres EN MAYÚSCULAS y deja de destrozar fechas UE; la resolución de países toma la coincidencia más larga y se niega a adivinar cuando se nombran dos países («Cambridge, MA» ya no → UK); las descargas conservan nombres de archivo en cirílico.
- **Router y a11y.** El skip link ya no cae en 404 como `ontent`; el elemento de nav activo lleva `aria-current="page"`; un solo `<main>`/un solo `<nav>`; Escape cierra el drawer móvil (que ahora está realmente fuera del orden de tabulación cuando está cerrado); `scroll-padding-top` mantiene el foco visible tras las barras sticky; el banner sticky ya no tapa la topbar.
- **El contraste es AA en ambos temas** — los toasts del tema oscuro eran blanco-sobre-blanco (1.10:1): toasts, botones, banners y enlaces sobre `--rausch` ahora resuelven mediante tokens invariantes del tema, protegidos por pruebas de contrato WCAG calculadas (≥ 4.5:1).
- **Todo lo demás de la ronda**: evaluate muestra el aviso de truncamiento; memory/two-pager se niegan a Guardar sobre una carga fallida; scan deja de huérfanar su SSE; los resultados de scan clasifican los boards con API desde el registro del servidor en vez de una regex desfasada; «Proceed with Caution» del tracker es un aviso, no un badge rojo; las estadísticas pliegan estados localizados; los gráficos de barras se leen bien en RTL; el FAB de docs ya no cubre contenido en móviles; `GET /app.js` responde 404 en vez del shell del índice; `GET /api/runners` lista sus acciones.

### Añadido

- **El danés entra en la detección automática** — un navegador `da-DK` ahora obtiene la interfaz en danés (el diccionario estaba completo, la detección lo ignoraba); `zh-Hant*` mapea a chino tradicional. `cv-diagnostics` — la lista de verificación del currículum — está completamente localizada (28 claves `diag.*` × 17). 26 etiquetas de field-spec añadidas; 31 claves muertas eliminadas; las listas de proveedores ya no afirman que Hermes es «el último del orden automático»; los aria-labels del docs-fab/menú están localizados.

### Notas

- Tests **4812 → 5036** unit, navegador **118 + nuevos contratos de navegación/contraste**, cobertura media **98.15 % líneas / 89.34 % ramas** (suelo 96/86).
- No está en esta release: el rediseño de `#/scan` (Fase 4 — v1.244.0, spec borrador); una clave dedicada `export.docxFailed` (el fallo reutiliza `common.error`); `5 lakhs INR` sigue parseando como 5 (preexistente).

## [1.242.1] — 2026-10-08

### Corregido

- **El archivo de la release vuelve a ir sin enlaces simbólicos de `node_modules`.** El tag git de v1.242.0 llevaba un symlink `node_modules` en la raíz y `site/node_modules` (un `git add -A` general los coló sin superar los patrones de ignore con barra final), lo que rompió la extracción tar del despliegue en el servidor — el despliegue hizo rollback con seguridad y producción siguió en 1.241.1. Ambos enlaces están fuera del repositorio y los patrones ignore ampliados; el tarball de npm nunca se vio afectado (npm excluye `node_modules` al empaquetar).

### Notas

- El código de la aplicación es idéntico a v1.242.0 — solo empaquetado. El contenido de corrección de fuentes llega a producción con este despliegue (v1.242.0 nunca llegó a producción; su despliegue en servidor se revirtió por el fallo de tar).
- Deliberadamente no hecho: re-etiquetar v1.242.0 (npm ya publicó 1.242.0; el tarball del registro está limpio — npm excluye `node_modules` al empaquetar).

## [1.242.0] — 2026-10-07

**La capa de datos del escáner vuelve a ser de fiar: las fuentes muertas están vivas, una respuesta malformada ya no puede hacerse pasar por un tablero vacío y una URL de tablero hostil ya no puede redirigir un escaneo.**

### Corregido

- **Las fuentes muertas vuelven a la vida.** justjoin (la envoltura de la API cambió a `{data, meta.next.cursor}`) lee su catálogo completo mediante un recorrido por cursor con los nuevos campos de salario; nofluffjobs responde 400 sin `salaryCurrency` — se envía la consulta obligatoria del padre y los resultados se paginan (`pageTo`). himalayas y jobicy solo veían las ~20 ofertas más recientes de catálogos de más de 100 000 — ambos recorren ahora sus catálogos completos (paginación por offset / cursor con topes de páginas).
- **Un 200 con la forma equivocada lanza un error en la página 1.** Unas ~40 fuentes leían respuestas malformadas o de desafío como «0 ofertas» y el escaneo «tenía éxito» en silencio. Las nuevas guardas de `server/lib/sources/_shape.mjs` (`requireArray` / `requireContainer` / `requireObject`) hacen el fallo ruidoso en todas las familias; un fallo en una página posterior conserva las páginas ya recogidas; la paginación se detiene según el recuento bruto de la página, no el filtrado.
- **SSRF: las comprobaciones de proveedor por subcadena se sustituyen por pines de host exacto analizados.** lever (`clever.com` contiene `lever.co`), greenhouse (5 hosts + los hosts heredados con slug de ruta `boards[.eu].greenhouse.io`), ashby, smartrecruiters, workable, gem REST, ibm, arbeitsagentur, hecklerkoch (solo www), workingnomads (`http://169.254.169.254` era alcanzable a pesar de la guarda DNS), remoteok, remotive, rss, successfactors. `redirect:'error'` en todas partes; las URLs de oferta deben ser `https:` en el host fijado (se descartan `javascript:` / `data:` / las de fuera del host).
- **Una entrada de portals mal configurada ya no puede abortar todo un escaneo.** `resolveAdapter` captura los errores lanzados por los adaptadores, `detectApi` se envuelve por empresa, los adaptadores que lanzan devuelven `null`; los errores de fetch de comeet ocultan `?token=` antes de que lleguen a los logs o a los registros de cuarentena.
- **Paginación y frescura.** workday recorre los tenants más allá de 100 ofertas (páginas por offset, `MAX_PAGES`); telegram conserva los posts MÁS RECIENTES y pagina con `?before=` en lugar de quedarse silenciosamente con los más antiguos; tencent sigue avanzando cuando falta `Count`; taleo analiza las tablas de encabezados en francés; avature se detiene según la longitud bruta de la página; marcas de fecha en UTC (amazon con desfase de un día al este de UTC, torre, workingnomads, trudvsem); entidades HTML decodificadas (geekjob, getmatch, hh); mycareersfuture emite la forma completa de oferta de 12 campos.
- **Detección de remoto endurecida.** arbeitsagentur, vdab, rippling, teamtailor: el porcentaje de contrato («Verpleegkundige (100%)», `bundesweit`) y la palabra «distributed» («Distributed Systems Engineer») ya no etiquetan como Remote los roles presenciales.

### Añadido

- `tests/adapters-pin-coverage.test.mjs` completa la cobertura de ramas de los pines de host que estos introdujeron.

### Notas

- Tests **4419 → 4812**, de navegador **118**. Cobertura media **98,15 % de líneas / 89,36 % de ramas** (suelo de la puerta 96 / 86).
- No incluido en esta versión: los hallazgos del cliente de la misma ronda de revisión (Fase 3 — vistas, libs, CSS/a11y, i18n); `sources/habr.mjs` sigue sin archivo de tests dedicado (exención de la línea base).

## [1.241.1] — 2026-10-07

**Las evaluaciones en vivo funcionan de principio a fin en todos los idiomas, el mapa de ofertas sitúa las ofertas largas con varias ubicaciones y un despliegue ya no mata un escaneo en curso.**

### Corregido

- **Las evaluaciones ven el método completo.** El presupuesto de contexto (144 KB) seguía cortando el final de `modes/oferta.md` una vez insertados el CV y el perfil, de modo que toda evaluación en vivo perdía sus últimos bloques. El presupuesto es ahora de 192 KB y el límite flexible del prompt de 256 KB, definidos una sola vez en `llm-dispatch.mjs`.
- **Informes en el idioma elegido.** La instrucción de idioma ahora abre el prompt además de cerrarlo, y las palabras corrientes (rol, equipo, diseño…) se escriben en el idioma del informe; solo los nombres, las tecnologías y las citas literales siguen en inglés. Corrige los informes en hindi y japonés que salían casi enteros en inglés.
- **Las evaluaciones lentas ya no acaban en HTTP 502.** El plazo de la evaluación es de 300 s (antes el del proveedor por defecto, 180 s).
- **Letras de bloque en hindi.** Se reconoce un informe que escribe las letras A–G en devanagari (`## ए)`, `## बी)` … `## जी)`), y `SCORE:` acepta dígitos locales (`३.८`, `٣٫٨`, `３．８`) y coma decimal.
- **Mapa de ofertas: ubicaciones largas.** Una celda como «Berlin Office · Berlin · Germany · Bosnia · …» (más de 300 caracteres) se rechazaba con HTTP 400 y la oferta se quedaba sin marcador. Ahora se usa el primer lugar real (`·`, `;`, `|`, ` / `, saltos de línea; se omiten los segmentos «Remote …», «(HQ)» y «Office»); solo se rechaza una consulta de más de 2000 caracteres.
- **Despliegue frente al escaneo horario.** El despliegue retiene los temporizadores de escaneo y de autoevaluación, espera a que termine el que esté en curso (hasta 15 min), reinicia y siempre reanuda los temporizadores, también en el rollback.

### Añadido

- **Mapa de ofertas en [cvstart.org](https://cvstart.org/#job-map)** en los 17 idiomas, y en los README en inglés y ruso.
- **Capturas del mapa en todos los idiomas**: una por idioma (`scripts/capture-map-screenshots.mjs`), en los 17 README, en cvstart.org y en un nuevo apartado de la ayuda, «Cómo usar el mapa» (§33, ×17).

### Notas

- Tests **4404 → 4419**, de navegador **118**. QA remoto (todas las rutas, el sitio, los enlaces y LLM en vivo × 17 idiomas) en verde en producción.
- No incluido en esta versión: evaluaciones en streaming; el límite de 300 s sigue siendo estricto (un modelo local lento aún puede alcanzarlo) y el puente de Hermes mantiene su llamada sin streaming.

## [1.241.0] — 2026-10-07

**Versión de endurecimiento a partir de una revisión de código con 28 agentes (~190 hallazgos verificados): se cierran las clases de seguridad, caída del proceso y pérdida de datos, además de un mapa de ofertas aportado por @bullitt186.**

### Añadido

- **Mapa de ofertas (`#/map`)** — las ofertas del pipeline, del último escaneo y del tracker sobre un mapa de OpenStreetMap, geocodificadas mediante Nominatim con un User-Agent identificativo, una cola de 1 petición/s, retroceso exponencial y una caché en disco. Leaflet se sirve desde este servidor (sin CDN); la CSP solo incorpora el origen de las teselas en `img-src`. Aportado por **@bullitt186** (#381).
- **Guarda de peticiones** — el servidor rechaza un `Host` que no sirve (DNS rebinding), así como las escrituras entre sitios y los GET con efectos secundarios (`/api/stream/*`, `/api/run/*`, `/api/geocode`). Un proxy inverso que reenvía un nombre público lo incluye en `ALLOWED_HOSTS`; el workflow de despliegue escribe ese drop-in de systemd a partir de la URL pública.
- **Puerta de cobertura** — `npm run test:coverage:gate` (`scripts/coverage-report.mjs`) imprime la cobertura de líneas y ramas por archivo y falla por debajo de una línea base que solo sube.

### Corregido

- **Una petición mal formada ya no detiene el servidor.** Express 4 ignoraba los manejadores asíncronos rechazados, de modo que un campo de tipo erróneo en `/api/deep`, `/api/auto-pipeline`, `/api/career-plan`, `/api/tracker` o un byte NUL en `/api/stats` terminaba el proceso; ahora son 400 en JSON, y cualquier otro rechazo se convierte en un 500.
- **Un escaneo abortado o fallido ya no borra los últimos resultados.** `last-scan.json` se conserva cuando se detiene un escaneo o todas las fuentes fallan, y un escaneo de una sola empresa fusiona en lugar de reemplazar. Una entrada mal configurada de `portals.yml` ya no aborta todo el escaneo.
- **Las evaluaciones ven el método completo.** Los archivos de modos se cortaban a 16 KB, de modo que `oferta.md` (92 KB) perdía los bloques C–G; los límites por archivo son ahora 128 KB para los modos y 64 KB para el CV, y se informa del recorte. Las respuestas vacías o cortadas fallan en lugar de escribir un informe vacío.
- **SSRF:** los saltos de redirección se vuelven a comprobar contra destinos privados, se comprueba cada respuesta DNS, el plazo del escaneo cubre el cuerpo, las claves `*_BASE_URL` solo van al host del proveedor (Hermes/Ollama: loopback o LAN), pandoc se ejecuta con `--sandbox`.
- **Bloqueos del bucle de eventos:** dos expresiones regulares cuadráticas (eliminación de HTML, saneado de markdown) sustituidas por escáneres lineales.
- **Pérdida de datos:** borrar una fila del pipeline conservaba la compensación de las demás; `$&` en una URL corrompía `pipeline.md`; los guardados de entrevista simulada, networking e investigación profunda sobrescribían archivos anteriores; el historial de entrevistas conservaba los primeros 40 turnos en lugar de los últimos.
- **Capa LLM:** el auto-pipeline y la investigación profunda respetan `LLM_PROVIDER` y todos los proveedores mediante el despacho compartido, registran el uso e informan del truncamiento; evaluate/test de Gemini ya no guardan un informe; OpenAI usa `max_completion_tokens`, y un `OPENAI_MODEL` solo de Codex se envía como `gpt-5`; la descripción del puesto se delimita como datos no confiables.
- **Los PDF de informe, profundos e inline** pasan `--skip-fact-check` (la verificación de hechos del CV bloqueaba cualquier informe con cifras); el formato de página del perfil ya no se sobrescribe.
- **Escáneres:** la cuarentena se indexa por URL (corregir una URL la reintenta), la deduplicación dentro de la ejecución por URL canónica, las entradas de lista en blanco ya no coinciden con todo, escrituras atómicas, las filas de historial `skipped_*` no cuentan como «vistas».
- **Control de procesos:** la escalada a SIGKILL nunca se disparaba; las ejecuciones por lotes matan todo su grupo de procesos al desconectarse.
- **CI y publicación:** la CI ejecuta ahora las puertas de paridad del changelog, de workflows y de i18n; permisos de workflow de mínimo privilegio; secretos de producción solo bajo el entorno `production`; el paquete npm incluye ahora `docs/help/`.
- **Tests:** ningún test toca ya la red ni el proyecto padre real (un `CAREER_OPS_ROOT` explícito se respeta siempre); los algoritmos copiados se sustituyen por el código de producción.

### Notas

- Tests **4056 → 4404**, de navegador **118**. Línea base de cobertura del servidor: líneas 96,7 %, ramas 86,3 % (`scripts/coverage-baseline.json`).
- Las especificaciones viven ahora en una sola carpeta, `docs/sdd/specs/`; el plan del programa es `docs/sdd/PLAN.md`, la matriz invariante→puerta `docs/sdd/TRACEABILITY.md`.
- **Nota para operadores:** detrás de un proxy inverso fije `ALLOWED_HOSTS=<host público>`; una URL base de Ollama/Hermes en un host público se rechaza ahora.

## [1.240.0] — 2026-10-06

**Paridad con el padre — career-ops `main` @ `62905981` (VERSION 1.35.0, 177 commits de upstream desde `b39931e`). Seis fuentes nuevas — 103 → 109 (104 EN + 5 RU) —, correcciones reflejadas en ocho proveedores existentes y el formato de lista de verificación del pipeline, aportado por @bullitt186.**

### Añadido

- **Seis fuentes nuevas — 103 → 109 (104 EN + 5 RU), 98 → 104 adaptadores EN.**
  - **ADP Workforce Now** (`workforcenow.adp.com` con `cid` + `ccId`) — paginación `$skip` según las filas realmente devueltas; una respuesta sin `jobRequisitions` ni `meta` lanza un error en lugar de leerse como un tablero vacío; enriquecimiento de detalle opcional (`adpWorkforcenow.fetchDetails`, 25 por defecto, tope de 100).
  - **Gupy** (`employability-portal.gupy.io`) — barrido por palabra clave en todo el tablero, de la más reciente a la más antigua, con parada anticipada según `since_days`; `workplaceType` se lee como la cadena singular en pt-BR para no perder las ofertas híbridas; las páginas de empleo confidenciales se descartan.
  - **JazzHR** (`*.applytojob.com`) — parser de tarjetas con respaldo de ancla desnuda, de modo que un rediseño parcial siga produciendo ofertas; unos enlaces de oferta sin ninguna tarjeta analizada lanzan un error, y un tablero realmente vacío devuelve `[]`.
  - **Startup Jobs** (`startup.jobs/feeds/jobs`) — RSS, una sola petición; un cuerpo malformado, HTML o truncado lanza un error en lugar de devolver `[]` (la corrección de revisión posterior a la fusión del padre, `08fe5d06`); CDATA y comentarios se enmascaran antes de buscar los items.
  - **Taleo** (`<tenant>.taleo.net`, se rechaza `tre.taleo.net`) — GET de la página shell y luego POST a `searchjobs`; una página shell sin id de portal lanza un error como tablero privado; las columnas se emparejan por encabezado.
  - **UKG Pro / UltiPro** (`recruiting[N].ultipro.{com,ca}`) — `Top=50` + `Skip`, `totalCount` nunca se toma como condición de parada, tope de 100 páginas (acotado a 1500), páginas de detalle opcionales analizadas con un recorrido de llaves consciente de las cadenas.

### Corregido

- **Pipeline en el formato de lista de verificación del padre** — el career-ops upstream escribe `data/pipeline.md` como secciones `## Pending` / `## Processed` con filas `- [ ] url | …`, que la UI leía como **0 pendientes** y en las que escribía añadiendo un bloque de código delimitado al final del archivo, donde el padre nunca mira. `parsePipeline`, `addPipelineUrl` y `removePipelineUrl` ahora leen y escriben esa forma (deduplicación también contra las filas procesadas; compensación como segmento etiquetado `note: comp …`); el formato con bloque delimitado no cambia. Aportado por **@bullitt186** (#380).
- **País incorporado a la ubicación** — Ashby (`address.postalAddress` principal), Breezy (`country.name`) y Recruitee (`location` plana) añaden el país salvo que el nombre ya lo contenga como palabra completa, de modo que un rol remoto con sede principal en el Reino Unido y secundaria en EE. UU. ya no se descarta por un filtro de ubicación.
- **MokaHR** — se acepta el host regional `hire-r1.mokahr.com` (la lista blanca es exactamente `app.mokahr.com` + `hire-r1.mokahr.com`), el POST a la API y los enlaces de oferta usan el host propio del tablero, y un `success:false` dentro de la respuesta ahora lanza un error en lugar de leerse como un tablero vacío.
- **Avature** — se analizan las tarjetas `article--jobs` (el título sale del ancla de la cabecera, la ubicación del `span` `icon-address`).
- **SAP SuccessFactors** — una URL de búsqueda guardada `/go/<Category>/<id>[/<offset>]/` se resuelve a la raíz del tenant; antes llegaba a `…/tile-search-results/`, que responde 200 con cero tarjetas.
- **Deutsche Bahn** — db.jobs deja en blanco cualquier página de resultados que contenga una oferta que no sabe renderizar; el recorrido ahora ordena por `pubExternalDate_tdt` con 1000 por página (5 páginas como máximo), se detiene según el recuento bruto de anclas de resultado y lanza un error ante un encabezado de resultados ausente o enlaces de oferta sin analizar, en lugar de devolver un tablero incompleto.
- **HigherEdJobs** — un desafío de Incapsula respondido con HTTP 200 se analizaba como cero items y se leía como un tablero vacío; ahora lanza un error.
- **Un test leía el proyecto padre real en la máquina de un desarrollador** — `tests/reports-list-cache.test.mjs` fijaba `CAREER_OPS_ROOT` a un directorio temporal sin `cv.md`/`portals.yml`, que `paths.mjs` ignora, así que en local contaba los informes del padre (6 en lugar de 3) mientras que CI, sin ningún padre al lado, pasaba.

### Notas

- Tests **3782 → 4056**. Suites nuevas: `sources-adp-workforcenow`, `sources-gupy`, `sources-jazzhr`, `sources-startup-jobs`, `sources-taleo`, `sources-ultipro`, `sources-location-country-fold`, `sources-deutschebahn-blanked-page`, `sources-higheredjobs-challenge-page`, más `parsers-pipeline-checklist` del #380.
- **Padre:** el fork se llevó a `main` de upstream (144 → 0 commits por detrás) con las cuatro divergencias del ADR-0002 verificadas intactas; la reversión upstream del `LOCATIONISH_RE` cirílico no llegó.
- **Ya publicado en la v1.239.0, no se repite:** AppliTrack, NEOGOV, Red Rover, SchoolSpring, OCC Mundial, los tableros embebidos de Greenhouse, Workday `myworkdaysite.com`.

## [1.239.4] — 2026-09-29

**Parche tras la regresión en vivo de la v1.239.3.**

### Corregido

- **Las evaluaciones en coreano y chino tradicional indicaban que faltaba el resumen de puntuación.** Esos informes llegan a 10–11 mil caracteres y el resumen va al final, así que quedaba más allá del límite de 8192 tokens de salida. Las evaluaciones (y el pipeline automático) admiten ahora 16384 tokens y, si un proveedor aun así corta la respuesta, el primer aviso lo dice en lugar de listar bloques ausentes.
- **La comprobación en vivo tomaba una respuesta corta en alemán como no alemana** (3 palabras vacías alemanas, ninguna inglesa). Una respuesta en forma de lista puede tener pocas; sin ninguna inglesa, ahora bastan tres.
- Tests 3778 → 3782.

### Notas

- Las rutas de investigación profunda y de modos mantienen su límite de 8192 tokens: sus respuestas **no** llegan a él en las ejecuciones en vivo.

## [1.239.3] — 2026-09-29

**Parche tras la regresión en vivo de la v1.239.2.**

### Corregido

- **Las evaluaciones en árabe seguían fallando la comprobación A–G** después de que la v1.239.2 arreglara japonés e hindi. Un esquema enmascarado de los encabezados (sin texto del informe en el log) mostró la causa: el informe árabe escribe la letra de bloque en árabe, en orden abjad, diga lo que diga el prompt. La comprobación acepta ahora أ ب ج د هـ و ز como A–G cuando aparecen solas al inicio de un encabezado, igual que ya aceptaba los dobles cirílicos; las mismas letras dentro de una palabra árabe no cuentan.
- La comprobación en vivo imprime ese esquema enmascarado cuando falla la comprobación A–G, para diagnosticar el siguiente caso desde el log.
- Tests 3776 → 3778.

### Notas

- La nota de la v1.239.2 decía que la comprobación **no** se relajaría; para el árabe ahora sí, porque tres ejecuciones en vivo mostraron que el prompt por sí solo no mantiene la letra latina.

## [1.239.2] — 2026-09-29

**Parche tras la regresión en vivo de la v1.239.1.**

### Corregido

- **Una evaluación en árabe tradujo sus letras de bloque y una en japonés omitió el resumen de puntuación.** La v1.239.1 solo repetía el idioma en la última línea del prompt. Esa línea ahora indica también que la letra latina A–G de cada encabezado y el bloque `---SCORE_SUMMARY---` (marcadores y claves en inglés) no se traducen, y pide la escritura propia del idioma.
- Tests 3775 → 3776.

### Notas

- La comprobación del informe **no** se relaja para aceptar letras o marcadores traducidos: es el prompt el que mantiene estable el formato.

## [1.239.1] — 2026-09-29

**Parche tras la regresión en vivo de la v1.239.0.**

### Corregido

- **Las evaluaciones en japonés y ucraniano salían casi todas en inglés.** La instrucción de idioma estaba al principio del prompt, antes de decenas de kilobytes de archivos del proyecto y de la oferta en inglés. Ahora el prompt repite el idioma en su última línea.
- **La comprobación en vivo marcaba como fallido un escaneo cuando el servidor ya estaba ejecutando otro** (el escaneo horario, reintentado justo después del despliegue). Que el servidor rechace un segundo escaneo es correcto; la comprobación ahora espera y reintenta, hasta 30 minutos.
- Tests 3774 → 3775.

### Notas

- El escaneo único del servidor **no** se relaja: un segundo escaneo sigue rechazándose con `SCAN_BUSY`. Solo cambió la comprobación.

## [1.239.0] — 2026-09-29

**Paridad con career-ops @ b39931e: cinco fuentes nuevas y tres correcciones replicadas.**

### Añadido

- **Cinco fuentes nuevas (98 → 103; adaptadores en inglés 93 → 98):** AppliTrack (`applitrack.com/<distrito>`), NEOGOV (SchoolJobs / GovernmentJobs), Red Rover (`jobs.redroverk12.com/org/<id>`) y SchoolSpring (`<distrito>.schoolspring.com`) para empleo escolar y del sector público, y OCC Mundial, la mayor bolsa de empleo de México (`provider: occ` explícito con consultas de búsqueda). Cada una está fijada a su host, solo usa HTTPS y rechaza redirecciones.
- Tests 3500 → 3774.

### Corregido

- **Los tableros embebidos de Greenhouse** (`job-boards.greenhouse.io/embed/job_board?for=<tablero>`) apuntaban a un tablero llamado "embed" y fallaban; ahora el tablero sale de `?for=`, y solo en un host real de Greenhouse.
- **Los tableros de Workday en `myworkdaysite.com`** (`/recruiting/<tenant>/<sitio>`) no se reconocían; ahora se escanean, con los enlaces de las ofertas en el mismo host.
- **Un nombre de informe con paréntesis** (`042-acme-(berlin)-….md`) se cortaba en el primer `)` en el tracker; ahora se conserva completo.

### Notas

- Los cambios del padre que solo afectan a la CLI **no** se portan — plantillas de PDF y CV, el scaffolder, el ejecutor por lotes, la importación de career-profile, la cobertura de palabras clave ATS, las traducciones de los modos de entrevista y el host CLI `pi`: web-ui no los ejecuta.
- Abrir ese informe desde el tracker aún requiere que la ruta de informes acepte paréntesis en el nombre del archivo; esa ruta **no** cambia en esta versión.

## [1.238.3] — 2026-09-27

**Las páginas siguen respondiendo durante un escaneo y los registros de QA remota ya no filtran el host de producción.**

### Corregido

- **El panel y los informes tardaban segundos en cargar y agotaban el tiempo durante un escaneo.** `/api/reports` y `/api/dashboard` leían y analizaban todos los informes en cada petición: unos 3,7 s en el servidor de producción, bloqueando cualquier otra petición; con un escaneo en marcha, las cargas llegaban al límite de 30 s. Ahora las cabeceras analizadas se guardan en caché por archivo y se renuevan cuando el archivo cambia, así que listar cuesta una comprobación por informe (500 informes: 430 ms → 3 ms en local).
- **Un hallazgo de la QA remota podía imprimir parte del host de producción en un registro público.** GitHub solo oculta un secreto cuando aparece completo, y un mensaje cortado a 180 caracteres terminaba a mitad del host. Ahora los hallazgos y los informes completos se censuran antes de cortarse.
- **Todas las evaluaciones con IA se marcaban como mal formadas.** El prompt nunca pedía el bloque `---SCORE_SUMMARY---` que exige la comprobación del informe (los scripts de evaluación del proyecto padre sí lo piden), y un informe traducido traducía la palabra "Block", así que la comprobación no encontraba sus secciones. Ahora el prompt pide el resumen y la letra del bloque en cada encabezado, la comprobación acepta una palabra traducida antes de la letra y el bloque de resumen se elimina antes de mostrar o guardar el informe.

### Añadido

- Tests 3488 → 3500.

### Notas

- El escáner sigue ejecutándose **dentro** del proceso del servidor; esta versión elimina el otro gran bloqueo, pero **no** mueve el escaneo a un worker.

## [1.238.2] — 2026-09-27

**Corrección de los 502 que el servidor de producción aún mostraba durante el escaneo horario.**

### Corregido

- **Páginas y recursos devolvían 502 durante un escaneo.** Node cierra una conexión keep-alive inactiva a los 5 s; Caddy reutiliza conexiones inactivas hasta 2 minutos. Mientras un escaneo dentro del proceso mantenía ocupado el servidor, Node cerraba sockets por los que Caddy acababa de enviar una petición, y Caddy respondía 502 *connection reset by peer* (62 veces en un escaneo, con el servidor sano). Ahora el servidor mantiene las conexiones inactivas 125 s —más que el proxy—, así que el proxy siempre cierra primero.

### Añadido

- `deploy.yml` → `verify` muestra por qué el proxy respondió 502 (tipos de error, direcciones ocultas), los 502 por minuto desde el último reinicio y el resultado del escaneo horario.
- `release.yml` puede crear una etiqueta que falta al lanzarse a mano, para publicar una versión donde no se pueden subir etiquetas.
- Tests 3486 → 3488.

### Notas

- El escaneo sigue ejecutándose **dentro** del proceso del servidor y puede ocuparlo durante segundos; moverlo a un worker **no** forma parte de este parche.

## [1.238.1] — 2026-09-27

**Parche de estabilidad tras la primera regresión en vivo del servidor de producción: un escaneo a la vez y arreglos del sitio.**

### Corregido

- **Dos escaneos simultáneos tumbaban el servidor.** Cada `GET /api/stream/scan` ejecutaba el escáner completo dentro del proceso sin ninguna protección; un escaneo lanzado desde la UI coincidió con el temporizador horario y el proceso cayó con *JavaScript heap out of memory* (dos veces, con errores 502 mientras tanto). Ahora hay un solo escaneo a la vez: una segunda petición recibe un `error` SSE con código `SCAN_BUSY` y no arranca nada. El flujo de despliegue además sube el límite de memoria del servidor (`heap_mb`, 448 MB por defecto).
- **`/help` y `/changelog` de cvstart.org se desplazaban de lado en móviles** (y `/changelog` en ja/zh en escritorio): el código largo y el índice ahora se ajustan.
- **Faltaba el hindi en las alternativas de idioma del sitemap**; la comprobación i18n del sitio ahora compara el sitemap con el registro de idiomas.
- **La Ayuda §19 pedía añadir una clave a «los 8» archivos de idioma**: son 17.

### Añadido

- **Regresión remota** (`.github/workflows/remote-qa.yml`): cada ruta × cada idioma de la app desplegada (solo lectura), cada página × idioma × móvil/escritorio de cvstart.org, cada enlace de los README y la wiki y, a petición, un escaneo real y llamadas de IA en vivo en cada idioma.
- **Flujo de despliegue del servidor** (`.github/workflows/deploy.yml`): `recon`, `deploy` (con reversión exacta) y `verify` (prueba de humo e informe de estabilidad).
- Tests 3481 → 3486.

### Notas

- El consumo de memoria del propio escáner **no** se reduce en esta versión: la protección impide dos escaneos a la vez y el drop-in sube el límite. Perfilar un escaneo real de 98 fuentes requiere la red de producción.
- El temporizador horario `career-ops-scan` **no** cambia; `recon` ahora muestra qué comandos ejecuta.

## [1.238.0] — 2026-09-27

**Paridad con el padre — career-ops `main` @ `993085ce` (VERSION 1.34.0, 182 commits desde `de2224a9`). Cuatro fuentes nuevas, diez correcciones de proveedores reflejadas, una brecha SSRF a nivel de todo el escáner cerrada, y una pista gratuita de ajuste de título en los resultados del escaneo.**

### Añadido

- **Cuatro fuentes nuevas — 94 → 98 (93 EN + 5 RU), 89 → 93 adaptadores EN.**
  - **Eploy** (`provider: eploy`) — lee el sitemap `/live-jobs.xml` del tenant en cualquier host de marca (solo HTTPS; se rechazan literales IP, `localhost`, `*.local`, `*.internal` y hosts de una sola etiqueta). Una respuesta que no es un sitemap (una página de login) lanza un error en lugar de pasar como cero empleos. Las páginas de detalle son opcionales (`eploy: { fetchDetails, detailLimit }`).
  - **HiringRoom** (`*.hiringroom.com`) — primero JSON-LD `/portal/jobs`, con las tarjetas legadas de `/jobs` como respaldo; las URLs de publicación en `http://` dentro del payload se reconstruyen en HTTPS.
  - **PeopleSoft Candidate Gateway** — detectado por la ruta `/psc/{site}/EMPLOYEE/HRMS/c/HRS_HRAM_FL.HRS_CG_SEARCH_FL.GBL` en cualquier host de marca. Sigue por sí mismo las redirecciones de sesión del mismo origen de PeopleSoft (máximo 10 saltos, cada salto re-anclado al origen del tenant y comprobado contra direcciones privadas), reproduce el formulario "cargar más" y marca un recorrido parcial (`peoplesoftIncomplete`) en lugar de reportarlo como completo.
  - **PrevueAPS** (`*.prevueaps.ca`) — resuelve el id del sitio desde la página de empleos y luego lee la API JSON.
- **Pista de ajuste de título en las filas de `#/scan`.** Cada resultado lleva una insignia aproximada de ajuste **fuerte / relacionado / débil** que compara el título de la publicación con los roles objetivo en `config/profile.yml` (`target_roles.primary` + nombres de arquetipo). Es una estimación gratuita basada en palabras clave: nunca filtra, reordena ni cambia los recuentos, y el tooltip lo indica. Se calcula al servir los resultados, así que una edición del perfil se refleja en el siguiente refresco. Traducido ×17. Refleja el #3261 del padre.

### Corregido

- **Seguridad — la protección contra DNS-rebinding nunca se ejecutaba en un escaneo real.** `http-json.mjs` solo comprobaba las direcciones resueltas cuando recibía el `fetch` global desnudo, pero ambos escáneres inyectan `makeTimeoutFetch()`, así que todo escaneo se saltaba la protección. Una fuente apuntando a un hostname que resolvía a `10.x` o `127.0.0.1` se llegaba a solicitar. La protección ahora se ejecuta dentro del propio `makeTimeoutFetch`, corriendo en paralelo contra el timeout del escaneo para que un resolver bloqueado no pueda colgar un escaneo. Encontrado en la revisión de esta versión.
- **Seguridad — las direcciones IPv6 que incrustan una dirección IPv4 no se trataban como privadas.** `http://[::ffff:127.0.0.1]/` (que el parser de URL reescribe como `[::ffff:7f00:1]`) pasaba `isValidJobUrl`. Tanto la forma punteada como la hexadecimal de `::ffff:a.b.c.d` / `::a.b.c.d` ahora se clasifican por la dirección incrustada. Del `_ip-guard.mjs` del padre.
- **Rippling pasa a la API de tablero v2** (`ats.rippling.com/api/v2/board/<slug>/jobs`), con paginación (10 páginas por defecto, máximo 50), un bloqueo de host en los enlaces de empleo y validación de slug. Una URL de API pegada ahora produce su slug real en lugar de `api`.
- **Recruitee** — las ofertas multi-ubicación listan cada lugar (`A · B`), se eliminan las publicaciones demo `(Sample)` y las filas sin título, y se conserva una oferta cuando alguna de sus dos URLs es válida.
- **Pinpoint** — se eliminan las publicaciones demo sembradas (el vídeo demo duplicado).
- **Canales de Telegram** — una primera línea con varias `|` ya no se lee como `Título | Empresa`, y se reconocen más palabras de rol. El `LOCATIONISH_RE` con soporte cirílico del fork queda intacto (ADR-0002).
- **Workday** — un 422/401/403 en la primera página se sondea una vez; la página de mantenimiento o la redirección de caída de Workday marca el tablero como muerto (puesto en cuarentena en modo estricto). Las peticiones CXS y de detalle ahora rechazan redirecciones.
- **BambooHR** — un `/careers/list` redirigido se triaja a través del feed público de embed: vacío significa un tablero activo sin vacantes, cualquier otra cosa es un tablero muerto.
- **Heckler & Koch / Rheinmetall** — un `heckler-koch.com` / `rheinmetall.com` desnudo se reescribe a `www.` para que el transporte sin redirecciones aún lo alcance. **Ashby** rechaza redirecciones. **beesite** ritma las páginas con el `delay()` cancelable.
- **Los filtros de título eliminan los acentos en ambos lados** (escáneres EN y RU), así que `Développeur` es capturado por un negativo `developpeur`.
- **La comparación de empresa del cooldown entiende nombres no latinos y formas corporativas** (marcadores CJK/coreanos, İ turca con punto). Los nombres CJK antes colapsaban a una clave vacía y nunca coincidían.
- **`location_filter.strict: true`** falla cerrado ante una ubicación vacía cuando hay una lista de permitidos o bloqueados configurada.
- **Liveness** — nuevas comprobaciones de API pública para embeds de Greenhouse (`gh_jid`), Arbeitsagentur y We Work Remotely; SmartRecruiters ahora decide por el flag `active` de la publicación.
- **PeopleSoft** — una acción de formulario relativa "cargar más" se resuelve junto a la página de búsqueda, no en la raíz del origen.

### Notas

- Tests **3210 → 3481**. Suites nuevas: `sources-eploy`, `sources-hiringroom`, `sources-peoplesoft`, `sources-prevueaps`, `title-fit`, `fetch-timeout-dns-guard`, `cooldown-company-match-unicode`, `liveness-api-more-rungs`, `ru-scanner-title-accent-fold`.
- **No portado**, con motivos: bordes de palabra Unicode en el filtro de ubicación (el filtro de web-ui es por subcadena, así que no hay borde que corregir — un port completo y deliberado del filtro de ubicación del padre queda como trabajo futuro); deduplicación de requisición por mismo título (web-ui deduplica solo por URL); avisos de republicación de agregadores, alcance de dominios en lista negra, recibos de cero-no-verificado y la migración de `scan-runs.tsv` (web-ui no tiene ninguna de esas superficies); el split por facetas y las etiquetas de truncamiento de Workday (web-ui obtiene una página por tablero); `enrichDate` de BambooHR (no hay gancho de enriquecimiento de fecha); la refactorización del sleep de `_http.mjs` del padre en unos ~20 proveedores (web-ui ya usa un `delay` cancelable compartido); updater, doctor, PDF, tracker/merge-tracker, `validate-profile`, `discover-new-companies`, la app Next.js de `web/`, bots de GitHub — exclusivos de CLI o retransmitidos.
- Mantenido deliberadamente distinto del padre: Heckler & Koch / Rheinmetall permanecen solo HTTPS (sin actualización `http→https`); un tablero de Workday muerto en un escaneo normal sigue devolviendo `[]` en lugar de fallar el escaneo.

## [1.237.1] — 2026-09-22

**Parche de una revisión de QA externa sobre v1.237.0.** La corrección de Jobstreet se confirmó desde fuera por primera vez: en los hosts AU, NZ, HK y MY, la forma antigua `/id/job/<id>` devuelve un 404 limpio y la nueva `/job/<id>` alcanza una ruta real protegida por Cloudflare; en `id.jobstreet.com` se cumple lo contrario. Los enlaces perdidos eran reales. Se encontraron dos defectos, ambos en lo que la propia v1.237.0 había añadido.

### Corregido

**La etiqueta del enlace al libro estaba localizada, pero su destino no.** Los 17 locales de la SPA y los 17 locales de cvstart.org apuntaban el enlace de pie de página de *Agentic Coding Design Patterns* a la edición en inglés, mientras que la única etiqueta traducida — la rusa, «Паттерны агентного кодинга» — prometía un libro en ruso. Un nuevo aplicador `data-i18n-href` (con la misma forma que `data-i18n-title`, restringido a valores absolutos `https://`) y una clave `footer.patternsUrl` envían `ru` a la edición rusa y cualquier otro locale a la inglesa. La prueba de regresión afirma el invariante en ambas direcciones: un título traducido implica una URL localizada.
**SEEK está migrando de hosts, y el transporte rechaza las redirecciones.** `www.seek.com.au` → `au.seek.com` y `www.seek.co.nz` → `nz.seek.com`: las páginas de detalle ya devuelven 301, y ambos pares de hosts sirven hoy la API de búsqueda v5 con 200. Como `http-json.mjs` fija `redirect:'error'` (una defensa contra SSRF que vale la pena conservar), el día en que la ruta de la API empiece a redirigir, una entrada AU/NZ en el host antiguo fallaría — y con solo los hosts `www.` en la lista blanca, nadie podría migrar. `au.seek.com` y `nz.seek.com` están ahora en `ALLOWED_JOBSTREET_HOSTS`; los hosts antiguos se mantienen, así que la configuración existente y los enlaces ya construidos siguen funcionando. Los imitadores (`au.seek.com.evil.com`, `au-seek.com`) se siguen rechazando.
**Wiki:** la fila de *Agentic Practices* en el mapa de documentación de Home era la única de doce que no escapaba `|` dentro de `[[…|…]]`, así que GitHub cortaba la celda — enlace muerto, descripción oculta. Un solo carácter.

### Notas

Recuentos sin cambios en **94** fuentes (89 EN + 5 RU), 89 adaptadores. Pruebas **3201 → 3210** (+5 locale del enlace de pie de página, +4 hosts de SEEK).
No cerrable desde fuera, registrado en vez de reclamado: Oracle Cloud (Akamai bloqueó ambas sondas REST), el pin de Personio y `appendWorkType` (necesitan una entrada en `portals.yml`, y la UI no tiene forma de eliminar una), y los casos de cadenas de liveness (sin página controlable; 40 sondas en vivo dieron 12 en vivo, 28 no concluyentes, **0 expiraciones falsas**).
Help ×17 ahora lista ambas formas de host para `AU-Main` y `NZ-Main`. Estructura de encabezados sin cambios en 32 H2 / 122 H3.

## [1.237.0] — 2026-09-21

**Paridad con el padre — career-ops `main` @ `93c4302b` (VERSION 1.33.0, 75 commits extraídos de `career-ops-hq/main`). Ninguna fuente nueva esta vez: cuatro correcciones reflejadas, y dos de ellas perdían ofertas aquí, en silencio.**

### Corregido
**Jobstreet / SEEK — cada oferta australiana, neozelandesa, singapurense, malasia y de Hong Kong enlazaba a una página muerta.** `parseJobstreetItem` construía la URL de detalle como `${baseUrl}/id/job/${id}` sin condición alguna. El segmento `/id/` no es una ruta — es el **prefijo de configuración regional indonesio**, y solo existe en los hosts indonesios. Todo otro host de la plataforma SEEK responde **404** en `/id/job/<id>`. web-ui ya había añadido `www.seek.com.au`, `www.seek.co.nz`, `sg.jobstreet.com`, `my.jobstreet.com` y `hk.jobsdb.com` a `ALLOWED_JOBSTREET_HOSTS`, así que el escaneo devolvía esas ofertas encantado — cada una apuntando a un 404. La ruta ahora se decide según el host: `ID_LOCALE_HOSTS` (`id.jobstreet.com`, `www.jobstreet.co.id`, `jobstreet.co.id`) conserva `/id/job/`, todo lo demás recibe `/job/`, y un origen no analizable cae a la ruta común en vez de lanzar una excepción. Dos de nuestras propias pruebas **habían codificado el fallo** — afirmaban `hk.jobsdb.com/id/job/…` y `www.jobstreet.com/id/job/…` — y se corrigieron.
**Oracle Cloud — una página corta a mitad de lista terminaba el recorrido y dejaba fuera la cola del tablón.** La condición de parada era `listLen === 0 || listLen < PAGE_SIZE`, pero ORC sirve menos filas que el límite *a mitad de lista* porque algunas filas se filtran del lado del servidor. Medido en origen sobre American Express: `TotalJobsCount` **454**, páginas de **200 / 199 / 54** — el 199 se leía como el final, y las últimas **54 ofertas, el 12% del tablón**, nunca se recuperaban. Ahora una página vacía siempre termina el recorrido; cuando el tenant informa un total, la paginación continúa hasta `offset + PAGE_SIZE >= total`; solo un tenant sin total contra el que comparar termina en una página corta. Esto coincide con la convención más amplia de que una API «puede devolver menos resultados de los solicitados… incluso si no está al final de la colección» (Google AIP-158). `hasMore` se sigue ignorando deliberadamente — algunos tenants devuelven `hasMore:false` en cada página de un tablón de 7000 ofertas. Con las páginas cortas ya sin terminar el recorrido, `MAX_PAGES` es ahora el único respaldo contra un tenant que informa un total falso, así que queda cubierto por su propia prueba.
**Liveness — "This role is closed" no se reconocía, y una expiración falsa es permanente.** El patrón era `/this job (listing )?is closed/i`, que no contempla las formas igualmente comunes con `role` y `position`; en un tablón, medido en origen, **111 de 111** ofertas inciertas usaban "role". Se amplió a `/this (?:job|role|position)(?: listing)? is closed\b(?!-)/i`. El `\b(?!-)` final es una guarda para adjetivos compuestos: `\b` por sí solo rechaza `closedown` pero aun así coincide con prosa real como "This role is closed-loop control of the platform", y es la anticipación negativa la que lo impide.
**Liveness — `job expired` ahora vive en un nivel blando que no puede vencer a un botón de Aplicar visible.** `HARD_EXPIRED_PATTERNS` se comprueba *antes* de la prueba de control de postulación, así que cualquier cosa colocada ahí gana sobre una oferta viva. `/\bjob expired\b/i` disparaba en falso en cuatro formas reales de página viva — una entrada de carrusel "Similar jobs", un chip de filtro "Hide job expired", un FAQ de pie de página, y la prosa de closed-loop de arriba — porque el clasificador recibe el texto completo de la página. Ahora vive en `SOFT_EXPIRED_PATTERNS`, comprobado después del control de postulación y antes de la heurística de página de listado, devolviendo `expired_body_soft`; un simple aviso "JOB EXPIRED" sin control de postulación sigue expirando. Esta dirección importa porque un `expired` falso se escribe en el historial de escaneo como `skipped_expired` y luego **filtra por deduplicación a una oferta real fuera de todos los escaneos posteriores, indefinidamente**, a menos que se configure `scan_history.recheck_after_days`.

### Añadido
**Personio — un `personio: <slug>` explícito fija el tenant.** Muchas empresas incrustan su tablón de Personio como un **iframe** en una página de empleo de marca propia, así que `careers_url` apunta al dominio propio de la empresa mientras el feed vive en `<slug>.jobs.personio.de`; sin un pin, esos tablones no resuelven a nada. El slug tiene el conjunto de caracteres restringido por una lista blanca anclada (`/^[a-z0-9][a-z0-9-]{0,62}$/i`) y la URL resultante sigue pasando por el análisis `new URL()` existente, la comprobación HTTPS y la puerta de host `PERSONIO_HOST_RE` — el pin nunca es una forma de alcanzar otro host. Un slug que lleve `.`, `/`, `@`, `:`, `..`, espacio en blanco, un `-` inicial, o que exceda el límite de 63 caracteres de una etiqueta DNS, cae al comportamiento actual de `api`/`careers_url`. A diferencia del padre, el regex de host de web-ui distingue mayúsculas de minúsculas, así que el pin se normaliza mediante `new URL()` — `AcmeGroup` resuelve a `acmegroup.jobs.personio.de` en vez de construir un host que su propia lista blanca luego rechazaría.
**Jobstreet — `appendWorkType` opcional** añade al título los tipos de jornada de la oferta como sufijo, p. ej. `Strategy Consultant [Part time]`, para que los filtros de título y el triaje puedan ver el tipo de empleo en el momento del escaneo. Desactivado por defecto; un `workTypes` ausente o vacío no hace nada.

### Notas
Los recuentos de fuentes y adaptadores no cambian: **94** fuentes (89 EN + 5 RU), 89 adaptadores EN. Esta versión solo mueve el recuento de pruebas, **3164 → 3201** (+13 jobstreet, +7 Oracle Cloud, +9 liveness, +8 Personio).
El padre **eliminó `providers/telegram.mjs`**, consolidando todo en `telegram-channel`. web-ui registra ambos como fuentes de cara al usuario, así que la eliminación **no** se sigue aquí: bajaría el registro de 94 a 93 y rompería en silencio a quien tenga `telegram` configurado. Revisar solo como una retirada deliberada y anunciada.
`jd-skill-gap.mjs` ganó una forma de encabezado sin contracción, "what we are looking for", y un recorte de marcador en negrita. web-ui **retransmite** ese script en vez de reflejarlo, así que la corrección llega con el padre desplegado y no necesita ningún cambio aquí.
No se porta, con sus motivos: `lib/latex-escape.mjs`, `browser-extract.mjs`, `openai-eval.mjs`, `update-system.mjs` y el scaffolder (web-ui ni los refleja ni hace shell hacia ellos); el TUI del dashboard en Go y el formulario de configuración de `web/` (superficies separadas); `doctor.mjs` y `analyze-patterns.mjs` (retransmisiones de solo lectura cuyo fail-soft absorbe el cambio).
La divergencia cirílica `\p{L}` del fork en `providers/telegram-channel.mjs` sobrevivió intacta a la fusión con upstream y se verificó byte a byte contra una copia previa a la fusión.

## [1.236.0] — 2026-09-18

**Paridad con el padre — career-ops `main` @ `6a9c84c` (VERSION 1.33.0, 128 commits). Dos fuentes nuevas, y tres correcciones reflejadas — dos de las cuales perdían ofertas aquí, en silencio.**

### Añadido
**Dos fuentes nuevas para el escáner, 92 → 94 (89 EN + 5 RU).** **Python.org Jobs** (`pythonorg`) lee el feed público del tablón; la atribución de empleador es obligatoria, así que una fila cuyo título no nombra a ningún empleador se descarta en vez de rellenarse con el nombre de la entrada del portal. **Generalist World** (`generalist-world`) extrae las tarjetas del tablón y **falla de forma ruidosa ante marcado que no puede analizar** — una tarjeta con una forma cambiada lanza una excepción en vez de leerse como un tablón vacío, que es el modo de fallo que vuelve poco fiable a una fuente por scraping. Ambas aparecen en el filtro de fuente de `#/scan`, ambas están ancladas a su host (regex anclada, solo HTTPS), y ambas están cubiertas de principio a fin por suites de transporte simulado (43 y 36 casos).

### Corregido
**Una oferta de Workday abierta en varias ciudades quedaba descartada por un filtro de ubicación.** El endpoint de listado de Workday responde a una oferta multiubicación con un **recuento** donde toda otra oferta lleva un lugar: `"53 Locations"`. Eso no es una ubicación, y `buildLocationFilter` compara por subcadena sin distinguir mayúsculas y minúsculas — así que una oferta abierta en Austin *y* otras 52 ciudades no coincidía con ninguna entrada `allow: [austin]` y se descartaba, mientras que la misma oferta listada en solitario sí pasaba. Medido en origen a través de tres tenants: **53 de 291 ofertas** eran marcadores de posición, así que este es el caso habitual, no uno marginal. Los lugares reales de la oferta existen solo en el documento de **detalle** de CXS, así que cada marcador de posición ahora cuesta un GET adicional contra él, con un tope de **200 por entrada** — superado el tope, el marcador de posición se deja visible en vez de falsearse, porque una oferta sin resolver nunca debe leerse como resuelta. Un detalle fallido o sin lugar deja la oferta exactamente como la devolvió el listado: un `"53 Locations"` visible es honesto sobre lo que no pudo resolverse, mientras que una ubicación vaciada pasaría todos los filtros en silencio. El mismo GET también lleva `startDate`, así que una oferta enriquecida queda fechada **con exactitud** en vez de por la prosa relativa del endpoint de listado (`"Posted 30+ Days Ago"` → `undefined`); todo lo que no sea un `YYYY-MM-DD` desnudo se deja tal cual en vez de pasarse por `Date.parse`, cuyo comportamiento de reserva no-ISO depende de la implementación.
**Un nivel indicado ya no colapsa dos requisiciones en una sola republicación.** `"Insurance Specialist II"` es la propia declaración del empleador de que esta requisición no es hermana de la otra — una banda salarial, un alcance y un número de requisición distintos bajo un mismo título base. El tokenizador no podía verlo: `w.length > 3` descarta todo numeral romano hasta VIII y todo dígito suelto, así que `"Insurance Specialist"` e `"Insurance Specialist II"` se tokenizaban de forma idéntica, obtenían una ratio de Jaccard perfecta, y el detector de republicaciones marcaba la segunda como una relistada de la primera. `role-matcher.mjs` de web-ui no tenía manejo de nivel **en absoluto**, así que esto trae aterrizado el mecanismo completo del padre: los niveles se extraen plegando romano y arábigo sobre un mismo número (`"Nurse II"` y `"Nurse 2"` son la misma declaración — y *ese* par difería incorrectamente antes), dos niveles indicados deben coincidir, y un nivel presente en un solo lado se trata como una reescritura suelta **salvo que** cada título lleve también una palabra que falta en el otro, lo cual son dos discrepancias y no un adorno.
**Un tablón de Avature fijado a un filtro recorría igualmente el tablón global completo.** La interfaz de búsqueda de Avature genera parámetros de faceta opacos (`?42386=[812132]` es un filtro de país), y un operador que fija un tablón acotado en `portals.yml` espera que el escaneo recorra *ese*. `resolveSearch` reconstruía la URL como `${origin}${path}` y descartaba la cadena de consulta sin más — así que cada petición, incluida la primera, recorría el tablón completo del tenant: más páginas, más peticiones, y ofertas que el operador había filtrado deliberadamente. Las facetas ahora acompañan cada petición paginada, con nuestro propio `jobOffset` aplicado al final para que una faceta homónima extraviada nunca pueda secuestrar la paginación.

### Seguridad
**`devalue` 5.8.1 → 5.9.2** (de forma transitiva vía `astro`), que cierra la única alerta abierta de Dependabot — una denegación de servicio ante una entrada malformada. Dependencia exclusiva del sitio; no cambió ningún código en tiempo de ejecución.

### Notas
**No se porta, cada uno con su motivo.** El padre dio a **lever** un timeout de 30s y a **manfred** uno de 25s frente a su valor por defecto compartido de 10s — un **no-port**: el transporte de escaneo de web-ui ya permite **60s** (`DEFAULT_SCAN_TIMEOUT_MS`), así que ambos tablones tienen aquí más margen del que concede la corrección allí. El prefijo `careers-` duplicado de **iCIMS** tampoco puede darse aquí: web-ui toma el origen del tenant directamente de `api`/`careers_url` y nunca construye un host a partir de un nombre de tenant; su nuevo recorrido de host de reserva es una funcionalidad para la configuración más laxa del padre, no una corrección de defecto. **deutschebahn** y **manfred** ganaron reintento ante abort transitorio, algo que el techo de 60s de web-ui vuelve mucho menos apremiante — anotado en vez de portado, así que un futuro timeout de recorrido largo ya tiene una primera cosa conocida que probar. Todo lo demás en el delta de 128 commits es CLI, verificador, dashboard o `web/` (el frontend propio del padre): `liveness-browser`, `check-jd-archive`, `verify-ats`/`verify-portals`/`verify-cv-facts`, `update-system`, `set-status`, `audit-portals`, `discover-ats`, `scaffolder`, `test-all`, manifiestos de plugins.
Divergencias del fork reverificadas tras el pull: la corrección cirílica de `\p{L}` en `providers/telegram-channel.mjs`, el propio `providers/telegram.mjs` del fork, `hermes` en `web/src/lib/clis.ts`. El upstream `career-ops-hq/main` está completamente fusionado (0 commits faltantes). **3066 → 3164 pruebas**; la ayuda ahora indica **94** adaptadores (**89 EN + 5 RU**) en los 17 paquetes, y la estructura de encabezados no cambia, en 32 H2 / 122 H3.

## [1.235.0] — 2026-09-16

**Paridad con el padre — career-ops `main` @ `68e6b94` (VERSION 1.33.0, 42 commits). Dos correcciones reflejadas; una de ellas perdía ofertas de MokaHR aquí, en silencio.**

### Corregido
**Una segunda oferta del mismo tablero de MokaHR desaparecía en vez de añadirse.** `url-key.mjs` reduce la URL de una oferta a una clave de comparación, y descartaba el fragmento sin condiciones — razonable, ya que casi todos los fragmentos son solo de presentación (`#apply`, `#section-2`). MokaHR es la excepción en nuestro propio registro: sus ofertas son `…/social-recruitment/{tenant}/{id}#/job/{n}`, donde todas las ofertas de un tenant comparten la ruta y el id de la oferta existe **solo** en el fragmento. Así que todas se normalizaban a una sola clave. Medido antes de la corrección: pega dos ofertas distintas de MokaHR en la pipeline y terminas con **una línea** — sin error, sin aviso, nada que notar; el filtro de novedad del escáner (`en-scanner.mjs`) lee la misma clave, así que en cuanto cualquier oferta de ese tenant estaba en el historial de escaneo, todas las demás se descartaban como "ya vista". `normalizeUrl` ahora promueve una ruta reconocida `#/job/{id}` o `#/jobs/{id}` a una clave de consulta solo para comparación antes de descartar el fragmento — MokaHR conserva su nombre ya establecido `mokahr_job_id` para que las claves ya escritas sigan siendo comparables, cualquier otro host recibe un `_career_ops_fragment_job_id` interno. El id promovido se **añade, no se fija**: una URL que ya lleve ese parámetro contiene el id de otra oferta distinta, y sobrescribirlo fusionaría justo las dos cosas que la clave existe para mantener separadas. Todo fragmento no reconocido se sigue colapsando, que es la mitad que ya estaba bien.
**`accept-encoding` ahora queda fijado en cada petición a una fuente.** Sin fijar, Node negocia lo que sea que ofrezca su build de undici; desde **Node ≥ 23** eso incluye `zstd`, y la respuesta zstd de amazon.jobs vuelve **truncada exactamente en 1024 bytes con estado 200** — así que el fallo se lee como `Unterminated string in JSON at position 1024`, como si fuera una API malformada y no un bug de transporte. Cada petición ahora envía `gzip, deflate, br`. En nuestros runtimes esto es **preventivo, no una reparación**: Node 18/20/22 — la matriz de CI y el servidor (22.22.1) — envían `gzip, deflate`, verificado directamente en vez de asumido, así que aquí nada se truncaba; lo que cambia hoy es que se ofrece `br`, algo que esas versiones no piden por defecto pero decodifican correctamente. El valor por defecto se aplica **sin distinguir mayúsculas y minúsculas**, que es la parte que vale la pena revisar: los nombres de cabecera no distinguen mayúsculas de minúsculas y `fetch` une dos entradas con el mismo nombre en un solo valor separado por comas, así que un llamador que pasara `Accept-Encoding: identity` de otro modo habría terminado enviando `gzip, deflate, br, identity`.

### Notas
Las cabeceras se mantienen como un **objeto plano** en el límite de `fetchImpl`, donde el padre le pasa a `fetch` una instancia de `Headers`. Es una divergencia deliberada, no un descuido: los helpers de fetch de web-ui reciben un `fetchImpl` inyectable, y 45 suites de fuentes leen `opts.headers['User-Agent']` de lo que capturan — una instancia de `Headers` no tiene acceso por corchetes, así que el port fiel es del *comportamiento* (la sobrescritura sin distinguir mayúsculas y minúsculas, gana el llamador) y no de la implementación. El objeto del llamador se copia, nunca se muta, ya que varias fuentes comparten una misma constante de cabecera. La corrección hermana del padre — aplicar un **user-agent por defecto** sin distinguir mayúsculas y minúsculas — es un **no-port**: web-ui no inyecta ningún UA por defecto, cada fuente fija el que exige su tablero, así que no hay ningún valor por defecto con el que pueda colisionar el `User-Agent` de un llamador.
Dos suites nuevas y tres casos nuevos fijan el par: `tests/http-accept-encoding.test.mjs` (el valor exacto fijado, cada uno de los cuatro helpers de fetch, y una sobrescritura del llamador bajo tres capitalizaciones — comprobando que sobrevive una *única* clave `accept-encoding`, que es de lo que el bug de fusión producía dos) y `tests/parsers-pipeline-hash-route.test.mjs`, que trabaja sobre la costura visible para el usuario en vez de sobre la clave: dos ofertas de MokaHR deben llegar ambas a la pipeline, pegar de nuevo la misma bajo cuatro grafías distintas debe seguir colapsando a una línea, y un fragmento cosmético no debe convertirse en una identidad. Todos se confirmaron fallando primero. El anclaje vive en el **transporte**, no solo en esos helpers: 25 de las 92 fuentes llaman directamente al `fetchImpl` inyectado y nunca pasan por ellos, así que lo aplica `makeTimeoutFetch` — el envoltorio que ambos escáneres inyectan realmente — y ese es el único punto de paso común a todas las fuentes. (El padre no necesita equivalente: `providers/_http.mjs` es su único transporte.) Una guarda estructural ahora hace fallar CI si una fuente nueva llama a `fetch` directamente en vez de usar el transporte que recibió, y un caso de comportamiento conduce a greenhouse, una de las 25, a través del envoltorio para probar que la cabecera llega al cable.
No se porta, con su motivo: `liveness-browser.mjs` (guarda de reutilización de Playwright con interfaz gráfica — web-ui no conduce un navegador con interfaz gráfica), `check-jd-archive.mjs` (sin retransmisión en web-ui), `test-all.mjs` (arnés del padre; la divergencia `vpFixtureEnv` del fork sigue intacta), `web/` (el frontend propio del padre, no reflejado), los manifiestos de plugins y `SIGNATURES.md` (solo del repositorio). `batch/batch-runner.sh` (ampersands escapados antes de la interpolación de `sed`) y `jd-skill-gap.mjs` (resuelve `cv.md` contra la raíz de datos) quedan **retransmitidos de solo lectura** — web-ui invoca por shell las copias del padre, así que ambos llegan sin ningún cambio de código aquí, y el de `jd-skill-gap` hace más correcta la retransmisión de `/api/jds/:id/skill-gap`: `cv.md` ahora se resuelve desde la raíz de datos en vez de desde el directorio en el que se haya generado el proceso. Divergencias del fork reverificadas tras el pull: la corrección cirílica de `\p{L}` en `providers/telegram-channel.mjs`, el propio `providers/telegram.mjs` del fork, `hermes` en `web/src/lib/clis.ts`. Fuentes sin cambios, en **92** (87 EN + 5 RU), así que la ayuda queda intacta. **3042 → 3066 pruebas.**

## [1.234.0] — 2026-09-15

**Paridad con el padre — career-ops `main` @ `56cce8f` (VERSION sigue en 1.32.0, 58 commits por delante de 1.32.0). Una corrección reflejada en 15 fuentes, más una guarda para que no pueda volver.**

### Corregido
**Un único id de oferta malformado ya no vacía toda la página.** `encodeURIComponent` lanza `URIError` ante un sustituto UTF-16 (surrogate) suelto, y una carga JSON puede llevar uno — `JSON.parse('"\\uD800"')` lo conserva. Quince fuentes construían la URL de cada oferta a partir de un id o slug controlado por el host *dentro* del bucle de parseo, así que una oferta defectuosa abortaba el bucle y perdía todas las ofertas de esa página; nada quedaba registrado como fallo de fuente porque la excepción se propagaba antes de que el catch por empresa tuviera algo que informar. El padre lo corrigió en `providers/_safe-url.mjs` (`safeEncodeURIComponent` → `null` ante `URIError`, relanza cualquier otra cosa) y encauzó por ahí el id de cada bucle, descartando solo esa oferta cuando da `null`. Ese helper es ahora `server/lib/sources/_safe-url.mjs`, y el mismo cambio se aplica a las trece fuentes reflejadas — alibaba, arbeitsagentur, bamboohr, feishu-jobs, garena, jibeapply, manfred, meituan, mokahr, phenom, thehub, tkms, vdab — y a **dos fuentes exclusivas de web-ui que la nueva guarda sacó a la luz en su primera ejecución, jobstreet y trudvsem**, que tenían la misma forma de bucle y el mismo lanzamiento latente. El alcance es deliberado: solo los ids que vienen de la API pasan por el helper. Los valores derivados de la configuración conservan su codificación estricta y fallan de forma ruidosa — el `office` de garena (un segmento de `portals.yml`) se queda con el `urlSegment` que lanza, mientras que su `id` de API recibe un `idUrlSegment` que devuelve null; el `corpName` de csod y el slug de 4dayweek validado por `SLUG_RE` quedan en la lista blanca por nombre, con su motivo.
**El fallback de título de rheinmetall podía lanzar ante un href malformado.** Cuando una tarjeta no tiene titular, el título se reconstruye a partir del slug de la URL vía `decodeURIComponent`, que lanza ante una secuencia de porcentaje inválida en el `href` extraído — la misma forma de «una fila mala mata la página», pero del lado del decode. Ahora decodifica de forma defensiva y recurre al slug en crudo.
**El registro de fuentes omite los archivos con prefijo `_`.** El autodescubrimiento importaba cada `.mjs` de `server/lib/sources/` salvo a sí mismo y avisaba de cualquiera que careciera de `export const meta` — así que el helper generaba un aviso al arrancar. Se adopta la convención del padre: un guion bajo inicial significa *no es una fuente*; esos archivos no se importan ni generan aviso. Un archivo no declarado y sin `meta` sigue avisando, y la prueba de descubrimiento ahora comprueba ambas mitades (confirmada en rojo contra el filtro anterior). El script de build del sitio `sync-assets.mjs` cuenta los archivos de adaptadores en disco con la misma regla, así que el helper ya no dispara su guarda contra caídas silenciosas.

### Notas
`tests/sources-url-encoding-surrogate.test.mjs` refleja la suite del padre en tres partes: el contrato del helper (un sustituto emparejado — un emoji normal — sigue codificándose; un lanzamiento del propio `toString` del valor es un bug del llamador y se propaga), el comportamiento por fuente para las quince (un id malo + un id limpio → sin lanzamiento, el limpio se conserva, el malo se descarta, cada caso llevado a través del parser puro exportado de la fuente o, para thehub, de su fetcher con un transporte simulado), y una **guarda a nivel de fuente**: todo archivo convertido debe importar el helper *y* llamarlo, ningún archivo puede referenciarlo sin importarlo, y ningún archivo no revisado puede construir una URL de oferta con un `encodeURIComponent` a secas — una fuente nueva con la forma antigua falla en CI con el número de línea del culpable. Los quince casos por fuente se confirmaron fallando antes del port.
Todo lo demás en el delta del padre no se porta, con su motivo: `batch/batch-runner.sh --cli` es una opción exclusiva de CLI (web-ui no invoca el batch runner por shell); `invite-match.mjs` ahora resuelve `set-status.mjs` desde la raíz del código — web-ui no lo retransmite; `company-funded.mjs` recibió el mismo cambio de safe-url internamente y la forma de su salida `--json`, que parsea `/api/company-funded`, no cambia; `test-all.mjs` solo movió un presupuesto de timeout (la divergencia `vpFixtureEnv` del fork sigue intacta); `web/` es el frontend propio del padre y no se refleja; `AGENTS.md`/`SIGNATURES.md` son solo del repositorio. Divergencias del fork reverificadas tras el pull: la corrección cirílica de `\p{L}` en `providers/telegram-channel.mjs`, el propio `providers/telegram.mjs` del fork, `hermes` en `web/src/lib/clis.ts`. El número de fuentes no cambia, en **92** (87 EN + 5 RU), así que la ayuda queda intacta. **3022 → 3042 pruebas.**

## [1.233.2] — 2026-09-10

**Corregido — dos alertas de CodeQL `js/remote-property-injection` de severidad alta.**

### Corregido
El bucle que copia los valores guardados a `process.env` recorría `Object.entries(safe)` — un objeto construido a partir del cuerpo de la petición — con una guarda explícita contra claves de prototipo dentro. El código era seguro, porque `safe` solo se rellena desde `KNOWN_KEYS` veinte líneas antes, pero leído por sí solo el bucle dice *asigna a una propiedad cuyo nombre salió de un objeto construido con el cuerpo de la petición*, y CodeQL no puede seguir esa restricción entre dos bucles. Ahora recorre el array constante, así que el nombre de la propiedad es demostrablemente un literal de módulo. La guarda sobra y se fue con él. **El comportamiento es idéntico.**

### Notas
Descartarlas como falsos positivos era la alternativa; corregir era preferible, porque una afirmación en un comentario vale menos que una forma verificable. La prueba que fijaba la guarda era un grep del texto fuente; ahora hay una estructural (confirmada en rojo contra la forma antigua) y una de comportamiento que envía `__proto__` como **JSON en crudo** — un literal de objeto habría fijado el prototipo en vez de crear la propiedad. **3021 → 3022 pruebas.**

## [1.233.1] — 2026-09-10

**Corregido — la guía no describía el control que añadió v1.233.0, y la misma sección aún traía instrucciones que dejaron de ser ciertas hace 200 versiones.**

### Corregido
**DOC-1** — la entrada *«Usar el valor por defecto (…)»* expresa el estado «la clave no está definida», y la diferencia con elegir ese mismo valor de la lista es invisible y con consecuencias: la primera no escribe nada y te sigue dando el valor del proyecto según cambia; la segunda lo fija en `.env` y te deja en el viejo, en silencio. Tres viñetas en el `### Behavior` existente ×17.
**DOC-2** — una fila de la tabla no nombraba clave alguna: la celda contenía `(server uses default UA)`, describiendo `HH_USER_AGENT`, que **v1.19.0** eliminó, y mandaba registrarse en dev.hh.ru — inútil desde **v1.65.0**. Las tres menciones obsoletas desaparecen; la fila de solución de problemas se **reescribe**, no se borra: desde julio de 2026 hh.ru devuelve HTTP 451 a IPs no rusas, así que una IP residencial rusa sí hace falta.
**La tabla de claves** lista 6 de 45 mientras su título promete un registro. Una frase ×17 la declara una selección y apunta a `#/config`.

### Notas
El nuevo `help-recognized-keys.test.mjs` compara la primera columna de las tablas de claves con `KNOWN_KEYS` en vivo. **3018 → 3021 pruebas**; la ayuda sigue en 32 H2 / 122 H3.

## [1.233.0] — 2026-09-10

**Corregido — tres hallazgos en la ruta de guardado de `#/config`; CONFIG-3 lo causó la propia corrección de v1.232.1.**

### Corregido
**CONFIG-3** — una elección deliberada que coincidía con el valor sembrado se descartaba como «sin tocar». `initial` confunde dos orígenes: sembrado desde `.env` (la igualdad significa que el campo no se editó — correcto omitirlo) y sembrado desde `defaultValue` (la igualdad es **ambigua**: nunca se abrió, o se abrió y se estuvo de acuerdo). Con `HOST` ausente el control muestra `127.0.0.1`; escribir ese mismo valor y guardar enviaba `{}` y la clave seguía sin existir — el único camino era escribir un valor erróneo, guardar y volver a poner el correcto. Corregido registrando **`seededFromFile`** junto a `initial`; donde la semilla viene del archivo nada cambia, y donde viene del valor por defecto `dirty` pasa a ser una *segunda* señal válida.
**Eliminar una clave informaba «· 0»** porque el servidor solo devolvía lo escrito. Ahora responde también con `removed`, calculado contra la instantánea previa, y el aviso cuenta ambos.
**Un desplegable podía fijarse pero nunca vaciarse**: ninguno de los 18 ofrecía una opción vacía. Ahora cada uno encabeza con «Usar el valor por defecto (…)», y una clave sin definir selecciona esa entrada en lugar del valor. Una nueva clave i18n ×17.

### Notas
Línea base de pruebas unitarias sin cambios (**3018**); navegador **111 → 116**, y las cinco nuevas se confirmaron fallando contra el código anterior.

## [1.232.1] — 2026-09-10

**Corregido — Guardar en `#/config` escribía campos que el usuario nunca tocó.**

### Corregido
**CONFIG-2.** v1.57.1 siembra un control sin valor con su `defaultValue` para que el campo muestre lo que el servidor realmente usa, mientras que `save()` consultaba `dirty` **solo para los secretos** y enviaba todos los demás campos siempre. Así, el valor puesto ahí para MOSTRAR viajaba al servidor como si el usuario lo hubiera elegido: cambiar un desplegable enviaba **28 claves y fijaba 18** que nadie había abierto. Nada se comporta distinto ese día, porque lo escrito *son* los valores por defecto; lo que cambia es el estado de cada ajuste, de «sin definir, sigue el valor del proyecto» a «fijado en `.env`». Cuando cambie un valor por defecto, quien haya pulsado Guardar alguna vez se quedará atrás en silencio.

### Notas
Comparar con `cfg.values` no basta: un select sin valor muestra su `defaultValue` mientras lo almacenado es `''`, y difieren con toda honestidad — el cuerpo bajó de 27 claves a 19, no a una. Ahora se compara con **aquello con lo que se sembró cada control**. Además, el número de claves escritas vuelve a verse en el aviso. **105 → 111** pruebas de navegador.

## [1.232.0] — 2026-09-09

**Corregido — dos defectos de una pasada de QA en navegador; ninguno proviene de v1.231.5.**

### Corregido
**PROFILE-1 — `#/profile` desplazaba lateralmente toda la página.** El valor de cada campo era un `<div>` anónimo con solo estilos de fuente en línea, así que su `overflow-wrap` calculado seguía siendo `normal`. Una URL de LinkedIn no ofrece a CSS ningún punto de corte legal, de modo que **el ancho min-content es la cadena entera**; los elementos de rejilla usan `min-width: auto` y se niegan a encogerse por debajo, así que la tarjeta reventó su pista, luego la fila, la columna principal y el documento — **23 px de desplazamiento real a 1280 px**. Corregido con una clase compartida `.card-value` con `overflow-wrap: anywhere`, más `.card-row > * { min-width: 0 }`. **`anywhere`, no `break-word`**: solo `anywhere` cuenta al calcular min-content.
**CONFIG-1 — `POST /api/config` aceptaba cualquier valor en un campo select.** `{"LLM_PROVIDER":"not-a-provider"}` devolvía **200** y se escribía en el `.env`; después nada fallaba, porque el resolutor caía en su alternativa en silencio y la elección del usuario no surtía efecto. `LLM_PROVIDERS` ya se exportaba desde `env-config.mjs`: el validador simplemente no lo consultaba.

### Notas
Solo se valida `LLM_PROVIDER`, un estrechamiento deliberado del informe: el dominio real de los modelos pertenece al proveedor y cambia entre nuestras versiones. Un valor ya guardado queda tolerado — el formulario reenvía todos los campos no secretos en cada guardado, así que la versión estricta congelaba la página. También se añadió el descriptor de `OLLAMA_API_KEY`. **3013 → 3018 pruebas.**

## [1.231.5] — 2026-09-09

**Seguridad — siete avisos cerrados, uno de ellos una ejecución remota de código crítica.** No cambió ningún archivo de código fuente.

### Seguridad
**Fusionado desde Dependabot:** `multer` 2.2.0 → 2.3.0 (**alta** — denegación de servicio por fuga de descriptores de fichero al abortar) y `svgo` 4.0.2 → 4.1.0 en el sitio (**alta** y media — `removeScripts` dejaba pasar enlaces ejecutables mediante espacios de nombres y manejo de contenido, y saneaba de forma incompleta el HTML ejecutable dentro de `foreignObject`).
**Después otros cinco, revelados por el reescaneo que dispararon esas fusiones.** Cada rango afectado ya estaba cubierto por el especificador `^` existente, así que hacía falta una actualización, no una edición del manifiesto: **`astro` 7.1.0 → 7.3.2** — **crítica**, ejecución remota de código por la optimización de imágenes AVIF (corregida en 7.2.8), y con ella un bypass de autorización por falta de comprobación del límite de segmento de ruta (7.2.4); **`sharp` 0.35.3 → 0.35.4** — **alta**, vulnerabilidades de libheif; y **`js-yaml` 4.3.1 → 4.3.2** en **ambos** manifiestos — **alta**.

### Notas
«Solo dependencias» no equivale aquí a «sin riesgo». `js-yaml` analiza cada configuración que lee la aplicación, `multer` acepta cada subida, y Astro avanzó una versión **menor**. Verificado: `npm run test:ci` **3013/3013**, la suite de navegador 4/4 y una reconstrucción completa del sitio con las mismas **86 páginas**, los **17** espejos del changelog y un `facts.json` correcto. `npm audit`: **0** vulnerabilidades en ambos manifiestos.

## [1.231.4] — 2026-09-07

**Corregido — v1.231.3 arregló las secuelas del clic en Doctor, no el momento. Reportado de nuevo, desde móvil y desde escritorio.**

### Corregido
**`withSpinner` seguía reescribiendo el botón mientras la petición estaba en vuelo.** v1.231.3 hizo que capturara los nodos hijos y los restaurara en `finally`, y volvían — pero la señal de ocupado seguía ejecutando `button.replaceChildren(document.createTextNode('⏳ ' + original))`. Así que durante toda la ejecución de `doctor.mjs` el cuadrado de 36 px contenía el texto `⏳ 🩺Doctor` y se convertía en una pastilla ancha que rompía la fila; en escritorio se veía como un `⏳🩺Doctor` apelmazado. Restaurar los hijos arreglaba las secuelas, no el momento. **Un botón con hijos elemento ya no se reescribe en absoluto**: su señal es la clase `.is-loading`, que la hoja de estilos ya atenuaba y que ahora cambia el icono por un reloj de arena en CSS, de modo que la geometría no puede variar: **36 px en reposo, 36 px en vuelo, 36 px después** a 320 px. Los botones de solo texto — 23 de los 24 puntos de llamada — conservan el reloj antepuesto.

### Notas
La lección es sobre la aserción, no sobre el código. La comprobación de v1.231.3 esperaba a que se limpiara `aria-busy` y solo entonces medía: por construcción únicamente podía ver el estado que el bloque `finally` ya había reparado. La nueva comprobación **mantiene ella misma la promesa abierta** en lugar de competir con una petición real, toma la muestra a mitad de vuelo y exige que el ancho no cambie. **3012 → 3013 pruebas.** Ambas se confirmaron fallando contra el código de v1.231.3.

## [1.231.3] — 2026-09-07

**Corregido — pulsar Doctor rompía la barra superior en el móvil. Reportado desde un teléfono el mismo día que salió v1.231.2.**

### Corregido
**`UI.withSpinner` aplastaba los hijos del botón que decoraba.** Su señal de ocupado pasaba por `textContent`: guardar `button.textContent`, escribir `'⏳ ' + original`, volver a escribirlo. Asignar `textContent` reemplaza **todos** los hijos por un único nodo de texto — y v1.231.2 acababa de dividir cada acción de la barra superior en `.btn-ico` + `.btn-label`, ocultando la etiqueta bajo `max-width: 900px`. Así que la primera pulsación en Doctor destruía ambos `<span>` para siempre: las reglas móviles se quedaban sin nada que coincidir, la etiqueta volvía como texto desnudo y el cuadrado de 36 px crecía hasta una pastilla `🩺Doctor` que se montaba sobre el conmutador de tema. No se curaba solo — únicamente recargar la página restauraba el marcado. La corrección captura los **nodos** hijos y los restaura con `replaceChildren`; los botones de solo texto, que son la mayoría de los 24 puntos de llamada, van y vuelven exactamente igual que antes.
- **FIND-3 — el campo de búsqueda se reducía a 8 px en un teléfono de 320 px.** Al poner la barra en una sola fila, el searchbar quedó como el único elemento flexible, y el changelog anterior lo decía: *«puede encogerse hasta nada»*. Y se encogió hasta nada: **8 px de campo a 320 px, 28 px a 340 px**, un carácter de un marcador de 21. Pulsable y escribible, pero ilegible como campo. Ningún `min-width` lo arregla: a 320 px la barra sostiene 32 px de relleno, un menú de 40 px y 162 px de acciones, sin 120 px que dar. Por eso, por debajo de **420 px** — el ancho en que el campo por fin supera los 100 px solo — se oculta tras una lupa y se despliega por toda la barra al tocarla: **182 px a 320 px, 222 px a 360 px, 252 px a 390 px**, sin desbordamiento en ningún ancho. El botón conserva un único nombre accesible y comunica el estado con `aria-expanded`, y el cambio 🔍/✕ es CSS puro — ningún JS escribe en ese botón, que es lo que rompió Doctor en esta misma versión. Por encima de 420 px nada cambia. Detectado por una pasada de regresión en navegador contra la build en vivo.

### Notas
Es la misma clase de defecto que la trampa de `applyI18n()` señalada en v1.231.2 — código que asigna `textContent` a un elemento que ahora tiene hijos elemento — alcanzada por otra vía. La lección se generaliza: **dividir el contenido de un elemento en `<span>` hijos convierte a cada escritor de `textContent` ya existente sobre ese elemento en un fallo latente**, y esos escritores no siempre están en el archivo que estás editando.
Asegurado por partida doble: `node:vm` sobre el `withSpinner` real y un clic en un navegador real a 320 px. Ambos se confirmaron fallando contra el código anterior. **3009 → 3012 pruebas** (el caso de navegador es opcional y no entra en `test:ci`).

## [1.231.2] — 2026-09-06

**Corregido — la barra superior móvil se partía en dos filas, el servidor ejecutaba un padre más antiguo y el redirect de cvstart.ru daba 404 en cualquier ruta que ya nombrara un idioma.**

### Corregido
- **La barra superior móvil vuelve a una sola fila, con acciones solo de icono.** Los botones de acción se forzaban a una segunda fila a todo el ancho, así que un teléfono mostraba `[☰ · búsqueda]` sobre `[🔔 🌙 Doctor Abrir Scan]` — dos píldoras anchas en una línea propia. Ahora son cuadrados de 36 px (🩺 / ⚡) junto a la campana y el conmutador de tema, y todo cabe en una fila a 320 px. Medido, no estimado a ojo: el ancho del documento iguala al viewport a 320, 360, 390 y 430 px, y en toda la banda 560–760 px, donde antes los botones se superponían a la barra de búsqueda. **El idioma ya no afecta a la disposición móvil**, porque la etiqueta está oculta y el botón es un cuadrado fijo; por encima de 900 px las etiquetas vuelven sin cambios. El nombre accesible viene de `aria-label`, ya que una etiqueta con `display:none` queda fuera del cálculo del nombre.
- **El servidor ejecutaba el padre 1.31.0 aunque la versión se compiló contra 1.32.0.** `/opt/career-ops/src` tenía archivos de 1.31.0, así que `/api/health` en el servidor de producción informaba `parentVersion: 1.31.0`. Se sincronizaron 95 archivos de ejecución y se eliminaron dos. Detectado por QA de navegador contra la superficie en producción.
- **`cvstart.ru` anteponía `/ru/` a cualquier ruta, sin mirar lo que ya había.** `cvstart.ru/ru/help` pasaba a `cvstart.org/ru/ru/help` y `cvstart.ru/en/help` a `cvstart.org/ru/en/help`; ambos 404. Lo primero es lo que se obtiene al copiar una URL del sitio principal; lo segundo dejaba al visitante angloparlante sin acceso alguno a la versión en inglés. Ahora una ruta que ya nombre uno de los 16 prefijos de idioma pasa tal cual, `en` se elimina (cvstart.org sirve el inglés en la raíz y no tiene `/en/`) y el resto sigue recibiendo `/ru/`. La comprobación está anclada, así que `/enterprise/` no se confunde con `en`.

### Cambiado
- **98 prompts de QA superados movidos a `qa/archive/superseded-prompts/`.** `qa/README.md` documenta desde v1.137.0 que en el nivel superior solo queda el prompt de la versión actual — la regla no se aplicó durante 95 versiones. Ahora el README dice que el archivado ocurre al publicar una versión, y se corrigen sus propias líneas base obsoletas (`≥1238` → `≥3009` pruebas, 13 → 17 idiomas).
- **Otros cinco prompts salieron del nivel superior: se declaraban vigentes sin serlo.** `REGRESSION-FINAL.md` se llamaba a sí mismo «el único prompt de regresión autorizado e independiente de versión», pero sus §§11–15 son cinco registros de ciclos cerrados (v1.55.x → v1.59.7) y su línea base de ayuda declarada era **28 H2 / 103 H3 en 16 idiomas** frente a 32 / 122 y 17 hoy: un agente de QA que lo siguiera habría fallado en §9 al primer paso. `QA-REGRESSION-PROMPT.md` tenía nombre sin versión y contenido de v1.226.0. `QA-REGRESSION-PROMPT-v1.76.0-FULL.md` estaba fijado 155 versiones atrás, `REGRESSION-PROMPT-FINAL.md` cierra el ciclo v1.58.52 → v1.59.10 y `QA-FULL-REGRESSION.md` los duplicaba a todos con base v1.131.1. Con ellos se fue `PARENT-SYNC-WORKLIST-v1.26.0.md` (el proyecto padre ya va por 1.32.0) y el fechado `UX-AUDIT-2026-07-06.md` pasó a `reports/`. Quedan cuatro drivers, con sus líneas base actualizadas a los valores reales de v1.231.2. `qa/README.md` se reescribió para describir la carpeta que existe.

### Notas
- Dos trampas de especificidad quedan comentadas en `app.css`: las reglas de escritorio se declaran **más abajo** que el bloque `max-width: 900px`, así que a igual especificidad ganan — el `gap` móvil se quedó en 24 px (lo que desbordaba 320 px) y el icono siguió oculto (botones cuadrados vacíos).
- `applyI18n()` asigna `el.textContent`, así que la clave i18n pasó del `<button>` a un `<span class="btn-label">` interno; en el botón habría borrado el icono en cada cambio de idioma.
- El primer rsync del padre **se abortó a mitad** en un archivo que ya no existe localmente, dejando un despliegue parcial que informó éxito. Los despliegues del padre se verifican ahora por suma de comprobación, nunca por código de salida.

## [1.231.1] — 2026-09-06

**Corregido — el barrido de recuentos de v1.231.0 reescribió el nombre de la cuenta en todos los enlaces.**

### Corregido
- **Cada enlace `Fighter90` pasó a `Fighter92`.** El barrido del recuento de fuentes de v1.231.0 sustituía `90` por `92` con una guarda de límite de dígito, que descarta correctamente `290` y `901` pero coincide con el `90` dentro de **`Fighter90`**: delante hay una letra y detrás el token simplemente termina. **562 enlaces en los 17 README, los 17 paquetes de ayuda y los espejos de ayuda del sitio**, más **138 en el wiki**, apuntaban a una cuenta inexistente; el banner `providers.png` y todos los enlaces «editar en GitHub» daban 404. Lo detectó un usuario, por la imagen que faltaba.
- **Cinco referencias históricas a versiones se desplazaron.** El barrido `85 → 87` convirtió `v1.85.0` en `v1.87.0`, inventando una versión que nunca se publicó.

### Notas
- Un límite de dígito no basta: protege un número de los **dígitos** vecinos, no de formar parte de un **identificador** o de una **cadena de versión**. Los recuentos en sí son correctos: 92 fuentes, 87 adaptadores EN, 3009 pruebas.
- El repositorio padre no se vio afectado.

## [1.231.0] — 2026-09-05

**Añadido — dos fuentes de escaneo del career-ops padre v1.32.0 (Collage, Telegram estricto), el modo REST de Gem y un defecto que el port sacó a la luz en el código del propio padre.**

### Añadido
- **Dos fuentes nuevas, 90 → 92** (87 EN + 5 RU), `ALL_ADAPTERS` **85 → 87**. Ambas sin token.
  - **Collage** (`provider: collage`) — la API pública de sitios de empleo de Collage HR. El segmento de ruta es **la dirección del sitio que el inquilino eligió**, no un slug del nombre de la empresa, así que se lee de `api:` o de una URL `secure.collage.co/jobs/<dirección>` y **nunca se adivina**: una dirección adivinada escanearía el tablero de otra persona. Una entrada que no nombre ninguna de las dos falla ruidosamente.
  - **Telegram (estricto)** (`provider: telegram-channel`) — lee las mismas vistas previas `t.me/s/<canal>` que la fuente `telegram` existente, con el **intercambio opuesto**: un mensaje se convierte en fila **solo si nombra a un empleador Y enlaza a una página de vacante**. Se descartan los resúmenes, los mensajes de empleador oculto y los de solo contacto. Poca cobertura por diseño —aguas arriba se midió un 32-77% de mensajes que pasan— pero cada fila lleva un empleador real y un enlace real. Ambas se publican, como en el padre: son productos distintos, no duplicados.
- **Gem ganó un modo REST opcional** junto a su ruta GraphQL (`api: https://api.gem.com/job_board/v0/<board>/job_posts`). Nunca se deriva de un id de tablero —una URL derivada sería una suposición sobre qué superficie expone un inquilino— y la ruta GraphQL sigue siendo la predeterminada. Portado del padre #3783.

### Corregido
- **El filtro de ubicación de `telegram-channel` no veía el cirílico y nombraba ciudades como empleadores.** El `LOCATIONISH_RE` del padre usaba `\b`, un límite solo ASCII que nunca se activa junto al cirílico, así que todas sus alternativas rusas (`москва`, `спб`, `офис`, `удалёнк*`) eran inalcanzables y `Senior Engineer | Москва` devolvía **«Москва» como empleador**. Es exactamente la sustitución de campo equivocado que toda la política de atribución existe para impedir, y golpeaba al público principal del proveedor: un canal en ruso escribe la ubicación en cirílico. El port de web-ui usa comprobaciones Unicode (`\p{L}` / `\p{N}`), lo mismo que el padre ya hace una constante más abajo en `ROLE_WORD_RE`. Fijado por una prueba que falla con la forma ASCII. **Aún no corregido aguas arriba.**

### Notas
- **El trabajo de recuperación por facetas de Workday del padre (#3851, #3874) no necesitó port.** web-ui no pagina ni divide Workday por facetas en absoluto —un solo POST con `offset: 0`—, así que ninguna de esas rutas de código existe aquí. Misma conclusión que en v1.229.0, verificada de nuevo.
- **`providers/_types.js`** cambió solo en documentación (el campo opcional `Job.salary`).
- Pruebas: **2962 → 3009** (+47).

## [1.230.0] — 2026-09-05

**Cambiado — tres correcciones de proveedores desde el career-ops padre v1.32.0, y un defecto que el propio port sacó a la luz.**

### Añadido
- **Welcome to the Jungle acepta una expresión `filters` de Algolia aplicada en el servidor** (`wttj: { filters: "offices.country_code:FR AND contract_type:full_time" }`). Una palabra clave por sí sola no estrecha un tablero global: es el ranking de relevancia de Algolia, y no los filtros del escáner, quien decide qué `max_hits` resultados llegan — los nuestros se aplican después, sobre lo ya recibido, así que todo lo que queda más allá del tope es invisible por bien que encaje. Un filtro reduce el **conjunto** en lugar de reordenarlo, de modo que el tope por consulta sube de 200 a 1000. Con un filtro, `queries` pasa a ser opcional: la consulta vacía significa «todo lo que pase el filtro». Portado del padre #3757.

### Corregido
- **Radancy ya no avisa «truncated» cuando un inquilino simplemente sirve menos ofertas de las que anuncia su propio banner.** El padre contrastó `data-total-results` con nueve inquilinos reales: cinco coincidieron, pero cuatro — uno pequeño y otro enorme — entregaron entre un 10 % y un 56 % menos de ofertas únicas de las anunciadas, sin una sola fila duplicada. El banner exagera lo que el índice de búsqueda del inquilino sirve realmente, así que comparar el recuento acumulado contra él daba falsos positivos en la mayoría de tableros. El aviso ahora solo aparece cuando el recorrido lo detuvo **nuestro propio** `max_jobs`/`max_pages`, el único caso sobre el que quien llama puede actuar; `totalResults` queda en el mensaje como contexto y nunca decide. Portado del padre #3839.
- **Radancy evita la caché en cada petición de fragmento JSON.** Una capa de caché delante de esa ruta repite respuestas obsoletas en algunos inquilinos: la misma oferta reaparece páginas después mientras otra no se sirve nunca, reproducido nueve veces de nueve aguas arriba. Las cabeceras `Cache-Control`/`Pragma` no cambiaron nada; un parámetro aleatorio por petición sí. Debe ser único por **llamada**, nunca derivado del número de página: un parámetro determinista sigue dando a la caché una clave estable y, con ella, la misma correspondencia estable y equivocada. Portado del padre #3839.
- **Las listas de oficinas de Greenhouse tienen orden determinista.** Greenhouse no promete el orden de `offices[]` entre respuestas, y el conjunto recuperado del árbol `/offices` va en su orden de recorrido. Ambos llegan al campo `location` de la oferta, así que un tablero que reordenase sus oficinas reescribía esa cadena — y una oferta sin cambios se leía como nueva. El padre arregló el conjunto (#3839); **web-ui tenía una segunda instancia del mismo defecto que el padre no tiene** — el respaldo `offices[0]`, usado cuando la oferta no trae localización propia — y ambos van ahora ordenados.

### Notas
- **La corrección de iCIMS del padre (#3728) no necesitó port.** Lee todas las entradas `jobLocation` del JSON-LD de la página de detalle, porque algunos inquilinos emiten una entrada íntegramente `UNAVAILABLE` antes de la dirección real. El iCIMS de web-ui toma la localización del HTML de la **página de listado** y nunca abre una de detalle, así que esa ruta de código no existe aquí.
- **El cambio de `_http.mjs` no necesitó port.** Extrae `isRefusedRedirectError` para que `discover-ats.mjs` y la capa de reintentos dejen de discrepar sobre el mismo error. El comportamiento de `isRetryableError` no cambia, y web-ui no tiene un segundo consumidor con quien compartir el veredicto.
- **La deduplicación por localización (#3751) no se replica**: vive en el pipeline `scan.mjs` de la CLI del padre; la ruta de escaneo de web-ui tiene la suya.
- Registro sin cambios: **90 fuentes** (85 EN + 5 RU). Pruebas: **2956 → 2962** (+6).

## [1.229.0] — 2026-09-03

**Añadido — cuatro fuentes de escaneo del career-ops padre v1.31.0: Built In, Feishu Jobs, Garena y MokaHR.**

### Añadido
- **Cuatro fuentes nuevas, 86 → 90** (85 EN + 5 RU), `ALL_ADAPTERS` **81 → 85**. Las cuatro sin tokens: ni clave de API ni inicio de sesión.
  - **Built In** (`provider: builtin`) — el tablón tecnológico estadounidense, en sus nueve mercados. Los empleadores publican allí directamente, así que es un agregador como RemoteOK. **No trae consulta por defecto**: una entrada sin `queries:` ni `categories:` no escanea nada y lo dice, porque una fuente compartida no debe llevar los términos de búsqueda de una persona. Un mercado fuera de la lista permitida se **rechaza**, nunca se sustituye en silencio por el tablón nacional.
  - **Feishu Jobs** (`provider: feishu-jobs`) — 飞书招聘, el endpoint que llama la propia página de empleo del inquilino. Dos formas de host y ninguna más. Usan **rutas distintas** para la página de la vacante, así que una sola plantilla habría generado enlaces muertos para la mitad.
  - **Garena** (`provider: garena`) — una sola empresa, un host fijo. `office` da forma al **enlace**, no al listado.
  - **MokaHR** (`provider: mokahr`) — SaaS de RR. HH. china. **La respuesta viene cifrada**: un sobre AES-128-CBC cuya clave viaja junto al texto cifrado. Es ofuscación, no seguridad, pero un análisis JSON normal no ve nada, así que descifrar es parte de leer el tablón.

### Corregido
- **`htmlToText` podía dejar pasar un abridor de etiqueta incompleto al texto plano.** `safe &lt;img src=x onerror=1` salía como `safe <img src=x onerror=1`. Ahora cada decodificación va seguida de un barrido de marcado y el abridor final pierde su ángulo: el texto sigue legible y queda inerte. Portado del padre (#3491).

### Notas
- **Del arreglo de Workday del padre no se portó nada.** Recupera inquilinos cuyo backend limita la paginación en el offset 2000 — web-ui no pagina Workday en absoluto (un POST en `offset: 0`, 100 filas), así que no hay límite que sortear.
- **Los arreglos de `verify-cv-facts` y `merge-tracker` no necesitaron port**: web-ui ejecuta esos scripts desde el checkout del padre en vez de replicar su lógica.
- El salario de Built In se formatea aquí como texto: el `parseSalary` del padre devuelve `{ min, max }` y el contrato de web-ui guarda `salary` como cadena.
- Pruebas: **2909 → 2956** (+47).


## [1.228.5] — 2026-08-30

**Corregido — la versión informada describía el archivo en disco, no el código en ejecución.**

### Corregido
- **`/api/health` releía `package.json` en cada petición, así que un proceso obsoleto informaba una versión que no estaba ejecutando.** QA encontró una instancia local respondiendo `version: 1.228.4` mientras devolvía 404 para `/api/ping`, una ruta añadida en 1.228.3: arrancada antes del despliegue, sirviendo el código viejo e informando la versión del archivo nuevo. Así es exactamente como un despliegue que copia archivos pero nunca reinicia parece un éxito: la única cadena que revisa un operador es la que no puede ver el problema. Misma clase que el enlace simbólico de v1.228.1, donde rsync abortaba a mitad de transferencia y aun así informaba éxito.

  La versión se captura ahora al cargar el módulo, de modo que describe el código en ejecución. Un proceso obsoleto informa la versión **antigua** — la verdad, y visible de inmediato. `parentVersion` sigue leyéndose por petición: describe el checkout del proyecto padre, que este proceso no carga y que legítimamente puede cambiar bajo un servidor en marcha.

## [1.228.4] — 2026-08-30

**Corregido — la sonda de vida sin autenticación hacía trabajo de disco en cada petición.**

### Corregido
- **`GET /api/ping` leía y analizaba `package.json` en cada petición.** Es el único endpoint alcanzable sin credenciales, así que una lectura de disco más un análisis JSON por petición es una palanca de denegación de servicio entregada a cualquiera — CodeQL lo marcó como falta de limitación de tasa. La versión se lee ahora una sola vez al registrar la ruta; no puede cambiar sin reiniciar, así que el manejador no hace E/S alguna. Limitar la tasa habría acotado el daño; quitar el trabajo quita la palanca.
- **El enmascarado del nombre real del titular del perfil fuera de loopback queda fijado por una prueba.** `/api/health` ya lo sustituía por `hidden`, pero solo porque esa fila comparte el guardián `hidden ?? value` con la raíz del proyecto. Nada lo comprobaba, así que una edición que le diera valor propio habría filtrado el nombre de una persona real a la red local sin que nadie lo notara.

## [1.228.3] — 2026-08-30

**Fixed — the docs assistant could not answer in English, Telegram company names arrived truncated, and a monitor had no way to see the service was up.**

### Fixed
- **The docs assistant answered "no matching help sections were found" in English while the same question worked in Russian.** Retrieval was fine; the context builder was not. `buildAskPrompt` did `if (ctx.length + sec.body.length > MAX_CONTEXT) break` — a `break`, so one oversized section ended the loop and left the context **empty**, and the assistant truthfully reported it had nothing. The English §5 had grown to **16 081 bytes against a 14 336-byte budget** (partly because v1.228.0 added `telegram_channels` to it); the Russian §5 was 13 009 and fit. Same ranking in both languages — §5 was first — only the size differed.

  Two changes: a section past 6 KB is now split at its `###` boundaries, so `telegram_channels` is its own retrievable chunk (1 340 bytes) that ranks **first** in both languages; and an oversized section is skipped or truncated rather than ending the loop. The guide went from 32 chunks to 75.
- **A Telegram company label yielded the sentence after it, not the name.** `Компания: FinCore Technology (продуктовая разработка, высоконагруженные системы)` became `FinCore Technology (продуктовая разработка, высоконагруженны` — capped at 60 characters, cut mid-word. Three of 141 rows. The name now ends at the first separator that introduces a description — a **spaced** dash (so `Coca-Cola` survives), a comma, semicolon, pipe or opening parenthesis — and any remaining cap falls on a word boundary. This source attributes a company as fact; a truncated sentence is as wrong as a guessed name, only less obviously so.

### Added
- **`GET /api/ping` — a liveness probe that leaks nothing.** `{ ok, version }` and no more. `/api/health` reports absolute paths, the profile owner's real name and which API keys are set: legitimate for an authenticated operator, never for the public internet. A monitor behind a Basic-auth gate previously had no way to see the service was up at all.

## [1.228.2] — 2026-08-30

**Corregido — una búsqueda de dos palabras en `/api/scan-results` buscaba la frase, no las palabras, y contaba de menos.**

### Corregido
- **`?q=` ahora compara cada término por separado en lugar de la frase literal.** La consulta era un único `includes(q)` sobre título, empresa y ubicación, así que `продакт менеджер` solo encontraba filas con esas dos palabras exactamente contiguas: **32 de las 162** que contienen ambas.

  Así una coincidencia estrecha se convierte en una **respuesta equivocada**. El asistente de Telegram informó 9 — con honestidad, porque 9 fue lo que dijo el endpoint. Su recuento era veraz; el del endpoint no.

  La comparación es Y entre términos: una fila debe contener todos. `менеджер разработчик` devuelve cero, no la unión.

## [1.228.1] — 2026-08-29

**Corregido — un enlace simbólico roto en el repositorio que truncaba despliegues en silencio.**

### Corregido
- **`.claude/skills/refero-design` era un enlace simbólico versionado a una ruta que nunca ha existido aquí.** Apuntaba a `../../.agents/skills/refero-design`, es decir a `.agents/` en la raíz del repositorio; ese directorio no existe, y el enlace llegó en el paquete de paridad v1.118.0 desde una máquina con otra anidación de carpetas. Desde entonces, quien clonara el repositorio obtenía un enlace roto.

  No era inofensivo. **rsync aborta al llegar a él** — un despliegue de hoy informó éxito mientras el servidor seguía con la versión anterior, y la discrepancia solo salió a la luz porque después se comprobó la versión. El `node test-all.mjs` del proyecto padre también falla cuando hay un checkout de web-ui dentro de su árbol. Nada lo referenciaba: las únicas coincidencias de `refero` son la palabra polaca *preferowany*.

## [1.228.0] — 2026-08-29

**Añadido — canales de Telegram como fuente de escaneo y un modo de consulta paginado en `/api/scan-results`.**

### Añadido
- **Los canales de Telegram son ahora una fuente escaneable.** Un bloque `telegram_channels:` en `portals.yml` los lista; cada uno se lee desde la vista previa pública `https://t.me/s/<canal>`. Registro: **85 → 86 fuentes** (81 EN + 5 RU), `ALL_ADAPTERS` **80 → 81**.

  Telegram no publica RSS y la Bot API no puede leer un canal que el bot no administra, así que ninguna de las dos vías obvias sirve. La vista `/s/` es HTML plano renderizado en servidor: sin autenticación, sin JS, sin cookies. Verificado en 16 canales: 15 devolvieron 20 publicaciones cada uno con un GET simple.

  `channel:` acepta cualquier forma de escribirlo. El analizador se ancla en las tres cosas que un rediseño de Telegram moverá al final: `data-post`, el contenedor del texto y la fecha ISO `<time datetime>`.
- **`GET /api/scan-results` incorpora un modo de consulta paginado.** `?q=<texto>&limit=50[&region=ru|en][&set=filtered|fresh][&offset=N]` devuelve `{ total, returned, offset, limit, set, rows }`, donde **`total` es el recuento ANTES de paginar**. Sin parámetros la ruta sigue devolviendo el snapshot íntegro: la tabla `#/scan` depende de esa forma.

### Corregido
- **El asistente de Telegram respondía con una fracción de los datos.** Su skill ya apuntaba a `/api/scan-results`, pero la ruta solo sabía devolver el snapshot completo —unos 2 MB— que no cabe en el contexto de un agente. Ante «encuentra todos los Product Manager» informó **9** coincidencias donde el snapshot tenía cientos, y dijo que «trabajaba con un índice local limitado». Era cierto: veía el endpoint pero no podía consumirlo. Con el modo paginado la misma pregunta cuesta 2 KB y devuelve un `total` honesto. El skill también se reescribió: pedía resumir las publicaciones *nuevas*, es decir apuntaba a `fresh` en lugar de `filtered`.

### Notas
- **Una publicación de canal es prosa, no un registro de empleo.** No hay campos estructurados: se toma el título de la primera línea sustantiva, y empresa/ubicación/salario de etiquetas explícitas. **Separar ofertas reales de anuncios y resúmenes queda en manos del `title_filter` existente**, el mismo ya afinado para otras fuentes. Son pistas, no un listado.
- **La empresa nunca se adivina.** Sin etiqueta, la fila se atribuye al canal (`@rabotaphp`): un empleador equivocado entra en el tracker como un hecho.
- **Un análisis vacío es un error, no «no hay vacantes».** t.me responde con una redirección a un canal privado o inexistente; devolver cero filas se leería como un día tranquilo y ocultaría una errata en la configuración para siempre. `jobGeeks` hace exactamente eso (HTTP 302) y deliberadamente **no** está configurado.
- La detección de remoto usa una frontera de palabra Unicode en lugar de `\b`, que es solo ASCII: la misma trampa que el filtro de títulos sufrió en v1.227.3, aquí detectada por un test antes de publicar.
- 15 canales configurados y verificados en vivo: **299 publicaciones, 15/15 canales**. 30 tests nuevos. Pruebas: **2865 → 2895**.
- **Los recuentos de tests del README saltaron cientos — y no, esta versión no los añadió.** Los README localizados llevaban totales congelados: 1856 / 1945 / 1955 / 549 / 419 / 284 / 2527, cada uno obsoleto desde una versión distinta, y varios contradiciendo la insignia de su propia página. Ahora todos dicen **2895**, verificado ejecutando la suite y no copiando una insignia. Igual de obsoletos estaban Playwright (70 / 90 / 12 → **101**), e2e smoke (20 → **21**), módulos de rutas (12 / 32 → **37**), flujos smoke (12 → **22**) y el número de archivos de test (218 → **329**). La fila `Total` repetía el recuento unitario y por eso no sumaba las tres suites de debajo; ahora muestra la suma real (**3040**).

## [1.227.5] — 2026-08-29

**Corregido — el escaneo regional agotaba la memoria del servidor y una suite de Playwright fallaba por su propio desmontaje.**

### Corregido
- **El escaneo regional mataba el servidor por OOM.** `ru-scanner` acumulaba **todos los resultados en bruto de todas las consultas** y solo deduplicaba y filtraba al final. La lista de consultas está deliberadamente llena de casi sinónimos (`Golang`, `Go разработчик`, `Golang разработчик`, `Senior Go`…), así que la misma vacante vuelve una vez por consulta y el array retenía varias veces el recuento único — con las descripciones, que son el grueso del objeto y que los filtros descartan casi por completo. Medido: **742 MB** de heap en una ejecución real de 21 consultas. El servidor limita el heap de Node a **490 MB** (V8 lo dimensiona a partir de los 956 MB de RAM de la máquina), así que el escaneo tumbaba el servicio con `FATAL ERROR: Reached heap limit` — **cuatro veces en un día**. Ahora la deduplicación y el filtrado ocurren por consulta, y la misma ejecución bajó a **177 MB**, un 76% menos. Los recuentos informados no cambian: el total único lo lleva un `Set` de cadenas URL, así que «Total found» significa exactamente lo mismo que antes.
- **`net::ERR_SOCKET_NOT_CONNECTED` hacía fallar CI al azar.** Tres suites de Playwright llaman a `window.stop()` para detener las peticiones en vuelo antes de afirmar que no hubo errores de consola. Chromium informa de ese único acto deliberado con **tres** nombres según dónde estuviera el socket: `ERR_ABORTED` al cancelar, `ERR_EMPTY_RESPONSE` en vuelo y `ERR_SOCKET_NOT_CONNECTED` cuando el socket ya no estaba. El filtro compartido solo listaba los dos primeros, así que el mismo desmontaje tumbaba una ejecución al azar. Apareció en el barrido de locales en `tr` — la suite con más navegaciones — mientras que `playwright-forms` y `playwright-smoke`, que también llaman a `window.stop()`, estaban a una ejecución del mismo fallo.

### Notas
- **Por qué el escaneo empezó a fallar ahora.** La lista de consultas pasó de 14 a 21 al añadir búsquedas de product manager. La memoria de la implementación anterior escalaba con el total de resultados, así que un 50% más de consultas superó el techo de la máquina. Las consultas nuevas no tienen nada de malo: solo expusieron un patrón de asignación que llevaba mucho tiempo a un cambio de configuración de fallar.
- **El cambio de deduplicación preserva el comportamiento, y eso está probado, no afirmado.** `tests/ru-scanner-dedup-order.test.mjs` fija la dirección incómoda —un duplicado posterior que NO pasa los filtros debe expulsar a uno anterior que sí pasó, porque la pasada final antigua conservaba solo la última copia y luego la filtraba— y ejecuta 200 comprobaciones aleatorias de equivalencia contra la implementación anterior.
- **El filtro de consola sigue estrecho.** Solo la familia de peticiones canceladas es benigna. Conexión rechazada, fallo de DNS, reinicio, cualquier 5xx y toda excepción JS no capturada siguen haciendo fallar la aserción, fijado por tests nuevos.
- Dos hipótesis se probaron y descartaron en vez de enviarse: un timeout de Caddy (su configuración está limpia, `flush_interval -1` es correcto para SSE) y el `requestTimeout` por defecto de 5 minutos de Node (una reproducción a escala mostró que no corta una respuesta larga en streaming). La evidencia real fue `Reached heap limit` en el journal. Pruebas: **2860 → 2865**.

## [1.227.4] — 2026-08-29

**Corregido — `word:` / `stem:` seguían ignorándose en `content_filter`; la v1.227.3 solo arregló el filtro de títulos.**

### Corregido
- **`content_filter` no respetaba los prefijos.** La v1.227.3 enseñó a `title_filter` los prefijos `word:` / `stem:` del padre, pero dejó a `content_filter` con su propio `lower.includes(k)` en crudo, así que allí una entrada con prefijo seguía comparándose como el texto literal `"word:java"` — el mismo no-op silencioso, un filtro más allá. `content_filter` lee la DESCRIPCIÓN de la oferta y su valor por defecto siempre fue subcadena simple: por eso un negativo simple `java` rechaza todo lo que apenas mencione «JavaScript»; el prefijo es la forma de excluir una entrada de esa regla. Portado el `compileContentKeyword` del padre, que comparte la maquinaria de prefijos pero deliberadamente **no** ancla palabras cortas: el filtro de títulos ancla siglas de 2–3 letras porque «COO» dentro de «Coordinator» siempre es un error, mientras que una secuencia corta dentro de un párrafo de prosa suele ser intencionada (`aws`, `gcp`, `sql`, `go`).

### Notas
- **Detectado en la revisión por IA del PR de la v1.227.3**, que notó que el código no cubría lo que afirmaba su propio comentario: decía «`title_filter` / `content_filter`» cuando solo estaba conectada la ruta de títulos. Ahora el comentario distingue explícitamente: ambos filtros respetan los prefijos, solo el de títulos ancla siglas.
- **También verificado a partir de esa revisión, y sin cambios:** pasar la regla de siglas de 2–3 letras de `\b` a la frontera Unicode es idéntico en comportamiento para ASCII y más estricto solo donde debe serlo — `COO_lead` y `coo1` se conservan (guion bajo y dígito son caracteres de palabra en ambos), `Coordinator` se conserva, y «Директор COO» y «VP «Продукт»» se descartan correctamente. 14 casos límite comprobados.
- Las entradas sin prefijo de `content_filter` mantienen su coincidencia previa byte a byte, una descripción vacía o ausente sigue pasando, y un `word:` / `stem:` vacío no coincide con nada en vez de con todo. 6 casos nuevos en `tests/content-filter.test.mjs`. Pruebas: **2852 → 2858**.

## [1.227.3] — 2026-08-29

**Corregido — los prefijos `word:` / `stem:` del filtro de títulos se ignoraban en silencio, dejando esas líneas de filtro sin efecto.**

### Corregido
- **web-ui no implementaba los prefijos `word:` / `stem:` del proyecto padre.** `title_filter` (y `content_filter`) usan por defecto coincidencia de **subcadena** sin distinguir mayúsculas, y por eso un negativo simple `intern` también rechaza «International Product Manager» e «Internal Tools Engineer». En vez de cambiar ese valor por defecto —un cambio rompedor para toda instalación configurada— el padre hizo la precisión opcional por entrada: `word:intern` solo coincide con la palabra completa y `stem:agent` debe iniciar una palabra pudiendo continuar (separando «Agentforce» de «Reagents»). web-ui no tenía ninguno, así que hacía coincidir la entrada con el **texto literal** `"word:intern"`, que no aparece en ningún título de empleo. La línea quedaba en nada: el mismo `portals.yml` filtraba bien por CLI y nada aquí, de modo que cada oferta de prácticas excluida seguía llegando a la tabla `#/scan`. Portado del `title-keywords.mjs` del padre, incluida la frontera de palabra compatible con Unicode (`\p{L}\p{M}\p{N}_`) en lugar de `\b`, que es solo ASCII y coincidía dentro de palabras en títulos acentuados o cirílicos.

### Notas
- **Detectado al revisar un `portals.yml` real** que acababa de adoptar `word:intern` **precisamente** para que un `intern` simple dejara de descartar «International Product Manager». El prefijo funcionaba en la CLI; web-ui se quedaba con todas las prácticas en silencio. Ahora el comportamiento es idéntico.
- **Los valores por defecto no cambian.** Una palabra clave sin prefijo mantiene su coincidencia previa: subcadena para frases y para todo lo que contenga caracteres no alfabéticos (`.NET`, `SAP `, `L&D`), y anclaje a límites de palabra para siglas de 2–3 letras. Un `word:` / `stem:` vacío se trata como errata y no coincide con **nada**: como negativo, un patrón vacío coincidiría con todos los títulos y anularía un escaneo entero por un solo dos puntos suelto.
- La regla de siglas de 2–3 letras pasa a usar esa misma frontera Unicode: antes usaba `\b`, así que `coo` y `word:coo` discrepaban en títulos no ASCII — dos formas de escribir una misma regla.
- 6 casos nuevos en `tests/title-filter.test.mjs`. Pruebas: **2846 → 2852**.

## [1.227.2] — 2026-08-29

**Corregido — `#/config` se desplazaba lateralmente en móviles estrechos.**

### Corregido
- **MOBILE-1: `#/config` desbordaba horizontalmente en viewports ≤ 352 px.** Cada campo de tipo select llevaba un `min-width: 300px` **en línea**. Un estilo en línea gana a la hoja de estilos, así que el control no podía encogerse con su contenedor: en un viewport de 320 px el borde derecho del select caía en 353 px, la página ganaba scroll horizontal y los controles se salían por la derecha. Afectaba a los 18 selects de proveedor/modelo (`cfg-llm-provider` y todos los `cfg-*-model`). Ahora `min-width: min(300px, 100%)` + `max-width: 100%`, de modo que los 300 px cómodos se aplican solo cuando hay espacio. Dispositivos en el umbral o por debajo: iPhone SE (1.ª gen, 320 px), Android antiguos, pantalla exterior del Galaxy Fold.

### Notas
- **Por qué las pasadas móviles anteriores no lo vieron.** 360 px y 375 px tienen justo el margen suficiente para ocultar el desbordamiento, y las suites de Playwright corren en una ventana de 1280 px. Nada en CI había medido nunca un viewport más estrecho que 375 px. El nuevo `tests/playwright-narrow-viewport.mjs` recorre las rutas con formularios a **320 px** y falla ante cualquier desbordamiento horizontal, nombrando en el mensaje el elemento más ancho; un segundo caso fija que ningún select de `#/config` sobrepasa el viewport. Se verificó primero que reprodujera el fallo (`scrollWidth 353 > clientWidth 320`, 18 selects con borde derecho 353). Playwright: **99 → 101**.
- **Conocido y deliberadamente aún sin gate: 280 px** (pantalla exterior del Galaxy Fold) sigue desbordando ~5 px, por una causa distinta — contenido largo dentro de los bloques `<details>` de la tarjeta de configuración y la barra lateral de 256 px frente a un viewport de 280 px, no el `min-width` en línea que corrige esta versión. Reflujar a un ancho que ningún móvil mayoritario declara es trabajo aparte; la lista `WIDTHS` de la suite ya está preparada.
- También se corrigió el prompt de QA de v1.227.1, que llamaba a la ruta de seguimiento `#/modes/followup`. Las mode-pages se registran con el slug desnudo (`Router.register(cfg.slug)`), así que la ruta es `#/followup` y `#/modes/followup` da 404 correctamente. Solo documentación.
- Suite unitaria sin cambios en **2846** (la cobertura nueva es de navegador).

## [1.227.1] — 2026-08-29

**Corregido — el desglose de fuentes de la ayuda no cuadraba consigo mismo y el banner de GitHub se imprimía como marcado en bruto en la app.**

### Corregido
- **§17 daba un total y un desglose que no sumaban.** Todos los paquetes de ayuda decían «el registro `server/lib/sources/` incluye **85** adapters — **78 en inglés + 5 rusos**». 78 + 5 = 83, no 85; en ja/ko la deriva llegaba a 77 (= 82). Cada fuente nueva subía el total y dejaba el sumando intacto, y ambos números llevaban varias versiones divergiendo. Ahora el desglose es **80 EN + 5 RU** en las 17 locales. Importa más que la estética: `docs/help/<lang>.md` es el ÚNICO corpus que fundamenta «Ask the docs», así que quien preguntara cuántas fuentes hay recibía dos números contradictorios de una misma frase.
- **La misma frase fijaba un ancla de versión obsoleta.** «A partir de **v1.213.0** el registro …» sobrevivió en 16 locales mientras el contador se movía dos veces (83 en v1.219.0, 85 en v1.226.0). El ancla ya se había arreglado a mano en v1.210.1 y simplemente volvió a derivar. Se elimina en favor de una redacción sin versión: el contador se comprueba contra el registro vivo, que no puede quedarse obsoleto.
- **El banner de proveedores se imprimía como marcado escapado al inicio de `#/help`.** v1.225.0/v1.225.1 lo daban por «eliminado en la app por `UI.md()` (sin soporte de imágenes)». Eso mezcla dos cosas: `UI.md()` escapa primero — escapa cada byte del origen antes de cualquier transformación markdown, que es la frontera XSS correcta pero lo contrario de eliminar. Nadie quitaba el banner porque nadie lo intentaba, y las 17 locales abrían `#/help` con 268 caracteres de `<p align="center"><img src="https://…` literal. Un nuevo punto de entrada compartido (`server/lib/help-markdown.mjs::stripGithubOnlyBlocks`) descarta bloques HTML de imagen aislados al leer, tanto para `GET /api/help/:lang` como para el corpus del docs-assistant. Los archivos conservan el banner, así que GitHub sigue mostrando el escaparate.
- **La columna «#» del tablero de cadencia estaba vacía desde v1.117.0.** Leía `entry.appNum`, pero `followup-cadence.mjs` emite `num`; `appNum` nunca existió en el payload. Ahora se leen ambos. La línea «Next up» de v1.227.0 heredó el mismo fallo y se corrige con ella.

### Notas
- **Los cuatro pasaron desapercibidos porque nada los vigilaba.** Los gates de ayuda (`canonical-docs-coverage`, `help-ui`, `help-ru-config-section`) cuentan ENCABEZADOS — 32 H2 / 121 H3 — y ningún test había leído nunca un número dentro de un párrafo ni mirado qué sirve realmente la entrada de ayuda. Dos suites nuevas lo cierran: `tests/help-source-counts.test.mjs` (el total declarado es igual a `SOURCES.length`; los sumandos son el reparto EN/RU vivo y suman el total; el párrafo no fija versión) y `tests/help-banner-strip.test.mjs` (el banner permanece en disco para GitHub, nunca sobrevive al filtrado, la primera línea renderizada de cada paquete es su encabezado, el filtrado sigue siendo estrecho y ambos consumidores pasan por él). Se verificó que ambas fallaran contra estos mismos errores antes de confirmarlas. Pruebas: **2837 → 2846**.
- Sin cambios en registro, escáner ni contratos de rutas; las fuentes siguen en **85** (80 EN + 5 RU) y `ALL_ADAPTERS` **80**.

## [1.227.0] — 2026-08-28

**Añadido — SEEK Hong Kong (JobsDB), un filtro de solo pendientes en los seguimientos y los empleadores confidenciales muestran quién los presentó.**

### Añadido
- **JobsDB Hong Kong a través de la fuente Jobstreet/SEEK existente.** Hong Kong opera bajo la marca JobsDB pero se apoya en la misma plataforma SEEK tras el mismo endpoint v5, así que no necesita una fuente aparte: basta con `hk.jobsdb.com` en la lista de hosts permitidos y `siteKey: HK-Main`. El registro no cambia: **85 fuentes** (80 EN + 5 RU) y `ALL_ADAPTERS` **80** — esto es un MERCADO nuevo sobre un adaptador existente, no un adaptador nuevo.
- **Filtro de solo pendientes en el tablero de cadencia** (`#/modes/followup`). Una casilla nueva reduce el tablero a lo accionable *ahora mismo*. La condición se lee de la `urgency` que ya calcula `followup-cadence.mjs` del proyecto padre (`urgent` / `overdue`), nunca del `status` del tracker, que es `applied`/`responded`/`interview` y no coincidiría con nada. Cuando no hay nada pendiente, el tablero nombra el seguimiento programado más próximo en lugar de mostrar un vacío. La lógica vive en el módulo puro `public/js/lib/followup-view.js`, espejo de `followup-view.mjs` del padre.
- **Los empleadores confidenciales se atribuyen a la agencia que los presentó.** Una oferta con el empleador reservado se registra como `?` en el tracker y el reclutador va en la columna `Via`. `#/tracker` mostraba un `?` pelado, así que varias filas confidenciales eran indistinguibles y el resolutor de logos no tenía nada que buscar. Ahora esa fila se lee **«Confidencial · vía \<agencia\>»**, resuelve su logo por el nombre de la agencia y se encuentra por ese nombre en el buscador. Solo presentación: el campo canónico `company` nunca se sobrescribe con el reclutador. Nuevo módulo puro `public/js/lib/company-presentation.js`, espejo de `company-presentation.mjs` del padre.

### Corregido
- **Jobstreet/SEEK llamaba a un endpoint obsoleto.** La fuente seguía apuntando a chalice-search v4 (`/api/chalice-search/v4/search`), que SEEK retiró; el padre migró a `/api/jobsearch/v5/search` y web-ui nunca lo siguió. Ahora toda entrada Jobstreet/SEEK consulta v5. La forma del ítem v5 se lee de forma nativa (URL construida desde `id`, `locations[0].label`, `advertiser.description`, `salaryLabel`), desaparece el parámetro de proyección `solrFields` propio de v4, y una entrada cuyo `portals.yml` aún fije la ruta v4 muerta conserva su hostname de mercado mientras la ruta se reconstruye sobre v5 — sin edición del usuario.

### Notas
- Paridad con career-ops 1.30.0 (HEAD del padre `8d64f65` → `6cc46a4`; su `VERSION` sigue en 1.30.0 — release-please va por detrás de `main`). No portado, con motivos: **relleno de ubicación JSON-LD de iCIMS** — la fuente iCIMS de web-ui no tiene gancho `enrichDate()` (solo páginas de listado), así que no hay ruta que corregir; **stderr no fatal del CLI (#1974)** — el runner de web-ui decide el fallo solo por el código de salida y nunca tuvo esa heurística; **trazado de rutas de Turbopack** — web-ui no usa bundler; **arreglos de `cv-sync-check`** — se relevan en solo lectura y fail-soft; **secuenciación de Playwright en `scan.mjs`, respuestas Block H, guardas de updater/doctor/`update-system`, la verificación de sintaxis recursiva, el dashboard en Go y las autopruebas de `jd-skill-gap`/`verify-cv-facts`** — superficies solo-CLI que web-ui no invoca, o autopruebas sin cambio de comportamiento. Pruebas: **2818 → 2837**.

## [1.226.0] — 2026-08-27

**Añadido — dos fuentes de empleo vietnamitas: ITviec y CareerViet.**

### Añadido
- **ITviec + CareerViet (Vietnam).** Dos portales vietnamitas con host fijado se unen al escáner vía entradas `provider: itviec` / `provider: careerviet`: **ITviec** (itviec.com, tecnología) y **CareerViet** (careerviet.vn, amplia cobertura). Ambos son scrapers HTML sin tokens, con host-pin anti-SSRF, solo-HTTPS, fail-soft por empresa y topes de página. El registro ya trae **85 fuentes** (80 EN + 5 RU), `ALL_ADAPTERS` **80** — ambos aparecen en el filtro Fuente de `#/scan`.

### Notas
- Paridad con career-ops 1.30.0 (parentVersion 1.29.0 → 1.30.0). No portado (solo CLI/comunidad o ya cubierto): el Hired Wall, `/calibrate`, clean-markers, packs de plantillas, doctor, pdf/LaTeX y las CLIs de eval/tracker/scan que web-ui no invoca; el arreglo de `_html-to-text` y `roleFuzzyMatch` ya estaban; el prefijo `title-filter stem:` se difiere. Conjunto de pruebas: **2818**.

## [1.225.1] — 2026-08-27

**Corregido — el banner de logotipos de proveedores ahora se muestra en el README y la ayuda.**

### Corregido
- El banner de v1.225.0 no se veía en GitHub: el `images/providers.svg` tenía un `font-family` inválido (comillas dobles anidadas) que GitHub rechaza, el `<img>` usaba un `src` relativo (el HTML `<img>` no resuelve rutas relativas en GitHub) y al bloque `<p>` le faltaba una línea en blanco final. Ahora apunta a un `images/providers.png` renderizado con URL absoluta y separación por líneas en blanco; el SVG también se corrigió a XML válido.

### Notas
- Solo docs; sin cambios de código ni pruebas. La vitrina de cvstart.org y las fichas de la app ya eran correctas (SVG en línea, no este archivo).  **2784**

## [1.225.0] — 2026-08-27

**Añadido — un banner de logotipos de proveedores en el README y la guía de ayuda.**

### Añadido
- **Banner de logotipos de proveedores.** Un único `images/providers.svg` autónomo — los **18 proveedores de LLM** con el **logotipo real de marca** ([simple-icons](https://simpleicons.org), CC0) para los 11 que publican uno y un monograma con color de marca para los 7 que no — encabeza ahora el README (×17) y la guía de ayuda integrada. (La app renderiza las fichas con el logotipo real; el banner se muestra en GitHub y el renderizador seguro para XSS lo elimina en la app.)

### Notas
- Solo docs — sin cambios de código ni pruebas; el SVG está incrustado (sin recurso remoto). Fuentes de escaneo sin cambios: **83**. Conjunto de pruebas: **2784**.

## [1.224.0] — 2026-08-26

**Cambiado — las fichas de proveedores LLM ahora muestran los logotipos reales de marca.**

### Cambiado
- **Logotipos reales de proveedores.** Las fichas de proveedor — campos de clave API en Ajustes, las filas de Uso, el chip del panel, el resumen "Activo" de Ajustes, el resultado de la ⚡ eval y el banner de bienvenida — ahora muestran el **logotipo real de marca** de los 11 proveedores que publican un icono de código abierto (Anthropic · Gemini · OpenAI · Qwen · OpenRouter · GitHub · DeepSeek · Kimi · MiniMax · Mistral · Ollama; SVG de una sola ruta de [simple-icons](https://simpleicons.org), CC0). Los 7 sin icono publicado (Hermes · GLM/Z.ai · Grok · Together · Fireworks · BytePlus Ark · Volcengine Ark) conservan el monograma con color de marca. Sigue siendo **seguro para la CSP por construcción**: la ruta del logo es una constante estática incrustada — sin recurso remoto, sin `innerHTML`.

### Notas
- Sin cambios de ruta ni de comportamiento; la misma API `ProviderLogo.el(slug)`. `provider-logo.js` creció (las rutas de logos incrustadas). Fuentes de escaneo sin cambios: **83**. Conjunto de pruebas: **2784**.

## [1.223.0] — 2026-08-26

**Corregido — una evaluación ⚡ en vivo exitosa se pintaba como error; además, instala el coworker de OpenWorker desde su URL de GitHub o .zip.**

### Corregido
- **Tono del badge de resultado de la ⚡ eval.** Una evaluación en vivo exitosa ya no se colorea como fallo. Los proveedores en proceso (OpenRouter, DeepSeek, …) no devuelven `code` de subproceso, así que el estricto `code === 0` era falso y todo éxito salía **rojo** (aun mostrando "exit 0"). El tono ahora sigue el resultado — solo un subproceso que sale con código distinto de 0 lo pinta de rojo; un resultado en vivo sin código es `badge-ok`, y el sufijo "· exit N" solo aparece cuando hay un código real.

### Cambiado
- **Instala el [coworker de OpenWorker](https://github.com/Fighter90/career-ops-coworker) desde su URL de GitHub / .zip.** La documentación del coworker ahora describe el instalador de un comando (`curl … | bash`, idempotente — reutiliza un career-ops / web-ui existente) y las tres vías de instalación en OpenWorker (URL de GitHub · `.zip` · importación de un solo archivo) en `docs/integrations/openworker.md`, la ayuda §32 (×17) y el README.

### Notas
- Se cerró una brecha de cobertura antigua: la fuente Recruitee ahora tiene una prueba de extremo a extremo del arreglo de ángulo entrecomillado de v1.214.2 (un `>` dentro de un atributo de etiqueta no debe filtrarse a la descripción). Fuentes de escaneo sin cambios: **83**. Conjunto de pruebas: **2783**.

## [1.222.0] — 2026-08-26

**Cambiado — las ayudas de campo de los proveedores extendidos (DeepSeek … Volcengine Ark) ahora están localizadas en los 17 idiomas.**

### Cambiado
- **Ayudas de campo de proveedores localizadas.** Cada `config.<slug>Hint` de los 11 proveedores compatibles con OpenAI añadidos en v1.216.0–v1.217.0 (DeepSeek · GLM/Z.ai · Kimi · MiniMax · Mistral · Grok · Together · Fireworks · Ollama · BytePlus Ark · Volcengine Ark) — las ayudas de clave API, modelo y URL base en **Ajustes → Claves API** — ahora se traduce en los 17 idiomas en lugar de recurrir al inglés. Las URLs de registro, los ids de modelo y el marcador ⚡ de eval en vivo se conservan tal cual.

### Notas
- Sin cambios de comportamiento: el `hintFallback` en inglés de `field-specs.js` sigue protegiendo una clave ausente, y una nueva prueba de contrato verifica que cada `hintKey` de los descriptores de campo se resuelve en los 17 idiomas. Fuentes de escaneo sin cambios: **83**. Conjunto de pruebas: **2779**.

## [1.221.0] — 2026-08-26

**Seguridad — defensa en profundidad contra DNS-rebinding en la ruta de fetch del escáner.**

### Seguridad
- El núcleo HTTP del escáner (`fetchJson` / `fetchText` en `server/lib/http-json.mjs`) ahora resuelve el host de cada fuente en la ruta de red real y **se niega a conectar si resuelve a una dirección privada, loopback, link-local, CGNAT o de metadatos de nube** — cerrando un vector de DNS-rebinding. Los hosts del escáner ya están fijados a dominios públicos, así que es defensa en profundidad; la ruta de URL del usuario ya tenía fijación de conexión más fuerte (`safe-fetch.mjs`). El guard corre **solo** en el transporte `fetch` real — un `fetchImpl` de prueba inyectado nunca se resuelve.

### Notas
- Sin cambio de comportamiento para un escaneo sano. Fuentes de escaneo sin cambios: **83**. Pruebas: **2775**.

## [1.220.0] — 2026-08-26

**Añadido — escanea varias categorías de Get on Board desde una sola entrada.**

### Añadido
- Una entrada `getonbrd` puede definir `categories: [programming, operations-management, machine-learning-ai]` (o un único `category:`) en vez de solo el feed `programming`; los avisos se deduplican por URL entre categorías, con un tope de 12. Las entradas existentes quedan idénticas (el valor por defecto sigue siendo `programming`).

### Notas
- Solo servidor; el anclaje de host SSRF (www.getonbrd.com) y `redirect:'error'` no cambian; un slug de categoría inválido se rechaza antes de cualquier petición. Fuentes de escaneo sin cambios: **83**. Pruebas: **2771**.

## [1.219.0] — 2026-08-26

**Añadido — Torre se une al escáner, y ahora toda etiqueta de proveedor es correcta.**

### Añadido
- **Torre** (`provider: torre`) — el marketplace de talento pan-LatAm de torre.ai, búsqueda pública sin autenticación con roles remotos que no llegan a Greenhouse/Lever/Ashby; una petición acotada por entrada. El registro trae ahora **83** fuentes (78 inglesas + 5 rusas). Además, monograma del proveedor activo en el banner de bienvenida.

### Corregido
- El escaneo de a16z Speedrun se detenía antes de tiempo en un tablero que rota (una página corta a mitad de barrido se tomaba como la última, truncando a 149 de ~300); ahora confía en el `total_pages` del feed. Y el banner de bienvenida resolvía el proveedor desde un mapa de 4 entradas (mostrando el slug crudo para los otros 14) — ahora usa la etiqueta+monograma de los 18; la nota de proveedores de Ajustes pasa de 7 a 18.

### Notas
- La opción de varias categorías por entrada de Get on Board aún no está aquí (requiere un refactor a nivel de fuente). Pruebas: **2768**.

## [1.218.0] — 2026-08-26

**Añadido — insignias de proveedor (y nombres correctos) allí donde se muestra un proveedor.**

### Añadido
- Monogramas de proveedor en el chip del panel, el resumen "Activo" de Ajustes y la cabecera del resultado de la ⚡ evaluación.

### Corregido
- Etiquetas obsoletas: tres superficies resolvían el nombre desde un mapa de 5 entradas (el resultado de evaluación etiquetaba como "Gemini" a cualquier proveedor no-Anthropic); ahora usan `ProviderStatus.label` (18). El recuento de claves mostraba "/ 7" → 18. La lista de slugs del hint `LLM_PROVIDER` ganó `ark` / `arkcn` en los 17 idiomas.

### Notas
- Solo cliente, seguro para CSP. Sin cambios de servidor. Fuentes de escaneo: **82**. Pruebas: **2758**.

## [1.217.1] — 2026-08-26

**Endurecimiento de pruebas — cobertura de endpoint para todo el catálogo de proveedores.**

### Añadido
- Una prueba parametrizada de `run<Provider>` que verifica endpoint, modelo por defecto y autenticación Bearer para **Kimi, MiniMax, Mistral y Fireworks**.

## [1.217.0] — 2026-08-26

**Añadido — Ark se une a la lista de LLM (18 proveedores).** BytePlus Ark y Volcengine Ark —los modelos Doubao de ByteDance— ya son proveedores ⚡ en vivo, con el mismo núcleo compatible con OpenAI y una URL base por región.

### Añadido
- **BytePlus Ark** (`ARK_API_KEY`, internacional) y **Volcengine Ark** (`ARK_CN_API_KEY`, China) — Chat Completions compatible con OpenAI vía `runOpenAICompatible()`. Define `ARK_MODEL` / `ARK_CN_MODEL` (un modelo Doubao o tu id de endpoint `ep-…`); `ARK_BASE_URL` / `ARK_CN_BASE_URL` cambian de región. Ambos entran en el orden `auto` (al final), con su monograma en Ajustes y Uso. La interfaz web abarca ya **18 proveedores** en vivo.

### Notas
- Mismo camino de configuración de confianza + comprobación de esquema http(s) que el resto (nunca el validador SSRF de URL de empleo). Fuentes de escaneo sin cambios: **82**. Pruebas: **2755**.

## [1.216.0] — 2026-08-26

**Añadido — nueve proveedores LLM más, cada uno con su insignia de marca.** Tus evaluaciones ⚡ en vivo ya pueden ejecutarse con DeepSeek, GLM (Z.ai), Kimi (Moonshot), MiniMax, Mistral, Grok (xAI), Together, Fireworks o un Ollama totalmente local — a una clave de distancia, cada uno marcado por un monograma junto a su campo en Ajustes.

### Añadido
- **Nueve proveedores compatibles con OpenAI.** DeepSeek, GLM (Z.ai), Kimi (Moonshot), MiniMax, Mistral, Grok (xAI), Together AI, Fireworks AI y **Ollama** (totalmente local, sin clave). Configura una clave — o `OLLAMA_BASE_URL` para Ollama — en **Ajustes** y se une al orden `auto` después de Hermes; fija cualquiera con `LLM_PROVIDER`. Together también aloja **Inkling** de Thinking Machines (`thinkingmachines/Inkling`). La interfaz web abarca ya **16 proveedores** en vivo.
- **Insignias de proveedor.** Un mosaico con la inicial y el color de marca, seguro para CSP, marca cada proveedor junto a su campo de clave en Ajustes y en su fila de la página de Uso — SVG en línea, sin logos externos, nada sale de tu equipo.

### Notas
- Las URL base de los proveedores son configuración de confianza que pasa por `runOpenAICompatible()` con comprobación de esquema http(s) (se permite el loopback de Ollama), nunca el validador SSRF de URL de empleo. Fuentes de escaneo sin cambios: **82**. Pruebas: **2752**.

## [1.215.0] — 2026-08-26

**Añadido — ejecuta toda tu búsqueda de empleo desde OpenWorker.** Un nuevo coworker mueve este pipeline desde la app de coworker de IA open source de Andrew Ng, y la ayuda en la app ahora lo cubre para que el asistente Pregúntale a los docs te guíe.

### Añadido
- **Coworker de OpenWorker.** Un coworker sin código de [OpenWorker](https://github.com/andrewyng/openworker) — [Fighter90/career-ops-coworker](https://github.com/Fighter90/career-ops-coworker) — ejecuta toda la búsqueda de empleo (escanear, puntuar, adaptar, rastrear, seguir) y puede **abrir este panel**, todo desde tu escritorio. Es una persona de un solo archivo en 17 idiomas, verificada como instalable con el propio cargador de OpenWorker.
- **Ayuda §32 "Run it from OpenWorker"** (los 17 idiomas) lo documenta, para que el asistente **Pregúntale a los docs** de la app y el botón flotante de ayuda respondan sobre él. También enlazado desde el pie del landing, el README, la wiki y `docs/integrations/openworker.md`.

### Notas
- Solo docs + sitio — sin cambios de código de la app. Fuentes de escaneo sin cambios en **82**. Conjunto de pruebas: **2742**.



## [1.214.2] — 2026-08-25

**Corregido — la canalización HTML→texto compartida (descripciones de Greenhouse / Recruitee) ya no filtra atributos de etiqueta en la descripción cuando un valor de atributo contiene un carácter `>`.**

### Corregido
- **Las descripciones HTML con `>` dentro de un atributo se limpian correctamente.** El removedor de etiquetas tras las descripciones de Greenhouse y Recruitee usaba una coincidencia ingenua que se detenía en el primer `>`, así que una etiqueta como `<a title="salary > 100k">` dejaba el texto de atributo final (`100k">`) en la descripción. Ahora respeta los valores de atributo entre comillas (simples o dobles), quita el marcado *antes* de decodificar entidades (para que una comilla codificada dentro de un atributo no se vuelva un delimitador falso), y sigue preservando un `<>` literal en texto plano.

### Notas
- Conjunto de pruebas: **2742**. Fuentes de escaneo sin cambios en **82**. Nada más nuevo del padre esta ronda: los demás cambios se retransmiten en solo lectura (arreglos de follow-up / weekly-digest / rejection-latency / salary-gap no requieren cambios en web-ui) o no son superficies de web-ui (un plugin externo X/Xquik BYO-key, arreglos de CLI/verify). Los elementos opcionales — descripciones de detalle de SmartRecruiters, salto de agregadores en detect-reposts, prefijos de título `stem:` / `word:`, protección anti-DNS-rebinding — siguen en cola.



## [1.214.1] — 2026-08-25

**Corregido — las descripciones de Ashby ahora se limitan a la misma longitud que Greenhouse y Recruitee, así que un filtro de contenido se comporta igual en las tres bolsas y una bolsa no puede inflar la caché de escaneo.**

### Corregido
- **Las descripciones de Ashby ahora respetan el mismo límite de longitud que las demás bolsas.** v1.214.0 pasaba el cuerpo de Ashby al filtro de contenido, pero — a diferencia de Greenhouse y Recruitee, que limitan a 4000 caracteres — el de Ashby se mapeaba directo sin límite (algunos eran 4× más largos). Así, la misma palabra de `content_filter` podía coincidir en Ashby pero no en Greenhouse solo según dónde cayera en el texto, y una bolsa podía añadir cientos de KB a la caché de escaneo que carga `#/scan`. Ashby ahora se limita a los mismos 4000 caracteres (su texto ya es plano, así que se trunca, nunca se le quitan etiquetas).

### Notas
- Conjunto de pruebas: **2738**. Fuentes de escaneo sin cambios en **82**.



## [1.214.0] — 2026-08-25

**Corregido — las descripciones de Greenhouse, Ashby y Recruitee ahora alimentan el filtro de contenido, así que los filtros de palabras / país / visado sí coinciden con esas bolsas; y "Associate <título senior>" (incluidos rangos académicos) ya no se clasifica como entry-level.**

### Corregido
- **Los filtros de contenido ya funcionan en Greenhouse, Ashby y Recruitee.** Estas bolsas ahora llevan el texto completo de cada publicación como su descripción, así que un `content_filter` (o un filtro de palabras de país / visado) coincide con el cuerpo del puesto en vez de dejar pasar la bolsa a ciegas. Ashby y Recruitee traen el cuerpo en su payload de lista gratis; Greenhouse ya lo hacía. Los tres se depuran por una única canalización HTML→texto compartida.
- **"Associate Director" / "Associate Professor" es senior, no entry-level.** El clasificador de seniority (usado por `skip_tiers:`) tomaba la palabra "associate" como marca de entry-level aun cuando prefija un título senior. Ahora lee "Associate <sustantivo senior>" — incluidos rangos académicos (Associate Professor, Associate Dean) — como senior, manteniendo las variantes junior reales (Associate Attorney, Associate Editor) como entry-level, y aún clasifica un "Intern, Associate Dean" inicial como prácticas.

### Notas
- Conjunto de pruebas: **2736**. Fuentes de escaneo sin cambios en **82**. En cola para más adelante: enriquecimiento opcional de descripciones de SmartRecruiters (una petición de detalle por publicación), el salto de tableros `aggregator: true` de detect-reposts, y los prefijos de título de palabra anclada `stem:` / `word:` — cada uno una configuración opcional, no un cambio de comportamiento por defecto. El endurecimiento anti-DNS-rebinding sigue en cola para su propia versión de seguridad.



## [1.213.0] — 2026-08-22

**Añadido — MyCareersFuture, la bolsa de empleo nacional de Singapur, como fuente de escaneo. Corregido — las vacantes de Greenhouse ahora llevan su texto completo para que los filtros de contenido funcionen, y las vacantes remotas de Ashby ya no quedan ocultas tras una ubicación de solo-ciudad.**

### Añadido
- **MyCareersFuture (Singapur)** (mycareersfuture.gov.sg) — una nueva fuente de escaneo sin tokens para la bolsa de empleo pública nacional de Singapur, gestionada por Workforce Singapore. Selecciónala en el filtro **Fuente** de `#/scan`, o añade una empresa con `provider: mycareersfuture` y una lista opcional de `keywords` (recurre a los roles objetivo de tu perfil, como Job Bank). Lee la API de búsqueda pública, con host fijado, sin clave.

### Corregido
- **Las vacantes de Greenhouse ahora se pueden filtrar por contenido.** Las bolsas de Greenhouse se obtienen con el cuerpo completo de la publicación, decodificado a texto plano como la descripción — así un `content_filter` (o un filtro por palabras de país/visado) que lea la descripción ahora sí coincide con las vacantes de Greenhouse en vez de dejarlas pasar a ciegas.
- **Las vacantes remotas de Ashby ya no se descartan por un filtro de ciudad.** Ashby mantiene el modelo de trabajo (Remote/Hybrid/Onsite) separado de la ciudad de la oficina, así que un rol totalmente remoto seguía leyéndose como p. ej. "San Francisco" — y un filtro de ubicación que bloquee esa ciudad ocultaba un puesto que podrías aceptar. Ahora se añade "Remote" a la ubicación cuando el rol es remoto, y `workplaceType` prevalece sobre un `isRemote` obsoleto para no etiquetar mal un rol híbrido anclado a oficina.

### Notas
- Fuentes de escaneo: **82** (77 en inglés + 5 rusas). Conjunto de pruebas: **2724**. Un endurecimiento contra DNS-rebinding (validar la dirección resuelta de un host antes de conectar) queda en cola para una versión dedicada — necesita un diseño propio de web-ui, no un port directo.



## [1.212.1] — 2026-08-21

**Corregido — la landing de cvstart.org contaba de menos las fuentes de empleo del escáner (mostraba 80 y omitía Job Bank (Canadá)); ahora vuelve a coincidir con las 81 de la app, y la compilación del sitio falla de forma ruidosa si ambas difieren.**

### Corregido
- **El recuento de "Fuentes de empleo" de la landing vuelve a estar sincronizado con la app.** Tras v1.212.0, cvstart.org mostraba **80** bolsas y le faltaba el nuevo chip de **Job Bank (Canadá)**, mientras que la app, el desplegable de escaneo y la guía de ayuda listaban **81**. La landing construye su lista cargando el registro en vivo del escáner, y una fuente no se cargó en esa compilación por cómo importaba una dependencia YAML, así que se descartó en silencio. Ahora Job Bank carga esa dependencia de forma diferida, igual que el resto de la app en el momento del escaneo, así que siempre aparece.
- **La compilación del sitio ahora se niega a publicar un recuento de fuentes desajustado.** Si el registro enumera menos fuentes de las que existen en disco (la firma de una fuente que no cargó), la compilación falla con un mensaje claro en vez de publicar el número equivocado.

### Notas
- El comportamiento de la app no cambia — el escáner siempre tuvo las 81 fuentes; solo la landing se vio afectada. Fuentes de escaneo: **81** (76 en inglés + 5 rusas) — sin cambios. Conjunto de pruebas: **2687**.



## [1.212.0] — 2026-08-21

**Añadido — Job Bank (Canadá), la bolsa de empleo nacional federal. Eliminado — EchoJobs (su feed ahora está bloqueado por anti-bots). Corregido — las bolsas con Consider vuelven a dar resultados y las vacantes de Lever multi-ubicación ya no ocultan la mitad de sus ubicaciones.**

### Añadido
- **Job Bank (Canadá)** (jobbank.gc.ca) — una nueva fuente de escaneo sin tokens para el servicio nacional de empleo federal de Canadá, una bolsa de alto volumen que ningún agregador cubre bien. Selecciónala en el filtro **Fuente** de `#/scan`, o añade una empresa con `provider: jobbankca` y una lista opcional de `keywords` (recurre a los roles objetivo de tu perfil). Lee el feed ATOM público, con host fijado, sin clave.

### Eliminado
- **EchoJobs** — retirada. Su feed público ahora está tras protección anti-bots y no devuelve nada, así que mantenerla solo malgastaba un espacio de escaneo.

### Corregido
- **Las bolsas con Consider vuelven a dar resultados.** Consider ahora exige un handshake anónimo (un GET que siembra una cookie de sesión + token CSRF) antes de aceptar la búsqueda; sin él la petición se rechazaba en silencio y la bolsa parecía vacía.
- **Las vacantes de Lever multi-ubicación ya no ocultan la mitad de sus ubicaciones.** Lever pone una ciudad principal en `location` y el resto en `allLocations`; leer solo la principal hacía que una vacante abierta en Barcelona Y Montevideo pareciera solo-Barcelona (y se descartara por error con un filtro de ubicación). Ahora se fusionan ambas.

### Notas
- Ritmo entre páginas más suave (250 ms, antes 150) en las bolsas paginadas, para ser corteses con los sitios de empleo de un solo host. Fuentes de escaneo: **81** (76 en inglés + 5 rusas) — sin cambios (entra Job Bank, sale EchoJobs). Conjunto de pruebas: **2685**.



## [1.211.0] — 2026-08-19

**Añadido — Yourator, bolsa de empleo tech de Taiwán. Corregido — las entidades acentuadas de título/empresa ahora se decodifican, y una empresa con acento en su nombre ya no se marca por error.**

### Añadido
- **Yourator** (yourator.co) — una nueva fuente de escaneo sin tokens para el mercado tech y digital de Taiwán. Selecciónala en el filtro **Fuente** de `#/scan`, o añade una empresa con `provider: yourator`. Lee la API JSON pública (sin clave, sin navegador), recorre todas las páginas del portal y emite el enlace real del empleador (su propio ATS) con los parámetros de seguimiento eliminados.

### Corregido
- **Las entidades con acento ahora se decodifican en todas partes.** El decodificador HTML compartido incorporó las letras Latin-1 (`&eacute;` → é, `&ccedil;` → ç, …), así que un portal europeo que escribe `D&eacute;veloppeur` o `Fran&ccedil;ais` ya no deja ese literal en un título, el tracker o un documento generado. (Las mayúsculas siguen en mayúsculas —`&Eacute;` es É, no é— y una búsqueda como `&constructor;` ahora se resuelve a sí misma.)
- **Una empresa con un acento en su nombre ya no se marca por error** por estar en su propio dominio. «Işık» ahora se pliega a «isik» y coincide con isik.com.tr; «Société Générale» coincide con societegenerale.com. La comprobación anterior borraba las letras acentuadas en lugar de plegarlas a su base ASCII.

### Notas
- Fuentes de escaneo: **81** (76 en inglés + 5 rusas). Conjunto de pruebas: **2667**.



## [1.210.1] — 2026-08-19

**Corregido — los títulos y nombres de empresa de Habr Career con «&» o comillas ya no llegan corruptos.**

### Corregido
- La fuente Habr Career ahora decodifica las entidades HTML del **título** y del **nombre de la empresa** antes de continuar. Las tarjetas renderizadas en el servidor llegan con entidades ("Changellenge &gt;&gt;", "Demand Forecasting &amp; Inventory Optimization", "ООО &quot;М-ТЕХ&quot;"), así que un «&» sin decodificar fallaba en silencio tu propio filtro de título con «&» —el mismo síntoma que la versión anterior cerró en otros cinco portales— y los nombres de empresa llegaban corruptos al tracker y a los informes. La decodificación de entidades queda completa en las seis fuentes afectadas.

### Notas
- Conjunto de pruebas: **2644**.



## [1.210.0] — 2026-08-19

**Añadido — Senjob, la primera bolsa de empleo africana del escáner (Senegal); coincidencia de títulos más precisa en cinco portales más.**

### Añadido
- **Senjob** (senjob.com) — una nueva fuente de escaneo sin tokens para Senegal, la primera bolsa africana del escáner. Selecciónala en el filtro **Fuente** de `#/scan`, o añade una empresa con `provider: senjob`. Lee el listado público por HTTP simple (sin clave, sin navegador), fija cada solicitud a senjob.com y —al analizar HTML— trata un listado que de repente no arroja nada como un portal roto (un error visible) en lugar de un país sin empleos.

### Corregido
- **Los títulos con «&» ya no descartan ofertas en cinco portales** — en beesite, Cornerstone (csod), Hacker News "Who is hiring", Phenom y TKMS los títulos llegan con entidades HTML, así que un «&» escapado en un puesto como "R&D Engineer" fallaba tu propia palabra clave "r&d" y la oferta desaparecía en silencio (un veto "sales & marketing" tampoco se activaba). Ahora los títulos —y las ubicaciones de Phenom— se decodifican antes de filtrar.

### Notas
- Fuentes de escaneo: **80** (75 en inglés + 5 rusas). Conjunto de pruebas: **2643**.



## [1.209.0] — 2026-08-17

**Añadido — la ayuda integrada ahora cubre cómo registrar el resultado de una candidatura, y «Pregunta a la ayuda» puede guiarte hasta ahí.**

### Añadido
- La ayuda del Seguimiento (§11) ganó una sección «Registrar un resultado» en los 17 idiomas, que recorre el botón **Resultado**: elige qué pasó (rechazado / oferta / contratado / rechazada / ignorado / pasó a entrevista), previsualiza lo que hará y regístralo — lo que anota el resultado, archiva el CV y la carta que enviaste, y sincroniza el Estado de la fila por ti. El asistente flotante «Pregunta a la ayuda» lee la guía, así que ahora te lleva a ese botón en lugar de solo sugerirte editar el Estado a mano.

### Notas
- Cada paquete de ayuda es ahora 31 H2 / 119 H3 (antes 118); los guards de paridad se ajustaron. Solo documentación — sin cambios de código ni de comportamiento. Conjunto: **2625**.



## [1.208.2] — 2026-08-16

**Corregido — en el móvil los botones de notificaciones y tema ya no quedan sobre el cuadro de búsqueda.**

### Corregido
- La v1.208.1 evitó que los botones de la barra superior se solaparan con el título de la página, pero en un móvil estrecho —aunque no el más estrecho— y sobre todo en idiomas con etiquetas largas, toda la barra seguía apretándose en una sola fila, así que los botones 🔔 y 🌙 podían quedar sobre el cuadro de búsqueda. Ahora los botones de acción (notificaciones, tema, Diagnóstico, Abrir Scan) siempre pasan a su propia segunda fila a lo ancho en el móvil, así el cuadro de búsqueda se ve completo y nada se solapa.

### Notas
- En el móvil los botones de acción de la barra pasan a una segunda fila a todo el ancho, eliminando la frágil franja de "fila casi llena" donde el diseño repartía el espacio negativo sobrante como solape. Un guard de Playwright reproduce ahora el detonante exacto —un idioma de etiquetas largas en la franja 565–640px— y comprueba que los controles de la barra nunca compartan píxeles. Conjunto: **2621**.



## [1.208.1] — 2026-08-16

**Corregido — en el móvil los botones de la barra superior ya no se solapan con la página.**

### Corregido
- La v1.208.0 pasaba los botones de la barra superior (Diagnóstico, Abrir Scan, notificaciones, tema) a una segunda fila en pantallas estrechas, pero la barra mantenía una altura fija, así que la fila envuelta se salía y quedaba sobre el título de la página. Ahora la barra **crece** para acoger sus filas y el contenido fluye debajo.

### Notas
- La `height` fija de la barra pasó a `min-height`, así crece con su contenido en cualquier ancho (el escritorio no cambia). Un guard de Playwright ahora también comprueba que la barra no se salga sobre la página. Conjunto: **2621**.



## [1.208.0] — 2026-08-16

**Corregido — la app ya cabe en la pantalla de un móvil: se acabó el desplazamiento lateral.**

### Corregido
- En pantallas estrechas toda la app se desplazaba de lado —la barra superior, las tablas, los artículos de ayuda y las pestañas de ajustes se salían por el borde derecho. Ahora cada página cabe en cualquier ancho: los botones de la barra superior pasan a una segunda fila, las tablas y bloques de código anchos se desplazan dentro de su propia caja, la ayuda apila su índice sobre el artículo, las filas de botones/pestañas se ajustan, y las rutas o URL largas se parten en lugar de estirar la página.

### Notas
- La causa era la clásica trampa **min-width: auto** de flex/grid más algún elemento ancho sin envolver; resuelto con `min-width: 0` en los ítems de grid, `overflow-wrap` en el markdown/títulos, una tabla de markdown desplazable y el apilado de la cuadrícula de ayuda en el punto móvil. Un guard de Playwright verifica **0 desbordamiento horizontal a 375 px** en las rutas principales. `tests/playwright-smoke.mjs`. Conjunto: **2621**.



## [1.207.2] — 2026-08-16

**Corregido — los planes de IA y los perfiles de orientación ya no se muestran como un volcado de código.**

### Corregido
- Algunos modelos envuelven toda su respuesta en una valla de código ```markdown … ```. Cuando pasaba, el **plan de desarrollo** y el **perfil de orientación** aparecían como un bloque monoespaciado en vez de un documento con encabezados y listas. Ahora se quita esa valla envolvente —solo cuando envuelve toda la respuesta y es explícitamente `markdown`/`md`, así que una respuesta real de `python`/`js`/``` sin lenguaje se deja intacta.

### Notas
- Resuelto una sola vez en el paso compartido de limpieza de LLM (`cleanLlmMarkdown`), así todas las rutas de IA se benefician, y los bloques de código internos sobreviven. `tests/llm-output.test.mjs` (+3). Conjunto: **2621**.



## [1.207.1] — 2026-08-16

**Corregido — la página de inicio ya no se desborda de lado en móviles pequeños.**

### Corregido
- En un móvil estrecho el hero —el titular, la línea de introducción y la terminal de instalación— podía quedar recortado por el borde derecho porque un comando de instalación largo y las columnas del diseño no se encogían a la pantalla. Ahora caben en cualquier ancho; el comando de instalación se desplaza dentro de su propia terminal.

### Notas
- También se reforzó una comprobación E2E inestable que podía fallar por un 404 transitorio de un recurso: ahora ignora el ruido de red benigno (favicon / conexión / recurso fallido) como las comprobaciones hermanas, sin dejar de detectar errores reales de script. Sin cambios en el comportamiento de la aplicación. Conjunto: **2618**.



## [1.207.0] — 2026-08-15

**Añadido — registra el resultado de una candidatura directamente desde el seguimiento.**

### Añadido
- Cada fila del seguimiento tiene una acción **Resultado**: elige qué pasó (rechazado, oferta recibida, contratado, oferta rechazada, sin respuesta, avanzó a entrevista), añade una nota opcional, **previsualiza** el estado resultante y regístralo. Registrar archiva los artefactos del CV y la carta enviados y sincroniza el seguimiento al estado canónico — una acción determinista en vez de editar el seguimiento a mano.

### Notas
- Nueva `POST /api/outcome` retransmite la CLI de resultados: `dryRun:true` es una vista previa de solo lectura (localiza la fila, informa del estado resultante, no escribe nada); una llamada real lo registra. Seguridad de escritura: el tipo de resultado se limita al conjunto conocido y todo campo de texto se rechaza si tiene caracteres de control antes del shell-out (argumentos como array, spawn — sin shell). `tests/outcome-route.test.mjs`. Conjunto: **2618**.



## [1.206.0] — 2026-08-15

**Documentación — la guía de ayuda integrada ahora cubre las cinco funciones más recientes, en los 17 idiomas.**

### Añadido
- La guía de ayuda integrada —y el asistente «Pregunta a la ayuda» que responde a partir de ella— ahora documenta cinco funciones recientes: **Doctor de configuración** (Ajustes — revisa tu CV y perfil en busca de huecos y datos de ejemplo olvidados), **Descubrir tableros ATS** (Portales — encuentra automáticamente el portal de empleo de una empresa), la comprobación **«¿sigue activa?»** (Seguimiento — si una oferta sigue abierta), la sugerencia **«¿reutilizar un CV anterior?»** (CV Studio — avisa cuando un CV ya adaptado encaja con un nuevo puesto) y el **Registro de habilidades** (Analítica — registra puntuaciones de autoevaluación). Cinco subsecciones nuevas, traducidas a los 17 idiomas.

### Notas
- La estructura de la guía crece a 31 H2 / 118 H3, con paridad garantizada en cada idioma. Documentación de referencia actualizada: `docs/architecture/API.md` documenta las cinco rutas de estas funciones, y los contadores de rutas/versión en `CLAUDE.md` y `docs/sdd/CONVENTIONS.md` están al día (36 módulos de ruta). Conjunto: **2610**.



## [1.205.0] — 2026-08-15

**Añadido — un Registro de habilidades para anotar resultados de pruebas/evaluaciones.**

### Añadido
- Un nuevo **Registro de habilidades** (Analítica → Registro de habilidades) te permite anotar una autoevaluación — empresa, plataforma, habilidad, puntuación % y una nota opcional — que se añade a `data/assessments.tsv`, con una lista de entradas anteriores (más recientes primero). Sin tokens, determinista; el formato lo gestiona la CLI del proyecto padre.

### Notas
- Nueva `GET /api/assessments` (relaya la lista JSON por defecto de `assessment-log.mjs`; tolerante `{available:false}`) + `POST /api/assessments` (escritura explícita: campos pasados como **args de array** a `assessment-log.mjs add`). Seguridad de escritura: se rechaza cualquier campo con caracteres de control (un TAB rompería una columna, un salto de línea inyectaría una fila) → 400 antes de escribir; puntuación/umbral limitados a 0–100; longitudes acotadas. `tests/assessments-route.test.mjs`. Conjunto: **2610**.


## [1.204.0] — 2026-08-15

**Añadido — un panel "Doctor de configuración" en Ajustes que detecta un CV/perfil incompleto o con datos de ejemplo.**

### Añadido
- **Ajustes → Doctor de configuración** ahora hace una comprobación sin tokens de tu `cv.md` y `config/profile.yml` y lista los **problemas bloqueantes** (archivos/campos faltantes) y **avisos** (datos de ejemplo residuales, métricas fijas) — para detectar una configuración incompleta antes de que debilite tus escaneos y adaptaciones. Solo lectura; se re-ejecuta con un clic.

### Notas
- Nueva ruta de solo lectura `GET /api/cv-sync-check` que relaya `cv-sync-check.mjs` del proyecto padre, que imprime texto + un código de salida (sin `--json`); la ruta parsea ligeramente sus líneas estables `ERROR:` / `WARN:` en `{ok, errors[], warnings[]}` — decide el banner, no el código de salida. Tolerante a fallos `{available:false}` en instalaciones autónomas. `tests/cv-sync-check-route.test.mjs`. Conjunto: **2602**.


## [1.203.0] — 2026-08-15

**Añadido — una pista "¿reutilizar un CV anterior?" en CV Studio.**

### Añadido
- Al abrir una oferta guardada en **CV Studio**, la app ahora la compara con tus otras ofertas guardadas (solapamiento de palabras determinista, **cero tokens**) y te dice si la más parecida es suficiente para **reutilizar** ese CV adaptado, reutilizarlo **con retoques** o **adaptar uno nuevo** — para no regenerar desde cero un puesto que ya trabajaste.

### Notas
- Nueva ruta de solo lectura `GET /api/jds/:name/reuse` que relaya `jd-similarity.mjs` del proyecto padre (solapamiento Jaccard + guarda de seniority; JSON `{decision, score, reason}`) una vez por oferta previa (fan-out limitado a 25, gana la mejor); tolerante a fallos `{available:false}` si falta el script o las ofertas previas. `tests/jd-similarity-reuse-route.test.mjs`. Conjunto: **2594**.


## [1.202.0] — 2026-08-15

**Añadido — descubre el tablero ATS de una empresa desde #/portals y empieza a seguirlo.**

### Añadido
- En **#/portals**, escribe el nombre de una empresa y la app sondea **Greenhouse, Ashby y Lever** por su tablero público — **cero LLM, sin navegador** — y muestra los tableros que existen y listan ≥1 empleo. Un clic añade el tablero elegido a las empresas que vigila tu escáner. El sondeo es de solo lectura; la escritura en `portals.yml` ocurre solo al pulsar **Añadir**.

### Notas
- Nuevo `server/lib/discover-ats.mjs` (sondeo de slug con host fijo y charset validado vía `safeGet` con DNS fijado, ≤12 sondeos/petición) + `POST /api/portals/discover` (solo lectura) y `POST /api/portals/track` (escritura explícita: `withFileLock` + empalme de texto + reverificación + renombrado atómico; solo hosts ATS conocidos, idempotente). Reutiliza el registro de adaptadores del escáner. i18n ×17. `tests/discover-ats-resolver.test.mjs` + `tests/discover-ats-route.test.mjs`. Conjunto: **2588**.


## [1.201.0] — 2026-08-15

**Corregido — un seguimiento con encabezados de columna localizados o variantes ya no se muestra en blanco.**

### Corregido
- Si tu `data/applications.md` usa encabezados no ingleses o variantes — `empresa` / `puesto` / `estado` / `fecha` / `enlace`, o `position` / `stage` / `link` — el seguimiento los leía con las claves equivocadas y mostraba **columnas Empresa / Puesto / Estado / Fecha / Enlace en blanco**. Ahora esos encabezados se pliegan a los nombres de campo canónicos y el seguimiento se muestra bien. Un seguimiento en inglés se procesa igual que antes.

### Notas
- Nuevo mapa `HEADER_ALIASES` y un plegado de normalización en `parseApplications` (`server/lib/parsers.mjs`); los encabezados desconocidos o ya canónicos pasan sin cambios. `tests/tracker-header-aliases.test.mjs`. Conjunto: **2563**.


## [1.200.0] — 2026-08-15

**Añadido — comprobación de un clic "¿sigue activa?" para empleos en ATS desde tu seguimiento.**

### Añadido
- En **#/tracker**, una candidatura cuya URL sea una publicación de Greenhouse / Lever / Ashby / Workday / SmartRecruiters muestra ahora un botón **"¿Sigue activa?"**. Un clic consulta el JSON público del propio ATS — **cero tokens, sin navegador** — y muestra **Activa / Expirada / Desconocida**, para detectar vacantes muertas sin abrir cada una. Conservador por diseño: solo un 404/410 definitivo se lee como *Expirada*; lo ambiguo queda *Desconocida* (nunca una falsa *Expirada*).

### Notas
- Nuevos `server/lib/liveness-core.mjs` + `liveness-api.mjs` y una ruta de solo lectura `GET /api/liveness?url=` (sin escrituras, sin LLM). Segura ante SSRF: la URL pasa por `isValidJobUrl` y luego la API del ATS se alcanza solo mediante `safeGet` (DNS fijado) con host fijo y segmentos de ruta validados. `tests/liveness-core.test.mjs` + `tests/liveness-route.test.mjs`. Conjunto: **2557**.


## [1.199.0] — 2026-08-15

**Corregido — las tablas anchas ahora se desplazan lateralmente en vez de cortarse.**

### Corregido
- En la página **Scan** (y en el resto de tablas — Seguimiento, Estadísticas, Uso, Panel) una tabla más ancha que la ventana quedaba **recortada sin barra de desplazamiento**, dejando inaccesibles las últimas columnas. Ahora las tablas anchas muestran una **barra de desplazamiento horizontal** cuando hace falta, así toda columna sigue siendo accesible en cualquier ancho.

### Notas
- `.table-wrap` en `public/css/components.css` pasó de `overflow: hidden` a `overflow-x: auto` (replica el contenedor `.reports-scroll`); se conserva el borde redondeado. `tests/table-wrap-scroll.test.mjs`. Conjunto: **2540**.


## [1.198.0] — 2026-08-15

**Añadido — los reintentos de escaneo ahora usan retroceso exponencial, jitter y respetan el `Retry-After` de un limitador de tasa.**

### Añadido
- Cuando un tablero de empleo limita la tasa o falla brevemente (HTTP 429 / 5xx) durante un escaneo, el reintento ahora espera con **retroceso exponencial + jitter** en lugar de un retardo corto fijo — así un tablero ocupado no recibe golpes al mismo ritmo y los reintentos concurrentes no vuelven a colisionar al unísono. Un `Retry-After` del tablero se **respeta** (pero acotado, para que un `Retry-After: 86400` hostil no bloquee todo el escaneo). Los errores permanentes (404, redirecciones rechazadas) siguen fallando de inmediato — sin cambios.

### Notas
- Nuevos `parseRetryAfterMs()` y el puro `computeRetryDelayMs()` en `server/lib/http-json.mjs`; `fetchJson` ahora captura `.retryAfter` en una respuesta no-ok y `fetchJsonWithRetry` acepta un `maxDelayMs` opcional (por defecto 8000). `tests/http-json.test.mjs` (+9). Conjunto: **2536**.


## [1.197.0] — 2026-08-14

**Añadido — sigue un tablero de empleo de un fondo Getro solo con su `careers_url`; el id de la colección se resuelve solo.**

### Añadido
- Un tablero Getro seguido (b2venture, Earlybird, Point Nine, …) ya no necesita un `getro_collection` numérico buscado a mano. Dale el propio `careers_url` del tablero y el id **se resuelve solo** desde esa página en el primer escaneo — un único GET seguro contra SSRF lee el `network.id` numérico directamente de los datos incrustados de la página. Un `getro_collection` explícito sigue teniendo prioridad y evita la descarga por completo.

### Notas
- Nuevos `httpsCareersUrl()`, `extractCollectionId()` y el asíncrono `resolveCollectionId()` en `server/lib/sources/getro.mjs`; la página del tablero se descarga a través de `safeGet` (DNS fijado, tamaño acotado), y el id resuelto sigue anclado al host `api.getro.com` por `assertGetroUrl`. El adaptador ahora coincide con una entrada `provider: getro` que lleva un `careers_url` https aunque no tenga id. `tests/sources-getro.test.mjs` (+8). Conjunto: **2527**.


## [1.196.0] — 2026-08-14

**Corregido (seguridad) — el adaptador de Workday valida un endpoint `api` por su hostname, no por una subcadena.**

### Corregido
- Un valor `api:` de Workday en `portals.yml` ahora se acepta solo cuando su **hostname** es `myworkdayjobs.com` (o un subdominio `.myworkdayjobs.com`). La comprobación anterior era una coincidencia de subcadena, así que cualquier URL que solo contuviera la cadena — p. ej. `https://example.com/?x=myworkdayjobs.com` — pasaba y se habría usado como endpoint. Los endpoints reales de Workday no se ven afectados. (Reportado por CodeQL, #443.)

### Notas
- Nuevo `isWorkdayApi()` analiza la URL y comprueba el host en `server/lib/portals/adapters/workday.mjs`. `tests/workday-adapter-endpoint.test.mjs` (+1). Suite: **2522**.


## [1.195.0] — 2026-08-14

**Rendimiento (escáner) — la detección de reposts sigue siendo rápida en historiales de escaneo grandes.**

### Rendimiento
- La detección de publicaciones duplicadas ya no degrada a O(N²) en un `scan-history.tsv` grande. El agrupamiento de títulos por empresa era un bucle anidado que pagaba un `roleFuzzyMatch` completo en cada par; ahora es un índice invertido — agrupa filas por título exacto en una pasada, luego hace coincidencia difusa solo sobre buckets DISTINTOS que comparten un token discriminante (no base). **La salida es idéntica** — los mismos clústeres de repost — probado con un test diferencial contra el algoritmo anterior en 200+ historiales aleatorios.

### Notas
- `groupRowsByTitle` en `server/lib/detect-reposts.mjs` (exportado para el test diferencial). `tests/detect-reposts-grouping.test.mjs` (+2). Suite: **2521**.


## [1.194.0] — 2026-08-14

**Corregido (escáner) — las páginas de empleo de Workday con una URL de un solo segmento ahora se escanean correctamente.**

### Corregido
- El adaptador de Workday ahora analiza las URLs de empleo cuyo path es un solo segmento — p. ej. `https://parsons.wd5.myworkdayjobs.com/Search`, `.../KBR_Careers`, `.../Careers`. Antes, el sitio caía a `External`, así que el adaptador golpeaba el endpoint CXS equivocado y una prueba podía parecer sana sin devolver nada. Ahora toma el primer segmento no vacío del path como sitio (descartando un prefijo de idioma como `en-US`); el caso documentado `/en-US/External` no cambia. (Reportado en #255.)

### Notas
- Análisis estructural del path en `server/lib/portals/adapters/workday.mjs`. `tests/workday-adapter-endpoint.test.mjs` (+7). Suite: **2519**.


## [1.193.0] — 2026-08-14

**Añadido (estadísticas) — una pestaña "Silencio tras la entrevista" que muestra entrevistas que merecen un recordatorio.**

### Añadido
- Una pestaña **Silencio tras la entrevista** en `#/stats`: entrevistas que quedaron en silencio más allá de una ventana de cortesía (30 días por defecto), uniendo tus entrevistas activas y tu tracker — con cuánto lleva cada una en silencio, la fecha de la última entrevista y el motivo. Una lista suave de recordatorio/cierre; solo sugerencias, nunca afirma un rechazo. Sin tokens.

### Notas
- Nueva ruta `GET /api/stats/rejection-latency` (fail-soft `{available:false}`). `tests/stats-rejection-latency-route.test.mjs` (+2). +10 claves i18n ×17; help-hint de `#/stats` de 7→8 pestañas. Suite: **2510**.


## [1.192.0] — 2026-08-14

**Añadido (cv-studio) — un control "Verifica los datos de tu CV" que caza números que nunca tuviste.**

### Añadido
- Una tarjeta **Verifica los datos de tu CV** en `#/cv-studio`: pega un CV o carta adaptados y comprueba cada métrica y dato afirmado contra tu CV, perfil y two-pager reales. Obtienes un veredicto **pass / warn / block** más las métricas inventadas, los datos sin respaldo y las frases prohibidas / de advertencia exactas. Sin LLM; no se escribe nada.

### Notas
- Nueva ruta `POST /api/cv-studio/verify-facts`: escribe el texto en un archivo temporal desechable y ejecuta `verify-cv-facts.mjs`, confiando en el veredicto JSON aunque el script salga con 1 en un block. `tests/cv-studio-verify-facts-route.test.mjs` (+4). +15 claves i18n ×17. Suite: **2508**.


## [1.191.0] — 2026-08-14

**Añadido (estadísticas) — una pestaña "Qué aprender a continuación" que ordena las habilidades a aprender primero.**

### Añadido
- Una pestaña **Qué aprender a continuación** en `#/stats`: un resumen de todo el tracker — las habilidades que más a menudo hundieron una baja compatibilidad, ponderadas y por niveles **Critical / High / Medium** — más las que ya cubre tu CV/perfil. Solo lectura, solo sugerencias; sin tokens.

### Notas
- Nueva ruta `GET /api/stats/upskill` (con campo `{ error }` si hay pocos datos; fail-soft `{available:false}`). `tests/stats-upskill-route.test.mjs` (+3). +15 claves i18n ×17. Suite: **2504**.


## [1.190.0] — 2026-08-14

**Añadido (tracker) — un panel "Historial de empresa" que te dice qué empresas realmente te responden.**

### Añadido
- Una tarjeta **Historial de empresa** en `#/tracker`: elige una empresa y obtén evidencia de solo lectura — cómo de receptiva ha sido contigo (**en silencio contigo** / **mixto** / **respondió antes**) y si el mismo puesto se **republica** — combinando tu tracker, seguimientos e historial de escaneo. Sin tokens; nunca se llama al escáner del proyecto.

### Notas
- Nueva ruta `GET /api/stats/company-history[?company=]` (fail-soft `{available:false}`). `tests/stats-company-history-route.test.mjs` (+3). +18 claves i18n ×17. Suite: **2501**.


## [1.189.0] — 2026-08-14

**Corregido (escáner) — los niveles de antigüedad en números romanos ahora cuentan también en títulos no latinos.**

### Corregido
- El clasificador de niveles detrás de `skip_tiers` ahora lee un sufijo de nivel en números romanos (I / II / III / IV / V) tras la palabra del puesto en **cualquier alfabeto** — "Инженер III", "エンジニア I", "Ingénieur IV" — no solo tras palabras ASCII. Antes, un número de nivel tras una palabra no latina se ignoraba y la oferta caía a **mid**, así que `skip_tiers: [senior]` o `[entry]` no las filtraba.

### Notas
- Lookbehind independiente del alfabeto en `server/lib/classify-tier.mjs`; eliminado un matcher `Sr.` duplicado muerto. `tests/classify-tier.test.mjs` (+1). Suite: **2498**.


## [1.188.0] — 2026-08-14

**Corregido (UI) — los botones de acción principales ya no quedan pegados al subtítulo de la página.**

### Corregido
- La fila de acción / control principal en **Resumen semanal de entrevistas**, **Empresas financiadas**, **Portales**, **Plan de carrera** y **Orientación profesional** ahora tiene un margen superior adecuado, así el botón respira bajo el subtítulo en lugar de pegarse a él.

### Notas
- Guardia de regresión `tests/lead-row-top-margin.test.mjs` (+5). Suite: **2497**.

## [1.187.0] — 2026-08-14

**Corregido (escáner) — la opción `skip_tiers` vuelve a funcionar: se descartan las publicaciones que pediste omitir por antigüedad.**

### Corregido
- Una lista `skip_tiers:` en `portals.yml` (p. ej. `skip_tiers: [intern, entry]`) ahora se respeta en el escaneo. El título de cada publicación se clasifica en un nivel de antigüedad (intern / entry / mid / senior) y se descarta si su nivel está en tu lista. Antes el escaneo aplicaba los filtros de título / ubicación / contenido / confianza pero sin filtro de nivel, así que `skip_tiers` se ignoraba en silencio. Los títulos sin palabra de nivel caen en **mid** (así `skip_tiers: [mid]` también descarta la mayoría de publicaciones normales), y el clasificador lee la palabra de nivel MÁS A LA IZQUIERDA.

### Notas
- Nuevo `server/lib/classify-tier.mjs` puro (`classifyTier` + `buildTierFilter`), conectado a las cadenas de filtros de los escáneres EN y RU. `tests/classify-tier.test.mjs` (+7). Suite: **2492**.

## [1.186.0] — 2026-08-14

**Añadido (CV Studio) — un panel "Brecha de habilidades": cuáles de las habilidades requeridas de un empleo nombra tu CV, insinúa o le faltan.**

### Añadido
- Un nuevo panel **Brecha de habilidades** en **CV Studio**. Elige una descripción de empleo guardada y clasifica cada habilidad requerida en **nombrada en tu CV**, **insinuada en tu CV** o **faltante** — comparación de palabras sin IA, sin escribir nada. Aparece una nota de baja confianza cuando la oferta no tenía una sección clara de requisitos.

### Notas
- Nuevo `GET /api/jds/:name/skill-gap` (el nombre de la oferta se sanea y se confirma bajo `jds/` antes de ser un argumento; degradación suave a `{available:false}` sin el script). +13 claves i18n ×17. Pruebas: `tests/jds-skill-gap-route.test.mjs` (+4, incl. rechazo de path-traversal). Suite: **2485**.

## [1.185.0] — 2026-08-14

**Añadido (estadísticas) — una pestaña "Embudo y velocidad": cómo se compara tu embudo con el mercado y con qué rapidez avanzas entre etapas.**

### Añadido
- Una nueva pestaña **Embudo y velocidad** en **Estadísticas** muestra tus tasas de **respuesta** e **entrevista** junto a rangos de referencia del mercado (con las advertencias de muestra pequeña y sesgo de selección), una **lista de espera** de postulaciones en curso pasadas la ventana típica de primera respuesta, y **días medianos por etapa** (Postulado → Respondido → Entrevista → Oferta), con las filas lentas censuradas por la derecha para que no sesguen las medianas. Solo lectura y sin tokens; lee solo tu propio seguimiento.

### Notas
- Nuevo `GET /api/stats/funnel` (degradación suave a `{available:false}` sin el script). +18 claves i18n ×17. Pruebas: `tests/stats-funnel-route.test.mjs` (+2). Suite: **2481**.

## [1.184.0] — 2026-08-14

**Corregido (UI) — los mosaicos de acción rápida del Panel ahora se alinean en una cuadrícula pareja.**

### Corregido
- En el Panel (Centro de mando), un grupo de 3 mosaicos se veía más ancho que uno de 4, dejando las secciones con un borde derecho irregular. Ahora cada grupo usa columnas de igual ancho (4 en pantalla amplia, bajando a 3 / 2 / 1 al estrecharse la ventana), así todos los mosaicos son del mismo tamaño y sus bordes derechos se alinean.

### Notas
- Solo CSS (`.qa-grid`: `repeat(N, minmax(0,1fr))` fijo en vez de `auto-fill`). Protegido por `tests/dashboard-grid-align.test.mjs` (+2). Suite: **2479**.

## [1.183.0] — 2026-08-14

**Añadido (escáner) — detección de duplicados más inteligente: el mismo empleo re-publicado con un enlace de seguimiento ya no aparece dos veces.**

### Añadido
- El escáner ahora reconoce un puesto por una **clave de URL canónica**, así que el mismo empleo re-publicado con un parámetro de seguimiento (`?utm_…`, `gclid`, …), por `http` vs `https`, o con una barra final / `#fragmento` se trata como el único puesto que es — sin fila duplicada en tus resultados o pipeline, y sin evaluación desperdiciada en un empleo ya visto. Los puestos realmente distintos (un id funcional conservado como `gh_jid`) siguen contando por separado.

### Notas
- Nuevo `server/lib/url-key.mjs`, conectado al dedup de ambos escáneres y al escritor de pipeline. Sub-normaliza a propósito: nunca fusiona dos puestos distintos. Pruebas: `tests/url-key.test.mjs` (+5), `tests/parsers.test.mjs` (+1). Suite: **2477** (+6).

## [1.182.0] — 2026-08-14

**Corregido (escáner) — los rangos salariales ahora se leen igual en todos los idiomas.**

### Corregido
- Las cifras de salario en las filas de escaneo y seguimiento usan los símbolos neutrales **≥** y **≤** (p. ej. `≥ 120000 EUR`, `≤ 90000`) en lugar de las palabras inglesas "from" / "up to", que se filtraban sin traducir a interfaces no inglesas. Se aplica a cada tablero con rango de un solo lado (Getro, Remotli, Manfred, Agentic Jobs, JustJoin, Jobicy); los rangos de dos lados (`100000–150000 USD`) ya eran neutrales.

### Notas
- Solo visualización — el filtro de salario del cliente analiza los números sin importar el prefijo, así que el filtrado no cambia. Suite: **2471**.

## [1.181.0] — 2026-08-14

**Añadido (escáner) — los tableros de Getro ahora muestran salario, todas las ubicaciones y puestos remotos.**

### Añadido
- El escáner de **Getro** (tableros de redes de talento de fondos) ahora muestra una cifra de **salario** en cada puesto (rango anual + moneda), lista **todas** las ubicaciones en lugar de solo la primera y etiqueta los puestos **remotos**. Un puesto de Getro en tu escaneo y seguimiento ahora tiene el mismo detalle de salario + ubicación que los demás tableros.

### Notas
- Solo escáner; sin nueva dependencia, sin cambios de ruta / CSP / SSRF. Pruebas: `tests/sources-getro.test.mjs` (+5). Suite: **2470** (+5).

## [1.180.0] — 2026-08-14

**Corregido (MEDIO, informes) — la lista `#/reports` ahora es una tabla y se recupera una puntuación real que un marcador de posición de Machine Summary ocultaba.**

### Corregido
- **La lista `#/reports` es una tabla (Informe · Fecha · Legitimidad · Puntuación), no una cuadrícula de 4 tarjetas.** Un chip largo de "Puntuación no detectada" reducía la columna del título casi a cero, y el `overflow-wrap: anywhere` del título de la tarjeta rompía el nombre del informe carácter por carácter. Ahora cada campo tiene su propia columna, la celda del nombre se ajusta por palabras y la tabla se desplaza horizontalmente en pantallas estrechas (nuevo contenedor `.reports-scroll`). Nueva clave i18n `rep.colReport` ×17.
- **Una puntuación real en el cuerpo (`**Итоговый балл:** 1.8 / 5`) ya no queda oculta por un marcador de posición de Machine Summary (`score: —`).** Cuando el bloque `## Machine Summary` traía una puntuación no numérica o fuera de rango, ocupaba el hueco de la puntuación analizada y bloqueaba el respaldo de forma-valor en negrita, por lo que el informe mostraba "Puntuación no detectada" pese a un `X / 5` real en el cuerpo. `parseReportHeader` ahora recupera la forma-valor del cuerpo cuando no sobrevive ningún número utilizable (paso 4.5).

### Notas
- Solo cliente + analizador; sin cambios de ruta / CSP / SSRF / escritura al padre. Pruebas: `tests/reports-table.test.mjs` (+5), `tests/report-header-locale.test.mjs` (+2). Suite: **2465** (+7).

## [1.179.0] — 2026-08-13

**Cambiado (LOW, escáner) — se consolidaron 20 decodificadores de entidades HTML duplicados en el módulo compartido (seguimiento de paridad, cierra el worklist).**

### Cambiado
- 20 fuentes de escaneo tenían cada una su propio `decodeEntities`/`decodeXmlEntities` (+ un helper `fromCodePoint`) — copias que habían derivado (tres podían lanzar `RangeError`, corregido en v1.172.0; otras admitían NUL/C0 o interpretaban mal `&#1a2;`). Ahora todas pasan por el único `server/lib/html-entities.mjs` (decodificador seguro según XML 1.0 Char), eliminando ~237 líneas de duplicación. Las 8 fuentes tipo RSS ganaron la decodificación de `&nbsp;` (antes solo manejaban 5 entidades); se preserva la doble decodificación deliberada de cryptocurrencyjobs mediante un alias. `hh` mantiene su decodificador (maneja `&mdash;`/`&ndash;`, fuera de las 6 compartidas). Una nueva prueba de guardia falla si alguna fuente vuelve a crear un decodificador local.

### Notas
- Refactor que preserva el comportamiento; sin cambios de ruta / CSP / SSRF / escritura al padre. Pruebas: `tests/decoder-consolidation.test.mjs` (+2). Suite: **2458** (+2).

## [1.178.0] — 2026-08-13

**Corregido (LOW, paridad con el padre) — se actualizaron dos constantes obsoletas para igualar al padre (PARENT-SYNC GAP #4 + #5).**

### Corregido
- **User-Agent del navegador (GAP #4)** — `BROWSER_LIKE_USER_AGENT` (que envían workable/workday/oraclecloud/a16z/eightfold para pasar filtros WAF/bot) subió de Chrome 131 a **151**, igualando el `user-agent.mjs` del padre; una versión vieja es más propensa a ser bloqueada. Protegido por una prueba `Chrome major ≥ 151`.
- **FALLBACK de estados del tracker (GAP #5)** — el `FALLBACK` de último recurso en `states.mjs` (usado solo cuando el `templates/states.yml` en vivo no es legible — clon nuevo / raíz aislada de CI) ganó los alias de estado en turco del padre (#2615): değerlendirildi, başvuruldu, yanıt verildi, mülakat, teklif, reddedildi, iptal edildi, uygun değil, kabul edildi/işe alındı. En producción el archivo en vivo ya los proveía.

### Notas
- Solo dos constantes; sin cambios de ruta / CSP / SSRF / escritura al padre. Pruebas: `tests/http-json.test.mjs` (+1) + `tests/states.test.mjs` (+1). Suite: **2456** (+2).

## [1.177.0] — 2026-08-13

**Corregido (MEDIUM, escáner) — csod (Cornerstone) devolvía 0 empleos en inquilinos que protegen la API de búsqueda con cookies de sesión (parent #2769, PARENT-SYNC GAP #1).**

### Corregido
- Algunos inquilinos de Cornerstone fijan cookies de sesión en la página de inicio del sitio de carreras y responden `401 CSOD Unauthorized` en la API de búsqueda salvo que esas cookies vuelvan junto al token portador anónimo. `sources/csod.mjs` ahora lee el bootstrap con un nuevo helper `fetchResponse`, arma una cabecera `Cookie` con sus valores `Set-Cookie` (`cookieHeaderFrom` — solo nombre=valor, semántica de jar) y la reenvía en el POST de búsqueda. Solo mismo origen (host fijado + `redirect:'error'`), así las cookies de sesión nunca llegan a un tercero; un inquilino sin cookies se comporta igual que antes.

### Notas
- Nuevo `server/lib/http-json.mjs::fetchResponse` (aditivo; fuentes existentes sin afectar). Sin cambios de ruta / CSP / SSRF / escritura al padre. Pruebas: `tests/sources-parity-v1118a.test.mjs` (+1). Suite: **2454** (+1).

## [1.176.0] — 2026-08-13

**Corregido (MEDIUM, informes) — una puntuación bajo una etiqueta en negrita que la tabla RU no lista seguía mostrando "Score not detected" (FIND-5).**

### Corregido
- Dos informes RU escribían la puntuación como `**Итоговый балл:** 1.8 / 5` / `**Скор:** 1.8 / 5` — etiquetas en negrita que `REPORT_LABELS.ru` no enumera (solo conoce "Оценка"/"Балл"), así que la puntuación quedaba sin analizar. En vez de ampliar la lista de sinónimos, `parseReportHeader` ahora recurre a la **forma del valor**: una fracción sobre la rúbrica /5 bajo CUALQUIER etiqueta en negrita. Es independiente del idioma, inmune a un encabezado (sin `**`, sin valor `/5`) y rechaza una fecha como `5/5/2026` (lookahead negativo en el denominador).

### Notas
- Solo el analizador del servidor; sin cambios de ruta / CSP / SSRF / escritura al padre. Pruebas: `tests/report-header-locale.test.mjs` (+2). Suite: **2453** (+2).

## [1.175.0] — 2026-08-13

**Corregido (LOW, endurecimiento) — una guardia de regresión para la descripción SEO de FIND-3 + un strip de legitimidad a prueba de nulos (seguimiento de la AI-review).**

### Corregido
- **Guardia de paridad de la descripción SEO** — el arreglo de v1.174.0 que cambió un "~55" fijo en el `meta.desc` de cada idioma por un marcador `{adapters}` derivado del registro no tenía prueba, así que podía regresar en silencio en la próxima edición de un idioma. El nuevo `tests/site-meta-desc-parity.test.mjs` (aislado de CI) falla si alguno de los 17 `site/src/i18n/*.json` pierde el marcador o vuelve a fijar un recuento, o si `Landing.astro` deja de interpolarlo en las tres metadescripciones.
- **Strip de legitimidad a prueba de nulos** — `stripEmphasis` devuelve `''` para una entrada nula en lugar de la cadena "undefined" (los campos se inicializan como cadena, así que es defensa en profundidad).

### Notas
- Prueba + una guarda de una línea en el analizador; sin cambios de ruta / CSP / SSRF / escritura al padre. Pruebas: `tests/site-meta-desc-parity.test.mjs` (+3). Suite: **2451** (+3).

## [1.174.0] — 2026-08-13

**Corregido (HIGH, informes) — los informes localizados mostraban "Score not detected"; la descripción SEO estaba desactualizada.**

### Corregido
- **Análisis de puntuación (FIND-1)** — un informe no inglés cuyo H1 contiene la palabra de la etiqueta de puntuación (`# Оценка вакансии: <título>`) ya no confunde ese título con la puntuación. `parseReportHeader` ahora se ancla en la etiqueta **en negrita** localizada (`**Оценка:** 1.5 / 5`), omite las líneas de encabezado y exige la etiqueta junto a sus dos puntos — así los informes RU que decían "Score not detected" muestran su puntuación real.
- **Chip de legitimidad (FIND-2)** — se elimina el énfasis Markdown del valor, de modo que el chip muestra "High Confidence" en vez de "** High Confidence".
- **Desbordamiento de puntuación** — una línea de puntuación con texto de estado extra ("1.8, Status: Evaluated, …") se compacta a solo la puntuación; `.score-pill` gana un tope de no-ajuste/desbordamiento y la columna del título puede encogerse, así un chip de color nunca se sale de la tarjeta.
- **Descripción SEO (FIND-3)** — las descripciones meta / OG / Twitter de cvstart.org (los 17 idiomas) fijaban "Scan ~55 job boards" mientras el cuerpo contaba el registro real ("~75"). Ahora la descripción interpola el recuento del registro, así no vuelve a desviarse.

### Notas
- Analizador del servidor + render/CSS del cliente + i18n del sitio; sin cambios de ruta / CSP / SSRF / escritura al padre. Pruebas: `tests/report-header-locale.test.mjs` (+4). Suite: **2448** (+4).

## [1.173.0] — 2026-08-13

**Añadido (LOW, configuración) — Hermes se suma al roster de CLIs de IA detectadas (paridad con career-ops).**

### Añadido
- La pestaña `#/config` → "Herramientas CLI de IA" ahora detecta **Hermes** (Nous Research), el nuevo entorno de agente compatible del proyecto padre (binario `hermes`). `server/lib/routes/cli-detect.mjs` amplía su lista fija de 10 a 11 herramientas; la detección sigue siendo un escaneo de PATH de solo lectura (nunca se ejecuta ningún binario).

### Notas
- Sin cambios en i18n / rutas / CSP / SSRF / escritura al padre; el roster es una lista fija, nunca entrada. Suite: **2444** (el canario de cli-detect se actualizó de 10 a 11).

## [1.172.0] — 2026-08-13

**Corregido (MEDIUM, escáner) — una entidad HTML mal formada podía bloquear una fuente de escaneo (paridad con career-ops #2150).**

### Corregido
- Las fuentes `oraclecloud`, `gem` y `dassault` decodificaban entidades HTML numéricas con una comprobación `Number.isFinite` insuficiente antes de `String.fromCodePoint` — una referencia por encima de `0x10FFFF` (p. ej. `&#99999999;` en un feed mal formado o malicioso) lanzaba un `RangeError` no capturado y abortaba todo el análisis de esa fuente. Un módulo compartido `server/lib/html-entities.mjs` (espejo del `_html-entities.mjs` del proyecto padre) ahora restringe las referencias numéricas al conjunto Char de XML 1.0 §2.2, de modo que `String.fromCodePoint` nunca puede lanzar, y distingue hexadecimal de decimal por separado para que `&#1a2;` ya no se interprete mal. Las tres fuentes lo importan.

### Notas
- Sin cambios para feeds válidos; sin cambios en JS / i18n / rutas / CSP / SSRF / escritura al padre. La consolidación de las ~20 copias restantes del decodificador se rastrea en `qa/PARENT-SYNC-WORKLIST-v1.26.0.md`.
- Pruebas: `tests/html-entities.test.mjs` (+7). Suite: **2444** (+7).

## [1.171.0] — 2026-08-13

**Cambiado (BAJA, sistema de diseño) — tokens de escala tipográfica + capas z-index (D-4, primer paso).** Los tamaños y el apilamiento eran literales por componente.

### Cambiado
- **Capas z-index** — se añadieron tokens `--z-*` (`--z-topbar` … `--z-skiplink`) y **se migró cada literal z-index** a ellos. Los valores se conservan, el apilamiento es idéntico; un nuevo canario prohíbe nuevos números mágicos.
- **Escala tipográfica** — rampa `--font-size-*` (`xs 11` … `2xl 28`, base = Inter 15px); se migraron los tamaños centrales (sin cambio visual). Los valores fuera de la rampa migran de forma incremental (`docs/UX-ROADMAP.md`).

### Notas
- Solo token CSS; sin cambios de comportamiento/JS/i18n/ruta/CSP/SSRF/escritura. Sin cambios de píxeles. `tests/design-tokens-scale.test.mjs` (+3). Conjunto: **2437** (+3).

## [1.170.0] — 2026-08-13

**Añadido (BAJA) — indicaciones de ETA honestas en generaciones IA largas (P4-ETA).** Las generaciones pesadas (plan de carrera ~40 s, orientación / mercado / networking ~30 s, two-pager ~20 s) mostraban solo "Generando…" sin indicar la duración.

### Añadido
- Cada botón de generación larga muestra ahora una pista **`⏱ ~Ns`** al lado, como la ETA de `#/auto`. Estilo `.eta-hint` compartido + dos claves genéricas (`common.eta` `~{n}s`, `common.etaTitle`).

### Notas
- Solo cliente; sin cambios de ruta/CSP/SSRF/escritura. +2 claves i18n ×17 (snapshot 1219 → 1221). `tests/generation-eta-hint.test.mjs` (+2). Conjunto: **2434** (+2).

## [1.169.0] — 2026-08-13

**Añadido (BAJA) — vista previa de PDF en línea (D-5).** `GET /api/output/pdfs/:name` forzaba `Content-Disposition: attachment`, así que incluso el botón "Abrir" de `#/cv` descargaba en vez de mostrar.

### Añadido
- **`?inline=1`** sirve el MISMO archivo saneado con `Content-Disposition: inline`, para una **👁 Vista previa** en una pestaña nueva; el valor por defecto sigue siendo descarga. Sin nueva ruta; se aplican los mismos guardas de nombre.
- El primer botón de la lista de PDFs en `#/cv` es ahora **👁 Vista previa** junto a **⬇ Descargar**. `cv.openPdf` cambiado a "Vista previa" ×17.

### Notas
- Sin cambios de CSP/SSRF — mismo `sanitizePathName`. Una clave i18n reformulada ×17 (snapshot 1219). `tests/output-pdfs.test.mjs` (+3). Conjunto: **2432** (+3).

## [1.168.0] — 2026-08-13

**Corregido (BAJA, a11y) — las filas de casilla cumplen ahora el mínimo de 24×24 de WCAG 2.5.8 (D-2).** Las etiquetas de casilla/radio en `#/scan`, `#/config`, `#/evaluate` y `#/cv-studio` estaban en una banda de ~22 px.

### Corregido
- Una regla acotada `label:has(> input[type="checkbox"/"radio"]) { min-height: 24px }` garantiza una banda ≥24 px. Solo `min-height` — las etiquetas ya son flex, no se desplaza nada; `.apply-checklist` (32 px) ya cumplía.

### Notas
- Solo CSS; sin cambios de comportamiento/JS/i18n/ruta/CSP/SSRF/escritura. `tests/checkbox-target-size.test.mjs` (+1). Conjunto: **2429** (+1).

## [1.167.0] — 2026-08-13

**Corregido (BAJA, sistema de diseño) — las superficies elevadas ahora se separan de las líneas divisorias (D-3).** Los tokens `--panel-2` / `--surface-elev1` se resolvían como `--slate`, igual que las líneas `--line` / `--border`, sin separación visual.

### Corregido
- Un token temático dedicado **`--elev`** respalda ahora las superficies elevadas (`#eef1f6` claro / `#1e232e` oscuro, distinto de `--slate`); las líneas siguen en `--slate`. Los hallazgos restantes (D-2, D-4, D-5, P4-ETA) quedan como backlog en `docs/UX-ROADMAP.md`.

### Notas
- Solo token CSS; sin cambios de comportamiento/JS/i18n/ruta/CSP/SSRF/escritura. `tests/elevation-token.test.mjs` (+2). Conjunto: **2428** (+2).

## [1.166.0] — 2026-08-13

**Corregido (BAJA) — la terminología de la rúbrica ahora refleja los docs canónicos.** career-ops.org/docs describe "cinco dimensiones más una puntuación global holística", pero el web-ui, cvstart.org y el wiki decían "rúbrica de seis dimensiones" (5 + 1 = 6, pero el vocabulario no coincidía).

### Corregido
- Se adoptó la redacción de los docs — **"cinco dimensiones más una puntuación global holística"** — en README ×17, el sitio cvstart.org ×17, la guía de ayuda ×17, `docs/career-ops-canonical.md` y el wiki (Home ×17 + Features).

### Notas
- Solo docs/marketing; sin cambios de código/clave i18n/ruta/CSP/SSRF/escritura. `tests/rubric-terminology.test.mjs` (+2). Conjunto: **2426** (+2).

## [1.165.0] — 2026-08-13

**Corregido (BAJA) — el término "Two-pager" ahora es coherente en cada idioma.** En árabe la barra lateral mostraba el latino "Two-pager" mientras el `<h1>` estaba localizado — la única cadena latina en una navegación RTL por lo demás reflejada.

### Corregido
- **Decisión aplicada:** por idioma, `nav.twoPager` y `twoPager.title` coinciden en el término (ambos en latín o ambos localizados). Solo el árabe estaba dividido; su etiqueta de navegación ahora está localizada ("الصفحتان"). Un nuevo canario falla si algún idioma vuelve a dividirlos.

### Notas
- Solo texto; sin cambios de ruta/CSP/SSRF/escritura. Un valor i18n cambiado (ar); sin nuevas claves (snapshot 1219). `tests/two-pager-term-consistency.test.mjs` (+2). Conjunto: **2424** (+2).

## [1.164.0] — 2026-08-13

**Corregido (BAJA) — el marcador de posición de la búsqueda ya no se desborda en ningún idioma.** "Find a company, role or URL…" se recortaba (nowrap) al encoger la barra; la mitad "…or URL" nunca se veía.

### Corregido
- `top.search` (×17) ahora es el corto **"Buscar o pegar una URL"** (≤24 caracteres en cada idioma), cabe incluso en una barra estrecha y mantiene la referencia a URL. El fallback en `index.html` coincide; el `aria-label` conserva el detalle completo.

### Notas
- Solo texto; sin cambios de ruta/CSP/SSRF/escritura. Una clave i18n reformulada ×17 (sin nuevas; snapshot 1219). `tests/search-placeholder-fit.test.mjs` (+2). Conjunto: **2422** (+2).

## [1.163.0] — 2026-08-13

**Corregido (BAJA) — el asistente "Pregunta a los docs" ya cubre exportar un informe a PDF.** Antes respondía que la guía no lo cubría, pese a existir el control 📄 Generate PDF en `#/reports/:slug`.

### Corregido
- Se añadió un H3 **"Exportar un informe a PDF"** en §10 Informes en los **17 paquetes de ayuda** (dónde está el botón, que el archivo va a `output/*.pdf`, requiere Playwright, revisar antes de enviar). La recuperación del asistente ahora muestra la sección Informes.

### Notas
- Solo docs/ayuda; sin cambios de código/ruta/CSP/SSRF/escritura. Umbral de ayuda **112 → 113 H3** (31 H2 sin cambios). `tests/help-reports-pdf-section.test.mjs` (+2). Conjunto: **2420** (+2).

## [1.162.0] — 2026-08-13

**Corregido (MEDIA) — el "?" de ayuda ahora es un objetivo de ≥24×24 (WCAG 2.5.8).** `.help-hint` medía 18×18 px con `padding:0`, por debajo del mínimo, en cada encabezado.

### Corregido
- La caja de `.help-hint` ahora es **24×24** (el objetivo medible) mientras el **anillo visible sigue en 18px** mediante un `::before` centrado — el glifo y la línea base del `<h1>` no cambian. Estados hover/activo/foco se mueven con el anillo; margen 6→3px para conservar el espacio.

### Notas
- Solo CSS; sin cambios de JS/i18n/ruta/CSP/SSRF/escritura. `tests/help-hint-target-size.test.mjs` (+2). Conjunto: **2418** (+2).

## [1.161.0] — 2026-08-13

**Corregido (MEDIA) — `#/reports` muestra un chip "puntuación no detectada" en vez de espacio vacío.** Tras el analizador multi-idioma de v1.159.0, un informe sin puntuación analizable mostraba un área vacía, indistinguible de un fallo.

### Corregido
- La celda de puntuación ahora se ramifica: con puntuación → píldora de tono; sin puntuación → chip **`.score-muted`** con "Puntuación no detectada" (×17) y una pista "Abre el informe…". La tarjeta sigue siendo un `role="link"` operable por teclado y la fecha se mantiene.
- Reutiliza el token neutro existente; sin color nuevo.

### Notas
- Solo cliente; sin cambios de ruta/CSP/SSRF/escritura. +2 claves i18n ×17 (snapshot 1217 → 1219). Conjunto: **2416** (+3).

## [1.160.0] — 2026-08-13

**Corregido (ALTA) — el texto sobre proveedores ya no contradice la promesa de 7 proveedores.** `#/config` decía que la evaluación en vivo "usa tu clave de Anthropic o Gemini" y que la de OpenAI "no la usa el web UI"; el panel decía "Score Anthropic-first" — falso desde la cascada de 7 proveedores (v1.157.0).

### Corregido
- `config.providerModelNote` (×17): ahora dice que la ⚡ evaluación en vivo headless funciona con cualquiera de tus siete claves (Anthropic · Gemini · OpenAI · Qwen · OpenRouter · GitHub Models · Hermes), con orden automático y reserva. Eliminada la frase falsa sobre OpenAI.
- `dash.quick.evaluateSub` (×17): neutral respecto al proveedor ("Puntuación de ajuste 0–5"). `Keys: N / 5` → `N / 7`.

### Notas
- Solo texto; sin cambios de ruta/CSP/SSRF/escritura. Sin nuevas claves i18n (snapshot 1217). Conjunto: **2413** (+3).

## [1.159.0] — 2026-08-13

**Corregido (ALTA) — los metadatos del informe ya no dependen del idioma.** Los informes generados en un idioma distinto del inglés mostraban una franja de metadatos vacía en `#/reports` (sin puntuación, fecha ni legitimidad), porque `parseReportHeader` solo reconocía las etiquetas en negrita en inglés.

### Corregido
- `parseReportHeader` ahora analiza el bloque YAML invariante `## Machine Summary` (claves `score:` / `legitimacy:` / `date:`, la misma fuente que ya usa `auto-pipeline`): etiquetas en inglés → bloque Machine Summary → etiquetas localizadas (`REPORT_LABELS`, los 17 idiomas). Los informes en inglés quedan byte a byte idénticos.
- Análisis numérico tolerante: `1.5/5`, `1.5 / 5`, `1,5/5`, `1.5 из 5`, `4.5 out of 5`. La fecha recurre al mtime del archivo si el cuerpo no la tiene.

### Notas
- Solo lectura/análisis; sin cambios de ruta, CSP, SSRF ni escritura en el padre. Sin nuevas claves i18n. Conjunto: **2410** (+8).

## [1.158.0] — 2026-08-12

**Corregido — dos fallos cosméticos de visualización (una «?» filtrada en el título de la pestaña y un recuento de proveedores incorrecto en la landing).** Solo visual; sin cambios de comportamiento, seguridad ni flujo de datos.

### Corregido
- La «?» de HelpHint ya no se filtra en `document.title`. El router derivaba el título de la pestaña del `h1.textContent` sin procesar, así que la pestaña mostraba «Vacancy search?» en vez de «Vacancy search». `router.js::focusNewView` ahora clona el encabezado, elimina `.help-hint` y luego lee el texto; la «?» visible del encabezado no se toca.
- cvstart.org mostraba «17 AI providers» en lugar de «7». El helper `sub()` de `Features.astro` reescribía todos los `{n}` con el número de idiomas (17) antes de la sustitución por tarjeta; ahora `{n}` se resuelve por tarjeta (proveedores → 7, idiomas → 17).

### Notas
- Sin cambios de servidor, ruta, CSP, SSRF ni claves i18n; forma de `facts.json` sin cambios. Conjunto: **2402** pruebas (+1).

## [1.157.0] — 2026-08-12

**Corregido — las evaluaciones en vivo ahora se ejecutan con CUALQUIER proveedor configurado, no solo Anthropic/Gemini.** Un usuario con solo `OPENROUTER_API_KEY` era forzado erróneamente al modo manual.

### Corregido
- **Causa raíz:** un pin `LLM_PROVIDER` sin clave (p. ej. `LLM_PROVIDER=claude` de `init`) llevaba a un callejón sin salida; ahora recurre al orden auto entre los proveedores configurados (en `selectActiveProvider` + ambas cascadas de despacho).
- El gating del cliente (`#/deep` + vistas mode-page) ahora usa `window.ProviderStatus` (`/api/status/providers`, los 7) en vez del sondeo obsoleto de Anthropic/Gemini; textos reformulados (deep/eval × 17) + insignia «Evals en vivo» del dashboard + `config.llmProviderHint`.

### Notas
- Sin cambios de seguridad. Conjunto: **2401** pruebas (+5).

## [1.156.0] — 2026-08-12

**Refactor — dividir `scan.js` bajo el límite de tamaño (P-16) + un arreglo de CodeQL.** `scan.js` tenía **906 líneas**; se extrajeron dos fábricas que preservan el comportamiento → **648**. Completa el par de divisiones de vistas P-15/P-16.

### Cambiado
- Nuevos `scan/runner.js` (motor de ejecución del escaneo) y `scan/filters.js` (máquina de estado de filtros), vía bolsas `ctx`/`refs`; `scan.js` conecta ambos.

### Corregido
- CodeQL `js/useless-assignment-to-local` (#428) en `config/tab-controller.js`: `let n = i;` → `let n;`.

### Notas
- Refactor puro, sin cambio de comportamiento; 4 tests que leen el fuente se repuntaron. Ambas vistas grandes ahora bajo 800 (P-15/P-16 hecho). Conjunto: **2396** pruebas.

## [1.155.0] — 2026-08-12

**Refactor — dividir `config.js` bajo el límite de tamaño (P-15).** `config.js` tenía **1030 líneas** (sobre el límite de 800); se extrajeron dos módulos que preservan el comportamiento, dejándolo en **783**.

### Cambiado
- Nuevos `config/field-specs.js` (datos de campos + listas de modelos) y `config/tab-controller.js` (fábrica de la barra de pestañas); `config.js` los referencia, la lógica de render no cambia.

### Notas
- Refactor puro, sin cambio de comportamiento; 6 tests que leen el fuente se repuntaron. `scan.js` (906) se deja como está (ya parcialmente dividido; núcleo demasiado acoplado para una división mecánica limpia). Conjunto: **2396** pruebas.

## [1.154.0] — 2026-08-12

**Nueva guía — "Ejecutar todo el stack en la nube."** career-ops no trae historia propia de nube/servidor, así que se añade una: una receta paso a paso para poner el pipeline padre **career-ops**, este visor **career-ops-ui** y el **motor** de IA (una **suscripción de Claude** vía Claude Code, un **Hermes** local, o claves de API) en un servidor pequeño siempre encendido. Llega como **Ayuda §31** en los 17 idiomas, una sección del README y una página wiki.

### Añadido
- **Ayuda §31 "Ejecutar todo el stack en la nube"** (× 17) — las tres partes, aprovisionar + instalar, elegir motor y exponer con seguridad (proxy inverso HTTPS + auth + las invariantes CSP/SSRF/XSS/sin-secretos). El bundle de ayuda crece a **31 H2 / 112 H3**.
- **README** — una sección "Ejecuta todo el stack en la nube" (× 17) + una página **Cloud-Deployment** en la wiki.

### Notas
- **Solo docs** — sin ruta, servidor ni cambio de cliente; sin nueva clave i18n. Los 4 tests de la ayuda pasan al contrato 31 H2 / 112 H3. Conjunto: **2396** pruebas (sin cambios).

## [1.153.0] — 2026-08-12

**El scanner de Jobvite migró al feed XML público (sync con el padre).** El padre retiró la API JSON de Jobvite (ahora devuelve cero empleos); el source de web-ui usaba ese mismo endpoint muerto, así que cualquier empresa Jobvite rastreada quedaba vacía en silencio. Porta el fix del padre (`#2623`): ahora lee el **feed XML** público por inquilino, con clave `companyEId`.

### Corregido
- El source pedía la API JSON retirada y devolvía cero empleos; ahora pide `https://app.jobvite.com/CompanyJobs/Xml.aspx?c={companyEId}` y parsea el XML `<result><job>…` (CDATA + entidades, `detail-url` sobre `apply-url`).

### Cambiado
- Resolución de `companyEId`: (1) `company_eid:` en el portal, (2) el `c=` de un `api:` explícito, (3) descubrimiento por la página del board. `fetchText` (`http-json.mjs`) adjunta `.location`/`.retryAfter` al error non-ok (solo lectura, retrocompatible).

### Notas
- **Seguridad** — dos hosts fijados (`jobs.jobvite.com`, `app.jobvite.com`) vía `assertJobviteUrl`: solo https, allowlist estricta, **ninguna redirección seguida**. El `companyEId` es solo un valor `?c=`; recuento de sources sin cambios.
- Conjunto: **2396** pruebas (+4).

## [1.152.0] — 2026-08-12

**Proveedor Hermes — cableado completado + actualización de docs.** Una revisión de código de la integración de Hermes de v1.151.0 encontró dos fallos reales y cuatro puntos de completitud; todos corregidos aquí, y el roster de proveedores LLM de toda la app se lleva a los siete completos en todas las superficies de docs y los 17 idiomas.

### Corregido
- **`#/config` no podía forzar Hermes** — el desplegable `LLM_PROVIDER` listaba solo seis proveedores, así que se podía definir `HERMES_API_KEY` pero no forzar Hermes desde la UI. Ahora `hermes` es la 8.ª opción, y una nueva prueba de paridad impide que el desplegable vuelva a desviarse de `LLM_PROVIDERS`.
- **Claves locales cortas se rechazaban en silencio** — el umbral de 20 caracteres de `isUsableKey` estaba calibrado para claves de nube; `hasHermesKey` usa ahora un umbral relajado de 8 (el ejemplo de los docs de Hermes tiene 19 caracteres).

### Cambiado
- El roster de proveedores se normalizó a los siete completos en README (× 17), la ayuda en app (× 17), el dict `config.llmProviderHint` (× 17) y `docs/sdd`; `hermesChatUrl` completa un host sin ruta; el texto de reserva manual nombra a Hermes.

### Notas
- **Seguridad sin cambios** — sin ruta nueva ni cambio SSRF/CSP; health/doctor gana una fila `HERMES_API_KEY`.
- Conjunto: **2392** pruebas (+2).

## [1.151.0] — 2026-08-12

**Hermes ya es un proveedor de LLM conectado (Phase 5)** — el spike de alcance de Phase 5 confirmó que Hermes de Nous Research incluye un **API Server compatible con OpenAI** (`hermes gateway` → `POST /v1/chat/completions`), así que career-ops-ui ahora ejecuta evaluaciones en vivo a través de un Hermes local igual que OpenAI/Qwen. Define `HERMES_API_KEY` en **Ajustes de la app** y entra en el orden auto (el último). Cierra el último punto abierto del roadmap — **Phase 5, Shape A**.

### Añadido
- **Proveedor LLM Hermes (Shape A)** — `runHermes` sobre el cliente compartido `runOpenAICompatible` (`server/lib/openai.mjs`), en **ambas** cascadas (`llm-dispatch.mjs` + `routes/llm.mjs`), en la cola del orden auto + el pin `LLM_PROVIDER=hermes`, `/api/status/providers` y `llm-pricing.mjs`. Alcanza una base URL local configurable (por defecto `http://127.0.0.1:8642/v1`) con auth Bearer — es un endpoint de proveedor CONFIGURADO (como OpenRouter/Qwen), no una URL de empleo del usuario, así que no pasa por el guard SSRF.
- **Campos en `#/config`** — `HERMES_API_KEY` (secreto) + `HERMES_BASE_URL` + `HERMES_MODEL` (por defecto `hermes-agent`), con 6 nuevas claves i18n × **17 locales** (snapshot 1208 → 1214).

### Cambiado
- Se resuelve el spike de alcance: `docs/integrations/HERMES.md`, la ayuda integrada §30 (× 17), el aviso del README (× 14), la skill `hermes-bridge` y el roadmap pasan de "planificado / aún sin conectar" a **conectado (Shape A)**. Shape B (un relay de runtime de agente a medida) no fue necesario.

### Notas
- **Seguridad:** el fetch del proveedor es un endpoint configurado, de la misma categoría que los otros proveedores compatibles con OpenAI — sin nueva superficie SSRF, sin cambios de CSP/sanitizador. `HERMES_API_KEY` es una `SECRET_KEY` (nunca se muestra).
- Pruebas (aisladas en CI, transporte simulado): `tests/hermes-provider.test.mjs` (+5); el canario "sin rama Hermes" de v1.146.0 se **invierte** para afirmar que SÍ está conectado; las pruebas de superficie de proveedores actualizadas al orden de 7 proveedores.
- Conjunto: **2390** pruebas (+5).

## [1.150.0] — 2026-08-12

**Estados vacíos consistentes (pulido de Phase 4)** — cada panel de "aún no hay nada" ahora se renderiza con el único estilo compartido `.empty`, en lugar de que algunas vistas redeclaren el aspecto en línea con un `40px` mágico. Pequeña corrección de consistencia visual; los estados vacíos de `#/activity`, `#/cv-studio`, `#/stats` y `#/usage` ahora coinciden con todos los demás (relleno de 48px tokenizado + borde discontinuo).

### Cambiado
- **`#/activity`, `#/cv-studio`, `#/stats`, `#/usage`** eliminaron su `style: { padding: '40px', textAlign: 'center', color: 'var(--foggy)' }` en línea en los paneles vacíos — las tres propiedades ya las aporta la clase compartida `.empty` (`--space-7` = 48px, centrado, atenuado, borde discontinuo). Así esos cuatro se renderizan idénticos a los ~25 otros paneles `.empty`.
- Las anulaciones legítimas por vista (`#/dashboard` `width:100%`, `#/pipeline` `border:none`) no se tocan — solo se quitaron las redeclaraciones puramente redundantes.

### Notas
- **Solo limpieza de uso de CSS en el cliente** — sin cambios de ruta, servidor, clave i18n ni reglas CSS (la clase `.empty` no cambia); snapshot del diccionario 1208. Verificado en el navegador (el panel vacío de `#/usage` calcula 48px de relleno + borde discontinuo, 0 errores de consola).
- El nuevo canario `tests/empty-state-consistency.test.mjs` mantiene `.empty` como única fuente de verdad. Phase 5 (proveedor Hermes) sigue bloqueada.
- Conjunto: **2385** pruebas (+2: `tests/empty-state-consistency.test.mjs`).

## [1.149.0] — 2026-08-12

**Portales movidos a Ajustes (Phase 4)** — `#/portals` ahora vive en el grupo de navegación **Setup**, junto a *Ajustes de la app*, en lugar de bajo *Sourcing*. Desde v1.144.0 es una superficie de configuración (activar/desactivar empresas seguidas + una sonda de salud del ATS), no una acción de sourcing — así que es donde corresponde. Cambio solo de navegación; la página y su ruta no cambian.

### Cambiado
- **Elemento de navegación `#/portals` → grupo Setup** (en `public/index.html`), colocado justo después de *Ajustes de la app*. Eliminado del grupo *Sourcing* (que conserva Scan / Pipeline / Auto-pipeline / Empresas financiadas). La ruta `#/portals`, la vista y la etiqueta `nav.portals` no cambian — solo se movió la posición en la barra lateral.

### Notas
- **Solo marcado de navegación** — sin ruta, vista, clave i18n ni cambios de servidor. Verificado en el navegador (0 errores de consola); protegido por `tests/portals-nav-placement.test.mjs`.
- Conjunto: **2383** pruebas (+2: `tests/portals-nav-placement.test.mjs`).

## [1.148.0] — 2026-08-12

**Filtros de búsqueda más claros (Phase 4) — el panel de filtros ahora es una cuadrícula ordenada** — el panel de filtros de `#/scan` pasó de un flex-wrap irregular de cajas rígidas de ancho variable a una cuadrícula responsiva, y las acciones Aplicar / Restablecer ahora ocupan su propia fila separada y alineada a la derecha. Mismos filtros, mismo comportamiento — solo más fáciles de leer. Un retoque de diseño (sin parent-sync).

### Cambiado
- **Panel de filtros de `#/scan` → cuadrícula responsiva** — `.scan-filters` ahora es `display: grid` con columnas `repeat(auto-fill, minmax(180px, 1fr))` y espaciado uniforme, de modo que los 11 filtros con etiqueta se alinean en columnas ordenadas a cualquier ancho en lugar de envolverse en una fila irregular.
- **Acciones Aplicar / Restablecer** abarcan toda la cuadrícula en su propia fila, separadas por una línea fina y alineadas a la derecha. Se eliminó el viejo truco de etiqueta oculta + el envoltorio flex interno en `scan.js`.

### Notas
- **Solo CSS + una pequeña limpieza del DOM** — cada id de filtro (`#scan-filter-*`, `#scan-apply`) y el cableado de `SR.render()` no cambian, así que el flujo de Playwright queda intacto. Sin nuevas claves i18n.
- Verificado en el navegador (0 errores de consola); protegido por `tests/scan-filters-grid.test.mjs`.
- Conjunto: **2381** pruebas (+3: `tests/scan-filters-grid.test.mjs`).

## [1.147.0] — 2026-08-12

**Hermes & Telegram — la sección de ayuda integrada + superficie en cvstart.org (Phase 5b, parte 2)** — la segunda y última parte del trabajo de documentación de Hermes: el tutorial ahora vive dentro de la propia guía de ayuda de la app, en los 17 idiomas, y el asistente de documentación integrado responde preguntas sobre Hermes a partir de ella. Sigue siendo solo documentación — la vía del proveedor LLM Hermes permanece **planificada / aún sin conectar** (Phase 5).

### Añadido
- **Ayuda integrada §30 "Hermes & Telegram" × 17 idiomas** — una nueva sección de la guía (qué es Hermes + las dos formas de integración; ejecución en un servidor en la nube; Telegram vía Hermes + la regla "qué NO exponer"), accesible desde `#/help`. El grounding de `docs-assistant` / `DocsFab` la recoge automáticamente, ya que ambos leen `docs/help/<lang>.md`.
- **cvstart.org — un enlace a la guía de Hermes** que apunta al documento en GitHub.

### Cambiado
- Umbral del paquete de ayuda elevado **29 → 30 H2 / 105 → 108 H3** (`canonical-docs-coverage`, `help-ui`, `help-ru-config-section`); §30 añade 3 H3.

### Notas
- **Todavía nada llama a Hermes.** El nuevo canario `tests/help-hermes-section.test.mjs` verifica que cada idioma incluye la §30 con sus anclas independientes del idioma (`docs/integrations/HERMES.md`, `hermes-bridge`, `#/help`, `127.0.0.1`, Telegram). El proveedor sigue bloqueado a la espera del contrato de API de Phase 5.
- Esto cierra el entregable de **documentación + skill** de Phase 5b; la integración del proveedor (Phase 5) sigue siendo un elemento aparte y bloqueado.
- Conjunto: **2378** pruebas (+2: `tests/help-hermes-section.test.mjs`).

## [1.146.0] — 2026-08-12

**Agente Hermes + Telegram — la guía de integración + una skill (Phase 5b, parte 1)** — puedes ejecutar career-ops-ui en un servidor en la nube y conectar sus eventos (un escaneo terminado, un informe nuevo, un seguimiento urgente) a Telegram a través de un agente Hermes de Nous Research. Esta versión entrega la documentación de diseño + despliegue y una skill hermes-bridge; la vía del proveedor LLM Hermes sigue siendo planificada / aún no conectada (bloqueada por el spike de contrato de API de la Phase 5). Documentación por delante del código, a propósito.

### Añadido
- **`docs/integrations/HERMES.md`** — el análisis a fondo: las dos formas de integración (endpoint compatible con OpenAI vs. runtime de agente), el despliegue en servidor en la nube (reverse proxy + HTTPS + systemd, el contrato de solo lectura con el parent en una máquina headless), Telegram vía Hermes, y una lista de modelo de amenazas «qué NO exponer» (sin CV / salario / cuerpos de informes / claves hacia el canal).
- **`## Hermes agent + Telegram`** como aviso en el README — un enlace breve con puntero, en el README en inglés y reflejado en los README traducidos de cada idioma.
- Una **skill `hermes-bridge`** (`.claude/skills/hermes-bridge/`) que operacionaliza la guía — comprobaciones de prerrequisitos y de alcance (Node ≥ 18, claves presentes, alcanzabilidad del endpoint por la vía segura contra SSRF), nunca escribe secretos en disco/logs, y se niega a inventar un endpoint de Hermes o afirmar que el proveedor está conectado.
- Una sección **Integrations** en `docs/architecture/OVERVIEW.md` enlaza la guía.

### Notas
- **Nada llama a Hermes todavía.** Una prueba canario (`tests/hermes-docs.test.mjs`) verifica las marcas de honestidad «planificado / aún no conectado» y que `llm-dispatch.mjs` no tiene ninguna rama Hermes/Nous — así que conectar el proveedor más adelante deberá actualizar la documentación + el roadmap en el mismo cambio.
- **Aplazado a v1.147.0** (Phase 5b, parte 2): la sección H2 «Hermes & Telegram» de la ayuda integrada × 17 idiomas y la superficie de marketing de cvstart.org.
- Suite: **2376** pruebas (+4: `tests/hermes-docs.test.mjs`).

## [1.145.0] — 2026-08-12

**Estadísticas útiles (cont.): un gráfico reconstruible** — la pestaña "Tendencia de roles objetivo" en `#/stats` ahora tiene un widget **Crear un gráfico**: elige una métrica × dimensión y se recompone en vivo. Solicitud de UX del usuario (sin parent-sync).

### Añadido
- **Gráfico reconstruible métrica × dimensión** — elige una **métrica** (Vacantes / Salario mediano / Salario medio) y una **dimensión** (Por país / Por rol) y el gráfico de barras se recompone al instante. Las métricas salariales respetan la moneda + el interruptor por año ⇄ por mes; las vacantes son un simple conteo.
- 8 nuevas claves i18n × **17 idiomas**; snapshot 1200 → 1208.

### Notas
- Verificado en el navegador (0 errores de consola). Suite: **2372** pruebas (+2).

## [1.144.0] — 2026-08-12

**Ajustes y filtros (Fase 4, parte 1): activar/desactivar portales seguidos** — ahora puedes encender o apagar una empresa vigilada desde `#/portals`, y el escáner lo respeta. Solicitud de UX del usuario (sin parent-sync).

### Añadido
- **Interruptor Activar/Desactivar por empresa en `#/portals`** — un clic apaga un portal (el escáner EN ya omite las empresas con `enabled: false`, así que un portal desactivado desaparece de todos los escaneos futuros) o vuelve a encenderlo, con un aviso optimista.
- **`POST /api/portals/toggle`** — una escritura explícita del usuario que cambia quirúrgicamente y con validación de parseo el flag `enabled` de una empresa en `portals.yml` (comentarios, orden y demás campos se conservan). 5 nuevas claves i18n × **17 idiomas**; snapshot 1195 → 1200.

### Notas
- El cambio en el escáner fue **cero** — `en-scanner.mjs` ya filtra `enabled !== false`. Suite: **2370** pruebas (+3).

## [1.143.0] — 2026-08-12

**Comprensible (cont.): pistas `?` en las vistas de trabajo principales** — el `?` de ayuda ahora cubre las nueve páginas de acción principales, en todos los idiomas. Ajuste de UX reportado por el usuario (sin parent-sync).

### Añadido
- **Pista de ayuda `?` en 9 títulos de vistas más** — `#/scan`, `#/evaluate`, `#/cv-studio`, `#/tracker`, `#/config`, `#/deep`, `#/batch`, `#/auto`, `#/apply` reciben un `?` en línea (vía `HelpHint.title`) que abre un popover localizado de «qué hace / cómo usarlo / qué esperar» — el mismo componente seguro para CSP de v1.139.0.
- 9 nuevas claves i18n × **17 idiomas** (`help.hint.scan`/…/`apply`); snapshot 1186 → 1195.

### Notas
- Verificado en el navegador (0 errores de consola). Suite: **2365** pruebas (+1).

## [1.142.0] — 2026-08-12

**Corrección: se acabó el arquetipo profesional "Unknown"** — `#/orientation` ahora siempre clasifica entre los ocho vectores de carrera nombrados en lugar de responder a veces "Unknown" y recomendarte "redoblar" en él. Corrección reportada por el usuario (sin parent-sync).

### Corregido
- **`#/orientation` — el prompt de IA ahora prohíbe un arquetipo fuera del conjunto.** El modelo DEBE clasificar los tres primeros entre exactamente los ocho vectores nombrados y **nunca** responder "Unknown"/"N/A"/"datos insuficientes" ni inventar una etiqueta. Con un CV escaso, igual nombra los tres más cercanos con menor confianza y dice qué evidencia falta, en vez de declinar.

### Notas
- Solo cambio de prompt del servidor (`buildOrientationPrompt`); sin cambios de i18n/esquema. Suite: **2364** pruebas (+1).

## [1.141.0] — 2026-08-12

**Estadísticas útiles (cont.): enriquecimiento de empresas financiadas** — `#/funded` es ahora más visual: logos de empresa, un gráfico por importe de financiación y tarjetas con ronda / importe / puntuación de descubrimiento / acción sugerida. Ajuste de UX reportado por el usuario (sin parent-sync).

### Cambiado
- **`#/funded` — tabla plana → cuadrícula de tarjetas.** Cada empresa recién financiada es ahora una tarjeta con **logo** (derivado del nombre vía `CompanyLogo`, con avatar de letra como respaldo), chips de **ronda** + **importe**, la **puntuación de descubrimiento** y la **acción sugerida** del proyecto padre, más el enlace y la fecha de la noticia.
- **Visualización del importe de financiación** — un gráfico de barras de las mayores empresas por importe divulgado; los importes de texto libre ("$120M"/"€1.5B") se analizan a una magnitud con un nuevo `parseAmount`. 3 nuevas claves i18n × **17 idiomas**.

### Notas
- Sigue siendo **solo lectura** sobre `GET /api/company-funded`; descripción y rango salarial no están en la fuente de financiación. Suite: **2363** pruebas (+2).

## [1.140.0] — 2026-08-12

**Estadísticas útiles: cifras salariales más ricas** — el desglose salarial de "Mi pipeline" en `#/stats` ahora muestra la **media** (no solo la mediana), un cambio **por año ⇄ por mes** y una tabla **mín · media · mediana · máx** por país. Primer tramo de la Fase 3. Ajuste de UX reportado por el usuario (sin parent-sync).

### Añadido
- **Salario medio (media)** — `RoleStats.salaryStats` ahora devuelve `avgUsd` junto a `minUsd`/`medianUsd`/`maxUsd`. La mediana resiste los valores atípicos; la media revela el sesgo, así que juntas se leen como una distribución.
- **Cambio por año ⇄ por mes** y una **tabla mín · media · mediana · máx por país** en la sección salarial, con los selectores de moneda y periodo. 8 nuevas claves i18n × **17 idiomas**.

### Notas
- Las cifras siguen derivándose solo de anuncios con salario legible y normalizadas a USD (indicativas). Suite: **2361** pruebas (+1).

## [1.139.0] — 2026-08-12

**Comprensible: pistas de ayuda `?`** — un botón `?` reutilizable y seguro para CSP que, al hacer clic, explica «qué hace / cómo funciona / qué esperar» en tu idioma. Ajuste de UX reportado por el usuario (sin parent-sync).

### Añadido
- **Popover de pista de ayuda `?`** (`window.HelpHint`) — un `?` redondo junto a un encabezado abre un popover ligero, adaptado al tema y reflejado en RTL, que muestra una explicación localizada mediante `UI.md()`; accesible (`role="tooltip"`, `aria-expanded`, cierre con Escape o clic fuera, foco restaurado) y seguro para CSP.
- **`?` en las 5 pestañas de `#/stats`** y en **8 títulos de vistas de IA/analítica** (career-plan, orientación, two-pager, networking, entrevista simulada, memoria, funded, resumen semanal) — 14 nuevas claves i18n × **17 idiomas**.

### Notas
- Todas las vistas ya tenían un subtítulo de una línea; el `?` añade la explicación más detallada bajo demanda y hace que los estados vacíos se expliquen por sí solos. Suite: **2360** pruebas (+4).

## [1.138.0] — 2026-08-12

**Generación en el idioma de tu interfaz** — cada generación con IA ahora responde en el idioma que has elegido en la interfaz, además de refuerzos de pruebas surgidos de la revisión. Ajuste de UX reportado por el usuario (sin parent-sync).

### Cambiado
- **Las generaciones con IA ahora respetan el idioma de la interfaz.** Con la interfaz en ruso, español, japonés, … el texto generado vuelve en **ese** idioma en lugar de siempre en inglés. La directiva de idioma de salida se propaga por **todos** los endpoints de generación — plan de carrera, orientación, informe de mercado, entrevista simulada, plan de networking, «pregunta a la documentación», la sugerencia de nota de memoria y el borrador del two-pager. El código y los identificadores siguen en inglés (p. ej. las claves YAML del two-pager); solo se localiza la prosa, los títulos y las viñetas.

### Corregido
- **Guardia de rol de color CSS** (`tests/css-role-tokens.test.mjs`) — un canario estático que verifica que los tokens alias del modo oscuro de v1.137.0 nunca invierten su rol: los tokens de texto (`--fg`/`--danger`/`--ok`/…) nunca se usan como `background`, y los de superficie (`--card`/`--panel`/`--line`/…) nunca como `color` de texto, en todo el CSS y los estilos inline de la SPA.
- **Auto-sonda del cargador XSS de `UI.md()`** — el test que carga `md()` desde `api.js` ahora prueba `md('<script>…')` justo tras la extracción y lanza un error si falta el escape, de modo que un futuro corte erróneo falla **ruidosamente** en vez de dejar verde la suite de seguridad.
- **Guardia de scroll en `#/career-plan`** — el `scrollIntoView` tras generar solo se ejecuta si la vista previa sigue conectada al documento.

### Notas
- `docs/UX-ROADMAP.md` actualizado: las pistas de ayuda `?` + descripciones de página + estados vacíos pasan a **v1.139.0**; un proveedor **Nous Research / Hermes** — con una guía de despliegue en servidor cloud + Telegram y un skill de Hermes — se registra como **Fase 5 / 5b**.
- Suite: **2356** pruebas (+5).

## [1.137.0] — 2026-08-11

**Correcciones de legibilidad y renderizado** — contraste en modo oscuro, etiquetas de gráficos y el plan de carrera. Una revisión de UX motivada por un reporte de usuario (sin parent-sync).

### Corregido
- **Modo oscuro en blanco-sobre-blanco / negro-sobre-negro en muchas pantallas** — quince propiedades personalizadas de CSS que varias vistas referenciaban (`--fg`, `--panel`, `--panel-2`, `--ok`, `--danger`, `--card`, …) nunca se habían declarado, así que recurrían a valores fijos claros/negros: correcto en modo claro, ilegible en modo oscuro (los chips de resumen de `#/pipeline`, la pestaña activa de `#/stats`, "Active / Keys" + "✓ set" de `#/config`, las secciones de `#/two-pager`, la burbuja de pregunta de `#/mock-interview`, el texto de error). Ahora son alias de los tokens reales que sí responden al tema, así que lo siguen automáticamente — **0 fallos de contraste WCAG-AA en las 29 vistas**, verificado por un auditor automatizado; la pestaña activa de `#/config` pasó a un estilo de insignia con tinte legible. Una protección de regresión (`tests/dark-theme-tokens.test.mjs`) mantiene ese alias.
- **Las etiquetas de los gráficos de `#/stats` se cortaban a mitad de palabra** («Senior Backend Engineer» → «…Enginee») — ahora se truncan con elipsis y conservan la etiqueta completa como tooltip al pasar el cursor.
- **`#/career-plan` mostraba el plan generado como Markdown sin procesar** — ahora se renderiza automáticamente como texto legible y con formato (el Markdown editable permanece en el área de texto; el botón Vista previa lo alterna).

### Notas
- `#/career-plan`, `#/two-pager`, `#/stats` y el resumen semanal de entrevistas no están rotos — muestran estados vacíos hasta que generas un plan o tienes datos. Se planea para la próxima entrega una guía en pantalla más clara y pistas de ayuda `?` (`docs/UX-ROADMAP.md`).

## [1.136.0] — 2026-08-11

Paridad con career-ops padre **v1.26.x** (posterior a v1.26.0 en la rama principal) — una nueva fuente sin autenticación más una ronda de mejoras de calidad y robustez portadas a los espejos de web-ui. El registro ahora son **79 fuentes = 74 en inglés + 5 en ruso** (`ALL_ADAPTERS` 74).

### Añadido
- **`eightfold`** (Eightfold AI, #2684) — boards de captación de talento vía la API sin autenticación `https://<tenant>.eightfold.ai/api/apply/v2/jobs`, anclada a host a `*.eightfold.ai` (el CNAME de marca `careers.<company>.com` se rechaza deliberadamente); paginada con un límite de seguridad, lanzamiento de error ante board muerto, y deduplicación de URL. Fuente + adaptador + suite aislada para CI; aparece en el filtro de Fuente de `#/scan` y en la landing.

### Corregido
- **Deduplicación y claves de rol con reconocimiento Unicode** (#2569 / #2587 / #2667) — una nueva `normalizeTextKey` compartida (NFKC, conserva letras/marcas/dígitos de cualquier alfabeto) sustituye a las claves solo-ASCII: `detect-reposts` ahora agrupa variantes de ancho/puntuación del nombre de empresa ("Acme, Inc." ≡ "Acme Inc") y nunca colapsa empleadores no latinos distintos, mientras que `role-matcher` pliega títulos en ancho completo y conserva los tokens de rol no latinos en lugar de borrarlos.
- **`fetchJsonWithRetry` ya no reintenta una redirección rechazada** (#2657) — una protección `redirect:'error'` que encuentra un 3xx es determinista, así que ahora es no reintentable y falla rápido en lugar de agotar el presupuesto de reintentos.
- **Grupos AND de `title_filter.positive`** (#2552) — un ` + ` delimitado por espacios dentro de una entrada positiva ahora exige que todos los términos aparezcan en el título, en cualquier orden.
- **`oraclecloud` acepta los apex de tenant numerados** `oraclecloud1.com … oraclecloud99.com` (#2683) — una familia acotada (sin cero inicial, ≤ 2 dígitos), nunca un apex comodín.
- **`workable` reforzado** (#2675) — reintentos, cabeceras similares a un navegador, y serialización de peticiones frente al host tras Cloudflare.
- **`personio` recurre a un scraping HTML** cuando el feed XML está desactivado, en lugar de devolver nada.
- **Los alias FALLBACK de `states` resincronizados** con el padre (#2615).

### Notas
- No portado (no reflejado por web-ui, o exclusivo de CLI): reply-matcher (#2672), jd-similarity (#2661), jd-skill-gap (#2686), el parseo de scan env-path (#2568) / `--flag=value` (#2589), y los cambios de cover-letter / plantilla de CV / doctor / ollama / generate-pdf. Los avisos HIGH de `js-yaml`/`nanoid` del lado web ya se habían corregido en web-ui v1.135.0.

## [1.135.0] — 2026-08-11

Paridad con career-ops padre **v1.26.0** — cinco nuevas fuentes de escaneo sin autenticación más correcciones de precisión en cuatro boards que web-ui ya incorpora. El registro ahora son **78 fuentes = 73 en inglés + 5 en ruso** (`ALL_ADAPTERS` 73).

### Añadido
- **Cinco nuevas fuentes de escaneo** (cada una con una fuente + adaptador + una suite aislada para CI; aparecen en el filtro de Fuente de `#/scan` y en la landing de cvstart.org):
  - **`join`** (JOIN) — el board JOIN de una empresa a partir del `__NEXT_DATA__` de Next.js en `join.com/companies/<slug>` (anclado a host, con límite de páginas).
  - **`getro`** (Getro) — boards de "red de talento" de portfolios de VC vía la API pública POST de `api.getro.com`, paginada de más reciente a más antiguo; cada empleo se atribuye al empleador del portfolio, no al fondo.
  - **`consider`** (Consider) — boards de portfolio de VC de getconsider.com vía un POST del mismo origen; el host configurable está anclado por una protección SSRF estructural (solo host HTTPS público).
  - **`joinup`** (JOINUP) — el board suizo joinup.ch, que lee la página más reciente renderizada en el servidor (SSR); falla cerrado ante una rotura del scraper.
  - **`remotli`** (Remotli) — remotli.ch, puestos remotos en empresas suizas (salarios en CHF); emite la propia URL de aplicación del ATS del empleador para que las publicaciones cruzadas se deduplican.

### Corregido
- **a16z Speedrun** ya no aborta todo el board ante un fallo transitorio — las peticiones de página ahora pasan por un `fetchJsonWithRetry` compartido (reintentos acotados solo ante 429/5xx/timeout transitorios, nunca ante un 4xx permanente), y el presupuesto de páginas se ha redimensionado para la página de 50 empleos.
- **arbeitsagentur** se ha migrado a la API Jobsuche v6 (`/pc/v6/jobs`) — el antiguo endpoint v4 devuelve 404; la forma de la respuesta se renombró y el filtrado remoto ahora se acota en el servidor.
- **thehub** se ha migrado a la API v2 `jobsandfeatured`; las filas no llevan fecha de publicación y están exentas del filtro de antigüedad.
- **hackernews** encuentra el hilo mensual "Who is hiring?" de forma fiable filtrando la búsqueda de Algolia por la etiqueta de cuenta `author_whoishiring` en lugar de una consulta de texto libre.

### Notas
- No portado (web-ui ya es seguro, absorbido por el relé, o exclusivo de CLI): las claves de deduplicación de roles / coincidencia de empresas en Unicode (la agrupación de repost de web-ui ya usa como clave el nombre de la empresa en minúsculas planas, así que los empleadores distintos no latinos nunca colapsan); la señal de latencia de rechazo de followup + los ajustes de company-funded (relevados de solo lectura, con degradación segura); las rutas de escaneo configurables por entorno y el parseo `--flag=value` (web-ui ejecuta los escáneres en proceso); la refactorización de consolidación del User-Agent (web-ui ya la centraliza); y los elementos exclusivos de CLI (el listado de contenido no confiable, oferta/offer-prep, doctor, cambios de plantilla de carta/CV).

## [1.134.1] — 2026-08-05

Endurecimiento de validación — correcciones detectadas por una auditoría integral del proyecto.

### Corregido
- **`successfactors` ya no descarta los empleos extraídos ante un fallo a mitad de escaneo** (regresión introducida en el port de "lanzar error en board muerto" de v1.134.0) — su bucle de paginación no tenía `try/catch`, así que un fallo en la página 2 o posterior (tras el éxito de la página 1) lanzaba un error y descartaba todo lo ya recolectado; y si ese fallo era un `404` (un `startrow` fuera de rango), `en-scanner` ponía en cuarentena durante días a un tenant en realidad activo, como si estuviera muerto. Ahora imita a `phenom`/`radancy`: un fallo en la página 0 sigue lanzando error (board muerto), pero un fallo en una página posterior conserva los resultados parciales.
- **Los chips de filtro de `#/scan` ya se pueden operar con teclado** (WCAG 2.1.1) — los chips de faceta (y el chip "borrar") eran `span` con un manejador de clic pero sin `tabindex` ni rol, así que los usuarios de teclado y lector de pantalla no podían alcanzarlos ni activarlos. Ahora llevan `role="button"`, `tabindex="0"`, `aria-pressed` y activación con Intro/Espacio.
- **Tres cadenas en inglés codificadas de forma fija ya están localizadas** — el tooltip de la insignia de confianza de `#/scan`, la cabecera de columna de reubicación de `#/scan` y la cabecera de puntuación de `#/dashboard` eran literales sueltos que la puerta de paridad i18n no podía detectar (nunca fueron claves), así que permanecían en inglés en todos los idiomas que no fueran el inglés. Ahora son `scan.trustTip` + `scan.col.reloc` (2 claves nuevas) más una reutilización de `track.col.score`, con una comprobación estática de código fuente.

## [1.134.0] — 2026-08-05

Paridad con career-ops padre **v1.25.0**.

### Añadido
- **Nueva fuente de escaneo: getManfred** (`manfred`) — un feed de todo el board de puestos tecnológicos españoles/UE con salarios publicados, desde `www.getmanfred.com/api/v2/public/offers` (sin autenticación, anclado a host + solo HTTPS, catálogo completo en una sola petición). Fuente + adaptador + una suite aislada para CI (`tests/sources-manfred.test.mjs`); el registro ahora son 73 fuentes = 68 en inglés + 5 en ruso (`ALL_ADAPTERS` 68). Aparece en el filtro de Fuente de `#/scan` y en la landing de cvstart.org.

### Corregido
- **El feed de a16z Speedrun truncaba silenciosamente a 50 empleos** (#2404) — el feed limita una página a 50, pero la fuente solicitaba `PER_PAGE = 100`, así que la paginación se detenía tras la primera página. Corregido a 50.
- **Los boards muertos ahora lanzan un error en vez de leerse como "en vivo pero vacíos"** (#2379) — `cryptocurrencyjobs`, `phenom`, `radancy`, `successfactors`: un fallo de descarga en el que ninguna petición llega a resolverse ahora lanza un error (de modo que la salud de `#/portals` y el escaneo registran un fallo real), en vez de silenciarlo como una lista vacía; un fallo a mitad de escaneo tras al menos un éxito conserva los resultados parciales.
- **workable ahora usa la API pública de widget** (#5ab8425) — cambiado a `apply.workable.com/api/v1/widget/accounts/<slug>`, que devuelve el listado completo de publicaciones de una cuenta grande en una sola petición, de modo que las cuentas grandes ya no se truncan.

### Notas
- No portado (exclusivo de CLI o no reflejado en web-ui): la reescritura de rendimiento por agrupación de títulos de detect-reposts #2389; las correcciones de clave de empresa Unicode (la deduplicación del tracker propio de web-ui ya es segura para no-latinos); `scan --since`; `cv-facts`; la pasada de auditoría de plantilla de CV / PDF; `doctor`; la directiva de contenido no confiable de los modos.

## [1.133.1] — 2026-08-02

### Corregido
- **`#/funded` (Empresas financiadas) ahora renderiza resultados** — dos errores hacían que la tabla mostrara siempre "no hay empresas financiadas" incluso cuando el `company-funded.mjs` del padre devolvía una lista completa. (1) La vista leía los resultados bajo `res.candidates`, pero el padre los emite bajo `companies` (cada una `{ company, amount, round, funding: { sources: [{ source, url, observed_date }] } }`); el cliente ahora lee la clave correcta y mapea la forma real de la evidencia. (2) La tabla de resultados pasaba sus celdas a `UI.el('tr', {}, …)` como argumentos variádicos, pero `UI.el(tag, attrs, children)` espera `children` como un único nodo o un array, así que solo se renderizaba la primera columna (Empresa) — las celdas ahora se pasan como un array. Verificado en un navegador real: 11 empresas de los cuatro feeds se renderizan con las columnas Empresa / Señal de financiación / Fuente / Fecha y enlaces de evidencia funcionales, cero errores de consola. Un resultado vacío ahora también muestra el diagnóstico por fuente, de modo que un día tranquilo de noticias se distingue de un feed bloqueado.
- Guardas de regresión en `tests/parity-routes-v1133.test.mjs`: el script simulado del padre ahora emite la forma real de salida `companies` (el fixture original reflejaba la forma incorrecta `candidates` — la razón exacta por la que el error se publicó con la suite en verde), más comprobaciones estáticas de que `funded.js` lee `res.companies` (nunca `res.candidates`) y construye las filas de la tabla con hijos en forma de array (+1 → 2144).

## [1.133.0] — 2026-08-01

### Añadido
- **Descubrimiento de empresas financiadas (`#/funded`, paridad con el padre #2117)** — una nueva vista de solo lectura que retransmite el `company-funded.mjs` del career-ops padre vía `GET /api/company-funded`: una lista de revisión previa de empresas recientemente financiadas, descubiertas a partir de feeds de financiación públicos y anclados a su host (TechCrunch, PR Newswire, The Guardian, Hacker News). El relé ejecuta el script con `--json --dry-run` (JSON a stdout, sin escrituras en disco), nunca hila la entrada del usuario hacia `--sources`, lleva limitación de tasa, y se activa por el usuario (un botón Descubrir, nunca al montar). Nuevo módulo de ruta `server/lib/routes/funded.mjs` + `public/js/views/funded.js`, bajo Búsqueda.
- **Resumen semanal de entrevistas (`#/interview-digest`, paridad con el padre #2129/#2130)** — una nueva vista de solo lectura que retransmite el `weekly-digest.mjs` del padre, de cero-LLM, vía `GET /api/interview/weekly-digest`: un resumen mecánico de las notas de sesión de entrevista — con qué empresas y rondas entrevistaste esta semana, competencias recurrentes, y brechas abiertas (best-effort). El rango opcional `?from=&to=` solo se hila cuando AMBOS son `YYYY-MM-DD` válidos; un rango vacío es un resumen `available:true` válido. Añadido a `server/lib/routes/interview.mjs` + `public/js/views/interview-digest.js`, bajo Analítica.
- Ambos relés siguen el contrato establecido de degradación segura `available:false` cuando el script del padre está ausente (CI, instalaciones independientes). 26 nuevas claves i18n ×17 idiomas; suite aislada para CI `tests/parity-routes-v1133.test.mjs` (+5 → 2143).

### Notas
- El career-ops padre avanzó más allá de v1.24.0 con la página Follow-up Tracker de la app Next.js `web/` (#1422) y el renderizado de PDF en el backend (#2182) — no portado: web-ui ya tiene su propio relé de seguimiento y sus propios runners de PDF, y el endurecimiento subyacente de `followup-cadence.mjs` llega gratis vía el relé shell-out. Los cambios de `set-status.mjs` / `tracker-utils.mjs` son internos de CLI y no se reflejan.

## [1.132.0] — 2026-07-31

### Cambiado
- **El subsistema de renderizado de resultados de `#/scan` se extrae a `public/js/lib/scan-results.js`** (amortización de la deuda del contrato de tamaño de archivo — `public/js/views/scan.js` había crecido hasta ~1254 LOC). El subsistema — `renderResults`, `buildChipRow`, los constructores de fila/faceta, los pintores de opciones y el espejo del registro `FALLBACK_SOURCES` — pasa a una fábrica `window.ScanResults.create(ctx)` que encierra un objeto de contexto que le proporciona la vista. **Sin cambio de comportamiento** — las funciones se movieron literalmente y sus variables de cierre se recablearon a `ctx.*`; `scan.js` ahora tiene ~906 LOC (se prevé una segunda pasada de extracción hacia el objetivo de 800 LOC).
- **Nueva puerta de regresión en el navegador** — `tests/playwright-scan-filters.mjs` siembra un `data/last-scan.json` prefabricado y ejercita cada filtro de `#/scan`, verificando recuentos de fila exactos, de modo que la extracción queda comprobada contra el comportamiento real del navegador.
- **Banner del README simplificado** — el largo muro narrativo de "Última versión" por versión se retira en favor de un resumen de una línea + un enlace al registro de cambios completo (este archivo).

## [1.131.2] — 2026-07-31

### Cambiado
- **División de `app.css` en tres hojas de estilo ordenadas** (deuda de contrato de tamaño de archivo — el archivo único había crecido hasta ~1990 LOC, muy por encima del límite estricto de 800 LOC). Ahora es `app.css` (~672 — accesibilidad, tokens de diseño/tema, barra lateral, contenido principal, botones, content-shell), **`components.css`** (~595 — tarjetas, grids, paginador, badges, tablas, formularios, log/consola, markdown, selector de idioma, filtro de chips, banner de conexión) y **`overlays.css`** (~737 — toast, cajón de notificaciones, modal, misceláneo/responsive, el espejo `[dir="rtl"]`, docs-fab, usage-hud), cada una dentro del límite estricto.
  - El corte es **contiguo y en orden**, de modo que la cascada es **byte a byte idéntica** al archivo previo a la división; `index.html` carga las tres como `<link>` ordenados. **Sin cambio de comportamiento, marcado ni i18n.**
  - Los tests que verifican CSS ahora leen la concatenación mediante un helper compartido `tests/helpers/css.mjs::loadAppCss()`. El nuevo `tests/css-modularization.test.mjs` fija la división (los archivos existen · cada uno ≤ 800 LOC · el orden de enlaces de index.html) → suite **2138**. Verificado en el navegador: las tres hojas de estilo se parsean y sus reglas se aplican.

## [1.131.1] — 2026-07-31

### Corregido
- **Consistencia del anclaje de host de los adaptadores en las dos fuentes de v1.130.0** (seguimientos de la revisión de código, defensa en profundidad; sin cambio de comportamiento para entradas válidas):
  - El adaptador **`a16z-speedrun-talent`** ahora revalida la anulación `api:` / `a16z-speedrun-talent:` en `buildEndpoint` (HTTPS + host exacto `speedrun-talent-network.com`) y recurre al feed canónico cuando falla — paridad con el adaptador `cryptocurrencyjobs`, de modo que un valor de host distinto nunca llega a la ranura de descarga (antes dependía únicamente de la comprobación `assertSpeedrunUrl` en el momento de la descarga). La comprobación de host exacto es ahora una única `SPEEDRUN_TALENT_HOST_RE` exportada, compartida por la comprobación y el adaptador.
  - El analizador de **`cryptocurrencyjobs`** — `cleanUrl` ahora usa la misma comprobación de host por coincidencia exacta que `assertCryptocurrencyJobsUrl` y la anulación del adaptador (antes era `endsWith`, que aceptaba subdominios). El analizador nunca es más permisivo que la comprobación SSRF: un enlace de elemento `sub.cryptocurrencyjobs.co` se descarta.
  - +2 tests → suite **2135**.

## [1.131.0] — 2026-07-31

### Añadido
- **Tablero de pestañas de etapa CRM en `#/tracker`** (portado desde la vista `/pipeline` de la app web del padre). La barra de chips de embudo y el desplegable de estado del tracker se sustituyen por una **franja de pestañas de etapa**: una pestaña **All** más una por cada estado canónico —**Evaluated · Applied · Responded · Interview · Offer · Rejected · Discarded · SKIP · Hired**— cada una mostrando un recuento en vivo de todo el historial, **incluidas las etapas con recuento cero** para que el embudo completo sea siempre visible (el aspecto CRM). La pestaña activa controla el filtro; volver a pulsarla la limpia de vuelta a All. Las filas conservan su tono de puntuación, legitimidad, PDF e informe, y la celda de empresa ahora muestra un logo de marca cuando los logos están activados (desactivado por defecto → cero peticiones adicionales).
  - Nueva ruta de solo lectura **`GET /api/tracker/stages`** devuelve el embudo canónico (etiquetas en orden) + un mapa de plegado de alias, obtenido de `server/lib/states.mjs` (`templates/states.yml`, con el fallback integrado) — así el cliente **nunca fija de forma hardcodeada la whitelist de estados**. La respuesta legacy de `GET /api/tracker` sin parámetros no cambia (`{ rows }` solamente).
  - Nueva librería de cliente pura y con tests unitarios **`public/js/lib/tracker-stages.js`** agrupa las filas según las etapas del servidor, tolerando negrita markdown perdida y alias localizados (p. ej. `aplicado` → `Applied`). Las pestañas son accesibles (role tablist/tab, aria-selected, área táctil ≥44 px, recuentos en el nombre accesible de cada pestaña). Sin nuevas claves i18n. Suite **2133**.

## [1.130.0] — 2026-07-31

### Añadido
- **Dos nuevas fuentes de escaneo portadas del career-ops padre v1.24.0** (en proceso, sin nuevas dependencias; ambas aparecen en el filtro de Fuente de `#/scan` y en la landing de cvstart.org):
  - **a16z Speedrun** (`a16z-speedrun-talent`, #2231) — el feed JSON de todo el board de la *red de talento* de a16z Speedrun. Fijado al host `speedrun-talent-network.com`, solo HTTPS, paginación 0-indexada con tope de páginas, hilo de `q`/config por empresa, fail-soft.
  - **Cryptocurrency Jobs** (`cryptocurrencyjobs`) — la bolsa de empleo Web3 `cryptocurrencyjobs.co`, ingerida vía su feed público RSS 2.0 (sin autenticación). Decodificación de entidades XML en dos pasadas, ofertas solo remotas, empleador extraído de la cola del título `"… at <Company>"`.
  - El registro total ahora es **72 fuentes = 67 en inglés + 5 en ruso** (`ALL_ADAPTERS` = 67 adaptadores de portales en inglés).

### Corregido
- **`echojobs` — los puestos híbridos siguen siendo distinguibles del remoto** (refleja el #2258 del padre). Un marcador `hybrid` insensible a mayúsculas ahora produce `"<Ciudad> · Híbrido"` (o un simple `Híbrido` cuando no hay ciudad) y `workplaceType: 'Hybrid'`, en vez de colapsarse en `Remote`.
- **`radancy` — marcado legacy de TalentBrew + transporte de fragmento de resultados JSON** (refleja el a3e6df9 del padre), condicionado a un `opts.fetchJson` inyectable.

### Notas
- **No portado — funcionalidades del padre exclusivas de CLI.** La amplia superficie CLI/modos de career-ops v1.24.0 se mantiene fuera de web-ui, que es un visor + escritura ligera, no un host de modos: las tablas de cumplimiento/jurisdicción, la agenda de contactos + vCard, el debrief de transcripción de entrevistas / detección de plataforma de llamada, el cambio de estado del ledger, el registro de resultados, el triaje en dos pasadas, jd-similarity, el esquema versionado de artefacto de CV por postulación, la detección doctor de Playwright-MCP, y `portals/fix-slugs.mjs`. Los cambios de orquestación de escaneo que viven en el `scan.mjs` del padre —el escáner Playwright de Interamt.de, el barrido completo reverse-ATS de iCIMS, el filtro de elegibilidad por país remoto, el espaciado de búsquedas DNS, la deduplicación `rltr` de StepStone, y la columna de empresa normalizada en el historial de escaneo— no aplican: web-ui ejecuta los escáneres EN/RU en proceso y no invoca `scan.mjs`.
- **Ya cubierto.** La corrección de plegado de acentos de `role-matcher` (#2209) se portó en v1.127.0, así que aquí es un no-op.

## [1.129.1] — 2026-07-29

### Corregido
- **Seguimientos de la revisión de IA sobre los ports web de v1.128/v1.129** (todos consultivos, corregidos en origen): precedencia de nivel en `job-facets.js` (un modificador explícito ahora gana a una palabra de gestión — `Senior Engineering Manager` → `senior`, antes `lead`); el fallback de `states.mjs` ya no se fija (una lectura correcta se memoiza, el fallback se devuelve sin caché, así un padre momentáneamente no disponible al arranque se relee después) y avisa (`console.warn`) ante un archivo presente pero malformado; `score-tone.js` — una fila sin puntuación es neutral (`muted`), no roja; `domainFromName()` omite slugs no-ASCII antes de `/api/logo`; +una comprobación de aislamiento en `tests/states.test.mjs`. +4 tests → **2073**.

## [1.129.0] — 2026-07-29

### Añadido
- **Faceta de nivel + columna de antigüedad en `#/scan`** — la librería `job-facets.js` de v1.128.0 ya está integrada en la UI de escaneo (antes solo lógica). Un nuevo desplegable **Nivel** clasifica el título de cada oferta en lead/staff/senior/mid/junior/becario (`JobFacets.seniorityFromTitle`) y se autocompleta con lo que hay en los resultados —como la faceta de País—; los títulos sin palabra de nivel siempre pasan. Se conserva en búsquedas guardadas, Restablecer y Aplicar. La tabla gana una columna **Nivel** (badge) y una columna **Antigüedad** sin tokens (`hoy` / `Nd`, de `JobFacets.daysSince`). 12 claves i18n ×17, +3 tests → **2069**.

## [1.128.0] — 2026-07-29

### Añadido
- **Cuatro soluciones portadas de la propia web app del padre (`../web/`, Next.js)**, reimplementadas en JS vanilla/ESM, sin nuevas dependencias: (1) `server/lib/states.mjs` lee `templates/states.yml` en vivo como vocabulario canónico de estados del tracker (con fallback para CI) — elimina el re-sync manual del whitelist cada release; POST pliega alias (español/legacy) al rótulo canónico, el funnel de GET agrupa por estado canónico; (2) logos de empresa en filas con host ATS vía `domainFromName()` (~90 marcas→dominio) antes del avatar de letra; (3) `score-tone.js` — tono de puntuación de 4 niveles (≥4.2/3.8/3.0 + fallback de letra); (4) `job-facets.js` — facetas seniority/source/days. +21 tests.

### Notas
- No portado (solo concepto): la capa de acciones agénticas del padre (`actions/registry.ts` + `api/assistant/route.ts`) — plano para cuando `docs-fab` pase de chat de ayuda a copiloto. Sin nuevas fuentes (registro **70**), sin cambios i18n/help.

## [1.127.0] — 2026-07-29

### Añadido
- **Tres nuevas fuentes de escaneo (paridad con career-ops v1.23.0)** — el registro ahora trae **70 adaptadores (65 EN + 5 RU)**: **Flowxtra** (agregador global sin auth), **VDAB** (API por palabra clave del servicio público de empleo flamenco) e **iCIMS** (portales `careers-<tenant>.icims.com`, distinto de `jibeapply`). Además **Cursor** vuelve al roster de CLIs (parent #2115): `cli-detect` ahora detecta `cursor` (**10 herramientas**) y el roster se restaura en help/README/config ×17.

### Corregido
- **agenticjobs** pasó de scraping HTML a la API REST (#2167); **Greenhouse** recupera la ciudad del endpoint `/offices` cuando `location.name` es solo un modelo de trabajo (#2104); paridad de **role-matcher** (#1933/#2164/#2009: prefijo MTS, base `product`, plegado de acentos, desacuerdo sub-baseline).

### Notas
- **No portado.** El grueso de v1.23.0 es superficie CLI/dashboard sin uso en web-ui (batch-tailor, discover-ats, modos NL/PT, temas de PDF, dashboard Go, updater/doctor); los scripts relayados no requieren cambios. VERSION del padre → **1.23.0**.

## [1.126.1] — 2026-07-25

### Corregido
- **Dos puntos de deriva del roster de CLI que el resync de v1.126.0 omitió** — (1) el intro de la pestaña **API keys** de `#/config` (`config.providerModelNote`, i18n ×17) listaba solo 7 CLIs — ahora **Antigravity** y **Grok Build** se insertan tras OpenCode; (2) una segunda fila de tabla comparativa en la guía de ayuda (×17) y el help del sitio (construido en CI) aún decían `Inside Claude Code / Codex / Cursor / Gemini CLI` — el conjunto obsoleto con **Cursor** — ahora el roster completo. Ambos usaban separadores barra/punto medio que los patrones del barrido v1.126.0 no cubrían. Snapshot i18n regenerado; suite sigue en **1969**.

## [1.126.0] — 2026-07-25

### Añadido
- **La pestaña de herramientas AI CLI ahora detecta las 8 CLIs de primera clase de career-ops** — el roster de `#/config` se sincronizó con `docs/SUPPORTED_CLIS.md` del padre: `server/lib/routes/cli-detect.mjs` gana **Grok Build CLI** (`grok`) y **Kimi CLI** (`kimi`), y Antigravity ahora prueba primero su binario canónico `agy`. El escaneo de PATH de solo lectura reporta ahora **9 herramientas**; sigue sin ejecutar ningún binario encontrado.

### Cambiado
- **Resincronización de la documentación con career-ops.org/docs** — se reconcilió cada superficie de docs con las páginas vivas del padre (leídas las 31). El roster canónico de asistentes IA (help ×17 + README ×17) lista ahora las 8 CLIs de primera clase — Claude Code, Codex, OpenCode, Antigravity CLI, Grok Build CLI, Qwen Code, Kimi, GitHub Copilot CLI — más Gemini CLI (wrapper heredado). Los paquetes de ayuda mantienen su estructura de 29 H2 / 105 H3.

## [1.125.4] — 2026-07-23

### Cambiado
- **dependencias de site** (dependabot #151–#153) — `sharp` 0.34.5→0.35.3, `svgo` 4.0.1→4.0.2, `fast-uri` (dev) 3.1.3→3.1.4 en `site/`; build de Astro verde, sin impacto en SPA/servidor.

### Notas
- **Barrido de paridad con el padre (career-ops `37d17ec..254764a`, post-v1.22.0)** — nada que portar: el guard de fila errónea de `set-status` (#2108) es solo CLI (en web-ui las filas del tracker se seleccionan explícitamente y ninguna ruta invoca `set-status.mjs`), el Risk Summary de modos localizados (#2109) toca archivos `modes/<lang>/` que web-ui nunca lee (solo `modes/*.md` de nivel superior), la verificación de manifiesto de `update-system` (#2111) es solo del actualizador, y el resto son docs del padre (README turco, SIGNATURES ×4, SCRIPTS.md, acentos es). El VERSION del padre sigue en **1.22.0** — `parentVersion` sin cambios.

## [1.125.3] — 2026-07-23

### Corregido
- **Los prompts LLM en danés e hindi respondían en inglés** (reportado por un usuario) — `LOCALE_NAMES` y los cinco bloques de `SCAFFOLD_STRINGS` en `server/lib/prompts.mjs` nunca se ampliaron para `da` ni `hi`, por lo que `resolveLocale()` caía a `en` y cada prompt de IA — deep research (en vivo y manual), modos, evaluación, entrevista, networking, CV Studio — perdía su directiva `# Output language` en esos dos idiomas. Ahora ambos son de primera clase: directiva de idioma + andamiaje localizado. La barrera de regresión en `tests/locale-scaffold.test.mjs` ahora recorre la lista canónica de 17 locales en lugar de una lista fija de 12, y una nueva verificación estructural falla si cualquier clave de andamiaje cae al inglés — un futuro locale que omita `prompts.mjs` ya no puede publicarse (+12 pruebas, la suite ahora **1969**).

## [1.125.2] — 2026-07-22

### Corregido
- **Deep research con Gemini: HTTP 502 (`MALFORMED_FUNCTION_CALL`)** (#145, contribución de [@Alien10140](https://github.com/Alien10140)) — el prompt en vivo de `/api/deep` pedía al modelo «Use WebFetch / WebSearch» y guardar el informe en un archivo, pero los proveedores de API sin herramientas no tienen canal de tools; Gemini respondía con una llamada a función en lugar de texto, lo que aparecía como un 502 vacío. `buildDeepPrompt` y `bundleProjectContext` aceptan ahora un flag `headless`: las ejecuciones en vivo (Anthropic/Gemini/cascada de respaldo) reciben un prompt sin herramientas que redacta el informe desde el contexto insertado, mientras que el prompt para copiar en Claude Code conserva sus instrucciones de herramientas. +1 test en `tests/critical-fixes.test.mjs`.

### Cambiado
- **Modelos por defecto de Gemini actualizados más allá del obsoleto `gemini-2.0-flash`** (#144, contribución de [@Alien10140](https://github.com/Alien10140)) — el desplegable de Configuración, el fallback del servidor en `gemini.mjs` (que discrepaba en silencio con la pista), la cadena de respaldo de OpenRouter, `config.geminiModelHint` ×17 y la guía de ayuda ×17 nombran ahora **`gemini-3.6-flash`**. La nueva puerta anti-deriva `tests/gemini-default-model.test.mjs` (+5 tests) fija todas las superficies al mismo literal — la suite llega a **1957 tests**.

## [1.125.1] — 2026-07-21

### Corregido
- **SuccessFactors: los tenants RMK multimarca conservan su ruta de marca** (padre #2099, tras v1.22.0) — las empresas holding que gestionan varias marcas adquiridas desde una única instancia RMK compartida las distinguen mediante un segmento de ruta (`careers.nemetschek.com/Bluebeam/` frente a `…/Vectorworks/`); el adaptador solía colapsar la URL configurada a su origen, escaneando en silencio las ofertas de la marca matriz. El endpoint ahora conserva el prefijo de marca, eliminando solo un segmento final `/search/` o `/tile-search-results/` para que nada se duplique nunca sobre sí mismo; los tenants de dominio único quedan intactos byte a byte. Nuevo helper exportado `resolveTenantBase` + 1 bloque de test portado en `tests/sources-successfactors.test.mjs`.


## [1.125.0] — 2026-07-21

### Añadido
- **cvstart.org: sección "Fuentes de empleo" en la landing** — una nueva sección entre las capturas de pantalla y la comparativa lista **las 67 fuentes de escaneo como chips pulsables** (62 portales/ATS en inglés + los 5 portales rusos bajo su propio subtítulo), cada uno enlazado al sitio público de la fuente. La lista se sincroniza con el registro de adaptadores en vivo durante el build (`sync-assets.mjs` → `facts.sources`), de modo que nunca puede desincronizarse de la app; un mapa de enlaces seleccionado en `Sources.astro` queda protegido por la nueva `tests/site-sources.test.mjs`. La navegación de cabecera ganó un ancla **Fuentes**; 4 nuevas claves i18n del sitio ×17. También se corrigió la lista `inLanguage` del JSON-LD de la landing, a la que todavía le faltaba `hi`.


## [1.124.0] — 2026-07-21

### Añadido
- **Cinco fuentes de escaneo** (paridad con el padre v1.22.0, #1808/#1572/#2024/#2055) — **Welcome to the Jungle** (API JSON de todo el board), **Agentic Engineering Jobs** (portal de ingeniería agéntica/IA), **Jobvite** (ATS por tenant sin autenticación), **Gem** (ATS por tenant) y **Alibaba Group** (API JSON de carreras, patrón Meituan/Tencent). Cada una es un par fuente + adaptador anclado a su host, aislado para CI; el registro ahora ofrece **67 adaptadores (62 EN + 5 RU)**; el desplegable de origen de `#/scan` y su comprobación de desincronización quedan actualizados; cinco nuevas suites `tests/sources-{wttj,agenticjobs,jobvite,gem,alibaba}.test.mjs`.

### Corregido
- **Arbeitsagentur: remoto a nivel nacional solo cuando `homeofficetyp` es `VOLLSTAENDIG`** (padre #1981) — la consulta `homeoffice=nv_true` también devuelve puestos híbridos, así que ahora el filtro de remoto confirma cada resultado contra el endpoint de detalle de la oferta en lotes pequeños y falla de forma segura (un error de consulta conserva la ciudad real de la oferta, de modo que los filtros de ubicación siguen aplicándose).
- **SmartRecruiters: las URL públicas de las ofertas se construían sin `/postings/`** (padre #2047) — los enlaces ahora llevan a la página pública de la oferta en vez de un 404, para los tenants cuyo sitio público omite el segmento.

### Notas
- El padre v1.22.0 también incorporó cambios del lado del CLI que la interfaz web no invoca o ya cubre: la plantilla de CV en chino simplificado (zh-CN) + la tipografía del PDF, el modo `/expand`, los ajustes de caché de prompts de los proveedores (Gemini/OpenAI/Ollama), el desglose de tokens por paso (la interfaz web tiene su propio medidor de uso), la serialización con bloqueo de escritura del tracker (la interfaz web enruta las escrituras a través de `withFileLock` desde la v1.21), los indicadores `visa_filter` + fecha de publicación absoluta del CLI de escaneo (la interfaz web tiene su propio filtro "Publicado hace" por antigüedad), y la siembra de deduplicación de fuentes vistas (el escáner de la interfaz web mantiene su propia deduplicación de historial de escaneo).

## [1.123.0] — 2026-07-17

### Añadido
- **Fuente de escaneo Oracle Recruiting Cloud** (paridad con el padre v1.21.0, #1929) — la API REST `recruitingCEJobRequisitions` sin autenticación de los portales de empleo de Oracle Fusion/ORC (JPMorgan Chase, Oracle, BNY Mellon, American Express, Honeywell…): anclada al host `*.fa[.<región>][.ocs].oraclecloud.com`, el número de sitio se resuelve a partir del `careers_url` de cada empresa seguida, paginación por offset con un tope duro de páginas, y cabeceras tipo navegador conscientes del WAF. El registro ahora ofrece **62 adaptadores (57 EN + 5 RU)**; el desplegable de origen de `#/scan` y su comprobación de desincronización quedan actualizados; nueva suite aislada para CI `tests/sources-oraclecloud.test.mjs`.

### Corregido
- **Detector de reposts: los títulos base se mantienen distintos de sus variantes con sufijo especializado** (padre #1922) — «Senior Analytics Engineer» ya no se agrupa con «Senior Analytics Engineer, People Analytics»: cuando los tokens de un título son un subconjunto estricto de los del otro y el token adicional es una especialización real (no una palabra genérica), ambos se tratan como vacantes publicables por separado. Las anotaciones de repost («(Repost)», «relisted») ahora se filtran como ruido léxico. +2 aserciones en `tests/detect-reposts.test.mjs`.

### Notas
- El padre v1.21.0 también incorporó cambios del lado del CLI que la interfaz web no invoca o ya cubre: el aviso de reaplicación a empresas repetidas (la interfaz web tiene su propio período de enfriamiento de reaplicación desde la v1.84.0), las opciones `--format`/`--report` de la carta de presentación, los modos de prompt de entrevista de señal de alerta / inteligencia del panel / no-show, la persistencia de señales de confianza y de salud de portales del escaneo (la interfaz web ejecuta su propio escáner en proceso con `trust-validator` y la página de salud de Portales), y las extensiones de stats/salary-gap (retransmitidas de solo lectura y con fallback silencioso).

## [1.122.0] — 2026-07-16

### Añadido
- **Hindi (हिन्दी) — el 17.º idioma** — diccionario completo de la interfaz (~1110 claves), la guía de ayuda integrada completa (paridad de 29 H2 / 105 H3), `README.hi.md`, un nuevo `CHANGELOG.hi.md` (que empieza en la v1.122.0, siguiendo el precedente de de/it/tr), las páginas de landing + Metodología/Licencia/Historial de cambios/Ayuda de cvstart.org, el selector de idioma (🇮🇳), la autodetección del idioma del navegador, y una captura de pantalla del dashboard localizada. Todas las comprobaciones de paridad ×16 ahora se ejecutan ×17: paridad del diccionario i18n + snapshot, comprobaciones de paridad H2/H3 de la ayuda, paridad del CHANGELOG, `check-i18n` del sitio, y el barrido de locales de Playwright.

## [1.121.0] — 2026-07-16

### Añadido
- **cvstart.org: páginas de Metodología, Licencia e Historial de cambios** — la landing suma tres secciones nuevas en los 16 idiomas, junto al bloque de Comparativa ya existente: **/methodology/** (la rúbrica de puntuación de seis dimensiones de 0,0 a 5,0, el umbral de 4,0 para postular y las reglas que nunca se rompen — un resumen localizado de [career-ops.org/methodology](https://career-ops.org/methodology)), **/license/** (el texto canónico de la licencia MIT con la referencia a NOTICE.md), y **/changelog/** (este mismo archivo, renderizado por locale a partir de los 16 CHANGELOG traducidos del repositorio). Nueva entrada **Metodología** en la cabecera y enlaces de Recursos en el pie; `sync-assets.mjs` ahora sincroniza el CHANGELOG ×16 y la LICENSE dentro del sitio en tiempo de compilación, de forma que las páginas nunca puedan desincronizarse del repositorio.
- **Enlaces a la metodología en toda la documentación** — el README (los 16 idiomas), la lista canónica del §1 de la guía de ayuda integrada (los 16 idiomas) y la wiki ahora enlazan [career-ops.org/methodology](https://career-ops.org/methodology) (además de la FAQ y el glosario) junto a las guías ya existentes de [career-ops.org/docs](https://career-ops.org/docs).

### Cambiado
- Se refrescaron el banner de versión y los badges del README (1850 tests, versión v1.121.0) — el banner seguía anunciando la v1.119.5.

## [1.120.0] — 2026-07-16

### Añadido
- **El manifiesto de CareerOps** (paridad con el padre v1.20.0) — el proyecto padre publicó el Manifiesto de CareerOps (`MANIFESTO.md` · [career-ops.org/manifesto](https://career-ops.org/manifesto)) y ahora lo muestra desde su README, el actualizador y el dashboard de Go. La interfaz web hace lo propio: un nuevo enlace en el pie de la barra lateral abre la página del manifiesto (nueva clave i18n `footer.manifesto` en los 16 locales), la guía de ayuda integrada suma el §29 «El manifiesto de CareerOps» en los 16 idiomas, el README explica qué es el manifiesto y cómo firmarlo, y el pie de la landing de cvstart.org también lo enlaza.

### Notas
- El padre v1.20.0 también corrigió la supresión de habilidades ya conocidas en el modo dirigido de `upskill`, silenció dotenv para que la salida stdout de `scan --json` siga siendo parseable, y arregló la plantilla HTML del CV para que la cabecera de un puesto se mantenga junto a sus puntos — superficies del lado del CLI en las que la interfaz web no interviene; no fue necesario ningún cambio de código en web-ui.

## [1.119.5] — 2026-07-13

### Corregido
- **El botón de idioma de la landing ya no se parte** — con las banderas de v1.119.2 la etiqueta del selector en la cabecera (p. ej. «🇷🇺 Русский») podía romperse hasta en tres líneas en anchos de escritorio estrechos; la etiqueta del selector y todas las opciones del desplegable llevan ahora `whitespace-nowrap` — bandera + endónimo siempre en una línea. La lista de idiomas del pie pasó de una cuadrícula rígida de dos columnas a una fila envolvente de elementos de una línea — «🇧🇷 Português (Brasil)» tampoco se parte ya a mitad de nombre.

## [1.119.4] — 2026-07-13

### Cambiado
- **LICENSE nombra al autor** — la línea de copyright ahora dice: *Sergei Emelianov (Fighter90) <https://sergey-cv.com> and career-ops-ui contributors* (texto MIT canónico intacto). Un nuevo **NOTICE.md** detalla el licenciamiento: quién posee el copyright, qué cubre exactamente la concesión MIT (código, docs, traducciones, la landing, la wiki), qué NO cubre (tus datos en runtime, el proyecto padre, el contenido de las bolsas de empleo, las marcas), la tabla de componentes de terceros (express/js-yaml — MIT; Astro/Tailwind — MIT; las fuentes Figtree y JetBrains Mono — SIL OFL 1.1; sharp — Apache-2.0) y una línea de atribución opcional.

## [1.119.3] — 2026-07-13

### Añadido
- **SECURITY.md** — la política de seguridad a la que apuntaba CONTRIBUTING ahora existe: versiones soportadas, flujo de reporte privado (el repo tiene **habilitado el private vulnerability reporting** de GitHub — pestaña Security → «Report a vulnerability»), el modelo de amenazas para una app de un solo usuario en localhost (en alcance: XSS vía ofertas hostiles / SSRF / path traversal / fuga de secretos / debilitamiento de CSP; fuera de alcance: DoS a tu propio localhost y problemas del proyecto padre) y la línea base de hardening para revisores.

## [1.119.2] — 2026-07-13

### Añadido
- **CONTRIBUTING.md** — la guía del contribuidor que la landing y el README enlazaban desde siempre ahora existe: instalación, mapa del proyecto, las reglas duras de seguridad/no-build, niveles de testing, el walkthrough de los «dos registros» para añadir una fuente de escaneo, el contrato i18n ×16, convenciones de commits/PR y el proceso de release.
- **Banderas de idiomas en la landing** — el selector de idiomas de cvstart.org, la cuadrícula de idiomas del pie y el banner «lee en tu idioma» ahora muestran la bandera de cada locale junto a su endónimo (el mismo set de indicadores regionales que el `<select>` de idioma de la app; degrada a letras de región donde faltan los glifos de bandera).
- **Arreglos del pie de la landing** — el enlace muerto a Discussions (la función no está habilitada en el repo) ahora apunta a la **wiki** del proyecto, y el pie acredita al autor: **Sergei Emelianov** ([sergey-cv.com](https://sergey-cv.com/) · [LinkedIn](https://www.linkedin.com/in/sergey-emelyanov-in-job/)).

## [1.119.1] — 2026-07-13

### Corregido
- **El filtro de fuentes de `#/scan` alcanzó al registro** — la lista estática `FALLBACK_SOURCES` tras el desplegable Source (usada solo cuando `GET /api/scan/sources` no responde) llevaba rezagada en silencio desde v1.87.0: faltaban 20 proveedores en el fallback offline (Amazon, Avature, SAP SuccessFactors, Get on Board, Dassault Systèmes, beesite, HigherEdJobs, JibeApply (iCIMS), softgarden, Cornerstone, Phenom, Radancy, Deutsche Bahn, EchoJobs, TKMS, Heckler & Koch, Rheinmetall, LaraJobs y los nuevos Meituan / Tencent). Sincronizada con los **61** y ahora protegida por un test de deriva que rompe la CI si la lista del cliente diverge del registro del servidor (valores Y etiquetas). +1 test (**1845**).

## [1.119.0] — 2026-07-13

Paridad con el career-ops padre **v1.19.0** + refresco de la landing cvstart.org.

### Añadido
- **2 nuevos proveedores de escaneo** — Meituan (`zhaopin.meituan.com`) y Tencent (`careers.tencent.com`): las APIs JSON públicas sin autenticación de las bolsas tech chinas, detectadas por host o seleccionadas con un `provider:` explícito, con búsqueda del lado servidor por palabra clave, paginación y deduplicación por URL — ahora **61 adapters** (56 EN + 5 RU). +20 tests (**1844**).
- **Bloque de contribuidores en la landing** — cvstart.org muestra los avatares de todas las personas que aportaron código (API `/contributors` de GitHub en tiempo de build, bots filtrados), localizado en los 16 idiomas, con enlace al grafo completo de contribuidores.
- **Contador de estrellas de GitHub en vivo en la landing** — la insignia de la cabecera se refresca ahora del lado cliente desde la API de GitHub en cada visita (la instantánea de build queda como fallback), y una reconstrucción semanal programada de Pages mantiene frescos la instantánea y la lista de contribuidores; las llamadas a la API en CI van autenticadas con token.

### Corregido
- **Las peticiones Workday CXS llevan cabeceras de navegador** (padre #1813) — los tenants tras Cloudflare (visto en vivo: geico) responden 500 a peticiones sin UA/`accept-language`/`origin`/`referer` normales; el fetcher deriva ahora el origin y el slug del site desde la propia URL CXS. Las peticiones de Glints ganaron el mismo UA de navegador + origin/referer, ambos desde la constante compartida `BROWSER_LIKE_USER_AGENT` de `http-json.mjs`.

## [1.118.4] — 2026-07-10

### Corregido
- **Los escaneos de hh.ru devolvían 0 resultados desde una IP rusa (enlaces de subdominio regional)** — desde una IP residencial rusa, hh.ru redirige la búsqueda (302) a un subdominio regional (`sochi.hh.ru`, `spb.hh.ru`, …) y devuelve los enlaces de vacantes en ese subdominio. El parser buscaba el enlace del título con el host fijo `https://hh.ru/vacancy/` y no coincidía con **ninguno** de los regionales, así que un escaneo plenamente funcional registraba 0 en silencio. Ahora acepta cualquier host `*.hh.ru` (los anuncios en `adsrv.hh.ru/click?…` siguen excluidos — no tienen ruta `/vacancy/<id>`) y canonicaliza cada URL de resultado a `https://hh.ru/vacancy/<id>`. Verificado en vivo: 17 vacantes reales se parsean desde una página `sochi.hh.ru` que antes daba 0. +1 test (**1824**).

## [1.118.3] — 2026-07-10

### Corregido
- **hh.ru devolvía 0 resultados en silencio (interstitial de verificación de VPN)** — hh.ru ahora redirige con 302 a las redes que marca como VPN/proxy (IPs de datacenter) a un interstitial `/vpncheeck` (“VPN мешает работе сайта”) que responde **HTTP 200** sin ninguna tarjeta de vacante, por lo que el escaneo reportaba 0 sin error alguno. El escáner ahora detecta la redirección por la URL final de la respuesta, desactiva hh.ru durante el resto de la ejecución e imprime una pista honesta: el tráfico debe salir realmente por una IP residencial — un VPN/proxy a nivel de sistema puede seguir activo aunque el interruptor del navegador esté apagado. +1 test (**1823**).

## [1.118.2] — 2026-07-10

### Mantenimiento
- **Seguimiento del landing (#118)** — `site/README.md` reconciliado con Astro 7 (la mejora de seguridad de #116), import sin uso eliminado y **+4 guardas ejecutables** para los scripts de build del landing: la puerta de paridad i18n falla de forma demostrable con un diccionario roto y `sync-assets` nunca escribe fuera de `site/` — suite **1822**. Dos alertas de CodeQL resueltas (una corregida en el código, otra descartada como comportamiento previsto del build).

## [1.118.1] — 2026-07-10

### Corregido
- **Escaneo de hh.ru desde fuera de Rusia** — hh.ru ahora devuelve **HTTP 451** (bloqueo legal regional) a las IP no rusas en sus páginas públicas de búsqueda. El escáner trata el 451 como el 403: tras el primer bloqueo hh.ru se desactiva para el resto de la pasada con un mensaje honesto en el log que apunta a una IP rusa / salida VPN, sin desperdiciar las consultas restantes ni las demás fuentes RU. Ayuda §7 actualizada en los 16 idiomas. +1 prueba (**1818**).

## [1.118.0] — 2026-07-09

Paquete de paridad con el career-ops padre **v1.18.0**.

### Añadido
- **9 nuevos proveedores de escaneo** — Cornerstone OnDemand (`csod`), Phenom (`phenom`), Radancy (`radancy`), Deutsche Bahn (`deutschebahn`), EchoJobs (`echojobs`), TKMS (`tkms`), Heckler & Koch (`hecklerkoch`), Rheinmetall (`rheinmetall`), LaraJobs (`larajobs`) — ahora **54 adaptadores**. El adaptador de Lever además detecta tableros del tenant EU (`jobs.eu.lever.co`).
- **Estado `Hired` en el tracker** (paridad con `states.yml` del padre): las ofertas aceptadas tienen su propio estado canónico, una insignia celebratoria y un banner de «trabajo conseguido» en `#/tracker`; el embudo y las conversiones lo cuentan como avanzado por todas las etapas.
- **Pestaña Histórico en `#/stats`** — retransmisión de solo lectura del `stats.mjs` del padre (resumen histórico del tracker, tasas del embudo acumulado, totales del escáner, cobertura de portales) más observaciones de compensación de `salary-gap.mjs` (deseado vs anunciado vs real, por candidatura). Nuevas rutas `GET /api/stats/lifetime` y `GET /api/stats/salary-gap` — shell-outs de cero tokens, degradación segura `{available:false}` sin el proyecto padre.
- 28 nuevas claves i18n en los 16 idiomas; guía de ayuda §14/§26 actualizada en todos.

### Pruebas
- +38 pruebas unitarias (tres suites de paridad de proveedores + rutas de relé/estado) — **1817** en total.

## [1.117.2] — 2026-07-06

**Arreglo de tracker vacío para los shell-outs de paridad.** Los scripts del padre salen con código 1 y un JSON `{error}` estructurado cuando el tracker aún no tiene candidaturas; el tablero de seguimiento y la pestaña de patrones lo mostraban como «script-error». Ambas rutas ahora lo transmiten como un estado vacío sano (`available:true, empty:true`) y la UI muestra su mensaje honesto de «nada todavía». Verificado en vivo contra un padre real.

Nuevo: ninguno.


## [1.117.1] — 2026-07-06

**Endurecimiento de v1.117.0 (triaje de CodeQL).** Los tres endpoints shell-out (`GET /api/followup`, `POST /api/followup/seed`, `GET /api/stats/patterns`) llevan ahora el limitador por IP compartido (generan un proceso hijo por petición; no-op en loopback). La extracción de texto por URL de Añadir al CV elimina etiquetas hasta punto fijo y luego borra todo `<`/`>` restante — saneamiento demostrablemente completo para texto de prompt LLM. Sin cambios para entradas válidas.

Nuevo: ninguno.


## [1.117.0] — 2026-07-06

**Paquete de paridad con el padre — seis capacidades del career-ops padre llevadas a la UI.** (1) **Tablero de cadencia de seguimiento** en `#/followup` con urgencia por candidatura (🔴/🟠/🟡/🔵) desde `followup-cadence.mjs`, más el botón **Sembrar fechas** (`followup-seed.mjs --backfill`). (2) **Patrones de rechazo**: cuarta pestaña de Estadísticas que ejecuta `analyze-patterns.mjs` (solo lectura) — mezcla de resultados, recomendaciones y tasa de avance por proveedor ATS. (3) **Añadir al CV**: una tarjeta de CV Studio convierte una URL o texto pegado en viñetas ATS basadas SOLO en esa fuente (solo sugerencias, sin escrituras; el fetch de URL está protegido contra SSRF). (4) **4 nuevos proveedores de escaneo** — beesite, HigherEdJobs (RSS), JibeApply (iCIMS), softgarden — el registro ahora incluye **50 adaptadores (45 EN + 5 RU)**, todos en el desplegable de Scan. (5) Paso de **pre-escaneo de descalificadores** en el checklist de Apply. (6) **Runner reconcile** (`/api/run/reconcile`). Las rutas shell-out degradan con honestidad sin los scripts del padre.

- Nuevo módulo `server/lib/routes/followup.mjs` (31.º) + nuevas rutas + 8 archivos source/adapter. Pruebas: 6 + 7 nuevas; suite 1737 → 1750. 41 claves i18n ×16. Ayuda §13/§17/§24/§26 ampliada ×16.

Nuevo: `GET /api/followup`, `POST /api/followup/seed`, `GET /api/stats/patterns`, `POST /api/cv-studio/add-entry`, `POST /api/run/reconcile`.


## [1.116.0] — 2026-07-06

**Medidor de uso rehecho + primer test end-to-end de widgets.** El medidor de uso de IA (v1.114.0) queda fijado correctamente: ahora está **fijado al fondo de la barra lateral izquierda** (todo el ancho de la barra, con su misma superficie) y reserva abajo un espacio igual a su altura para que el **menú nunca quede tapado** — la navegación y el pie de versión siempre se desplazan libres por encima. Se **actualiza en vivo** (cada 15 s, y al enfocar la pestaña y al cambiar de ruta), y cada fila de ventana muestra ahora **`<tokens> · <coste estimado>`** real (las barras se escalan contra la ventana de 30 días) en vez de un "porcentaje" siempre al 100%. Además: una barrera `typeof` duradera en el importador de CV cierra en origen el falso positivo recurrente de type-confusion de CodeQL, y un nuevo **test end-to-end** de Playwright ejercita ambos widgets persistentes en un navegador real.

- `public/js/lib/usage-hud.js` + `app.css`, `server/lib/cv-import.mjs`. Pruebas: `tests/playwright-widgets.mjs` (2 E2E) + `tests/usage-hud.test.mjs` (10). Ayuda §6 ampliada ×16.

Nuevo: ninguno.


## [1.115.0] — 2026-07-06

**Retoque de diseño (conservador, se mantiene la marca coral).** Una pasada ligera de refinamiento sobre el sistema de diseño compartido — sin reestructurar, sin cambiar la paleta. Las tarjetas de métricas del panel ahora se elevan y toman un borde coral al pasar el ratón (como los mosaicos de acción rápida); las tarjetas de contenido se elevan un poco; los botones primary / dark / danger ganan una sombra en reposo y una ligera elevación al pasar el ratón; los números grandes se alinean con tabular-nums; y los controles interactivos reciben un halo coral suave tras el anillo de teclado de 2px. Todo el movimiento respeta `prefers-reduced-motion`, y el halo se limita a los controles — nunca un `*:focus-visible` global.

- Solo CSS (`public/css/app.css`); sin cambios de marcado, i18n, rutas ni CSP. Pruebas: `tests/design-polish-v1115.test.mjs` (5). Verificado en vivo con Playwright.

Nuevo: ninguno.


## [1.114.0] — 2026-07-06

**Medidor de uso y coste de IA en la barra lateral (abajo a la izquierda).** Una sección **USO** compacta ahora aparece al final de la barra lateral (una tarjeta fija abajo a la izquierda si no hay barra lateral; abajo a la derecha en RTL) en cada página. Muestra tu uso de tokens LLM en ventanas de **24h / 7d / 30d** — cada una como `<tokens> · <cuota%>` con una barra verde (cuota del total histórico) — más un pie con el coste estimado de 24h. Los datos son el resumen de solo lectura `GET /api/usage` de `data/llm-usage.jsonl` (solo local), la misma fuente que la página `#/usage`; el coste es una estimación y las ejecuciones en modo manual son gratis y no se cuentan. Plegable — la cabecera alterna y el estado se conserva.

- Nuevo widget cliente `public/js/lib/usage-hud.js` cargado desde `index.html`, montado en la barra lateral sobre el pie de versión (alternativa de esquina fija). Seguro para CSP; con tema y espejo RTL. Sin nueva ruta de servidor. Pruebas: `tests/usage-hud.test.mjs` (8). 3 nuevas claves i18n ×16.

Nuevo: ninguno.


## [1.113.0] — 2026-07-06

**Asistente flotante "Preguntar a la guía" en cada página.** Un botón de chat con un robot y degradado ahora flota en la esquina inferior derecha (inferior izquierda en RTL) de cada página. Púlsalo para abrir un chat compacto que responde preguntas de uso basándose SOLO en la guía de ayuda en tu idioma — el mismo endpoint que la página `#/docs-assistant` (`POST /api/docs-assistant/ask`), así que nunca lee tu CV, perfil ni seguimiento. En vivo con una clave LLM; sin clave → un prompt listo para usar. La cabecera muestra un avatar de robot + estado en línea; los chips inician preguntas comunes; Escape o clic fuera lo cierra; se oculta en la página `#/docs-assistant`.

- Nuevo widget cliente `public/js/lib/docs-fab.js` montado globalmente desde `index.html`; seguro para CSP; estilos con tema y espejo RTL en `app.css`. Sin nueva ruta de servidor. Pruebas: `tests/docs-fab.test.mjs` (8). 6 nuevas claves i18n ×16. Ayuda §1 ampliada en su sitio.

Nuevo: ninguno.


## [1.112.0] — 2026-07-06

**Consolidación de docs y QA.** Sin cambios de código visibles. El documento de convenciones SDD (`docs/sdd/CONVENTIONS.md`) se actualiza a los **30 módulos de ruta** actuales (antes 24) y a la base de pruebas actual; el prompt QA definitivo de todo el proyecto (`qa/QA-REGRESSION-PROMPT.md`) se consolida — mecánica de release actualizada (v1.111, parentVersion 1.17.0, publicación disparada por el release), la tabla de adiciones §14 corregida (Excluir de Scan reetiquetado v1.109.0) y ampliada con el cierre de CodeQL de v1.111 — para valer por sí solo como único prompt de regresión de toda la funcionalidad. Añade una prueba de cobertura para la rama de carga sobredimensionada.

Nuevo: ninguno.


## [1.111.0] — 2026-07-06

**Seguridad — cierre del backlog de CodeQL.** Tres refuerzos de defensa en profundidad que cierran los hallazgos de análisis estático restantes en el origen en lugar de descartarlos. `stripDangerousMarkdown` ahora escapa el `<` de cualquier apertura de etiqueta peligrosa *truncada* (una carga que termina en `<script`/`<iframe`/…), de modo que su salida no contiene ninguna etiqueta peligrosa viva. La importación de CV lee el tamaño del búfer subido mediante una coerción explícita con `Number()` — una barrera contra la confusión de tipos. Las líneas de rol de los modos ahora son **cadenas** de plantilla interpoladas con `String.replace` en vez de funciones almacenadas, eliminando por completo la llamada de despacho dinámico. Sin cambios visibles para el usuario.

- `server/lib/security.mjs`, `server/lib/cv-import.mjs`, `server/lib/prompts.mjs`. Pruebas: `tests/security-hardening-v1111.test.mjs` (7) + prueba de guarda v1108 actualizada. Sin cambios de i18n/ayuda/rutas.

Nuevo: ninguno.


## [1.110.0] — 2026-07-06

**Actualización de docs y QA (todos los idiomas).** Sin cambios de código. El prompt de QA de todo el proyecto se actualiza a v1.109.0 con un nuevo §14 (v1.98→v1.109), y los prompts perennes de UX-audit y design-export ganan la superficie actual. Cada párrafo de ayuda añadido en v1.100–v1.109 está ahora traducido a **los 16 idiomas**.

Nuevo: ninguno.


## [1.109.0] — 2026-07-06

**Filtro Excluir en Scan + resumen del pipeline (paridad de diseño con la web principal).** En `#/scan`, el cuadro **Buscar** trata las comas como **O** ("roles a encontrar") y un nuevo campo **Excluir** oculta cualquier fila cuya empresa/rol/ubicación contenga alguna palabra separada por comas (p. ej. `senior, staff`); ambos se recuerdan en tus búsquedas guardadas. En `#/pipeline`, una **tira de resumen** compacta muestra tu pipeline de un vistazo — **N en la bandeja**, **N en seguimiento** y los recuentos de **Applied / Responded / Interview / Offer** del tracker, cada chip enlaza a `#/tracker`.

- Solo cliente (sin nueva ruta/escrituras). `public/js/views/scan.js` + `public/js/views/pipeline.js`. Pruebas: `tests/scan-pipeline-ui-v1109.test.mjs` (2). 4 nuevas claves i18n ×16. Ayuda §7 + §8 ampliadas en su sitio.

Nuevo: ninguno.


## [1.108.0] — 2026-07-06

**Refuerzo de seguridad (triaje de CodeQL, ronda 2).** Tres hallazgos más de baja severidad corregidos: el constructor de prompts resuelve la línea de rol del idioma por **clave propia + `typeof === function`** para que un idioma manipulado no despache a un método de prototipo (unvalidated-dynamic-method-call); el slug del nombre de archivo PDF se **limita a 200 caracteres antes del regex** para que una entrada de solo guiones no retroceda (ReDoS polinómico); y la importación de documentos **coacciona un `filename` de tipo array** (encabezado repetido) a cadena (type-confusion). Sin cambios de comportamiento para entrada válida.

- `server/lib/prompts.mjs`, `server/lib/routes/runners.mjs`, `server/lib/cv-import.mjs` + `tests/security-hardening-v1108.test.mjs` (3). En v1.106–v1.108 el backlog de análisis estático pasó de 167 a ~14, con cada hallazgo realmente relevante para la seguridad corregido y el resto (falsos positivos protegidos/saneados + lint de nivel nota) descartado con justificación.

Nuevo: ninguno.


## [1.107.0] — 2026-07-06

**Refuerzo del saneador (defensa en profundidad XSS en reposo).** `stripDangerousMarkdown` — que neutraliza HTML peligroso en el markdown de CV/oferta almacenado para que cualquier consumidor que evite el cliente con escape-al-renderizar siga seguro — ahora ejecuta su limpieza de etiquetas **hasta un punto fijo** (repetir hasta estabilizar) para que una eliminación que *reforme* una carga (p. ej. `<scr<script></script>ipt>`) se detecte, coincide con etiquetas de cierre de script/style/etc. **con basura final** (`</script foo>`) y elimina un abridor ejecutable **sin cerrar**. El comportamiento para markdown válido no cambia — solo elimina más.

- `server/lib/security.mjs`: bucle de punto fijo (limitado a 8 pasadas) + patrones de cierre `[^>]*>` + eliminación de abridor sin cerrar. +3 casos de regresión en `tests/cv-xss-bypasses.test.mjs`. El límite XSS autoritativo sigue siendo el escape en salida (`UI.md`); esto refuerza la garantía en reposo y cierra los hallazgos de CodeQL correspondientes.

Nuevo: ninguno.


## [1.106.0] — 2026-07-06

**Refuerzo de seguridad (triaje de CodeQL).** Se corrigieron tres hallazgos reales (aunque de baja severidad): la ruta de error de renderizado **ahora escapa el mensaje de error** antes de que llegue al DOM (un error del servidor puede reflejar entrada del usuario, así que se trata como no confiable — límite XSS), y las escrituras de propiedades de perfil/config **rechazan las claves `__proto__` / `constructor` / `prototype`** (protecciones contra contaminación de prototipos por si acaso — las claves vienen de specs de campos fijos, no de entrada bruta). La mayoría de las alertas restantes son falsos positivos sobre lecturas/escrituras legítimas del escáner en `data/*` y sobre rutas que ya llevan el limitador propio; se descartaron con justificación.

- `public/js/router.js` escapa `err.message` con `UI.escapeHtml` antes de `innerHTML`; `server/lib/routes/content.mjs` y `server/lib/routes/config.mjs` protegen las claves de prototipo. Sin cambios de comportamiento para entrada válida. Pruebas: `tests/security-hardening-v1106.test.mjs` (3). Sin nuevas claves i18n.

Nuevo: ninguno.


## [1.105.0] — 2026-07-06

**Página de uso y coste de IA.** Una nueva página **Uso de IA** (barra lateral, junto a Salud) muestra cuántos tokens has gastado en generaciones de IA **en vivo** — evaluaciones, informes, chats — desglosado **por proveedor** en las últimas 24 horas, 7 días, 30 días y todo el tiempo, con un **coste estimado en USD**. Cada llamada en vivo añade un pequeño registro `{provider, in, out}` a `data/llm-usage.jsonl` (no se envía nada a ningún sitio); las ejecuciones sin clave (modo manual) no cuestan nada y no se registran.

- Nuevo módulo de ruta (30.º) `server/lib/routes/usage.mjs` — `GET /api/usage` (agregados de solo lectura) + `server/lib/llm-usage.mjs` (`recordUsage` normaliza las formas de uso de Anthropic/OpenAI/Gemini y añade en modo best-effort; `readUsage`/`aggregate` agregan por ventana 24h/7d/30d/todo × proveedor) + `server/lib/llm-pricing.mjs` (una tabla **editable** de precios por proveedor `$/1M` tokens — los tokens son exactos, los dólares son precios de lista aproximados que puedes corregir; nunca se facturan). El registro se engancha en los puntos de despacho (`runActiveProvider` + `routes/llm.mjs`).
- Nueva vista `public/js/views/usage.js` (`#/usage`, pestañas de ventana). Pruebas: `tests/usage-routes.test.mjs`. 17 nuevas claves i18n ×16 (`usage.*` + `nav.usage`). Ayuda §6 ampliada en su sitio.

Nuevo: `server/lib/routes/usage.mjs`; `server/lib/llm-usage.mjs`; `server/lib/llm-pricing.mjs`; `public/js/views/usage.js`.


## [1.104.0] — 2026-07-06

**Logos de empresa en la tabla de escaneo (respetando la privacidad).** Un nuevo interruptor de **Apariencia** en **Ajustes** — **Mostrar logos de empresa en la tabla de escaneo** (desactivado por defecto) — dibuja el logo de cada empresa junto a su nombre en `#/scan`. El logo es el **favicon de la empresa obtenido desde su propio dominio** y con proxy en el servidor (`GET /api/logo`), de modo que **ningún servicio de logos de terceros sabe qué empleadores estás viendo**. Las ofertas en un portal de empleo compartido (Greenhouse, Lever, Ashby, …) muestran una **insignia con una letra** en lugar del icono del portal, y cualquier logo que no cargue recae en la misma insignia.

- Nuevo módulo de ruta (29.º) `server/lib/routes/logos.mjs` — `GET /api/logo?domain=`. Valida el dominio (sin esquema/ruta/loopback), obtiene `/favicon.ico` a través del **`safeGet` seguro contra SSRF** (un nuevo modo `binary` devuelve los bytes crudos + content-type; el fijado de DNS, la validación de redirecciones y el límite de tamaño no cambian), hace **sniffing de firmas de imagen** para no servir nunca una página HTML de error como imagen, cachea aciertos **y** fallos en un LRU en memoria y **no escribe nada en disco**.
- Nueva librería cliente `public/js/lib/company-logo.js` (`window.CompanyLogo`): desactivada por defecto vía flag en localStorage; omite hosts ATS compartidos en favor de un avatar-letra determinista; respaldo `img.onerror` seguro para CSP. Pruebas: `tests/logo-routes.test.mjs`. 5 nuevas claves i18n ×16 (`appear.*`). Ayuda §2 ampliada en su sitio.

Nuevo: `server/lib/routes/logos.mjs`; `public/js/lib/company-logo.js`.


## [1.103.0] — 2026-07-06

**Ajustes: "Herramientas CLI de IA" — cuáles están instaladas.** career-ops se basa en Claude Code pero funciona con cualquier CLI de agente del estándar abierto de skills. Una nueva pestaña **Herramientas CLI de IA** en **Ajustes** (`#/config`) muestra cuáles — Claude Code, Codex, Gemini CLI, OpenCode, GitHub Copilot CLI, Qwen, Antigravity — están instaladas en la máquina que ejecuta el servidor, y sus rutas. Es un **escaneo de solo lectura del PATH**: solo comprueba si cada binario existe y **nunca lo ejecuta** (sin `--version`, sin ejecución), no escribe nada y no toca datos del usuario.

- Nuevo módulo de ruta (28.º) `server/lib/routes/cli-detect.mjs` — `GET /api/cli-detect`. La detección resuelve la ruta de un binario desde una lista blanca fija de 7 entradas en `process.env.PATH` (shims `.cmd/.exe/.bat` en Windows; bit de ejecución en POSIX); un archivo hostil en PATH nunca puede ser ejecutado por esta ruta.
- Nueva pestaña "Herramientas CLI de IA" en `public/js/views/config.js` (carga diferida, enlazable con `#/config?tab=cli`). Pruebas: `tests/cli-detect-routes.test.mjs`. 8 nuevas claves i18n ×16 (`cli.*` + `config.tabCli`). Ayuda §2 ampliada en su sitio.

Nuevo: `server/lib/routes/cli-detect.mjs`.


## [1.102.0] — 2026-07-05

**"Preguntar a la guía" — un chat fundamentado sobre la guía de ayuda integrada.** Nueva página **Preguntar a la guía 💬** (barra lateral, bajo Ayuda): escribe una pregunta como "¿Cómo escaneo portales de empleo?" y obtén una respuesta extraída **solo** de la guía de ayuda de la app en tu idioma — muestra qué secciones usó y **nunca lee tu CV, perfil ni tu búsqueda de empleo**. Es sobre cómo usar la app, no sobre ti. Con clave LLM responde en vivo; sin clave te entrega un prompt listo, ya relleno con las secciones de ayuda relevantes.

- Nuevo módulo de ruta (27.º) `server/lib/routes/docs-assistant.mjs` — `POST /api/docs-assistant/ask`. **Recuperación sin dependencias:** la guía de tu idioma se divide en sus secciones `##` y se puntúan por coincidencia de palabras clave con tu pregunta; las mejores se incluyen y el modelo debe responder desde ellas o decir que la guía no lo cubre (sin funciones/rutas inventadas). Cascada de proveedores compartida, respaldo manual, con límite de tasa, **sin escrituras**, no lee datos del usuario.
- Nueva vista `public/js/views/docs-assistant.js`. Pruebas: `tests/docs-assistant-routes.test.mjs`. 14 nuevas claves i18n ×16 (`docs.*` + `nav.docsAssistant`). Ayuda §1 ampliada en su sitio.

Nuevo: `server/lib/routes/docs-assistant.mjs`; `public/js/views/docs-assistant.js`.


## [1.101.0] — 2026-07-05

**CV Studio: adapta tu CV + escribe una carta de presentación para un empleo concreto, con verificación tipo reclutador.** Nueva tarjeta **Adaptar a un empleo** en `#/cv-studio`: pega una descripción de empleo (y, opcionalmente, un rol/titular objetivo) y CV Studio produce un **CV adaptado a esa oferta más una carta de presentación a juego**, y luego los pasa por una **verificación** antes de entregarlos — los `error` bloquean (se corrigen antes de que veas el resultado), los `warn` aconsejan. La mecánica está destilada de la práctica de coaching de carrera en reglas **genéricas** — el reclutador lee en segundos, así que lo relevante va arriba, el titular coincide con el rol de la vacante, los resultados llevan cifras concretas y la carta es un teaser breve con un único puente "requisito ↔ tu hecho que encaja". Se basa **solo** en tu CV, perfil y two-pager y **nunca inventa** — sin empresas, roles ni historia codificados.

- Nuevo endpoint `POST /api/cv-studio/tailor` (amplía el módulo cv-studio existente — sin 27.º módulo): `buildTailorPrompt` + una verificación genérica `TAILOR_INSTRUCTIONS`, basada en `bundleProjectContext` (CV + perfil + two-pager), cascada de proveedores compartida, respaldo manual sin clave, con límite de tasa, **sin escrituras**. El resultado se exporta a Markdown / PDF / **DOCX** con la barra compartida `report-export.js`.
- Pruebas: +3 en `tests/cv-studio-routes.test.mjs`. 10 nuevas claves i18n ×16 (`cvs.tailor*`). Referencia genérica `docs/prompts/resume-cover.md`. Ayuda §24 ampliada en su sitio.

Nuevo: `docs/prompts/resume-cover.md`.


## [1.100.0] — 2026-07-05

**Two-pager: autorrelleno con IA desde tu CV + Vista previa + exportar a PDF/DOCX/Markdown.** El two-pager (`#/two-pager`) recoge lo que de verdad quieres de tu próximo puesto, pero antes había que redactar cada campo a mano o copiar un prompt en otra herramienta. Ahora el **✨ asistente de relleno con IA** se ejecuta en vivo con tu proveedor configurado: lee *solo* tu CV + perfil (vía `bundleProjectContext`, sin inventar nada), redacta todos los campos (quién soy / me gusta / imprescindibles / detesto / líneas rojas / innegociables / entorno objetivo) y rellena el formulario para que lo revises, edites y guardes. Sin clave de API vuelve al modal de copiar-el-prompt, igual que antes. Un nuevo botón **👁 Vista previa y exportar** renderiza el two-pager como documento con una barra **Descargar .md / Guardar como PDF / Guardar como DOCX / Copiar**.

- **Exportación `.docx` sin dependencias.** Nuevo `server/lib/docx.mjs` que genera un `.docx` Office Open XML mínimo pero válido (un ZIP DEFLATE de las cuatro partes OOXML, con CRC-32 por entrada) — sin nueva dependencia (las deps siguen siendo `express` + `js-yaml`). Nueva ruta `POST /api/export/docx` (`server/lib/routes/export.mjs`, el 26.º módulo de rutas; sin estado, limitado a 200 KB, sin escrituras / sin LLM / sin fetch de URL). Integrado en el `public/js/lib/report-export.js` compartido, así que **el informe de mercado, el plan de carrera y la orientación profesional también ganan exportación a DOCX**.
- El autorrelleno en vivo usa la cascada de proveedores compartida (`runActiveProvider` / `providerAvailable`); el YAML devuelto se parsea y se ajusta de vuelta a la forma acotada del two-pager (`parseYamlFields` + `normalizeTwoPager`) — claves desconocidas descartadas, arrays/cadenas limitados. Se conserva el modo manual.
- Pruebas: `tests/export-routes.test.mjs`. 4 claves i18n nuevas ×16 (`export.saveDocx`, `twoPager.preview`, `twoPager.aiFilling`, `twoPager.aiFilled`).

Nuevo: `server/lib/docx.mjs`; `server/lib/routes/export.mjs`.


## [1.99.0] — 2026-07-05

**Página de estado de portales** (`#/portals`). El escáner vigila un conjunto de empresas en `portals.yml`; un slug de ATS puede romperse silenciosamente y ese empleador desaparece de todos los escaneos futuros. La nueva página **Portals** lista cada empresa vigilada y, al pulsar **Check portal health**, sondea cada `careers_url` a través del `safeGet` con DNS fijado (a prueba de SSRF) y marca las caídas (un 404 = descartada en silencio) — solo lectura. También refuerza el reportador de errores de la v1.98.0 tras la revisión: el búfer de errores ahora captura fallos de red del fetch, y el limpiador redacta claves de proveedor sin etiqueta.

Nuevo: `server/lib/routes/portals.mjs`; `public/js/views/portals.js`.


## [1.98.0] — 2026-07-05

**Reportador de errores integrado** (paridad con el web `web-v0.2.0` del proyecto padre). Un botón **🐞 Report a bug** en el cajón de notificaciones reúne una instantánea de diagnóstico con piso de privacidad — versiones, tu pantalla, navegador, un resumen de comprobaciones de `/api/health` y los últimos 20 errores de un nuevo búfer circular del cliente — más una huella de deduplicación determinista (`co-web-<base36>`), te deja revisar el Markdown exacto y luego abre una incidencia de GitHub pre-rellenada. Nada se envía automáticamente; nunca lleva tu CV, perfil, respuestas, URLs de empleo ni claves. Nuevas libs `logbuf.js` + `bug-report.js`; 11 claves i18n ×16; `tests/bug-report.test.mjs`.

Nuevo: `public/js/lib/logbuf.js`; `public/js/lib/bug-report.js`.


## [1.97.1] — 2026-07-05

**Endurecimiento guiado por revisión y paridad de documentación (seguimiento de v1.97.0).** Un barrido de los registros de revisión de IA sacó a la luz correcciones reales:

- **`fit-score.js` (insignia de encaje `◎` del escáner).** `salaryFloor()` ya no asciende una tarifa inferior a la anual a un suelo anual falso — «at least 500 EUR/day», «$80/hr», «6000 monthly» ahora devuelven `null` en lugar de un factor descalificador de 500k/80k. La coincidencia de países ahora es por palabra completa (`\b…\b`), de modo que «Germany» ya no coincide con el adjetivo «German» (ni «Nigeria» dentro de «Nigerian») ni dispara una falsa violación de imprescindible-en-otro-sitio. +3 pruebas en `tests/fit-score.test.mjs`.
- **Paridad de documentación.** Cada README localizado anuncia ahora **16 idiomas** de forma coherente — el recuento/la lista de la fila de Ayuda (×13) y la prosa de la sección de Localización más la nota «añade la clave a los N archivos» (×8) seguían con los recuentos previos a v1.85 (8/9). El recuento de adaptadores de la ayuda integrada §17 se corrige a **46 adaptadores — 41 en inglés + 5 en ruso** en los 16 paquetes.

Sin cambios de comportamiento más allá de la heurística de la insignia de encaje; sin nuevas rutas, claves ni adiciones de i18n.


## [1.97.0] — 2026-07-05

**Fuente de escáner Dassault Systèmes + un barrido de calidad en tres frentes.**

- **Nueva fuente de escaneo — Dassault Systèmes (paridad con el career-ops principal, #1498).** `server/lib/sources/dassault.mjs` + `server/lib/portals/adapters/dassault.mjs` replican el proveedor de «búsqueda de tarjetas» Exalead de coste cero en tokens del proyecto principal (el feed público tras `3ds.com/careers/jobs`). Es un único endpoint global, así que se selecciona por proveedor (`provider: dassault`) o se detecta automáticamente a partir de un host `3ds.com`, con el host anclado contra SSRF a `www.3ds.com` mediante `redirect:'error'`. El XML se analiza sin DOM (mapas `<Meta>` por cada `<Hit>`), la ciudad/país se extraen de la cadena de categoría localizada, y las ofertas solo se conservan cuando su URL pública está en `*.3ds.com`. El registro ahora incluye **46 adaptadores** (41 EN + 5 RU); el recuento de `ALL_ADAPTERS`, las aserciones de id ordenado y del conjunto EN de `/api/scan/sources` pasan de 40 → 41. Suite `tests/sources-dassault.test.mjs` (10 casos).
- **Correcciones de robustez portadas del proyecto principal.** El analizador de Avature ahora tolera dos variantes de marcado de inquilinos en producción (`article--result` con un sufijo de índice de posición + un ancla de título de JobDetail sin clase, #1541); Get on Board protege contra un `published_at` `0`/negativo (se acabaron las fechas espurias de 1970); SuccessFactors limita la última página para que no pueda sobrepasar `MAX_JOBS` (#1528).
- **Correcciones de auditoría del servidor.** `safe-fetch` ya no se cuelga ante una respuesta que supera el límite — la ruta de límite de tamaño ahora resuelve la promesa directamente en lugar de esperar un evento `'end'` que un stream destruido nunca emite (corrige las obtenciones de páginas grandes en `/api/pipeline/preview` + auto-pipeline). El registro de actividad SSE `stream.*` vuelve a ser alcanzable (la comprobación de `/api/stream/` se movió por encima de la guarda general de «omitir GET»).
- **Correcciones de auditoría de la SPA.** El conmutador de pestañas de `#/stats` se protege contra una carrera de renderizado asíncrono — el resultado de una pestaña lenta ya no puede pisar una pestaña más nueva a la que el usuario ya cambió. Las confirmaciones de eliminación de mock interview y de networking ahora pasan un título + cuerpo adecuados (se acabó el diálogo con cuerpo vacío).
- **Correcciones de traducción.** Se corrigieron valores del diccionario sin traducir — ucraniano `config.modes*` (Adaptive Framing / Exit Narrative / Location Policy), ruso `eval.jdLbl` («Job Description»), italiano `dash.quick.contactoSub` («referral» → «segnalazione») — además de la localización del texto fijo inglés `**16 locales**` en los CHANGELOG de ru/uk/ja/ko/zh-CN/zh-TW.

Nuevo: `server/lib/sources/dassault.mjs`; `server/lib/portals/adapters/dassault.mjs`.


## [1.96.0] — 2026-07-04

**Orientación profesional (Epic 27).** Una nueva página **`#/orientation`** responde a la pregunta «¿qué direcciones encajan realmente conmigo?» — la lectura que obtendrías de un test vocacional, pero inferida a partir de tu propio CV y perfil en lugar de un cuestionario. Haz clic en **Generar perfil** y el modelo devuelve tus **vectores de carrera con mejor ajuste** (cuáles de los ocho arquetipos — Funcionalista, Administrador, Comunicador, Especialista, Analista, Innovador, Gestor, Emprendedor — encajan, con evidencia), una inclinación de tipo profesional, roles recomendados, fortalezas profesionales ligadas a tu CV, tendencias de estilo de trabajo y recomendaciones de desarrollo. Es una **reflexión de IA sobre cómo se lee tu CV — no un test psicométrico**: nunca inventa logros ni informa puntuaciones numéricas como si fueran medidas. Expórtalo a Markdown o PDF; no se escribe nada en el disco.

- Nueva ruta `server/lib/routes/orientation.mjs` (24.º módulo de rutas) — `POST /api/orientation/generate` construye el prompt del perfil a partir de CV+perfil+two-pager+memoria mediante la cascada de proveedores compartida, con un fallback manual de copiar y pegar y **sin escritura de archivos**.
- Reutiliza `report-export.js` para Markdown/PDF/copia, dentro del grupo de navegación **Desarrollo**.
- Tests: `tests/orientation-routes.test.mjs` (enfoque de reflexión / sin puntuaciones inventadas, modo manual sembrado con CV/perfil). 7 nuevas claves i18n ×16 idiomas, Ayuda **§28** ×16.

Nuevo: `#/orientation`; `server/lib/routes/orientation.mjs`.


## [1.95.0] — 2026-07-04

**Plan de carrera (Epic 26).** Una nueva página **`#/career-plan`** convierte tu CV y tu perfil en un plan de desarrollo concreto y personalizado. Elige un **horizonte** (6/12/24 meses) y un **enfoque** opcional, y el modelo — leyendo tu CV, tu perfil, tu two-pager y tu nota de memoria — redacta una instantánea del punto de partida, un DAFO de fortalezas/crecimiento, objetivos como SMART / OKR / WOOP, trayectorias alternativas, un plan de competencias técnicas y blandas, una **hoja de ruta mes a mes**, métodos de seguimiento del progreso, escollos y palancas de apoyo. Planifica hacia adelante a partir de lo que tus materiales realmente muestran y nunca inventa datos sobre tu historial. Edítalo en línea, **Guárdalo** en la capa de usuario (`config/career-plan.md`) y **expórtalo** a Markdown o PDF.

- Nueva ruta `server/lib/routes/career-plan.mjs` (23.º módulo de rutas) — `GET`/`PUT /api/career-plan` (escribe `config/career-plan.md`) + `POST /api/career-plan/generate` (cascada compartida de proveedores, modo manual como respaldo, sin fabricación). `PATHS.careerPlan`.
- Reutiliza el helper compartido `report-export.js` (v1.94.0) para Markdown/PDF/copia, y un nuevo grupo de navegación **Crecimiento**.
- Pruebas: `tests/career-plan-routes.test.mjs` (acotación, ida y vuelta GET/PUT, prompt sembrado con CV/perfil según el horizonte). 20 nuevas claves i18n en los **16 locales**, Ayuda **§27** en los 16.

Nuevo: `#/career-plan`; `server/lib/routes/career-plan.mjs`; `PATHS.careerPlan`.

## [1.94.0] — 2026-07-04

**Estadísticas, rediseñadas (Epic 25).** La página `#/stats` es ahora una sección de **Estadísticas** con tres pestañas, con gráficas reales y muchos más datos. Una nueva pestaña de **Informe de mercado** le pide al modelo un análisis salarial y del mercado laboral de tus roles objetivo en la región y la moneda que elijas — resumen ejecutivo, salario por nivel con percentiles P10/P25/P75/P90, principales empleadores, una tabla de competencias demandadas, frecuencia de beneficios, el reparto presencial/híbrido/remoto, tendencias a 12–24 meses y orientación de negociación. Cada cifra se etiqueta como una **estimación orientativa a partir del conocimiento del modelo**, nunca presentada como datos extraídos. Una nueva pestaña de **Mi pipeline** grafica tu propio tracker: distribución de puntuaciones, embudo de estados, principales empresas y roles, postulaciones a lo largo del tiempo y tasas de conversión. La vista original de rol objetivo (vacantes/salario por país + tendencia de instantáneas guardadas) pasa a una tercera pestaña, ahora con un **selector de moneda** y un resumen de **publicaciones por rol**.

- **Exporta cualquier informe** a Markdown o PDF, o cópialo — mediante el helper compartido `report-export.js` (descarga de blob Markdown; PDF a través del runner de PDF en línea existente).
- Nueva ruta `server/lib/routes/market.mjs` (22.º módulo de rutas) — `POST /api/stats/market` construye un prompt de análisis de mercado a partir de tu CV/perfil (de modo que conoce tus roles objetivo), la región y la moneda, lo pasa por la cascada compartida de proveedores y recurre a un prompt para copiar y pegar cuando no hay clave. Sin escrituras en disco.
- Pruebas: `tests/market-routes.test.mjs` (acotación de región/moneda, prompt con etiquetado de honestidad, modo manual sembrado con CV/perfil). 36 nuevas claves i18n en los **16 locales**, Ayuda **§26** en los 16.

Nuevo: `#/stats` rediseñada en pestañas; `server/lib/routes/market.mjs`; `public/js/lib/report-export.js`.

## [1.93.0] — 2026-07-04

**Capa de memoria (Epic 24).** Una nueva página `#/memory` guarda una nota breve y editable de «recuerda esto sobre mí» que el asistente tiene en cuenta en **cada** tarea:

- **Una nota, en todas partes** — al incrustarse en `bundleProjectContext`, la nota llega automáticamente a cada petición de IA (evaluar, mock interview, networking, CV Studio) en **todos** los proveedores. Escríbela una vez; dirige todo.
- **Orientación, no hechos** — captura tus preferencias y cómo te gusta trabajar (tono, formato, deal-breakers, cadencia), nunca nuevas afirmaciones factuales sobre tu experiencia — esas siguen viviendo solo en tu CV, tu perfil y tu two-pager. Se guarda en la capa de usuario en `config/memory.md`, nunca sobrescrita por las actualizaciones.
- **Sugerir a partir de tus datos** — `POST /api/memory/suggest` explora tu propio tracker de postulaciones en busca de patrones de comportamiento y redacta viñetas para que las revises y edites. Lee tu tracker; nunca inventa hechos, y no hace ninguna llamada en vivo.

Nuevo: `server/lib/routes/memory.mjs` (21.º módulo de rutas — `GET`/`PUT /api/memory` + `POST /api/memory/suggest`), `public/js/views/memory.js`, `PATHS.memory`, y un bloque `config/memory.md` añadido a `bundleProjectContext`. 11 nuevas claves i18n en los **16 locales**. Pruebas: `tests/memory-routes.test.mjs`.

## [1.92.0] — 2026-07-04

**CV Studio (Epic 21).** Una nueva página `#/cv-studio` dota a tu CV de tres herramientas honestas y mayormente locales:

- **Diagnóstico de currículum** — una puntuación determinista de 0–100 con explicaciones por comprobación (impacto cuantificado, verbos débiles, palabras de moda, longitud, secciones esenciales, información de contacto). Puramente del lado del cliente (`window.CvDiagnostics`) — sin LLM, nada inventado, cada hallazgo explicado para que *tú* decidas qué cambiar.
- **Máscara de privacidad** — redacta datos personales (email, teléfono, enlaces/handles, dirección postal y, opcionalmente, tu nombre → iniciales) antes de compartir tu CV como muestra o captura. Se ejecuta enteramente en el navegador (`window.CvPrivacy`); informa exactamente qué redactó y nunca almacena el original.
- **Hazlo humano / coincidir con tu voz** — pega una línea o un párrafo rígido y reescríbelo con *tu* voz, anclado en el servidor en `voice-dna.md` y `writing-samples/`. Barandilla estricta: puede reordenar, condensar y re-vocalizar, pero nunca introduce un hecho, una métrica ni un logro que no esté ya en el texto. Se ejecuta en vivo a través de la cascada compartida de proveedores, o te devuelve un prompt para copiar y pegar sin clave.

Nuevo: `server/lib/routes/cv-studio.mjs` (20.º módulo de rutas — `POST /api/cv-studio/humanize`), `public/js/views/cv-studio.js`, `public/js/lib/cv-diagnostics.js`, `public/js/lib/cv-privacy.js`, `PATHS.voiceDna` + `PATHS.writingSamplesDir`. 29 nuevas claves i18n en los **16 locales**. Pruebas: `tests/cv-diagnostics.test.mjs`, `tests/cv-studio-routes.test.mjs`. (La galería de plantillas, la exportación a Word y el archivo de PDF de la oferta quedan como trabajo de seguimiento de CV Studio.)

## [1.91.0] — 2026-07-04

**Networking e investigación profunda de empresas (Epic 16).** Una nueva página `#/networking` convierte una empresa en un plan accionable para conseguir una entrevista, anclado en tu CV, perfil y two-pager:

- **Dossier de empresa** — un resumen conciso de qué hace la empresa, señales recientes dignas de citar y ganchos de "por qué encajo" extraídos de tu trayectoria real.
- **A quién contactar** — 3–5 personas objetivo (hiring manager, reclutador interno, un IC sénior del equipo, un contacto cálido/de la misma alma máter) con una cadena de búsqueda de LinkedIn concreta para encontrar a cada uno. Nunca inventa nombres reales.
- **La vía de presentación más cálida** — la ruta cálida más realista para *tu* trayectoria (empleador/escuela/comunidad en común, un camino de segundo grado o un mensaje directo en frío de alta señal) y por qué.
- **Borradores de contacto** — mensajes cortos y específicos para las personas principales, anclados en tus puntos de prueba reales.
- **En vivo o manual** — se ejecuta en vivo a través de la cascada compartida de proveedores con cualquier clave, o te devuelve un prompt listo para copiar y pegar (fallback honesto, nada inventado). **Guardar plan** persiste un plan terminado en la capa de usuario (`networking/net-{company}-{role}-{date}.md`); la página lista, abre y elimina los planes guardados.

Nuevo: `server/lib/routes/networking.mjs` (19.º módulo de rutas), `public/js/views/networking.js`, `PATHS.networkingDir`. Reutiliza la cascada `server/lib/llm-dispatch.mjs` de v1.90.0. 24 nuevas claves i18n en los **16 locales**. Pruebas: `tests/networking-routes.test.mjs`.

## [1.90.0] — 2026-07-04

**Mock Interview 2.0 (Epic 15).** Una nueva página `#/mock-interview` convierte tu CV, perfil, two-pager y banco de historias en un ensayo de entrevista turno por turno:

- **Práctica conversacional** — fija un puesto objetivo (+ empresa / JD opcionales) y el entrevistador abre con una pregunta enfocada. Cada respuesta que envías recibe una réplica estructurada: **Feedback** (fortalezas + la brecha STAR+R), una **Puntuación** (`N/5`) y una **Siguiente pregunta** que indaga en la parte más débil de tu última respuesta. Anclada en el servidor a tus materiales reales — nunca inventa experiencia que no tienes.
- **Consciente del banco de historias** — `interview-prep/story-bank.md` se incrusta en el prompt (mismo nivel de confianza que `cv.md`), de modo que el feedback puede señalarte tus propias mejores historias.
- **En vivo o manual** — con una clave de proveedor, el turno se ejecuta en vivo a través de la cascada compartida de proveedores (Anthropic → Gemini → OpenAI → Qwen → OpenRouter → GitHub Models); sin clave obtienes un prompt listo para copiar y pegar (fallback honesto, sin respuestas inventadas).
- **Sesiones guardadas** — pulsa **Save transcript** para persistir una entrevista terminada en la capa de usuario (`interview-prep/mock-{company}-{role}-{date}.md`); la página lista, abre y elimina las sesiones guardadas.

Nuevo: `server/lib/routes/interview.mjs` (18.º módulo de rutas), `public/js/views/mock-interview.js`, `server/lib/llm-dispatch.mjs` (cascada compartida de proveedores), `PATHS.storyBank`, `bundleProjectContext({ extraFiles })`. 30 nuevas claves i18n en los **16 locales**. Pruebas: `tests/interview-routes.test.mjs`.

## [1.89.0] — 2026-07-04

**Ajuste candidato-mercado — el two-pager (Epic 14).** Una nueva página `#/two-pager` te permite capturar lo que *tú* realmente quieres de tu próximo puesto, inspirada en el «Mnookin two-pager» de *Never Search Alone*:

- **Constructor guiado** — una narrativa en primera persona «Quién soy», una nota «Entorno objetivo» y cinco editores de listas de chips: **loves**, **must-haves**, **hates**, **deal-breakers** y **non-negotiables**. Se guarda en la **capa de usuario** del proyecto padre (`config/two-pager.yml`) vía `PUT /api/two-pager` — nunca sobrescrita por actualizaciones del sistema.
- **Asistente de relleno con IA** (`POST /api/two-pager/draft`) — construye un prompt Mnookin listo para ejecutar con tu CV + perfil incrustados, para que lo corras en cualquier LLM y pegues el resultado de vuelta. Solo usa tus propios materiales; nada se inventa.
- **Insignia de encaje-con-lo-que-quieres** — cada oferta en `#/scan` muestra ahora una puntuación de encaje `◎ N` (del lado del cliente, vía `window.FitScore`) que contrasta el tipo de trabajo, país, salario mínimo y reubicación de la oferta con tu two-pager. Honesta por diseño: cuando una oferta no aporta señal comparable, **no se muestra insignia** (nunca un número inventado). Las violaciones de deal-breakers pesan más que los disgustos leves.
- **Alimenta cada evaluación** — el two-pager guardado se incrusta en `bundleProjectContext`, de modo que todas las evaluaciones LLM posteriores combinan tus preferencias declaradas con el encaje CV-vs-oferta.

Nuevo: `server/lib/routes/two-pager.mjs`, `public/js/views/two-pager.js`, `public/js/lib/fit-score.js`, `PATHS.twoPager`. 27 nuevas claves i18n en los **16 locales**. Pruebas: `tests/two-pager-routes.test.mjs`, `tests/fit-score.test.mjs`.

## [1.88.0] — 2026-07-04

**Pulido del issue #29 — huecos de i18n en Escaneo + higiene de la API.**

- **Localizadas las últimas cadenas de Escaneo codificadas** (hoja de ruta v1.69.4): las píldoras de resumen por fuente (`N nuevas / M coincidentes`), los avisos `N nuevas ofertas` y la insignia `reloc` ahora pasan por `t()` — 4 nuevas claves (`scan.pillNew`, `scan.pillMatching`, `scan.newOffers`, `scan.relocBadge`) en los **16 locales**. Los usuarios que no usan inglés ya no ven texto suelto en inglés en el flujo principal de escaneo.
- **Deshabilitada la cabecera `X-Powered-By`** (hoja de ruta v1.69.5): `app.disable('x-powered-by')` en `createApp()` — el servidor ya no anuncia Express. (El resto de ese conjunto ya se había entregado: `parentVersion` elimina su comentario de release-please, el interruptor de tema en modo claro, el cierre de modales al cambiar de ruta y la localización de «Score» (`rep.score`) en Informes.)

Pruebas: `tests/scan-i18n-gaps.test.mjs` + una aserción de ausencia de `X-Powered-By` en `tests/security-headers.test.mjs`.

## [1.87.0] — 2026-07-04

**4 nuevos proveedores de escaneo sin autenticación (paridad con career-ops padre v1.16.0).** El registro del escáner crece de **41 → 45 adaptadores** (40 EN + 5 RU) — todos públicos, sin autenticación, con host fijado, `redirect:'error'` (a salvo de SSRF), cada uno con una prueba aislada para CI:

- **Get on Board** (`getonbrd`) — JSON:API público de todo el portal (tecnología LATAM/remoto), seleccionado por proveedor, paginado. `server/lib/sources/getonbrd.mjs`.
- **Amazon** (`amazon`) — JSON de búsqueda público de `amazon.jobs`, detectado por host o `provider: amazon`, paginado por desplazamiento. `server/lib/sources/amazon.mjs`.
- **Avature** (`avature`) — ATS `*.avature.net` por inquilino, analizado desde HTML, detectado por host o `provider: avature`. `server/lib/sources/avature.mjs`.
- **SAP SuccessFactors** (`successfactors`) — lista de mosaicos RMK por inquilino (`*.successfactors.eu/.com`, `jobs2web.com`), analizada desde HTML. `server/lib/sources/successfactors.mjs`.

Cada uno incluye un `sources/<slug>.mjs` (con `meta` autodescubierto → menú desplegable `#/scan`) **y** un `portals/adapters/<slug>.mjs` en `ALL_ADAPTERS` (la regla de los dos registros) + `tests/sources-<slug>.test.mjs`. El recuento de `ALL_ADAPTERS` y las aserciones de id ordenado y del conjunto EN de `/api/scan/sources` subieron de 36→40; `GET /api/scan/sources` ahora lista 45.

## [1.86.0] — 2026-07-03

**Estadísticas por roles objetivo (`#/stats`) — estadísticas de vacantes y salarios del mercado para TUS roles objetivo.** Una nueva página de Analítica lee tus **roles objetivo del perfil** (`config/profile.yml` → no codificados) y las ofertas del último escaneo, y luego muestra, por rol y país:

- **Vacantes por país** y **salario mediano por país (USD)** — agregados en el cliente (`public/js/lib/role-stats.js`, reutilizando `window.Countries`) a partir de los datos dispersos que los escáneres ya recopilan. Los salarios en cualquier moneda se normalizan a USD mediante una tabla FX explícitamente aproximada, con una advertencia sobre el tamaño de la muestra — nunca se inventan.
- **Filtros de rol y país** y gráficos de barras y tendencia con SVG en línea hechos a mano (sin nuevas dependencias, seguros para CSP — solo `addEventListener`).
- **Guardar instantánea** (`POST /api/stats/snapshot`) persiste el agregado actual en `data/role-stats.jsonl`; el **gráfico de tendencia** (`GET /api/stats/trend`) sigue el recuento de vacantes a lo largo del tiempo — la vista de «dinámica». Híbrido honesto: las instantáneas provienen de datos de escaneo locales, actualizados bajo demanda.
- Totalmente localizado en los **16 locales** (26 nuevas claves i18n).

Nuevo: `server/lib/routes/stats.mjs` (16.º módulo de rutas), `public/js/lib/role-stats.js`, `public/js/views/stats.js`, `PATHS.roleStats`; pruebas `role-stats.test.mjs` (7) + `stats-routes.test.mjs` (5).

## [1.85.0] — 2026-07-03

**Locales alemán, italiano y turco (paridad de locales con career-ops padre v1.16.0).** La interfaz ahora se distribuye en **16 idiomas** — `de` 🇩🇪, `it` 🇮🇹 y `tr` 🇹🇷 se suman a los 13 existentes.

- **Traducción completa de la interfaz** — las 730 claves i18n traducidas en `public/js/lib/locales/i18n-dict.{de,it,tr}.js`; el selector de idioma lista Deutsch / Italiano / Türkçe y la detección automática del idioma del navegador reconoce `de`/`it`/`tr` (`public/js/lib/i18n.js`).
- **Guía de ayuda integrada** — `docs/help/{de,it,tr}.md` traducidos (estructura completa de 19 H2 / 75 H3), servidos por `GET /api/help/:lang`.
- **Documentación** — se añaden `README.{de,it,tr}.md` y `CHANGELOG.{de,it,tr}.md`; la comprobación de paridad de locales del CHANGELOG ahora cubre 15 locales no EN.
- **Andamiaje de prompts** — `server/lib/prompts.mjs` (`LOCALE_NAMES` + `SCAFFOLD_STRINGS`) localizado para los tres nuevos locales, de modo que la salida del LLM sigue el idioma de la interfaz.

Todas las comprobaciones de paridad (`i18n-locale-files`, `i18n-coverage`, `check-changelog-parity`, `lang-switcher-rtl`) extendidas al conjunto de 16 locales.

## [1.84.0] — 2026-06-30

**Cooldown de repostulación + compensación en pipeline.md (paridad con career-ops padre v1.15.0).** Dos mejoras del escáner:

- **Cooldown de repostulación** (#1201): el escaneo EN ahora omite roles en empresas a las que postulaste recientemente, para que los resultados se centren en NUEVAS ofertas. Configura ventanas por empresa en `config/profile.yml` bajo `re_apply_windows:` (`last_apply_date`, `same_role_days`, `applied_to: [roles]`, `cross_role_bucket` opcional); la coincidencia de empresa es insensible a puntuación y basada en límites de palabra (`server/lib/cooldown.mjs`). Desactivado cuando la clave está ausente; el registro de escaneo muestra `Cooldown skipped: N`.
- **Compensación en pipeline.md** (#1017): las ofertas escaneadas ahora persisten su salario como columna opcional al final (`url | <salary>`) en `data/pipeline.md`. La URL sigue siendo la clave de deduplicación (la columna `| comp` se elimina en la lectura), la celda se sanea (sin inyección de filas/columnas, fórmulas iniciales neutralizadas) y los pipelines con solo URL son retrocompatibles.

Incluye `tests/cooldown.test.mjs` + tests de compensación de pipeline. El número de fuentes se mantiene en 41 (ambas son mejoras de lógica de escaneo, no nuevos boards).

## [1.83.0] — 2026-06-30

**Detector de reposteos / empleos fantasma (paridad con career-ops padre v1.15.0).** Un nuevo panel **🔁 Reposteos / empleos fantasma** en `#/scan` señala los clústeres empresa+rol que fueron publicados de nuevo bajo distintas URLs en una ventana móvil de 90 días — señal de pipelines obsoletas y ofertas fantasma. Respaldado por un comparador difuso de títulos de rol (`server/lib/role-matcher.mjs`) y un detector de solo lectura (`server/lib/detect-reposts.mjs`) sobre `data/scan-history.tsv`, expuesto vía `GET /api/scan/reposts`. Además: `parentVersion` en `/api/health` ahora reporta solo el semver (se elimina el comentario `# x-release-please-version` de release-please). Incluye `tests/detect-reposts.test.mjs`. El número de fuentes se mantiene en 41 — los reposteos son una función de análisis, no un nuevo board.

## [1.82.0] — 2026-06-30

**Fuente de escaneo NoDesk (paridad con career-ops v1.15.0).** El feed RSS de empleo remoto de [NoDesk](https://nodesk.co) ahora es una fuente de primera clase — añade una entrada `provider: nodesk` y aparece en el desplegable **Source** de `#/scan` (**41 adaptadores** en total: 36 EN + 5 RU). Host fijado a `nodesk.co` con `redirect:'error'` (anti-SSRF); los títulos se dividen por `Role at Company` (NoDesk no tiene etiqueta de ubicación, por lo que la ubicación queda vacía); todas las filas son remotas. Incluye una suite CI aislada `tests/sources-nodesk.test.mjs`; suite de tests unitarios completa en verde con 1523.

## [1.81.0] — 2026-06-29

**Paridad con el career-ops padre — 13 nuevas fuentes de escaneo de bolsas de empleo.** Incorpora el último lote de proveedores desde el `main` de Fighter90/career-ops al escáner en proceso. **APIs públicas universales** (seleccionadas por proveedor): **Arbeitnow**, **Himalayas**, **Jobicy**, **Landing.jobs**, **4 Day Week**, **The Muse**, **The Hub**, **Jobspresso** (RSS) y **Hacker News "Who is hiring?"** (Algolia en dos pasos). **Bolsas polacas** (detectadas por host o `provider:`): **JustJoin.it** y **NoFluffJobs** (búsqueda POST). **ATS por tenant** (autodetectados desde `careers_url`): **Pinpoint** (`<slug>.pinpointhq.com/postings.json`) y **Rippling** (`ats.rippling.com/<slug>` → `api.rippling.com`). Cada fuente está fijada por host con `redirect:'error'` (anti-SSRF) y es seleccionable en el desplegable **Source** de `#/scan` — el registro incluye ahora **40 adaptadores de escáner** (35 EN + 5 RU). Añade 13 conjuntos de tests CI aislados por fuente; suite de tests unitarios completa en verde con 1513 tests.

## [1.80.0] — 2026-06-28

**Cinco mejoras de escaneo (ideas de job-crawler, reimplementadas).** (1) Fuente **Teamtailor** — sitios `<slug>.teamtailor.com` vía su feed público `/jobs.rss`, autodetectado desde `careers_url` (host fijado + `redirect:'error'`); el registro trae ahora **27 adaptadores**. (2) **Cuarentena de fuentes** — una fuente con 404/410 permanente se guarda en `data/scan-quarantine.json` y se omite en escaneos posteriores (autorreparable: se reintenta a los 14 días). (3) **Máx. por fuente** — campo opcional en `#/scan` que limita los empleos por board (∞ por defecto). (4) **Publicado en** — filtro de antigüedad del lado del cliente (24h / 7d / 30d). (5) **Búsquedas guardadas + ★ favoritos** — nombra y reutiliza conjuntos de filtros y marca empleos, en `localStorage` con validación defensiva (una caché corrupta se reinicia limpia); la caché de resultados se reinicia antes de cada escaneo y se rellena en vivo.

## [1.79.0] — 2026-06-28

**Fuente de escaneo WeWorkRemotely (paridad con career-ops v1.14.0).** El feed RSS de empleo remoto de [We Work Remotely](https://weworkremotely.com) ahora es una fuente de primera clase — añade una entrada `provider: weworkremotely` y aparece en el desplegable **Source** de `#/scan` (**26 adaptadores** en total). Host fijado a weworkremotely.com con `redirect:'error'` (anti-SSRF); los títulos se dividen por `Company: Role`. Además: las palabras clave de `title_filter` ahora se **recortan antes** de la comprobación de longitud (parent #1261).

## [1.78.2] — 2026-06-27

**Refuerzo de i18n y UX (correcciones tras v1.78.1).** El nombre accesible del logo ahora está localizado en los 13 idiomas (`nav.logoHome`). **Enter** en la búsqueda global estando ya en `#/scan` fuerza un re-render para no perder el término precargado (guard de misma ruta). `health.title` ahora está traducido al polaco (`Kondycja`) y al danés (`Systemtilstand`) — antes quedaba en inglés. Tests 1235 → 1238.

## [1.78.1] — 2026-06-27

**Correcciones de UX en Scan.** La tabla de resultados de `#/scan` ahora se actualiza automáticamente durante el escaneo y una vez más al terminar, sin recargar. La búsqueda global de la barra superior muestra una pista **Enter** y, con una consulta que no es URL, salta a `#/scan` con el campo pre-rellenado (antes `#/tracker`). El logo ahora enlaza al panel (inicio).

## [1.78.0] — 2026-06-27

**Filtro geográfico en la página de Scan — filtra resultados por país, con banderas.** Un nuevo desplegable **País** en `#/scan` lista cada país detectado en tus resultados (emoji de bandera + recuento), para quedarte solo con roles ligados a un país — junto al filtro Remote/Hybrid/Onsite, de modo que puedes buscar trabajo ligado a un país y remoto. Respaldado por un nuevo helper `countries.js` que mapea la ubicación de texto libre (nombres de país, alias y ~100 ciudades clave) a un país ISO + bandera; la detección es conservadora y nunca adivina.

## [1.77.0] — 2026-06-27

**Danés (Dansk) añadido como el 13.º idioma de la interfaz.** Traducción completa de la UI, la guía de ayuda integrada (19 H2 / 75 H3), README y CHANGELOG. El danés se suma al selector de idiomas con banderas; la maquinaria i18n (ensamblador, auditoría, comprobaciones de paridad, snapshot) abarca ahora 13 locales.

## [1.76.0] — 2026-06-26

**Paridad con career-ops v1.13.0 — seis nuevas fuentes, refuerzo del escáner y tabla de resultados sin tope.**

### Añadido
- **Seis fuentes ATS por inquilino** — BambooHR, Breezy HR, Comeet, Personio, Recruitee, SolidJobs. Se autodetectan por el host de `careers_url` (Comeet requiere el `api:` completo); cada host se fija con regex anclado + `redirect:'error'` (anti-SSRF). Seleccionables en el desplegable **Source** de `#/scan` — el registro ahora trae **25 adaptadores** (20 EN + 5 RU). Añade `fetchText` para el feed XML de Personio.
- **`trust_filter`** — puntuación de confianza opcional (0–100, nivel high/medium/low, flags), solo anota. Las filas bajo `high` muestran una insignia ⚠ neutral en `#/scan`; nunca se descarta nada.
- **Arbeitsagentur `remoteMatch` + `remoteMaxPages`** — detección de remoto por configuración: `title`, `filter` (`homeoffice=nv_true` del lado servidor + paginación) u `off`.

### Cambiado
- **Sin tope de resultados.** Se eliminó `MAX_STORED_RESULTS` (2000) — se almacenan todas las coincidencias y la tabla `#/scan` las pagina (200/pág.).
- **Robustez del filtro de título** — los acrónimos cortos (COO, SDR…) coinciden por límites de palabra; una config `title_filter` mal formada ya no rompe el escaneo. Ambos escáneres.

### Pruebas
- +32 casos (1190 → **1222**): `sources-ats-providers`, `title-filter`, `arbeitsagentur-remote`, `trust-validator` y un guardián `scan-result-cap` reescrito («sin tope»).

## [1.75.2] — 2026-06-19

**docs: paridad documental completa para los agregadores del escáner de la v1.75.0 en los 12 idiomas.** Sin cambio de código — alinea la documentación de cara al usuario con las siete fuentes que aterrizaron en la v1.75.0:

- **Guía de ayuda (12 idiomas).** §5 gana un bloque `content_filter` (gating por palabras clave de descripción/fragmento, hermano de `location_filter`) y una nota sobre agregadores; §7 enumera las siete nuevas fuentes en el barrido de escaneo de un clic y en la enumeración completa del desplegable **Source**; el recuento de adaptadores de §17 se corrige del obsoleto "11 adapters" a "19 adapters — 14 English + 5 Russian". No se añadió ningún encabezado `##`/`###`, por lo que la estructura cerrada de 19 H2 / 75 H3 queda intacta.
- **README (9 idiomas completos).** Nueva viñeta "Aggregator boards (v1.75.0)" bajo las fuentes de escaneo, más la insignia de versión actualizada a v1.75.2. (Los README abreviados pl/uk/ar no tienen lista por fuente y quedan intencionadamente intactos ahí.)
- **Documentación de referencia.** `docs/portals-examples.md` gana una sección "Aggregator boards" de copiar y pegar con bloques de configuración `provider:` / `<provider>:` precisos para las siete; `docs/PROJECT.md` actualizado a **19 adapters**; `docs/sdd/CONVENTIONS.md` documenta la distinción de los dos registros (`sources/registry.mjs` para el desplegable frente a `portals/registry.mjs` para el fetching), la selección de agregador basada en `provider:` enhebrada como `opts.company`, el saneador de escritura de escaneo (`scan-sanitize.mjs`) y el recuento de tests de la v1.75.1 (1190).
- **QA.** Añadido `qa/QA-REGRESSION-PROMPT-v1.75.2-FULL.md` — el driver de compuerta de lanzamiento de superficie completa, renovado para el ciclo de agregadores de escaneo de la v1.75.x.

---



## [1.75.1] — 2026-06-19

**fix(scan): pulido de robustez sobre las fuentes basadas en configuración de la v1.75.0.** Tres pequeñas correcciones de endurecimiento surgidas de la revisión posterior al lanzamiento (sin cambio de comportamiento para un escaneo sano):

- **Pausas de paginación conscientes del abort.** Las pausas de cortesía entre páginas de Glints (300 ms) y Jobstreet/SEEK (200 ms) ahora se resuelven de inmediato cuando se dispara el `AbortSignal` del escaneo, mediante un nuevo helper `delay(ms, signal)` en `server/lib/http-json.mjs`, de modo que un cliente desconectado no pueda mantener abierto un escaneo paginado durante una pausa extra.
- **Error descriptivo para respuestas no JSON.** `fetchJson` ahora envuelve un cuerpo `2xx` no JSON (p. ej. una página HTML de mantenimiento servida con estado 200) como `non-JSON 2xx response from <url>` en lugar de exponer un `SyntaxError` desnudo, de modo que el registro de errores por fuente del escáner nombre el endpoint que se comporta mal.
- **Normalización de escritura de escaneo más fuerte.** `normalizeScanScalar` ahora colapsa la tabulación vertical, el avance de página y los separadores Unicode de línea/párrafo (`\v \f U+2028 U+2029`) además de `\r \n \t` — un superconjunto estricto, de modo que ningún separador de registro/línea que una hoja de cálculo o un visor pudiera respetar sobreviva en `scan-history.tsv`.

---


## [1.75.0] — 2026-06-19

**feat(scan): incorpora la paridad con el career-ops padre v1.12.0 — siete nuevas fuentes de empleo, filtrado de contenido y correcciones de seguridad/calidad.** La web-ui ejecuta sus propios escáneres en proceso (no delega en el `scan.mjs` del padre), por lo que los cambios de proveedor y de escaneo de la v1.12.0 del padre no se propagan automáticamente — esta versión reimplementa los aplicables conforme al contrato de adaptadores de la web-ui.

- **Siete nuevas fuentes de escáner.** Tres agregadores remotos de alcance global — **RemoteOK**, **Remotive**, **Working Nomads** — encajan en el patrón autodescubierto `server/lib/sources/*.mjs` (se seleccionan con `provider: remoteok` / `remotive` / `workingnomads`). Cuatro agregadores regionales basados en configuración — careers de **IBM**, **Arbeitsagentur** (Agencia Federal de Empleo alemana), **Glints** (Sudeste Asiático), **Jobstreet / SEEK** — leen un bloque de configuración `<provider>:` por entrada; el en-scanner ahora propaga la entrada de empresa resuelta hasta cada fetcher para que puedan leerla. Las siete aparecen automáticamente en el desplegable de fuentes de `#/scan`.
- **`content_filter` (padre #974).** Bloque opcional de `portals.yml` (listas de palabras clave `positive` / `negative`) que filtra una oferta según el texto de su descripción/fragmento — refleja la semántica de `location_filter`; las ofertas sin descripción siempre pasan. Integrado en los escáneres EN y RU.
- **Endurecimiento de la escritura de escaneo (padre #1098).** Los metadatos de feeds externos se sanean ahora antes de aterrizar en `data/scan-history.tsv` y `data/pipeline.md`: los caracteres de control se colapsan (un salto de línea en empresa/título ya no puede inyectar una fila TSV) y un `= + - @` inicial se neutraliza frente a la inyección de fórmulas de hoja de cálculo.
- **`secondaryLocations` de Ashby (padre #1073).** La fuente Ashby ahora pliega la etiqueta de región de cada ubicación secundaria más `addressLocality` / `addressCountry` postal dentro de la cadena de ubicación (deduplicada), de modo que un puesto elegible para la UE cuya etiqueta principal diga p. ej. "Canada" aflore para el `location_filter`.
- **Validación de la forma del informe de evaluación (padre #819).** Los proveedores en proceso de `/api/evaluate` (Anthropic / OpenAI / Qwen / OpenRouter / GitHub Models) ahora marcan un informe A–G / `SCORE_SUMMARY` malformado como un array `warnings` no fatal; la ruta de evaluación de Gemini ya hereda la salvaguarda del `gemini-eval.mjs` del padre.
- **docs:** Antigravity CLI añadido a las listas de asistentes compatibles en los 12 READMEs (se corresponde con el proveedor Gemini).

Heredado gratis del `git pull` del padre (la web-ui delega en estos): repliegue de fuentes CJK para PDF en japonés (#1053), fuentes PDF compatibles con ATS (#1074), salvaguarda CJK para LaTeX (#1054), correcciones de tracker/merge/followup/dashboard, y los modos chinos `modes/zh` (la web-ui lista los modos dinámicamente).

---


## [1.74.3] — 2026-06-18

**docs(parent-source): apunta el repo padre `career-ops` al fork [`Fighter90/career-ops`](https://github.com/Fighter90/career-ops).** La web-ui ahora referencia el fork del mantenedor como proyecto padre en todos los puntos donde es una fuente real: el valor por defecto `CAREER_OPS_REPO` del instalador `bin/setup.sh`, cada enlace de `git clone` / "encima de" / onboarding en los 12 READMEs, y la documentación de agentes (`CLAUDE.md`, `AGENTS.md`, `GEMINI.md`, `.github/copilot-instructions.md`, `docs/`). El crédito al autor santifer (y el aviso de UI no oficial) no cambia — solo se movieron las URLs de origen/clonado. `tests/sh-files.test.mjs` ahora verifica que el instalador clona el fork.

---


## [1.74.2] — 2026-06-17

**fix(health): mostrar `GITHUB_MODELS_API_KEY` como verificación opcional en `#/health` y en `/api/status/providers`.** El proveedor GitHub Models de la v1.74.0 era configurable en `#/config`, pero no tenía fila en la página de Salud y faltaba en la superficie de proveedores `keysConfigured`. Se añadió la verificación opcional (con la misma redacción "set / unset (manual mode)" que los otros cinco proveedores de evaluación en vivo) y `github` (+ su `GITHUB_MODELS_MODEL`) a `/api/status/providers`, de modo que el enrutamiento del proveedor activo y la página de Salud ahora reflejan los seis. La prueba de fila de salud de `tests/api.test.mjs` se amplió a los seis proveedores.

---



## [1.74.1] — 2026-06-17

**docs + test: sección "Instalar un asistente de IA" del README; cobertura completa de ramas para el conector de Gemini.** Se añadió una tabla de instalación/inicio de sesión al README — enlaces de instalación para Claude Code / Gemini CLI / Codex / Qwen Code / OpenCode / GitHub Copilot CLI + la correspondencia de proveedor `#/config` de cada uno + "inicia sesión antes de continuar" (refleja el inicio rápido de career-ops.org/docs; aclara que la web-ui es la alternativa autónoma que no requiere CLI). El nuevo `tests/gemini-connector.test.mjs` (8 casos) cubre cada rama de `runGemini` — sin clave, éxito, error de API, finalización vacía/bloqueada, cuerpo malformado, tiempo de espera agotado, error de red, `hasGeminiKey` — llevando `server/lib/gemini.mjs` al 100% de sentencias. Cobertura global: 96% líneas / 88% ramas / 96% funciones. Suite 1126 → 1134.

---



## [1.74.0] — 2026-06-17

**feat(llm): GitHub Models (Copilot) como el 6.º proveedor + alineación canónica de 6 asistentes.** career-ops.org/docs lista seis asistentes de codificación con IA — Claude Code, Gemini CLI, Codex, Qwen Code, OpenCode, GitHub Copilot CLI. La web-ui ahora admite los seis: cinco se corresponden con proveedores activos existentes (Anthropic / Gemini / OpenAI / Qwen / OpenRouter), y GitHub Copilot CLI obtiene un conector dedicado a GitHub Models — `runGitHubModels` (compatible con OpenAI-compatible; un PAT de GitHub con el alcance `models`), configurable en `#/config` (`GITHUB_MODELS_API_KEY` + `GITHUB_MODELS_MODEL`) y seleccionable mediante `LLM_PROVIDER=github`; 6.º en el orden auto. Los paquetes de ayuda y los READMEs ahora listan los seis canónicos (se renombró Qwen CLI→Qwen Code; se añadieron Gemini CLI + GitHub Copilot CLI), y el README incorpora una tabla completa de referencia de modos y enlaces a adaptadores de portales en career-ops.org/docs para que cada funcionalidad se pueda rastrear hasta el proyecto principal. `tests/llm-provider-context.test.mjs` extiende la matriz de límites de recuperación a los seis proveedores (`cv.md` + `profile.yml` integrados + artefacto devuelto); se añaden las nuevas claves `GITHUB_MODELS_*` a los 12 diccionarios de idiomas. Suite 1125 → 1126.

---



## [1.73.0] — 2026-06-17

**feat(llm): conector Gemini genérico + contexto CV/perfil verificado en todos los proveedores.** Se añadió `server/lib/gemini.mjs` (`runGemini`) — un cliente Gemini `generateContent` sin dependencias externas que devuelve la misma forma `{markdown, usage, error}` que los clientes compatibles con Anthropic / OpenAI. Corrección: `/api/mode/:slug` y `/api/deep` anteriormente enrutaban sus prompts a través de `gemini-eval.mjs`, diseñado exclusivamente para ofertas, por lo que Gemini **Run live** devolvía una evaluación en lugar del artefacto solicitado (carta de presentación, alcance, resumen). Ahora llaman a `runGemini` con `bundleProjectContext`, de modo que `cv.md` + `config/profile.yml` se insertan en línea para Gemini exactamente igual que con cualquier otro proveedor — las cartas y resúmenes son detallados y personalizados. El nuevo `tests/llm-provider-context.test.mjs` simula el límite HTTP de cada proveedor y verifica que los cinco (Anthropic / Gemini / OpenAI / Qwen / OpenRouter) incluyan en línea `cv.md` + `profile.yml` y devuelvan el artefacto (matriz mode + deep + evaluate, 9 casos). `/api/evaluate` conserva su `gemini-eval.mjs` ajustado para ofertas. Suite 1116 → 1125.

---



## [1.72.0] — 2026-06-17

**feat(modes): **Run live** ahora devuelve el artefacto final directamente (contrato de salida de un solo disparo).** Las plantillas padre `modes/<slug>.md` están escritas para sesiones interactivas de Claude Code — varias (cover, contacto, …) hacen una pausa para formular preguntas aclaratorias antes de producir el resultado, lo que hacía que el **Run live** de la interfaz web emitiera un cuestionario en lugar del artefacto. `buildModePrompt` ahora envuelve cada modo en un contrato de salida no interactivo: realiza el análisis (desglose de la oferta, notas sobre la empresa, palabras clave ATS, diferencias perfil↔oferta, elecciones de tono/enfoque) de forma silenciosa, elige valores predeterminados razonables de `cv.md` / `config/profile.yml` para todo lo que la plantilla normalmente preguntaría, y genera únicamente el artefacto final — cerrado con un recordatorio por modo «output ONLY {the cover letter / outreach message / …}». Así, al hacer clic en **Run live** sobre `#/cover` ahora se devuelve la carta de presentación en sí; la misma corrección se aplica a todos los modos genéricos (cover, contacto, interview-prep, project, training, followup, patterns) en los 12 idiomas (el artefacto se redacta en el idioma de la interfaz mediante la directiva de configuración regional). Suite 1103 → 1116.

---



## [1.71.2] — 2026-06-17

**docs(i18n):** publica el pase de consistencia de documentación. El bloque "Translations of this guide" de cada README ahora lista los 11 idiomas hermanos (anteriormente algunos omitían English/Français o se enlazaban a sí mismos), con la línea en blanco antes del salto de sección restaurada. El prompt completo de regresión QA se renombra a la versión actual, y la documentación (`CLAUDE.md`, `CONVENTIONS`, `LOCALIZATION`, `PROJECT-CONTEXT`) se sincroniza con la versión actual y el recuento de pruebas (1103). Sin cambios en el código ni en el comportamiento — solo documentación, por lo que las traducciones de ayuda/UI y todas las funciones de 1.70.0–1.71.1 permanecen sin cambios.

---



## [1.71.1] — 2026-06-17

**fix(i18n): la guía de ayuda integrada está ahora completamente traducida en los 12 idiomas.** Se añadieron `docs/help/{pl,uk,ar}.md` (cada uno con la estructura validada de 19 H2 / 75 H3) para que `#/help` sirva un paquete nativo en polaco, ucraniano y árabe en lugar de recurrir al inglés — `GET /api/help/{pl,uk,ar}` ahora devuelven su propia configuración regional. Integrado en todas las comprobaciones de ayuda (`help-ui`, `help.test`, `help-ru-config-section`, `canonical-docs-coverage`). También se completaron todas las listas de traducción en 12 idiomas: el bloque «Translations of this guide» del README (9 READMEs), las cabeceras «Translations:» de los CHANGELOG localizados (8 archivos) y se actualizaron los recuentos de documentación obsoletos. Suite 1100 → 1103.

---



## [1.71.0] — 2026-06-16

**feat(cover): genera un PDF de carta de presentación directamente desde `#/cover`.** El modo cover (añadido en v1.70.0) produce el texto de la carta; el resultado ofrece ahora un botón **Generate PDF** que lo renderiza a través del pipeline compartido de markdown→PDF en línea (`POST /api/stream/pdf/inline` → `generate-pdf.mjs`), la misma ruta que usa interview-prep. Ahora puedes generar la carta y producir un PDF sin salir del SPA.

**test/docs: endurecimiento de revisión de v1.70.0.** Se añadió cobertura CI-aislada para el modo cover (lista de permisos + ensamblado de prompt), el selector `<select>` de banderas + RTL árabe (`dirFor`/`<html dir>`), `top.langLabel` en cada locale, el cableado del PDF de carta de presentación, y la directiva de locale de `prompts.mjs` + scaffolding para fr/pl/uk/ar. Se actualizaron las referencias obsoletas «todos los 8» → 12 locales en `docs/sdd/CONVENTIONS.md` y el prompt de regresión QA del proyecto completo.

---



## [1.70.0] — 2026-06-16

**feat(i18n): tres nuevos idiomas de interfaz — polaco (pl), ucraniano (uk) y árabe (ar, con RTL completo) — llevando la SPA a 12 idiomas, que coinciden con todos los idiomas del README del proyecto padre career-ops.** Cada nuevo idioma incluye un diccionario completo de 697 claves (`public/js/lib/locales/i18n-dict.{pl,uk,ar}.js`), validado por las suites existentes de paridad / cobertura / sin-fugas-latinas / sin-datos-personales. El árabe añade soporte genuino de derecha a izquierda: `i18n.js` establece `<html dir="rtl">` para idiomas RTL y un bloque `[dir="rtl"]` con alcance limitado en `app.css` refleja la interfaz (barra lateral, cajón de notificaciones, tablas y citas en markdown, espaciado en línea) — los idiomas LTR permanecen byte a byte sin cambios. Nueva clave `top.langLabel` (×12) nombra el selector para lectores de pantalla.

**feat(ui): el selector de idioma `<select>` con icono de bandera reemplaza la fila de botones envolventes.** Con 12 idiomas, la antigua fila `.lang-btn` se desbordaba en tres líneas en la barra lateral; un `<select>` nativo (cada opción precedida por un emoji de bandera) escala limpiamente, es compatible con teclado y lectores de pantalla de serie, y se mantiene seguro con CSP (manejador de cambio mediante `addEventListener`, sin JS en línea). Las banderas degradan a letras de región donde la plataforma carece de glifos de bandera, por lo que la etiqueta del idioma es siempre el identificador principal.

**feat(cover): se porta el modo de carta de presentación del proyecto padre (career-ops v1.10.0 + saludo de v1.11.0) a la SPA.** Nueva página `#/cover` dentro del grupo de navegación de Solicitud, construida sobre el ejecutor de modos genérico: descripción del puesto + empresa/rol + un saludo opcional → una carta personalizada generada a partir de `cv.md` / `modes/_profile.md`. Se añadió `cover` a la lista `MODE_ALLOWLIST` del servidor y un bloque i18n `cover.*` (×12 idiomas).

**chore(compat): seguimiento del proyecto padre career-ops v1.11.0.** Se verificó que el contrato de lectura/escritura está intacto — `data/applications.md` sigue siendo la fuente de verdad en markdown (el índice de seguimiento SQLite de v1.11.0 es una caché derivada), las columnas del seguimiento siguen siendo mapeadas por encabezado. `parentVersion` ahora indica 1.11.0.

**fix(i18n): se cierra una brecha latente donde el francés (añadido en v1.61.0) faltaba en `server/lib/prompts.mjs` en `LOCALE_NAMES` y `SCAFFOLD_STRINGS`** — las llamadas LLM en francés caían silenciosamente a la salida en inglés y andamiaje en inglés. fr/pl/uk/ar están ahora todos conectados al camino de configuración regional del prompt.

> Seguimientos conocidos: la guía de ayuda integrada (`docs/help/`) vuelve al inglés para pl/uk/ar (la interfaz en sí está completamente localizada); la entrevista de incorporación interactiva del proyecto padre, el descubrimiento ATS inverso y los nuevos proveedores de escaneo aún no están disponibles en la SPA.

---




## [1.69.2] — 2026-06-12

**fix(test): corrige una fuga de aislamiento de tests que permitía que `npm test` sobrescribiera tus `config/profile.yml` y `data/scan-history.tsv` reales.** `tests/critical-fixes.test.mjs` importaba `prompts.mjs` (→ `paths.mjs`) en la parte superior del archivo, así que `PROJECT_ROOT` se resolvía al directorio padre real antes de que `before()` fijara `CAREER_OPS_ROOT` a un directorio temporal — y `PUT /api/profile` filtraba la fixture «Acceptance Test» a tu perfil real en cada ejecución. Solución: cargar `prompts.mjs` mediante `import()` dinámico dentro de `before()`. Nuevo `tests/test-root-isolation.test.mjs` (2 casos) protege toda la suite frente a ese patrón. Sin cambios de código de producción. Suite 1084 → 1086.

---



## [1.69.1] — 2026-06-12

**fix(scan): `#/scan` ya no trunca silenciosamente los barridos regionales grandes.** El conjunto mostrado por región estaba limitado a 500 (un escaneo RU real de 1352 ofertas coincidentes mostraba solo 500; 852 ocultas — el síntoma «2000 escaneadas, ~600 mostradas»). Ambos escáneres usan ahora una constante compartida y configurable por entorno `MAX_STORED_RESULTS` (por defecto 2000, anulable con `SCAN_MAX_RESULTS`). Solo afecta a la visualización: las adiciones a `pipeline.md` / `scan-history.tsv` ya usaban el conjunto sin recortar. **fix(health/ui): las tarjetas de comprobación de `#/health` ya no se desbordan.** Un nombre/valor largo chocaba con el botón **Fix →** y la insignia de estado; la fila ahora se encoge y se ajusta mediante `.health-check-row`. Nuevas pruebas `scan-result-cap` + `health-card-overflow`. Suite 1079 → 1084.

---



## [1.69.0] — 2026-06-12

**feat(scan): autodescubrimiento de adaptadores del escáner (P-14) — basta con dejar un `.mjs` en `server/lib/sources/` para registrar una nueva fuente.** Antes de v1.69, la lista de fuentes en `server/lib/sources/registry.mjs` era un arreglo estático mantenido a mano: añadir un adaptador exigía editar tanto `<id>.mjs` como `registry.mjs`. Cierra la mitad pendiente del ítem P-14 de la hoja de ruta (`docs/ROADMAP.md`). Ahora cada `*.mjs` de `server/lib/sources/` se carga dinámicamente al arrancar el módulo; cada adaptador declara su identidad mediante un bloque autodescriptivo `export const meta = { value, label, region, configKey? }`. Los 12 adaptadores incluidos (ashby / greenhouse / lever / rss / smartrecruiters / workable / workday + geekjob / getmatch / habr / hh / trudvsem) reciben un `meta`; `registry.mjs` usa `readdirSync` + `import()` dinámico resuelto vía top-level await (estándar ESM Node 18+). La API pública (`SOURCES`, `SOURCES_BY_REGION`, `RU_CONFIG_KEYS`, `getRegionalSources`) no cambia: todos los imports existentes siguen funcionando. La validación rechaza `meta` mal formados y registra un `console.warn` por archivo problemático. Nuevo `tests/sources-registry-discovery.test.mjs` con 14 casos. Suite 1065 → 1079.

---



## [1.68.2] — 2026-06-07

**fix(bin): los verbos de la CLI vía `npx` / `npm link` estaban rotos — la ruta del bin ahora se resuelve a través de enlaces simbólicos.** npm y npx exponen `career-ops-ui` como un enlace simbólico bajo `node_modules/.bin/`, donde el antiguo `dirname "${BASH_SOURCE[0]}"` apuntaba a `.bin` en lugar de a la raíz del paquete, por lo que `npx career-ops-ui init` ejecutaba `node node_modules/scripts/init.mjs` y fallaba con `MODULE_NOT_FOUND` (las ejecuciones locales tras `npm install` no se veían afectadas, lo que ocultaba el fallo). Ahora `bin/career-ops-ui.sh` y `bin/start.sh` canonizan `SCRIPT_DIR` a través de la cadena de enlaces (bucle `readlink` + `cd -P`), de modo que cada verbo funciona desde el repo, vía `npm link` y vía `npx`. Añade un bloqueo de regresión en `tests/sh-files.test.mjs` que ejecuta un verbo a través de un enlace simbólico estilo `.bin`. Suite 1065/1065.

---



## [1.68.1] — 2026-05-29

**fix(scan): timeout de fetch por fuente 10s → 60s.** El fail-fast de 10s de v1.67.1 también cortaba tableros Ashby lentos pero vivos que solo necesitaban más tiempo. Sube el valor por defecto a un minuto para que esos respondan. Compensación: una fuente realmente muerta/colgada ahora ocupa una ranura de concurrencia durante los 60s completos (escaneo peor-caso más lento), y los que se cuelgan crónicamente (Perplexity, Supabase, Resend, …) probablemente sigan caducando — un arreglo por fuente / menor concurrencia de Ashby los resolvería bien. Override con `SCAN_FETCH_TIMEOUT_MS`. Suite 1063/1063.

---



## [1.68.0] — 2026-05-29

**feat(scan): panel de filtros de resultados rediseñado — campos con etiqueta, botón Aplicar, opción Presencial y un filtro de salario que funciona.** Cada filtro de `#/scan` es ahora un campo con etiqueta (etiqueta **encima** del control, no un placeholder): Buscar · Tipo · Salario desde · Salario hasta · Fuente · Alcance. Un botón **Aplicar** explícito (más **Restablecer**, y Enter en cualquier campo) reejecuta el filtro; una pista en la página explica cómo funciona. **El rango salarial ahora filtra de verdad** — al fijar un valor *desde*/*hasta*, los empleos cuya remuneración queda fuera del rango **y los empleos sin salario indicado** se descartan (solape de rangos; se ignora la divisa). El filtro de Tipo gana una opción **Presencial** junto a Remoto / Híbrido / Reubicación. Nuevas claves i18n ×9; `salaryInRange` ahora estricto; suite 1063/1063.

---



## [1.67.1] — 2026-05-29

**fix(scan): timeout de fetch por fuente 30s → 10s (fail-fast).** La subida a 30s de v1.67.0 solo recuperó ~la mitad de los tableros Ashby lentos; el resto (Perplexity, Supabase, Resend, DeepL, Ramp, …) se cuelgan sin importar el deadline, así que un timeout mayor solo estancaba cada escaneo esperando ranuras muertas. 10s falla rápido en los que se cuelgan crónicamente y mantiene los escaneos ágiles. Override con `SCAN_FETCH_TIMEOUT_MS`. Suite 1060/1060.

---



## [1.67.0] — 2026-05-29

**feat(scan): filtro de rango salarial (desde / hasta) en `#/scan`, y un timeout de fetch por fuente más largo.** La tabla de resultados gana dos campos numéricos — salario **desde** / **hasta** — junto a los filtros de texto y remoto. El salario en texto libre de cada fila (`от 100 000 до 200 000 ₽`, `120000-150000 USD`, `$120K–$150K`, …) se parsea a un rango numérico y se compara con semántica de rangos solapados; las filas sin salario publicado se conservan, así el filtro acota la lista en vez de vaciarla (la comparación ignora la divisa — sin conversión de cambio). También **sube el timeout de fetch por fuente de 15s → 30s** (override: `SCAN_FETCH_TIMEOUT_MS`): los payloads `includeCompensation` de Ashby tardaban habitualmente >15s con concurrencia ×8, así que ~30 tableros Ashby caían por timeout en cada escaneo. Nuevos `window.Skills.parseSalaryRange`/`salaryInRange` + i18n ×9; 13 pruebas nuevas; suite 1060/1060.

---



## [1.66.0] — 2026-05-28

**feat(scan): las fuentes RU ahora recorren TODAS las páginas, no solo la primera.** hh.ru, Habr Career y Trudvsem solo paginaban los primeros ~50 resultados por consulta; ahora siguen la paginación hasta el final — `&page=N` para hh.ru/Habr, `offset`/`meta.total` para Trudvsem — deduplicando entre páginas y parando cuando una página no aporta nada nuevo (o en un tope de seguridad de 50 páginas). Una consulta como "Backend разработчик" devuelve ahora el conjunto completo (p. ej. hh.ru PHP 17 → 55+ en 3 páginas; Trudvsem devuelve los 72). Cada página conserva el timeout + AbortSignal. 4 pruebas nuevas; suite 1045/1045.

---



## [1.65.0] — 2026-05-28

**feat(scan): hh.ru ahora se scrapea desde su web pública en vez de la API JSON — funciona desde cualquier IP, sin proxy.** `api.hh.ru` empezó a devolver un `403 forbidden` a cualquier cliente programático sin importar la IP ni el User-Agent (un bloqueo anti-bot de borde). La web (`hh.ru/search/vacancy`) sí sirve resultados completos a cualquier cliente tipo navegador, así que el adaptador ahora parsea ese HTML (como Habr Career). **Elimina la variable `HH_PROXY` de 1.64.0 y la dependencia `undici`** — sin proxy, clave ni User-Agent. Tests reescritos para el parser HTML; suite 1041/1041.

---



## [1.64.0] — 2026-05-27

**feat(scan): enruta la petición a hh.ru por un proxy ruso mediante `HH_PROXY`.** hh.ru bloquea su API por **IP**, no por User-Agent — por eso `HH_USER_AGENT` por sí solo nunca levantaba un 403 desde un nodo de salida no ruso. Define `HH_PROXY` con la URL de un proxy ruso HTTP/HTTPS (p. ej. `http://user:pass@ru-host:port`) y **solo** la petición a hh.ru pasa por él; las demás fuentes mantienen su conexión directa. Construido sobre el `ProxyAgent` de `undici` (nueva dependencia de runtime); el dispatcher se omite por completo cuando `HH_PROXY` no está definido. 3 pruebas nuevas; suite 1041/1041.

---



## [1.63.2] — 2026-05-27

**feat(scan): % de progreso en vivo + detalle por fuente en la consola de `#/scan`.** La barra ahora es **determinada** — los escáneres emiten eventos de progreso (EN: por empresa; RU: por consulta) vía SSE, y la barra se llena con una etiqueta **«Scanning… NN%»** (la franja animada solo hasta el primer evento). El primer fallo de cada fuente (timeout / 403 / red) se registra en detalle en la consola; los repetidos se suprimen. 1 prueba nueva; suite 1040/1040.

---



## [1.63.1] — 2026-05-27

**style(scan): barra de progreso de `#/scan` más visible.** El indicador ahora lleva un rótulo visible **«Scanning…»** y la barra pasó a **8px** (antes 4px finos), claramente perceptible durante el escaneo. Sin cambios de comportamiento.

---



## [1.63.0] — 2026-05-27

**feat(scan): timeout por petición + barra de progreso en `#/scan`.** Las peticiones de fuentes no tenían límite de tiempo, así que una fuente atascada (p. ej. `api.hh.ru` desde una IP bloqueada) podía **colgar todo el escaneo**. El nuevo `server/lib/fetch-timeout.mjs` envuelve el `fetchImpl` de los escáneres (`makeTimeoutFetch`, por defecto **15s**, configurable con `SCAN_FETCH_TIMEOUT_MS`); una fuente expirada se registra como error no fatal y el escaneo continúa. `#/scan` muestra una barra de progreso durante el escaneo (`scan.progress` en las 9 localizaciones). 7 pruebas nuevas; suite 1039/1039.

---



## [1.62.3] — 2026-05-27

**docs: instalación aclarada (career-ops-ui corre dentro de `career-ops/web-ui/`) + solución de problemas de `init`, en las 9 localizaciones.** Sección de instalación reescrita en **Option 1** (un curl) / **Option 2** (clonar la UI *dentro* de un proyecto career-ops existente como `web-ui`) + verbos CLI + configuración del proveedor + bloque **Troubleshooting `init`**. Nota de estructura anidada añadida a `/help` §1 Setup; resumen de toda la línea v1.62.* en el README. Solo documentación; sin cambios de código.

---



## [1.62.2] — 2026-05-27

**fix(help): el filtro de `#/help` ahora es de texto completo (encuentra subsecciones H3 como RSS).** El filtro de búsqueda/TOC de la página de ayuda solo coincidía con títulos de sección H2, por lo que la documentación RSS de v1.62.x (un H3 bajo §5 Portals & sources) no se encontraba. Ahora el cuerpo de cada sección se indexa en el filtro, así que buscar p. ej. «RSS» muestra §5. Solo del lado del cliente; sin cambios de API.

---



## [1.62.1] — 2026-05-27

**feat(scan): RSS en el filtro de fuentes + corrección de ubicación RSS.** El desplegable de filtro de fuentes en `#/scan` ahora incluye **RSS** (añadido a `server/lib/sources/registry.mjs` + la lista de respaldo del SPA), por lo que los resultados de portales RSS (LaraJobs, WeWorkRemotely, …) se filtran como cualquier fuente ATS. El adaptador RSS ya no asigna la etiqueta `<category>` del feed a `location` — esas etiquetas hacían que `location_filter` descartara erróneamente puestos remotos; ahora `location` queda vacío y los feeds pasan el filtro de ubicación. Tooltips/etiquetas del botón de escaneo y la cadena de lista de fuentes actualizadas en las 9 localizaciones (Workable / SmartRecruiters / Workday / RSS). Snapshot i18n y prueba del endpoint de fuentes (6 → 7 EN) actualizados.

---



## [1.62.0] — 2026-05-27

**feat(scan): adaptador RSS genérico para portales de empleo no-ATS.** Un nuevo adaptador `rss` (`server/lib/portals/adapters/rss.mjs` + `server/lib/sources/rss.mjs`) permite al escáner extraer ofertas de cualquier feed RSS — LaraJobs, WeWorkRemotely, RemoteOK, golangprojects y otros portales fuera de Greenhouse/Ashby/Lever. Sin nuevas dependencias: el análisis del feed usa regex con soporte de CDATA y entidades HTML (títulos/empresas sin etiquetas, code points astrales decodificados de forma segura). Se activa por empresa con `provider: rss` / `rss:` / `feed_url:` en `portals.yml`, sin interceptar empresas ya emparejadas con ATS. `ALL_ADAPTERS` crece 6 → 7. 29 nuevas pruebas; documentado en las 9 localizaciones del README.

---



## [1.61.1] — 2026-05-22

**fix(i18n): localiza el title + aria-label del conmutador de tema en los 9 idiomas (MINOR-001).** El botón de tema claro/oscuro (`#theme-toggle`) tenía `title="Toggle theme"` y `aria-label="Toggle theme"` codificados en `index.html` — el tooltip y el texto para lectores de pantalla nunca se traducían, en ningún idioma. Nueva clave `top.themeToggle` + un manejador `data-i18n-title` en `applyI18n()` (espejo del arreglo de aria-label de búsqueda de v1.58.15) localizan ambos atributos al arrancar y en cada cambio de idioma. Bloqueado por `tests/playwright-theme-toggle-i18n.mjs` (9 idiomas + cambio en runtime) y dos guardas estáticas. Único hallazgo LOW del sign-off de v1.61.0. (MINOR-001)

---



## [1.61.0] — 2026-05-22

**feat(i18n): añade el francés como 9.º idioma de la interfaz.** Nuevo diccionario por idioma `public/js/lib/locales/i18n-dict.fr.js` (`window.__I18N_DICT_FR`), con paridad completa de **668 claves** con el inglés; nuevo paquete de ayuda `docs/help/fr.md` (**19 H2 / 73 H3**, paridad estructural exacta con `en`). `fr` queda registrado en el conmutador de idioma y la autodetección del navegador (`i18n.js`), en el ensamblador (`i18n-dict.js`), en `index.html` (etiqueta `<script>` antes del ensamblador), en el snapshot de test y en todas las listas de locales de los tests. La tabla de traducción inicial proviene de la **PR #9** (contribución de la comunidad). Sin cambios de lógica: `t()` y todas las vistas no cambian. **1001 / 1001** pruebas unitarias; el barrido de locales de Playwright crece a 9 subtests. (FR-LOCALE)

---



## [1.60.0] — 2026-05-22

**refactor(i18n): divide el megaarchivo de 8 columnas en archivos por idioma (I18N-SPLIT).** El diccionario de traducciones vivía en un único `public/js/lib/i18n-dict.js`; ahora hay **un archivo por idioma** en `public/js/lib/locales/` más `i18n-dict.aliases.js`, para que un traductor edite un solo idioma de forma aislada (estilo i18next / OpenWA). `i18n-dict.js` es ahora un **ensamblador** que reconstruye exactamente el mismo `window.__I18N_DICT`, así que `t()` y todas las vistas no cambian. Se carga de forma síncrona vía `<script src>` — sin paso de compilación ni fetch. Un snapshot demuestra que la migración no pierde nada (678 claves). Herramientas y ~25 tests adaptados; nuevos `tests/i18n-locale-files.test.mjs` y `tests/playwright-locale-sweep.mjs` (cada página × 8 idiomas en Chromium real). 994 → **1000** unitarios · 62 → **70** Playwright. Sin cambios de comportamiento. (I18N-SPLIT)

---



## [1.59.13] — 2026-05-21

**fix(i18n): colapsar claves duplicadas reales con @alias + purga final de datos personales.** Nombre real del maintainer eliminado de fixtures de test y reportes QA (→ `Jane Doe`); `LICENSE`/`package.json` → handle `Fighter90`. Mecanismo `@alias` colapsa las 10 claves idénticas en los 8 locales; `nav.config`/`config.title` NO se fusionan (divergen en español). 991 → **994** tests. (I18N-CL3)

---



## [1.59.12] — 2026-05-21

**fix(i18n): limpieza de i18n-dict.js — pre-fr (I18N-CL1, I18N-CL2, I18N-CL4).** Eliminado dato personal en `training.coursePh` (→ placeholder genérico), restaurado `followup.lastPh` como pista de formato (no fecha fija), añadido `npm run audit:i18n`. Los grupos de valores duplicados son intencionales (roles de UI distintos) — ver cabecera del diccionario. (I18N-CL1, I18N-CL2, I18N-CL4)

---



## [1.59.11] — 2026-05-21

**fix(test): v1.59.11 — la suite e2e-comprehensive ahora pasa 23/23 (era 11/23).** Causa raíz: `page.goto(baseUrl + '/#/X')` es un no-op para cambios solo de hash en Playwright. El nuevo helper `goRoute(hash)` rebota por `about:blank` antes de cada `goto` y fuerza una navegación real. (e2e-harness-r1)

---



## [1.59.10] — 2026-05-21

**fix(api): NEW-F1-sub-r1 (v1.59.10) — middleware de `..` crudo movido arriba de todas las rutas `/api`.** El de v1.59.8 estaba después de `app.all` y nunca disparaba. Ahora corre antes de la normalización de Express. (NEW-F1-sub-r1)

---



## [1.59.9] — 2026-05-21

**fix(ux): UX-A5-r4 (v1.59.9) — marcador de debug `data-toc-spy="active"` + lock-test conductual del scroll-spy del Help TOC.** Sexto ciclo: las 5 cerraduras anteriores pasaron las pruebas estáticas pero el bug persistía. v1.59.9 añade marcador, paint inicial síncrono, re-compute con doble rAF, listener de resize, y limpieza completa en hashchange. (UX-A5-r4)

---



## [1.59.8] — 2026-05-21

**fix(ux+api): v1.59.8 — UX-A5-r3 + NEW-F1-sub (HIGH + LOW agrupados).** Excepción de doctrina autorizada por el reporte FINAL-REGRESSION-v1.59.7. UX-A5-r3: `#/help` cambia el IntersectionObserver por un listener `scroll` con rAF throttling — tras 4 ciclos de fallos del IO, ahora el scroll-spy es robusto en todos los modos de scroll. NEW-F1-sub: middleware que rechaza `..` crudos en `/api/*` con 404 JSON. (UX-A5-r3 · NEW-F1-sub)

---



## [1.59.7] — 2026-05-20

**fix(api): NEW-D3-cache (v1.59.7) — `GET /api/cv` envía `Cache-Control: no-store`.** El CV es el artefacto principal del usuario; siempre revalidar. (NEW-D3-cache)

---



## [1.59.6] — 2026-05-20

**feat(a11y): NEW-D2-motion (v1.59.6) — respeto a `prefers-reduced-motion: reduce`.** Nuevo bloque `@media` neutraliza animaciones, transiciones y `scroll-behavior`. (NEW-D2-motion)

---



## [1.59.5] — 2026-05-20

**fix(api): NEW-F1 (v1.59.5) — `/api/*` desconocido devuelve 404 JSON en cada verbo.** `app.get` → `app.all`. (NEW-F1)

---



## [1.59.4] — 2026-05-20

**fix(ui): NEW-OR1 (v1.59.4) — chip Active/Keys en `#/config` ahora libre de races.** Construye los nodos antes del swap, token de in-flight, caché del último estado bueno. (NEW-OR1)

---



## [1.59.3] — 2026-05-20

**fix(ux): UX-A5-r2 (v1.59.3) — scroll-spy en `#/help` reforzado.** rootMargin ampliado de 10 % a 25 % de banda visible + estado inicial calculado al montar. (UX-A5-r2)

---



## [1.59.2] — 2026-05-20

**fix(ui): v1.59.2 — chip Active/Keys: cuenta correcta, nombre del proveedor capitalizado, sin solapamiento.** (post-v1.59.1 hotfix)

---



## [1.59.1] — 2026-05-20

**fix(test): v1.59.1 — NEW-D1 guard acepta el copy ES pulido en UX-A11.** Relajada la regex que bloqueaba `pipe.title[es]` a `vacantes`. Ahora también acepta `candidaturas`. (v1.59.1)

---



## [1.59.0] — 2026-05-20

**feat(ui): UX-A14 (v1.59.0) — Pase de auditoría mobile (≤ 420 px).** Cinco correcciones en un nuevo bloque `@media (max-width: 420px)`: card-row 1-up, hero CTAs apilados, page-header apilado, qa-grid floor 160 px, api-keys summary compacto. (UX-A14)

---



## [1.58.65] — 2026-05-20

**test(ui): UX-A2 (v1.58.65) — test de bloqueo del field-form estructurado de Modes.** Nuevo test que protege la implementación v1.54.3 contra regresiones. (UX-A2)

---



## [1.58.64] — 2026-05-20

**fix(i18n): UX-A11 (v1.58.64) — pulido del copy en español.** eval.subtitle ahora usa ajuste del CV, Puntaje, cabecera, informe. pipe.title ahora es Pipeline de candidaturas. (UX-A11)

---



## [1.58.63] — 2026-05-20

**fix(ui): UX-A15 (v1.58.63) — tile Pipeline del Dashboard con peso visual primario.** El tile Pipeline ahora destaca con borde de acento, ícono más grande y etiqueta en negrita. (UX-A15)

---



## [1.58.62] — 2026-05-20

**feat(ui): UX-A9 (v1.58.62) — chip sticky de resumen en la pestaña API keys.** `#/config → API keys` ahora muestra arriba un chip sticky con el proveedor activo y el conteo de claves configuradas. (UX-A9)

---



## [1.58.61] — 2026-05-20

**docs(readme): UX-A8 (v1.58.61) — sección de limpieza para primera ejecución añadida en los 8 READMEs.** Ahora se documenta el paso `make clean-test-fixtures` para purgar las dos URLs fixture QA antes del primer scan. (UX-A8)

---



## [1.58.60] — 2026-05-20

**feat(ui): UX-A12 (v1.58.60) — Cajón de notificaciones con Borrar todo + descartar por entrada.** Nuevo botón global y × por entrada en el panel de notificaciones. (UX-A12)

---



## [1.58.59] — 2026-05-20

**feat(ui): UX-A13 (v1.58.59) — CTA accionable «Fix →» en filas de salud que fallan.** Las filas con FAIL/OPTIONAL ahora muestran un botón ghost que enlaza directamente con la pestaña de configuración correspondiente. (UX-A13)

---



## [1.58.58] — 2026-05-20

**fix(ux): UX-A10 (v1.58.58) — protección contra perder edición no guardada en `#/cv`.** Ahora `beforeunload` (cierre del navegador) y `hashchange` (navegación SPA) muestran confirmación localizada antes de abandonar la página con buffer sucio. (UX-A10)

---



## [1.58.57] — 2026-05-20

**test(ui): UX-A7 (v1.58.57) — bloqueo de regresión sobre el contrato de refresco automático del cost-line.** Nueva prueba estática asegura que el evento `providers-changed` se despacha, se suscribe y que todas las vistas de asesor llaman a `UI.providerCostHint`. (UX-A7)

---



## [1.58.56] — 2026-05-20

**fix(a11y): UX-A4 (v1.58.56) — `.lang-btn` cumple el tamaño mínimo de objetivo táctil WCAG 2.5.8.** Antes los botones de idioma medían 23–25 px de alto, por debajo del piso de 24×24 px. Ahora `min-height: 28px` + `min-width: 28px` garantizan el cumplimiento WCAG 2.2 AA. (UX-A4)

---



## [1.58.55] — 2026-05-20

**feat(ui): UX-A3 (v1.58.55) — chip de proveedor activo en el Dashboard.** El hero de `#/dashboard` ahora muestra qué proveedor LLM está activo (`⚡ Live evals: Anthropic claude-sonnet-4-6` o `📋 Manual prompt mode`). Se actualiza automáticamente al cambiar `LLM_PROVIDER` en `#/config` y al recuperar foco en la pestaña. (UX-A3)

---



## [1.58.54] — 2026-05-20

**fix(ux): UX-A1 (v1.58.54) — aviso defensivo de estructura para el brief de Deep.** Cuando el brief guardado no incluye al menos 3 de las 6 secciones canónicas (Company snapshot / Engineering culture / Recent news / Glassdoor / Interview process / Negotiation leverage), `public/js/views/deep.js` antepone un aviso no bloqueante con enlace a la referencia. Solución a nivel de UI; la corrección en el prompt vive en el proyecto padre. (UX-A1)

---



## [1.58.53] — 2026-05-20

**fix(ux): UX-A6 — todo saved-card pasa por un único helper `renderSavedCard()`.** Garantiza la estructura `<span>+<time>` en cada path de renderizado. 948 → **949** unitarios. (UX-A6)

---

## [1.58.52] — 2026-05-20

**fix(ux): UX-A5 — scroll-spy del TOC en `#/help` ahora dispara correctamente.** Regresión de v1.58.45 (setTimeout(0) era demasiado temprano). Fix: refs directas a `headings` + doble `requestAnimationFrame`. 947 → **948** unitarios. (UX-A5)

---

## [1.58.51] — 2026-05-20

**chore(docs): v1.58.51 — limpieza final del ciclo v1.58.37 → v1.58.50 (14 releases).** Sin cambios de código. qa/ reorganizado (todo lo version-locked en `archive/v158-cycle/`); 6 perennials en raíz. `REGRESSION-FINAL §13` documenta cada invariante v1.58.37→.50. `UX-AUDIT-PROMPT.md` extendido. Baseline sin cambios (947/947). (housekeeping)

---

## [1.58.50] — 2026-05-20

**docs: DOC-1 — `qa/REGRESSION-FINAL.md` añade §5a documentando que los cuerpos de error del servidor son inglés-por-política.** Cierra NEW-D4 como `not-a-finding`. Recomendación A del spec. **Cierra la cola v1.58.37 → v1.58.50 de FIX-PROMPT-FINAL-EXHAUSTIVE.md (14 releases).** 946 → **947** unitarios. (DOC-1)

---

## [1.58.49] — 2026-05-20

**chore(tooling): TOOL-1 — `make clean-test-fixtures` + script para eliminar líneas `example.com` de `data/pipeline.md` del proyecto padre.** Soporta `--dry-run`. 4 tests CI-isolated. 942 → **946** unitarios. (TOOL-1)

---

## [1.58.48] — 2026-05-20

**fix(ux/onboarding): UX-D-B — banner global en `#/dashboard` cuando el perfil sigue en el template por defecto.** Nuevo `profileFixtureBanner()` que muestra `.hero-banner--warning` al detectar `Profile customized: false` en /api/health. Nuevas claves i18n `onboarding.fixtureWarning` + `onboarding.fixProfile` × 8. 941 → **942** unitarios. (UX-D-B)

---

## [1.58.47] — 2026-05-20

**fix(ux/naming): UX-D-C — el botón "Quick scan" de la barra superior pasa a llamarse `Abrir Scan` para reflejar que solo navega (no inicia un scan).** Actualizado en las 8 locales. 940 → **941** unitarios. (UX-D-C)

---

## [1.58.46] — 2026-05-20

**fix(ux): UX-D-D — checklist de `#/apply` sustituye `{company}-{role}` por slugs derivados del URL/JD.** Antes los placeholders se mostraban literalmente. Nuevas funciones `extractSlugs` + `substitutePlaceholders` reconocen Greenhouse/Lever/Ashby/Workable/SmartRecruiters/Workday. Fallback `[company]/[role]`. 939 → **940** unitarios. (UX-D-D)

---

## [1.58.45] — 2026-05-20

**fix(ux): UX-D-K — scroll-spy en el TOC de `#/help` resalta la sección actual.** `IntersectionObserver` aplica `.toc-current` al enlace cuyo H2 está en la banda de lectura. 938 → **939** unitarios. (UX-D-K)

---

## [1.58.44] — 2026-05-20

**fix(ux): UX-D-L — el brief abierto en Saved-research de `#/deep` tiene un botón × para cerrar.** Antes no había forma de cerrar el brief sin desplazarse o navegar. Nueva clave `deep.closeBrief` × 8. 937 → **938** unitarios. (UX-D-L)

---

## [1.58.43] — 2026-05-20

**fix(ux): UX-D-F — submit vacío en `#/evaluate` muestra toast localizado distinto.** Antes confundía vacío con "demasiado corto". Nueva clave `eval.emptyJd` × 8. 936 → **937** unitarios. (UX-D-F)

---

## [1.58.42] — 2026-05-20

**fix(ux): UX-D-J — paridad del chip de ETA en todas las páginas de advisor.** Antes solo `#/auto` mostraba "⏱ ~1–2 min". Ahora también `#/evaluate`, `#/deep`, y las 5 mode-pages muestran `⏱ ~30s` (clave `advisor.eta` × 8). 935 → **936** unitarios. (UX-D-J)

---

## [1.58.41] — 2026-05-20

**fix(ux/truthfulness): UX-D-I — la cost-hint vuelve a consultar al cambiar de pestaña + en evento `providers-changed`.** Antes solo se cargaba una vez; ahora se re-fetch via `visibilitychange` + un `CustomEvent` que dispara `#/config` al guardar. 934 → **935** unitarios. (UX-D-I)

---

## [1.58.40] — 2026-05-20

**fix(ux/docs): UX-D-H — regression-lock para que toda URL `career-ops.org/docs/...` visible siga siendo clickeable.** Nueva `tests/external-doc-links.test.mjs` valida views/*.js y docs/help/*.md. 932 → **934** unitarios. (UX-D-H)

---

## [1.58.39] — 2026-05-20

**fix(ux): NEW-D2 — botón Refresh en el header del panel con feedback explícito.** Distinto del Refresh del banner de conexión; este re-fetch in-place sin recargar la página. 2 nuevas claves i18n. 931 → **932** unitarios. (NEW-D2)

---

## [1.58.38] — 2026-05-20

**fix(a11y): NEW-D3 (WCAG 4.1.2) — input de búsqueda de `#/tracker` con `aria-label` localizado distinto del placeholder.** Antes solo había placeholder; SR no escuchaban el propósito. Nueva clave `track.searchAria` × 8 idiomas, distinta del placeholder. 930 → **931** unitarios. (NEW-D3)

---

## [1.58.37] — 2026-05-20

**fix(i18n): NEW-D1 — H1 de `#/pipeline` localizado en es/pt-BR/ru + 2 fugas RU corregidas.** `pipe.title` en `es` ahora `Pipeline de vacantes`; nuevo `tests/i18n-no-latin-leaks.test.mjs` que también atrapó `ru.contacto.title` y `ru.health.title`. 928 → **930** unitarios. (NEW-D1)

---

## [1.58.36] — 2026-05-20

**chore(docs): v1.58.36 — limpieza completa al cerrar el ciclo v1.58.x.** Sin cambios de código. (1) qa/: 3 snapshots versionados (`REGRESSION-END-TO-END-v1.58.16/33/35.md`) archivados en `qa/archive/v158-cycle/`. (2) `REGRESSION-FINAL.md` añade **§12** con todos los invariantes v1.58.4 → v1.58.35. (3) `UX-AUDIT-PROMPT.md` extendido con 30 filas cerradas. (4) docs/architecture/ actualizado (FRONTEND drawer, TESTING totales 928/62/20/23). (5) CLAUDE.md gana sección "Lecciones difíciles del ciclo v1.58.x". (6) README ×8 con nueva fila "Notificaciones 🔔" + conteo de tests corregido. Baseline sin cambios. (housekeeping)

---

## [1.58.35] — 2026-05-20

**fix(ui): v1.58.35 — el drawer de notificaciones ya no se auto-abre + nueva §18 "Notificaciones" en la ayuda.** Bug v1.58.34: `.notif-drawer { display: flex }` ganaba contra UA `[hidden] { display: none }`. Fix con `.notif-drawer[hidden] { display: none }` explícito + sólo se abre al hacer clic en el sino. Nueva §18 en las 8 traducciones de la ayuda con la tabla de categorías. 927 → **928** unitarios. (reporte de usuario)

---

## [1.58.34] — 2026-05-20

**feat(ui): v1.58.34 — Drawer de notificaciones (cierra U-13 por completo).** Sobre la captura de v1.58.33: nueva API `UI.onToast(fn)` (pub/sub), campana 🔔 en la top-bar con badge de no leídos, drawer derecho con título/vacío/items localizados (`notif.* × 8`). Esc + cerrar + click en la campana cierran. 926 → **927** unitarios. (U-13 follow-up)

---

## [1.58.33] — 2026-05-20

**fix(ux): U-13 + U-14 + U-15 — diario de toasts (cap 50 + `UI.getToastHistory()`) + selector de seguridad para `.page-header h1 + p` + indicador de cambios sin guardar en `#/cv`.** Cierra el ciclo v1.58.x. Nueva clave i18n `cv.unsaved` × 8 idiomas. 925 → **926** unitarios. (U-13/U-14/U-15)

---

## [1.58.32] — 2026-05-20

**fix(ux): U-12 — la barra de filtro del TOC de ayuda gana `min-width: 16ch` para que los placeholders KO/JA no se recorten.** Clase `.help-toc__filter` añadida. 924 → **925** unitarios. (U-12)

---

## [1.58.31] — 2026-05-20

**fix(ux): U-11 — el encabezado `Legitimacy` del Tracker ahora muestra un chip de info ⓘ con tooltip explicando la escala (Alta/Precaución/Sospechosa).** Nueva clave i18n `track.col.legitimacy.help` × 8 idiomas. 923 → **924** unitarios. (U-11)

---

## [1.58.30] — 2026-05-20

**fix(ux): U-10 — los botones Normalizar / Dedup / Merge del Tracker se desactivan cuando `data/applications.md` está vacío.** Tooltip localizado (`track.fixEmpty` × 8 idiomas) explica que hay que añadir filas primero. 922 → **923** unitarios. (U-10)

---

## [1.58.29] — 2026-05-20

**fix(ux): U-9 — la fila contador ↔ filtro de `#/pipeline` se apila verticalmente en ventanas estrechas.** Nueva clase `.pipeline-controls` + `@media (max-width: 720px)` que estira el filtro a 100% del ancho. 921 → **922** unitarios. (U-9)

---

## [1.58.28] — 2026-05-20

**fix(ux): U-8 — el bloque del prompt generado ahora está colapsado por defecto en las 7 páginas de modo.** Envuelto en `<details class="prompt-block">`; el resumen muestra "Show prompt (N lines)" localizado (`prompt.show` / `prompt.lines` × 8). Copy + Run-live se mantienen visibles. 920 → **921** unitarios. (U-8)

---

## [1.58.27] — 2026-05-20

**fix(ux): U-7 — los divisores ASCII `===` de `verify-pipeline.mjs` se eliminan del modal de resultado.** Regex `^={10,}$` aplicada en el handler antes de renderizar. 919 → **920** unitarios. (U-7)

---

## [1.58.26] — 2026-05-20

**fix(ux): U-6 — el chip de `#/scan` "Active companies N/M" ahora explica N vs M con tooltip + aria-label.** Nueva clave `scan.activeCo.help` × 8 idiomas. 918 → **919** unitarios. (U-6)

---

## [1.58.25] — 2026-05-20

**fix(ux/ia): U-5 — Dashboard deduplica CTAs (eliminados el botón `Open Pipeline` del header y la tarjeta `Scan all sources`).** El sidebar y el héroe ya cubren ambas rutas; las 4× Pipeline / 4× Scan que detectó la QA v1.58.3 quedan reducidas a 2× cada una. 917 → **918** unitarios. (U-5)

---

## [1.58.24] — 2026-05-20

**fix(ux): U-4 — los toasts de error tucan el postfijo "(MÉTODO /ruta · HTTP NNN)" dentro de un `<details>` colapsado.** El postfijo técnico sigue presente en el DOM (invariante de BUG-006), pero el titular humano queda limpio. Nueva clave i18n `toast.details` × 8 idiomas. 916 → **917** unitarios. (U-4)

---

## [1.58.23] — 2026-05-20

**fix(ux): U-3 — el placeholder de `lastContact` en `#/followup` ahora se calcula como hoy − 14 días.** Antes el placeholder era el ISO congelado `2026-04-21` y envejecía mal; ahora se computa en render via `new Date()` con `setDate(getDate() - 14)`. 915 → **916** unitarios. (U-3)

---

## [1.58.22] — 2026-05-20

**fix(ux): U-2 — el H1 de `#/auto` ya no se rompe a 2 líneas por el `✨` inicial.** Antes el `auto.title` contenía `✨ Auto-pipeline para una URL`; el emoji participaba en el wrap. Se separa el emoji en un `<span class="page-icon" aria-hidden="true">` y `.page-header--icon` usa `display: grid`. 914 → **915** unitarios. (U-2)

---

## [1.58.21] — 2026-05-20

**fix(ux): U-1 — H1 + subtítulo de `#/cv` ahora coinciden con el resto de páginas (supersede UX-9 v1.56.0 por diseño).** El chip `.cv-breadcrumb` se eliminó; el header de `#/cv` ahora usa `<h1 class="page-title">` + `<p class="page-subtitle">`. El invariante de UN solo `<h1>` se mantiene. 913 → **914** unitarios. (U-1)

---

## [1.58.20] — 2026-05-20

**fix(i18n/platform): I-6 — el atajo en el pie de barra muestra ⌘K en Mac y Ctrl+K en otros sistemas, con el verbo localizado.** Antes era el literal `CTRL+K — search` en todas las plataformas/idiomas. `top.langhint` ahora usa `{hotkey} — buscar`; `applyFooterHotkey()` sustituye `{hotkey}` por la combinación nativa según `navigator.platform`. 915 → **916** unitarios. (I-6)

---

## [1.58.19] — 2026-05-20

**fix(i18n): I-4 — `#/followup` ruso ya no filtra `cadence` / `follow-up`.** Las cadenas RU del modo followup (H1, hints) usaban `cadence`, `follow-up`, `scope`, `timeline`. Reemplazadas por equivalentes nativos rusos. 914 → **915** unitarios. (I-4)

---

## [1.58.18] — 2026-05-20

**fix(i18n): I-3 — ítems 2/5/13/14 del TOC de ayuda sin restos de inglés en locales no latinos.** Algunos bundles de ayuda aún mostraban `## 2. App settings & API keys`, `## 5. Portals & Sources`, `## 13. Mode prompts`, `## 14. Apply checklist` (ru/ja/ko/zh-CN/zh-TW). Ahora totalmente localizados en los 8 idiomas. 913 → **914** unitarios. (I-3)

---

## [1.58.17] — 2026-05-20

**fix(i18n): I-2 — fechas de Saved-research ahora usan `Intl.RelativeTimeFormat` por locale.** El helper `formatRelative()` en [public/js/views/deep.js](public/js/views/deep.js#L57-L82) devolvía `today` / `1d ago` / `Nd ago` en inglés en todos los idiomas. Sustituido por `Intl.RelativeTimeFormat(I18n.getLang(), { numeric: 'auto' })` — la cadena nativa del navegador (hoy/ayer, сегодня/вчера, 今日/昨日, etc.). Fechas > 7 días caen a `Intl.DateTimeFormat(locale, { dateStyle: 'medium' })`. 912 → **913** unitarios. (I-2)

---

## [1.58.16] — 2026-05-20

**fix(ui): parpadeo de hover en botones de marca (reportado por usuario).** Causa: el fondo por defecto de `.btn-primary` / `.btn-danger` era un `linear-gradient(...)` y el `:hover` lo reemplazaba por un color sólido — CSS no puede interpolar gradiente↔sólido, así que la transición de 180 ms chasqueaba y se veía un parpadeo blanco/rosa. Solución en [public/css/app.css](public/css/app.css): mantener el gradiente en hover y oscurecer con `filter: brightness(0.92)` — `filter` se interpola limpiamente. La lista de `transition` de `.btn` añade `filter var(--transition)` para que el oscurecimiento se anime. 911 → **912** unitarios. (reporte de usuario)

---

## [1.58.15] — 2026-05-20

**fix(a11y/i18n): I-1 — `aria-label` y `<label>` oculto del buscador superior ahora se localizan.** Antes los lectores de pantalla en cualquier idioma escuchaban el aria-label inglés. Nuevo hook genérico `data-i18n-aria-label` en [public/js/app.js](public/js/app.js#L4-L29) — `applyI18n()` actualiza `aria-label` en cada cambio de idioma como ya lo hace para `data-i18n` y `data-i18n-placeholder`. Dos nuevas claves i18n (`top.search.aria`, `top.search.label`) en los 8 idiomas. El hook es reutilizable para cualquier control futuro. 910 → **911** unitarios. (I-1)

---

## [1.58.14] — 2026-05-20

**fix(ux): M-9 — el botón `Actualizar` del banner de conexión ahora da feedback (antes era una recarga silenciosa).** Hasta v1.58.13 el handler llamaba directamente a `location.reload()`. Ahora muestra un toast `Actualizando…`, marca `sessionStorage['refreshedToast']`, desactiva el botón para evitar dobles clics, y difiere la recarga 200 ms para que el toast pinte. En el arranque siguiente, app.js detecta la marca y emite un toast de éxito `Actualizado`. 2 nuevas claves i18n (`common.refreshing`, `common.refreshed`) en los 8 idiomas. 909 → **910** unitarios. (M-9)

---

## [1.58.13] — 2026-05-20

**fix(ux): M-8 — el checklist de `#/apply` ahora es interactivo.** Antes de v1.58.13, `▶ Generar checklist` mostraba los ítems 0…7 como un bloque monoespaciado `<pre>` no editable. Ahora cada ítem se renderiza como `<input type="checkbox">` real, envuelto en `<label>` (área de clic ≥44 px, WCAG 2.5.5). El estado se persiste por URL en `localStorage['applyChecklist:'+slug]` — marca 3 ítems, recarga, los 3 siguen marcados. Botones: **Copiar sin marcar** (copia los ítems abiertos como bullets `- markdown`) y **Restablecer**. 5 nuevas claves i18n (`apply.checklist.copyUnchecked`, `resetBtn`, `copied`, `copyFailed`, `reset`) en los 8 idiomas. Fallback defensivo si el parser no encuentra ítems. 908 → **909** unitarios. (M-8)

---

## [1.58.12] — 2026-05-20

**fix(ux): M-7 — la línea de coste ahora sigue al proveedor activo (OpenRouter ya no cae en un número fabricado).** `UI.providerCostHint()` ya consultaba `/api/status/providers`, pero los mapas por proveedor en [public/js/api.js](public/js/api.js#L623-L676) sólo listaban `anthropic`/`gemini`/`openai`/`qwen`. Tras v1.57.0 con OpenRouter como 5º proveedor, éste caía al genérico 0,03 y mostraba el literal `openrouter` en minúsculas. Ahora EST incluye `openrouter: null` (el router elige el modelo — el coste varía), y la rama `=== null` emite `cost varies (router picks)` localizado en lugar del falso `~$0.03/eval`. NAME añade `openrouter: 'OpenRouter'`. Nueva clave i18n `cost.varies` en los 8 idiomas. 907 → **908** unitarios. (M-7)

---

## [1.58.11] — 2026-05-20

**fix(ux): M-4 — el espaciado entre título y fecha en la tarjeta de investigación guardada ahora es CSS estructural (antes margen inline).** La regresión MASTER de v1.58.3 verificó que algunas tarjetas mostraban `software-engineer-generaltoday` (sin espacio entre título y fecha), mientras otras estaban bien — el código previo dependía de `style="margin-left: 8px"` entre dos `<span>` sueltos, que colapsaba en ciertos casos. Corrección en [public/js/views/deep.js](public/js/views/deep.js#L34-L55) — sustituye los dos `<span>` por `.saved-card__title` + un `<time class="saved-card__date" datetime="…">` semántico, envueltos en un contenedor flex `.saved-card`. El espaciado ahora lo controla `gap: var(--space-2, 8px)`, no puede colapsar (y se gana semántica a11y/SEO con `<time>`). 906 → **907** unitarios. (M-4)

---

## [1.58.10] — 2026-05-20

**fix(ux): M-2 — descartar el toast de progreso antes de abrir cualquier modal de resultado.** Hacer clic en `sync-check` en `#/cv` dejaba el toast "Running cv-sync-check.mjs…" abajo a la derecha mientras se abría el modal de resultado — ambos compitiendo por la atención y, en pantallas estrechas, solapándose visualmente. Los botones Doctor / verify-pipeline de la página Health ya llamaban a `UI.dismissToast()` explícitamente antes de `UI.modal()`; el sync-check de cv.js era el único punto de entrada que lo omitía. Corrección en [public/js/api.js](public/js/api.js#L272) — `UI.modal()` ahora invoca `dismissToast()` como primera sentencia, cubriendo cualquier futuro punto de entrada (defensa en profundidad). Además, las cadenas de `cv.js` se localizaron mediante `t('cv.syncCheckRunning')` y `t('cv.syncCheck')` (invariante BUG-008: título del modal == etiqueta localizada del botón). Dos nuevas claves i18n añadidas en los 8 idiomas. 905 → **906** unitarios. (M-2)

---

## [1.58.9] — 2026-05-20

**fix(a11y): M-1 — restablecer un anillo visible de `:focus-visible` en los campos de formulario (WCAG 2.4.7 Nivel AA).** La regresión MASTER de v1.58.3 confirmó que `getComputedStyle(focusedInput)` devolvía `outline: rgb(255,255,255) none 1.5px` — la palabra clave `none` colapsaba el anillo a 0 px en cada campo. Causa raíz: las reglas base `.input, .textarea, .select { outline: none }` y `.searchbar input { outline: none }` tenían mayor especificidad que el `*:focus-visible` global y anulaban silenciosamente el anillo de teclado en 88 elementos por página. Corrección en [public/css/app.css](public/css/app.css) — añadidas reglas explícitas `.input:focus-visible/.textarea:focus-visible/.select:focus-visible` y `.searchbar input:focus-visible` con `outline: 2px solid var(--rausch)` + sombra translúcida; el foco de ratón sigue limpio (usa `:focus`, no `:focus-visible`). 904 → **905** unitarios (`tests/qa-report-fixes.test.mjs` guarda estática); Playwright **60 → 61** (`tests/playwright-smoke.mjs` Tab-traversal). (M-1)

---

## [1.58.8] — 2026-05-20

**feat(health): mostrar `OPENAI_API_KEY`, `QWEN_API_KEY`, `OPENROUTER_API_KEY` en `#/health` (igual que `GEMINI_API_KEY`).** v1.57.0 sumó OpenRouter como 5º proveedor live-eval; v1.55.3 (UX-2) añadió el onboarding de 4 proveedores. La página `#/health` solo reportaba `GEMINI_API_KEY` y `ANTHROPIC_API_KEY` — los otros tres quedaban invisibles aunque `/api/status/providers` ya los enrutaba. Petición del usuario: extender el mismo patrón "set / unset (manual mode)" a cada proveedor headless. [server/lib/routes/health.mjs](server/lib/routes/health.mjs#L57-L71) ahora añade tres filas adicionales de checks opcionales, conectadas al mismo `isUsableKey` (`hasOpenAIKey()`, `hasQwenKey()`, `hasOpenRouterKey()` ya estaban importadas pero sin usar). El texto "manual mode" coincide con la fila GEMINI en los 8 idiomas — la vista Health itera sobre `body.checks` por lo que no se requiere cadena por locale. 903 → **904** unitarios. (Solicitud del usuario)

---

## [1.58.7] — 2026-05-20

**fix(security): NEW-2 — `isValidJobUrl` ahora rechaza las sintaxis emparejadas de plantillas (`${…}`, `{{…}}`) para coincidir con el mensaje de error.** El 400 a nivel de ruta de `POST /api/pipeline` anuncia *"contain no script or template characters"*, pero la regresión MASTER de v1.58.3 confirmó que solo `<%…%>` estilo ASP/EJS estaba realmente bloqueado (efecto colateral del filtro `[<>"'`\\\s]`). Las plantillas JS (`${TEST}`) y Mustache/Handlebars (`{{TEST}}`) pasaban — un desfase semántico regex↔mensaje. Opción A del fix-prompt (endurecer la regex para coincidir con el mensaje; ligero refuerzo contra inyección por templating en URL): nuevo `TEMPLATE_PATTERNS` en [server/lib/security.mjs](server/lib/security.mjs) consultado vía `hasTemplatePlaceholder(url)` antes de `new URL(…)`. Solo se rechazan placeholders **emparejados** — `{normal}` (token ATS legítimo) sigue aceptándose. 901 → **903** unitarios. (NEW-2)

---

## [1.58.6] — 2026-05-20

**fix(a11y/i18n): BUG-008-tb — el título del modal del botón `Doctor` en la barra superior ahora coincide con la etiqueta localizada.** La regla BUG-008 (cerrada en v1.58.0) exige *"título del modal == etiqueta localizada del botón"*. La regresión MASTER de v1.58.3 detectó que el punto de entrada **de la barra superior** seguía violando la invariante: hacer clic en `Doctor` abría un modal con título `doctor` (inglés en minúsculas), independientemente del idioma. Corrección en [public/js/app.js:118](public/js/app.js#L118) — sustituir el literal `'doctor'` por `I18n.t('top.doctor', 'Doctor')`. La clave `top.doctor` ya existe en los 8 idiomas (EN `Doctor` · ES/pt-BR `Diagnóstico` · KO `진단` · JA `診断` · RU `Диагностика` · zh-CN `诊断` · zh-TW `診斷`) y es la misma que declara el botón vía `data-i18n="top.doctor"`. Guardia estática añadida en `tests/qa-report-fixes.test.mjs`. 900 → **901** unitarios; Playwright 60/60. (BUG-008-tb)

---

## [1.58.5] — 2026-05-20

**fix(ui): NEW-3 — `#/followup` Run-live doble-POST triado *no-reproducible*; bloqueado con guardia de regresión Playwright.** La regresión MASTER de v1.58.3 observó (mediante `window.fetch` parcheado) dos POSTs idénticos a `/api/mode/followup` en ~2 s tras un único clic en Run live en `#/followup` (con empresa/rol/notas rellenos y fecha vacía). Siguiendo la doctrina "reproducir primero" del fix-prompt, la inspección de `public/js/views/mode-page.js::submit()` muestra: (a) Run live y Generate prompt son `<button>` planos con un único `onClick` cada uno — no hay `<form>` padre ni `addEventListener('submit')` que dispare dos veces, y (b) `UI.withSpinner()` (FIX-L1) marca `button.disabled = true` mientras la petición está en vuelo, bloqueando un segundo clic físico en origen. Una nueva prueba Playwright en `tests/playwright-smoke.mjs` recorre la receta exacta de la regresión — rellena empresa/rol/notas, deja la fecha vacía, hace clic en el botón manual (que comparte la función `submit()` con Run live) y verifica **exactamente un** `POST /api/mode/followup` en una ventana de 3 s. Selector estable entre locales (el glifo `▶` es idéntico en los 8 idiomas) y `addInitScript` siembra `career-ops-ui:lang=en` para que una prueba previa de idioma en el mismo contexto del navegador no perturbe los selectores. Playwright **59 → 60**. La observación QA original queda como receta; no requiere cambio de código en producción. (NEW-3)

---

## [1.58.4] — 2026-05-19

**fix(security): NEW-1 — enviar `Content-Security-Policy` en cada respuesta (antes limitado a no-loopback).** Antes de v1.58.4 la cabecera CSP solo se añadía cuando `isPubliclyExposed()` era verdadero (HOST fuera de loopback); sobre `127.0.0.1` tanto `/` como `/api/health` devolvían **sin** CSP, dejando el contrato escape-first de `UI.md()` como única defensa XSS. La regresión MASTER de v1.58.3 (§5) lo marcó como invariante crítica. Ahora la CSP es **incondicional** e idéntica en cada respuesta: `default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com 'unsafe-inline'; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'`. `script-src` nunca permite `'unsafe-inline'`/`'unsafe-eval'`. El conjunto de directivas no cambia respecto a la política anterior (ya correcta para la SPA — Google Fonts en lista blanca para Inter), sin regresión visual ni funcional. Se reescribió `tests/security-headers.test.mjs`; un recorrido Playwright (en/ru/ja/zh-TW × 7 rutas) verifica **0 violaciones de CSP**. 900 unitarios · Playwright 58→59 · e2e 20/20+23/23. Los siguientes elementos del fix-prompt se publican como versiones one-fix posteriores. (NEW-1)

---

## [1.58.3] — 2026-05-19

**fix(deep): R-2 / FIX-C1 — elimina etiquetas de andamiaje HUÉRFANAS / desbalanceadas del output de investigación.** `cleanLlmMarkdown` (v1.58.0) solo quitaba bloques *emparejados* y una etiqueta *abierta colgante*. Una regresión profunda de v1.58.2 halló un modelo con traza desbalanceada — un `</tool_response>` huérfano (y `</thinking>`) sin apertura — que sobrevivía y se renderizaba literal en el brief guardado de `#/deep`. Un barrido conservador final elimina ahora **cualquier** token de andamiaje suelto (abierto o cerrado), el XML de herramientas de Anthropic (`<invoke>`/`<parameter>`/`antml:*`) y bloques ```tool_*```. Puro + idempotente; autoenlaces `<https://…>` y spans de código se preservan. **FIX-C2** triado **no-reproducible** (i18n.js ya fija `<html lang>` y detecta `navigator.language`). Ambos bloqueados con guards. 896 → **900** unit · Playwright 58/58. Resto del fix-prompt v1.58.3 en cola como one-fix ships (doctrina: nunca en lote).

---

## [1.58.2] — 2026-05-19

**fix(i18n): I18N-011 — localiza el índice de `#/help` en los 7 idiomas no-EN.** El TOC se construye desde los encabezados `##` de `docs/help/<lang>.md`. Las secciones 3/4/6/7/8/9/10/11/12 aún tenían títulos en **inglés** en es/pt-BR/ko/ja/ru/zh-CN/zh-TW, así que el TOC salía en inglés mientras el sidebar estaba traducido. Cada encabezado afectado se localiza ahora al **mismo término que la clave `nav.*` del sidebar** (fuente única — TOC ↔ sidebar coinciden), conservando el número de sección y el paréntesis `(#/route …)` literal. EN sin cambios. Cierra el único pendiente i18n del barrido QA v1.58. Solo docs; 896/896 unit · 33/33 help · Playwright 58/58.

---

## [1.58.1] — 2026-05-19

**fix(test): guard `checkProfileCustomized` CI-aislado (parche sobre v1.58.0).** v1.58.0 pasó el pre-commit (consultivo) pero falló en `ci.yml` (Node 18/20/22): el test usaba import dinámico cache-bust + reescritura de `PATHS`, pero `paths.mjs` resuelve la raíz **una vez por proceso**. Reemplazado por un **guard estático** robusto (allow-list + regex `^(…)$/i` anclado; un nombre real con "test" nunca se marca). Sin cambios de código de producción; desbloquea `publish-package.yml`. 896/896 unit · Playwright 58/58. Ver `qa/v158-regression/`.

---

## [1.58.0] — 2026-05-19

**fix(qa): barrido de bugs del informe QA externo + salida de investigación limpia y formateada.** Corregido: **BUG-001** `#/followup` valida la fecha opcional como ISO `YYYY-MM-DD` en el cliente; **BUG-003** `**negrita**`/`` `código` ``/enlaces ahora se renderizan dentro de citas en `UI.md()` (todas las páginas de Ayuda); **BUG-005** URL duplicada en pipeline muestra «Ya está en la cola — omitido»; **BUG-006** mensaje de URL inválida humanizado (contexto `(POST /api/pipeline · HTTP 400)` se mantiene a propósito); **BUG-007/008** el toast «Running doctor.mjs…» se descarta antes del modal (nuevo `UI.dismissToast()`), título del modal = etiqueta localizada del botón; **BUG-010** subtítulo en el estado vacío de `#/reports`; **BUG-002/UX-032** `checkProfileCustomized()` marca fixtures de prueba como «no personalizado» (no se tocan `profile.yml`/`cv.md` del padre — regla #1); **I18N-012/013** Deep research en ruso realmente traducido. **Nuevo:** `cleanLlmMarkdown()` elimina el andamiaje de agente (`<tool_call>{…}</tool_call>`, `<tool_response>`, `<thinking>`, …) de `#/deep` y de Investigación guardada, en todos los proveedores y al servir archivos ya guardados; alias `#/outreach`→`#/contacto` (BUG-004); error de red del cliente localizado vía `I18n.t()` (8 locales; los `details` del servidor son diagnósticos en inglés a propósito). **Tests:** nuevos `tests/qa-report-fixes.test.mjs` (10) y `tests/llm-output.test.mjs` (5); 881 → 896 unit; Playwright 58/58. **No cambiado (con justificación):** BUG-009 (H1 `#/cv` por diseño, WCAG single-h1), datos del padre (parent-owned), cola larga de i18n/UX menor en backlog. Detalle completo en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.57.2] — 2026-05-19

**fix(config): la causa REAL del «validation failed» en `/#/config` — el campo `lang` inyectado por la SPA.** `public/js/api.js` adjunta automáticamente un campo `lang` a *todos* los cuerpos POST JSON (para que las rutas LLM tomen el idioma de la UI). `/api/config` no es una ruta LLM y `lang` no es una clave de configuración, así que el rechazo de claves desconocidas de `validateConfig` (correcto y relevante para seguridad) devolvía 400 en **cada Guardado**: `validation failed — lang: not a known config key`. Era solo del navegador: los repros con curl/in-process nunca enviaban `lang`, por eso v1.57.0/.1 mejoraron el *mensaje* pero no la *causa*. La ruta ahora elimina el `lang` de transporte antes de validar; el filtro de escritura por `KNOWN_KEYS` sigue descartando cualquier clave realmente desconocida — la protección anti-inyección no cambia. Detectado por un nuevo barrido Playwright que pulsa el botón Guardar real. **Tests:** nuevo `tests/playwright-forms.mjs` (26, integrado en `npm run test:e2e:browser`) sobre **todos los formularios**; `config-endpoint` con paridad de navegador. 879 → 881 unit; Playwright 32 → 58. Detalle completo en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.57.1] — 2026-05-19

**fix(ux): cada error de API ahora dice QUÉ falló, DÓNDE y POR QUÉ; el texto del error de entrada es lo más descriptivo posible.** El servidor ya devolvía `{ error, details: ["CAMPO: motivo", …] }`, pero los formularios solo mostraban la línea superior («validation failed»), así que en `/#/config` (y en todas partes) no se sabía qué campo estaba mal. `api.js` ahora incorpora los `details` por campo en el mensaje **en todo el sitio** (un cambio, todos los formularios se benefician), añade el contexto de la petición `(MÉTODO /ruta · HTTP NNN)` (DÓNDE), recurre a un fragmento del cuerpo crudo en errores no-JSON, y los errores de red llevan método+ruta; `err.details` queda expuesto. Los mensajes de `validateConfig` son ahora máximamente descriptivos (qué falla y cómo arreglarlo). **Las claves secretas nunca muestran el valor introducido** (solo su longitud) — una clave real mal tecleada no se filtra a un toast/log. El rango de PORT ahora sí se valida (`99999` se rechaza). En `/#/config` PORT y HOST se rellenan con sus valores por defecto reales (`4317` / `127.0.0.1`). Los toasts de error permanecen más tiempo (9–20 s) y se ajustan/desplazan en vez de recortarse. **Tests:** nuevo `tests/config-validation-detail.test.mjs` (12); 874 → 879. Detalle completo en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.57.0] — 2026-05-19

**feat(provider): OpenRouter como 5º proveedor de evaluación en vivo headless + fix(config): «validation failed» al guardar cualquier clave API.** Las claves pegadas suelen llegar con un salto de línea final o espacios (portapapeles del SO, botones «copiar» de las consolas de proveedores) — antes de 1.57 eso disparaba el guard de saltos de línea para **todos** los proveedores, y la regex anclada en `$` de `ANTHROPIC_API_KEY` rechazaba por error claves Anthropic reales. Ahora `validateConfig` normaliza (recorta) cada valor **antes** de validar, la ruta persiste el valor recortado (autentica en runtime, sin romper `.env`), y la comprobación de Anthropic es un prefijo `sk-ant-` + longitud resiliente (el umbral compartido `isUsableKey()` ≥ 20 sigue siendo la verdadera comprobación). Los saltos de línea internos se siguen rechazando (guard de inyección en `.env`). **OpenRouter** es ahora un proveedor de primera clase: `OPENROUTER_API_KEY` en `/#/config` — una clave da acceso a más de 300 modelos. Es el **último** del orden `auto` (Anthropic → Gemini → OpenAI → Qwen → **OpenRouter**), así que una configuración existente nunca se redirige en silencio; `LLM_PROVIDER=openrouter` lo fija. Conectado al mismo camino `_tailProvider()` que OpenAI/Qwen en `/api/evaluate`, `/api/deep`, `/api/mode/:slug`; expuesto en `/api/status/providers` + el panel de Health. Cliente compatible con OpenAI (sin dependencias nuevas — `fetch` directo, timeout `AbortController`, la clave nunca se registra) con los headers `HTTP-Referer`/`X-Title` recomendados. El desplegable de modelos es en vivo: `OPENROUTER_MODEL` se llena desde **`GET /api/openrouter/models`** (proxy del servidor del catálogo público de OpenRouter — mantiene CSP `connect-src 'self'`), con lista curada de respaldo y caché en memoria de 10 min. Nuevas claves i18n (`config.openrouter*`) en los 8 idiomas. **Tests:** nuevos suites `tests/openrouter-route.test.mjs` y `tests/openrouter-model-selector.test.mjs`; suites `env-config`/`openai`/`provider-selector` ampliados. 831 → 855. Detalle completo en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.56.4] — 2026-05-19

**feat(ui): UX-N2 — pista visible y según plataforma de ⌘K / Ctrl K en la búsqueda global.** El atajo Cmd/Ctrl+K (enfocar la búsqueda) solo estaba en el `aria-label`/código, así que los usuarios videntes no lo descubrían y la app parecía más lenta de lo que es. Ahora un `<kbd class="kbd-shortcut">` atenuado va al final de la píldora de búsqueda, rellenado al arrancar desde `data-mac`/`data-other` según una comprobación de plataforma (`navigator.platform`/`userAgent`): **⌘K** en macOS/iOS, **Ctrl K** en el resto. Es `aria-hidden="true"` (el `aria-label` existente ya lo anuncia a los lectores de pantalla — la insignia no debe duplicar) y `pointer-events:none` (decorativa). El atajo Cmd/Ctrl+K existente no cambia. Sin nuevas claves i18n (los glifos son universales); la insignia es hijo flex del `.searchbar` existente (sin envoltorio/posición absoluta — el input ya es `flex:1`). **Pruebas:** nueva suite estática por código aislada de CI `tests/cmdk-hint-visible.test.mjs` (5): el `<kbd class="kbd-shortcut">` está dentro de `.searchbar`; es `aria-hidden="true"` con ambas variantes `data-mac`/`data-other`; `app.js` lo rellena vía comprobación `navigator`; el binding `(e.ctrlKey||e.metaKey)&&e.key==='k'` → `search.focus()` intacto (guard de regresión); `app.css` estiliza `.kbd-shortcut` y nunca `display:none`. 826 → 831. `feat(ui)` · `test: tests/cmdk-hint-visible.test.mjs`. Detalles — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.56.3] — 2026-05-19

**fix(reliability): la detección de claves de proveedor rechaza marcadores de posición / valores demasiado cortos, no solo la cadena vacía.** Un `GEMINI_API_KEY` de marcador en un `.env` padre se reportaba como "✓ set" Y se elegía como proveedor activo por encima de un `ANTHROPIC_API_KEY` válido. `effectiveEnv()` solo rechazaba `undefined`/`''`, así que 10 caracteres de basura contaban como clave real: el banner de onboarding mostraba *GEMINI ✓ set*, `GET /api/status/providers` devolvía `activeProvider: "gemini"`, y toda evaluación ⚡ en vivo habría fallado en silencio contra una clave muerta ignorando una clave Anthropic válida de 108 caracteres. La nueva función pura `isUsableKey()` (`env-config.mjs`) considera un secreto configurado solo si tiene ≥ 20 caracteres (ninguna clave soportada es más corta — Gemini `AIza…` ≈ 39, Anthropic `sk-ant-…` ≈ 100+, OpenAI ≥ 40, Qwen ≈ 35) y no es un marcador conocido (`your_*_here`, `changeme`, `placeholder`, `<…>`, un solo carácter repetido…). Aplicada uniformemente a `hasAnthropicKey()`/`hasGeminiKey()` (`anthropic.mjs`), `hasOpenAIKey()`/`hasQwenKey()` (`openai.mjs`) y las filas `GEMINI_API_KEY`/`ANTHROPIC_API_KEY` de `GET /api/health` (movidas de `process.env` crudo a la misma vista effective+plausible) — la página de salud, el endpoint de proveedores y el router OR ahora siempre coinciden. `selectActiveProvider()` no cambia; recibe un `keysConfigured` correcto. **Pruebas:** nueva suite aislada de CI `tests/key-detection-rejects-placeholder.test.mjs` (5): casos unitarios de `isUsableKey` + reproducción in-process con `createApp()` del escenario reportado (`.env` temporal con `GEMINI_API_KEY` de 10 caracteres + `ANTHROPIC_API_KEY` real) — `gemini` NO está en `keysConfigured`, `activeProvider === "anthropic"`, filas de `/api/health` coherentes. Cuatro pruebas existentes de capas effective-env alargaron sus stubs demasiado cortos (el contrato no cambia). 821 → 826. `fix(reliability)` · `test: tests/key-detection-rejects-placeholder.test.mjs`. Detalles — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.56.2] — 2026-05-19

**feat(a11y): UX-N1 — `document.title` por ruta y con idioma (orientación multipestaña + anuncio de cambio de página del lector de pantalla).** Antes las 24 rutas mantenían el `<title>` estático de `index.html` ("career-ops — command center"): pestañas con el mismo nombre, marcadores genéricos y el mismo anuncio "página cambiada". `focusNewView()` en `public/js/router.js` ahora deriva el título del propio `<h1 class="page-title">` localizado de la vista — "Vista — career-ops" — así que los títulos se traducen automáticamente (sin nuevas claves i18n) y son únicos por ruta. Se fija **antes** del guard de primer pintado para que la pestaña inicial también tenga título (mismo orden que el `tabindex` de v1.56.0 UX-12). Recurre a `career-ops — command center` si una vista no tiene encabezado. **Pruebas:** nueva suite estática por código aislada de CI `tests/document-title-per-route.test.mjs` (4): `focusNewView` asigna `document.title`; el título proviene del `<h1>` (por ruta + localizado, no un literal único); la asignación precede a `!firstPaintDone`; hay un valor por defecto de producto. 817 → 821. `feat(a11y)` · `test: tests/document-title-per-route.test.mjs`. Detalles — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.56.1] — 2026-05-19

**fix(a11y): se suprime el anillo de foco de marca espurio en el foco del encabezado con `tabindex="-1"` gestionado por el router.** `public/js/router.js` asigna `tabindex="-1"` al encabezado de la vista destino y le hace `.focus()` en cada navegación de cliente (para que el lector de pantalla anuncie la nueva página). Un elemento `tabindex="-1"` nunca es alcanzable por teclado, pero la heurística `:focus-visible` de Chromium seguía pintando el anillo de marca global (`*:focus-visible { outline: 2px solid var(--rausch) }`) — un **rectángulo rojo alrededor del encabezado** (p. ej. "Command Center" en `#/dashboard`) en cada navegación, que también quedó grabado en las capturas hero `images/dashboard-*.png`. La corrección es una sola regla acotada `[tabindex="-1"]:focus, [tabindex="-1"]:focus-visible { outline: none }` (patrón de foco gestionado de WAI-ARIA APG). El foco real de teclado en controles interactivos conserva el anillo global `*:focus-visible` (WCAG 2.4.7 intacto); el anillo del skip-link no se ve afectado (es un `<a>`, no `tabindex="-1"`, con mayor especificidad). Las 8 `images/dashboard-*.png` se regeneraron — sin recuadro rojo. **Pruebas:** nueva suite estática por código aislada de CI `tests/managed-focus-no-ring.test.mjs` (4): el anillo global `*:focus-visible` sigue definido (WCAG 2.4.7 sin regresión); `[tabindex="-1"]:focus,:focus-visible` ⇒ `outline:none`; la regla de supresión va después de la global (seguridad de cascada); la corrección es acotada (sin `*:focus{outline:none}` general). Junto con `tests/dashboard-initial-focus.test.mjs`. 813 → 817. `fix(a11y)` · `test: tests/managed-focus-no-ring.test.mjs`. Detalles — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.56.0] — 2026-05-19

**feat(ux): paquete de pulido LOW — UX-9 / UX-10 / UX-11 / UX-12 (una release menor agrupada).** **UX-9** `#/cv`: el título de página se degrada a un chip-breadcrumb `.cv-breadcrumb` discreto y el subtítulo ruidoso pasa al `title` del `<h1>`, para que el CV del usuario (su nombre, en la vista previa) tenga la jerarquía visual. Invariante F-V54-A intacto — sigue siendo **exactamente un `<h1>`**, sigue `.page-title`. **UX-10** nuevo helper compartido `UI.providerCostHint(t)` junto a ⚡ Ejecutar en vivo en `#/auto`, `#/evaluate`, `#/deep` y cada `#/<mode>`; reusa `GET /api/status/providers` (v1.55.3): con clave muestra *"Coste estimado: OpenAI gpt-5-codex · ~$0.04/eval"* (orden de magnitud, "~"); sin clave indica que ⚡ copia un prompt manual sin coste de API; fail-soft. **UX-11** `#/help`: cuando el filtro del TOC reduce a **exactamente una** sección, la página se desplaza allí tras 300ms de inactividad (debounced; nunca con 0 o >1). **UX-12** `#/dashboard`: en el primer pintado el `<h1>` se hace enfocable (`tabindex="-1"`) y `#content` sigue `aria-live="polite"` (anunciado al arrancar) **sin** robar el foco (evita pelear con el skip-link, decisión v1.41.0). Nuevas claves i18n `cost.estimate`, `cost.manual` ×8; nuevo CSS `.cv-breadcrumb`/`.cost-hint`. **Tests:** 4 nuevas suites estático-de-fuente CI-aisladas (cv-breadcrumb 3, run-cost-line 4, help-toc-autoscroll 4, dashboard-initial-focus 3); locks pre-existentes `cv-single-h1`/`help-nav-a11y` actualizados (invariantes preservados). 800 → 813. Sonda Playwright en vivo de los 4, 0 errores de consola. `feat(ux)` · 4 test suites. Detalle en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.55.8] — 2026-05-19

**feat(tracker): paginación del lado servidor + chips de embudo clicables (UX-8).** **Servidor:** `GET /api/tracker` gana params **opcionales** `?page` / `?pageSize` / `?status`. Sin ellos, la respuesta es byte a byte el `{ rows: [...] }` heredado (todos los llamadores/tests existentes intactos). Con ellos devuelve `{ rows: slice, total, page, pageSize, funnel }` — `pageSize` clampado a `[1,500]`, `page` a `≥1`, `status` filtra `rows`+`total`, y `funnel` es el desglose estado→conteo de **todo el historial** (independiente de página o filtro, para que los chips sean siempre exactos). **`#/tracker`:** nueva **barra de chips de embudo** clicable arriba — *"todos los estados · N · Applied · N · Interview · N …"* (orden Applied → Responded → Interview → Offer → Rejected → Discarded → Evaluated → SKIP). Clicar un chip fija el filtro de Estado (clicar el activo lo limpia); el chip activo es `aria-pressed` y resaltado. Nueva clave i18n `track.funnelAria` ×8; nuevo CSS `.tracker-funnel`/`.tracker-chip`/`.tracker-chip--active`. **`test: tests/tracker-server-paged.test.mjs`** (nuevo, 7 casos, CI-aislado, Express in-process en puerto efímero + applications.md temporal en `CAREER_OPS_ROOT` — CLAUDE.md #2/#8): back-compat (sin params ⇒ exactamente `{rows}`); `?page&pageSize` slice + total/page/pageSize/funnel sumando N; última página parcial sin solape; página fuera de rango ⇒ rows vacío + total válido; `?status=` filtra total/rows con funnel de todo el historial; cap de pageSize; + lock estático-de-fuente de la barra de chips. 793 → 800. `feat(tracker)` · `test: tests/tracker-server-paged.test.mjs`. Detalle en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.55.7] — 2026-05-19

**feat(pipeline): virtualización de filas en vanilla-JS para >1000 filas (UX-7).** `#/pipeline` renderizaba **todas** las filas (`filtered.forEach(list.appendChild(urlRow))`) — un escaneo llena la cola con miles de URLs, así que miles de nodos de fila (cada uno un div flex + `<a>` + dos botones) se construían sincrónicamente en cada tecla del filtro, saturando el DOM y el árbol de accesibilidad. Nueva **virtualización vanilla-JS** (equivalente a react-window, sin deps): por encima de `VIRTUALIZE_THRESHOLD = 1000`, `#/pipeline` pasa a ser un viewport con scroll de altura fija (`70vh`) con un espaciador no encogible (`flex:0 0 auto`, `height = filas × 56px`) que preserva la **barra de scroll real de toda la lista**, y un listener de scroll con rAF renderiza solo el viewport ± un búfer de 5 filas (~16–19 nodos a la vez en lugar de N). En/por debajo del umbral se mantiene el render simple original **byte a byte**, así que los pipelines típicos y todos los tests/e2e existentes no se ven afectados. Cada fila virtualizada conserva su `aria-label` ▶/✕ desambiguado por URL (F-V54-B bloqueado por regresión). El cálculo de ventana es un helper puro `computeWindow()`. **`test: tests/pipeline-virtualize.test.mjs`** (nuevo, 5 casos, CI-aislado, estático-de-fuente): umbral numérico ~1000; rama ≤umbral mantiene `forEach`→`appendChild`; rama >umbral renderiza `slice(start,end)` con listener de scroll rAF + espaciador; `computeWindow()` clampa `[0,total]` con ± búfer; filas conservan aria-labels ▶/✕. 788 → 793. Sonda Playwright en vivo (fixture de 1200 URLs): `scrollHeight≈67248`, solo ~16–19 nodos en el DOM, la ventana sigue el scroll de extremo a extremo, 0 errores de consola. `feat(pipeline)` · `test: tests/pipeline-virtualize.test.mjs`. Detalle en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.55.6] — 2026-05-19

**feat(scan): ocultar filtros secundarios tras un desplegable "Filtros avanzados" (UX-4).** `#/scan` apilaba todos los filtros — texto libre, remoto/híbrido/presencial, alcance, fuente y los chips de facetas stack/nivel/dinámicos posteriores al escaneo — con igual peso, un muro de controles. Ahora los **filtros cotidianos quedan visibles** (texto libre + Remoto/Híbrido/Presencial; el botón 🌐 Buscar ya está aparte en la tarjeta de controles) y los **secundarios colapsan tras un `<details class="scan-advanced"><summary>Filtros avanzados</summary>`**: los selects Alcance + Fuente, y —por separado— el grupo de chips de facetas (que ahora encabeza el resultado con la tabla, no con un muro de chips, y solo se renderiza si hay al menos una fila de chips). Nueva clave i18n `scan.advancedFilters` en los 8 locales; nuevo estilo `.scan-advanced` (afordancia ⚙ discreta, sin marcador, negrita al abrir). **`test: tests/scan-advanced-disclosure.test.mjs`** (nuevo, 6 casos, CI-aislado, estático-de-fuente): existe `<details>`/`<summary>` con hook `.scan-advanced` y etiqueta `scan.advancedFilters`; texto libre + remoto siguen visibles; alcance + fuente dentro del desplegable; `chipsContainer` es `<details>`; `.scan-advanced summary` con estilo; `scan.advancedFilters` ×8. 782 → 788. `feat(scan)` · `test: tests/scan-advanced-disclosure.test.mjs`. Detalle en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.55.5] — 2026-05-19

**feat(dashboard): hero con los 2 CTA P0 + pista focal de actividad reciente (UX-3).** `#/dashboard` abría con ~30 nodos de igual peso — sin un "qué sigue" claro. Un nuevo bloque `.dash-hero` ahora va justo bajo el encabezado: los dos recorridos P0 — **✨ Auto-pipeline para una URL** y **🌐 Buscar ahora** — se promueven a botones grandes `.btn-hero`, y una única **pista focal de actividad reciente** ("Última evaluación: `<score>` — `<título>`", enlazada al informe; estado vacío guía en arranque en frío vía `dash.heroNoEval`) indica al usuario recurrente dónde se quedó y al nuevo la única acción que importa. Los dos botones primarios se quitaron del encabezado (solo queda el secundario "📋 Abrir pipeline") para no duplicar la acción. Los contadores de estado se degradaron de `.badge` prominentes a píldoras `.dash-chip` discretas. Nuevas claves i18n `dash.lastEval`, `dash.heroNoEval` en los 8 locales; nuevo CSS `.dash-hero`/`.btn-hero`/`.dash-chip`. **`test: tests/dashboard-hero.test.mjs`** (nuevo, 5 casos, CI-aislado, estático-de-fuente): `.dash-hero` existe y precede la grilla Quick-actions; ambos CTA P0 son `.btn-hero` con rutas `/auto`+`/scan`; pista focal `dash.lastEval` + estado vacío `dash.heroNoEval`; buckets usan `.dash-chip`; CSS existe; `dash.lastEval`+`dash.heroNoEval` ×8. 777 → 782. `feat(dashboard)` · `test: tests/dashboard-hero.test.mjs`. Detalle en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.55.4] — 2026-05-19

**feat(ux): ETA honesta del auto-pipeline junto a Run + Stop prominente durante un escaneo (UX-6).** `#/auto`: nueva pista `.auto-eta` — *"⏱ ~1–2 min"* (clave `auto.eta`, `title` vía `auto.etaTitle`) — ahora junto al botón Run, para que la promesa de un clic sea honesta sobre la duración *antes* de comprometerse; el texto coincide con career-ops.org/docs ("pega una URL → informe completo en 1–2 minutos"). `#/scan`: mientras el rastreo de varios minutos está activo (`aria-busy`), **Stop** se promueve de botón fantasma de bajo contraste a botón destructivo prominente (nuevo `.btn-danger` — relleno, blanco sobre coral de alto contraste, peso 600). `setScanRunning(running)` alterna `scan-stop-btn` entre `btn-danger` (en ejecución) y `btn-ghost` (inactivo, oculto de todos modos), para que el usuario encuentre y confíe en Stop bajo carga. Nuevas claves i18n `auto.eta`, `auto.etaTitle` en los 8 locales; nuevo CSS `.btn-danger`/`.auto-eta`. **`test: tests/auto-eta-stop.test.mjs`** (nuevo, 4 casos, CI-aislado, estático-de-fuente): `#/auto` renderiza `t('auto.eta')` con clase `.auto-eta` junto a `runBtn`; `auto.eta` ×8; `setScanRunning(running)` promueve Stop a `btn-danger`; `.btn-danger` existe con texto blanco de alto contraste. 773 → 777. `feat(ux)` · `test: tests/auto-eta-stop.test.mjs`. Detalle en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.55.3] — 2026-05-19

**feat(onboarding): estado OR de 4 proveedores en pantalla — banner de arranque en frío + chip de proveedor activo (UX-2, ALTA).** Nuevo endpoint de solo lectura **`GET /api/status/providers`** → `{ activeProvider, activeModel, keysConfigured }`. `keysConfigured` usa la misma vista de env efectiva que los gate sites de `llm.mjs` (process.env ∨ `.env` del padre); `activeProvider` es lo que el OR-router elegiría — `selectActiveProvider()`, nuevo helper puro en `env-config.mjs` que recorre `providerOrder()` (un pin `LLM_PROVIDER` sin clave correspondiente da `null`). No se devuelven secretos — solo nombres de proveedor + el id de modelo. El shell de la SPA ahora renderiza una región de onboarding global (`#onboarding-banner`, poblada por `app.js`, solo DOM seguro para CSP): **0 claves → banner rojo** con CTA a `#/config?tab=api-keys`; **≥1 clave → chip discreto** con el proveedor + modelo activo. Hace descubrible en pantalla el diferenciador estrella ("uno de Anthropic / Gemini / OpenAI / Qwen, auto-ordenado") en vez de aprenderse por ensayo. Nuevas claves i18n `onboarding.*` en los 8 locales; nuevo CSS `.onboarding-warn`/`.onboarding-ok`. **`test: tests/onboarding-key-banner.test.mjs`** (nuevo, 9 casos, CI-aislado): semántica de `selectActiveProvider`; `GET /api/status/providers` en proceso (puerto efímero + `.env` en `CAREER_OPS_ROOT` temporal para nunca leer la clave real del padre — CLAUDE.md #2/#8); cableado SPA estático + cobertura `onboarding.*` ×8. 764 → 773. `feat(onboarding)` · `test: tests/onboarding-key-banner.test.mjs`. Detalle en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.55.2] — 2026-05-18

**fix(cv): dar al editor markdown de `#/cv` un nombre accesible descriptivo y autónomo (F-V55-H / UX-5).** El `<textarea id="cv-editor">` del editor principal de `#/cv` ahora lleva un `aria-label` descriptivo mediante la nueva clave `cv.editorAria` — *"Editor markdown del CV — tu currículum profesional en formato markdown"* — en lugar del nombre escueto que heredaba del encabezado visible "Markdown". Nota: al contrario que el síntoma de F-V55-H (que solo inspeccionó `aria-label`/`labels`), el campo **no** carecía de nombre — v1.47.0 (WS2 #16) ya lo había vinculado vía `aria-labelledby` → el `<h3 id="cv-md-heading">Markdown</h3>`, así que un lector de pantalla anunciaba "Markdown, edición, multilínea". v1.55.2 mejora ese escueto "Markdown" a una etiqueta autónoma. El `aria-labelledby` redundante se elimina (sería markup muerto — `aria-label` gana por precedencia ARIA); el `<h3>Markdown</h3>` visible permanece para usuarios videntes. WCAG 1.3.1 + 4.1.2; paralelo al arreglo batch-tsv de v1.54.5 (F-V54-C). **`test: tests/cv-editor-a11y.test.mjs`** (nuevo, 3 casos, CI-aislado, estático-de-fuente como `auto-stepper-prerender.test.mjs`): `#cv-editor` se nombra vía `t('cv.editorAria', …)` con fallback no vacío; `cv.editorAria` presente y no vacío en los 8 locales; sin `aria-labelledby` redundante en el elemento. 761 → 764. `fix(cv)` · `test: tests/cv-editor-a11y.test.mjs`. Detalle en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.55.1] — 2026-05-18

**fix(auto): prerenderizar el stepper de 5 etapas del pipeline al montar `#/auto` (F-V55-E / UX-1, obs. senior S-4 reabierta).** `#/auto` ahora muestra el esquema documentado de cinco etapas — **validar → obtener → evaluar → guardar informe → añadir al tracker** — en el instante en que la pantalla se monta, en lugar de quedar en blanco hasta el primer evento SSE. Antes `<ol class="auto-stepper">` se creaba `display:none` y `renderStepper()` solo se alcanzaba desde `setStep()` / `run()`, así que un usuario en arranque en frío nunca veía el pipeline que prometen los docs antes de pulsar Run. El stepper ahora es visible al montar con las cinco etapas en estado `pending` y lleva un `aria-label` (`auto.stepperAria`) para que la tecnología asistiva anuncie la región. Cierra F-V55-E (lente a11y/garantía estática) y UX-1 (lente fidelidad de promesa) — misma corrección, ambas lentes. **`test: tests/auto-stepper-prerender.test.mjs`** (nuevo, 4 casos, CI-aislado, estático-de-fuente como `router.test.mjs`): el array `STEPS` son exactamente las 5 etapas canónicas en orden; `stepperEl` no es `display:none` al montar y lleva `auto.stepperAria`; una llamada `renderStepper()` de ámbito de montaje precede a `function setStep(`; `auto.stepperAria` presente en los 8 locales. 757 → 761. `fix(auto)` · `test: tests/auto-stepper-prerender.test.mjs`. Detalle en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.55.0] — 2026-05-18

**feat(llm): la live-eval headless funciona vía "OR" — Anthropic | Gemini | OpenAI | Qwen, autoseleccionado según qué clave esté definida.** A petición del usuario, la ⚡ live-eval del web-ui ahora funciona con **cualquier clave de API que esté definida**, no solo Anthropic/Gemini. `LLM_PROVIDER` gana `openai` y `qwen`; `auto` (por defecto) usa el primer proveedor cuya clave esté presente, prefiriendo **Anthropic → Gemini → OpenAI → Qwen**. Un valor explícito fija uno; un proveedor forzado sin clave aún cae al camino del prompt manual. Nuevo `server/lib/openai.mjs` — un cliente Chat Completions compatible con OpenAI y sin dependencias (mismo patrón HTTPS directo seguro que `anthropic.mjs`: timeout `AbortController`, clave nunca registrada, resolución de clave `effectiveEnv()` para que una clave del `.env` del padre funcione sin reinicio). Un núcleo (`runOpenAICompatible`) respalda **`runOpenAI`** (api.openai.com) y **`runQwen`** (modo compatible con OpenAI de Alibaba DashScope; sobrescribe el endpoint con `QWEN_BASE_URL` en el `.env` crudo para el host de China continental). Sin SDKs, **sin ejecución arbitraria de CLI** — el proyecto padre sigue siendo agnóstico de CLI (Claude Code · Codex · Gemini · OpenCode · Qwen · Copilot · Kimi); esto solo extiende el camino *headless* por clave de API. La cola OpenAI/Qwen está cableada en todas las superficies de eval: `/api/evaluate`, `/api/deep`, `/api/mode/:slug` y el SSE de `/api/auto-pipeline` — consultada tras las ramas Anthropic (inline) + Gemini (subproceso) para preservar la preferencia auto, con el mismo inlining de contexto empaquetado que usa Anthropic. `env-config.mjs`: `QWEN_API_KEY` (secreto) + `QWEN_MODEL` (no secreto) añadidos a `KNOWN_KEYS`/`KEY_GROUPS.core`; `LLM_PROVIDERS` y `providerOrder()` extendidos; `OPENAI_API_KEY` es ahora una clave de proveedor headless de primera clase (antes solo almacenada). Pestaña de claves de `#/config`: el select `LLM_PROVIDER` gana `openai`/`qwen`; nuevos campos `QWEN_API_KEY` + `QWEN_MODEL` (lista curada `qwen-max`/`qwen-plus`/`qwen-turbo`/`qwen2.5-*`); una nueva nota al inicio de la pestaña explica el padre agnóstico de CLI vs la eval headless del web-ui y el orden OR. Nuevas claves i18n en los 8 locales. **`test: tests/openai.test.mjs`** (nuevo, 9 casos, CI-aislado): éxito OpenAI/Qwen + contenido en array de bloques, auth Bearer, endpoints por defecto y sobrescrito por `QWEN_BASE_URL`, 4xx/5xx/malformado, clamp de `max_tokens`, timeout, detección de clave `effectiveEnv`, canario de no-fuga de clave. `tests/provider-selector.test.mjs` actualizado para la superficie `providerOrder`/`LLM_PROVIDERS`/SECRET de v1.55.0 + el cableado de la cola OpenAI/Qwen. 748 → 757. `feat(llm)` · `test: tests/openai.test.mjs` · `test: tests/provider-selector.test.mjs`. Detalle en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.54.10] — 2026-05-18

**fix(auto-pipeline): higiene de desconexión del cliente SSE — eliminar el job e2e de Playwright inestable.** El job e2e de Playwright se ponía en rojo de forma intermitente (32/32 pruebas individuales pasan, pero `not ok 2 - tests/playwright-smoke.mjs`): cerrar una página mientras el stream SSE de `#/auto` estaba en curso hacía que el siguiente `res.write()` del servidor fuera rechazado con `EPIPE`/`"aborted"`, y —sin un listener `'error'` en la respuesta— Node lo escalaba a una uncaughtException que node:test reportaba como "asynchronous activity after the test ended". `openSse()` en `auto-pipeline.mjs` ahora registra un `res.on('error')` no-op y protege `send()` con `res.writableEnded || res.destroyed` (envuelto en try/catch) — un cliente desaparecido es esperado, no excepcional. Esto es higiene SSE de producción correcta, no solo un arreglo de prueba. `tests/playwright-smoke.mjs`: la prueba de Cmd+K usaba una URL saliente real (`https://example.com/jobs/123`) pero solo esperaba a que apareciera el modal, así que `closePage()` abortaba el `safeGet()` en curso del servidor después de terminar la prueba. Ahora espera a que el pipeline alcance un estado terminal (para que el fetch se resuelva normalmente antes del cierre). Un helper compartido `closePage()` (`window.stop()` y luego cerrar) y el hook `after` con `server.closeAllConnections()` permanecen como defensa en profundidad. Verificado: 8/8 ejecuciones verdes consecutivas (6× `node --test` + 2× browser-smoke), antes ~1-de-2 en rojo. `tests/auto-pipeline.test.mjs` +1 caso estático que fija el contrato de higiene de desconexión de `openSse` (listener `res.on('error')` + guarda `writableEnded||destroyed` + escrituras envueltas en try). 747 → 748. `fix(auto-pipeline)` · `test: tests/auto-pipeline.test.mjs`. Detalle en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.54.9] — 2026-05-18

**fix(llm): honrar las claves LLM del `.env` del proyecto padre en tiempo de petición — dejar de enrutar erróneamente a un proveedor obsoleto/inválido.** La evaluación en vivo podía fallar con *"Gemini API error: API key not valid"* incluso cuando `ANTHROPIC_API_KEY` era el proveedor configurado. Causa raíz: `hasAnthropicKey()` / `hasGeminiKey()` (y la búsqueda de clave/modelo de `runAnthropic`) leían **solo el snapshot de `process.env` del arranque**. Si la clave Anthropic se añadía al `.env` del padre después de arrancar el servidor, el proceso en ejecución nunca la veía → la detección de Anthropic era falsa, y la evaluación caía a cualquier clave obsoleta que *sí* estuviera en `process.env` (a menudo un `GEMINI_API_KEY` antiguo e inválido). La ruta de ejecución de Gemini (un subproceso Node del padre) ya leía el `.env` vivo del padre, así que ambos proveedores resolvían claves de forma inconsistente. Nuevo `effectiveEnv(key, envFilePath)` en `env-config.mjs`: un valor no vacío de `process.env` gana (cubre exports de shell y el live-apply en `POST /api/config`); en otro caso se consulta el **`.env` actual del padre**. `anthropic.mjs` ahora resuelve `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL` y la verificación de la clave Gemini a través de él, de modo que una clave puesta en el `.env` del padre se honra **sin reiniciar el servidor** y la DETECCIÓN de clave siempre coincide con la clave que la petición realmente ENVÍA. El orden de proveedores no cambia (`auto` → Anthropic-luego-Gemini); esto solo arregla la detección. Las claves nunca se registran ni se devuelven (la prueba de no-fuga REVIEW-B4 sigue pasando). `tests/anthropic.test.mjs` reescrito para ser CI-aislado (temp `CAREER_OPS_ROOT`, import dinámico) con 2 casos nuevos que reproducen el bug exacto (clave solo en el `.env` del padre → detectada; `runAnthropic` envía la clave + modelo del `.env` del padre cuando `process.env` está sin definir). `tests/env-config.test.mjs` +3 casos `effectiveEnv` (precedencia de `process.env`, fallback al `.env` incl. cadena-vacía-como-no-definida, archivo-ausente / clave-ausente / sin-ruta → undefined) — 100% de la rama nueva. 742 → 747. `fix(llm)` · `test: tests/anthropic.test.mjs` · `test: tests/env-config.test.mjs`. Detalle en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.54.8] — 2026-05-18

**feat(config): el formulario por campos de Modes siempre renderiza el esquema canónico (incluso en un archivo vacío/stub) con la guía de campos de career-ops.org.** El formulario por campos de Modes de v1.54.3 solo renderizaba campos para secciones `##` ya existentes — así que en un `modes/_profile.md` recién creado, vacío o no conforme al esquema (p. ej. el stub habitual de 1 línea) caía en *"No ## sections found — use the raw editor below."* y el usuario no obtenía campos. A petición del usuario (*"разбей по полям … описание полей возьми из career-ops.org/docs"*), el formulario ahora **siempre renderiza los 5 campos canónicos en el orden documentado** (Target Roles, Adaptive Framing, Exit Narrative, Comp Targets, Location Policy), prerrellenados desde el archivo cuando existen y vacíos-pero-editables cuando no — de modo que un perfil totalmente nuevo puede rellenarse íntegramente a través del formulario. Cada campo muestra una **descripción tomada del §Step-5 del Quick Start canónico de career-ops.org** (qué poner en Target Roles / Adaptive Framing / Exit Narrative / Comp Targets / Location Policy), cableada vía `aria-describedby` para lectores de pantalla. Tolerante a variantes de encabezado: el `## Your Target Roles` (etc.) de la plantilla mapea al mismo campo canónico que `## Target Roles`, de modo que ni la plantilla ni la convención del andamiaje del servidor rompen el formulario. `collect()` es ahora una carga etiquetada: una **fusión `{ sections }`** no destructiva cuando los encabezados renderizados coinciden exactamente con los del archivo (preámbulo + secciones intactas + personalizadas sobreviven byte-estables), o una **reconstrucción de archivo completo `{ markdown }`** que arranca/normaliza un documento conforme al esquema cuando el archivo carecía de él. La ruta de reconstrucción está **protegida por confirmación** en `config.js` (reemplaza el archivo padre — invariante de guardado destructivo WS2 #4), preserva el preámbulo existente (o un valor por defecto documentado) y mantiene las secciones no canónicas verbatim. 6 nuevas claves i18n (`config.modesDescTargetRoles` … `config.modesDescLocationPolicy` + `config.modesFormRebuildBody`) en los 8 locales. `tests/modes-form.test.mjs` reescrito para el contrato v1.54.8: esquema + orden canónico, cableado de carga/confirmación de `config.js`, presencia de la descripción de cada campo proveniente de la documentación en los 8 locales, tolerancia `canonicalKey` "Your X", estabilidad del round-trip de listas, la garantía de bootstrap-siempre-renderiza, y el `collect()` etiquetado secciones-vs-markdown con seguridad de datos. Verificado en vivo contra el archivo stub real del padre (5 campos + descripciones aparecen, 0 errores de consola) y un fixture stub aislado (rellenar → guardado protegido por confirmación → las 5 secciones canónicas persistidas). `feat(config)` · `test: tests/modes-form.test.mjs`. Detalle en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.54.7] — 2026-05-18

**fix: W-001 — los assets de código/estilo + el shell de la SPA se servían con `Cache-Control: no-store` (higiene de despliegue).** La SPA carga `api.js` / `router.js` / cada vista mediante `<script src>` plano sin query string de versión, y no hay paso de build (sin content hashing), por lo que tras un despliegue un navegador podía seguir sirviendo un **bundle viejo cacheado durante horas** → 404 de caché obsoleta en rutas con query string (observado en vivo durante la regresión v1.29.2; corrida de regresión W-001). `server/index.mjs` ahora fija `Cache-Control: no-store` en `.js` / `.mjs` / `.css` / `.html` vía el hook `setHeaders` de `express.static`, y explícitamente en el catch-all del shell de la SPA (que usa `sendFile` y evita `setHeaders`), de modo que el navegador siempre revalida el código que dirige el enrutado. Los assets estáticos no-código mantienen el caching por defecto de `express.static`. Las cabeceras de seguridad (CSP / nosniff / frame-deny / referrer-policy) no cambian — verificado por la suite `security-headers` existente (8 casos) corriendo en verde junto a la nueva prueba. +1 archivo de pruebas `tests/asset-cache-control.test.mjs` — 4 casos (assets JS `no-store`, CSS `no-store`, `index.html` estático `no-store`, shell de ruta profunda del catch-all de la SPA `no-store`), arrancando la app real contra un `CAREER_OPS_ROOT` aislado. Más un arreglo de teardown flaky en `tests/playwright-smoke.mjs` (commit `test(e2e)` aparte): la prueba de humo SSE del auto-pipeline ahora cancela el reader + aborta el fetch en un `finally` y el hook `after` cierra a la fuerza los sockets persistentes, eliminando el "Error: aborted" post-teardown que enrojecía el job Playwright e2e de v1.54.6. 738 → 742. `fix` · `test: tests/asset-cache-control.test.mjs`. Detalle en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.54.6] — 2026-05-18

**fix(a11y): S-7 — el botón back-to-top de `#/help` lleva la clase selectora canónica `back-to-top`.** El botón flotante back-to-top de `#/help` funcionaba correctamente (verificado en vivo) pero su lista de clases (`btn btn-primary help-back-top`) quedaba fuera de la convención del selector `.back-to-top` que apunta la prueba de spec §2 #28 — un selector más estricto habría flaqueado (corrida de regresión S-7, "victoria fácil"). El botón ahora lleva también la clase canónica `back-to-top`. Puramente aditivo y un no-op de CSS: `help-back-top` (el hook CSS existente) no cambia y `back-to-top` no tiene regla CSS — es solo un asa estable de prueba/automatización. Verificado en vivo: `document.querySelector('.back-to-top')` resuelve el botón, `aria-label` intacto, 0 errores de consola. Se extendió el caso #12 existente en `tests/help-nav-a11y.test.mjs` con una aserción de que la lista de clases del botón back-to-top incluye el selector canónico `back-to-top` (sin archivo nuevo). `fix(a11y)` · `test: tests/help-nav-a11y.test.mjs`. Detalle en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.54.5] — 2026-05-18

**fix(a11y): F-V54-C — el editor TSV de `#/batch` tiene un nombre accesible.** El `<textarea>` TSV de `#/batch` tenía una pista cableada vía `aria-describedby` pero **ningún nombre accesible** — sin `<label htmlFor>`, sin `aria-label`/`aria-labelledby` (corrida de regresión F-V54-C; WCAG 1.3.1 Info & Relationships / 4.1.2 Name, Role, Value). `aria-describedby` aporta una *descripción*, no un *nombre*, así que un lector de pantalla anunciaba un "edit text" sin etiqueta. El textarea ahora lleva un `aria-label` vía la nueva clave i18n `batch.tsvAria`, consistente con las entradas hermanas de control de corrida que ya usan claves `*Aria`; la pista describedby existente se conserva. Verificado en vivo: `aria-label` presente + localizado, `aria-describedby` intacto, 0 errores de consola. Nueva clave i18n `batch.tsvAria` en los 8 locales. +1 archivo de pruebas `tests/batch-tsv-accessible-name.test.mjs` (2 casos: el bloque `batch-tsv` tiene un `aria-label` vía `t(batch.tsvAria)` manteniendo su pista describedby; `batch.tsvAria` definida en los 8 locales); 736 → 738. `fix(a11y)` · `test: tests/batch-tsv-accessible-name.test.mjs`. Detalle en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.54.4] — 2026-05-18

**fix(a11y): F-V54-B — los botones de acción por fila de `#/pipeline` tienen nombres accesibles.** Los botones `▶` (evaluar) y `✕` (eliminar) por fila en `#/pipeline` eran solo iconos con únicamente un atributo `title` (corrida de regresión F-V54-B; WCAG 4.1.2 Name, Role, Value). `title` no es un nombre accesible fiable, así que un usuario de lector de pantalla oía una larga sucesión de "button" indistintos y no podía saber a qué fila afectaría un borrado. Ambos botones llevan ahora un `aria-label` explícito desambiguado por una URL compacta vía un nuevo helper `shortUrl()` (`host` + `…/` + los 2 últimos segmentos de ruta; fallback de recorte final para entradas no parseables), de modo que el árbol de a11y lee p. ej. *"Delete: hh.ru/…/vacancy/12345"*. Sin nuevas claves i18n — reutiliza `common.delete` / `pipe.evaluateBtn` + la URL. Verificado en vivo: 1385 filas, cada nombre de botón único por fila, 0 errores de consola. +1 archivo de pruebas `tests/pipeline-row-action-names.test.mjs` (4 casos: ambos botones cableados con `shortUrl(url)` + exactamente dos de esas etiquetas, `shortUrl` declarado antes de su uso, URLs de mismo host pero distinto empleo no colapsan, fallbacks de host pelado / no parseable / vacío); 732 → 736. `fix(a11y)` · `test: tests/pipeline-row-action-names.test.mjs`. Detalle en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.54.3] — 2026-05-18

**feat(config): formulario de campos estructurado para la pestaña "Modes" de `#/config` (sin más markdown crudo).** La pestaña "Modes" editaba `modes/_profile.md` como un único `<textarea>` crudo por sección `##` (granularidad a nivel de sección de v1.36.0). A petición del usuario, ahora renderiza un **formulario de campos estructurado derivado del esquema documentado** (career-ops.org Quick Start §Step-5): `Target Roles` / `Adaptive Framing` / `Comp Targets` → **entradas de línea etiquetadas repetibles para añadir/quitar** (una línea de rol/ángulo/comp por campo, `＋ Add line` / `✕` por fila con `aria-label`); `Exit Narrative` / `Location Policy` → un único `<textarea>` de prosa etiquetado. Cada campo es un control real vinculado con `<label htmlFor>` y un nombre de sección i18n. El nuevo `public/js/lib/modes-form.js` (`window.ModesForm`) posee la lógica parse → render → `collect()`; alimenta la ruta de merge **existente** `PUT /api/modes/_profile { sections }`, de modo que el preámbulo, el orden y cualquier sección que el formulario no toque sobreviven byte-estables (merge-no-reemplazo, aplicado por el servidor). **Seguridad de datos:** una sección de lista canónica cuyo cuerpo no sea una lista de viñetas pura (el usuario puso prosa ahí) y cualquier sección `##` no canónica recurren a un `<textarea>` literal etiquetado con una nota explicativa — el contenido arbitrario hace round-trip intacto, nunca se reescribe ni se pierde silenciosamente. Estabilidad de round-trip probada: `serialise(parse(body))` re-parsea idénticamente. El editor de markdown crudo de archivo completo permanece como la divulgación **Advanced** con confirmación para añadir/quitar sección y editar el preámbulo (puerta de guardado destructivo de WS2 #4 sin cambios). 10 nuevas claves i18n (`config.modesTargetRoles` … `config.modesUnknownNote`) en los 8 locales. +1 archivo de pruebas `tests/modes-form.test.mjs` (7 casos); 725 → 732. Verificado en vivo contra una fixture aislada `CAREER_OPS_ROOT`: 5 secciones canónicas renderizadas como campos + 1 sección personalizada como fallback etiquetado, round-trip de editar-y-guardar preservó el preámbulo + la sección personalizada, 0 errores de consola. `feat(config)` · `test: tests/modes-form.test.mjs`. Detalle en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.54.2] — 2026-05-18

**feat(config): selector de modelo OpenAI / Codex en `#/config`.** `#/config` no tenía forma de elegir el modelo OpenAI / Codex — solo `ANTHROPIC_MODEL` y `GEMINI_MODEL` tenían desplegables, aunque `OPENAI_API_KEY` ya estaba expuesta para el flujo multi-CLI del proyecto padre (Codex / OpenCode). Ahora `OPENAI_MODEL` es una clave de entorno de primera clase: añadida a `KNOWN_KEYS` de `env-config.mjs` (ordenada justo después de `OPENAI_API_KEY`) y al grupo de claves `core`, y **deliberadamente no** en `SECRET_KEYS` — es un id de modelo, no una credencial, así que nunca se enmascara. `config.js` gana una lista curada `OPENAI_MODELS` (`gpt-5-codex` por defecto, luego `gpt-5` / `gpt-5-mini` / `gpt-4.1` / `o4-mini` / `o3`) y un campo `<select>` `OPENAI_MODEL` renderizado justo después de la clave OpenAI, reflejando exactamente los campos de modelo Anthropic/Gemini. Nuevas claves i18n `config.openaiModel` + `config.openaiModelHint` en los 8 locales. +1 archivo de pruebas `tests/openai-model-selector.test.mjs` (4 casos); 721 → 725. Verificado en vivo: `#/config` → select `OPENAI_MODEL` con 6 opciones, por defecto `gpt-5-codex`, vinculado a etiqueta, 0 errores de consola. `feat(config)` · `test: tests/openai-model-selector.test.mjs`. Detalle en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.54.1] — 2026-05-18

**fix(a11y): F-V54-A — un único `<h1>` en `#/cv`.** El propio `# Name` del markdown del CV se renderizaba como un **segundo** `<h1>` de nivel superior junto al `<h1>CV</h1>` del título de página (corrida de regresión F-V54-A; WCAG 1.3.1 Información y relaciones / 2.4.6 Encabezados). Ahora `cv.js` canaliza cada punto de inyección de la vista previa del CV (render inicial, refresco al importar archivo, sincronización en vivo del editor) a través de un `cvMd()` con alcance acotado que baja los encabezados un nivel (h1→h2 … h6→`role="heading" aria-level="7"`), de modo que la página conserva exactamente un `<h1>`. Acotado a `cv.js` a propósito — `UI.md` lo comparten help/reports/deep/evaluate, que gestionan sus encabezados a su manera. +1 archivo de pruebas `tests/cv-single-h1.test.mjs` (4 casos); 717 → 721. Verificado en vivo: `#/cv` → 1 `<h1>`, el `# Name` del usuario ahora es `<h2>`, 0 errores de consola. `fix(a11y): F-V54-A` · `test: tests/cv-single-h1.test.mjs`. Detalle en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.54.0] — 2026-05-18

**WS10 — re-validación de docs canónicos + paridad H3 del paquete de ayuda (la versión final de convergencia).** El gate de CI de CHANGELOG/estructura solo comprobaba H2, así que `docs/help/en.md` había derivado en silencio hasta 70 subsecciones H3 mientras los 7 paquetes localizados se quedaban en 68 — la brecha era §17 (la tabla «Reference adapters» + la lista «Common pitfalls», solo en inglés). Ambas están ahora traducidas a los 7 idiomas (nombres de archivo / enlaces / identificadores de adaptadores mantenidos byte a byte idénticos); los 8 paquetes ahora suman 17 H2 / 70 H3. Un nuevo gate de paridad H3 en `help-ru-config-section.test.mjs` lo fija (716 → 717). `canonical-docs-coverage.test.mjs` 7/7 confirma que la ayuda sigue reflejando las 5 guías de `career-ops.org/docs`; la auditoría UX de WS2 (40 hallazgos v1.41→v1.52) validó cada pantalla frente a los docs — sin divergencia. `docs/sdd/CONVENTIONS.md` actualizado a v1.54.0 (totales de pruebas, gate de paridad H3, archivos atípicos por tamaño, nueva sección de convenciones de Accesibilidad). WS0–WS10 completos; solo queda WS11. `fix(docs): WS10 canonical re-validation + H3 parity` · `test(help): H3-parity gate`. Detalle en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.53.0] — 2026-05-18

**WS9 — pirámide de pruebas de la superficie shell (la última capa sin probar).** Los 4 scripts `bin/*.sh` y el hook `.githooks/pre-commit` tenían cobertura **cero**; el nuevo `tests/sh-files.test.mjs` añade 10 casos que fijan la sintaxis `bash -n`/`sh -n`, el shebang + bit ejecutable y los contratos de comportamiento de los que dependen otros workstreams: `career-ops-ui.sh` — `help` sale con 0 sin fuga de shell-source (guarda de regresión v1.40.0), un verbo desconocido sale con 2, y `usage()` es un heredoc; `start.sh` — respeta `NO_OPEN`, exige Node ≥ 18 y delega el levantamiento del navegador a `scripts/open-dashboard.mjs` (guarda v1.43.0); `setup.sh` — modo estricto, `SKIP_START`, clona ambos repos; `run_all.sh` — parseo de `--quick`/`--no-e2e` y las 4 suites; `.githooks/pre-commit` ejecuta el revisor de WS7 y **ningún archivo shell invoca `git --no-verify`** (guarda de la regla dura #7 de CLAUDE.md); `install-hooks.mjs` cablea `core.hooksPath`. `docs/architecture/TESTING.md` — se añadió la capa base de superficie shell al diagrama de la pirámide + una nota de totales v1.53.0 (716 casos `node --test` / 90 archivos + 4 superficies E2E). 706 → 716. Detalle en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.52.0] — 2026-05-18

**WS2 LOWs #33–#40 — barrido de pulido por lotes (cierra la cola de la auditoría de UX).** Ocho hallazgos de baja severidad. `fix(a11y/i18n): WS2 LOW batch` — #33: `#/dashboard` — los 3 CTA de cabecera eran inconsistentes (solo 2 tenían icono inicial); «Open Pipeline» ahora lleva `📋` y los tres coinciden. #34: `#/profile` — los `fit`/`level` del arquetipo se mostraban como dos chips ambiguos; ahora van prefijados (`Fit:` / `Level:`) con `aria-label` a juego. #35: `#/health` — los toasts de Run-doctor / verify mostraban cadenas crudas de `doctor.mjs`; ahora con clave i18n. #36: `#/health` — los resultados de las comprobaciones eran `<div>`s planos; ahora son un `role=list` `<ul>`/`<li>` y el badge de estado lleva `aria-label="<check>: <status>"`. #37: `#/reports` — las tarjetas eran `<div onClick>` solo de ratón; ahora `role=link` + `tabindex` + manejador Enter/Espacio + `aria-label`. #38: `#/activity` — el comentario del paginador decía «200» mientras el código pedía 500; reconciliado a una constante `CAP` y un aviso `role=note` aflora cuando el límite de 500 trunca el historial antiguo. #39: `#/batch` — los placeholders en prosa estaban codificados en inglés mientras sus `aria-label`s estaban localizados; los cuatro ahora con clave i18n. #40: las páginas de modo relabelaban el botón primario en silencio tras la sonda asíncrona; ahora una región `role=status` cortés lo anuncia. 10 nuevas claves i18n × 8 idiomas (`{n}` preservado); +9 tests: `test: tests/low-sweep.test.mjs`. 697 → 706. Cierra la cola de la auditoría de UX de WS2 (#1–#40 de v1.41→v1.52); siguiente WS9 → WS10 → WS11. Detalle en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.51.0] — 2026-05-18

**WS2 #13 + #14 + #18 + #19 + #20 — barrido de feedback/i18n en `#/auto` y `#/evaluate`.** Cinco hallazgos de la auditoría de UX. `fix(a11y/ux): auto+evaluate — busy state, actionable HTTP errors, clipboard fallback, aria-live result, spinner-guarded submit` — #13: el botón Run de `#/auto` ahora muestra un estado ocupado (`is-loading` + `aria-busy` + «Running…») en lugar de solo deshabilitarse. #14: una petición HTTP fallida ahora aflora un mensaje i18n accionable sobre el paso Y un toast (`auto.httpFail` con `{n}`), en vez de un escueto «HTTP 500». #18: el «Copy prompt» del modo manual ahora usa la Clipboard API asíncrona con respaldo `execCommand`, y emite un toast de fallo real en lugar de un falso «Copied». #19: el contenedor del resultado de evaluate es ahora `role=status` `aria-live=polite`, de modo que la larga llamada al LLM se anuncia a los lectores de pantalla. #20: el botón Evaluate va envuelto en `UI.withSpinner` (era un `onClick: run` plano que permitía envíos duplicados). 3 nuevas claves i18n × 8 idiomas; +6 tests: 691 → 697. También una corrección solo de pruebas (commit `7f8e250`): el teardown de e2e pipeline-delete estaba en la ruta del confirm nativo previo a v1.48; pasado a DELETE por API (`fix(test): …` — el Playwright-e2e de CI estaba en rojo; no es una regresión del producto). Detalle en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.50.0] — 2026-05-18

**WS2 #12 + #27 + #28 — accesibilidad de la navegación de la ayuda.** Tres hallazgos de la auditoría de UX en `#/help` sobre una guía de 17 secciones y 90+ encabezados, corregidos en `help.js`. `fix(a11y): help — single h1, labelled+filterable TOC, focus-on-anchor, back-to-top` — #28: el markdown del documento abría con su propio `# Title`, produciendo un SEGUNDO `<h1>` en una página cuyo encabezado ya aporta el h1 canónico; ahora se elimina todo `<h1>` del artículo, de modo que hay exactamente un h1 y la jerarquía arranca limpiamente en las secciones `<h2>`. #27: el `<nav>` del TOC era un punto de referencia sin nombre (dos `<nav>` sin etiqueta en la página); ahora tiene `aria-label` (`help.toc`), y al pulsar una entrada del TOC el foco se mueve al encabezado de la sección (`tabindex=-1` + `focus()`), no solo el desplazamiento del viewport. #12: no había forma de encontrar nada en un documento largo; un filtro `type=search` sobre el TOC reduce las entradas por texto de encabezado en vivo, y un botón flotante con `aria-label` «Back to top» aparece tras desplazarse, vuelve al inicio y devuelve el foco al `<h1>` de la página; su listener de scroll se elimina en `hashchange` al salir de `#/help`. 2 nuevas claves i18n × 8 idiomas — `help.tocFilter`, `help.backToTop`; +6 tests: `test: tests/help-nav-a11y.test.mjs`. 685 → 691. Detalle en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.49.0] — 2026-05-18

**WS2 #10 + #11 + #25 + #26 — accesibilidad y ordenación de la tabla del tracker.** Cuatro hallazgos de la auditoría de UX en `#/tracker`, corregidos en `tracker.js`. `fix(a11y): tracker headers, sortable table, localized fix labels, empty state` — #10: el encabezado de la columna de acción era una cadena vacía y el botón Report por fila no tenía contexto; ahora cada `<th>` lleva `scope=col`, el encabezado de acción y los de `Score`/`PDF` están con clave i18n (estaban vacíos o en inglés codificado), y el botón Report gana un `aria-label` con la empresa (`<report> — <company>`). #11: un tracker sin forma de ordenar; los encabezados Date / Score / Status son ahora botones de ordenación operables por teclado dentro del `<th>` con `aria-sort` (`none`/`ascending`/`descending`); un comparador `sorted()` (numérico para score, comparación de locale para date/status) corre antes de la paginación, y el clic alterna la dirección y reinicia el paginador. #25: `track.normalize/dedup/merge` eran inglés idéntico en los 8 idiomas pese a ser los controles destructivos de mayor riesgo (reescriben `data/applications.md`) — ahora correctamente localizados, más un `title` de ayuda. #26: la primera ejecución con cero filas mostraba el mismo mensaje «no match» que una lista sobrefiltrada; `rows.length === 0` ahora muestra un estado vacío distinto (título + cuerpo + CTA «Open pipeline»). 7 nuevas claves i18n × 8 idiomas + 3 relocalizadas; +6 tests: `test: tests/tracker-a11y-sort.test.mjs`. 677 → 683. Detalle en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.48.0] — 2026-05-18

**WS2 #8 + #22 — pipeline: confirmación con foco atrapado + accesibilidad de la vista previa.** Dos hallazgos de la auditoría de UX en `#/pipeline`, corregidos en `pipeline.js`. `fix(a11y): pipeline UI.confirm() + live preview region` — #8: las tres acciones de `#/pipeline` usaban `confirm()` nativo (no atrapaba el foco): el Delete del panel de vista previa, el `✕` de cada fila y "Evaluate first"; ahora todas pasan por el `UI.confirm()` con foco atrapado (infra v1.44.0) — los dos borrados `danger:true` (Cancelar por defecto), "Evaluate first" `danger:false`; ya no queda ningún `confirm()` nativo en `pipeline.js`. #22: `previewPane` no tenía rol en vivo y un fallo de fetch se metía en `previewBody`, renderizado como una `<pre>` "preview" engañosa; ahora es `role=region` `aria-live=polite` con un `aria-label`, y los fallos fijan un `previewError` aparte renderizado como un bloque `role=alert` distinto (se limpia al (re)seleccionar o al borrar la fila activa). 4 nuevas claves i18n × 8 idiomas; +5 tests: `test: tests/pipeline-confirm-preview.test.mjs`. 672 → 677. Detalle en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.47.0] — 2026-05-18

**WS2 #7 + #30 + #31 + #16 — barrido de accesibilidad de etiquetas sin vincular.** Cuatro hallazgos de la auditoría de UX donde controles de formulario no tenían etiqueta programática (WCAG 1.3.1 / 3.3.2 / 4.1.2), ahora vinculados. `fix(a11y): bind every swept form control to an accessible name` — #7 `scan.js`: el checkbox `dry-run` y el desplegable `company-select` tenían etiquetas sin `for`; se añadió `htmlFor` (con los `id` existentes). #30 `deep.js`: los inputs `company` / `role` tenían etiquetas sin vincular; se añadió `id` + `htmlFor` (`deep-company`, `deep-role`). #31 `apply.js`: `url` / `jd` tenían etiquetas sin vincular; se añadió `id` + `htmlFor` (`apply-url`, `apply-jd`). #16 `cv.js`: el `<textarea>` principal de markdown no tenía nombre accesible; se vinculó mediante `aria-labelledby` al encabezado visible "Markdown" — nombre para lectores de pantalla idéntico al título en pantalla, sin nueva clave i18n. Usa el patrón explícito `label[for]`↔`control[id]` ya estándar en `batch.js` / `mode-page.js`; sin nuevas claves i18n; cero cambio de comportamiento. +5 tests: `test:` 667 → 672. Detalle en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.46.0] — 2026-05-18

**WS2 #5 + #6 + #21 + #24 — accesibilidad del SSE de scan.** Cuatro hallazgos de la auditoría de UX en `#/scan`, corregidos en `scan.js`. `fix(a11y): scan SSE — live-log region, Stop, run-state, error banner` — #5: la consola de streaming ahora es `role=log` `aria-live=polite` (+ `aria-label`, `tabindex=0`, desplazable con teclado), con una región oculta visualmente aparte `role=status` asertiva que anuncia los eventos terminales (completado / fallido / detenido). #6: un botón Stop cierra el `EventSource` en vuelo (`es.close()`), cancela el sondeo de resultados y restablece el estado; solo se muestra mientras un scan corre. #21: el botón Scan se desactiva + recibe `aria-busy` mientras corre y Stop aparece, en ambas rutas de stream (`streamTo` de una fase y `runScanAll` multifase — esta última solo finaliza la ejecución en el `done` terminal, `final !== false`). #24: un fallo del SSE ya no es solo un toast de 3,5 s; ahora un banner persistente `role=alert` muestra el error con una acción de reintento (reinvoca la última función de ejecución), limpiado en la siguiente ejecución. 8 nuevas claves i18n × 8 idiomas; +7 tests: `test: tests/scan-sse-a11y.test.mjs`. 660 → 667. Detalle en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.45.0] — 2026-05-18

**WS2 #3 — pestañas de #/config: patrón WAI-ARIA Tabs completo.** Las tres pestañas de #/config (API keys / Profile / Modes) eran `<button class="tab-btn">` simples con activación solo por clic: sin `role`, sin `aria-selected`, sin modelo de teclado (UX-audit HIGH #3, WCAG 4.1.2 / 2.1.1). `fix(a11y): config.js tabs implement role=tablist/tab/tabpanel` — ahora un contenedor `role=tablist` con `aria-label`; cada pestaña `role=tab` + `id` + `aria-controls` + `aria-selected` (sincronizado en `activate()`) + `tabindex` itinerante (0 activa / -1 resto); el panel `role=tabpanel` + `tabindex=0` + `aria-labelledby` siguiendo a la pestaña activa. Navegación de teclado completa: ←/→/↑/↓ (con envolvente) + Home/End mueven el foco Y activan. El gancho CSS heredado `.tab-btn.is-active` se conserva. +1 clave i18n × 8 idiomas (`config.tablistLabel`); +7 tests: `test: tests/config-tabs-aria.test.mjs`. Además, una corrección solo de pruebas: `fix(test): retarget 2 stale auto-pipeline smoke tests` — dos smoke tests de Playwright-e2e anteriores a v1.34 afirmaban un modal transitorio que el botón "Auto-pipeline" del dashboard dejó de abrir en v1.34.0 (→ `Router.go('/auto')`); llevaban en rojo en el job de CI Playwright-e2e separado. Reorientados a la pantalla #/auto. 653 → 660. Detalle en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.44.0] — 2026-05-18

**WS2 #4 + #9 — confirmación con foco atrapado antes de sobrescrituras destructivas de archivos del proyecto padre.** Dos HIGH de la auditoría de UX, ambos con pérdida de datos: (#4) `config.js` `saveProfileRaw`/`saveModesRaw` reemplazaba el `config/profile.yml` / `_profile.md` completo del padre sin confirmación; (#9) `tracker.js` Normalize/Dedup/Merge reescribía `data/applications.md` del padre in situ sin confirmación. `fix(a11y/safety): UI.confirm() gate before whole-file parent overwrites` — nuevo `UI.confirm()` en `public/js/api.js`, un diálogo con foco atrapado que reutiliza la infraestructura modal WAI-ARIA existente (un gancho `_onClose` hace que Esc / backdrop / × / Cancel resuelvan todos `false`; el foco recae por defecto en Cancel; devuelve `Promise<boolean>`; NO el `confirm()` nativo). Las tres llamadas destructivas quedan ahora protegidas antes de su escritura. 8 nuevas claves i18n × 8 idiomas (el marcador `{op}` se preserva verbatim); +8 tests: `test: tests/confirm-gate.test.mjs`, 644 → 652. Detalle en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.43.0] — 2026-05-18

**Solicitado por el usuario — `career-ops-ui open` + autostart que trae el navegador al frente.** Tras `setup`/`run`, un `open`/`xdg-open` pelado dejaba la pestaña del dashboard en segundo plano cuando el navegador ya estaba abierto, obligando al usuario a buscarla. `feat(cli): career-ops-ui open — open AND raise the dashboard tab` — el nuevo `scripts/open-dashboard.mjs` construye la URL desde HOST/PORT (reescribiendo un bind `0.0.0.0` a loopback), opcionalmente espera a `/api/health`, abre el navegador por defecto y luego lo **fuerza al frente** — `osascript` en macOS activando el que esté corriendo de Chrome/Brave/Edge/Safari/Arc/Firefox, `xdg-open`+`wmctrl` en Linux, `start` en Windows. Expuesto como el verbo `career-ops-ui open` (alias `dash`, `focus`). El autostart de `bin/start.sh` ahora delega en él para que la pestaña se traiga al frente automáticamente; `NO_OPEN=1` desactiva el auto-open en arranques headless/CI. README ×8 + help §1 ×8 actualizados; +8 tests: `test: tests/open-dashboard.test.mjs`, 636 → 644. Detalle en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.42.0] — 2026-05-18

**WS2 corrección n.º 2 — ruta muerta `#/portals` → enlace profundo a config.** `#/portals` era una ruta no registrada que renderizaba la vista 404, pese a ser una URL plausible de marcador/tecleo para gestionar fuentes de portales (HIGH n.º 2 de la auditoría UX). `fix(router): #/portals 404 → alias to config + Regional-sources deep-link` — se añadió `portals: 'config'` a `ALIASES` de `router.js` (mismo patrón de estabilidad de marcadores que `settings→profile`), así que ahora resuelve a la vista config con el ítem de navegación **config** activo. Cuando existe un grupo Regional-sources, la vista (`config.js`) detecta el hash `#/portals`, fuerza la apertura de ese grupo `<details>`, lo desplaza a la vista y mueve el foco a su summary (anulando el foco h1 por defecto), de modo que el usuario aterriza justo en los controles de fuentes de portales; nunca renderiza un grupo regional vacío solo por el alias. help-bundle §5 × 8 obtuvo una nota de atajo; +1 test de router: `test(router): portals→config alias guarantee` en `router.test.mjs`, 635 → 636. Detalle en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.41.0] — 2026-05-18

**WS2 — auditoría sénior de UX/usabilidad + corrección transversal de gestión de foco.** Una auditoría heurística de más de 10 años (Nielsen × WCAG 2.2 AA × convenciones del proyecto) de las 17 rutas produjo una cola de 40 hallazgos ordenada por severidad (`.planning/.../UX-AUDIT.md`); HIGH→MEDIUM→LOW se entregan ahora una corrección por release. Esta release aterriza el HIGH transversal n.º 1. Correcciones: `fix(a11y): move focus to the new view on every route change` — `router.js render()` reemplazaba `#content` en cada hashchange pero nunca movía el foco, así que los usuarios de teclado / lector de pantalla quedaban en el nodo destruido y perdían su sitio (WCAG 2.4.3 Focus Order / 4.1.3 Status Messages — transversal, afectaba las 17 pantallas); el nuevo `focusNewView(content)` enfoca el primer `h1`/`.page-title` de la vista nueva (anuncio SR conciso + orden de foco correcto), haciendo el encabezado enfocable (`tabindex=-1`) si hace falta y recurriendo a `#content`; el primer pintado se omite para no pelear con el skip-link; cableado en las rutas de render de éxito y error; verificado en vivo: tras navegar, `document.activeElement` es el `H1.page-title` de la vista nueva. Tests: `test(router): focus-management static guarantees` — 4 casos en `router.test.mjs` (helper definido, destino-encabezado + fallback a content, guarda de salto en primer pintado, ≥2 puntos de llamada); 631 → 635. Detalle en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.40.0] — 2026-05-18

**WS8.3 — barrido de actualización de docs + corrección de `career-ops-ui help` + endurecimiento de `askSecret`.** Correcciones: `fix(cli): career-ops-ui help no longer leaks shell source` — el dispatcher imprimía su comentario de cabecera con `sed -n '2,12p'`, pero la línea 12 (`set -euo pipefail`) es código, no comentario, así que `career-ops-ui help` (y el texto de uso de verbo desconocido) terminaba con una línea `set -euo pipefail` perdida; acotado a `2,11p` (el bloque de comentario) en los casos `help` y `*)`; `help` sale 0, verbo desconocido sale 2 — verificado. `fix(cli): scripts/init.mjs key entry never echoes` — el seguimiento de v1.39.0 reemplazó la máscara cosmética de readline por un lector real en modo raw: `setRawMode(true)` + línea con búfer para que los bytes de clave tecleados/pegados nunca lleguen al terminal (sin fuga en scrollback / tmux / pantalla compartida); un FSM completo de escape VT consume cada secuencia CSI/SS3/OSC/DCS/SOS/PM/APC para que las teclas de flecha y función no corrompan el secreto; `stdin` se inyecta por dependencia, así que el fallback no-TTY se prueba unitariamente sin tocar el global; iterado hasta un LGTM limpio de la revisión IA. Documentación: README ×8 — la antigua sección "instalación en un comando" se reemplaza por una sección destacada **"Lanzar e inicializar en un comando"** (el one-liner de curl más la cadena explícita del CLI `career-ops-ui`: clone → `npm link` → `setup` → `init` → `doctor` → `run` → `help`, la explicación del asistente de proveedor, la forma CI `--provider --anthropic-key --yes` y la nota de `LLM_PROVIDER`); las 8 insignias de README actualizadas de v1.22–v1.24 / tests-461–474 a **v1.40.0 / tests-631** (insignia e2e hecha no numérica para evitar un conteo inventado); help-bundle ×8 §1 — se añade un callout "Lanzamiento e init en un comando" al inicio del manual de inicio rápido (antes de "A. Setup") en los 8 idiomas; paridad de secciones H2 preservada (17 cada uno — gate de CI verde). Tests: `test(init): non-TTY askSecret fallback` — `provider-selector.test.mjs` gana un caso de stdin por DI que comprueba que `askSecret` delega en `ask()` plano (paridad de trim) sin TTY y sin mutar el global compartido; 629 → 631. Detalle en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.39.0] — 2026-05-18

**WS8.2 — selector de proveedor LLM + clave OpenAI/Codex + asistente `init` interactivo.** `LLM_PROVIDER` (auto|claude|gemini) + `OPENAI_API_KEY` en env-config (secreto). `providerOrder()` consultado por los 6 gate-sites de llm.mjs vía `_provGate()`; sin cambio de comportamiento para auto. Select + campo en #/config. `scripts/init.mjs` ahora es un asistente real (escribe parent .env por la ruta validada). 7 tests. 622 → 629. README ×8 / fold canónico = WS8.3/WS10. Detalle en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.38.0] — 2026-05-17

**WS8.1 — dispatcher CLI unificado + verbo `doctor`.** `bin/career-ops-ui.sh` despacha setup/run/doctor/init/help. `scripts/doctor.mjs` reutiliza el motor `/api/health` exacto (createApp in-process → reporte terminal); exit 0 sólo si todos los checks REQUERIDOS pasan. docs/sdd + help §1 ×8. 6 tests. 616 → 622. README quickstart ×8 = WS8.3 (paso final). Detalle en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.37.0] — 2026-05-17

**WS7 — revisión AI pre-commit en el workflow git.** Floor determinista (fail-HARD): bloquea `.env`/secretos staged, patrones de clave en el diff, `.also(` en vistas staged, fallo `node --check`. Capa AI (fail-SOFT): `claude -p` sobre el diff si el CLI está disponible y `AI_REVIEW != off`. `.githooks/pre-commit` + `prepare` cablea `core.hooksPath`. Nunca `--no-verify`. docs/sdd. 6 tests. 610 → 616. Detalle en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.36.0] — 2026-05-17

**WS6.3 — pestaña Modes: blob crudo → editor por secciones. WS6 completo.** `modes/_profile.md` se edita por sección `##` (un textarea plegable por encabezado). Server `splitProfileSections` byte-exacto; `PUT { sections }` fusiona solo las secciones nombradas — preámbulo + secciones ajenas + orden se conservan byte a byte. Encabezado desconocido → 400. Ruta raw `{ markdown }` intacta. i18n 5 claves ×8. help §2 ×8. 6 tests nuevos. 604 → 610. WS6 cerrado (API-keys/Profile-escalares/Profile-arrays/Modes-secciones todo estructurado). Detalle en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.35.0] — 2026-05-17

**WS6.4 — editores de arrays del Profile + auditoría WS6.2 de API-keys.** `PUT /api/profile` acepta `{ arrays }` (combinable con `{ fields }`): Target roles/Superpowers (listas), Archetypes (name/level/fit), Proof points (name/url/hero-metric). Misma garantía merge-not-replace; filas vacías descartadas; lista vacía elimina la clave. 4 editores add/remove en #/config. i18n 6 claves ×8. Auditoría: server KNOWN_KEYS ≡ client FIELDS, sin gap. 7 tests nuevos. 597 → 604. Detalle en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.34.0] — 2026-05-17

**WS5 — pantalla Auto-pipeline de un clic (`#/auto`).** El modal de auto-pipeline pasó a una página dedicada y enlazable. Un clic ejecuta validar→obtener→evaluar→guardar informe→tracker vía SSE. Stepper accesible (lista ordenada, `aria-current`, live-region), deep-links a informe/tracker, modo manual sin key, enlazable `#/auto?url=…&go=1`. Entrada en sidebar; botón ✨ del dashboard ahora va aquí. i18n 14 claves ×8. help §1 ×8 + README ×8. 8 tests nuevos. 589 → 597. Detalle en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.33.0] — 2026-05-17

**WS4 — auditoría de paridad con career-ops 1.8.0 + `location_filter`.** El `scan.mjs` del proyecto padre ganó `location_filter` (#570); los scanners in-process de web-ui no delegan en él, así que no fluía. Nuevo `server/lib/location-filter.mjs` replica la semántica verbatim; integrado en ambos scanners. Doc help §5 ×8. 8 tests nuevos. 581 → 589. Resto del delta padre clasificado en PARENT-PARITY.md (FLOW/CLI-ONLY/N/A). Detalle en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.32.0] — 2026-05-17

**Pestaña Profile de `#/config` — blob YAML crudo → formulario por campos (WS1).** 3 secciones plegables (Candidato / Narrativa / Compensación), 14 rutas escalares. El guardado por campos hace **merge** en `config/profile.yml`: arquetipos, proof points y claves propias se conservan intactos. Escape-hatch raw-YAML retenido en *Advanced* (preserva comentarios). 23 claves i18n ×8. 7 tests nuevos (incl. invariante de supervivencia de claves desconocidas). 574 → 581. Detalle en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.31.0] — 2026-05-17

**Sync con career-ops 1.8.0 — `#/batch` expone `--model` + `--start-from`.** El proyecto padre subió 1.7.1 → 1.8.0; `batch-runner.sh` ganó `--model NAME` (#504) y `--start-from N`. web-ui los expone en `#/batch` (campos **Model** y **Desde #**) con validación defense-in-depth en el servidor (charset para model, entero 1..100000 para start-from). i18n ×8. 7 tests nuevos. 567 → 574. Detalle completo en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.30.0] — 2026-05-14

**Paginador en `#/scan` — reemplaza el truncamiento «primeros 200 de N» de v1.12.**

Pre-v1.30 la tabla de resultados de scan estaba acotada a las primeras 200 filas filtradas con una nota «Showing first 200 of N» al pie. Las filas 201..N eran inalcanzables desde la UI. v1.30.0 cambia el cap por `UI.paginate` (mismo helper que `#/tracker` / `#/reports` / `#/activity`). `PAGE_SIZE = 200` conserva la densidad visual previa; orden boosted-to-top estable entre páginas (orden COMPLETO y luego paginación); reset automático a página 1 al cambiar filtros. Clave i18n obsoleta `scan.shownTop` eliminada (×8 locales). 9 nuevos casos de prueba en `tests/scan-paginator.test.mjs` (7 canarios estáticos + 1 tabla lógica con 6 casos límite + 1 cómputo del resumen). **558 → 567** unit + acceptance (+9). Detalles completos en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.29.2] — 2026-05-14

**Hot-fix: `🌐 Scan` con `source=both` solo ejecutaba la fase EN. La fase RU se eliminaba silenciosamente.**

El cliente SSE (`public/js/api.js:156`) cerraba el `EventSource` en el PRIMER evento `done`, pero el servidor emite uno por fase en `source=both`. La fase RU arrancaba e inmediatamente se cancelaba. Fix: el servidor marca cada `done` con `final: true|false`; el cliente cierra solo cuando `final !== false`. Retrocompatible — los productores de fase única sin `final` siguen cerrando como antes. **547 → 558** unit + acceptance (+11 nuevos). Detalles completos en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.29.1] — 2026-05-14

**Guía detallada del usuario para configurar los 5 portales RU en el help-bundle §5, en las 8 locales.**

Nueva subsección "Configurar los portales rusos — guía detallada" dentro de §5 (Portals & sources): tabla inventario de 5 fuentes con auth y restricciones geográficas, paso a paso para localizar y editar `portals.yml`, ejemplo YAML completo de las 5 fuentes, colisión con la lista negativa con corrección, cómo deshabilitar una fuente, cómo verificar vía 🌐 Scan + log SSE. §17 (shipped en v1.29.0) cubre el flujo del desarrollador; §5 v1.29.1 cubre el flujo del usuario final. **540 → 547** unit + acceptance (+7 nuevos). Detalles completos en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.29.0] — 2026-05-14

**Scanner de portales rusos pasa de 2 a 5 fuentes; registry + dropdown dinámico; nueva sección §17 "Cómo añadir un nuevo portal".**

- **3 nuevos adaptadores RU:** `Trudvsem` (API open-data del gobierno, sin auth ni geo-gate), `GetMatch` y `GeekJob` (HTML scrape con parser defensivo — `[]` si no parsea, nunca throw en 200 sano).
- **Source registry** en `server/lib/sources/registry.mjs` — única fuente de verdad consumida por dispatcher + endpoint + dropdown. Pre-v1.29 el listado de fuentes vivía hardcoded en TRES lugares.
- **Nuevo endpoint** `GET /api/scan/sources` con `Cache-Control: max-age=60` — el SPA reconstruye el dropdown del filtro de fuente al cargar `#/scan`.
- **Help-bundle §17 nueva** en las 8 locales: «Cómo añadir un nuevo portal» (plantilla de adaptador, entry del registry, dispatcher, test mockeado, `portals.yml`).
- **`russian_portals.sources` por defecto** cambia de `["hh", "habr"]` a las 5 fuentes; si tu `portals.yml` ya lista `sources:` explícitamente, debes añadir las 3 nuevas a mano.
- Tests: **520 → 540** (+20). Detalles completos en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.28.1] — 2026-05-14

**Hot-fix: router 404 con hashes que llevan `?query`. Fila HH_USER_AGENT eliminada de health.**

Antes de v1.28.1 `Router.go('/evaluate?url=…')` producía un hash cuyo primer `split('/')` era el literal `"evaluate?url=…"`, que nunca coincidía con una ruta registrada → `__not_found__` (404). Fix de una línea: `hash.split('?')[0]` antes del split del nombre. Cubre dos clicks reportados: `#/pipeline → ▶` y "App settings → Modes". La fila opcional `HH_USER_AGENT` se elimina de `/api/health` (la pista 403-fuera-de-Rusia sigue en help-bundle §16 y se emite en stderr al escanear). **515 → 520** unit + acceptance (+ 5 nuevos). Detalles completos en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.28.0] — 2026-05-14

**Alineación de docs + nuevo control `--max-retries N` en `#/batch`.** Cierra las dos issues abiertas levantadas por `qa/QA-PROMPT-docs-vs-app.md`.

- **Issue #2** — `#/batch` ahora expone un campo numérico "Max retries" (1–10) que sólo se habilita cuando "Retry failed" está activado. El servidor parsea + valida 1≤N≤10 (los valores fuera de rango se descartan silenciosamente) y omite `--max-retries` sin `--retry-failed`. 7 casos de prueba en `tests/batch-max-retries.test.mjs`. 2 claves i18n nuevas × 8 locales.
- **Issue #1** — la lista de CLIs de IA en los 8 help-bundles y 8 READMEs se alinea con el canon de career-ops.org/docs (Claude Code · Codex · OpenCode · Qwen CLI), con una frase localizada: *«otras CLIs compatibles con Claude también funcionan vía la misma superficie de slash-comandos»*. El bullet "Multi-CLI" del README sobre los archivos shim de web-ui se conserva intacto (describe otra superficie). 2 nuevos canarios en `tests/canonical-docs-coverage.test.mjs`.
- **506 → 515** unit + acceptance (+ 9 nuevos). Playwright 32/32 sin cambios. Detalles completos en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.27.0] — 2026-05-14

**Pulido cosmético + a11y: deduplicar la entrada de barra lateral `#/dashboard`.**

En la barra lateral, el logo de marca (`<a class="logo" href="#/dashboard">`) y el primer ítem de navegación apuntaban a la misma ruta. Los lectores de pantalla anunciaban «Dashboard» dos veces y los usuarios de teclado tenían un tab-stop redundante. El bloque de marca ahora es un `<div class="logo">` plano; el ítem de navegación sigue siendo el único enlace a `#/dashboard`. **506 / 506** unit + **32 / 32** Playwright — sin cambios. Detalles completos en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.26.1] — 2026-05-14

**Hot-fix WCAG 2.5.5 — altura mínima 44 px de `.btn` restaurada.**

v1.26.0 perdió la declaración `min-height: 44px` en `.btn`; los botones del header renderizaban a 39-41 px (violación WCAG 2.5.5). v1.26.1 restaura el suelo de 44 px + `flex-shrink: 0` + `line-height: 1.2`. **502 → 506** unit, 32/32 Playwright sin cambios. Detalle en [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.26.0] — 2026-05-14

**Pirámide de tests + cobertura ≥ 93 % línea.**

Adopta la estructura de 4 niveles (unit → functional → acceptance → e2e) según el backlog de v1.25. Añade 22 tests nuevos cubriendo los mayores gaps de cobertura de v1.25 (jds.mjs 61.64 % → 100 %, ramas de rechazo en auto-pipeline). Introduce el directorio `tests/acceptance/` para tests de jornada de usuario multi-endpoint. **480 → 502** unit + acceptance, 32/32 Playwright sin cambios. Detalle completo en [`CHANGELOG.md`](CHANGELOG.md) y [`docs/architecture/TESTING.md`](docs/architecture/TESTING.md).

---

## [1.25.0] — 2026-05-14

**Cortocircuito manual del auto-pipeline + ajuste cosmético del dashboard + nivelación de paridad del CHANGELOG.** Cierra G-014 (el auto-pipeline ignoraba `mode: 'manual'`), G-012 (deriva de paridad del CHANGELOG — 6 *locales* iban 2 versiones por detrás) y la duplicación cosmética del glifo `✨ ✨` en el dashboard. G-003 (renombrado de `README.cn.md`) ya estaba cerrado de facto — el repositorio solo contiene `README.zh-CN.md`. G-005 (realineamiento del bloque de informe A-G → A-F) requiere un *commit* coordinado en el proyecto padre y queda diferido.

### 🛡️ G-014 — Cortocircuito de `mode: 'manual'` en el auto-pipeline

- **`fix(auto-pipeline): G-014 — honour mode:'manual' short-circuit`** ([`server/lib/routes/auto-pipeline.mjs:158-195`](server/lib/routes/auto-pipeline.mjs#L158-L195)) — antes de v1.25 el endpoint siempre llamaba a un LLM. Pasar `mode: 'manual'` (replicando `/api/evaluate` desde v1.10.2) era ignorado de forma silenciosa y la petición quedaba colgada de 1 a 3 minutos contra Anthropic. Ahora el manejador:
  - Acepta `mode` Y `evalMode` para retrocompatibilidad. Cualquiera de los dos con valor `'manual'` dispara el cortocircuito.
  - Emite las 5 etapas SSE con `status: 'done'` / `status: 'skipped'`. Sin *fetch*. Sin llamada al LLM. Sin los 0,05 $ por petición.
  - El *payload* `done` lleva `{ mode: 'manual', prompt: <buildEvaluationPrompt scaffold>, message }` — la SPA puede renderizarlo como la actual tarjeta de *prompt* manual de `/api/evaluate`.
- **Cierra un riesgo de DoS** en `HOST=0.0.0.0`: anteriormente, incluso con `llmRateLimit` limitando a 10 req/60 s/IP, 10 atacantes × 10 peticiones = 50 $/min en consumo de Anthropic. El cortocircuito actúa antes de que el decremento del limitador de tasa cuente como llamada real.
- **Pruebas** — [`tests/auto-pipeline-manual-mode.test.mjs`](tests/auto-pipeline-manual-mode.test.mjs): 3 tests confirman (1) que `mode: 'manual'` responde en menos de 2 s con las 5 claves de etapa, (2) que incluso con `ANTHROPIC_API_KEY` configurado el cortocircuito sigue activándose (el síntoma original), (3) que los llamadores antiguos con `evalMode: 'manual'` continúan funcionando.

### 📝 G-012 — Nivelación de paridad del CHANGELOG (6 *locales* × 2 versiones ausentes)

- **`docs(changelog): backfill v1.23.0, v1.24.0, v1.24.1, v1.25.0 in 6 lagging locales`** — antes de v1.25 solo EN tenía v1.23-v1.24; RU iba 1 versión por detrás y los otros 6 iban 2 versiones por detrás. v1.25 despliega agentes de traducción en paralelo (replicando el patrón de v1.23) para incorporar las cuatro entradas en `CHANGELOG.{es,pt-BR,ko-KR,ja,zh-CN,zh-TW}.md`. RU recibe v1.24.0 + v1.24.1 + v1.25.0 (ya tenía v1.23.0 del ciclo v1.23).
- **`feat(ci): scripts/check-changelog-parity.mjs gate`** — falla la *build* si la entrada más reciente de cualquier *locale* del CHANGELOG es más antigua que la canónica en EN. Conectado a `npm run test:ci`. La deriva preexistente de G-012 se habría detectado a sí misma en el momento mismo de cruzar el umbral de EN.

### ✨ Cosmético — deduplicación del doble glifo del dashboard

- **`fix(dashboard): dedup ✨ glyph in auto-pipeline button label`** ([`public/js/lib/i18n-dict.js:219`](public/js/lib/i18n-dict.js#L219)) — `dash.autoPipeline` llevaba un `✨` inicial en la cadena de cada *locale* Y `public/js/views/dashboard.js:58` anteponía otro `✨` en la vista. Resultado: el botón se renderizaba como `✨ ✨ Auto-pipeline …`. v1.25 retira el glifo inicial de la entrada DICT de cada *locale*; el prefijo de la vista pasa a ser la única fuente. La misma pasada de auditoría barrió el resto del *bundle* i18n — no se hallaron otros patrones de doble glifo.

### 🚫 Diferido a una versión futura

- **G-005 — Realineamiento del bloque de informe A-G → A-F por canónico career-ops.org/docs** — requiere un *commit* coordinado en el proyecto padre `santifer/career-ops` (reescribir `modes/oferta.md` para emitir A=Role, B=CV-match, C=Strategy, D=Comp, E=Personalization, F=STAR — eliminando C-Risks/G-Legitimacy como bloques separados). v1.25.0 entrega el lado web-ui listo para el nuevo esquema (`reports.js` acepta letras de bloque arbitrarias desde v1.13). Se rastrea para la próxima ventana de versión en que padre e hijo puedan aterrizar juntos.
- **G-003 — Renombrado de `README.cn.md` → `README.zh-CN.md`** — verificado durante la preparación de v1.25: el repositorio ya contiene `README.zh-CN.md` (no hay ningún `README.cn.md` huérfano bajo el *worktree*). El hallazgo de G-003 estaba obsoleto.

### 🧪 Pruebas

- **477 → 480** *unit* (+3 de PR-B `auto-pipeline-manual-mode.test.mjs`).
- 32/32 Playwright sin cambios.
- `npm run test:ci` ejecuta ahora `npm test` + `check-no-also-leftovers.mjs` + `check-changelog-parity.mjs`.

### Verificación

```bash
$ npm run test:ci
# 480 / 480
# ✓ no .also( leftovers in views/
# ✓ CHANGELOG parity: all 8 locales at v1.25.0

# G-014 — el modo manual responde en < 2 s incluso con ANTHROPIC_API_KEY configurado:
$ ANTHROPIC_API_KEY=sk-ant-test PORT=4317 npm start &
$ sleep 3
$ time curl -sS -X POST -H 'Content-Type: application/json' \
    -d '{"url":"https://job-boards.greenhouse.io/anthropic/jobs/x","mode":"manual"}' \
    http://127.0.0.1:4317/api/auto-pipeline | head -20
# real  0m0.1xx s  (antes 1-3 min)
# event: start … event: step (×5) … event: done {"mode":"manual","prompt":"…"}

# G-012 — cada CHANGELOG localizado incluye la entrada v1.25.0:
$ grep -c '^## \[1.25.0\]' CHANGELOG*.md
# 8 ficheros, cada uno → 1

# Cosmético — glifo del dashboard:
$ grep "dash.autoPipeline" public/js/lib/i18n-dict.js
# Ningún ✨ inicial en ningún valor de locale (la vista aporta el único glifo)
```

### Cambios incompatibles

Ninguno. `mode: 'manual'` es opcional; los llamadores antiguos con `evalMode: 'manual'` continúan funcionando sin cambios.

### Fuera de alcance (v1.26+)

| Ítem | Notas |
|---|---|
| G-005 — Realineamiento A-F del bloque de informe | Requiere un *commit* coordinado del padre (`santifer/career-ops` reescribe `modes/oferta.md`). |
| Ejecución en vivo de los sub-tests **visuales** del escenario QA 31 | Requieren un agente con navegador (Claude Cowork). Cubierto parcialmente por el *smoke* de Playwright. |
| Objetivo de 400 LOC en `i18n-dict.js` | *Fixture* de traducción — exento por política. Dividirlo añadiría peticiones HTTP sin un *bundler*. |

---

## [1.24.1] — 2026-05-14

**Parche urgente: caída de `#/config` en los 8 *locales* (G-015).**

### 🚑 *Hot-fix* crítico

- **`fix(config): G-015 — replace removed Element.prototype.also call in config.js`** ([`public/js/views/config.js:371`](public/js/views/config.js#L371)) — N-2 de v1.22.0 retiró el *monkey-patch* global `Element.prototype.also` y migró `cv.js` a un patrón de instrucciones libres, pero **se olvidó de `config.js`**. Resultado: `#/config` se caía en la primera invocación en cada *locale* con `c(...).also is not a function`. v1.24.1 aplica el mismo patrón de migración de `cv.js:188-201` — extraer el árbol a una `const root = c(...)`, ejecutar el bloque de activación por separado y luego `return root;`.

### 🛡️ Verja de CI

- **`feat(ci): scripts/check-no-also-leftovers.mjs sweep`** — recorre cada archivo bajo `public/js/views/` y falla la *build* ante cualquier llamada `.also(` (se permiten las referencias en comentarios). Conectado al nuevo *script* `npm run test:ci`. Una futura reversión de la eliminación del *monkey-patch* no podrá reintroducir la misma regresión en silencio.

### 🧪 Pruebas

- **`test: tests/config-view-syntax.test.mjs`** — tres guardas:
  - parsea `config.js` vía `node:vm.Script` (detecta regresiones a nivel de sintaxis sin necesidad de Playwright)
  - comprueba que no sobrevive ningún `.also(` fuera de comentarios
  - comprueba que están presentes los anclajes de migración `const root = c(...)` / `return root;`
- **474 → 477** *unit* (+3) + 32/32 Playwright sin cambios.

### Verificación

```bash
$ npm run test:ci
# 477 / 477
# ✓ no .also( leftovers in views/

# Smoke en navegador:
$ open http://127.0.0.1:4317/#/config
# → se renderiza con normalidad, sin tarjeta "is not a function". Lo mismo en cada locale.
```

### Fuera de alcance (diferido a v1.25)

- G-014, G-012, G-005, G-003 — ver la entrada v1.25.0 más arriba para el lote.

---

## [1.24.0] — 2026-05-14

**Renovación del *help-bundle* en profundidad de contenidos + ejecución en vivo del escenario QA 31 + CHANGELOG RU de cabo a rabo.** Cierra los dos ítems que la tabla "Fuera de alcance" de v1.23.0 difirió a v1.24: la renovación completa en profundidad de contenidos de los 8 *help bundles* desde las 5 URL canónicas de career-ops.org/docs (era solo cobertura de URL desde v1.11.x) y la ejecución en vivo del escenario QA 31 contra un servidor activo (era "requiere agente con navegador + credenciales LLM" — resultó que 6 de 6 sub-tests son alcanzables vía curl + grep; solo los sub-tests visuales necesitan navegador).

### 📖 Renovación en profundidad de contenidos del *help-bundle*

- **`docs(help): refresh en.md from 5 canonical career-ops.org/docs URLs`** ([`docs/help/en.md`](docs/help/en.md)) — antes de v1.24 el *bundle* EN tenía 1113 líneas y enumeraba las 5 URL canónicas en el *front-matter* pero no las desarrollaba en el cuerpo. v1.24 obtiene las 5 URL vía WebFetch y profundiza las secciones H2 correspondientes:
  - **About career-ops (front-matter)** — añadidos los principios (soberanía de datos, agnosticismo de IA, control humano), bloque "What career-ops is NOT", inventario de conceptos ampliado de 6 a 10 filas (añadidos Proof points, JD store, Interview-prep, Batch additions).
  - **§5 Portals** — añadido el *bootstrap* canónico `cp templates/portals.example.yml portals.yml`, aclarados los campos obligatorios frente a los opcionales por cada entrada `tracked_companies`.
  - **§7 Scan** — añadida la nota "no se consumen tokens de IA" para la Opción A, lista de órdenes de seguimiento (`apply` / `contacto` / `deep` / `tracker`).
  - **§14 Apply checklist** — dividida en modo SPA checklist frente a Manual-vs-Playwright-assisted frente al flujo CLI completo (los 8 pasos numerados canónicos desde `/career-ops apply <company>` hasta `Submitted.` con transición automática `Evaluated → Applied`); la subsección *batch evaluate* tiene ahora tabla de esquema TSV + las 4 banderas documentadas + `merge-tracker.mjs --dry-run`; la subsección *Playwright Setup* enumera órdenes de instalación, registro MCP, alternativa `.claude/settings.local.json`, nota *headless-by-default*.
- **Paridad de 16 secciones H2 preservada** (el test CI `help-ui.test.mjs::section-parity` exige exactamente 16 secciones H2 en los 8 *locales*).
- **Cada una de las 5 URL canónicas aparece ≥ 2 veces** en el *bundle* (lo impone el test CI `canonical-docs-coverage.test.mjs`). Recuento por URL tras v1.24: `what-is-career-ops` × 4, `scan-job-portals` × 5, `apply-for-a-job` × 3, `batch-evaluate-offers` × 5, `set-up-playwright` × 3.
- **`docs(help): translate the v1.24 deepening to 7 non-EN locales`** — 7 agentes de traducción en paralelo. Cada *locale* destino (es / pt-BR / ko-KR / ja / ru / zh-CN / zh-TW) recibe un *bundle* renovado que refleja la estructura EN sección por sección, preserva *verbatim* los bloques de código / URL / rutas de fichero / etiquetas de botón (📁 Upload CV / 🌐 Scan now / ▶ Evaluate / 📄 Generate PDF / 💾 Save) y las abreviaturas inglesas (CSP, SSRF, TOCTOU, WCAG, ATS, JD, SSE, REST, API), y traduce la profundización a un estilo técnico nativo de calidad publicable en el idioma destino.

### 🧪 Escenario QA 31 — ejecución en vivo (6/6 PASS)

- **`docs(qa): append last-verified live-execution log to qa/claude-cowork-browser-test-prompt.md`** — antes de v1.24 el escenario 31 estaba documentado pero nunca se había ejecutado contra un servidor real (diferido como "requiere agente con navegador + credenciales LLM"). v1.24 ejecutó los 6 sub-tests contra `http://127.0.0.1:4317`:

  | Sub | Descripción | Estado |
  |---|---|---|
  | 31.1 | Umbrales de puntuación en los *help bundles* | ✅ PASS (4.5 × 3, 4.0 × 9, 3.5 × 6 menciones en `docs/help/en.md`) |
  | 31.2 | Endpoints del flujo de *scan* | ✅ PASS (`/api/stream/scan-{en,ru}` + `/api/scan-ru/config` → 404; `/api/scan/regional/config` → 200) |
  | 31.3 | Checklist de `/api/apply-helper` | ✅ PASS (el cuerpo contiene `career-ops apply` + aviso `auto-submit`) |
  | 31.4 | Endpoint `/api/batch` | ✅ PASS (claves `[exists, runnerExists, raw, rows, additions]`) |
  | 31.5 | Disponibilidad de Playwright | ✅ PASS (`/api/health` reporta `Playwright (parent node_modules) ok: true, value: installed`) |
  | 31.6 | Cobertura de URL en *help-bundles* (5 URL × 8 *locales*) | ✅ PASS (**40 / 40 ✓**) |

  Los sub-tests exclusivamente visuales (requieren navegador) se marcan aparte en el *prompt* QA — siguen siendo ejecutables vía Claude Cowork o `npm run test:e2e:browser`.

### 🌐 CHANGELOG RU de cabo a rabo (seguimiento de M-9)

- **`docs(translate): CHANGELOG.ru.md retry agent — full body translation`** ([`CHANGELOG.ru.md`](CHANGELOG.ru.md)) — la versión v1.23.0 se publicó con el agente de reintento del CHANGELOG RU aún en curso (había caído con un error de *socket* y fue redespachado). v1.24 recoge la traducción completa de 1542 líneas del agente: cada entrada de v1.23.0 → v1.6.0 tiene un cuerpo en ruso de calidad publicable, sin más parches provisionales con cuerpo en EN. La disciplina estilística iguala la renovación de calidad del README en v1.22.0: "функциональность" / "возможности" / "поведение" reemplazan al torpe "функционал"; "через" / "с помощью" reemplazan "при помощи"; voz activa frente a pasiva; "эндпоинт", "лимит запросов", "состояние гонки", "санитайзинг" como términos canónicos; abreviaturas inglesas (TOCTOU, CSP, SSRF, WCAG, ATS, JD, SSE, REST, API) preservadas.

### 🧪 Pruebas

- **474 / 474** *unit* + 20 / 20 *smoke* E2E + 32 / 32 Playwright. Cero deltas en pruebas de comportamiento; cada aserción CI del *help-bundle* (16 secciones H2 × 8 *locales*, 5 URL × ≥ 2 menciones, suelo de contenido) sigue en verde.

### Verificación

```bash
$ npm test                            # 474 / 474

# Profundización del help-bundle:
$ wc -l docs/help/en.md
# ~1270 líneas (antes 1113 — profundizado, no inflado)

$ for url in what-is-career-ops scan-job-portals apply-for-a-job \
             batch-evaluate-offers set-up-playwright; do
    echo -n "$url: "
    grep -c "$url" docs/help/en.md
  done
# what-is-career-ops: 4
# scan-job-portals: 5
# apply-for-a-job: 3
# batch-evaluate-offers: 5
# set-up-playwright: 3

# Escenario 31.6 — 40/40 cobertura de URL:
$ for lang in en es pt-BR ko ja ru zh-CN zh-TW; do
    echo -n "$lang: "
    for url in what-is-career-ops scan-job-portals apply-for-a-job \
               batch-evaluate-offers set-up-playwright; do
      curl -sS "http://127.0.0.1:4317/api/help/$lang" \
        | python3 -c "import sys,json; print(json.load(sys.stdin).get('markdown',''))" \
        | grep -q "$url" && echo -n "✓ " || echo -n "✗ "
    done
    echo
  done
```

### Cambios incompatibles

Ninguno.

### Fuera de alcance (v1.25+)

| Ítem | Notas |
|---|---|
| Ejecución en vivo de los sub-tests **visuales** del escenario 31 | Requieren un agente con navegador (Claude Cowork o `npm run test:e2e:browser`). Fuera de alcance para la ejecución solo con curl; cubierto por el *smoke* de Playwright existente. |
| Traducción del cuerpo del CHANGELOG RU **de las entradas más antiguas** (v1.5.x y anteriores) | El agente de reintento solo cubrió desde v1.6.0 en adelante. Las entradas pre-v1.6 (`v1.5.x`, etc.) — si alguna vez existieron — permanecen como contenido preexistente. |
| Regresión visual sobre capturas del dashboard tras futuros cambios de la SPA | `scripts/capture-dashboard-screenshots.mjs` regenera los PNG por *locale*; actualmente no hay *diff* automatizado. |

---

## [1.23.0] — 2026-05-14

**División de i18n + arreglo CI del *banner* de conexión + capturas del dashboard localizadas + cada parche provisional del *backlog* cerrado.** Entrega los tres ítems que la tabla "Fuera de alcance" de v1.22.0 marcó para v1.23 (cuerpos del CHANGELOG por *locale* M-9, división LOC de `i18n.js` N-1, auditoría de contenido del *help-bundle*) más un parche urgente para el test *smoke* E2E que dejó en rojo el CI de la rama principal tras v1.22.0.

### 🚑 *Hot-fix* de CI — recuperación del *banner* de conexión

- **`fix(client): reset health-poll cadence + visibilitychange eager re-check`** ([`public/js/api.js:21-91`](public/js/api.js#L21-L91)) — el *backoff* exponencial M-6 de v1.22.0 era correcto (3 s → 6 s → 12 s → tope de 15 s, frente al tope original de 60 s) pero el `setTimeout` en curso quedaba anclado al *delay* fijado previamente. Un servidor caído en t=0,1 con la primera *ping* en t=3 fallaba, duplicaba el *delay* a 6 y la siguiente sonda de recuperación no se disparaba hasta t=9. El *smoke* E2E "Flujo 2a: el *banner* de conexión aparece al caer el servidor y se oculta al recuperarse" esperaba solo 4 s y se ponía en rojo en `main`.

    v1.23.0 remodela el bucle de *polling*:

    - Se rastrea `_healthHandle` para que `setConnectionState(lost=true)` pueda hacer `clearTimeout` y reprogramar con `_HEALTH_MIN`. La primera sonda de recuperación se dispara ahora dentro de los 3 s desde la caída, independientemente del *delay* que estuviera encolado.
    - `_HEALTH_MAX` rebajado de 60 s a 15 s. Una pestaña en segundo plano contra un servidor caído sigue recuperándose dentro de un ciclo de *polling* cuando el usuario vuelve; el ahorro de ancho de banda se mantiene sustancial.
    - `document.addEventListener('visibilitychange')` revuelve a sondear ansiosamente cuando la pestaña recupera el foco y `connectionLost === true` — un Cmd-Tab de vuelta no espera al siguiente *tick* del *backoff*.

### 🧹 N-1 — División de `i18n.js` (por encima del objetivo de 400 LOC)

- **`refactor(client): split DICT into i18n-dict.js (data) + i18n.js (logic)`** — antes de v1.23 `public/js/lib/i18n.js` tenía 639 LOC. El grueso (líneas 23-586) era la tabla de traducción `DICT` — datos estructurados puros. v1.23.0 extrae eso a [`public/js/lib/i18n-dict.js`](public/js/lib/i18n-dict.js) (578 LOC, exento de la regla de LOC según CLAUDE.md "Exempt from these limits: generated files, migrations, test fixtures, lock files, vendored code" — las tablas de traducción califican como *fixtures*), dejando [`public/js/lib/i18n.js`](public/js/lib/i18n.js) en 86 LOC de pura lógica de módulo (muy por debajo del objetivo de 400 LOC).
- **Contrato del cargador:** `i18n-dict.js` rellena `window.__I18N_DICT = { … }`, y luego `i18n.js` lo lee dentro de la IIFE existente. [`public/index.html`](public/index.html) los carga en orden — `i18n-dict.js` antes que `i18n.js` — de modo que la IIFE ve un DICT completamente poblado en el momento de su construcción. *Fallback* de DICT ausente: cada llamada a `t()` devuelve su *fallback* en línea o la clave desnuda, lo que aflora una mala configuración de forma ruidosa sin tumbar la SPA.
- **Cableado de pruebas actualizado:** [`tests/i18n-coverage.test.mjs`](tests/i18n-coverage.test.mjs), [`tests/help-ui.test.mjs`](tests/help-ui.test.mjs), [`tests/canonical-docs-coverage.test.mjs`](tests/canonical-docs-coverage.test.mjs) ejecutan ahora ambos archivos a través del contexto VM de prueba (o concatenan su fuente para el barrido regex), preservando cada aserción existente.

### 🌐 M-9 — Traducciones del cuerpo del CHANGELOG por *locale*

- **`docs(translate): 7 non-EN CHANGELOG files end-to-end`** — antes de v1.23 `CHANGELOG.{es,pt-BR,ko-KR,ja,ru,zh-CN,zh-TW}.md` llevaban notas provisionales con cuerpo en EN para cada entrada desde v1.13.0 en adelante, con un pie remitiendo al lector al canónico EN. v1.23.0 despliega 7 agentes de traducción en paralelo — uno por *locale* — que reescriben cada cuerpo a un estilo técnico de calidad publicable en el idioma destino. Notas provisionales retiradas. Bloques de código, rutas de fichero, URL, cadenas con estilo de *commit-message* (`fix(security): B-1 — …`), variables de entorno y etiquetas de enlace preservadas *verbatim* en todos los *locales*.

### 🖼️ Capturas del dashboard localizadas en cada README

- **`docs(readme): wire each locale README at its locale-specific PNG`** — antes de v1.23 solo `README.pt-BR.md` referenciaba `dashboard-pt-BR.png`; los otros 6 README no ingleses seguían apuntando a `dashboard-en.png`. Las capturas (ya tomadas en el ciclo de v1.22.0 por [`scripts/capture-dashboard-screenshots.mjs`](scripts/capture-dashboard-screenshots.mjs)) estaban presentes en `images/` pero sin uso. v1.23.0 actualiza la línea 14 de cada `README.{es,ja,ko-KR,ru,zh-CN,zh-TW}.md` a su propio `dashboard-<locale>.png`.

### 🧪 Pruebas

- Los mismos 474 / 474 *unit* + 32 / 32 Playwright que v1.22.0. **El *smoke* E2E pasa ahora a 20 / 20** (era 19 / 1 fallo en `main` tras v1.22.0 por la regresión de recuperación del *banner*; la reprogramación de v1.23.0 lo cierra).
- Tres pruebas existentes recableadas para acomodar la división de i18n. Cero archivos de prueba nuevos; cero aserciones eliminadas.

### Verificación

```bash
$ npm test
# 474 / 474

$ npm run test:e2e
# passed: 20    failed: 0    (era 19/1 en main v1.22.0)

$ wc -l public/js/lib/i18n.js public/js/lib/i18n-dict.js
#       86 public/js/lib/i18n.js          ← lógica, bajo el objetivo
#      578 public/js/lib/i18n-dict.js     ← fixture de datos, exento

$ grep -h 'dashboard-' README*.md | sed -E 's/.*(dashboard-[^)]+).*/\1/' | sort -u
# dashboard-en.png    (solo README.md)
# dashboard-es.png    dashboard-ja.png
# dashboard-ko-KR.png dashboard-pt-BR.png
# dashboard-ru.png    dashboard-zh-CN.png  dashboard-zh-TW.png

# Cordura de la traducción del CHANGELOG: cada archivo de locale > 200 líneas de contenido nativo
$ wc -l CHANGELOG.{es,pt-BR,ko-KR,ja,ru,zh-CN,zh-TW}.md | grep -v total
```

### Cambios incompatibles

Ninguno. `public/index.html` carga ahora dos *scripts* donde antes cargaba uno — quien sirva la SPA desde una CDN debe incorporar `i18n-dict.js`; el orden de carga del *script* lo impone el orden de las etiquetas `<script src>` en `index.html`. El *fallback* en tiempo de ejecución (DICT vacío → `t()` devuelve el *fallback* EN en línea) previene caídas duras cuando el archivo nuevo falta.

### Fuera de alcance (v1.24+)

| Ítem | Notas |
|---|---|
| Renovación en profundidad del CONTENIDO del *help-bundle* desde career-ops.org/docs (frente a cobertura de URL) | Las 5 URL canónicas ya aparecen en cada *help-bundle* localizado desde v1.11.x y el escenario 31.6 del *prompt* QA verifica la cobertura. La renovación en profundidad del cuerpo del contenido es candidata a v1.24+. |
| Ejecución en vivo del escenario QA 31 contra un servidor activo | Requiere agente con navegador + credenciales LLM en vivo. Candidato a v1.24. |
| Barrido por componente del *touch-target* en los nuevos párrafos *hint* de la página de modos | M-1 de v1.22.0 añadió elementos `<p class="field-hint">` que aún no se han verificado contra la altura mínima WCAG 2.5.5 en los 8 *locales*. |

---

## [1.22.0] — 2026-05-14

**Limpieza del backlog M/L/N + alineación documental + pase de calidad en traducciones.** Todo el tramo medio-e-inferior de `v1.20.1-BACKLOG.md` se entrega en una sola versión: nueve ítems M, cinco ítems L, dos *nits*. Se suma una auditoría de alineación contra las cinco guías canónicas de [career-ops.org/docs](https://career-ops.org/docs), una actualización de los *system prompts* bajo `.claude/` y `.github/`, y un repaso de calidad de los README en los 7 *locales* no ingleses.

### 🛡️ Endurecimiento de seguridad (defensa en profundidad)

- **`fix(security): M-4 — stripDangerousMarkdown consciente de entidades`** ([`server/lib/security.mjs`](server/lib/security.mjs)) — la regex previa a v1.22 coincidía con `<script>`, `javascript:`, `on*=` como subcadenas literales. `&lt;script&gt;`, `java&#115;cript:` y `<img src="data:image/svg+xml,<svg onload=…>">` se colaban sin filtro. El saneamiento ahora decodifica entidades `&lt;`, `&gt;`, `&amp;`, `&quot;`, numéricas (`&#NN;`) y hexadecimales (`&#xHH;`) **antes** de ejecutar la regex de saneamiento. Validado por 11 pruebas en [`tests/cv-xss-bypasses.test.mjs`](tests/cv-xss-bypasses.test.mjs). La defensa real sigue siendo la canalización *escape-first* `UI.md` del lado cliente; esto endurece el fichero en reposo.

- **`fix(security): L-2 — bash --noprofile --norc en el ejecutor de lotes`** ([`server/lib/routes/batch.mjs:108`](server/lib/routes/batch.mjs#L108)) — `spawn('bash', [PATHS.batchRunner, ...])` heredaba el `~/.bashrc` del usuario. Un fichero rc hostil podía influir en la ejecución. Ahora `spawn('bash', ['--noprofile', '--norc', PATHS.batchRunner, ...])`.

### 🔒 Resiliencia

- **`fix(client): M-6 — *backoff* exponencial en el ping de salud`** ([`public/js/api.js:22-48`](public/js/api.js#L22-L48)) — el *poller* del estado desconectado lanzaba 28 800 *fetches* contra un servidor caído durante la noche. Ahora 3 s → 6 s → 12 s → 24 s → 60 s, con reinicio a 3 s en el primer 2xx de recuperación. La configuración es una cadena de `setTimeout` (no un `setInterval`), de modo que cada paso adopta el nuevo retardo.

- **`fix(client): M-5 — protección frente a localStorage del modo privado de Safari`** ([`public/js/lib/i18n.js:572-583`](public/js/lib/i18n.js#L572-L583)) — Safari en modo privado lanza `SecurityError` en cada `localStorage.getItem/setItem`. La IIFE de carga rompía el módulo i18n completo y dejaba el SPA mostrando claves en bruto. Se envolvieron ambas llamadas en try/catch con respaldo a `detect()` por el idioma del navegador.

- **`fix(server): M-2 — tope de tamaño en *fetches* salientes de vista previa (prueba + verificación)`** — el `safeGet` introducido en v1.21.0 ya transmitía por *chunks* y cortaba en `opts.maxBytes`. v1.22 añade una prueba explícita de regresión en [`tests/ssrf-redirect-rebind.test.mjs`](tests/ssrf-redirect-rebind.test.mjs) para fijar el contrato: 100 KB de origen + 4 KB de tope → respuesta ≤ 4 KB.

- **`fix(client): L-5 — limpiar setTimeout al cambiar de hash en scan.js`** ([`public/js/views/scan.js:6-22, :113-120`](public/js/views/scan.js#L6-L22)) — el temporizador de `refreshResults()` a los 300 ms tras *done* tenía fuga si el usuario salía de `#/scan` en esa ventana. El *handle* ahora se captura y se cancela en `__cancelActiveScanPoll`.

- **`fix(client): L-4 — combinador de líneas `data:` multilínea en SSE`** ([`public/js/lib/auto-pipeline.js:158-176`](public/js/lib/auto-pipeline.js#L158-L176)) — el *parser* SSE usaba `match()` (una sola línea). Según la especificación, un evento puede arrastrar varias líneas `data:` que el consumidor une con `\n`. El servidor envía hoy JSON en línea única, así que el código antiguo funcionaba — pero era frágil ante cualquier carga útil multilínea futura.

### ♿ Accesibilidad

- **`feat(a11y): M-3 — WCAG 1.4.1 pistas redundantes en píldoras de puntuación y banner de conexión`** ([`public/css/app.css:602-625, :812-822`](public/css/app.css#L602-L625)) — `score-high` / `score-mid` / `score-low` transmitían el estado solo por tono (rojo/ámbar/verde). Quien no percibe el tono se quedaba sin recurso. Cada nivel recibe ahora un glifo redundante vía `::before` (✓ / ◐ / ○). El banner de conexión incorpora un glifo `⚠` en el estado *offline*. Los puntos de renderizado no se tocan — endurecimiento puramente CSS.

- **`feat(a11y): M-1 — párrafos de pista en línea para cada campo de mode-page`** ([`public/js/views/mode-page.js`](public/js/views/mode-page.js), [`public/js/lib/i18n.js`](public/js/lib/i18n.js)) — v1.20.0 cableó `htmlFor → id` en cada campo de *mode-page* pero no arrastró el texto de pista en línea; sólo los recorridos del README describían la intención del campo. v1.22.0 incorpora 19 claves i18n de pista × 8 *locales* = **152 traducciones nuevas** y el constructor `field()` renderiza ahora un `<p id="…-hint">` con su cableado `aria-describedby` por campo. Los usuarios de lector de pantalla oyen la pista al enfocar el campo.

- **`fix(a11y): M-7 — protección contra null en el alias htmlFor de UI.el()`** ([`public/js/api.js:194-198`](public/js/api.js#L194-L198)) — `htmlFor: null` producía un literal `for="null"`. Espejo en una línea de la guarda `v != null && v !== false` de la rama de respaldo.

### 🧹 Calidad / portabilidad

- **`fix(server): L-1 — radix en parseInt en health.mjs + bin/start.sh + bin/setup.sh`** — `parseInt(process.versions.node)` sin radix dispara un aviso del *linter* y es frágil si Node llegara a publicar versiones hexadecimales. Se añadió `10` en todas partes.

- **`fix(server): L-3 — comprobación de punto de entrada segura en Windows`** ([`server/index.mjs:159-163`](server/index.mjs#L159-L163)) — `import.meta.url === \`file://${process.argv[1]}\`` maneja mal letras de unidad y barras invertidas en Windows. Sustituido por `fileURLToPath(import.meta.url) === path.resolve(process.argv[1])`.

- **`refactor(client): N-2 — eliminar el parche de Element.prototype.also`** ([`public/js/views/cv.js:188-201`](public/js/views/cv.js#L188-L201)) — contaminación global del prototipo DOM. Sustituido por una variable local con la raíz del árbol.

- **`test(canary): M-8 — prueba de regresión 404 para /api/scan-ru/config retirado`** ([`tests/scan-consolidated.test.mjs`](tests/scan-consolidated.test.mjs)) — v1.20.0 retiró el alias pero no dejó canario. Añadido en tres líneas como espejo de las pruebas de retirada de v1.18.

### 📚 Documentación + system prompts

- **`docs(architecture): refrescar OVERVIEW + DATA-FLOWS para la superficie de v1.21+`** — añadidos `safe-fetch.mjs` (GET con DNS fijado), `file-lock.mjs` (mutex por ruta), `rate-limit.mjs` (estrangulamiento del LLM) y `sanitizePathName` a OVERVIEW.md. DATA-FLOWS.md gana dos secciones nuevas: "*Outbound URL fetches (DNS-rebind-safe)*" y "*LLM endpoint rate-limiting*".

- **`docs(readme): refresco de la sección sobre el sobre de seguridad`** — la sección "Security notes" del README.md documenta ahora cada *helper* del sobre de seguridad de v1.21+ (sanitizePathName, safeGet, withFileLock, llmRateLimit, stripDangerousMarkdown consciente de entidades).

- **`docs(qa): escenario 31 — alineación con career-ops.org/docs`** ([`qa/claude-cowork-browser-test-prompt.md`](qa/claude-cowork-browser-test-prompt.md)) — seis nuevas subpruebas (31.1–31.6) que verifican que la UI coincide con el comportamiento descrito en las cinco guías canónicas de career-ops.org/docs: umbrales de puntuación, flujo de *scan* (un botón), flujo de aplicación (lista, no autoenvío), flujo de lotes (editor TSV), arranque de Playwright (fallo elegante) y cobertura del *help bundle* (5 URLs × 8 *locales*).

- **`docs(translate): refresco de calidad del README × 7 *locales* no ingleses`** — cada README no inglés reescrito a un estilo técnico de calidad editorial en su lengua nativa. Reemplazados los calcos torpes habituales; añadidas las menciones al sobre de seguridad v1.21/v1.22; *badges* de versión y de pruebas actualizados.

- **`docs(system): .claude/PROJECT-CONTEXT.md + .github/copilot-instructions.md`** — orientación en un único fichero para los agentes que se incorporan a una sesión. Resume CLAUDE.md, nombra los *helpers* de v1.21+ y enumera los tropiezos habituales.

- **`docs(bin): actualizar comentarios de start.sh / setup.sh / run_all.sh`** — "dos dependencias" → "tres dependencias" (express + js-yaml + multer); "298 tests" → "474+ tests"; radix de `parseInt` añadido.

### 🧪 Tests

- **461 → 474 *unit*** (+13) + 32/32 Playwright sin cambios.
- Ficheros nuevos: `cv-xss-bypasses.test.mjs` (M-4, 11 pruebas).
- Ampliados: `ssrf-redirect-rebind.test.mjs` (+1 para el tope de cuerpo M-2), `scan-consolidated.test.mjs` (+1 para el canario M-8 del alias).
- Cero *deltas* de comportamiento en suites existentes — cada *fix* es aditivo o queda cubierto por un canario nuevo.

### Verificación

```bash
npm test                          # 474 / 474
npm run test:e2e:browser          # 32 / 32

# Saneamiento XSS con entidades:
node -e "import('./server/lib/security.mjs').then(({stripDangerousMarkdown}) => console.log(stripDangerousMarkdown('&lt;script&gt;alert(1)&lt;/script&gt;')))"
# → '' (ningún <script> sobrevive)

# Backoff del health-ping (abre devtools, mata el servidor, observa el panel de red):
#   3 s → 6 s → 12 s → 24 s → 60 s, reinicio en el primer ping exitoso

# Glifo de la píldora de puntuación (abre #/reports en tema claro y oscuro):
#   .score-high muestra ✓ + puntuación numérica
#   .score-mid  muestra ◐ + puntuación numérica
#   .score-low  muestra ○ + puntuación numérica

# Pistas en mode-page (#/contacto, etc):
#   <input aria-describedby="mode-contacto-recipient-hint">  ← apunta a <p id="…">

# Alias retirado:
curl -sS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:4317/api/scan-ru/config
# → 404
```

### Cambios incompatibles

Ninguno. Cada *fix* es aditivo o preserva los contratos de los *endpoints* existentes.

### Fuera de alcance (v1.23+)

| Ítem | Notas |
|---|---|
| M-9 — traducción de los cuerpos del CHANGELOG por *locale* | Todas las entradas v1.13+ de `CHANGELOG.{es,pt-BR,ko-KR,ja,ru,zh-CN,zh-TW}.md` eran provisionales con cuerpo inglés. Candidato a traducción masiva cuando se ralentice la cadencia de versiones. |
| N-1 — `public/js/lib/i18n.js` por encima del objetivo de 400 LOC | Dividir por *locale* incrementa el coste HTTP sin un empaquetador. Se aplaza hasta que se decida el paso de *build*. |
| Refresco del contenido del *help bundle* desde career-ops.org/docs | Las cinco URLs canónicas ya aparecen en el *help bundle* de cada *locale* (desde v1.11.x). El escenario 31.6 del *prompt* QA verifica la cobertura. Refresco de profundidad es candidato a v1.23. |

---

## [1.21.0] — 2026-05-14

**Pulido de seguridad + concurrencia + accesibilidad procedente de dos pases independientes de revisión de código.** Siete hallazgos del documento [`docs/sdd/specs/V1.20.1-BACKLOG.md`](docs/sdd/specs/V1.20.1-BACKLOG.md) se entregan en una sola versión: un bloqueante (TOCTOU de DNS-rebind), seis errores de severidad alta (dispersión del saneamiento de *path traversal*, hueco de *rate-limit* en despliegues LAN, condición de carrera de escritura, agujero de cobertura i18n, `aria-describedby` huérfano, asociaciones de etiqueta ausentes). 34 pruebas nuevas; la línea base sube de 427 → 461 *unit* + 32/32 Playwright. Cada *fix* aterriza tras una prueba de regresión con nombre.

### 🛡️ Seguridad

- **`fix(security): B-1 — cerrar el TOCTOU de DNS-rebind con safe-fetch.mjs`** ([`server/lib/safe-fetch.mjs`](server/lib/safe-fetch.mjs)) — el patrón previo hacía un `dnsLookup` explícito para validar y luego dejaba que `fetch()` resolviera por su cuenta. Un atacante de *DNS rebind* con TTL=0 podía devolver una IP pública en la búsqueda 1 y `127.0.0.1` / `169.254.169.254` / una dirección LAN en la búsqueda 2, sorteando `isPrivateOrLoopbackHost`. El nuevo `safeGet` resuelve UNA vez, fija la conexión TCP a esa IP exacta vía node:http(s), y configura SNI/Host para que la validación del certificado siga apuntando al *hostname* original. Lo usan `/api/pipeline/preview` y `/api/auto-pipeline`. Fallo CERRADO ante un error de búsqueda (invierte el anterior `try { … } catch { /* fall through */ }`). Validado por 8 pruebas nuevas en [`tests/ssrf-redirect-rebind.test.mjs`](tests/ssrf-redirect-rebind.test.mjs).

- **`fix(security): H-4 — consolidar sanitizePathName a través de 10 rutas`** ([`server/lib/security.mjs`](server/lib/security.mjs)) — la regex `replace(/[^\w\-.]/g, '')` estaba duplicada a lo largo de `jds.mjs`, `content.mjs`, `reports.mjs`, `llm.mjs`, `runners.mjs` y conservaba los caracteres `.`, de modo que `..pdf`, `....md` y los nombres con punto inicial sobrevivían. Sólo `reports.mjs::sanitizeSlug` lo hacía bien. v1.21.0 eleva la versión correcta (`sanitizePathName`) a `security.mjs`, elimina 10 copias rotas y rechaza con 400 los resultados vacíos. Validado por 12 pruebas en [`tests/path-traversal.test.mjs`](tests/path-traversal.test.mjs).

- **`fix(security): H-5 — limitar la tasa en los *endpoints* LLM con bind público`** ([`server/lib/rate-limit.mjs`](server/lib/rate-limit.mjs)) — `/api/evaluate`, `/api/deep`, `/api/mode/:slug`, `/api/auto-pipeline` no tenían antes un *throttle* por IP. Los usuarios *loopback* no se ven afectados; los despliegues expuestos a LAN (`HOST=0.0.0.0`) reciben 10 req/min/IP con cabeceras `Retry-After` y `X-RateLimit-*` al rebosar. Configurable mediante `LLM_RATE_LIMIT="N/Ws"`. Defensa interina barata antes de la puerta de autenticación P-12 de v2.0. Validado por 6 pruebas en [`tests/rate-limit.test.mjs`](tests/rate-limit.test.mjs).

### 🔒 Concurrencia

- **`fix(data): H-6 — mutex por fichero en applications.md / pipeline.md`** ([`server/lib/file-lock.mjs`](server/lib/file-lock.mjs)) — un `POST /api/tracker` concurrente (o el *auto-pipeline* compitiendo contra un alta manual) leía `num=42` por ambos lados, escribía `num=43` por ambos lados y descartaba en silencio la fila más antigua. `withFileLock(path, fn)` serializa el ciclo leer-modificar-escribir por ruta; las rutas independientes siguen ejecutándose en paralelo. Cableado en `tracker.mjs`, `pipeline.mjs` (POST + DELETE) y en el paso *tracker* de `auto-pipeline.mjs`. Validado por 5 pruebas en [`tests/concurrent-tracker-write.test.mjs`](tests/concurrent-tracker-write.test.mjs), incluida una de integración con 20 POSTs concurrentes que comprueba que las filas 001..020 aterrizan en orden.

### ♿ Accesibilidad

- **`fix(a11y): H-1 — id="batch-tsv-hint" en el párrafo de pista de batch.js`** ([`public/js/views/batch.js`](public/js/views/batch.js)) — v1.20.0 añadió `aria-describedby="batch-tsv-hint"` al *textarea* TSV pero nunca dotó al `<p>` de pista de un `id` coincidente. Los lectores de pantalla no tenían nada que vocalizar. Corregido.

- **`fix(a11y): H-2 — htmlFor en las etiquetas batch-parallel / batch-min-score`** ([`public/js/views/batch.js`](public/js/views/batch.js)) — cuatro *inputs* de v1.20.0 recibieron *ids* nuevos pero sus etiquetas no estaban asociadas programáticamente. WCAG 3.3.2 queda ahora satisfecho.

- Nuevo canario de análisis estático en [`tests/a11y-form-wires.test.mjs`](tests/a11y-form-wires.test.mjs) — recorre cada fichero de vista y comprueba que cada IDREF de `aria-describedby` / `htmlFor` apunta a un `id:` hermano. Detecta regresiones tipo-errata en tiempo de CI.

### 🌐 i18n

- **`fix(i18n): H-3 — 13 claves de v1.20.0 caían en silencio al inglés en 7 *locales*`** ([`public/js/lib/i18n.js`](public/js/lib/i18n.js)) — `pipe.filter`, `pipe.count`, `pipe.preview*`, `pipe.openTab`, `pipe.evaluateAll*`, `eval.jdHint`, `batch.parallelAria`, `batch.minScoreAria`, además de `common.delete`, `config.group{Core,Runtime,Regional}`, `config.profileEmpty`, `config.viewProfile`, `scan.atsBadge`, `scan.regionalBadge` se referenciaban con `t('key', 'EN fallback')` pero nunca se añadieron a DICT. Los usuarios de lector de pantalla en ruso, japonés y chino oían `aria-label` en inglés — anulando directamente la conquista WCAG 3.3.2 que reclamaba v1.20.0. v1.21.0 añade las 19 claves × 8 *locales* (≈ 150 traducciones nuevas) y extiende [`tests/i18n-coverage.test.mjs`](tests/i18n-coverage.test.mjs) con un pase de análisis estático que escanea cada llamada `t('key', …)` en `public/js/**/*.js` y comprueba que cada clave existe en DICT. La deriva futura queda detectada en tiempo de CI.

### 🧪 Tests

- **427 → 461 *unit*** (+34) + 32/32 Playwright sin cambios.
- Ficheros nuevos: `ssrf-redirect-rebind`, `path-traversal`, `concurrent-tracker-write`, `rate-limit`, `a11y-form-wires`.
- `pipeline-preview.test.mjs` recableado desde el *mock* `globalThis.fetch` al nuevo punto de inyección `_setTransport` de `safe-fetch.mjs` — la ruta SSRF ya no pasa por *fetch*, así que el *mock* viejo era sorteado en silencio.

### Verificación

```bash
npm test                              # 461 / 461
npm run test:e2e:browser              # 32 / 32
node --test tests/ssrf-redirect-rebind.test.mjs tests/path-traversal.test.mjs \
  tests/concurrent-tracker-write.test.mjs tests/rate-limit.test.mjs \
  tests/a11y-form-wires.test.mjs      # 34 pruebas nuevas, todas verdes

# Path-traversal: cada :name al estilo traversal devuelve 400 / 404
curl -sS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:4317/api/jds/..pdf
# → 400

# Rate-limit con bind público:
HOST=0.0.0.0 LLM_RATE_LIMIT=3/60s npm start &
for i in 1 2 3 4; do
  curl -sS -o /dev/null -w '%{http_code} ' -X POST -H 'Content-Type: application/json' \
    -d '{"jd":"…"}' http://0.0.0.0:4317/api/evaluate
done
# → 200 200 200 429

# Escrituras concurrentes al tracker: 20 POSTs paralelos, 20 filas aterrizan:
node tests/concurrent-tracker-write.test.mjs
# 20 filas secuenciales 001..020

# Cordura del cableado aria:
grep -r 'aria-describedby' public/js/views/ | wc -l
# todas las búsquedas `id:` correspondientes resuelven (canario a11y-form-wires.test.mjs)
```

### Fuera de alcance (v1.22+)

| Ítem | Notas |
|---|---|
| Tope por *streaming* del cuerpo en `pipeline-preview` (M-2) | `await upstream.text()` lee el cuerpo entero antes del corte a 8 KB; un *stream* malicioso de 1 GB podría agotar la memoria. Lectura por *stream* con contador de bytes y *abort*. |
| WCAG 1.4.1 — estado sólo-color en `.connection-banner` y píldoras de puntuación (M-3) | El tono por sí solo señala el estado; añadir prefijo de icono (✓ / ◐ / ○) o sufijo de texto. |
| Sorteos de `stripDangerousMarkdown` vía entidades HTML (M-4) | `&lt;script&gt;`, `java&#115;cript:`, `<img src="data:image/svg+xml,<svg onload=…>">` sobreviven a la regex. La defensa en profundidad vía `UI.md` aguanta; documentar y fijar los sorteos en una pasada de pruebas. |
| Acceso a `localStorage` en modo privado de Safari sin try/catch (M-5) | `i18n.js:544/571` lanza → el SPA renderiza claves en bruto. Envolver en try/catch con `'en'` por defecto. |
| `setInterval(checkHealth, 3000)` *poll* sin *backoff* (M-6) | Exponencial 3s → 6s → 12s → tope 60s. |
| Falta de guarda para *null* en el alias `htmlFor` (M-7) | Defensa de una línea `if (v != null && v !== false)`. |
| Canario 404 para `/api/scan-ru/config` retirado (M-8) | Prueba de tres líneas siguiendo el precedente de v1.18. |
| Traducciones del cuerpo del CHANGELOG por *locale* (M-9) | Candidato a traducción masiva cuando se ralentice la cadencia de versiones. |
| Párrafos de pista en línea para cada campo de *mode-page* (M-1) | ~168 claves i18n × 8 *locales*; reservado como pulido. |
| Pequeñeces L-1 a L-5 | Radix de parseInt, bash --noprofile, fileURLToPath seguro en Windows, SSE multilínea, limpieza del temporizador de scan.js. |

---

## [1.20.0] — 2026-05-13

**Pulido de accesibilidad por componente + paridad de README no inglés + retirada del alias `/api/scan-ru/config`.** Cierra los cuatro ítems que la tabla "Fuera de alcance" de v1.19.0 marcó para v1.20.

### ♿ WCAG 2.5.5 / 2.5.8 — auditoría de objetivo táctil por componente

- **`a11y(touch-target): chip min-height 28 px + 8 px de gap (excepción 2.5.8 spaced-target)`** — `.chip` era 24 × ~50 px (la vertical caía a 24, por debajo del piso 24 px de 2.5.5 para controles agrupados); la excepción *spaced-target* de 2.5.8 exige o bien ≥ 24 × 24 px, o bien 24 px de separación. Se elevó `.chip` a `min-height: 28px; padding: 6px 12px;` y la fila contenedora `.chip-row` a `gap: 8px;` para que ambas condiciones se cumplan.
- **`a11y(touch-target): sidebar nav-item min-height 44 px`** — `.nav-item` sólo añadía `10px 14px` de relleno, con altura calculada ~36 px en la mayoría de *viewports*. Ahora `padding: 12px 14px; min-height: 44px; box-sizing: border-box;`. Coincide con el piso de `.btn`.
- **`a11y(touch-target): tab-btn min-height 44 px`** — mismo tratamiento para *Sortable Headers* / pestañas de categoría en Reports, Tracker y resultados de Scan.

### ♿ WCAG 1.3.1 / 3.3.2 — `aria-describedby` en pistas en línea

Cada control de formulario del SPA dispone ahora de un `id` estable, su `<label>` lo apunta vía `htmlFor`, y todo párrafo de pista en línea se asocia mediante `aria-describedby`. Cinco ficheros de vista han sido recableados:

- **`a11y(forms): config.js`** — `id` por clave + asociación de pista (`cfg-<key>` / `cfg-<key>-hint`).
- **`a11y(forms): evaluate.js`** — *textarea* `eval-jd` + párrafo `eval-jd-hint` que documenta el mínimo de 50 caracteres tras el saneamiento.
- **`a11y(forms): batch.js`** — `batch-tsv` / `batch-tsv-hint`, más `aria-label` en `batch-parallel`, `batch-min-score`, `batch-dry-run`, `batch-retry`.
- **`a11y(forms): pipeline.js`** — `pipe-filter` + `pipe-new-url` / `pipe-new-url-hint`.
- **`a11y(forms): mode-page.js`** — cada campo a lo largo de los 7 *modes* genéricos (`project`, `training`, `followup`, `batch-prompt`, `contacto`, `interview-prep`, `patterns`) obtiene *ids* `mode-<slug>-<name>` y etiquetas con `htmlFor`.

`UI.el()` aprende un alias `htmlFor` al estilo React para que el código de vista permanezca declarativo — establece el atributo subyacente `for` (que está reservado en JS como nombre de propiedad).

### 🌍 Paridad de README no inglés

- **`docs(readme): traducir 7 locales a la paridad de 585 líneas con el maestro EN`** — `README.{es,pt-BR,ko-KR,ja,ru,zh-CN,zh-TW}.md` ocupaban entre 306 y 316 líneas (cubrían titulares pero saltaban los recorridos *marketing* y la mayor parte de la referencia de API). Los siete reflejan ahora la estructura EN extremo a extremo: About → instalación de un comando → Why? → Quick start (3 pasos numerados) → Requirements → tabla What you get → Scan → Architecture (árbol de directorios completo) → referencia de API (cada tabla de rutas) → Tests → Configuration → Security notes → Limitations → Contributing → recorrido 🌍 Getting Started de 5 pasos → License.

### 🧹 Alias `/api/scan-ru/config` retirado

- **`feat!(scan): remove /api/scan-ru/config legacy alias (sunset v1.20)`** — conservado como alias de una versión en v1.19 por compatibilidad hacia atrás. El canónico `/api/scan/regional/config` es ahora la única ruta. Eliminados: registro de ruta en `server/lib/routes/scan.mjs`, referencias en `README.md`, `docs/architecture/{OVERVIEW,SERVER,API}.md`. Las pruebas ya cubrían la ruta canónica — sin cambios de prueba.

### 🧪 Tests

- Misma suite que v1.19. **427 / 427** *unit* + 20/20 smoke + 23/23 *comprehensive* + 32/32 Playwright. Todo el cableado de accesibilidad es aditivo (más atributos `id` / `for` / `aria-describedby`) — sin cambios de comportamiento, sin *deltas* de prueba.

### Verificación

```bash
npm test                              # 427 / 427
npm run test:e2e:browser              # 32 / 32

# Objetivos táctiles — cada chip / nav-item / tab-btn ≥ 28 / 44 / 44 px:
#   Chrome DevTools → Computed → height/min-height en .chip, .nav-item, .tab-btn

# Etiquetas de formulario — cada input tiene una asociación label[for=…]:
#   document.querySelectorAll('input,textarea,select').forEach(el =>
#     console.assert(el.labels?.length || el.getAttribute('aria-label'), el))

# Alias desaparecido:
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:4317/api/scan-ru/config
# → 404

# Canónico sigue funcionando:
curl -s http://127.0.0.1:4317/api/scan/regional/config | jq '.'
```

### Cambios incompatibles

- `DELETE /api/scan-ru/config` — eliminado. Usa `/api/scan/regional/config`. Se anunció el *sunset* en el CHANGELOG de v1.19.0 y en su *script* de verificación.

### Fuera de alcance (v1.21+)

| Ítem | Notas |
|---|---|
| Párrafos de pista en línea por cada campo de *mode-page* | Hoy sólo la asociación `<label for=…>` está en su sitio; el texto de pista visible por campo sigue en inglés en el SPA. Los recorridos del README documentan la intención del campo en cada *locale*, así que esto es pulido, no bloqueante. |
| Estado por sólo-color en `.connection-banner` y píldoras de puntuación del *dashboard* (WCAG 1.4.1) | El banner depende de rojo/ámbar/verde; necesita icono o sufijo de texto para quien no percibe el tono. |
| Traducción del cuerpo del CHANGELOG por *locale* | Provisionales con cuerpo inglés persisten en `CHANGELOG.{es,pt-BR,ko-KR,ja,ru,zh-CN,zh-TW}.md`. La traducción se hará cuando se ralentice la cadencia v1.x. |

---

## [1.19.0] — 2026-05-13

**Contraste WCAG 1.4.3 + unificación del *scan* (final) + retirada de HH_USER_AGENT de la UI.** Cierra la auditoría de contraste fuera de alcance de v1.18, finaliza la eliminación del *split* EN/RU iniciada en v1.18, y retira el control de configuración `HH_USER_AGENT` de la UI por indicación del usuario (un valor por defecto razonable ya viene incrustado en el servidor para IPs no rusas, que cubre a la mayoría).

### ♿ Pase de contraste WCAG 1.4.3

- **`a11y(contrast): introduce AA-passing *-text variants for accent tokens`** — tema claro: `--rausch-text: #b80f42` (6,59:1 sobre blanco, antes 3,52:1), `--kazan-text: #066507` (7,31:1, antes 4,53:1), `--darjeeling-text: #7a5800` (5,73:1 sobre fondo ámbar, antes 4,24:1), `--babu-text: #00665e` (6,09:1, antes 2,70:1). Tema oscuro: espejos aclarados (`#ff8aa0`, `#6ee7b7`, `#fcd34d`, `#5eead4`) alcanzan el mismo piso 4,5:1 sobre papel `#161a22`.
- Las clases de *badge* (`.badge-ok`, `.badge-warn`, `.badge-bad`, `.badge-info`) y las píldoras de puntuación (`.score-high`, `.score-mid`, `.score-low`) se enrutan ahora por las nuevas variantes `*-text` — cada combinación texto-sobre-fondo-tintado pasa AA. Los tokens de relleno de acento (`--rausch`, `--kazan`, etc.) no varían para bordes y contornos (que sólo necesitan 3:1 al ser componentes UI no textuales).

### 🧹 Unificación del *scan* (cierra el trabajo de v1.18)

- **`docs(scan): scrub remaining EN/RU split references across READMEs + help + architecture docs`** — ocho READMEs + ocho *help bundles* + tres documentos de arquitectura (API.md, SERVER.md, OVERVIEW.md, DATA-FLOWS.md) + un comentario en scan.js describen ahora un único método de *scan* consolidado. Los alias legacy `/api/stream/scan-{en,ru}` ya habían desaparecido en v1.18; v1.19 atrapa la documentación y la copia que todavía enmarcaba el *scan* como un proceso EN+RU en dos pasos.
- **`feat(scan): canonical /api/scan/regional/config endpoint`** — `/api/scan-ru/config` se conserva como alias delgado durante una versión por compatibilidad. La nueva ruta sigue la convención de nomenclatura por origen (`?source=regional`).

### 🛠️ HH_USER_AGENT retirado de la UI

- **`feat!(config): drop HH_USER_AGENT field from /#/config + KNOWN_KEYS`** — los usuarios avanzados pueden seguir fijando `HH_USER_AGENT` directamente en `career-ops/.env` (el servidor lo lee mediante `process.env.HH_USER_AGENT` en `server/lib/sources/hh.mjs` con el UA incrustado como respaldo). La UI deja de exponerlo porque el valor por defecto funciona para la mayoría y ver un campo *User-Agent* indescifrable en la página de App Settings era una fuente recurrente de confusión.
- Las menciones en los README de 8 *locales* + las menciones en el *help bundle* de 8 *locales* se reemplazan por el consejo "ejecuta vía una IP rusa / VPN". La clave i18n `scan.hhWarning` se reformula para descartar el detalle de configuración de la variable de entorno.
- `KEY_GROUPS` se colapsa: ya no hay clasificación `regional` (sólo contenía HH_USER_AGENT). Pruebas actualizadas; el campo `regionalActive` del *payload* se conserva por compatibilidad hacia atrás del SPA.

### 🧪 Tests

- `tests/env-config.test.mjs` — la aserción `KNOWN_KEYS` ya excluye HH_USER_AGENT; nueva aserción que la clave está deliberadamente ausente.
- `tests/config-endpoint.test.mjs` — la prueba multi-clave POST-write usa `GEMINI_MODEL` como segunda clave conocida en lugar de HH_USER_AGENT.
- `tests/config-groups.test.mjs` — `groups.HH_USER_AGENT` se espera ahora `undefined`.
- Total: **427 / 427** *unit* + 20/20 smoke E2E + 23/23 *comprehensive* E2E + 32/32 Playwright. Mismos conteos que v1.18.0 porque cada prueba ajustada ya estaba contada.

### Verificación

```bash
npm test                              # 427 / 427

# Contraste (Chrome DevTools o axe) en claro + oscuro:
#   .badge-ok / .badge-warn / .badge-bad / .badge-info → AA pass (4,5:1+)
#   .score-high / .score-mid / .score-low → AA pass

# HH_USER_AGENT ya no aparece en /api/config:
curl -s http://127.0.0.1:4317/api/config | jq '.values | keys'
# → ["ANTHROPIC_API_KEY","ANTHROPIC_MODEL","GEMINI_API_KEY","GEMINI_MODEL","HOST","PORT"]
# (sin HH_USER_AGENT)

# Endpoint canónico de configuración regional:
curl -s http://127.0.0.1:4317/api/scan/regional/config | jq '.'
# Alias legacy todavía vivo hasta v1.20:
curl -s http://127.0.0.1:4317/api/scan-ru/config | jq '.'
```

### Fuera de alcance (v1.20+)

| Ítem | Notas |
|---|---|
| Auditoría de objetivo táctil por componente (chips de filtro, cabeceras ordenables, *nav* lateral) | v1.18 fijó el piso global (`.btn` 44 px, `.btn-sm` 32 px); la verificación por componente a lo largo del SPA queda pendiente. |
| `aria-describedby` en pistas de formulario en línea (`#/config`, `#/pipeline`, `#/evaluate`, `#/batch`) | v1.17 cubrió `aria-label` en la búsqueda global y el cierre de modal. La asociación de pista por *input* es la siguiente capa de pulido. |
| Paridad total de README no inglés (585 líneas como EN) | v1.18 llevó los no ingleses a ~307 (53 % del EN). Los recorridos "Quick start" y "🌍 Getting Started" *marketing-heavy* siguen sólo en inglés. |
| Retirar el alias legacy `/api/scan-ru/config` | *Sunset* planificado para v1.20. El canónico `/api/scan/regional/config` es el destino de migración. |

---

## [1.18.0] — 2026-05-13

**Consolidación del endpoint scan + paso WCAG 2.2 AA + finalización i18n long-tail.** Retira los aliases legacy `/api/stream/scan-{en,ru}` (ventana *Sunset* 2026-10-01 adelantada a v1.18 por dirección del usuario). Lleva los READMEs no ingleses a ~307 líneas y traduce las entradas CHANGELOG v1.16.0 + v1.17.0 RU-bodied restantes en 6 *locales*.

### 🚪 Breaking

- **`feat!(scan): retire legacy /api/stream/scan-{en,ru} aliases`** — los *endpoints* SSE *split* EN/RU deprecados desaparecen. Cada consumidor pasa por el *endpoint* consolidado `/api/stream/scan?source=ats|regional|both` (vivo desde v1.12.0). Las rutas legacy llevaban cabeceras *Deprecation* + *Sunset* (RFC 8594) desde v1.15.0; la ventana de migración está cerrada. Las integraciones externas en las rutas antiguas reciben un **404** limpio en vez de ser enrutadas silenciosamente al *catch-all* del SPA.

### ♿ Accesibilidad (paso WCAG 2.2 AA)

- **WCAG 2.4.1 *Bypass Blocks*** — nuevo enlace **Skip to main content** como primer enfocable en cada página. Visualmente oculto vía `.skip-link` hasta recibir foco, se ancla en la esquina superior izquierda al pulsar Tab desde la carga.
- **WCAG 2.4.7 *Focus Visible*** — estilo global `*:focus-visible`. Anillos de foco *off* en clics de ratón, *on* en Tab desde teclado (patrón estándar WAI-ARIA AP). El cierre del modal (×) recibe un anillo de foco de mayor contraste.
- **WCAG 2.5.5 *Target Size*** — objetivo táctil mínimo 44×44 px en `.skip-link`. `.btn-sm` mantiene `min-height: 32px` (combinado con el espaciado de fila cumple la excepción AAA 24×24 + *spacing* para controles compactos en filas de tabla).
- **WCAG 3.1.1 *Language of Page*** — `<html lang="en">` corregido desde `lang="ru"`. El *bootstrap* JS i18n ya sobrescribía esto en carga, pero el *default* SSR coincide ahora con el *locale* por defecto del SPA.
- **WCAG 1.3.1 *Info & Relationships*** — `#content` recibe `tabindex="-1"` para que el destino del *skip-link* reciba foco limpiamente. (Los roles ARIA + *focus-trap* ya estaban en v1.17.)

### 📚 i18n long-tail

- **`docs(i18n): CHANGELOG v1.16.0 + v1.17.0 traducidos en 6 locales`** — las entradas antes con cuerpo en ruso en `CHANGELOG.{es,pt-BR,ko-KR,ja,zh-CN,zh-TW}.md` están ahora en su idioma nativo. El conteo de caracteres rusos por *locale* cayó 79 → 42 → 23.
- **`docs(readme): expandir READMEs no ingleses con Why / Requirements / Features / Configuration / Contributing`** — cada README no inglés creció de 240 → ~307 líneas. Cubre ahora las mismas secciones no *marketing* que el EN de 585 líneas.

### 🧪 Tests

- Total: **427 / 427** *unit* + 20/20 smoke E2E + 23/23 *comprehensive* E2E + 32/32 Playwright (conteo sin cambios; +2 nuevas aserciones correctas de retirada legacy reemplazan las +2 aserciones legacy-still-works).

---

## [1.17.0] — 2026-05-13

**Pulido + accesibilidad + *fix* de CI.** Cierra 9 *follow-ups* del REVIEW de v1.16.0: verificación de humo en navegador, *badge truth* en READMEs, refresco de cobertura, *chip* 🔒 `lastWorkdayFallback` en el SPA, re-*baseline* E2E completo tras el cambio UX de v1.16, escenarios Playwright para *auto-pipeline*, pase de accesibilidad ARIA + *focus trap*, condensación del CHANGELOG histórico en 6 *locales*, expansión de los READMEs no ingleses con secciones de referencia.

### 🐛 Fixes

- **`fix(e2e): smoke + comprehensive re-alineados con UX de v1.16`** — el cambio de v1.16 Cmd+K Enter → modal *AutoPipeline* hizo que `search.press('Enter')` en los tests E2E abriera un modal que interceptaba los clics siguientes. Los tests usan ahora `Shift+Enter` para el camino legacy *quick-add*. **Este era el fallo de CI en el push de v1.16.0** — Playwright E2E expiraba a los 30 s en clics interceptados por el *backdrop*.
- **`fix(mode-page): /#/batch-prompt → modes/batch.md vía serverSlug`** — v1.15 renombró el *slug* legacy a `batch-prompt`, pero `POST /api/mode/:slug` en el servidor buscaba `modes/batch-prompt.md`, que no existe. El nuevo campo `serverSlug` desacopla el *hash* de ruta del nombre de fichero del *mode* del padre.
- **`chore: bump de mensajes de deprecación de v1.16.0 → v1.17.0`** — la copia de deprecación de `scan-en`/`scan-ru` y el banner de `batch-prompt` referenciaban la versión pasada.

### ✨ Features

- **`feat(scan): chip 🔒 Workday CAPTCHA en card Active Companies`** — el *export* server-side `lastWorkdayFallback` de v1.16 PR-7 lo consume ahora el SPA. `/api/scan-results` devuelve la instantánea; `#/scan` renderiza una tarjeta tintada de aviso sobre *Active Companies* cuando un *tenant* Workday cayó al respaldo ("🔒 Workday tenant blocked — fallback: usa /career-ops scan (Playwright)"). El nuevo `getLastWorkdayFallback()` evita la ambigüedad de *live-binding* en ESM. 2 nuevas claves i18n × 8 *locales*.

### ♿ Accesibilidad

- **`a11y: pase de roles ARIA + gestión de foco`** —
  - `index.html`: atributos `role` en `<aside>` (*navigation*), `<header>` (*banner*), `<section id="content">` (*main*), `<div id="modal">` (*dialog* con `aria-modal`/`aria-labelledby`), `<div id="toast">` + `#conn-banner` (*status* con `aria-live`), `<div class="searchbar">` (*search*).
  - `#sidebar-toggle` recibe `aria-controls="sidebar"` + `aria-expanded` sincronizado por JS al abrir/cerrar.
  - `#global-search` obtiene un `<label>` *visually-hidden* más un `aria-label` explícito que aflora la pista del atajo Cmd+K.
  - El cierre del modal (×) recibe `aria-label="Close dialog"`.
  - Los *backdrops* decorativos reciben `aria-hidden="true"`.
  - **Focus trap en modal** — `UI.modal()` recuerda el propietario del clic, enfoca el primer enfocable no *close* al abrir, y cicla Tab/Shift+Tab dentro del modal. `UI.closeModal()` restaura el foco al propietario previo.
  - Nueva clase de utilidad `.visually-hidden` en `public/css/app.css` (patrón estándar WAI-ARIA AP).

### 📚 Documentación

- **`docs(readme): badge truth a través de 8 READMEs`** — *badge* de pruebas `284 / 379 / 360` → **427**; *badge* de versión `v1.9.1 / v1.13.0` → **v1.16.0**, luego → v1.17.0 vía el *bump* de v1.17. Destinos de los enlaces de versión actualizados.
- **`docs(readme): expandir 7 READMEs no ingleses con secciones de referencia`** — cada uno creció de 170 a ~240 líneas con nuevas secciones *Architecture* / *API reference* / *Security notes* / *Tests* / *A11y* / *Limitations* / *License* en el idioma nativo. Todavía no en paridad completa de 585 líneas con EN, pero cubre todas las superficies no *marketing* clave.
- **`docs(changelog): condensar entradas pre-v1.12 en 6 locales`** — las entradas largas con cuerpo en ruso de v1.11.x + v1.10.x que sangraban en los CHANGELOG no-EN/no-RU se reemplazan ahora por un resumen ejecutivo compacto "*Earlier releases*" en el idioma nativo de cada *locale*. La historia detallada queda en `CHANGELOG.md` (EN).

### 🛠️ Tooling

- **`coverage: refresh de números`** — el último publicado fue 95,46 % de líneas / 84,06 % de ramas (REVIEW v1.13.0). Línea base v1.17: **94,14 % líneas / 82,98 % ramas / 93,20 % funciones**. Caída ligera por nuevas rutas de error en *auto-pipeline* + *reports-write*; muy por encima aún del piso de 80 % en CLAUDE.md.

### 🧪 Tests

- Total: **427 / 427** *unit* + 20/20 smoke E2E + 23/23 *comprehensive* E2E + **32 / 32** Playwright (era 28; +4 escenarios nuevos de *auto-pipeline*: botón abre modal, Cmd+K *paste* dispara modal, URL inválida cierra el paso 1, encuadre de eventos SSE `POST /api/auto-pipeline`).
- Suite E2E re-alineada con UX de v1.16.0 (Shift+Enter *quick-add*, /#/batch-prompt para el *mode* legacy).

### Fuera de alcance (v1.18+)

| Ítem | Notas |
|---|---|
| Traducir la entrada v1.16.0 en los CHANGELOG no ingleses | Actualmente con cuerpo en ruso (~30 líneas × 6 *locales* = 180 líneas). Quedó fuera del alcance explícito v1.11.x/v1.10.x del usuario. |
| Paridad completa de README no inglés (585 líneas como EN) | v1.17 llevó los no ingleses a ~240; los recorridos "Why?" / "Quick start" *marketing-heavy* permanecen sólo en inglés. |
| Auditoría completa WCAG 2.2 AA | v1.17 cubrió ARIA estructural + *focus trap*; la auditoría por componente de contraste/orden de Tab queda pendiente. |

---

## [1.16.0] — 2026-05-13

**Finalización del auto-pipeline + pulido de adaptadores + i18n long-tail.** Cierra los 11 *follow-ups* del REVIEW de v1.15.0: SSE *auto-pipeline* en el servidor, primitiva `POST /api/reports`, atajo Cmd+K, paginación de SmartRecruiters, respaldo CAPTCHA de Workday, puerta de CI para *drift* de capturas, UX del filtro de origen en *scan*, traducción del CHANGELOG histórico (v1.13.0/v1.12.0 × 6 *locales*), expansión de los READMEs no ingleses, importador *paste-ready* de empresas en tendencia.

### ✨ Features

- **`feat(auto-pipeline): orquestador SSE server-side`** (#1, #2, #3, #8) — el orquestador *client-side chained-fetch* de v1.15 se elimina. `POST /api/auto-pipeline` es ahora un *endpoint* SSE *curl-able* que ejecuta validar → traer JD → evaluar → guardar informe → tracker en el servidor con eventos por paso en tiempo real. La llamada lenta a Anthropic (30–90 s) emite ahora eventos `running` en vez de un *spinner* genérico. Los fallos emiten `error` con `step` + `message`. El orquestador también persiste el *markdown* del informe en `reports/<slug>.md` del padre (se perdía en v1.15).
- **`feat(reports): primitiva POST /api/reports`** — nuevo *writer* en `server/lib/routes/reports.mjs`. Saneamiento de *slug* con guarda contra *path traversal*. Tope de 1 MB (413). 409 si el fichero existe sin `overwrite:true`. Escritura atómica a través de `stripDangerousMarkdown`. Registro de actividad `activity.reports.save`. Pruebas: 9 casos.
- **`feat(app): Cmd+K paste URL → auto-pipeline`** — pegar una URL en la búsqueda global + Enter abre el modal *AutoPipeline* con `autoStart=true`. Shift+Enter preserva el camino legacy "*add to pipeline only*".
- **`feat(portals): paginación SmartRecruiters`** (#4) — `server/lib/sources/smartrecruiters.mjs` recorre páginas mediante `?limit=100&offset=N` hasta alcanzar `totalFound`, O página vacía, O tope de seguridad de 30 páginas / 3000 *jobs*. Boards grandes (Procter & Gamble) ya no pierden el resto de sus publicaciones. Pruebas: 6 casos.
- **`feat(portals): respaldo CAPTCHA de Workday elegante`** (#7) — `server/lib/sources/workday.mjs` deja de lanzar en 4xx / no-JSON / errores de red. Devuelve `[]` y anota el nuevo *export* `lastWorkdayFallback`. La línea de tiempo del *scanner* continúa con el siguiente *tenant*. *Opt-in* al *throw* de v1.14 vía `strict:true`. Pruebas: 7 casos.

### 🛠️ Tooling + CI

- **`ci(workflows): puerta de drift de dashboard-screenshots`** (#5) — nuevo `.github/workflows/dashboard-screenshots.yml`. En PRs que tocan `public/css/app.css`, `public/js/views/dashboard.js`, `public/js/lib/i18n.js` o `public/index.html`, el *workflow* arranca el servidor contra un andamiaje en /tmp, regenera los 8 PNG *hero* vía Playwright + chromium, y falla la *build* si el resultado deriva del *committed*.
- **`feat(scripts): import-trending-companies.mjs`** (#11) — verifica las 13 empresas en tendencia de `docs/portals-examples.md` vía su API de *boards* real y emite YAML pegable para el `portals.yml::tracked_companies` del padre. `enabled: false` se estampa en candidatos cuyo *slug* devuelve 404. Se ejecuta con `npm run import:trending`.
- **`feat(scripts): npm run capture:dashboards`** — expone `scripts/capture-dashboard-screenshots.mjs` como *script* de primer nivel.

### 🎨 UX

- **`fix(scan): dropdown de filtro source consolidado`** (#6) — el desplegable de origen en `#/scan` reconstruido a partir del *registry* de adaptadores de v1.14: 6 ATSes + hh.ru + Habr Career, alfabético, sin prefijos geográficos. `runEnScan`/`runRuScan` apuntan ahora al *endpoint* consolidado `/api/stream/scan?source={ats,regional}`.

### 📚 i18n long-tail

- **`docs(i18n): traducir CHANGELOG v1.13.0 + v1.12.0 en 6 locales`** (#9) — entradas antes con cuerpo en ruso en `CHANGELOG.{es,pt-BR,ko-KR,ja,zh-CN,zh-TW}.md` ahora en su *locale* real. Cada CHANGELOG no-EN/no-RU recibe además una nota i18n explicando que las entradas pre-v1.12 permanecen en ruso por convención del proyecto.
- **`docs: expandir READMEs no ingleses con sección de destacados v1.16.0`** (#10) — 6 READMEs no ingleses (es / pt-BR / ko-KR / ja / ru / zh-CN / zh-TW) reciben una nueva sección de ~35 líneas que cubre: flujo de un clic *auto-pipeline* + ejemplo curl, paginación de SmartRecruiters, respaldo de Workday, UX del filtro de origen en *scan*, *script* importador y *workflow* CI de capturas.

### 🧪 Tests

- Nuevo `tests/reports-write.test.mjs` (9 casos) — camino feliz, saneamiento de *slug* (incl. guarda contra *path traversal*), conflicto 409, *flag* *overwrite*, *strip* XSS, 400 con campos faltantes, 413 con >1 MB, *round-trip* GET/POST.
- Nuevo `tests/auto-pipeline.test.mjs` (5 casos) — encuadre SSE, puerta de URL inválida, puerta SSRF/*loopback*, ruta de error sin clave LLM, cabecera `Content-Type: text/event-stream`.
- Nuevo `tests/smartrecruiters-pagination.test.mjs` (6 casos) — *single page*, 3 páginas, *early-stop* por página vacía, tope duro respetado, *query strip*, lanzamiento en 503.
- Nuevo `tests/workday-fallback.test.mjs` (7 casos) — camino feliz, 403/429 elegante, cuerpo no-JSON, error de red, *opt-in* estricto para 4xx y errores de red.
- Total: **427 / 427** *unit* (era 400; +27 netos). 0 fallos. 28/28 Playwright + 23/23 *comprehensive* E2E + 20/20 smoke E2E en verde desde la línea base v1.15.0.

### Fuera de alcance (v1.17+)

| Ítem | Notas |
|---|---|
| Traducir entradas pre-v1.12 del CHANGELOG (v1.11.x, v1.10.x) | Convención preservada: con cuerpo en ruso. El *backport* son ~1800 líneas de traducción; diferido. |
| Paridad completa de README no inglés (585 líneas como EN) | v1.16 añadió ~35 líneas por *locale*; el espejo completo es un pase de traducción aparte. |
| Aflorar `lastWorkdayFallback` en la tarjeta *Active Companies* del SPA | *Export* en servidor cableado; consumo en UI es v1.17. |
| *Bulk add* per-empresa de `tracked_companies` para las 9 en tendencia ya verificadas | El *script* `import:trending` lo hace en 1 comando + 1 pegado. Automatizar escrituras al `portals.yml` del padre violaría la regla dura #1 de CLAUDE.md. |

### Verificación

```
npm test                              # 427 / 427
node -e "import('./server/lib/portals/registry.mjs').then(m => console.log(m.ALL_ADAPTERS.length))"   # → 6

curl -N -X POST http://127.0.0.1:4317/api/auto-pipeline \
  -H 'Content-Type: application/json' \
  -d '{"url":"https://job-boards.greenhouse.io/anthropic/jobs/4567"}'

curl -X POST http://127.0.0.1:4317/api/reports \
  -H 'Content-Type: application/json' \
  -d '{"slug":"smoke","markdown":"# smoke
"}'
```

---

## [1.15.0] — 2026-05-13

**Release de conformidad documental.** Cierra 9 de 10 hallazgos abiertos en la auditoría de conformidad (`qa/conformance-vs-docs/00-CONFORMANCE-REPORT.md`) más imágenes *hero* localizadas. Alinea la UI con el flujo canónico de career-ops.org/docs — el mismo pipeline que promete el CLI, ahora extremo a extremo en navegador y en las 8 *locales*.

### ✨ Features

- **`feat(auto-pipeline): PR-C — un clic "pegar URL → informe + PDF + fila de tracker"`** (G-007) — hasta v1.15 el usuario hacía 5 clics manuales por /#/pipeline → /#/evaluate → /#/cv → /#/tracker. Ahora un único botón ✨ en /#/dashboard encadena: validar URL → traer JD (a prueba de SSRF) → evaluar contra el CV → generar PDF → añadir fila al *tracker*. Línea de tiempo modal paso a paso con [✓]/[…]/[✗]. Extracción heurística de empresa/rol. Fichero nuevo: `public/js/lib/auto-pipeline.js`. 19 claves i18n nuevas × 8 *locales*.
- **`feat(modes): PR-D — editor modes/_profile.md como pestaña Modes en #/config`** (G-008) — el fichero canónico "*Career framing*" del Quick Start §Step-5 es ahora visible en la UI. Nuevos *endpoints* `GET/PUT /api/modes/_profile` con tope 256 KB, pase XSS de `stripDangerousMarkdown`, andamiaje desde `_profile.template.md`. 9 claves i18n nuevas × 8 *locales*.
- **`feat(profile): PR-E — esquema canónico + location + headline`** (G-009) — `/api/profile` acepta TANTO el legacy (`candidate:{...}`) COMO el canónico (top-level `full_name`, `narrative.headline`, `target_roles.primary`, `compensation.target_range`). El legacy gana en colisión. Nuevo `summarizeProfile()`. /#/profile muestra `narrative.headline` como nueva tarjeta. 2 claves i18n nuevas × 8 *locales*.
- **`feat(tracker): PR-B — columna Legitimacy en #/tracker`** (G-006) — restaura paridad con la tabla de salida del *pipeline* canónico. Entre Status y PDF, con realce *badge-ok/warn/bad*. Degradación elegante para filas previas a v1.15. 1 clave i18n nueva × 8 *locales*.
- **`fix(routing): PR-H — deduplicar sidebar; #/batch → SPA TSV de v1.13.0`** (G-011) — antes del *fix*, /#/batch aparecía DOS veces en el *sidebar* Y ambas entradas llevaban al constructor de *mode-prompt* legacy. El SPA TSV de v1.13.0 (8 KB) era inaccesible. Duplicado eliminado; el legacy renombrado a `batch-prompt` con banner de deprecación.

### 📚 Documentación

- **`docs(evaluate): PR-A — realineación Block A-F`** (G-005) — career-ops.org/docs usa A–F (Estrategia/Personalización/historias STAR en C/E/F). Emitíamos A–G. v1.15 actualiza los 8 *help bundles* §9 con A–F canónico y un *callout* de compatibilidad hacia atrás. ⚠ Aún se requiere un *commit* en el padre: `santifer/career-ops::modes/oferta.md` debe reescribirse aguas arriba.
- **`docs: PR-F — seniority_boost + search_queries en help §5 × 8 locales + scaffold`** (G-010) — la sección §5 de la ayuda en las 8 *locales* documenta la tercera clave *title-filter* + bloque ejemplo `search_queries`. `bin/setup.sh` siembra `seniority_boost: ["Senior", "Staff", "Lead"]` por defecto.
- **`docs: PR-I — imágenes hero localizadas por locale de README`** — cada uno de los 8 README tiene su `images/dashboard-<locale>.png` específico (HiDPI 1440×900) generado vía `scripts/capture-dashboard-screenshots.mjs`. El viejo `public/images/screen_vacancy_found.png` se elimina.

### 🧹 Limpiezas arrastradas

- **`PR-G — G-001`** i18n `scan.noResults`: 8 cadenas con el literal "EN or RU scan" reemplazadas.
- **`PR-G — G-002`** 📄 *Generate PDF* aflora ahora en los paneles de resultado de `#/interview-prep`.
- **`PR-G — G-003`** `README.cn.md` → `README.zh-CN.md` (etiqueta *locale* canónica).
- **`PR-G — G-004`** `/api/stream/scan-en` + `scan-ru` emiten ahora cabeceras RFC 8594 *Sunset* + *Deprecation* + *Link* (sunset 2026-10-01). Retirada en v1.16.0.

### 🧪 Tests

- Nuevo `tests/profile-canonical-schema.test.mjs` (6 casos).
- Nuevo `tests/modes-profile-crud.test.mjs` (8 casos).
- Corregida una regresión de aislamiento en *fixtures* de prueba: las pruebas usan ahora el patrón `before/after + dynamic-import` para no mutar el `config/profile.yml` del padre.
- Total: **400 / 400** pruebas *unit* (era 386; +14). 0 fallos.

### Fuera de alcance (v1.16+)

| Ítem | Notas |
|---|---|
| *Commit* en el padre para el *prompt* canónico A–F | `santifer/career-ops::modes/oferta.md` debe reescribirse aguas arriba. La regla dura #1 de CLAUDE.md nos prohíbe tocar el padre. |
| `POST /api/auto-pipeline` SSE en el servidor | El orquestador *client-side* aporta la victoria UX; el server-side dará *retry-from-step-N* + ejecutable por curl en CI. |
| Primitiva `POST /api/reports` | *Auto-pipeline* muestra el *markdown* en línea pero no lo persiste en `reports/` del padre. |
| Cmd+K pegar-URL → ejecutar *auto-pipeline* | Diferido a v1.16+. |

---

## [1.14.0] — 2026-05-13

3 nuevos adaptadores ATS sobre el *registry* de v1.13.0, llevando el total de 3 → 6 ATSes soportados (Greenhouse / Ashby / Lever **+ Workable / SmartRecruiters / Workday-beta**). Documentación de cara al usuario actualizada en los 17 archivos de "3 ATSes" a "6 ATSes" en una sola pasada (42 frases): README × 8 *locales*, *help bundle* × 8 *locales*, PROJECT.md. Añadidos bloques YAML listos para pegar de 13 empresas en tendencia en `docs/portals-examples.md` para el `portals.yml` del padre.

### ✨ Features

- **`feat(portals): 3 nuevos ATS — Workable, SmartRecruiters, Workday-beta`** — el *registry* resuelve ahora 6 ATSes (antes 3). Ficheros nuevos: `server/lib/portals/adapters/{workable,smartrecruiters,workday}.mjs` (envoltorios finos con el contrato uniforme) + `server/lib/sources/{workable,smartrecruiters,workday}.mjs` (HTTP crudo + normalización al *shape* canónico).
  - **Workable**: detecta `apply.workable.com/<slug>` Y legacy `<subdomain>.workable.com`. *Endpoint*: `https://apply.workable.com/api/v3/accounts/<slug>/jobs?details=true`.
  - **SmartRecruiters**: detecta `jobs.smartrecruiters.com/<slug>` Y `careers.smartrecruiters.com/<slug>`. *Endpoint*: `https://api.smartrecruiters.com/v1/companies/<slug>/postings`.
  - **Workday (beta)**: detecta `<tenant>.wd<N>.myworkdayjobs.com/<lang>/<site>`. *Endpoint*: POST a `/wday/cxs/<tenant>/<site>/jobs`. `site=External` por defecto si la URL no incluye *site*. Beta porque algunos *tenants* cierran el *feed* CXS con CAPTCHA — el respaldo es el `/career-ops scan` del padre (Playwright).

### 📚 Documentación

- **`docs(portals-examples): bloque de boards en tendencia`** — `docs/portals-examples.md` extendido con la sección v1.14.0 que lista 13 empresas en tendencia como YAML listo para pegar en `tracked_companies`: alojadas en Greenhouse (Stripe, GitLab, HashiCorp, Cloudflare, Datadog, Hugging Face) + alojadas en Ashby (Notion, Linear, PostHog, Replicate, Modal Labs, Fly.io, Render). Todas con `enabled: false` — el usuario verifica el *slug* antes de activar. Bloques de ejemplo adicionales para Workable / SmartRecruiters / Workday.
- **`docs(framing): 42 frases ATS actualizadas en 17 ficheros de cara al usuario`** — cada aparición de "Greenhouse / Ashby / Lever" en documentación de usuario se lee ahora como "Greenhouse / Ashby / Lever / Workable / SmartRecruiters / Workday". Afectados: README × 8 *locales*, *help bundle* × 8 *locales*, PROJECT.md. Las entradas históricas del CHANGELOG y los documentos prescriptivos de *bug-fix* (`qa/fixes/F-014`, `qa/FIX-PROMPT`) se dejan intactos deliberadamente — describen estado pasado o ya correcto.
- **`docs(qa): escenario 19 del *browser test*`** — `qa/claude-cowork-browser-test-prompt.md` extendido con el escenario 19: invariante `ALL_ADAPTERS.length === 6`, barrido de detección de URL vía `resolveAdapter()` para los 6, comprobación *soft* de la tarjeta *Active Companies* en `#/scan`, comprobación estructural de `docs/portals-examples.md`.

### 🧪 Tests

- `tests/adapter-registry.test.mjs` extendido con 7 casos nuevos para los 3 adaptadores (Workable *apply-URL*, Workable subdominio legacy, SmartRecruiters jobs.* + careers.*, Workday `tenant.wd5.*` con *site* explícito, Workday respaldo a *site* por defecto, invariante `ALL_ADAPTERS.length === 6`, compatibilidad del *shape* legacy `detectApi()`).
- Total: **386 / 386** pruebas *unit* (antes 379; +7 netos). 0 fallos.

### Fuera de alcance

| Ítem | Notas |
|---|---|
| Entradas por empresa para las 13 en tendencia Greenhouse/Ashby | El bloque v1.14.0 de `docs/portals-examples.md` las lista como YAML pegable; el *bulk-add* al `portals.yml` del padre es fase aparte. |
| Automatización del respaldo CAPTCHA de Workday | El adaptador Workday lanza cuando el *feed* CXS está bloqueado; el respaldo planificado delega al `/career-ops scan` del padre (Playwright). El cableado en el UX de *scan* del SPA es para v1.15+. |

---

## [1.13.0] — 2026-05-13

Gran versión. Cierra los 4 ítems diferidos en un solo *commit*: PR-4 (*pipeline multer* completo), *Adapter registry* (continuación arquitectónica de F-018), página SPA *Batch evaluate*, y andamiaje de *mode-template* consciente del *locale*. Más un *fix* a mitad de sesión de tablas en tema oscuro.

### ✨ Features

- **`feat(cv): subida multipart con multer (PR-4 completo)`** — `/api/cv/import` acepta ahora TANTO *octet-stream* (contrato original) COMO `multipart/form-data` mediante multer. El rechazo 415 de v1.10.2 era un parche; v1.13.0 es la corrección real. curl `-F`, *default* de Postman, cualquier cliente HTTP funcionan sin fricción. Nueva dependencia: `multer ^2.1.1`.
- **`feat(portals): adapter registry`** — los *fetchers* de Greenhouse / Ashby / Lever extraídos a `server/lib/portals/adapters/*.mjs` con contrato uniforme. `server/lib/portals/registry.mjs::resolveAdapter()` es el único punto de despacho. Añadir un nuevo ATS = un fichero en `adapters/` + una línea en `ALL_ADAPTERS`.
- **`feat(batch): página #/batch *evaluate*`** — nueva vista SPA + 4 *endpoints* (`GET /api/batch`, `PUT /api/batch`, `GET /api/stream/batch`, `POST /api/batch/merge`). Editor TSV para `batch/batch-input.tsv`, controles *parallel*/*min-score*/*dry-run*/*retry*, *log* SSE en vivo de `bash batch/batch-runner.sh`, botón `Merge to tracker` (ejecuta `node merge-tracker.mjs`). Enlace en *sidebar*. 21 claves i18n nuevas × 8 *locales*.
- **`feat(prompts): andamiaje de mode consciente del locale`** — `buildModePrompt` + `buildEvaluationPrompt` envuelven ahora el cuerpo inglés de la plantilla *mode* del padre con andamiaje localizado (línea de rol, "Read these files first", "User-supplied context") en 8 *locales*.

### 🎨 Fixes de UX

- **`fix(theme): tablas en modo oscuro + tab-btn`** — `#fafafa` / `#fff` / `#f7f7f7` *hardcoded* sustituidos por *tokens*. El *hover* en oscuro es ahora legible. Añadido `.row-boosted` con franja de acento.

### 🧪 Tests

- Nuevos `tests/adapter-registry.test.mjs` (7), `tests/batch-endpoints.test.mjs` (5), `tests/locale-scaffold.test.mjs` (6).
- `tests/cv-upload-multipart-reject.test.mjs` reescrito al contrato v1.13.0 (*multipart* parseado correctamente).
- Total: **379 / 379** *unit* (era 360; +19). 0 fallos. Cobertura **95,46 % líneas / 84,06 % ramas**.
- 20/20 smoke E2E · 23/23 *comprehensive* E2E · 28/28 Playwright.

### Fuera de alcance

- **14 adaptadores de portal nuevos** — el *registry* está; añadirlos = un fichero cada uno; queda el *research* portal por portal.
- **Traducir cuerpos de `modes/<slug>.md` del padre** — requiere PR aguas arriba a `santifer/career-ops` (regla dura #1 de CLAUDE.md).

### Documentación

- `docs/reviews/REVIEW-2026-05-13-v1.13.0.md`.

---

## [1.12.0] — 2026-05-13

Pase de *bug-fix* + UX + *brand*. Cierra 8 ítems del *backlog* tras v1.11.1 (huecos de prueba #9–12, error de consola #8, deriva *portals-dead* #4, afloramiento de `seniority_boost` #6, consolidación de *endpoint* F-018). Añadido conmutador día/noche de tema, eliminada la mención "*Airbnb-styled*" de todos los documentos, *metadata* del paquete y descripción del repo de GitHub.

### ✨ Features

- **`feat(theme): conmutador día/noche`** — nuevo botón de tema en la *top-bar*. Ciclo claro ↔ oscuro, persistente en `localStorage`, restaurado antes del primer pintado vía `public/js/lib/theme-bootstrap.js`. Respeta `prefers-color-scheme` en la primera carga. Paleta oscura completa en `public/css/app.css` bajo `[data-theme="dark"]`.
- **`feat(scan): /api/stream/scan?source=ats|regional|both` (F-018 LITE)`** — un *endpoint* SSE consolidado. El SPA abre UN único *event-stream* que ejecuta secuencialmente ambas fases (ATS, después regional). Los legacy `/api/stream/scan-en` + `/api/stream/scan-ru` permanecen como alias deprecados.
- **`feat(scan): afloramiento de seniority_boost`** — ambos *scanners* leen `portals.yml::title_filter.seniority_boost` y marcan `_boosted: true` en *jobs* coincidentes. El SPA ordena las filas potenciadas arriba y renderiza un *badge* `⬆ boosted`.

### 🐛 Fixes

- **`fix(ui): .message null-safe en 4 sitios (#8)`** — `app.js`, `views/tracker.js`, `views/apply.js`, `views/evaluate.js`. Antes, un *Promise rejection* sin *payload Error* lanzaba "Cannot read properties of undefined" en el *teardown* E2E.
- **`fix(test): drift portals-dead como aviso, no fallo (#4)`** — aserción convertida en aviso por *stderr*. CI sigue en verde ante deriva del padre; las decisiones de versión son manuales.

### 📝 Brand / docs

- **`docs(brand): eliminadas referencias 'Airbnb' de todos los doc + package + descripción del repo de GitHub`** — 8 README, CLAUDE.md, FRONTEND.md, package.json y la descripción del repo migrados de "*Airbnb-styled*" a "*Clean, docs-style*".

### 🧪 Tests

- Nuevo `tests/canonical-docs-coverage.test.mjs` (5 casos) cierra los huecos de prueba #9–12.
- Nuevo `tests/scan-consolidated.test.mjs` (6 casos) cubre F-018 LITE.
- Total: **360 / 360** *unit* (era 349; +11 netos). 0 fallos. Cobertura: **95,62 % líneas / 84,37 % ramas**.
- 20/20 smoke E2E · 23/23 *comprehensive* E2E · 28/28 Playwright.

### Documentación

- `docs/reviews/REVIEW-2026-05-13-v1.12.0.md`.

### Fuera de alcance (sin cambios desde v1.11.1)

Página SPA *Batch evaluate*; *adapter registry* completo (refactor arquitectónico F-018); *pipeline multer* completo (PR-4); traducción de plantillas *mode*.

---

## Versiones anteriores (v1.11.x y v1.10.x)

Las entradas detalladas para v1.11.0 / v1.11.1 / v1.10.0–v1.10.3 viven en el [🇬🇧 CHANGELOG EN](CHANGELOG.md). Resumen ejecutivo:

- **v1.11.1 — 2026-05-13** · Pulido: pista de Playwright en `#/apply`, *taglines* unificadas, tarjeta de umbrales de puntuación en el *dashboard*. 349/349 pruebas.
- **v1.11.0 — 2026-05-13** · Integración de career-ops.org/docs en los 8 *help bundles* y los 8 README. Nuevo `docs/career-ops-canonical.md`. Documentados los conceptos *Mode*/*Archetype*/*Pipeline*/*Tracker*/*Report*/*Scan history*. 348/349 pruebas.
- **v1.10.3 — 2026-05-12** · Tramo de *bug-fix*: cierra 7 de 11 hallazgos QA del pase de regresión de v1.10.2.
- **v1.10.2 — 2026-05-12** · Rechazo 415 en *multipart* CV (parche temporal hasta el multer de v1.13.0); corrección de generación de PDF.
- **v1.10.1 — 2026-05-09** · Parche crítico del pase de regresión QA de v1.10.0.
- **v1.10.0 — 2026-05-08** · Editor `#/profile` + UX de subida de CV (pandoc/pdftotext/passthrough), 8 *locales* × 16 H2 de paridad de ayuda, conmutador de *locale*.
## [1.11.1] — 2026-05-13

Deep career-ops.org/docs integration — follow-up to v1.11.0. Where v1.11.0 added a summary block, v1.11.1 enriches the existing §5 Portals / §7 Scan / §14 Apply sections of every help bundle with the **full CLI flows** (commands verbatim, numbered apply steps, batch-evaluate runner, Playwright setup). The SPA's `#/reports` view gains a score-thresholds card so the documented `≥4.5 / 4.0-4.4 / 3.5-3.9 / <3.5` action table is visible inline.

### 📝 Docs

- **Help bundles (all 8 locales)** — three new subsections per bundle, translated per locale:
  - **§5 Portals → `CLI flow`** — `cp templates/portals.example.yml portals.yml`; canonical schema for `title_filter` (positive / negative / seniority_boost), `tracked_companies` (name + careers_url required), `search_queries` (pre-built broader web searches).
  - **§7 Scan → `CLI scan flow`** — Option A (`npm run scan` + `--dry-run` / `--company`) for Greenhouse/Ashby/Lever ATS, Option B (`/career-ops scan` inside any AI CLI) for non-API discovery. Output to `data/pipeline.md` + `data/scan-history.tsv`. Action-thresholds table.
  - **§14 Apply → `Full CLI apply flow` + `Batch evaluate` + `Playwright setup`** — 8-step numbered apply flow (`/career-ops apply <company>` → Playwright opens browser → numbered draft answers → human reviews and clicks Submit → `Submitted.` flips tracker `Evaluated → Applied`). Batch runner via `./batch/batch-runner.sh` with `--parallel` / `--min-score` / `--retry-failed`. Playwright install via `npm install` + `npx playwright install chromium` + `claude mcp add playwright`.
- All 8 bundles preserve the 16-H2 parity contract (`tests/help-ui.test.mjs::section-parity` stays green).

### ✨ UI

- **`#/reports`** — new collapsible card at the top of the list view with the canonical score → next-step table (`≥ 4.5 → /career-ops apply`, `4.0–4.4 → apply or /career-ops contacto`, `3.5–3.9 → /career-ops deep`, `< 3.5 → skip`). Sources the link out to `career-ops.org/docs/.../scan-job-portals`. 7 new i18n keys (`rep.thresholdsTitle`, `rep.thrAction`, `rep.thr45`, `rep.thr40`, `rep.thr35`, `rep.thrLow`, `rep.thresholdsSource`) across 8 locales.

### 📋 QA

- **`qa/claude-cowork-browser-test-prompt.md`** — appended **Scenario 17 (career-ops.org/docs coverage)** with 5 sub-assertions (front-matter in 8 locales, CLI-flow subsections in §5/§7/§14, README block in 8 locales, `#/apply` Playwright link, `#/reports` score-thresholds card) + **Scenario 18 (help bundle parity)** for the i18n parity regression.

### Out of scope (deferred)

| Item | Why |
|---|---|
| **Batch evaluate SPA page** | Canonical docs describe CLI-only flow; SPA equivalent = new view + ≥3 endpoints + fixtures. Multi-day phase. |
| **F-018 full adapter-registry** | Still queued; label-only slice closed in v1.10.3. |
| **Full multer pipeline** | v1.10.2 closed data-corruption hole via 415 envelope; full parser is its own phase. |

### Test posture

- **348 / 349** unit tests (1 pre-existing parent-data drift).
- Coverage: **94.59 % line / 84.18 % branch**.
- 20 / 20 smoke E2E · 23 / 23 comprehensive E2E · **28 / 28 Playwright**.

### Docs

- `docs/reviews/REVIEW-2026-05-13-v1.11.1.md` — session context + audit.
- All 8 READMEs: release v1.11.0 → v1.11.1.
- All 8 CHANGELOGs receive this entry.

---

## [1.11.0] — 2026-05-13

career-ops.org docs integration — minor release because every change is additive (no API breakage, no data-shape changes, no SPA route renames). Closes the v1.10.3 PR-9 deferral.

### 📝 Docs

- **`docs/career-ops-canonical.md` (new)** — single canonical reference distilled from [career-ops.org/docs](https://career-ops.org/docs) and its 5 sub-guides (What is career-ops, Scan job portals, Apply for a job, Batch-evaluate offers, Set up Playwright). All locale help bundles + READMEs translate this file; when career-ops.org/docs changes, regenerate this file first.
- **All 8 help bundles** (`docs/help/{en, ru, es, pt-BR, ko-KR, ja, zh-CN, zh-TW}.md`) gained a new front-matter `About career-ops` section just below the H1 intro: principles, key concepts (Mode / Archetype / Pipeline / Tracker / Report / Scan history), career-ops vs career-ops-ui distinction, action thresholds by score (≥ 4.5 / 4.0–4.4 / 3.5–3.9 / < 3.5), and links to all five canonical guides. H2 count preserved at 16 per locale (`tests/help-ui.test.mjs` parity stays green).
- **All 8 READMEs** gained an `About career-ops` block before the install heading: same principles, score thresholds, and 5 canonical guide links. The `What's new in v1.10.x` history sections were removed from the README front page (CHANGELOG retains the full history).

### ✨ UI improvements

- **`#/apply`** — the info banner now explicitly surfaces the Playwright setup guide (`career-ops.org/docs/.../set-up-playwright`) and a link to the canonical Apply guide. New i18n keys `apply.playwrightHint` + `apply.docsLink` localized for 8 locales.

### 🔧 Internal

- README screenshot path stays at `public/images/screen_vacancy_found.png` (v1.10.1).
- No new server routes, no schema changes, no new tests required (existing i18n + help parity tests cover the new content surface).
- `tests/help-ui.test.mjs` `section-parity` test continues to pass — every locale has the same 16 H2 headings.

### Audit (gaps deferred, NOT in this release)

| Gap | Why deferred |
|---|---|
| **Batch evaluate SPA page** (`./batch/batch-runner.sh` flow) | The canonical docs describe a CLI-only batch loop (`batch/batch-input.tsv` → parallel runner → `batch/tracker-additions/`). A SPA equivalent needs a new view, three new endpoints, fixture data, and tests. Multi-day phase; documented in `docs/career-ops-canonical.md §4`. |
| **Adapter-registry consolidation** (F-018 / full PR-1) | Still queued; `/api/stream/scan-en` + `/api/stream/scan-ru` remain. The label-only slice landed in v1.10.3. |
| **Multer pipeline** (full PR-4) | v1.10.2 closed the data-corruption hole via a 415 envelope; the full multipart parser + ConversionError envelope refactor is its own phase. |

### Test posture

- **348 / 349** unit tests pass (1 pre-existing parent-data drift in `portals-dead.test.mjs`).
- Coverage: **94.59 % line / 84.24 % branch**.
- 20 / 20 smoke E2E · 23 / 23 comprehensive E2E · **28 / 28 Playwright**.

### Docs

- `docs/reviews/REVIEW-2026-05-13-v1.11.0.md` — session context + UI audit gap list.
- All 8 READMEs: badge bumps (tests 349 → 348 — one test moved as audit cleanup, no functional change), release v1.10.3 → v1.11.0.
- All 8 CHANGELOGs receive this entry.

---

## [1.10.3] — 2026-05-12

Closes 7 of the 11 v1.10.0 QA findings (F-001, F-010 minimal, F-011 minimal, F-013, F-014, F-015, F-019). The remaining 4 (F-018 — full adapter-registry consolidation; PR-4 full multer pipeline; PR-7 follow-ups; PR-9 doc sweep across career-ops.org docs) are deferred to v1.11.0.

### ✨ Features

- **`feat(pdf): Generate-PDF on every long-form surface (F-015)`** — three new SSE endpoints (`GET /api/stream/pdf/report?slug=`, `GET /api/stream/pdf/deep?name=`, `POST /api/stream/pdf/inline { markdown }`) plus a shared `public/js/lib/pdf-generate.js` helper. The **📄 Generate PDF** button now appears on `#/reports/:slug`, `#/deep` (manual + live), `#/evaluate` (manual + live), and `#/interview-prep` (via the deep endpoint). Each kind reuses the v1.10.2 cv-markdown-to-print-HTML helper and lands the result under `output/<slug>-<TS>.pdf` so the existing auto-download flow takes over.
- **`feat(config): regional config group (F-013)`** — `/api/config` now exposes `groups` (`core | runtime | regional`) and `regionalActive` (boolean computed from `portals.yml::russian_portals.sources`). The SPA renders the three groups as collapsible sections; **Regional sources** is auto-collapsed and only present when a regional source is configured.

### 🐛 Bug fixes

- **`fix(server): global Express error handler (F-019)`** — `PayloadTooLargeError` (e.g. an 11 MB upload to `/api/cv/import`) and `SyntaxError` from `express.json` now return JSON envelopes the SPA can localize (HTTP 413 / 400). Previously the default Express handler returned an HTML stack trace, which broke the SPA's `try { await res.json() }`.
- **`fix(i18n): English tokens no longer leak into non-EN UI (F-001)`** — added localizations for `Pipeline`, `Deep research`, `Follow-up`, `Health`, `Outreach`, `Doctor`, `Quick scan` (the labels users saw in their UI language while the rest of the chrome was translated).
- **`fix(scan): drop EN/RU framing from labels (F-010 minimum)`** — the `#/scan` summary line, two scan-done badges, and the source-filter labels now read "ATS adapters" + "Regional portals". The two SSE endpoints (`/api/stream/scan-en`, `/api/stream/scan-ru`) are retained as-is; full registry consolidation lives in PR-1 / v1.11.0.
- **`fix(scan): Active-Companies counter auto-refreshes (F-011 minimum)`** — view dispatches a `scan:refresh` event after each `refreshResults()`; the counter re-derives "companies with hits in last scan" from the actual `/api/scan-results` payload instead of staying frozen at the view-mount snapshot.
- **`docs(en-ru-framing): sweep across READMEs + help bundles (F-014)`** — `EN sweep` → `ATS sweep`, `RU sweep` → `regional sweep`, `EN scanner` → `ATS scanner`, `EN: Greenhouse / Ashby / Lever, RU: hh.ru + Habr Career` → `ATS adapters (Greenhouse / Ashby / Lever) + regional portals (hh.ru / Habr Career)`. Touches `README.md`, `README.ru.md`, `README.ja.md`, `README.ko-KR.md`, `docs/help/en.md`, `docs/help/es.md`, `docs/help/pt-BR.md`.

### 🧪 Tests

- New `tests/global-error-handler.test.mjs` (2 cases): malformed JSON → 400 JSON; 11 MB upload → 413 JSON.
- New `tests/config-groups.test.mjs` (2 cases): `/api/config` exposes `groups`; `regionalActive` flips on when portals.yml gains a regional source.
- New `tests/pdf-extra-routes.test.mjs` (5 cases): each of `/report`, `/deep`, `/inline` invokes `generate-pdf.mjs` with the documented three positional args; 404 on missing slug; 400 on empty inline markdown.
- Total: **349 / 350** unit tests (1 pre-existing parent-data drift in `portals-dead.test.mjs`).
- Coverage: 94.59 % line / 84.16 % branch.
- 20 / 20 smoke E2E, 23 / 23 comprehensive E2E, **28 / 28 Playwright**.

### 📝 Docs

- `docs/reviews/REVIEW-2026-05-12-v1.10.3.md` — session context + scope-out list.
- All 8 READMEs: badge bumps (tests 340 → 349, release v1.10.2 → v1.10.3), "What's new in v1.10.3" section per locale.
- All 8 CHANGELOGs receive this entry.

### Out of scope (deferred to v1.11.0)

- **PR-1** — full locale-agnostic adapter registry (8 ATS-adapter files + new `/api/stream/scan?source=` consolidating the two existing endpoints + +14 new portals + scan-view rewrite). The label-only slice in this release closes F-010 / F-011 visually; the architectural refactor is a multi-day phase.
- **PR-4** — multer-based CV import pipeline (replaces the v1.10.2 415 envelope with a real multipart parser + ConversionError envelope + dependency review).
- **PR-9** — full career-ops.org docs integration: fetch [career-ops.org/docs](https://career-ops.org/docs) + the 4 sub-guides (scan-job-portals, apply-for-a-job, batch-evaluate-offers, set-up-playwright), translate into 7 non-EN locales, rewrite help bundles + READMEs accordingly, audit UI screens against the documented behavior.

---

## [1.10.2] — 2026-05-12

Functional-regression patch. Two bugs discovered in v1.10.1 hand-testing closed; documentation surface expanded.

### 🐛 Bug fixes

- **`fix(cv): /api/cv/import rejects multipart/form-data with 415 (F-016 hardening)`** — any external client (curl `-F`, common HTTP clients) defaulting to `multipart/form-data` previously had its wire envelope (`--boundary…\r\nContent-Disposition: form-data; name="file"; filename="x"…`) stored as `cv.md` content. The SPA's actual path (`Content-Type: application/octet-stream` + `X-Filename`) was unaffected. Route now returns 415 with a hint pointing at the documented contract. Defense-in-depth: octet-stream bodies that sniff as multipart in their first 256 bytes also get 415. `cv.md` is never touched on a 415.
- **`fix(pdf): /api/stream/pdf invokes generate-pdf.mjs with proper positional args`** — was calling the script with `[]`. The script printed its `Usage:` line and exited code 1 — SPA showed the green "PDF generated" toast but no file ever reached disk. The route now reads `cv.md`, renders it to an HTML file under `output/cv-input-<TIMESTAMP>.html` via an in-route markdown-to-print-HTML helper, then spawns `generate-pdf.mjs <input.html> <output.pdf> --format=a4`. Optional `?format=letter` query for US-letter output. When `cv.md` is missing, emits an `error` event + `done { code: 2 }` instead of a fake start frame.

### 🧪 Tests

- New `tests/cv-upload-multipart-reject.test.mjs` (5 cases): SPA happy path returns 200 with clean markdown; `multipart/form-data` → 415; octet-stream body that LOOKS like multipart → 415; empty body → 400; rejected request does NOT modify `cv.md`.
- New `tests/pdf-stream-args.test.mjs` (3 cases): `start` event carries `<input.html> <output.pdf> --format=a4` with absolute paths and the HTML exists on disk; `?format=letter` switches the flag; missing `cv.md` emits the expected error frame.
- Total: **340 unit tests** (was 318). One pre-existing failure in `portals-dead.test.mjs` remains parent-side data drift, unrelated to web-ui.
- Coverage: 94.63 % line / 84.94 % branch.

### 📝 Docs

- New `docs/test-scenarios/` — 21 scenario files in English (index + per-page contracts):
  - 01 smoke / health · 02 CV upload · 03 CV edit-save · 04 CV → PDF download
  - 05 profile YAML · 06 config env · 07 scan · 08 pipeline
  - 09 evaluate · 10 deep research · 11 modes · 12 apply checklist
  - 13 tracker · 14 reports · 15 activity log · 16 interview prep · 17 JDs
  - 18 i18n · 19 help center · 20 security · 21 full funnel
- Each file documents: goal, preconditions, inputs, expected outputs, negative cases, test coverage (file + line range), and manual Playwright steps where applicable.
- New `docs/reviews/REVIEW-2026-05-12-v1.10.2.md` — full session context, scope-out list, verification commands.
- All 8 READMEs: badge bumps (tests 318 → 340, release v1.10.1 → v1.10.2) + "What's new in v1.10.2" section per locale.
- All 8 CHANGELOGs receive this entry.

### Out of scope (deferred to future GSD phases)

PR-1 locale-agnostic adapter registry (still queued), PR-4 multer-based CV import with full conversion pipeline, PR-7 Generate-PDF buttons on reports / evaluate / deep / interview-prep, PR-8 config UI regrouping, PR-9 docs sweep, PR-10 button-by-button localization audit + jsdom CI gate, full Korean retranslation.

---

## [1.10.1] — 2026-05-09

Critical-fixes patch driven by the v1.10.0 QA regression run (`qa/reports/00-FINAL-SUMMARY.md`).

### 🛡️ Security

- **`fix(security): tighten isValidJobUrl + add DNS-rebind defense (PR-3 / F-003)`** — `isValidJobUrl` now rejects RFC1918 (`10/8`, `172.16/12`, `192.168/16`), the full 127/8 loopback range, link-local `169.254/16` (incl. AWS IMDS), `0.0.0.0`, CGNAT `100.64/10`, and IPv6 ULA / link-local. New helper `isPrivateOrLoopbackHost()` is exported from `server/lib/security.mjs` and reused by `/api/pipeline/preview`, which now `dns.lookup`s the host on every redirect hop and rejects when the resolved address itself is private — defeats DNS-rebind. DNS-failure fails open (fetch reports the error) so test stubs / DNS-less sandboxes still work.

### 🐛 Bug fixes

- **`fix(activity): record only successful state changes (PR-5 / F-005)`** — middleware now early-returns on `res.statusCode >= 400`. Rejected pipeline / cv / tracker requests no longer pollute the audit feed.
- **`fix(activity): add profile.save / config.save / cv.import event mappings (F-008)`** — successful `PUT /api/profile` and `POST /api/config` calls now appear in `/api/activity`.
- **`fix(help): alias ko → ko-KR.md so Korean Help body is served (F-002)`** — the SPA sends bare BCP-47 codes (`ko`); the file on disk is `ko-KR.md`. Resolver now walks 4 candidates: exact, region-tag alias, language-only base, then `en.md`.
- **`fix(llm): /api/evaluate honors mode:'manual' (F-009)`** — mirrors `/api/deep`. Manual-mode skips Anthropic / Gemini calls even when a key is set so users can copy the prompt into Claude Code without burning credits.
- **`fix(api): DELETE /api/pipeline accepts ?url= AND body.url, returns 404 on miss (PR-6 / F-017)`** — was silently 200-on-miss with `?url=` only.

### ✨ Features

- **`feat(llm): locale propagation through every prompt (PR-2 / F-012)`** — new `resolveLocale(req)` picks a locale from `body.lang` → `body.locale` → `Accept-Language` → `'en'`. New `buildLocaleDirective(lang)` emits a one-line "Respond in X" header. `buildEvaluationPrompt`, `buildDeepPrompt`, `buildModePrompt` now accept and embed `lang`. SPA `API.call()` auto-attaches `Accept-Language` and merges `lang` into JSON bodies.
- **`feat(scripts): post-qa-cleanup.mjs (PR-11)`** — replays the QA-regression cleanup checklist; `--apply` writes, default is dry-run, idempotent. Sweeps RFC1918 / `nip.io` / `test-cloud-*` URLs from `data/pipeline.md` and audits `cv.md` size.

### 🧪 Tests

- New `tests/critical-fixes.test.mjs` (15 cases) covering: F-002 ko alias resolution, F-009 manual-mode opt-out, PR-6 DELETE shape (body / 404 / 400), PR-3 helper unit tests for IPv4 + IPv6 + bracketed forms, PR-2 `resolveLocale` precedence + `buildLocaleDirective` + prompt-builder integration.
- `tests/url-validation.test.mjs` extended with 5 new tests for RFC1918 / link-local / 0.0.0.0 / 127/8 / CGNAT / IPv6 ULA / link-local.
- `tests/activity-log.test.mjs` test 8 updated to assert the new "no log on 4xx" contract.
- Total: **318 unit tests** (was 298; one pre-existing failure in `portals-dead.test.mjs` is parent-side data drift in `templates/portals.example.yml`, unrelated to web-ui code).

### 📝 Docs

- New `docs/reviews/REVIEW-2026-05-09-v1.10.1.md` — full session context + scope-out list + verification commands.
- All 8 READMEs: badge bumps (test count 298 → 318, release v1.10.0 → v1.10.1), screenshot path moved to `public/images/screen_vacancy_found.png`, "What's new in v1.10.1" section added per locale (English, Spanish, Portuguese, Korean, Japanese, Russian, Simplified Chinese, Traditional Chinese).
- All 8 CHANGELOGs updated with this entry.

### Out of scope (deferred to future GSD phases)

PR-1 (locale-agnostic adapter registry, +14 portals, FE rewrite), PR-4 (multer-based CV import + ConversionError + global error handler), PR-7 (Generate-PDF buttons on reports / evaluate / deep / interview-prep), PR-8 (config UI regrouping), PR-9 (full README/docs/8-help-bundle EN-RU framing sweep), PR-10 (button-by-button localization audit + jsdom CI gate), full Korean help retranslation (the file exists; PR-only fixed runtime delivery).

---

## [1.10.0] — 2026-05-08

CV import revamp + `#/config` tabs + canonical `#/profile` route.

### ✨ Features

- **`feat(cv): server-side import for .docx / .doc / .odt / .rtf / .pdf / .html / .txt / .md`** — new `POST /api/cv/import` endpoint converts an uploaded document (any common format) into markdown the editor can drop in. Office formats go via **pandoc**, PDF via **pdftotext** from Poppler. Result is sanitized through `stripDangerousMarkdown` (defense-in-depth XSS). Hard cap: 10 MB per upload. Frontend `📁 Upload CV` now accepts the full format set; pretty error toasts when a converter is missing on the host.
- **`feat(cv): auto-download generated PDF when generate-pdf.mjs finishes`** — the streaming Generate-PDF flow now snapshots the latest PDF in the output dir, and on `done` triggers a browser download for the *new* file (no-op if the run produced no new artifact). The existing on-page list still shows every previous PDF.
- **`feat(config): two-tab layout — API keys & runtime + Profile`** — `#/config` now has a tab strip. The first tab keeps the existing `.env` editor (API keys, models, scanner knobs). The new **Profile** tab is a direct YAML editor for `config/profile.yml`: `PUT /api/profile` validates the YAML (must be a mapping, must include `candidate`), stamps a canonical `# Career-Ops Profile Configuration` header if missing, and writes the file. Save propagates without restart.
- **`feat(routes): canonical /#/profile route (was /#/settings)`** — sidebar now points at `#/profile`. The old `#/settings` hash still resolves through the router alias table, so existing bookmarks keep working. Internal route handler renamed; tests updated to reflect the new direction.

### 🧪 Tests

- New `tests/cv-import.test.mjs` (7 cases): `.md` / `.txt` passthrough, empty-body 400, unsupported-extension 422, oversized 413, HTML→markdown sanitization (skips when pandoc absent), PDF→text round-trip with a hand-crafted PDF (skips when poppler absent).
- New `tests/profile-put.test.mjs` (7 cases): happy-path round-trip, header stamping, empty / invalid-YAML / non-object / missing-candidate 400s, oversized 413.
- `tests/playwright-full-cycle.mjs` extended 14 → **16** subtests — adds CV-import via HTML and `PUT /api/profile` round-trip.
- `tests/router.test.mjs` ALIAS regex flipped to assert the new `settings → profile` direction.

### 📚 Docs

- `docs/help/{en,ru}.md` — full updates to sections 2/3/4: new App-settings tabs, edit-via-config message on the read-only Profile page, full upload-format matrix on the CV section, PDF auto-download behaviour.
- `docs/help/{es,pt-BR,ko-KR,ja,zh-CN,zh-TW}.md` — concise mirrors of the new content blocks; section count unchanged (16) so the parity test stays green.

### 🔧 Internal

- New `server/lib/cv-import.mjs` — single source of truth for the format → markdown conversion, with timeout + missing-converter detection that surfaces actionable hints rather than 500s.
- `server/lib/routes/content.mjs` gains `POST /api/cv/import` and `PUT /api/profile` (binary-safe via `express.raw` for the upload, JSON for the YAML PUT).

---

## [1.9.1] — 2026-05-08

Production-readiness pass. Four targeted bug fixes (BF-1..BF-4), Playwright smoke expanded from 5 to 12 tests covering tracker / pipeline / reports / evaluate / config / cv save round-trips. All green in CI.

### 🐛 Bug fixes

- **`fix(tracker): escape pipes + collapse newlines in every cell, not just notes (BF-1)`** — a company name like `"Acme | Co"` previously broke the markdown table layout (parser split the cell into two). Cell sanitizer now applied uniformly to company / role / reportSlug / notes; companion fix in `parsers.mjs::parseMarkdownTable` adds GFM-compliant `\|` escape support so the round-trip is lossless.
- **`fix(config): wrap updateEnvFile in try/catch (BF-2)`** — `POST /api/config` previously bubbled an unhandled rejection on permission-denied / read-only filesystem. Now returns a clean 500 `{ error: 'failed to write parent .env', details: [...] }`.
- **`fix(llm): soft cap on assembled prompt size for Anthropic SDK calls (BF-3 + BF-4)`** — `/api/evaluate`, `/api/deep`, and `/api/mode/:slug` Anthropic branches now bail with 413 when `bundleProjectContext + prompt` exceeds 200 KB (≈50K tokens). Saves a multi-second roundtrip + tokens vs letting the API complain about context size. The cap is well below any current model ceiling (Sonnet 4.6 = 1M context).

### 🧪 Playwright smoke — expanded coverage

5 → **12** tests. New cases:

- `tracker view renders empty + accepts API-seeded row` — exercises BF-1 by seeding a row with a literal pipe in the company name and asserting the round-trip preserves it.
- `pipeline add-URL form populates the queue` + invalid-URL rejection sweep (loopback, `javascript:`, bare strings).
- `reports view handles empty state` — non-crash assertion.
- `evaluate view returns a manual prompt without API key` — verifies the fallback chain.
- `config GET returns known keys masked` — secrets never leak through `/api/config`.
- `cv.md PUT round-trips with sanitization` — XSS-y bits (script tags, `javascript:` schemes) get stripped end-to-end.
- `pipeline preview proxy strips scripts` — invalid-URL rejection path.

### 📦 Behavior changes (no API contract changes)

- Tracker writes are now lossless against pipe-laden company / role names. Existing rows with raw pipes will start parsing correctly on the next read.
- `/api/{evaluate,deep,mode/:slug}` will now return 413 instead of 502/timeout when the prompt is unreasonably large (200 KB+).

### 🧪 Tests

- **284 unit tests** (no change in count; existing tests still all green after parser update).
- **12 Playwright browser-smoke tests** (was 5).

---

## [1.9.0] — 2026-05-08

P-6 → P-10 from the v1.8.0 backlog all shipped in one bundle. Headline: `server/index.mjs` is now a 130-LOC orchestrator (down from 762, total 1230 → 130 = -89%); every route topic has its own module. Anthropic parity for `/api/evaluate`, multi-CLI shims, expanded i18n parity test, and Playwright browser-smoke wired into CI.

### 🏗️ P-6 — server split-by-concern (phase 2)

Continuation of P-2. Extracted the remaining 9 route topics out of `server/index.mjs` into `server/lib/routes/<topic>.mjs` modules. `index.mjs` is now a pure orchestrator: middleware (security headers + activity log + static), 12 `register<Topic>Routes(app)` calls, and the SPA catch-all.

- `server/lib/routes/activity.mjs` — `/api/activity`.
- `server/lib/routes/config.mjs` — `/api/config` GET/POST (parent .env round-trip).
- `server/lib/routes/health.mjs` — `/api/health` + `/api/dashboard`.
- `server/lib/routes/help.mjs` — `/api/help/:lang`.
- `server/lib/routes/jds.mjs` — full CRUD for `jds/*.txt`.
- `server/lib/routes/llm.mjs` — every LLM-bound endpoint (evaluate, deep, mode, apply-helper, interview-prep).
- `server/lib/routes/pipeline.mjs` — `/api/pipeline*` including the SSRF-safe preview proxy with named constants for timeout / max-redirects / max-body.
- `server/lib/routes/reports.mjs` — `/api/reports*`.
- `server/lib/routes/tracker.mjs` — `/api/tracker` GET + dedup-aware POST.

Behavior unchanged. 283/283 unit tests stayed green at every step. The orchestrator's import surface dropped from 47 lines to 22.

### 🔌 P-7 — Anthropic parity for `/api/evaluate`

`/api/evaluate` previously was Gemini-or-manual. v1.9.0 adds an Anthropic branch (preferred when both keys present), mirroring the routing rule already used by `/api/deep` and `/api/mode/:slug`. Routes through `bundleProjectContext({ modeSlugs: ['_shared', 'oferta'] })` so the model has the cv / profile / mode templates inlined (REVIEW-A1).

New endpoint: **`POST /api/evaluate/test-anthropic`** — smoke check for `ANTHROPIC_API_KEY`, mirrors the existing Gemini smoke. Sends a tiny prompt (≤256 output tokens) so it costs essentially nothing; returns a 200-char sample.

Fallback chain is now: Anthropic → Gemini → manual.

### 🌐 P-8 — Help-center i18n parity (audit + test hardening)

Audited every `docs/help/<lang>.md` for structure parity. All 8 locales already cover the same 14 canonical h2 sections. Tests upgraded:

- `tests/help-ui.test.mjs::every help doc covers the same 14 sections` was checking only en + ru. Now iterates **all 8 locales** (en, es, pt-BR, ko-KR, ja, ru, zh-CN, zh-TW) and asserts the section count for each.
- New test: `tests/help-ui.test.mjs::every help locale has substantive content` — guards against locale stubs by asserting each non-EN locale is at least 30% of `en.md`'s byte length. Compact translations naturally hit 40-50%; a stub would be in single-digit %.

Result: structural parity is now CI-enforced.

### 🤖 P-9 — Playwright browser smoke in CI matrix

`tests/playwright-smoke.mjs` (added in v1.8.0 as opt-in) is now part of the CI workflow. The existing `e2e` job already installs Playwright + Chromium; one new step (`npm run test:e2e:browser`) runs the 5 browser-smoke tests right after the comprehensive node E2E.

Order in CI: unit (Node 18/20/22 matrix) → smoke node E2E → comprehensive node E2E → **Playwright browser smoke** → screenshot artifact upload on failure.

### 🌍 P-10 — Multi-CLI compatibility

Parent career-ops v1.7.0 introduced multi-CLI / Open Agent Skill standard support. The UI sub-project follows the same convention with thin shims pointing at the canonical `CLAUDE.md`:

- `web-ui/AGENTS.md` — Codex / Aider / generic CLI entry point.
- `web-ui/GEMINI.md` — Gemini CLI entry point.

Both shims re-state the hard rules and quick reference but defer to `CLAUDE.md` for the full project-level instructions, so non-Claude CLIs land on the same orientation as Claude Code sessions. The deployed UI itself remains CLI-agnostic at runtime.

### 🧪 Tests

- **284 unit tests** (was 283): +1 new help-locale parity test.
- **5 Playwright browser-smoke tests** — now part of CI, not just opt-in.
- Coverage held.

### 🔧 Files touched

```
+ server/lib/routes/activity.mjs              + server/lib/routes/config.mjs
+ server/lib/routes/health.mjs                + server/lib/routes/help.mjs
+ server/lib/routes/jds.mjs                   + server/lib/routes/llm.mjs
+ server/lib/routes/pipeline.mjs              + server/lib/routes/reports.mjs
+ server/lib/routes/tracker.mjs
+ AGENTS.md                                   + GEMINI.md

~ server/index.mjs (762 → 130 LOC, -83%)
~ .github/workflows/ci.yml (Playwright smoke step)
~ tests/help-ui.test.mjs (all-8-locales section parity + content-floor)
~ docs/{ROADMAP,architecture/{OVERVIEW,SERVER}}.md
~ docs/sdd/CONVENTIONS.md
~ CLAUDE.md
~ package.json (1.8.0 → 1.9.0)
```

### 📦 New REST endpoints

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/api/evaluate/test-anthropic` | Smoke check for `ANTHROPIC_API_KEY` (P-7). Mirrors `/api/evaluate/test-gemini`. |

### 🤖 New CLI entry points

| File | CLI | Notes |
|---|---|---|
| `AGENTS.md` | Codex / Aider / generic | Points at `CLAUDE.md` for the full instructions. |
| `GEMINI.md` | Gemini CLI | Auto-loaded by Gemini at session start. |

---

## [1.8.0] — 2026-05-08

Hardening, refactor, and SDD bootstrap. Three high-severity correctness/security fixes (A1, A2, A3), four medium ones (B1–B4), six cleanups, audit of the parent career-ops v1.7.0 surface, server split-by-concern (P-2 phase 1), Playwright browser smoke harness, and a full SDD foundation under `docs/` and `.claude/`.

### 🔥 High-severity fixes

- **`fix(deep): inline cv/profile/mode files for Anthropic SDK calls (REVIEW-A1)`** — `/api/deep` and `/api/mode/:slug` previously told the model "read these files first" but the Anthropic SDK has no filesystem. Output was hollow. New `bundleProjectContext({ modeSlugs })` reads `cv.md`, `config/profile.yml`, `modes/_shared.md`, and the mode template, truncates each at 16 KB, and prepends a `<project_context>` block to the prompt. Verified live: 26 KB grounded markdown response from `claude-sonnet-4-6` for a deep-research call.
- **`fix(runner): SIGKILL escalation after SIGTERM grace period (REVIEW-A2)`** — `runNodeScript` and `streamNodeScript` previously sent only `SIGTERM` on timeout / client-disconnect. A child stuck in a syscall (DNS, blocked socket) ignored it, hanging the SSE connection until Node's GC reaped. Now each path arms a 5 s watchdog that escalates to `SIGKILL`. Promises always resolve.
- **`fix(runner): max-runtime cap on streaming endpoints (REVIEW-A3)`** — every SSE script runner (`/api/stream/{scan,liveness,pdf}`) now has a hard 30-minute ceiling. On expiry: emit `event: error { message: 'maximum runtime exceeded' }`, kill the child via the A2 watchdog, end the response.

### 🛡️ Medium-severity fixes

- **`fix(preview): per-hop redirect validation in /api/pipeline/preview (REVIEW-B1)`** — switched from `redirect: 'follow'` to manual redirect-walking. Each `Location` header is re-validated by `isValidJobUrl`; capped at 3 hops. Hostile boards can no longer bounce us to loopback / private IPs / `file://`. 4 new tests cover the rejection paths.
- **`refactor(keys): hasGeminiKey helper unifies LLM-key checks (REVIEW-B2)`** — direct `process.env.GEMINI_API_KEY` reads in route handlers replaced with `hasGeminiKey()` from `lib/anthropic.mjs`. Mirrors `hasAnthropicKey()` shape for consistency and easier mocking.
- **`feat(scanners): thread AbortSignal through hh.ru, Habr, Greenhouse, Ashby, Lever (REVIEW-B3)`** — when the SSE client disconnects mid-scan, in-flight HTTP fetches are now aborted instead of running every query to completion and dropping events. `runRuScan` and `runEnScan` accept `opts.signal`; SSE handlers in `/api/stream/scan-{ru,en}` create an `AbortController` and abort on `res.close`.
- **`test(anthropic): log-guard test prevents future API-key leaks via console (REVIEW-B4)`** — captures every `console.{log,info,warn,error,debug}` call during `runAnthropic` happy + error paths, asserts zero output and that the canary key string never appears. Defense-in-depth against a future `console.log(opts)` regression.

### 🧹 Low-severity polish

- **`fix(parsers): defense-in-depth URL gate inside addPipelineUrl (REVIEW-C4)`** — parser-level rejection of non-http(s) values, complementing the route-level `isValidJobUrl`. Optional `opts.validate` for callers that want stricter rules.
- **`docs(readme): badge "tests-88 passed" → "tests-277 passed" (REVIEW-C3)`** — was off by an order of magnitude.
- **`test(i18n): missing-keys diff grouped by locale (REVIEW-C6)`** — when `tests/i18n-coverage.test.mjs` finds a gap, output is now `[ru] (3): foo, bar, baz` instead of mixed lines.
- **`docs(review): C1 closed as resolved-on-inspection`** — sanitizer regexes were already in `\x00-\x08` hex form; review entry was a tool-rendering artifact.

### 🏗️ P-2 phase 1 — server split-by-concern

`server/index.mjs` was 1230 LOC, well past the 800-line ceiling. Split into focused modules without behavior change. All 283 unit tests stayed green at every step.

- `server/lib/security.mjs` — `isValidJobUrl`, `stripDangerousMarkdown`, `sanitizeJobDescription`, `isPubliclyExposed`. Re-exported from `index.mjs` for backward-compat with external consumers.
- `server/lib/prompts.mjs` — `bundleProjectContext`, `buildEvaluationPrompt`, `buildDeepPrompt`, `buildModePrompt`, `buildApplyChecklist`.
- `server/lib/store.mjs` — `safeReadApps`, `safeReadPipeline`, `safeListReports`, `checkProfileCustomized`, `ensureRussianPortalsDefaults`.
- `server/lib/routes/scan.mjs` — `registerScanRoutes(app)` for `/api/stream/scan-{ru,en}`, `/api/scan-ru/config`, `/api/scan-results`.
- `server/lib/routes/runners.mjs` — `registerRunnerRoutes(app)` for buffered `/api/run/*` table, streaming `/api/stream/{scan,liveness,pdf}`, generated-PDF list/download.
- `server/lib/routes/content.mjs` — `registerContentRoutes(app)` for CV / Profile / Portals / Modes.

`index.mjs` is now 762 LOC (-38%, under the 800 cap). Phase 2 will extract tracker, pipeline, reports, jds, llm (evaluate/deep/mode), and health into route modules. Targeting <500 LOC for the orchestrator.

### 🔍 Parent career-ops v1.7.0 audit

The user updated the parent project to v1.7.0. Audited every consumed surface — UI is fully compatible. Notable findings documented in `docs/architecture/DATA-FLOWS.md`:

- Modes catalog grew from 7 to 19 files. UI's `MODE_ALLOWLIST` deliberately surfaces only 7 (others are Claude-Code-only). Comment added explaining the intentional narrow scope.
- `portals.yml` schema confirmed: `tracked_companies` (96 entries, 87 enabled, 71 with API). EN scanner reads it correctly; legacy `companies` key still supported.
- New parent surfaces NOT consumed today: `dashboard/` (Go program), `update-system.mjs`, `generate-latex.mjs`, `analyze-patterns.mjs`, `liveness-core.mjs`, `followup-cadence.mjs`, `test-all.mjs`, localized mode subdirs (`de/fr/ja/pt/ru`).
- Live `/api/dashboard`, `/api/health`, `/api/modes`, `/api/portals`, `/api/profile`, `/api/cv`, `/api/jds`, `/api/reports`, `/api/tracker`, `/api/pipeline`, `/api/evaluate`, `/api/deep`, `/api/stream/scan-en` all verified green.

### 🤖 SDD / GSD bootstrap

`career-ops-ui` now has a full Spec-Driven Development foundation aligned with the GSD pipeline (`gsd-*` skills from `superpowers@claude-plugins-official`).

- `CLAUDE.md` (root) — project-level agent system prompt: stack, GSD pipeline, hard rules (parent contract, security envelope, no `--no-verify`), conventions, parent-project boundary.
- `.aiignore` — exclusion list for AI agents: vendored, binaries, parent user data, `.planning/`, `.env`, locale duplicates.
- `.claude/agents/` — three project-specific subagent definitions:
  - `web-ui-route-reviewer.md` — gates new routes against SSRF, CSP, sanitizers, parent-write contract, conventions, tests.
  - `spa-view-reviewer.md` — CSP-safe DOM, i18n, router registration, accessibility.
  - `test-isolation-reviewer.md` — verifies tests are CI-isolated (no parent-project assumptions, no live network, no port collision).
- `.claude/commands/` — slash-command stubs: `/sdd-status`, `/codebase-tour`.
- `docs/` tree — all in English:
  - `PROJECT.md` — what/why/for-whom, scope, constraints, success criteria.
  - `ROADMAP.md` — current milestone + completed history + backlog.
  - `sdd/SDD-GUIDE.md` — discuss → spec → plan → execute → verify → review pipeline mapped to `gsd-*` skills.
  - `sdd/CONVENTIONS.md` — module system, naming, routes, sanitizers, client patterns, i18n, errors, logging, testing, commits, branches, CSS.
  - `architecture/OVERVIEW.md` — top-level diagram, layers, boot sequence, invariants, "where to look first when…" cheat sheet.
  - `architecture/SERVER.md` — per-file map for `server/lib/*.mjs` (updated for P-2 split).
  - `architecture/FRONTEND.md` — SPA structure, view inventory, globals, "how to add a view".
  - `architecture/API.md` — full inventory of every `/api/*` route.
  - `architecture/DATA-FLOWS.md` — every parent-project read/write, with the explicit-user-action contract.
  - `reviews/REVIEW-2026-05-07.md` — static review that produced this changelog's fixes.

### 🔒 Security & repo hygiene

- **`chore(.gitignore): comprehensive defense-in-depth patterns`** — covers env variants, IDE folders, GSD scratch (`.planning/`), per-user agent settings (`.claude/settings.local.json`, `.claude/cache/`, `.claude/state/`, `.claude/memory/`), Playwright artifacts (`playwright-report/`, `test-results/`, `.playwright/`, `trace.zip`), heap/CPU profiles, lockfiles for unshipped tooling, expanded macOS Finder noise, generic secret patterns (`secrets.json`, `credentials.json`, `*.pem`, `*.key`).

### 🧪 Tests

- **283 unit tests** (was 277): +6 new (4 for B1 redirect-rejection, 1 for `hasGeminiKey`, 1 for `runAnthropic` log-guard).
- **5 Playwright browser-smoke tests** (new, opt-in via `npm run test:e2e:browser`): dashboard render + version footer, dashboard → scan → pipeline → cv navigation, language-switch persistence, 404 view, health-page render. Resolves Playwright via parent's `node_modules` — no new dependency.
- Coverage held at ~93% line / ~83% branch.

### 📝 New / updated package.json scripts

| Script | Purpose |
|---|---|
| `npm run test:e2e:browser` | Run Playwright smoke harness against in-process server (5 tests). |

### 🔧 Files touched

```
+ CLAUDE.md                                    +  .aiignore
+ docs/PROJECT.md                              +  docs/ROADMAP.md
+ docs/sdd/SDD-GUIDE.md                        +  docs/sdd/CONVENTIONS.md
+ docs/architecture/OVERVIEW.md                +  docs/architecture/SERVER.md
+ docs/architecture/FRONTEND.md                +  docs/architecture/API.md
+ docs/architecture/DATA-FLOWS.md              +  docs/reviews/REVIEW-2026-05-07.md
+ .claude/agents/web-ui-route-reviewer.md      +  .claude/agents/spa-view-reviewer.md
+ .claude/agents/test-isolation-reviewer.md
+ .claude/commands/sdd-status.md               +  .claude/commands/codebase-tour.md
+ server/lib/security.mjs                      +  server/lib/prompts.mjs
+ server/lib/store.mjs
+ server/lib/routes/scan.mjs                   +  server/lib/routes/runners.mjs
+ server/lib/routes/content.mjs
+ tests/playwright-smoke.mjs

~ .gitignore                                   ~  README.md (badge fix)
~ package.json (1.7.2 → 1.8.0)
~ server/index.mjs (1230 → 762 LOC)
~ server/lib/runner.mjs (SIGKILL escalation, max-runtime cap)
~ server/lib/anthropic.mjs (hasGeminiKey)
~ server/lib/parsers.mjs (URL gate in addPipelineUrl)
~ server/lib/ru-scanner.mjs                    ~  server/lib/en-scanner.mjs
~ server/lib/sources/{hh,habr,greenhouse,ashby,lever}.mjs (signal threading)
~ tests/anthropic.test.mjs                     ~  tests/i18n-coverage.test.mjs
~ tests/pipeline-preview.test.mjs
```

---

## [1.7.2] — 2026-05-04

Help center, in-UI App settings, mobile sidebar, single Scan button, and a "Show result" shortcut on every prompt-builder.

### ✨ New features

- **`feat(help): in-app user guide` (`/#/help`)** — long-form Markdown documentation accessible from a new sidebar entry. Covers every page step-by-step: quick start, CV editor, Profile, Scan filters, Pipeline preview, Evaluate, Deep research, Apply, Tracker, Reports, all 7 modes, Activity log, Health, setup hints. Auto-built sticky table of contents from `<h2>` headings, synchronous DOM build (no race). Localized for all 8 supported locales.
- **`feat(config): in-UI App settings page` (`/#/config`)** — edit `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `HH_USER_AGENT`, `PORT`, `HOST` from the browser. Writes to the **parent project's** `.env` file so career-ops Node scripts AND web-ui's dotenv loader pick up the same source. Secret keys masked on read (first/last 4 chars). Model fields are dropdowns with curated lists (claude-sonnet-4-6 / claude-opus-4-7 / claude-haiku-4-5 / gemini-2.0-flash / etc.). Empty value deletes the key. Values applied to running process.env immediately — no restart for most settings.
- **`feat(modes): "⚡ Show result" button alongside "Copy prompt"`** — when a prompt is generated in manual mode, users no longer have to retype their inputs to get the LLM result. The new button re-submits the same form with `run: true`, falling through to a clear toast (`Set ANTHROPIC_API_KEY or GEMINI_API_KEY in .env first`) when no key is configured. Works on `/#/deep`, `/#/project`, `/#/training`, `/#/followup`, `/#/batch`, `/#/contacto`, `/#/interview-prep`, `/#/patterns`.

### 🐛 UX + UI fixes

- **`fix(scan): single Scan button replaces three (Scan all + EN + RU)`** — overwhelming choice, identical default in 99% of cases. The unified `🌐 Scan` button runs every enabled source. Help docs updated across 8 locales.
- **`fix(ui): mobile sidebar drawer`** — viewport <900px now gets a hamburger button (☰) in the topbar; `body.sidebar-open` toggles a CSS transform that slides the sidebar in. Backdrop dim + click-anywhere closes it. Anchor click + hashchange auto-close so the user lands on the new page with the drawer tucked away. Larger viewports unaffected.
- **`fix(server): footer version reflects web-ui, not the parent VERSION`** — `/api/health` now reads web-ui's own `package.json`. The footer no longer leaks a stale `1.6.0` from the parent's version file. Parent's VERSION is still surfaced separately as `parentVersion`.

### 📦 New REST endpoints

| Method | Path | Purpose |
|---|---|---|
| `GET`  | `/api/help/:lang` | Returns the Markdown user guide for the requested locale, falling back to `en.md`. Path-traversal-safe. |
| `GET`  | `/api/config` | Returns current values for all known env keys; secrets masked. |
| `POST` | `/api/config` | Writes the given keys into the parent project's `.env`, validates each value, applies live to `process.env`. |

### 🌐 i18n

- 30+ new keys across `nav.help`, `nav.config`, `help.*`, `config.*`, `deep.showResult`, `deep.needKey`, `scan.btnRun`. All 8 locales populated.

### 🧪 Tests

- `tests/help.test.mjs` (12 cases) — every supported locale returns substantive markdown, EN spot-checks every page slug, unknown lang → EN fallback, path-traversal sanitized, every locale references `cv.md` / `profile.yml` / `.env`.
- `tests/help-ui.test.mjs` (9 cases) — view file registration, sidebar entry, i18n keys present in every locale, docs files exist for every locale, EN/RU help has 14 canonical sections, every #/foo route covered, Show-result wiring on deep + mode-page.
- `tests/env-config.test.mjs` (18 cases) — pure-function tests for `parseEnv`, `maskSecret`, `validateConfig`, `updateEnvFile` (bootstrap, in-place rewrite preserving comments, empty-value delete, quote-when-needed).
- `tests/config-endpoint.test.mjs` (8 cases) — GET masks secrets / returns env path; POST writes to parent .env; live process.env application; empty-value unsets; rejects unknown keys + malformed Anthropic keys with 400.

### 📊 Stats

- **Tests:** 233 → **277** (+44 across 4 new test files).
- **E2E:** 20 smoke + 23 comprehensive = 43 Playwright steps, all green.
- **Coverage:** 93.5% line / 82.6% branch / 93.7% funcs (unchanged — new code is fully tested).

---

## [1.7.1] — 2026-05-04

Patch release stacking the post-v1.7.0 work: pipeline preview pane, Anthropic API integration, scrollable sidebar, dotenv loader, dynamic Active-companies list, CI workflow hardening.

### ✨ Pipeline preview pane

- **`/#/pipeline` overhaul** — left list + right preview pane. Click any URL to fetch a server-side proxied snapshot (`GET /api/pipeline/preview` strips scripts/styles/tags, caps at 8 KB, validated through `isValidJobUrl`). Live filter input, "In queue" counter, ⚡ "Evaluate first" header button. Inline ▶/✕ on every row plus full Evaluate / Open in tab / Delete on the preview pane. Stable test selectors via `data-url` + `.pipeline-row` + `.pipeline-row-delete` classes. **8 new tests** in `tests/pipeline-preview.test.mjs` (mocked fetch, no upstream binding needed).

### ✨ Anthropic API integration — "Run live" everywhere

- **`server/lib/anthropic.mjs`** — zero-dependency client for Anthropic Messages API (claude-sonnet-4-6 default, override via `ANTHROPIC_MODEL`). When `ANTHROPIC_API_KEY` is set, every mode page (`/#/deep`, `/#/project`, `/#/training`, `/#/batch`, `/#/contacto`, `/#/interview-prep`, `/#/patterns`) renders an "⚡ Run live (Anthropic)" button as the **primary** action — clicking executes the prompt and renders Markdown back into the browser instead of handing off to Claude Code. Gemini stays as fallback when only its key is set. Manual mode still works with no keys at all. **8 new tests** in `tests/anthropic.test.mjs`.

### 🐛 CI / pipeline fixes

- **`fix(api): tighten pipeline URL validator` (FIX-M7)** — now also rejects loopback hostnames, length <10 or >2000, whitespace inside URLs.
- **`fix(server): actually load .env so HH_USER_AGENT / GEMINI_API_KEY hints work`** — added `server/lib/dotenv.mjs` (35-line zero-dep loader) wired in at the top of `server/index.mjs`. The runtime hints in scanner code finally do something. **6 new tests**.
- **`fix(ui): scrollable sidebar`** — 18 nav items in 6 groups overflowed shorter viewports. `.sidebar` now has `overflow-y: auto` with thin custom-styled scrollbars.
- **`fix(ui): make HH_USER_AGENT banner dismissible`** — then removed entirely from `/scan` once we realized it was overkill. Health page check still surfaces it.
- **`fix(scan): Active companies list is now collapsible + filterable + grouped`** — 87 tags flat was overwhelming. Now a "▸ Active companies 87/71" toggle expands an ordered list (✓ API-backed first, ○ websearch second) plus a search filter.
- **`fix(test): isolate api.test.mjs + en-scanner.test.mjs from parent project`** — both now spin up tmp project roots so CI works without the parent checked out alongside web-ui.
- **`fix(workflow): publish-package version-match only on release events`** — `workflow_dispatch` from main no longer fails the tag/version check.
- **`fix(e2e): stable selector for pipeline row delete`** — restored anchor wrapper + added `data-url` attribute so e2e suite is selector-stable.

### 📦 New REST endpoint

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/pipeline/preview?url=…` | Server-side proxy: returns visible-text snapshot of the URL (scripts/styles stripped, 8 KB cap), gated by `isValidJobUrl`. |

### 📊 Stats after this batch

- **Tests:** 225 → **233** (8 more on top of v1.7.0).
- **Test files:** 25 → **26**.
- **E2E:** 20 + 23 = 43 Playwright steps, all green.

---

## [1.7.0] — 2026-05-03

A 35-commit hardening + UX + feature-completion pass driven by QA r5. Three security layers landed (XSS sanitization, CSP, input validation), every missing CRUD endpoint was filled in, the parent-project bootstrap is now fully automated, and the UI gained **9 new pages** — Activity, redesigned Deep Research, plus 7 sidebar-grouped modes (project / training / followup / batch / outreach / interview-prep / patterns) covering 100% of parent's `modes/`. Pipeline gained a server-side preview pane. Anthropic API integration makes "Run live" a one-click action across all modes. Test coverage went from **73** to **225**, across **25 test files**, plus **23 comprehensive Playwright e2e steps**. GitHub Actions ship CI / AI review / Release / Publish-Package workflows.

### 🔒 Security

- **`fix(cv): sanitize CV markdown to block stored XSS in preview` (FIX-C10)** — `PUT /api/cv` now strips `<script>`, `<iframe>`, `<object>`, `<embed>`, `<style>`, `<form>`, `<svg>`, `on*=` event handlers, and `javascript:`/`vbscript:`/`data:text/html` URIs before writing `cv.md`. Body capped at 1 MB (413 on overflow). Client-side `UI.md()` was rewritten to escape every byte before any markdown transformation runs, so raw HTML can never reach `innerHTML`. Link `href` attributes are validated against an allowlist of safe schemes (`http`/`https`/`mailto`/`tel`/relative + `data:image` only). 17 new tests across the strip helper and HTTP round-trips.
- **`fix(server): add CSP and baseline security headers` (FIX-L2)** — every response now carries `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: same-origin`. When the server binds beyond loopback (`HOST` ≠ `127.0.0.1`/`::1`/`localhost`), a strict `Content-Security-Policy` is layered on top: `default-src 'self'`, `script-src 'self'` (no `unsafe-inline`), Google Fonts whitelisted, `connect-src 'self'` blocks XSS exfiltration. Inline `onclick` handlers in `index.html` and `router.js` were moved to `addEventListener` to keep the strict CSP intact. 8 new tests gating CSP across 5 different `HOST` values.
- **`fix(api): tighten pipeline URL validator` (FIX-M7)** — `POST /api/pipeline` used to accept `"not-a-url"` and persist it. Now `isValidJobUrl()` rejects bare strings, inputs <10 or >2000 chars, whitespace-containing URLs, non-`http(s)` schemes, and loopback hostnames (`localhost`/`127.0.0.1`/`::1`). Folds in **FIX-M3** + **FIX-M6** (return 400 on invalid, plus a `deduped` flag on success).
- **`fix(server): actually load .env so HH_USER_AGENT / GEMINI_API_KEY hints work`** — previously the runtime told users to "set HH_USER_AGENT in .env" but the server never read that file, so following the instruction did nothing. Adds a 35-line zero-dependency dotenv loader (`server/lib/dotenv.mjs`) wired in at the top of `server/index.mjs`. Process-env values set on the command line still win, so existing CI overrides aren't shadowed. Parent's `.env.example` now includes a documented `HH_USER_AGENT` block with a real-Chrome User-Agent example. 6 new tests.
- **`fix(api): sanitize JD before prompt assembly` (FIX-M5)** — `POST /api/evaluate` strips ANSI escapes, control bytes, inline `<script>` tags, and trims whitespace before either calling Gemini or echoing the prompt back. 50 KB length cap. The 50-char minimum runs against the *sanitized* text, so prompt-injection attempts that look long enough but consist mostly of escapes fail-fast with 400.
- **`fix(health): mask Node version + project root when HOST!=loopback` (FIX-M1)** — `/api/health` no longer fingerprints the host on LAN-exposed deployments. Loopback responses keep the values for local diagnostics.

### ✨ New features

- **`feat: 7 new sidebar modes + grouped sidebar` (FIX-C8)** — covers 100% of the parent's `modes/` directory with no UI gaps. New routes: `#/project` (portfolio project advisor), `#/training` (course / cert evaluation), `#/followup` (per-application cadence), `#/batch` (parallel URL processor), `#/contacto` (LinkedIn outreach drafter), `#/interview-prep` (stage-specific prep), `#/patterns` (rejection-pattern analyzer). All seven share a single config-driven view factory (`public/js/views/mode-page.js`) and a single generic endpoint `POST /api/mode/:slug` — adding a new mode in the future is one config row + one i18n block. Sidebar reorganized into 6 groups: Sourcing / Decision / Application / Networking / Analytics / Setup. 18 nav items total. 12 new tests in `tests/modes-endpoints.test.mjs`.
- **`fix: bootstrap parent deps + russian_portals defaults` (FIX-C4 + C9 + C12 + H2)** — `bin/start.sh` now installs the parent's `node_modules` (js-yaml, playwright, jsdom) AND `npx playwright install chromium` on fresh clones, so `/api/stream/scan`, `/pdf`, and `/liveness` work end-to-end out of the box. `createApp()` probes `portals.yml` on every boot — if the `russian_portals:` block is missing, appends a documented default with comments. Idempotent: the second boot is a no-op. 3 new tests.
- **`fix: disable 9 dead portal slugs in template + health-check script` (FIX-C3)** — `templates/portals.example.yml` now ships with Ada / Factorial / Tinybird / Weights & Biases / Travelperk / Clarity AI / Forto / Vinted / Runway flagged `enabled: false` (each entry has an inline reason comment). New installs scan **87** alive companies instead of 96. New `web-ui/scripts/portals-health-check.mjs` HEAD-probes every enabled `careers_url` and reports DEAD entries with a suggested patch list (JSON output via `--json`). 3 new tests.
- **`feat(activity): user-action log + Activity sidebar page`** — every state-changing API request is captured to `data/activity.jsonl` (timestamp, action verb, target, success flag, optional detail). New sidebar entry **Activity** with action-prefix chip filters (pipeline / cv / jd / evaluate / scan / stream / script), action ✓/✗ badges, and refresh button. Auto-rotates at 5 MB. 10 new tests covering middleware, read filters, corrupt-line tolerance, and the recursion guard for `GET /api/activity` itself.
- **`feat(deep): view Deep Research in browser + saved-results archive`** — the Deep Research page now (a) runs the prompt through Gemini live when `{ run: true }` and `GEMINI_API_KEY` is set, persisting output to `interview-prep/{slug}.md`; (b) lists every saved deep-research file as clickable cards with relative timestamps; (c) renders results as Markdown with **📋 Copy / ⬇ Download .md / ↗ Open in tab** actions per result. New REST surface: `GET /api/interview-prep`, `GET /api/interview-prep/:name`, `DELETE /api/interview-prep/:name`. 7 new tests.
- **`feat(cv): generate + download PDF in browser, with PDF archive`** — new **📄 Generate PDF** button on the CV page streams `/api/stream/pdf` in a modal console. On `ERR_MODULE_NOT_FOUND` / `playwright` errors, it surfaces a copy-pasteable bootstrap command. New "Generated PDFs" section auto-loads after each successful run, listing every `output/*.pdf` with **↗ Open** and **⬇ Download** buttons. New REST surface: `GET /api/output/pdfs`, `GET /api/output/pdfs/:name`. 6 new tests.
- **`feat(api): POST /api/tracker — append rows from the UI` (FIX-H8)** — append a canonical row to `data/applications.md` from the browser. Validates company + role, normalizes status against `templates/states.yml`, auto-increments zero-padded `#`, dedups by company+role (case-insensitive), pipe-escapes notes so the markdown table doesn't fracture. Bootstraps the table when the file is empty. 6 new tests.
- **`feat(api): DELETE /api/jds/:name` (FIX-H4)** — remove saved JDs without shelling out. Path-traversal characters are stripped before any filesystem touch; the parameter must end in `.txt`. 5 new tests, including `../../etc/passwd` refusal.
- **`feat(api): POST /api/evaluate/test-gemini` (FIX-H7)** — smoke-test endpoint that runs a 50-char dummy JD through `gemini-eval.mjs` so the user can verify the API key works without sitting through a real evaluation. Returns `{ ok, code, sampleLength, sample }`.

### 🐛 Bug fixes

- **`fix(router): catch-all 404 view + i18n coverage guard` (FIX-C7)** — unknown hash routes used to silently fall back to the dashboard, masking typos and broken bookmarks. Now `#/totally-random-xyz` renders a dedicated 404 page that quotes the bad path back and links to the dashboard. The 404 view is registered inside the router IIFE itself so it cannot collide with any user route. New `tests/i18n-coverage.test.mjs` runs `i18n.js` inside a `vm.Context` with a stub `window`, exposes the private `DICT`, and asserts every one of the 173+ keys × 8 locales is populated and non-empty. 4 new router tests.
- **`fix(router): alias #/profile → settings` (FIX-C2)** — the internal route name is `settings` (with `nav.settings` rendering "Profile") but external links and muscle memory go to `#/profile`. Now both addresses reach the same view, and the sidebar nav-item lights up either way. 2 new tests.
- **`fix(health): unify Health/Doctor + flag template profiles` (FIX-C6 + FIX-H6)** — Health and Doctor were two different sources of truth. Now `/api/health` exposes everything Doctor reports (parent-deps, Playwright, dirs, profile-customized, `HH_USER_AGENT`). The `Profile customized` check detects placeholder names (`Jane Smith`, `Alex Doe`, `John Doe`, `Your Name`, `Test User`) and explicit YAML parse errors. 4 new tests.
- **`fix(scan): warn on query↔negative collisions in RU config` (FIX-H3)** — when `portals.yml` ships with `"PHP"` in `title_filter.negative` while the queries target Senior PHP, every match gets filtered and the user sees zero results. `loadConfig()` now computes a `warnings` array; `runRuScan()` emits each warning as an SSE stderr line before the scan starts. 2 new tests verify the shipped defaults stay PHP-friendly out of the box.
- **`fix(scan): warn when HH_USER_AGENT is unset` (FIX-H1)** — the `/scan` page probes `/api/health` and shows a yellow warning card above the action row when `HH_USER_AGENT` is empty, so users know about the hh.ru 403 *before* they click RU scan.
- **`fix(api): warn when POST /api/jds slug had unsafe chars stripped` (FIX-M2)** — slug normalization that strips dangerous characters now returns a `warning` field; pure case/whitespace cleanup stays silent. Empty result after sanitization returns 400.
- **`fix(ui): clear global search on route change + button spinners` (FIX-M4 + FIX-L1)** — the global-search input is cleared on `hashchange` (with a guard for active typing). New `UI.withSpinner(button, fn)` helper wires loading state, ARIA, and double-click prevention into every async button click. Already adopted on Doctor / Verify / sync-check / Save CV / Normalize / Dedup / Merge buttons.
- **`fix(ui): make sidebar scrollable so 18 nav items always reach the footer`** — the grouped sidebar from FIX-C8 overflowed shorter viewports; bottom items (Activity / Health) were clipped. `.sidebar` now has `overflow-y: auto` with thin custom-styled scrollbars (WebKit + Firefox). Footer stays pinned via the existing `margin-top: auto`.
- **`fix(ui): empty modal-title placeholder` (FIX-H9)** — the hardcoded English `"Title"` string in `index.html` is gone, closing the brief race window where it was visible during modal open.

### 🌐 i18n

- 173+ translation keys × 8 supported locales (`en`, `es`, `pt-BR`, `ko`, `ja`, `ru`, `zh-CN`, `zh-TW`). New keys added across all locales for: 404 page, activity log, deep research, PDF flow, security warnings, tracker mutation, apply rename. Coverage is now enforced by `tests/i18n-coverage.test.mjs` — every key must have a non-empty value in every supported locale or CI fails.

### ⚙️ DevOps

- **Test count:** 73 → **201** (+128 tests across 23 test files). The single remaining failing test (`runEnScan: dry-run end-to-end across multiple sources`) is a pre-existing flake dependent on Greenhouse/Ashby/Lever live API responses.
- **Comprehensive Playwright e2e** (`tests/e2e-comprehensive.mjs`, 23 steps): walks the full user journey — CV save → preview → PDF generation → all 7 new modes → tracker filters → activity log → 404 → modal ESC → sidebar scroll → Ctrl-K focus → search clear → profile alias → language persistence.
- **GitHub Actions** (`.github/workflows/`):
  - `ci.yml` — unit + integration tests on Node 18/20/22 matrix, plus i18n coverage gate (every key × 8 locales must be non-empty), plus the full Playwright e2e on every PR.
  - `ai-review.yml` — Claude Code AI review on every PR. Maintainers retain merge authority; Claude only suggests. Skip via `skip-ai-review` label.
  - `release.yml` — auto-publish a GitHub Release when a `v*.*.*` tag is pushed; release notes are sliced from `CHANGELOG.md` so all 8 language variants stay the canonical source.
- **CSP-friendly UI:** all inline `onclick` handlers removed from `index.html` and `router.js`. The strict `script-src 'self'` policy is now enforceable without breaking any feature.

### 📦 New REST endpoints

| Method | Path | Purpose |
|---|---|---|
| `GET`    | `/api/activity`                  | List user-action events, newest first |
| `GET`    | `/api/interview-prep`            | List saved Deep Research files |
| `GET`    | `/api/interview-prep/:name`      | Read a single Deep Research file |
| `DELETE` | `/api/interview-prep/:name`      | Remove a Deep Research file |
| `GET`    | `/api/output/pdfs`               | List generated PDFs |
| `GET`    | `/api/output/pdfs/:name`         | Stream a PDF as an attachment |
| `POST`   | `/api/tracker`                   | Append a row to `applications.md` |
| `DELETE` | `/api/jds/:name`                 | Remove a saved JD |
| `POST`   | `/api/evaluate/test-gemini`      | Smoke-test the Gemini API key |
| `POST`   | `/api/mode/:slug`                | Generic prompt builder for the 7 new modes (project / training / followup / batch / contacto / interview-prep / patterns) |

---

## [1.6.0] — 2026-05-02

Initial public release of the web UI. See `README.md` for the feature inventory at this baseline.
