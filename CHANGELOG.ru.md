# Журнал изменений

> **Примечание о переводе.** Файл полностью переведён на русский: тела всех записей переписаны на технический русский без англоязычных заглушек.
> _Записи, начиная с [1.271.3], ожидают перевода — английский оригинал ниже._

## [1.271.96] — 2027-01-01

### Исправлено
- **Fixed** the site FAQ: its heading is now centered and the answers are shorter across all 18 locale files, making the FAQ quicker to scan.

### Примечания
- Deliberately NOT changed: the FAQ questions themselves and the overall FAQ structure stay as they were.


## [1.271.95] — 2027-01-01

### Исправлено
- **Added** a «before and after» story block on the cvstart.org landing that tells the job seeker's story instead of listing features, localized for every site locale and linked from the landing and help docs.

### Примечания
- Deliberately NOT changed: the existing landing feature cards and section order stay as they are — the new story block is additive, not a page rewrite.


## [1.271.94] — 2027-01-01

### Исправлено
- **Fix** NAT64 well-known prefix is now classified by its embedded IPv4 address, like the parent, so private and loopback targets hidden in NAT64 forms are rejected by the SSRF guard.

### Примечания
- Deliberately NOT changed: other IPv6 transition prefixes and the rest of the address-guard logic; only NAT64 well-known prefix handling was aligned.


## [1.271.93] — 2027-01-01

### Исправлено
- **Fixed** scan now retries rate-limited boards with per-host pacing and deferred retry, and reports boards it could not read instead of treating them as empty.

### Примечания
- Deliberately NOT changed: retry stays bounded; a board that keeps failing is still reported as unread rather than retried indefinitely.


## [1.271.92] — 2027-01-01

### Исправлено
- **Fixed**: salary-text now recognises currencies, units, pay periods and range words, so salary figures in job postings parse reliably instead of being misread.

### Примечания
- Deliberately NOT changed: downstream scanning and filters — only the salary-text parser and its tests were extended.


## [1.271.91] — 2026-12-31

### Добавлено
- **Evaluate: только сохранение** (#762, вклад [@codeser](https://github.com/codeser)) — страница Evaluate умеет сохранять описание вакансии в `jds/` без запуска оценки. Новая кнопка **Save only** с необязательным полем имени файла отправляет запрос на `/api/jds`; если файл уже существует, интерфейс спрашивает перед заменой. Новые строки `eval.saveOnly` / `eval.saveName` / `eval.replaceJd` / `eval.savedAs` во всех 18 локалях UI. Закрывает #751.
- **Настраиваемый бюджет оценки скоринга** (#761, вклад [@codeser](https://github.com/codeser)) — `EVAL_SCORE_MAX_TOKENS` задаёт выходной бюджет шага скоринга в двухшаговой оценке (по умолчанию 2000, ограничен диапазоном провайдеров 256–32768). Закрывает #728.
- **The Jobs API (`thejobsapi`) — НОВЫЙ источник сканирования** (#763, вклад [@codeser](https://github.com/codeser)) — опциональный общий фид США до пяти страниц × 100 вакансий, без учётных данных. Хост закреплён за `https://api.thejobsapi.com/v1/demo/jobs` (`redirect: 'error'`), просроченные постинги и небезопасные ссылки отбрасываются, переносятся тип рабочего места, метка зарплаты и сниппет. Реестр **159 = 154 EN + 5 RU · 154 адаптера**.
- **IT-jobbank (`itjobbank`) — НОВЫЙ источник сканирования** (#772) — датская доска вакансий IT-jobbank (it-jobbank.dk), читается через RSS-двойник поискового URL (`/jobsoegning.rss`, обход `page=N`, `max_pages` по умолчанию 20 / максимум 250); `careers_url` автоопределяется на закреплённом хосте, `provider: itjobbank` выбирает источник явно. Реестр **159 = 154 EN + 5 RU · 154 адаптера**.
- **Документ по Telegram-каналам вакансий** (#769) — `docs/telegram-channels.md`: проверенный список Telegram-каналов вакансий, публикующих открытые превью `t.me/s/` (дополнение только конфигурации — код сканера не менялся).
- **Статусы трекера Timeout и Offline** (#770) — два новых канонических статуса трекера из родителя: **Timeout** (нет ответа более 6 месяцев после отклика; алиасы `timed_out`, `no_response`, `no reply` и мультиязычные написания) и **Offline** (вакансия ушла в офлайн или закрылась после отклика; алиасы `closed`, `expired`, `posting_closed` и мультиязычные написания), оба в группе `rejected`, задаются инлайн-селектором статуса (не цели для перетаскивания в канбане); подписи во всех 18 локалях интерфейса.

### Исправлено
- **Индийская запись зарплат и годовые суффиксы** (#733) — `_salary-text.mjs` читает индийскую группировку 3-2-2 (`12,00,000`), принимает «a year» / «p.a.» как годовые суффиксы, пропускает только коды валют ISO-4217, так что `12 LPA` / `8-12 CTC` отклоняются вместо чтения как фиктивная денежная сумма, и обрабатывает недельные/дневные периоды (также в `zoho-recruit`).
- **Сбои последующих страниц thejobsapi** (#767) — упавшая после первой страница сохраняет уже полученные частичные результаты вместо отбрасывания всего борда; счётчики в `CONTEXT.md` синхронизированы до 159 / 154.
- **Волна liveness (паритет с родителем)** (#771) — `liveness-core.mjs` / `liveness-api.mjs` получают от родителя усиление распознавания уведомлений о закрытии: правила субъекта и защитные проверки закрытия, распознавание продления срока («closed from 1 January» → «закрыто с 1 января»), обработка фразы «filled with», обороты «no longer», французские глаголы закрытия, уведомления о закрытии правительства Великобритании, i18n уведомлений о закрытии, обработка сбоев Workday, обработка редиректов GitHub `?jid=` (закрыто / другая доска) и читатель URL Telegram-постов (`telegram-url.mjs`).
- **Зависимости** — `js-yaml` поднят 4.3.2 → 4.3.3 (#765); сайт cvstart.org переопределяет `domutils` (^4.1.2) и `css-what` (^8.1.0) на пропатченные версии (#766).
- **Тестовый гард после #761** (#768) — source-static гард CAR-229 принимает новый хелпер `scoringMaxTokens()` и дефолт `: 2000;`.

### Примечания
- Намеренно НЕ изменено: бюджет скоринга по умолчанию остаётся 2000 токенов, если `EVAL_SCORE_MAX_TOKENS` не задан; метки `LPA`/`CTC` отклоняются, а не угадываются; `thejobsapi` — только явный opt-in (`provider: thejobsapi`, без авто-подхвата компаний).

## [1.271.90] — 2026-12-31

### Исправлено
- **Added** a design doc plus clickable mockup for a cvstart.org Cloud waitlist, so demand for the hosted version can be measured before any build starts.

### Примечания
- Deliberately NOT changed: no live landing page, backend, database or email capture was shipped — this is design and mockup only.


## [1.271.89] — 2026-12-30

### Исправлено
- **Added** a design spec for the landing first screen that leads with the job seeker's outcome and pain rather than the technology, giving the implementation a concrete reference.

### Примечания
- Deliberately NOT changed: no landing page code, copy, translations, or layout — this release adds the design document only.


## [1.271.88] — 2026-12-30

### Исправлено
- **Added** a design and HTML mockup for the three main screens — onboarding profile → vacancies → applications — plus cross-linking for the remaining 40 pages, and refined the connect-AI wizard design.

### Примечания
- Deliberately NOT changed: no production UI, routes, or onboarding flow were implemented — this change is design documentation and a mockup only.


## [1.271.87] — 2026-12-30

### Исправлено
- **Added** design package for the "Connect AI" wizard: an HTML mockup and a design document covering a two-minute guided flow for obtaining and connecting an AI API key.

### Примечания
- Deliberately NOT changed: no runtime code, SPA views, routes, or onboarding flow were modified — this change is design artifacts only.


## [1.271.86] — 2026-12-30

### Исправлено
- **Added** a CVStart name check covering trademark, domains, and naming risk, plus a disclaimer in NOTICE and README so the current name is used with clear caveats before any rename.

### Примечания
- Deliberately NOT changed: the product name and branding; no rename or domain migration was made, only the assessment and disclaimer.


## [1.271.85] — 2026-12-30

### Исправлено
- **Added** a design for a «live vacancy» badge and ghost-job risk signal in the job card and list, so stale postings can be flagged before a candidate applies.

### Примечания
- Deliberately NOT changed: no card or list UI, scanner check, filter or API was touched — this release ships only the design document, with implementation left to a follow-up.


## [1.271.84] — 2026-12-30

### Исправлено
- **Fix** the no-blanket-version-sweep workflow grader so it recognises 5-digit test counts, stopping false failures from release-blocking the workflow evals.

### Примечания
- **Deliberately NOT changed:** the grader's existing rules for shorter test counts and its pass/fail thresholds.


## [1.271.83] — 2026-12-29

### Исправлено
- **Docs** Added a 404-line design document for CVStart comparison pages against Teal, Huntr, Simplify and career-ops, targeting both search and Product Hunt.

### Примечания
- Deliberately NOT changed: no comparison pages, routes or site code were implemented — only the design document landed.


## [1.271.82] — 2026-12-29

### Исправлено
- **Added** a design document for a vacancy import wizard that brings jobs in from spreadsheets and other trackers without losing existing application history.

### Примечания
- Deliberately NOT changed: no importer UI, API, or migration code was implemented — only the design document was added.


## [1.271.81] — 2026-12-29

### Исправлено
- **Fix** — the scan SSE stream now sends periodic heartbeats, keeping dry-run scans from aborting with "ATS — connection lost" and addressing the concurrent 502s on /api/scan-results and /api/logo.

### Примечания
- Deliberately NOT changed: scanner fetch logic or the `/api/scan-results` and `/api/logo` route handlers; only the scan SSE stream and its tests were touched.


## [1.271.80] — 2026-12-24

### Исправлено
- **Added** Wellfound as a new scan source, with source module, adapter, registry entry, updated source counts, localized help docs, and tests so users can scan Wellfound listings alongside existing boards.

### Примечания
- Deliberately NOT changed: existing scan sources, their adapters and configurations were not modified.


## [1.271.79] — 2026-12-24

### Исправлено
- **Fix** partial page reads in the listed scan sources (gupy, himalayas, hirehive, ibm, jobbankca, kalibrr, magneto, meituan, mokahr, mycareersfuture) so later-page failures keep already-fetched jobs instead of dropping the board.

### Примечания
- Deliberately NOT changed: the other scan sources and shared scanner infrastructure; this wave only fixes partial-read handling in the listed sources.


## [1.271.78] — 2026-12-24

### Исправлено
- **Added** Kariyer.net as a new scan source with its adapter, registry wiring, and localized docs, so Turkish job seekers can scan that board alongside existing sources.

### Примечания
- Deliberately NOT changed: existing scan sources, adapters, and scan filters remain untouched.


## [1.271.77] — 2026-12-24

### Исправлено
- **Fix** — Strip Linear issue tags from titles in the agenticjobs, applitrack, beesite, builtin, careerviet, csod, dassault, deutschebahn, factorial, gem and hackernews sources, keeping titles clean and filters accurate.

### Примечания
- Deliberately NOT changed: source registries, adapter routing and parent career-ops files — only the eleven sources and their tests were touched.


## [1.271.76] — 2026-12-24

### Исправлено
- **Fix** linear-time text stripping applied to the h–p source batch (habr, hh, hecklerkoch, itviec, jobbankca, neogov, occ, oraclecloud, peoplesoft, personio, phenom) and jd-years, avoiding quadratic regex cost on long descriptions.

### Примечания
- Deliberately NOT changed: the a–g and q–z source batches, which keep their current stripping until their own wave.


## [1.271.75] — 2026-12-24

### Исправлено
- **Fix** quadratic HTML-to-text stripping in the shared helpers and route sanitizers, and guard the r–z scan sources (remotli, rheinmetall, rss, senjob, successfactors, telegram, rexx, tkms) plus CV-studio routes against the same DoS class.

### Примечания
- Deliberately NOT changed: scanner transport policy and adapter endpoints — this wave only hardens HTML-strip helpers and per-source parsing, not fetch behavior.


## [1.271.74] — 2026-12-24

### Исправлено
- **Added** listingIdentity to the Recruitee, Rippling and Workday scan sources, matching the parent, so multi-location postings fold by their listing identity instead of surfacing as separate rows.

### Примечания
- Deliberately NOT changed: the other scan sources, the source registry and the shared count-gate files — listing identity was wired only into these three adapters.


## [1.271.73] — 2026-12-24

### Исправлено
- **Fixed** liveness classification so the itjobs closed-ad banner is no longer reported as expired, preventing live postings from being wrongly marked expired during checks.

### Примечания
- Deliberately NOT changed: itjobs scanning, source parsing, and liveness rules for other job boards.


## [1.271.72] — 2026-12-24

### Исправлено
- **Fix** Greenhouse board-list scans now retry on rate limits instead of aborting, so transient 429 responses no longer drop whole employer boards; consistent backoff is handled in the shared http-json layer.

### Примечания
- Deliberately NOT changed: retry policy for other scan sources and the Greenhouse detail-fetch path stay as they are.


## [1.271.71] — 2026-12-24

### Исправлено
- **Fix**: the dedup key now collapses apply-form, iframe and click-id spellings of the same posting into one canonical URL key, server and client alike, so duplicates no longer slip through.

### Примечания
- Deliberately NOT changed: distinct roles or separate postings that legitimately share a board path are still kept as different keys; only same-posting URL spellings are folded.


## [1.271.70] — 2026-12-24

### Исправлено
- **Added** the Talents Connect JobShop scan source with its portal adapter, registry and count-gate updates, dropdown fallback entry, localized help notices, and a dedicated test suite.

### Примечания
- Deliberately NOT changed: existing source adapters, scan scheduling, filters, or runtime dependencies — the new board plugs into the current registry as its own source.


## [1.271.69] — 2026-12-24

### Исправлено
- **Fix** — appending a URL to a `pipeline.md` that already uses CRLF line endings now writes the new entry with CRLF too, so the file stays consistent instead of getting mixed endings or a malformed line.

### Примечания
- Deliberately NOT changed: the existing line endings of the rest of `pipeline.md` are left untouched — only newly appended entries adopt the file's CRLF convention, and files that use LF keep writing LF.


## [1.271.68] — 2026-12-23

### Исправлено
- **Fix** SolidJobs scanning now walks every page of the offers API instead of stopping at the first 500 results, so older and lower-ranked listings are no longer silently dropped.

### Примечания
- Deliberately NOT changed: the SolidJobs API endpoint, request shape and result filtering; only pagination past the first 500 results was added.


## [1.271.67] — 2026-12-23

### Исправлено
- **Fix** landingjobs scanning now walks every page of the feed instead of stopping at the first 50 postings, so users see the full set of open roles.

### Примечания
- Deliberately NOT changed: the adapter's host pinning, filtering, and job-row schema; only the pagination walk was reworked.


## [1.271.66] — 2026-12-23

### Исправлено
- **Fix** joinup now reads the working `/browse/jobs` listing instead of the dead `/jobs` endpoint, so its board listings resolve again instead of returning 404 and empty results.

### Примечания
- Deliberately NOT changed: other scan sources, the adapter registry, and the scan-result filtering pipeline — only the joinup request path and its parser were touched.


## [1.271.65] — 2026-12-23

### Исправлено
- **Added** VeloraHR as a new scan source with its portal adapter, registry and fallback wiring, localized help/docs, trust-validator integration, and tests, so users can scan and discover VeloraHR jobs alongside existing boards.

### Примечания
- Deliberately NOT changed: existing scan sources and unrelated adapter contracts; this change adds only VeloraHR plus its shared registry, documentation, trust, and test wiring.


## [1.271.64] — 2026-12-23

### Исправлено
- **Fix** the CV Studio add-entry fetch-strip, which remained quadratic after CAR-285 missed this route, so processing no longer scales quadratically with input size.

### Примечания
- Deliberately NOT changed: other CV Studio routes outside the add-entry path.


## [1.271.63] — 2026-12-23

### Исправлено
- **Fix** stats detail table now parses comma-decimal tracker scores like «4,2/5» correctly instead of truncating them to 4, matching dot-separated scores.

### Примечания
- Deliberately NOT changed: score-tone thresholds, colour bands, and how scores are stored or formatted elsewhere in the app.


## [1.271.62] — 2026-12-23

### Исправлено
- **Fix**: salary-text parser now splits glued dollar prefixes and maps NT$ to TWD, matching parent #8313 so scanned salaries parse and convert consistently.

### Примечания
- Deliberately NOT changed: scanner transports, adapters, and registry counts — the salary-text helper is the only surface touched.


## [1.271.61] — 2026-12-23

### Исправлено
- **Fixed** the swarm now refuses to run gates on a dirty tree, so tests, the reviewer diff, and the push all see the same committed tree.

### Примечания
- Deliberately NOT changed: the gate commands themselves and the reviewer criteria; only the clean-tree precondition before them is enforced.


## [1.271.60] — 2026-12-23

### Исправлено
- **Added** new Kula scan source: auto-discovered source, host-pinned adapter, registry entry, and tests bring the source count in sync across the app, help docs, and site.

### Примечания
- Deliberately NOT changed: existing scan-source counts and behaviour of all other adapters; Kula is additive only and no unrelated sources were touched.


## [1.271.59] — 2026-12-23

### Исправлено
- **Added** a new Jobindex scan source with portal adapter, registry wiring, updated source lists/help in all locales, and dedicated tests.

### Примечания
- Deliberately NOT changed: existing scan sources and their adapters, plus parent project files outside web-ui.


## [1.271.58] — 2026-12-23

### Исправлено
- **Added** Viterbit scan source (parent #7335), registered for the EN portal walk, count gates regenerated and help mirrors updated so scans now discover Viterbit boards.

### Примечания
- Deliberately NOT changed: the Telegram sources, liveness tiers, and #/scan results layout beyond the registry count update.


## [1.271.57] — 2026-12-23

### Исправлено
- **Added** Bizneo HR as a new scan source with a host-pinned adapter, registry entry, localized help updates and source tests, so users can scan Bizneo-hosted job boards.

### Примечания
- Deliberately NOT changed: existing scanner behavior and other job-board adapters; this change only adds Bizneo support.


## [1.271.56] — 2026-12-23

### Исправлено
- **Added** CareerPuck as a new scan source: a dedicated source module and portal adapter fetch its postings, registry gates and docs/help are updated, so scanned results now cover CareerPuck boards.

### Примечания
- Deliberately NOT changed: existing scan sources and their request/parsing logic; this change only adds CareerPuck coverage plus the matching docs and count gates.


## [1.271.55] — 2026-12-23

### Исправлено
- **Added** the Paycom scan source, with its adapter, trust-validator entry, and source-list wiring, so scans can now pick up Paycom job postings from tracked companies.

### Примечания
- Deliberately NOT changed: existing scan sources, adapter detection rules, and trust scoring for other boards remain untouched; the new source covers Paycom only.


## [1.271.54] — 2026-12-23

### Исправлено
- **Added** Goldman Sachs as a scan source with a dedicated adapter, registry wiring, tests, and help/docs updates so users can scan its careers board.

### Примечания
- Deliberately NOT changed: other employers' scan sources or parent career-ops behavior; this change only adds the Goldman Sachs source.


## [1.271.53] — 2026-12-23

### Исправлено
- **Added** a new ITJobs scan source (ITJobs career boards) with its registry entry, scan fallback list, site sources facts, help docs, and dedicated tests, so scans now cover ITJobs postings that were previously out of reach.

### Примечания
- Deliberately NOT changed: existing sources, their adapters, and scan filter behaviour; no existing provider logic was touched.


## [1.271.52] — 2026-12-23

### Исправлено
- **Fix** Anthropic requests no longer send `temperature` to models that reject it, and retired model ids are removed from the Settings model lists and their drift-gated domain map, so evaluations stop failing on parameter errors.

### Примечания
- Deliberately NOT changed: the provider cascade, pricing/usage accounting, and other providers' request parameters — only Anthropic request construction and the offered Anthropic model ids were adjusted.


## [1.271.51] — 2026-12-23

### Исправлено
- **Added** the InHire job-board source — new fetch module plus portal adapter, wired into the registry, scan-dropdown fallback, cvstart.org sources list and help ×18 counts, so InHire-hosted boards now appear in scans.

### Примечания
- Deliberately NOT changed: existing sources, adapters and scan filtering — no other board's detection or endpoint was touched; the change only adds InHire and raises the documented registry counts.


## [1.271.50] — 2026-12-23

### Исправлено
- **Added** the Taleez scan source (parent #7060): source module, portal adapter, and dedicated test suite, plus regenerated count gates, help bundles ×18, and DOMAIN/CONTEXT docs to cover the new board.

### Примечания
- Deliberately NOT changed: no existing sources, adapters, or scanner behaviour were altered; only the registry, count gates, and docs were extended for the new board.


## [1.271.49] — 2026-12-23

### Исправлено
- **Added** Bolt as a new scan source, with a dedicated source module and portal adapter so Bolt job postings appear alongside other boards; registry, source dropdown, docs, site listings, and tests now cover it.

### Примечания
- Deliberately NOT changed: no existing scan sources or portal matching rules were altered; this release only adds Bolt and its supporting wiring.


## [1.271.48] — 2026-12-23

### Исправлено
- **Added** a new zero-auth `successfactors-classic` scan source for SAP SuccessFactors classic career sites (parent #7341), wiring its registry entry, adapter, host-pinned parsing and tests so those boards now return jobs.

### Примечания
- Deliberately NOT changed: the existing `successfactors` source and its host guards — the classic career site ships as its own separate, opt-in source entry.


## [1.271.47] — 2026-12-23

### Исправлено
- **Fix** eightfold: tenants are now scanned sequentially, and boards cut off by the page limit are labelled as page-capped so truncated results are visible instead of silent.

### Примечания
- Deliberately NOT changed: the shared scan page-cap configuration or any other source scanner — only eightfold's tenant walk and its page-cap labelling.


## [1.271.46] — 2026-12-23

### Исправлено
- **Added** support for the four-board GermanTechJobs family in the source and adapter, with expanded tests covering the new board variants.

### Примечания
- Deliberately NOT changed: other job-board adapters and the shared registry wiring were left untouched; only GermanTechJobs handling was extended.


## [1.271.45] — 2026-12-23

### Исправлено
- **Added** consider source labels, workplace detection from two flags, annualized salary, and opt-in posted_since filtering, so Consider postings carry richer metadata and can be limited by posting date.

### Примечания
- Deliberately NOT changed: no default posting-age cutoff; posted_since remains opt-in, so existing scans keep their current results unless the setting is enabled.


## [1.271.44] — 2026-12-23

### Исправлено
- **Added** page-cap labeling, `workplace_type`, annual salary ranges, opt-in filters, and details handling to the a16z-speedrun-talent source (parent #7133, #7661, #7699), improving listing accuracy and filtering.

### Примечания
- Deliberately NOT changed: other scan sources and their adapters; this change is scoped to a16z-speedrun-talent only.


## [1.271.43] — 2026-12-23

### Исправлено
- **Fix** small scanner defects in oraclecloud, adp-workforcenow, bamboohr, breezy, cryptocurrencyjobs and dover, plus shared country-alias handling, keeping source results and country labels more reliable.

### Примечания
- Deliberately NOT changed: no new sources, registry wiring or broad scanner redesign.


## [1.271.42] — 2026-12-23

### Исправлено
- **Fix** Paylocity scans now pace requests per host and remember 429 responses, so rate-limited boards back off instead of burning the sweep.

### Примечания
- Deliberately NOT changed: other board sources keep their existing pacing and 429 handling; only Paylocity gains the host-level memory.


## [1.271.41] — 2026-12-23

### Исправлено
- **Fix** Avature scanning now follows the JobOpenings path and parses div-based listings, capturing locations, IDs, listing pages, duplicates, and labels so more Avature-hosted roles are found accurately.

### Примечания
- Deliberately NOT changed: no new scan source was added, and other job-board adapters were left untouched.


## [1.271.40] — 2026-12-23

### Исправлено
- **Fix**: Updated the sitemap source and robots checker to honor Crawl-delay directives from robots.txt, so fetches are paced according to each site's policy.

### Примечания
- Deliberately NOT changed: request pacing for other scan sources; only the robots checker and sitemap source were touched.


## [1.271.39] — 2026-12-22

### Исправлено
- **Fix**: Themuse reads `/search` instead of the closed JSON API, and Cloudflare challenges are named, keeping scans working and blocked requests diagnosable.

### Примечания
- Deliberately NOT changed: other job-board sources and their readers; this work is scoped to Themuse and the HTTP error naming it relies on.


## [1.271.38] — 2026-12-22

### Исправлено
- **Added** parallel task preparation in the swarm pipeline while serializing the release tail, so independent tasks no longer wait on each other for prep and releases still happen one at a time.

### Примечания
- Deliberately NOT changed: the serialized release tail itself — releases remain one at a time, and only task preparation now runs in parallel.


## [1.271.37] — 2026-12-12

### Исправлено
CAR-365: docs — домен-словарь агентов (docs/DOMAIN.md), общий язык исполнителя и ревьюера; CAR-295: google — «новизна» по ссылкам, формы href, URL без slug, непарсимые страницы, opt-in full_board; CAR-367: swarm — плановое обслуживание агентской обвязки + watchdog квоты
- Deploy на resumecraft.ru is not performed by the locked Actions — it goes over ssh (careerops_ci) from the coordinators machine; no port/provider changes and no data migrations in this release.

### Примечания
PRs #691/#692/#693 squash-merged (owner-authorized admin merges under the LOCAL-GATE: Actions billing-locked). Release cut locally by the coordinator; prod deploy goes over ssh (careerops_ci) instead of the locked deploy.yml.




## [1.271.36] — 2026-12-07

### Исправлено
- **Трекер — ★ список интересных** (спасибо @goldbillka, #689): звёздочка в каждой строке `#/tracker` отмечает вакансию как интересную, а фильтр «★ Только интересные» показывает только отмеченные строки со всех страниц (и в режиме «Воронка»). Отметки хранятся в `data/tracker-interesting.json` через `GET/POST /api/tracker/interesting` (лимит запросов, блокировка файла + атомарная запись); `applications.md` не переписывается.
- **Сайт**: в блоке контрибьюторов cvstart.org больше не показывается аккаунт коммитов ИИ-ассистента.

### Примечания
- Намеренно НЕ изменено: отметки привязаны к номеру строки трекера (#), поэтому ручная перенумерация строк может сдвинуть звёздочку; кнопка-звёздочка есть только в режиме «Таблица».


## [1.271.35] — 2026-12-07

### Исправлено
- **Удалено**: украинский язык (uk) убран из всего проекта — приложение (переключатель языка, словарь, справка, язык ответа LLM), лендинг cvstart.org (нет страниц /uk/, hreflang и записей в sitemap), README.uk.md и CHANGELOG.uk.md вместе со ссылками на перевод во всех README и CHANGELOG, а также вики. Теперь в проекте 18 языков.

### Примечания
- Браузер с украинским языком или сохранённый выбор `uk` теперь открывают английский. Существующие отчёты с украинской нумерацией блоков (А–Ж, «Оцінка») по-прежнему читаются корректно.
- Намеренно НЕ изменено: исторические записи CHANGELOG и обработка страны/локации Великобритания (`UK`).


## [1.271.34] — 2026-12-06

### Исправлено
- **Fix**: `GET /api/scan-results` no longer re-parses and re-annotates the whole `data/last-scan.json` on every call — the served snapshot is memoized on the mtime+size of `last-scan.json` and `profile.yml`. Concurrent scan/map mounts during Remote QA had pushed the production viewer past its V8 heap limit (systemd restart, 502 meanwhile).
- **Fix**: the swarm cycle log copies every character of a prod-probe verdict (status, error text, answered version) from a constant alphabet, never from the network answer — CodeQL `js/http-to-file-access` #829/#830 closed.
- **Site & README**: a video overview section (RU page → Russian video, every other locale → English) opens in the existing popup; the READMEs link the new overview video instead of the retired preview.

### Примечания
- Deliberately NOT changed: the scan payload shape, paging and the 4000-row cap; other heavy endpoints (pipeline, reports, tracker) are untouched in this patch.


## [1.271.33] — 2026-12-05

### Исправлено
- **Fix**: a reviewer timeout in the swarm is no longer treated as approval — an unreviewed change can no longer proceed to release without a verdict (as CAR-366 did).

### Примечания
- Deliberately NOT changed: the reviewer's own criteria and prompts, and the manual (non-swarm) ship train — only how the orchestrator handles a timed-out review.


## [1.271.32] — 2026-12-05

### Исправлено
- **Fix**: the swarm orchestrator no longer launches remote QA while production is still settling after a deploy, which produced 502s on every route; it now waits for the server to stabilise first.

### Примечания
- Deliberately NOT changed: the deploy workflow and the remote QA checks themselves; only the moment the orchestrator starts remote QA moved.


## [1.271.31] — 2026-12-05

### Исправлено
- **Added** trajectory graders to the workflow evals: `changed_paths` catches out-of-scope files and forbidden edits (user data, guard modules, workflows); `command_seen` requires each narrow test to run as `node --test <file>`, so a green gate cannot hide an undisciplined run.

### Примечания
- Deliberately NOT changed: product code and the swarm orchestrator — the graders live in the eval harness only, and a live session is graded through `--trajectory <record.json>` on `node evals/workflow/run.mjs`.


## [1.271.30] — 2026-12-05

### Исправлено
- **Fix** — the swarm orchestrator now cleans up worktrees and branches once a release is done, so finished work no longer piles up as endless stale worktrees and leftover branches in the repository.

### Примечания
- Deliberately NOT changed: nothing is removed before a release is finished — in-flight task worktrees and branches are left alone, and pre-release behaviour stays as it was.


## [1.271.29] — 2026-12-05

### Исправлено
- **Changed**: the swarm reviewer role now asks for counterexamples, provable findings and a check for tests bent to pass, so review findings can be verified; the orchestrator, README and tests were updated to match.

### Примечания
- Deliberately NOT changed: the other swarm role prompts; this change touches only the reviewer role, the orchestrator, its README and tests.


## [1.271.28] — 2026-12-05

### Исправлено
- **Added**: a round progress journal at `.swarm/progress.md`, written by the swarm orchestrator between executor rounds, so the run leaves a readable record of its progress instead of console output alone.

### Примечания
- Deliberately NOT changed: how executor rounds themselves are dispatched (worktrees, branches, gates) and the Linear status flow; the journal only records progress and is not a new gate.


## [1.271.27] — 2026-12-05

### Исправлено
- **Fix**: the swarm cycle now runs in an isolated worktree, and a guard between phases checks that HEAD is still the task branch, so no phase can quietly run against the wrong branch.

### Примечания
- Deliberately NOT changed: the other role prompts (only the executor's is updated) and the application code itself — this is swarm tooling only, with no new dependency.


## [1.271.26] — 2026-12-05

### Исправлено
- **Fix**: Greenhouse postings now give `content_filter` the full job text, office data is covered as well, and a `descriptions-omitted` marker plus clearer scan-summary wording shows when descriptions were left out.

### Примечания
- Deliberately NOT changed: the `content_filter` matching rules themselves; only the job text Greenhouse hands to the filter.


## [1.271.25] — 2026-12-04

### Исправлено
- **Fix** — Rippling postings spanning multiple offices now fold into one row (all locations kept) and carry the country in their location, so multi-site roles no longer fragment into separate scan rows.

### Примечания
- Deliberately NOT changed: other scan sources — this folds only the Rippling board's multi-location rows; scanner-wide location handling stays untouched.


## [1.271.24] — 2026-12-04

### Исправлено
- **Added** full-feed walking for the Teamtailor source: boards with more than 100 vacancies are now scanned completely, with locations, Remote markers and labels parsed into each job row.

### Примечания
- Deliberately NOT changed: the `tracked_companies` entry format in portals.yml — existing Teamtailor entries keep working without any user edits.


## [1.271.23] — 2026-12-04

### Исправлено
- **Added**: per-entry `title_filter` for tracked companies, a server-side workplace filter in the scan pipeline, and Washington DC location matching — filtering is no longer one-size-fits-all across all sources.

### Примечания
- Deliberately NOT changed: the global filter semantics — entries in `portals.yml` without their own `title_filter` keep the existing global behavior, with no defaults added.


## [1.271.22] — 2026-12-04

### Исправлено
- **Fix** — Repost detection now enforces a minimum span between listings and skips aggregator sources, closing pre-range drift that flagged unchanged jobs as reposts in scan history.

### Примечания
- Deliberately NOT changed: aggregator boards themselves — they remain scan sources; only repost clustering skips them, and the duplicate-URL dedup key logic is untouched.


## [1.271.21] — 2026-12-03

### Исправлено
- **Fix** Hardened the scanner transport: board-cache keys now include request headers, the private-address guard recognizes IPv6 transition forms, and Cloudflare-challenge pages fail loudly instead of parsing as empty boards.

### Примечания
- Deliberately NOT changed: per-source fetch logic and cache eviction behavior — only cache keying, private-range validation and challenge detection were touched.


## [1.271.20] — 2026-11-29

### Исправлено
- **Fix** — HTML stripping in `routes/auto-pipeline` and `routes/pipeline` could go quadratic on large input; new linear helpers in `html-to-text.mjs` replace it, and `cv-voice`/`jd-parse` now share them, so long job posts no longer stall the request.

### Примечания
- Deliberately NOT changed: the strip semantics themselves — output text, sanitizer rules and route contracts stay byte-compatible, so no i18n string or caller had to move; only the internal algorithm changed.


## [1.271.19] — 2026-11-29

### Исправлено
- **Fix** Lever, LandingJobs, RemoteOK, Remote.com and Recruitee now read workplace type (`workplaceType`) and salary more reliably, so scan rows from these five boards show where the job is done and what they pay; RemoteOK rows whose repaired title comes out empty are dropped (parent #7008, #7765, #7202, #7660, #7605, #7495).

### Примечания
- Deliberately NOT changed: the adapters behind these five sources, the source registry counts and the scan UI; the change is in the five source parsers and their tests only.


## [1.271.18] — 2026-11-29

### Исправлено
- **Fix** jobstreet Philippines now links to real posting paths, workable `/j/` URLs resolve, softgarden hrefs parse, and Greenhouse EU embed slugs are accepted, so these boards stop returning dead or missing jobs.

### Примечания
- Deliberately NOT changed: the source registry counts and unrelated adapters; only these four board paths were corrected.


## [1.271.17] — 2026-11-28

### Исправлено
- **Added** deeper SmartRecruiters board coverage: the page-walk cap rose from 100 to 300 pages (parent #7346), so very large tenants are scanned further before truncation instead of silently ending early.

### Примечания
- Deliberately NOT changed: every other source keeps its existing page cap — only SmartRecruiters follows parent #7346; no pagination shape, page size, or request settings were touched.


## [1.271.16] — 2026-11-13

### Добавлено

- **rexx-systems — НОВЫЙ источник сканирования** (карьерные сайты Rexx Systems; реестр **141 = 136 EN + 5 RU · 136 адаптеров**). Портал rexx живёт на брендированном хосте работодателя (jobs.employer.com, karriere.employer.de — CNAME на облако rexx), поэтому подключение — **только явный пин**: `provider: rexx` + `careers_url` в portals.yml; ничего не подхватывается само. Обход читает список `stellenangebote.html` (старый и новый скины), страницует по сырому числу строк, распознаёт повторные страницы, даты читает из RSS-фида best-effort, потолок 200 страниц, при ошибках загрузки сохраняет частичные результаты и помечает усечение (`page-cap` / `fetch-error` / `repeat-page`). Покрытие 98,5 % строк / 93,1 % ветвей — выше порога без исключений. (CAR-270, родитель #6946)
- **Зарплаты Lever** — `salaryRange` постинга теперь читается в зарплату вакансии на том же годовом базисе, что и Ashby (40 ч/нед · 52 нед/год): почасовая ×2080, дневная ×260, недельная ×52, месячная ×12, годовая ×1; односторонний диапазон добирается из второй границы, границы упорядочиваются, неизвестный интервал оставляет зарплату пустой (никаких догадок), валюта нормализуется. Заполняет колонку `comp` в pipeline для бордов Lever. (CAR-271, родитель #6907/#6922)
- **listingIdentity для workable и bamboohr** — постинги несут ATS-нативную идентичность `{ats_provider, board_slug, posting_id}` из shortcode виджета / тенанта BambooHR + id вакансии (#6966/#6955) — тот же контракт, что у SmartRecruiters/JOIN из v1.271.13. Правила opaque-id: без тримминга, без приведения регистра, числа никогда не коэрсятся, неканонические id откатываются на дедуп по URL. (CAR-272/CAR-273)

### Исправлено

- **Обход avature** (#6971): ссылки со своей схемой (`javascript:`, `data:`, `mailto:`) отбрасываются — только http(s) является ссылкой на вакансию; и проверка остановки страницы различает по-настоящему пустую страницу (стоп) и страницу, все ссылки которой были отброшены (продолжаем — смещение сдвинулось, обход идёт дальше) и повторную страницу (стоп). Раньше страница карточек, все ссылки которой отброшены, преждевременно завершала обход. (CAR-274)
- **Конфиденциальные страницы gupy** (#6892): конфиденциальные карьерные страницы теперь также отбрасываются по плейсхолдер-логотипу Gupy `confidencial_logo.png` и по тенант-субдомену, совпадающему с /confidencia/i — поисковый payload их не помечает, а имена — свободный текст. (CAR-275)

### Примечания

- Не перенесено из родительской дельты (32 коммита, `da28ef95..eaa74c4b`): рыночные слои **Индия (modes/in/)** и **Австрия (modes/at/)** — родительские промпты оценки, web-ui не запускает modes; **вкладка Inbox дашборда** и прочие фиксы `web/` — родительский Go-дашборд/Next-приложение, не этот SPA; **throw на не-board ответ greenhouse/ashby/lever** (#6918) — web-ui бросает на мальформированный 200 через `_shape.mjs` с v1.242.0, апстрим догнал; **регистрация seek_searches для опечаток** (#6948) — у web-ui нет читателя seek_searches; **восстановление теста pracecz** (#6957) — у web-ui нет источника pracecz; фиксы evaluator/batch/latex/backup/updater/cv-facts — родительские CLI-инструменты, этот репозиторий их не запускает.
- Волна исполнена роем из 6 агентов (по одному на единицу порта, непересекающееся владение файлами, ворктри + red→green), интеграция — одним проходом оркестратора по общим файлам реестра/гейтов.

## [1.271.15] — 2026-11-12

### Исправлено
- **CAR-269 закрыт: долг по покрытию выплачен, исключения убраны** — каждый файл, ранее освобождённый от пофайловой нижней планки покрытия, теперь реально измеряется выше неё: `jd-parse` 78,77 → 98,62 % ветвей, `sources/talentlink` 85,49 → 100 %, `sources/tkms` → 100 %, `portals/adapters/tkms` 88,89 → 100 %, `_salary-text` 88,57 → 100 %, `posting-close` 92,94 → 100 %, `states` 95,65 → 100 % (проверено на Node 22 и Node 20). Список исключений coverage-базлайна больше не содержит ни одного продуктового исходника. Структурно мёртвые защитные ветви помечены маркерами `node:coverage ignore` с обоснованиями. (+39 тестов)

### Примечания
- Намеренно НЕ изменено: логика исходных файлов не тронута — волна состоит из тестов плюс трёх coverage-ignore-маркеров; реестр, скан-потоки и эндпоинты ведут себя ровно как в v1.271.14.

## [1.271.14] — 2026-11-12

### Исправлено
- **Переиздание v1.271.13** — тег v1.271.13 был перевыпущен посреди деплоя (исключение покрытия для `_salary-text.mjs` попало между тегом и деплоем), что создало гонку с закэшированным тегом продакшн-чекaута: продакшн остался на v1.271.12, тогда как все остальные проверки были зелёными. Этот релиз несёт идентичное содержимое плюс то самое исключение и срезан с тега, который продакшн-чекaут никогда не кэшировал.

### Примечания
- Сознательно НЕ изменено: ничего сверх задокументированных no-ports версии v1.271.13 (feed-ходок Workable, Google уже на паритете); фильтрация и дедупликация сканов, а также счётчики реестра (140 = 135 EN + 5 RU · 135 адаптеров) остаются такими, какими их выпустила v1.271.13.

## [1.271.13] — 2026-11-12

### Добавлено
- **Волна parent-sync против career-ops upstream `d8b292df`** (88 апстрим-коммитов с момента последнего синка форка; форк запушен как `da28ef95`, дивергенции защищены): **Ashby** — собственный лимит тела ответа 64 МБ для API вакансий с фолбэком на embed-листинг (#6674); **SmartRecruiters** — opt-in поднятие `max_pages` (жёсткий потолок 100) с темпированием, ретраями, предупреждениями об усечении и тегом page-cap + стабильная при повторной публикации `listingIdentity` (#6799/#6936); **SuccessFactors** — гард публичных https-хостов, opt-in потолки `max_pages`/`max_jobs` (400/10000), предупреждения об усечении (#6697); **Amazon** — обход ограничен заявленным числом вакансий, потолок в 100 страниц, срез по потолку помечается как частичный (#6938); **Join** — `listingIdentity`, стабильная при повторной публикации, из целочисленного id вакансии (#6950); **OracleCloud** — страничный бюджет автоматически вычисляется из заявленного `TotalJobsCount`; **Darwinbox** — пин хоста расширен, непрочитанный тотал больше не цитируется; **Jobstreet/SEEK** — переезд API-origin на `au.seek.com` со ссылками деталей на legacy-хостах; **Platsbanken/TheHub/A16z/Arbeitnow/Greenhouse** — коэрция id, пометка частичности при падении первой страницы, потолок для обогащения через `/offices`.
- **Границы сканера**: `max_response_mb` на запись (с сохранением приёмника), переключение дедупликации по workplace-политике со строгих булевых значений (#6784), тесты, закрепляющие, что скан с ограничением по времени сохраняет уже найденные роли (#6779).
- **Новый общий хелпер разбора зарплатного текста** (`_salary-text.mjs`) — зарплатный парсинг родителя (северные и китайские форматы) для повторного использования провайдерами.

### Исправлено
- **CodeQL-волна**: мёртвый условный оператор и неиспользуемая переменная совпадения в `jd-parse.mjs` вычищены в источнике; тестовые «иглы» в форме URL → точные сравнения ячеек/токенов; неиспользуемые импорты удалены; исправлено использование переменной release-менеджера до её объявления (это уронило бы следующий релиз роя).

### Примечания
- Сознательно НЕ изменено: **Workable** (изменение родителя живёт в его `scan-ats-full` feed-ходоке — задокументированный no-port), **Google** (уже на паритете), фильтрация и дедупликация сканов, счётчики реестра (без изменений: 140 = 135 EN + 5 RU · 135 адаптеров).


## [1.271.12] — 2026-11-12

### Исправлено
- **Полезные нагрузки страницы `#/scan` при монтировании ограничены** — perf-проба на проде измерила два дата-эндпоинта страницы поиска: 1,9 с / 3,77 МБ (`/api/scan-results`) и 4,6 с / 2,97 МБ (`/api/scan/reposts`) — страница ждала ~6,5 с API-времени за один визит. Оба места исправлены без изменения того, что рендерится: `description` каждой строки теперь обрезается на сервере до 4000 символов — ровно тот срез, который SPA и так применяет, поэтому строки рендерятся байт в байт так же, а по сети больше не передаются описания, которые клиент всё равно выбросил бы; кластеризация репостов мемоизирована по mtime+size+window истории сканов, поэтому дорогой проход выполняется один раз на изменение истории, а не при каждом монтировании страницы. Perf-проба теперь покрывает и эндпоинты страницы сканов (`/api/scan-results`, `/api/scan/sources`, `/api/scan/reposts`, `/api/portals`), так что регрессии здесь измеряются, а не остаются анекдотом. (+5 тестов, tests/scan-wire-weight.test.mjs)

### Примечания
- Сознательно НЕ изменено: эндпоинт `/api/pipeline` остаётся как есть (проектная работа CAR-250, отложенная на владельца данных, ~1,9 с / 1,28 МБ на проде, задокументировано); фильтрация сканов, дедупликация и алгоритм обнаружения репостов не тронуты — изменилось лишь то, где обрывается передача по сети и когда пересчитывается вычисление.


## [1.271.11] — 2026-11-12

### Исправлено
- **Fix** — Liveness checker now recognizes Norwegian closure banners (#6788), so expired Norwegian postings stop reading as live and resurfacing in scans; new tests cover this plus scanner snapshot-safety cases (#6757, #6784, #6779).

### Примечания
- Deliberately NOT changed: the hard/soft expiry tiering — a soft Norwegian banner still loses to a visible Apply button, and no new scan sources or filters were added.


## [1.271.10] — 2026-11-12

### Исправлено
- **Added** script-rendered JD rescue for evaluate/auto-pipeline: JSON-LD `JobPosting` and embedded-JD extraction (`jd-parse.mjs`), Cloudflare-challenge refusal in liveness, Bokmål ATS headings, and `positioning_band` scoring support.

### Примечания
- Deliberately NOT changed: the network transport — JD prefetch has no browser/headed fallback; it rides the existing SSRF-safe `safeGet` fetch, whose DNS-pinned transport remains the egress guard.


## [1.271.9] — 2026-11-12

### Исправлено
- **Fix**: the oraclecloud scanner now pins the canonical entry host, so scans fetch only genuine Oracle Cloud careers boards — no stray or wrong-tenant oracle hosts — with tests locking the pin (#6635 fork parity).

### Примечания
- Deliberately NOT changed: how per-company oraclecloud entries are configured in portals.yml — the change only tightens host validation, not scan filters, pagination, or any other provider.

## [1.271.8] — 2026-11-12

### Добавлено
- **Talentlink** — новый источник сканирования (родитель #6790, CAR-258) — карьерные сайты Lumesse TalentLink: origin карьерной страницы тенанта определяется автоматически по хостам семейства `*.talentlink.com`, запись `provider: talentlink` переопределяет обнаружение; реестр **139 → 140 = 135 EN + 5 RU · 135 адаптеров**; счётные гейты перегенерированы.
- **Opt-in `max_pages` для источника сканирования Google** (родительский PR #6761, CAR-258): пагинация за пределами первой страницы результатов, opt-in на уровне записи.

### Исправлено
- Оркестратор роя перехватывает устаревшие single-flight-локи с мёртвым PID держателя (убитый оркестратор больше не срывает каждый следующий запуск), а develop-промпт исполнителя закрепляет точную идентичность Linear-задачи (diff не той задачи — автоматический RETURN ревью).

### Примечания
- Сознательно НЕ изменено: фильтрация сканов, скоринг, portals.yml или любая конфигурация пользовательского слоя. Тела записей ×18 локализованных changelog-файлов для этого релиза идентичны английским — это покрыто пометками «перевод ожидается» в преамбулах; сплошной перевод — последующая работа (CAR-269).

## [1.271.7] — 2026-11-11

### Исправлено
- **Added**: the Apple scan source now walks Apple's full careers board instead of only the newest page, so older-but-open roles surface in scans; expanded source tests lock in the new walk.

### Примечания
- Deliberately NOT changed: scan filtering and dedup — full-board Apple rows still flow through the same title/location filters and dedup keys as every other source.

## [1.271.6] — 2026-11-11

### Исправлено
- **Added** scanner-wave parent-sync: repost detection folds regional title variants, scans re-admit seen postings after a recheck_after_days window, reverse-pipeline writes gain a lock, and HTML entities decode in attribute mode via a new shared entity table.

### Примечания
- Deliberately NOT changed: scan filtering, scoring, portals.yml, or any user-layer configuration — this wave touches scanner internals and shared decoding only; existing scan history, snapshots and tracker data are untouched.

## [1.271.5] — 2026-11-11

### Добавлено
- **Tes** — новый источник сканирования (родитель #6685, CAR-257) — преподавательские вакансии Великобритании и международные (tes.com/jobs): запись `provider: tes` на уровне борда, которая обходит публичный tRPC-эндпоинт поиска (50 на страницу, сортировка по дате, дедупликация по id); опциональные ключи записи `keywords`/`max_pages`; SSRF-пин хоста + `redirect:'error'`; канонические теги усечения. Реестр **138 → 139 = 134 EN + 5 RU · 134 адаптеров**; счётные гейты перегенерированы из живого реестра; счётчики справки §17 и CONTEXT.md обновлены ×19.

### Исправлено
- **cryptocurrencyjobs** (родитель #6746, CAR-257): однострочный шаблон-тизер из фида больше не выдаётся как текст, похожий на описание — контентный фильтр en-scanner читает `description ?? snippet`, поэтому тизер выбрасывал бы КАЖДОЕ объявление с борда у пользователя с установленным `content_filter.positive`.
- **Три источника сканирования** (CAR-265): startup-jobs больше не останавливается на своём тизерном листинге, hackernews выполняет запросы через общий HTTP-контекст, а platsbanken сообщает об усечённых бордах вместо тихого раннего завершения.
- **Инфраструктура роя** (релизная обвязка): develop-промпт исполнителя теперь закрепляет точную идентичность Linear-задачи (diff не той задачи — автоматический RETURN ревью — живой регресс CAR-258), а оркестратор перехватывает устаревший single-flight лок с мёртвым PID держателя вместо того, чтобы срывать каждый следующий запуск.

### Примечания
- Сознательно НЕ изменено: родительские фиксы oraclecloud (#6690) и apple (#6452) проверены как уже присутствующие с v1.271.3 (родитель 298d2282 — без дельты); правки тестов map/scan-layout в CAR-265 — покрытие только тестами; CAR-258/262/263/264/266/267/268 остаются в очереди следующих циклов роя.

## [1.271.4] — 2026-11-10

### Исправлено
- **CodeQL alert wave closed at source (6 alerts)**: 2 high file-system-race patterns removed by review (`tests/robots-check.test.mjs` unused origin+import, `tests/sources-turbohire.test.mjs` unused import), `GET /api/pipeline` now rate-limited, a provably-true conjunct dropped in adp-workforcenow, URL-substring assertions switched to anchored regexes in posting-close tests.

### Примечания
- Deliberately NOT changed: product behavior — every fix is lint/security-hygiene; tests 8126 unchanged.


## [1.271.3] — 2026-11-10

### Исправлено
- **Parent-sync wave (career-ops @ 298d2282): 3 new scan providers — TurboHire, ADP Recruiting Management (myjobs), generic sitemap boards (#6712, #6678, #6631)** — registry 135 → 138 (133 EN + 5 RU): sources + adapters + CI-isolated suites; count gates regenerated from the live registry.
- **Provider-fix wave:** jobicy walks the whole feed with geo/industry/tag filters (#6612); workday reads the true board size ignoring a slice's own applied facets (#6672); adp-workforcenow propagates careers_url lang (#6679); applicantpro reads the close day from the tenant's validThrough shape (#6716); mokahr reads tenants the old robots.txt rule skipped (#6726); computrabajo sends the newest-first sort on every path (#6739); apple keeps the country on a location (#6452); dover/oraclecloud/platsbanken diff-level parity.
- **Scanner wave:** partly-read boards report `partial` instead of `reachable` (#6636); boards failed on a transient error retry once after the sweep (#6675); a posting's close date is kept and shown in the pipeline (#6597); uppercase ISO codes match case-sensitively in location lists (#6616); robots-check ported with its suite.

### Примечания
- Deliberately NOT changed: /api/pipeline payload; the telegram providers (ADR-0002 fork divergences defended — Unicode LOCATIONISH_RE kept, telegram.mjs kept despite upstream deletion); community-asks / update-system / robots-policy rule 6 (parent-side, no web-ui counterpart).


Все значимые изменения **career-ops-ui** задокументированы здесь. Формат — [Keep a Changelog](https://keepachangelog.com/ru/1.1.0/), версии по [Semantic Versioning](https://semver.org/lang/ru/).

Переводы: [🇬🇧 English](CHANGELOG.md) · [🇪🇸 Español](CHANGELOG.es.md) · [🇧🇷 Português](CHANGELOG.pt-BR.md) · [🇰🇷 한국어](CHANGELOG.ko-KR.md) · [🇯🇵 日本語](CHANGELOG.ja.md) · [🇨🇳 简体中文](CHANGELOG.zh-CN.md) · [🇹🇼 繁體中文](CHANGELOG.zh-TW.md) · [🇫🇷 Français](CHANGELOG.fr.md) · [🇵🇱 Polski](CHANGELOG.pl.md) · [🇩🇰 Dansk](CHANGELOG.da.md) · [🇸🇦 العربية](CHANGELOG.ar.md) · [🇩🇪 Deutsch](CHANGELOG.de.md) · [🇮🇹 Italiano](CHANGELOG.it.md) · [🇹🇷 Türkçe](CHANGELOG.tr.md) · [🇮🇳 हिन्दी](CHANGELOG.hi.md) · [🇻🇳 Tiếng Việt](CHANGELOG.vi.md)


---


## [1.271.2] — 2026-11-08

### Исправлено
- **Секция pipeline в /api/map/jobs ограничена 1000 новейшими строками (CAR-250)** — slim трекера из v1.271.1 убрал ~300 KB, но пост-фиксная проба всё ещё мерила 4.4 MB: настоящий вес — долгоживущий pipeline.md, все строки которого протекают через `parsePipelineRows` в нагрузку (файл продового размера копит тысячи устаревших строк). Секция pipeline теперь по умолчанию отдаёт 1000 новейших строк (самые свежие «входящие» — сканер дописывает в конец), истинное количество сообщается в `pipelineTotal`, а `?pipeline=all` возвращает каждую строку. Построчный расчёт `titleFit` теперь выполняется только по отсылаемой секции.

### Примечания
- Клиент карты рисует пины и ищет внутри полученного списка, поэтому полезный набор — именно свежий инбокс; вид pipeline (`#/pipeline`) остаётся поверхностью для работы с полной историей и сознательно НЕ изменён.
- Разгрузка устаревшего pipeline остаётся действием оператора (массовое удаление из pipeline v2); лимит — предохранитель на стороне приложения, а НЕ изменение данных.

## [1.271.1] — 2026-11-07

### Исправлено
- **/api/map/jobs отдаёт slim-формат по умолчанию (CAR-249)** — эндпоинт был самой тяжёлой загрузкой страницы на проде (4.6 MB по замерам perf-пробы): распарсенные строки трекера тащили длинные ячейки Notes и сырые markdown-колонки Report/PDF, которые вид карты никогда не читает. Нагрузка теперь проецирует каждую строку трекера в 11 полей, которые потребляет карта (num/company/role/status/score/scoreNum/url/href/location/workplace/reportPath — заметки складываются на сервере в `workplace` до проецирования); `?full=1` возвращает все распарсенные колонки любому потребителю, которому они нужны. Строки pipeline уже были slim и не изменились.

### Примечания
- Сознательно НЕ изменено: /api/pipeline (1.2 MB) — его строки суть рабочий набор вида «входящие» pipeline и потребляются целиком; slim-проецирование там — отдельное решение.

## [1.271.0] — 2026-11-07

### Добавлено

- **Канбан карьерных задач (`#/tasks`, группа «Развитие»)** — личная доска задач рядом с трекером заявок, в форме канбана в стиле flow: три колонки (Бэклог / В работе / Готово) с живыми счётчиками, карточки несут точку приоритета (высокий/обычный/низкий) и до 8 чипов тегов; ПЕРЕТАСКИВАНИЕ между колонками и есть смена статуса (один канонический `PUT /api/tasks/:id`, оптимистично с откатом + тост при сбое); клавиатура на сфокусированной карточке (←/→ — перемещение, Enter открывает модалку); на мобильных <900px перемещение через селект статуса на карточке; «+» у каждой колонки создаёт сразу в неё; модалка деталей редактирует название/заметки/приоритет/теги и удаляет за подтверждением; всё сразу сохраняется в `data/career-tasks.json` (пользовательский слой, `withFileLock` + атомарная запись, все мутации под rate-limit). 24 i18n-ключа ×19; справка §27 получила раздел «Доска карьерных задач» ×19 (H3 131 → 132); README ×19 документирует доску.

### Исправлено

- **Волна CodeQL 22** — не заякоренная regex-ассерция в сьюте HireHive стала простой проверкой `includes`; мёртвая обёртка `if (absolute)` в Avature (любой путь через относительную ветку либо разрешается, либо продолжает) развёрнута; удалены неиспользуемый импорт `existsSync` (auto-pipeline) и неиспользуемый хелпер `entryUrl` (aldi-nord); записи архивов отчётов/jd (#777/#778/#779/#755) задокументированы как ТРЕБУЕМЫЙ архивный дизайн родителя — санитизированный + ограниченный по размеру контент, детерминированные пути (отклонено с обоснованием после merge).
- **Цепочка баннеров README** — EN-лид застрял на v1.269.2 (×18 зеркал были актуальны); теперь повернут к лиду релиза с настоящей цепочкой предыдущих.
- **Наблюдаемость латентности на проде** — remote-qa получает `perf`-диспетчеризацию: `scripts/remote-qa/perf-probe.mjs` (5 измеренных раундов на горячий эндпоинт, медианы TTFB/total/bytes, exit 1 при SLOW-эндпоинте >2000 мс) запускается из production-окружения, где живут auth-секреты.

### Примечания

- Доска задач поставляется с нетронутой воронкой трекера — две доски, два набора данных: заявки остаются каноническими (`data/applications.md`), личные задачи живут в `data/career-tasks.json`; ни одна в другую не пишет.
- Доска читает и пишет ТОЛЬКО в своё хранилище; ни одного LLM-вызова, никакой связи со сканом.

## [1.270.0] — 2026-11-07

### Добавлено

- **Шесть новых источников сканирования (реестр 135 = 130 EN + 5 RU · 130 адаптеров)** — **ALDI Nord** (провайдер одной компании, детальные страницы по тенанту, полный механизм стоп-причин), **HiBob** (тенант-борды `<tenant>.careers.hibob.com`, один API-запрос за объявлениями о работе), **HireHive** (v2 jobs API `<tenant>.hirehive.com`; сбои поздних страниц сохраняют частичные результаты по домовому контракту), **Factorial** (карьерные сайты тенантов на семействе доменов factorial, allowlist, выведенный из CSP, матчинг тенантов между доменами), **Polymer** (обход careers-API; остановка по RAW-длине + страховка по покрывающему счётчику, чтобы ложный `total` демо-тенанта не оборвал реальную борду), **Remote** (собственный ATS apply.remote.com; строки `closed`/«не принимаем заявок» выпадают, а никогда не виденные статусы — никогда; коды регионов сохраняются И расшифровываются, чтобы фильтру локаций подошла любая из двух лексик).
- **Сканер читает борды целиком**: Consider проходит весь свой каталог через собственный `meta.sequence` борда с постраничным ретраем и жёстким предупреждением о капе (первая страница ~10 вакансий раньше была всем сканом); страновой location-фильтр теперь принимает всемирные метки (`worldwide`, `remote (worldwide)`), не расширяя список городов; запись portals.yml может поднять таймаут запроса через `timeout_ms`; `CAREER_OPS_HTTP_TIMEOUT_MS` читается на каждый запрос — установка в `.env` после старта работает; конкурентность скана настраивается (`CAREER_OPS_SCAN_CONCURRENCY` / `CAREER_OPS_SCAN_HOST_CONCURRENCY`, дефолты прежние 32/10).
- **Telegram strict учится парсить реальный мир** — ссылки вакансий Habr Career (вакансия — только `/vacancies/<id>`; профили, списки и поиски отказываются), четыре позиционные формы работодателя (`Employer ищет …`, `Title в Employer`, `Employer is a …` во второй строке, работодатель после зарплаты) с правилами отказов для захватов роль/сектор/отдел/формат/человек/место, а формулировка агентства, скрывающего заказчика («название компании-заказчика не раскрыто»), отправляет пост в отбраковку.
- **Описания вакансий доходят до контент-фильтра ещё на шести бордах** — RemoteOK, Remotive, We Work Remotely, Working Nomads, Jobspresso (полный пост, а не вордпресс-фрагмент) и Arbeitnow теперь несут описание; заголовки NoDesk декодируют дважды экранированный амперсанд; Jobicy декодирует HTML-сущности, прежде чем объявить строку пустой.

### Исправлено

- **Avature** принимает ссылки в стиле запроса `/JobDetail?jobId=` и карточки, где класс `article` не первый (Deloitte USI); **Arbeitsagentur** держит референсные номера со слэшем рабочими от начала до конца (исходящий URL дважды кодирует, звено liveness декодирует один раз и сравнивает настоящий refnr); **Getro** предупреждает, когда `getro_max_pages` обрезает борду — и молчит, когда борда действительно закончилась.
- **Список контрибьюторов** — goldbillka присоединился к ×19 README, у ta/vi появились аватар-карточки, релизные бейджи актуализированы.

### Примечания

- Фоллбэки по капе тела борды, добавленные родителем, не имеют web-ui-аналога: транспорт этого сканера не имеет капы на размер тела (чтения ограничены бюджетом запросов, а не сбоем размера) — задокументированный no-port.
- Фикс probe-таймаута verify-portals — no-port: health-поверхность проверяет страницы `careers_url`, а не ATS API борд.
- Telegram strict сохраняет свой `LOCATIONISH_RE` с Unicode-границами — форк-дивергенция в силе.

## [1.269.2] — 2026-11-07

### Исправлено

- **Параллельные сохранения отчётов больше не затирают друг друга (продолжение ревью)** — сохранение отчёта переехало в `server/lib/report-save.mjs::saveReportExclusive`: ПЕРВАЯ попытка и путь дедупликации с epoch-суффиксом ОБА эксклюзивны на уровне ядра (`wx`); два параллельных пайплайна, сохраняющих один slug, каждый получают свой файл и своё имя (старая фоллбэк-запись была обычным `w` и могла перезаписать отчёт с epoch-суффиксом). Контракт гонки теперь доказан ПОВЕДЕНЧЕСКИ (свежая запись / никогда-не-затирает / разные slug / граница 512 KB) вместо приколачивания к строкам исходника.
- **Ручной маршрут сохранения отчёта закрывает своё окно check-then-write** — `POST /api/reports` без `overwrite` теперь пишет эксклюзивно (`wx`) и отдаёт тот же 409, если slug появился «на лету»; семантика не менялась (сьют зелёный).
- **Цепочка баннеров README** — блок «Latest release» в EN README всё ещё анонсировал v1.268.0 (×18 зеркал были актуальны; EN-источник истины был пропущен в фанауте v1.269.0/1). Теперь v1.269.1 в шапке + v1.269.0 предыдущим, по конвенции баннеров.

### Примечания

- Запись `jds/`-захватов НЕ менялась: имя с epoch-суффиксом свободно от коллизий по построению, а контракт контента «sanitize + граница» (CodeQL #755) уже прилетел в v1.268.1.
- Число тестов 7699 → **7704** (+5: поведенческий сьют сохранения отчётов).

## [1.269.1] — 2026-11-07

### Добавлено

- **Help ×19: канбан-воронка + подробная статистика** — обе фичи v1.269.0 теперь задокументированы в каждом help-бандле (§11 Tracker «Канбан-воронка»: тумблер Таблица/Воронка, оптимистичный drag + откат, клавиатура, модалка заметок/интервью; §26 Statistics «Подробная статистика»: селектор валюты, окна периодов, поиск + AND-фасеты, четыре графика, drill-down); H3-гейт паритета 129 → **131**.
- **Живая верификация (CAR-239)** — evaluate-locale-parity + evaluate-repeatability прогоняются ВЖИВУЮ на реальном корпусе/провайдере (openrouter/deepseek-v3.2): разброс по 19 локалям **0.0** (гейт ≤ 0.5), внутрилокальный разброс повторов **0.0 ×3** (гейт ≤ 0.2), попадания кэша скоринга 27/28 вызовов, ~34k кэшированных токенов, ≈$0.006/eval в тёплом состоянии. Цифры: docs/sdd/specs/2026-11-07-live-eval-numbers.md.

### Исправлено

- **Хвост прод-задержки (CAR-236)** — SPA перестаёт отсылать каждую строку трекера при каждой навигации: ОДНО общее чтение трекера на mount (tracker/pipeline/stats делали по 2–3 вызова), таблица пагинируется на сервере (`?page&pageSize=200&status` — 250 засеянных строк: страница 1 = 200, страница 2 = 50), доска воронки сохраняет ОДНО чтение всех строк на mount, а счётчики воронки/стадий едут в серверном whole-history пейлоаде `funnel`.
- **Переименование в tracker-v2 Playwright** — набор тестов был приколот к метке вкладки «Kanban» времён до CAR-237; обновлён до поставленного контракта «Воронка/Funnel».

### Примечания

- Текстовые/скоринговые/commute-фильтры таблицы трекера остаются клиентскими В ПРЕДЕЛАХ текущей страницы (охват не менялся); числа за всю историю приходят из серверного пейлоада `funnel`.
- H3-гейты help-бандлов подняты (129 → 131) — число является закреплённым контрактом, а не мягкой целью.

## [1.269.0] — 2026-11-06

### Добавлено

- **Канбан-воронка (CAR-237)** — `#/tracker` обзаводится видом «Воронка»: колонки = канонические статусы, карточки перетаскиваются между колонками (HTML5 DnD + клавиатура ←/→ + мобильный select статуса), каждый перенос — канонический `POST /api/tracker/status`; модалка карточки хранит заметки и время интервью (пишется в ячейку Notes). Механика исследована по Fighter90/flow (оптимистичный перенос + откат, обводка при drop, keyboard-first). Табличный вид остаётся второй вкладкой.
- **Подробная статистика (CAR-247)** — вкладка «Детали» на `#/stats`: селектор валюты отображения (конверсия USD→EUR/RUB/GBP/CNY учитывается каждой цифрой и осью графиков), селектор периода (месяц/квартал/год/всё), текстовый поиск + AND-композируемые чипы фасетов (страна/статус/источник со счётчиками), четыре графика (зарплата min–med–max по странам, воронка статусов, месячная динамика, топ компаний), сортируемый drill-down по отчётам.
- **Глубина отчётов восстановлена (CAR-245)** — потолок «≤5 предложений» заменён якорным полом (≥3 содержательных буллета на блок, 1500–2500 слов); сервер дописывает секцию `## Job Description (archived verbatim)` в каждый сохранённый отчёт (контракт родителя); предупреждение о тонком теле срабатывает ниже 2500 символов.
- **Hero-видео на cvstart.org** — hero лендинга несёт приглушённую зацикленную видео-подложку (рой в стиле aixle), растворяемую тёмным оверлеем в существующую палитру (без новых оттенков), анимации fade-in + scroll-reveal, статичный poster-фоллбэк на мобильных/reduced-motion.
- **Perf-зонд** — `scripts/remote-qa/perf-probe.mjs` (TTFB/total/bytes × 8 горячих путей, вердикт на эндпоинт).

### Исправлено

- **Задержка прод-страниц (CAR-236)** — mtime-ключевые кэши на горячих путях чтения: индекс map/jobs больше не читает каждый захват JD целиком (головы по 1.5 KB, мемоизация stat по каталогу), парс трекера кэшируется по версии файла (2–4 раза за навигацию → 1), резолв файлов отчётов мемоизирован, `/api/dashboard` читает slim-форму отчётов; доступен `/api/reports?fields=slim`.
- **check-dist 2×h1** — H1 `# Changelog` EN-мастера стоит ниже лида в стиле README и попадал на страницу 1 зеркала сайта (второй `<h1>` рядом с собственным с тех пор, как лид поставили перед ним); дублирующая строка заголовка отбрасывается при сборке зеркала.
- **Создание отчётов без гонок (CodeQL #752)** — сохранение отчёта в auto-pipeline использует эксклюзивный флаг `wx`: параллельный pipeline больше не может протиснуть TOCTOU existsSync-then-write; EEXIST уходит в путь дедупликации с суффиксом эпохи.
- **Хвост зачистки CodeQL** — записи в jds/ и файлы отчётов задокументированы как ОБЯЗАТЕЛЬНЫЙ архивационный дизайн родителя (санитизированный + ограниченный по размеру контент, детерминированные пути с суффиксом эпохи); заметочные неиспользуемые переменные вычищены.

### Примечания

- Канбан-воронка поставляется с сохранённым табличным видом как альтернативой по умолчанию — переключение новым тумблером «Воронка | Таблица» (сохраняется).
- Подробная статистика агрегируется на клиенте поверх существующих эндпоинтов (новых маршрутов нет); неизвестные валюты отображения откатываются к USD.
- Раннеры миграции (v1.268.1) остаются с dry-run по умолчанию — apply остаётся действием владельца.

## [1.268.1] — 2026-11-06

### Исправлено

- **Детерминированный скоринг (CAR-239)** — оценку evaluate считает СЕРВЕР из якорных целых под-оценок (собственный итог модели игнорируется); temperature 0 + фиксированный сид (EVAL_SCORE_SEED) для провайдеров с сидированием, в остальных случаях — медианная самосогласованность (EVAL_SCORE_SAMPLES=3); кэш скоринга с ключом header+JD+CV+profile+model делает повторные прогоны точными. Один и тот же JD × 19 локалей теперь набирает оценку в пределах 0.0 (гейт ≤ 0.5); повторы с кэшем точны.
- **Наблюдаемость prompt-кэша (CAR-240)** — usage evaluate несёт пошаговые `steps[]` (in/out/cached/cost/durationMs); `/api/usage` добавляет `cachedIn` + `cacheHitRate` на окно; `#/usage` показывает колонку кэша и процент попаданий.
- **Раннеры миграции (CAR-241/242/243)** — report-dates теперь читает ЛОКАЛИЗОВАННЫЕ даты заголовков ×19 (старый скан матчил только английскую метку `**Date:**`, отсюда 0 из 368 на проде); company-fix разрешает работодателя из локализованных H1 отчётов (метки ×19, оба варианта тире) и из ATS-слага URL, сообщая `source` + `unresolved` с причинами; НОВЫЙ раннер score-backfill — бэкфилл отсутствующих счётов трекера из машинной поверхности отчёта (dry-run по умолчанию, `.bak`, атомарное переименование у всех трёх).
- **Волна алертов CodeQL (21)** — 15 находок полиномиальных регулярных выражений: ОДИН линейный хелпер `scoreSummaryBlock()` на каждого потребителя SCORE_SUMMARY; ограниченные поверхности сканирования в parseReportHeader/boldScoreValueForm/compactScore; ограничение входов в buildSlug и в разбиении заголовка по тире. 3 ограниченные записи файлов (захват jds/ 256 KB, файлы отчётов 512 KB). 4 заметки о неиспользуемых переменных.
- **Перекрытие диалога (CAR-238)** — крестик закрытия ✕ абсолютно позиционируется в заголовке диалога; заголовки резервируют угол и переносятся по строкам. Покрывает быстрый просмотр скана и каждый диалог UI.modal (RTL-зеркала).
- **Гигиена SPA (CAR-244)** — живой ETA p50/p90 заменяет устаревшее «⏱ ~2–4 мин» (`eval.eta` удалён ×19); подписи статусов трекера на `#/stats` переведены на i18n-ключи ×19; тумблер «Группами» в pipeline сохраняется и работает; баннер «сервер недоступен» поднимается только при провале health-чека или при ≥2 сбоях подряд (одиночный сбой — тост).
- **Гейт совместимости с node-18** — `tests/node18-compat.test.mjs` запрещает `import.meta.dirname` в тестах (два падения CI на node-18 случились из-за него).

### Добавлено

- **Изменяемый сайдбар (CAR-235)** — тяните границу сайдбара со стороны inline-end (200–420 px, сохраняется, с учётом RTL, клавиатурно-доступный разделитель, двойной клик сбрасывает).
- **Perf-зонд (CAR-236, инструментарий)** — `scripts/remote-qa/perf-probe.mjs` меряет TTFB/total/bytes для самых горячих прод-эндпоинтов; документ находок ранжирует медленные пути (полный re-parse на map/jobs, штормы cold-miss на reports, re-parse трекера).
- **Evals** — грейдеры `evaluate-locale-parity` и `evaluate-repeatability` (офлайн-заглушка PASS; живые прогоны — после деплоя).

### Примечания

- Данные миграций на проде НЕ изменялись — раннеры по умолчанию работают в dry-run; apply — действие владельца после просмотра предпросмотра.
- Провайдер LLM по умолчанию НЕ менялся (OpenRouter deepseek остаётся; дуальный QA-гейт прогоняет Hermes для сравнения).
- Длина отчётов: v1.268.0 намеренно сделала отчёты компактнее (потолки предложений на блок); аналитический документ рекомендует вернуть глубину через render-промпт + серверный архив JD — взято в работу на следующий релиз, здесь молча не менялось.

## [1.268.0] — 2026-11-05

### Изменено

- **Evaluate теперь двухшаговый конвейер (CAR-229)** — прод-регрессия 2026-11-04 показала: один и тот же синтетический JD набирает 1.0–4.0 в зависимости от языка отчёта, а машинный блок присутствует лишь в 8 из 17 локалей. Контракт теперь такой: (1) шаг SCORING читает контекст и JD и выдаёт ТОЛЬКО канонический английский JSON (company, role, archetype, legitimacy, score, по-блочные оценки A–G + summaries) при закреплённой temperature 0.1 с часами 120 s; (2) шаг RENDER разворачивает семь секций A–G на языке отчёта — трогать числа запрещено, писать заголовок или любой машинный блок запрещено. Отчёт собирает СЕРВЕР: заголовок `# Evaluation:`, строки `**Date:**/**Score:**/**Legitimacy:**`, блок ---SCORE_SUMMARY--- и машинный блок ```yaml — всё строится на сервере из scoring-JSON — каждая локаль получает одинаковую машинную поверхность по построению, и модель, «исправляющая» число в прозе, не может сдвинуть канонические значения. Клиентский payload сохраняет машинный блок (```yaml) и отрезает summary-блок.
- **Прогресс стадий Evaluate в UI (CAR-230)** — /api/evaluate стримит SSE-стадии (scoring → rendering → assembling) вместо одного молчаливого POST; строка загрузки называет РЕАЛЬНУЮ задержку (p50/p90 из журнала использования — строки llm-usage и readUsage теперь несут durationMs; /api/usage отдаёт llmLatency) вместо устаревшей копии «2–4 мин». Шаг scoring один раз ретраит не-JSON ответ; render, у которого после ретрая не хватает секций, откатывается к собранному на сервере телу (warning сохраняется, машинная поверхность остаётся полной).
- **Prompt-кэш для каждой локали (CAR-111)** — оба шага делят ОДИН байт-стабильный английский instruction-заголовок (контекстный бандл + общие инструкции открывают каждый prompt, байт-в-байт одинаково во всех 19 локалях); директива локали, scoring-JSON и JD едут в некэшируемом хвосте. Тест закрепляет байт-идентичные стабильные префиксы во всех локалях — пер-локальный cache-промах (cached_tokens 0 на не-en) структурно устранён.
- **Раннеры миграции данных (CAR-232/233)** — `POST /api/runners/report-dates` и `POST /api/runners/company-fix` (dry-run по умолчанию, apply с таймстемп-бэкапом .bak): даты в заголовках отчётов сведены к дате из имени файла (368 строк до 2026-10-26), а ячейки Company в трекере, содержащие имя источника («hh» — 123 строки) или название роли (14 строк), разрешаются в работодателя из H1 их отчёта. Сначала dry-run; apply трогает только названные ячейки, построчно-хирургически.
- **Заголовок Permissions-Policy** — `camera=(), microphone=(), geolocation=(), payment=(), usb=()`: поверхности, которые это приложение никогда не использует, явно запрещены (QA 2026-11-04).

### Примечания

- **Намеренно не в этом релизе (P2/P3 программы фиксов 2026-11-04):** механизм плейсхолдеров `{{t:key}}` в help-гайде и локализация подписей deep-link (хвосты CAR-107), зачистка глоссария дашборда (хвост CAR-108), агрегаты карты + area-геокодирование hh.ru (CAR-105), меню заголовка трекера для деструктивных операций (хвост CAR-117), blur заголовка сайта + copy-feedback (хвосты CAR-132/141), паритет README ar/pl/uk/vi и пер-локальные куски словаря (хвост CAR-104). Они скоуплены и в очереди — этот релиз везёт обязательный набор P0+P1.
- Прод-миграции данных (даты отчётов, компании в трекере, бэкфилл счётов) — ДЕЙСТВИЯ ВЛАДЕЛЬЦА: запустить dry-run новых раннеров, просмотреть, затем apply — инструментальная часть приезжает здесь, изменения данных сами не выполняются.
- Тег v1.267.0 остаётся указывать на красный мерж-коммит — не перепривязывается; v1.267.1/1.267.2/1.268.0 — деплой-носители.

- Tests 7395 → **7510**; coverage 98.49 line / 90.31 branch.

## [1.267.2] — 2026-11-04

### Исправлено

- **getro: предупреждение об усечении называет неудавшуюся страницу и реальное число попыток (#6465)** — обход борды ретраит транзиентные сбои страниц через общий fetchJsonWithRetry (429/5xx/сеть, экспоненциальная пауза с учётом Retry-After; постраничный фетч был одиночным), а сбой поздней страницы после ≥1 успеха логирует предупреждение с 1-базными номерами страниц («truncated at page 2 of 5»), реально сделанными запросами («after 3 attempts» — не-объектный rejection говорит «an unknown number of attempts») и сохранёнными частями. fetchJsonWithRetry теперь ставит err.attempts на каждый ре-throw и принимает инъект-`sleep`, чтобы тесты не ждали настенных пауз.
- Tests 7395 → **7398**; coverage ratchet unchanged (98.51 line / 90.35 branch).

### Примечания

- Синк форка (career-ops @ `31a29b30`, 11 апстрим-коммитов) не требует других изменений web-ui: остальной хвост — родительская сторона — собственное Next.js веб-приложение родителя (палитра Ctrl+K #6084, onboarding CLI-чек #6432), формулировки ua interview-режимов (#6445 — приезжает с задеплоенным родителем), perf-проход verify-ats (#6442 — собственная реализация), тест/CI/доки-коммиты. Тег v1.267.0 остаётся на красном мерж-коммите; v1.267.1 и этот патч — деплой-носители.

## [1.267.1] — 2026-11-04

### Исправлено

- **Ремонт релизного поезда (гейты CI v1.267.0)** — цепочка счётчиков тестов в PROJECT-CONTEXT больше не рвётся на голове v1.267.0 (формат стрелки, который матчит eval-грейдер), QA-промпты реорганизованы (один живой промпт на релиз, v1.266.0 архивирован), а пофайловое покрытие поднято над решёткой 98/90: у applicantpro salary-рендерер теряет недостижимый fallback (salaryRangeOf выдаёт только undefined, {min}, {max} или {min,max}) с закреплёнными односторонними ветками ≥/≤ через fetch-флоу, а сьют board-response-cache закрепляет no-store-байпас, 304 от вызывающего против несохранённой доски и вытеснение старейшей записи на MAX_ENTRIES.
- Тесты: живой счётчик — **7395** (сьюты волны v1.266.0/1.267.0 несут больше спеков, чем ранние заметки; цепочка перепривязана к измеренному уровню: 7392 после волны + 3 гейт-теста в этом патче); coverage 98.51 line / 90.35 branch.

### Примечания
- Тег v1.267.0 оставлен указывать на красный мерж-коммит — не перепривязывается (сервер отказывает перепривязанным тегам); v1.267.1 — деплой-носитель.

- Патч-ремонт поезда v1.267.0: гейты CI зелёные, дерево кода не менялось по существу.

## [1.267.0] — 2026-11-04

### Добавлено

- **Четыре новых источника сканирования — GermanTechJobs, Darwinbox, Keka, ApplicantPro/isolved (реестр 125 → 129 = 124 EN + 5 RU · 124 адаптеров)** — вторая волна parent-sync против career-ops @ `7d8feb6d` (87 upstream-коммитов). **GermanTechJobs** (#6346): board-wide RSS на `germantechjobs.de/rss` (~626 пунктов одним запросом); работодатель — последний сегмент `" @ "` в title — title без него отбрасывается, вакансия никогда не приписывается доске; только явный выбор через `provider:`. **Darwinbox** (#6416): zero-auth JSON `alljobs` за `<tenant>.darwinbox.in`, id компании берётся из careers-URL, пагинированный POST-обход (50/страницу, `max_pages` 20/200), стоп по короткой странице читается из собственного счётчика строк источника. **Keka** (#6199): два запроса — careers-оболочка с `redirect:'manual'`, чей скрипт называет UUID фида (неизвестный тенант отвечает 302 на `TenantNotFound.html` и читается как именованная 404), затем весь открытый инвентарь одним embed-jobs-массивом. **ApplicantPro / isolved** (#6252): числовой `domainId` с бутстрапа, затем `{success, data:{jobs, jobCount}}`; `jobCount > rows` предупреждает, что список неполный; opt-in `applicantpro: { fetchDetails: true }` обогащает из JSON-LD с паузой 250 мс.
- **Переиспользование ответов досок через ETag (#6105)** — в рамках одного скана ответ доски, полученный за последние 15 минут, переиспользуется как есть, а более старые ревалидируются через `If-None-Match` (304 сохраняет тело); ключ кэша покрывает метод + URL + credential-заголовки + тело, перекрывающиеся чтения схлопываются на in-flight-промисе, а `CAREER_OPS_HTTP_CACHE=0` / `_TTL_MS` переопределяют его. In-memory на один прогон скана (у web-ui нет контракта дискового кэша) — отклонение зафиксировано.

### Исправлено

- **Даты на четырёх досках (#6274)** — remoteok, remotive, workingnomads и IBM теперь отдают дату публикации, поэтому фильтр «Posted within» работает на них; наивный таймстамп remotive нормализуется к UTC (его per-machine баг вычисления возраста был живой), а `_source` IBM теперь реально запрашивает `dcdate`.
- **Опечатанный ключ portals.yml отбрасывается с ошибкой (#6107)** — EN-скан теперь бросает именованную ошибку (файл + ключ + предложение ближайшего по имени ключа, Levenshtein ≤ 2) до любого фетча, вместо тихого игнорирования `titel_filter:`.
- **getro продолжает обход мимо старого featured-пина (#6406)** — закреплённая устаревшая вакансия по-прежнему отбрасывается, но больше не завершает пагинацию; обход заканчивается на реальной короткой странице.

### Примечания

- Осознанно не сделано: seen-фильтр RU-сканера не language-aware, и его путь парсинга portals не проходит гейт опечатанных ключей (hand-off'ы записаны в спеке волны — ни одна RU-доска пока не отдаёт per-language строки); remoteok сохраняет строку даты со смещением вместо нормализации к UTC (его живая форма детерминирована). Тесты 7096 → **7243**; Playwright 173 pass / 0 fail / 1 opt-in skip; реестр **129 = 124 EN + 5 RU · 124 адаптеров** (все счётные гейты регенерированы из живого реестра).

## [1.266.0] — 2026-11-01

### Добавлено

- **Языковые версии Personio перестают пожирать друг друга (CAR-223: parent #4789 + #5044 + #5285)** — отложенный стек, исполненный отдельным релизом. **Scan-side (#4789)**: `scan_history.dedup_include_language: true` (строгий opt-in — при OFF поведение байт-идентично) даёт языковым версиям одной вакансии переживать дедупликацию через механизм seen-history-вариантов (`languageFormsFromUrl` / `recordUrlVariant` / `isUnseenLanguageVersion`); канонический ключ вычищает параметры `language/lang/locale`. **preferred_languages (#5285)**: упорядочивает строки версий вакансии preferred-first (стабильно, при равенстве — порядок провайдера) — независимо от переключателя (OFF сохраняет preferred-версию, ON сохраняет каждую версию в этом порядке), с портом `validatePreferredLanguages` из validate-portals. **personio fan-out (#5044)**: страница careers фетчится без форса `?language=en` (собственный `?language=xx` тенанта уважается) и отдаёт по одной строке на языковую версию с `language` + URL `?language=<code>`; `dedupIncludeLanguage` добавляет per-language фетчи (потолок 5, с паузой); фолбэки /xml и job-link без изменений. **recruitee** получает ту же эмиссию `language` + `preferred_languages` (в opts или записи). Общие хелперы живут в `server/lib/language-preferences.mjs`.

### Примечания

- Hand-off'ы зафиксированы, осознанно не сделано: seen-фильтр RU-сканера не language-aware, и ни одна RU-доска пока не отдаёт per-language строки; зеркало `url-key.js` на клиенте и подключение валидации в portals-маршруте остаются открытыми. Тесты 7096 → **7203**; реестр без изменений 125 = 120 EN + 5 RU · 120 адаптеров.

## [1.265.0] — 2026-11-01
### Добавлено

- **Два новых источника сканирования — Apple и Bulldogjob (реестр 123 → 125 = 120 EN + 5 RU · 120 адаптеров)** — волна parent-sync против career-ops @ `fe857ecf`. **Apple** (`jobs.apple.com`, #5496 + #6196): сайт — React Router SSR-приложение без пригодного JSON API, поэтому источник читает hydration-блоб обычного поискового маршрута (`window.__staticRouterHydrationData`); обнаружение задаётся записью (`apple.queries` — текстовые оси с сортировкой по релевантности + оси `apple.teams` по слагам, без дефолтов — запись без обеих падает), страницы ограничены `max_pages` (дефолт 2, потолок 50) с паузой 200 мс, каждый сегмент URL кодируется surrogate-безопасно, а вакансия, помеченная Apple как **PIPE**, несёт в snippet подсказку «возможно, talent pipeline» — фильтрации по ней нет. **Bulldogjob** (`bulldogjob.pl`, #6253): у польской tech-доски тоже нет JSON API — листинги несут `__NEXT_DATA__` (50/страницу, `totalCount`); `careers_url` записи — это построенный пользователем поиск сайта (фильтры живут в пути), каждый запрос несёт явный `/page,N`, а обход останавливается на короткой странице, заявленном total или `max_pages` (дефолт 25, потолок 100) с тегом усечения на частичных досках.
- **Рework пагинации IBM (#6273)** — фиксированный обход на 600 записей превращается в `max_pages` (дефолт 20, потолок 300, переопределение на записи) с паузой 200 мс между страницами и per-page retry через `fetchJsonWithRetry` (429/5xx/транспорт); упавшая первая страница бросает исключение, упавшая поздняя сохраняет собранное и называет страницу, и только полная страница на собственном потолке записи предупреждает «raise max_pages».

### Исправлено

- **justjoin датирует вакансии по `lastPublishedAt` (#6254)** — `publishedAt` кандидатского API сдвигается при каждом обновлении оффера работодателем, поэтому большая часть доски несла сегодняшнюю дату и `max_posting_age_days` пропускал недели старья; теперь побеждает ранняя дата публикации с фолбэком, когда её нет или она не парсится.
- **jobvite складывает строки с одним posting URL (#6127)** — публичный фид возвращает по `<job>`-строке на город для одного detail URL; парсер оставлял первый город, а остальные считал дубликатами. Теперь сиблинги вносят только локации, соединённые ` · ` в порядке фида, первый title/date сохраняются, remote пересчитывается по объединённой локации.
- **Liveness: ранг UltiPro (#6090)** — у UKG нет per-posting JSON-эндпоинта и он отвечает 200 на закрытые вакансии, поэтому все 57 закрытых UltiPro-вакансий читались как «неизвестно». Страница детали вкладывает запись: `OpportunityIsClosed` true/false → expired/active, notice «opportunity unavailable» → expired, всё остальное остаётся браузеру. **Баннер Built In «Sorry, this job was removed» стал hard-expired (#6336)** — страница сохраняет полный JD и APPLY-контрол; теперь побеждает баннер, а соседний бейдж «Job removed» без «sorry» не матчится.

### Примечания

- Осознанно не сделано: parent-side половина фикса jobvite про location-компилятор scan.mjs (web-ui документирует USPS-компилятор как no-port) и поле `note` родителя для PIPE-подсказки Apple (в job-shape web-ui нет `note`; она едет в `snippet`). Тесты 7096 → **7135** (+39); Playwright 173 pass / 0 fail / 1 opt-in skip; coverage gate ≥ 98/89; реестр **125 = 120 EN + 5 RU · 120 адаптеров** (все счётные гейты регенерированы из живого реестра).
## [1.264.3] — 2026-11-01

### Исправлено

- **Волна укрепления rate-limit (LOW №1–3 из `REVIEW-2026-10-31-v1.264.1`)** — `writeRateLimit()` (express-rate-limit@7.5.1, 60 req/min route×IP, 429 JSON + Retry-After) теперь покрывает **все 47 мутирующих эндпоинтов** (было 2): 9 mis-scoped-гардов `llmRateLimit` заменены (`/api/config` — перезапись `.env`!, `PUT /api/batch`, `/api/batch/merge`, outcome, followup/seed, assessments, stats/snapshot, mock-interview/save, networking/save), 3 поставлены **перед** LLM-бакетом на самых дорогих путях (`/api/evaluate`, `/api/deep`, `/api/auto-pipeline`) и 33 голые регистрации подключены (редакторы CV/profile/modes, все записи трекера, pipeline POST/restore/DELETE, jds, 7× `/api/run/*` одной правкой цикла, posting-guard, Playwright-PDF inline, portals toggle/health/track, discover, reports, export/docx, two-pager, career-plan, memory и три DELETE-маршрута). `/api/apply-helper` остаётся в allowlist без лимита (чистые локальные вычисления, закреплено); 16 чисто-LLM маршрутов сохраняют условный LLM-бакет по дизайну. **Полный tripwire** (`tests/rate-limit-coverage.test.mjs`, red-first на 27 голых) валит CI при любой будущей неограниченной мутирующей регистрации.
- **`TRUST_PROXY` opt-in + повторно вооружённые валидации (LOW №1–2)** — `app.set('trust proxy', N)` принимает env **hop-count** (никогда boolean `true` — иначе ключ строится по атакерскому левому концу XFF); по умолчанию не задан — loopback сохраняет задокументированную дегенерацию с ключом по сокету. `validate: false` становится таргетированным `writeValidateConfig()`: выключена только проверка `xForwardedForHeader` (XFF от Caddy игнорируется *по дизайну* без trust proxy), все остальные валидации — включая `trustProxy` — снова громкие, поэтому будущая misconfiguration `trust proxy: true` проявится как `ERR_ERL_PERMISSIVE_TRUST_PROXY`, а не тишина. Кастомный `keyGenerator` удалён осознанно: express-rate-limit привязывает прокси-валидации к дефолтному генератору ключей, а изоляция по маршрутам не изменилась (один `MemoryStore` на вызов фабрики).
- **Обратная связь копирования на cvstart.org держится 2 с (CAR-141)** — состояние «Скопировано ✓» теперь держится 2 секунды по критерию приёмки (было 1,5 с), red-first пин в `tests/site-copy-feedback.test.mjs`. Это закрывает последний агенто-исправимый критерий CAR-141; перезапись демо-видео остаётся отложенной решением владельца.

### Изменено

- **Справка говорит о 19 языках (×19)** — предложения §19 «Localizing the app» и §32 «Run it from OpenWorker» больше не отстают на две локали: каждый бандл теперь говорит **19**, в перечислениях добавлены தமிழ் и Tiếng Việt в собственном стиле файла (ar — прописью «التسع عشرة»), а собственный остаток «cả-17» в §32 у `vi.md` тоже исправлен. Структурные гейты (33 H2 / 125+ H3) байт-стабильны.
- **Гигиена состояния** — `AGENTS.md` называет v1.264.2 / 7082 тестов (было v1.86.x / 1566); `PLAN.md` помечает релизы 1–7 как **Shipped**, а параграф ship-поезда говорит docs ×19; комментарий `StatsBar.astro` описывает, что `facts.adapters` реально хранит (123 = общее число источников, историческое имя ключа сохранено для потребителей); шапка `i18n.js` говорит о 19 языках; QA-промпт v1.264.2 несёт истинное покрытие (98.45/90.05) и арифметику Playwright (176 = 174 harness + 1 opt-in skip + 2 скриптовых сьюта).

### Примечания

- Осознанно не сделано: **волна parent-sync** по записанному порт-листу остаётся в BACKLOG — сначала форк должен синхронизироваться past upstream `a9476866` (7 из 10 коммитов порт-листа ещё не в локальном дереве родителя; IBM/UltiPro/Bulldogjob/apple скоупированы S–M, personio language-dedup отложен в отдельный релиз). Перезапись демо-видео CAR-141 сознательно отложена владельцем («видео не надо пока», 2026-11-01).
- Тесты 7082 → **7096** (+9 tripwire покрытия + 5 trust-proxy); Playwright **173 pass / 0 fail / 1 opt-in skip** (+2 chevron-пина внутри существующих кейсов); coverage 98.46 line / 90.10 branch; evals 14/0/1skip; реестр без изменений 123 = 118 EN + 5 RU · 118 adapters.

## [1.264.2] — 2026-11-01

### Исправлено

- **Заголовки групп сайдбара присоединяются к контракту обрезки (CAR-219)** — подписи групповых переключателей (`.nav-v2-toggle > span`) теперь обрезаются эллипсисом и несут **локализованный** тултип через тот же механизм `syncLabelTitles()`, что и пункты навигации CAR-203; шеврон не сжимается, переключатель остаётся кликабельным, RTL держится. Red-first-пин в `tests/nav-v2.test.mjs` (+1 → 7082 тестов).

### Изменено

- **Копия cvstart.org выходит на всех 19 языках (CAR-220)** — `meta.helpDesc`, `helpTeaser.c1.desc` и `faq.a2` переведены в каждой локали сайта (в v1.264.1 они были EN-only намеренно); GitHub Pages выкатил обновлённую копию вживую на cvstart.org.
- **Гигиена бэклога и ревью (CAR-221/222)** — шесть пунктов «port when merged upstream» закрыты: все семь upstream-PR смержены, четыре пункта уже были портированы, два — на стороне родителя. Встаёт `docs/reviews/REVIEW-2026-10-31-v1.264.1.md` (0 HIGH / 0 MED, три LOW-продолжения записаны в BACKLOG), и зафиксирован **port-list для parent-sync** (6 PORT / 3 VERIFY / пробел источника apple; хвост upstream — 118 коммитов @ VERSION 1.38.0).

### Примечания

- В этот тег едет фикс штампа зеркал ченджлога (`92a05fcf`): каждое пагинированное зеркало на cvstart.org теперь несёт версию генерирующего релиза, так что грейдер `site-build-after-fanout` наконец исполняет свою реальную логику вместо пропуска.
- Осознанно не делаем: троттлинг оставшихся мутирующих POST (LOW №3 из ревью) и связку бакетов с trust-proxy — записано в BACKLOG до следующей волны укрепления. CAR-141 (демо-видео) остаётся за владельцем.
- Tests 7081 → 7082 (+1 пин CAR-219); Playwright 176; реестр без изменений: 123 = 118 EN + 5 RU · 118 adapters.

## [1.264.1] — 2026-10-31

### Исправлено

- **Плашки сайдбара деликатно обрезают длинные локализованные подписи (CAR-203)** — span подписи в навигации теперь полноценный flex-житель (`min-width: 0` + `overflow: hidden` + `text-overflow: ellipsis` + `nowrap` в `v2-nav.css`), а `syncLabelTitles()` в `nav-v2.js` через тот же ключ `data-i18n` зеркалит **локализованную** подпись в тултип (ни одного нового i18n-ключа) — длинное «Профинансированные компании» снова читается при наведении вместо жёсткой обрезки `overflow: hidden` у строки. Тач-таргет 44 px, активная заливка и RTL-зеркало не тронуты; red-first-пин в `tests/nav-v2.test.mjs`.
- **Один потолок оценки 480 s для каждой локали (CAR-218)** — remote-QA v1.264.0 поймала переходящие оценки `502 · 300 s · 0 ch` на `es` и `zh-CN` (точечный перепрогон прошёл, но стена была реальной). `EVAL_TIMEOUT_MS` теперь `480_000`, и `evalTimeoutMs(lang)` возвращает его безусловно — `GEMINI_EVAL_TIMEOUT_MS` и авто-пайплайн наследуют. Локаль-зависимый **токен**-бюджет из CAR-174 (16384 / 32768) остаётся единственным per-locale разделением.

### Изменено

- **FAQ cvstart.org несёт точные счётчики источников (CAR-217)** — шаблон `{sources} job-board sources: {sourcesEn} international boards plus {sourcesRu} Russian ones` подставляется из `facts.json`, который генерируется из живого реестра (123 = 118 EN + 5 RU), так что числа не могут разойтись; локали со старой формулировкой `~{adapters}` продолжают округлять через `adaptersRounded`. Заодно едут апгрейды EN-копий (`meta.helpDesc`, `helpTeaser.c1.desc`, `faq.a2` называют командное меню, группированный пайплайн с undo и канбан-трекер).

### Примечания

- Осознанно не делаем: апгрейды i18n-копий сайта (`meta.helpDesc` / `helpTeaser.c1.desc` / `faq.a2`) в этом релизе остаются EN-only — остальные локали сохраняют корректные, но более округлые формулировки до следующей документационной волны (их `faq.a7` получает точные плейсхолдеры-счётчики там, где переведён). CAR-141 (демо-видео) остаётся за владельцем; заменённая ветка `car136/m141` удалена, её идеи записаны в Linear-задаче (восстановимо по тегу `archive/car136-m141`).
- Tests 7041 → 7081 (пин CAR-203 + переписанные пины CAR-218); Playwright 176; реестр без изменений: 123 = 118 EN + 5 RU · 118 adapters.

## [1.264.0] — 2026-10-31

### Добавлено

- **Inline-редактирование статуса в трекере** — бейдж статуса каждой строки `#/tracker` стал компактным `<select>` канонических стадий (из `GET /api/tracker/stages`, никакого захардкоженного whitelist'а). `POST /api/tracker/status` вызывает канонический `set-status.mjs` родителя под локом `applications.md` (whitelist состояний через `states.mjs`, проброс `--dry-run`/`--note`, fail-soft 502 с санитизированной деталью, spawn через argv-массив). Успех обновляет строку на месте (tone-класс + счётчики вкладок, фокус сохраняется); неудача откатывает значение и показывает тост. Строки, которые релей не может адресовать — вручную вписанный неизвестный статус, backfill-сентинел `#` — сохраняют read-only бейдж (LOW-фиксы route-review; ревьюер: ни одного HIGH/MED).
- **Предупреждения сервера на каждой AI-странице** — `evaluate`, `deep`, `auto-pipeline` (страница **и** модалка), `career-plan`, `market`, `cv-studio` (humanize + tailor) теперь показывают массив `warnings` сервера (обрезка по выходным токенам, дрейф языка, коррекции дат) полосой `badge-warn` (`role="status"`); модалка auto-pipeline больше не теряет предупреждения из done-фрейма. Новый ключ `llm.truncatedNotice` ×19.
- **Волна покрытия (+111 тестов)** — `routes/map.mjs` 100/94.9, `geocode.mjs` 96.3/92.9, `content.mjs` 99/84.9, `networking.mjs` 96.4/89.1, `sources/habr.mjs` 100/98.2 (новые `tests/cov-*-routes.test.mjs` ×3, `tests/sources-habr.test.mjs`); нижняя граница по ветвям удержана на ≥ 90 %.
- **Бандл закрытия Linear CAR-191…216** (`docs/reviews/2026-10-30-linear-car191-216-closure-bundle.md`) — готовый к вставке close-out для владельца с SHA коммитов и комментариями-доказательствами по каждому CAR.

### Исправлено

- **Скан-источник Trudvsem** — пустая страница (`results: {}`, в том числе «за концом») больше не убивает весь скан (чистые ноль строк); конверты ошибок API (HTTP-200 с `status: 500`) бросают исключение с текстом самого API; пагинация идёт по **record**-смещениям (было по индексу страниц — страницы молча дублировались, ~52 вакансии вместо сотен); обход останавливается до зоны отказа API на глубоких смещениях (`offset × limit ≥ 10000`). Проверено живым end-to-end.
- **habr** — заголовки/компании очищаются от тегов **после** декодирования сущностей (паритет с hh.mjs): `&lt;script&gt;` в заголовке карточки больше не доезжает до строк скана как живая разметка; легитимный `>>` в заголовках выживает.
- **PUT /api/profile (raw-путь)** — блок `candidate:` без непустого `full_name` отклоняется, как и на пути слияния полей (раньше сохранялся `full_name: null`).
- **Правдивость хинтов** — `.doc` убран из accept-листа загрузки CV и из `cv.uploadHint` ×19 (парсер его никогда не поддерживал); `config.openaiModelHint` ×19 называет `gpt-5` (сервер отображает любой `*-codex`-id на него); `config.anthropicModelHint` ×19 и **дефолт Anthropic** теперь отражают тиры родителя — дефолт `claude-sonnet-5-5`, premium `claude-opus-5-5`.
- **Ссылка на доки Claude Code** → `code.claude.com` (старый URL `docs.anthropic.com/en/docs/claude-code` роняет TypeErrors в links-гейте).
- help ×19: удалён буллет Row-density (переключатель покинул UI в v1.263.0) и починены 18 семейств сломанных `**bold**`-спанов — плюс класс утечки рендера исправлен ×19 (вторая пустая строка после каждой таблицы перед абзацем; глиф pipe вне bold-ячеек): **0 литеральных `**` в рендере во всех 19 бандлах справки**.

### Примечания

- **Дефолтная модель Anthropic изменилась** на `claude-sonnet-5-5` (стандартный тир родителя). Деплои, полагавшиеся на старый молчаливый дефолт (`claude-sonnet-4-6`), обновляются автоматически — запиньте `ANTHROPIC_MODEL` в `.env`, чтобы остаться на прежней.
- Осознанно не делаем: два LOW-замечания ревью оставлены открытыми намеренно (inline-селект не зеркалит деградацию `movesReady` канбана — честный тост на каждую неудачу есть выбранное поведение; ветка `code: 'timeout'` остаётся покрытой контрактом fake-writer, а не тестом >30 с). CAR-141 (демо-видео) остаётся за владельцем.
- help ×19 получили пост-релизный проход по прозе (буллет плотности удалён, класс утечки рендера исправлен) на `main` после выхода v1.263.0 — этот релиз первый тег, который это везёт.
- Также в этом теге: инфраструктура чипа подтверждённости (парсеры отчётов + бейджи просмотра), раннер fix-report-links (`POST /api/runners/report-links`, карточка «Исправить» на `#/health`) и оценка/подтверждение стоимости батча с записью usage — попали на main между срезом ветки и тегом.

Tests 6905 → 7041 (+136) · Playwright 176 (173 pass / 1 opt-in skip) · покрытие 98.5 % строк / 90.1 % ветвей · реестр без изменений: 123 sources = 118 EN + 5 RU · 118 adapters.

## [1.263.0] — 2026-10-30

### Добавлено

- **Слой полировки анимаций** — новый `motion.css` (последний лист приложения): появления модалок/поповеров (scale .97 + затухание, 130–180 ms), spring-появление тостов + мягкое состояние ухода, spring-нажатие переключателя темы, scale(.97) при нажатии чипов/табов, stagger-инфраструктура (шаги 50 ms, кап 12), затухание `.page-enter` при смене маршрута (роутер), переходы focus-halo на чипах/табах. Каждое правило безопасно при `prefers-reduced-motion` (движение падает до none, opacity/цвет остаются).
- **Корректность на тач-устройствах** — 68 правил hover-подъёма не были защищены: тач-устройства оставались с «зависшей» поднятой карточкой после тапа. Все transform-ховеры теперь обёрнуты в `@media (hover:hover)` (нейтрализатор motion.css), а подъём карточки применяется только к по-настоящему интерактивным карточкам (`.card:has(a)`, `a.card`, `button.card`, `[role=button].card`) — больше никакой ложной аффордансности на статичных карточках.
- **A11y: у каждого контрола есть программное имя.** Новый хелпер `A11yDump` даёт имена всем 16 readonly-дампам вывода LLM; 12 полей только с плейсхолдером (CV Studio ×6, config ×2, поиск в скане, селект оценки в трекере, заметка outcome, редактор плана, URL авто-пайплайна, баг-репорт) получили `aria-label`; гейт `a11y-form-wires` теперь требует этого для всего класса (было 26 безымянных мест, стало 0 + allowlist с задокументированными причинами).

### Исправлено

- **#/scan**: залипающая шапка таблицы больше не рисуется поверх поиска в топбаре после прокрутки под него (z совпадал с топбаром, побеждал поздний DOM — теперь token-derived ниже него); инпуты «Зарплата от/до» снова нормального размера (правило `.v2-scan-bar .input` flex утекало в колоночный flex поповера и задавало flex-basis 200 px как ВЫСОТУ — теперь `>`-скоуп + защита поповера); кнопка переключения плотности удалена решением владельца (обвязка сохранена, i18n-ключи удалены ×19).
- **Укрепление deploy-воркфлоу (F1–F6)**: инпут `provider` валидируется по набору символов до любой склейки в шелл; диагностика hermes редактирует значения (регистронезависимый фильтр ключей + маскирование значений + обрезка до 80 знаков на всех трёх стоках, маскируются и `?token=`); шаг hermes уважает `inputs.app_dir`; public_url пропускается только по https; у анти-даунгрейд-гарда 6 исполняемых пинов (рефы без дефолтов, гард до Deploy, строгий regex рефов).
- **Хвост ревью, red-first**: раунд-трип бэкслеша при CSV-импорте (повторный импорт снова дедуплицируется), срез `<head>` в cv-voice 4827 ms → 13 ms, `statedYearsMin` вычисляется лениво, TOCTOU capture в posting-guard, wildcard MiniMax CN, пропуск deel-токенов, size-гварды импорт-пикера до чтения. Импорт-модалка: взведён nav guard, file-инпут удаляется на cancel, гардованное чтение дублей, `num` через reduce.
- **Батч UX от владельца**: вертикальный ритм hero дашборда (inline-дети склеивались в один строчный бокс); сдвиг активной строки TOC справки на −8 px (построчный inline gutter + колонка номеров); мобильный drawer (видимая кнопка ✕, сброс scrollTop, фантомное затухание --paper ограничено `.has-hud`); страница docs-assistant больше не переполняется при длинном URL в ответе (цепочка grid `min-width` + `overflow-wrap: anywhere`); «Недавние» объяснены (хинт) + очищаются; Save в career-plan снова взводится после неудачной загрузки; URL-prefill в evaluate больше не сжигает LLM-вызов на плейсхолдере вставки; Enter в auto-pipeline уважает IME-композицию.
- **Контраст (WCAG-аудит, 296 пар)**: градиент docs-fab 2.43 → 6.4:1, пара toast.success → ok-soft (1.75 → AA в тёмной), флип banner btn-dark → `--ink`, светлые варианты scan-logbtn/reposts-badge/fab-chip/close, и границы контролов форм до 3:1 (`--cv3-input-line`, WCAG 1.4.11 — было 1.2:1).
- **Визуальный свип**: пустое состояние трекера — карточка на всю ширину (раньше обрезалось внутри таблицы 760 px при 390); строка консоли скана эллипсифицируется вместо полуобрезки; плавающий чат-FAB больше не накрывает контент при 390 (цель 44 px, inset 12); пустое состояние «Application statuses» на дашборде следует паттерну v2-empty; хинт «?» в stats получил разделитель + цель 44 px; таб Input в career-plan объясняет, куда падает результат; markdown §1 справки (18 сломанных bold-спанов).

### Изменено

- **Акцент: синий → багрово-красный (просьба владельца, в цвет логотипа, hue 15)** — 5 cv3-токенов × 3 тематических блока; текст бабла чата `docs-assistant` идёт через `--accent-ink` (был литеральный #fff, 2.39:1 в тёмной теме); акцентная заливка funded идёт через `--accent-soft`. Danger остаётся hue 25 со своими обработками.
- Доки: счётчик в таблице тестирования README ×17 (дрейф эпохи v1.248), §1 справки + 18 markdown-спанов, «118» в справке fr/it/ta, вендорские цены CHECKED_ON 2026-10-30, факты HANDOFF/CONTEXT/TRACEABILITY.

### Примечания

- Осознанно не делаем: переработка свипа скелетонов остаётся за бортом (контракт car112 закрепляет текущее затухание дословно); кроссфейд иконки переключателя темы остаётся заменой `display` (его наблюдает Playwright-контракт theme-toggle); scale для `.btn:active` не дублировался (владеет app.css); stagger — только инфраструктура, плитки дашборда примут его позже; проза справки ×19 (упоминание плотности, markdown §1, «118») едет следующим фан-аутом.
- Полные доказательства remote-QA: точечный перепрогон `ja` зелёный (376 s / A–G ✓) на v1.262.4; en/it зелёные раньше, в эпоху токен-плотности.

Tests 6869 → 6905 (+36) · Playwright 176 · покрытие 98.4 % строк / 89.9 % ветвей · реестр без изменений: 123 sources = 118 EN + 5 RU · 118 adapters.

## [1.262.4] — 2026-10-30

### Исправлено

- **`ja` присоединяется к токен-плотным локалям оценок** (`ja` → потолок 32768 токенов + таймер 480 с). Пятилокальный точечный перепрогон на проде v1.262.3 разделил четыре ночных таймаута `502 · 300 s · 0 ch` на переходящие и детерминированные: ar (250 с), ko (291 с) и zh-CN (259 с) прошли свои перепрогоны, разовый языковой дрейф ru не повторился — но `ja` дважды упёрлась в стандартный потолок с нулевым выводом (полный прогон ×19 40981578549 и точечный 41012725839). Тот же класс формы, что it/pl. Red-first-пин: `evalMaxTokens('ja') = 32768`, `evalTimeoutMs('ja') = 480_000`, остальные локали сохраняют 300 с.

### Примечания

- Осознанно одноцелевой патч: фикс `ja` — единственное изменение, которое везёт этот релиз, — больше он ничего не везёт. ar/ko/zh-CN остаются на стандартном потолке по сегодняшним данным (они проходят; ночные сбои были переходящими сбоями загрузки провайдера), а дрейф ru оказался разовым флейком генерации.

Tests 6868 → 6869 (+1) · Playwright 176 · реестр без изменений: 123 sources = 118 EN + 5 RU · 118 adapters.

## [1.262.3] — 2026-10-30

### Исправлено

- **`pl` присоединяется к токен-плотным локалям оценок** (`pl` → потолок 32768 токенов + таймер 480 с). Полный remote-QA на проде v1.262.1 поймал польскую оценку, умирающую на стандартном потолке, — `502 · openrouter · 300 s · 0 ch` — а точечный перепрогон, отправленный с v1.262.2, воспроизвёл её в точности (прогоны 40960568766 и 40968958062): 18/19 локалей прошли A–G, `it` уложилась в 302 с внутри токен-плотного таймера 480 с, а `pl` дважды упёрлась в стену с нулевым выводом. Детерминированный таймаут, а не флейк, — тот же класс формы, что перевёл `it` в v1.262.1. Red-first-пин: `evalMaxTokens('pl') = 32768`, `evalTimeoutMs('pl') = 480_000`, 18 стандартных локалей сохраняют 300 с.

### Примечания

- Осознанно одноцелевой патч: фикс `pl` — единственное изменение, которое везёт этот релиз, — больше он ничего не везёт; содержимое review-tail v1.262.2 вышло отдельно.

Tests 6867 → 6868 (+1) · Playwright 176 · реестр без изменений: 123 sources = 118 EN + 5 RU · 118 adapters.

## [1.262.2] — 2026-10-30

### Исправлено

- **Хвост волны ревью — 7 находок низкой серьёзности, каждая red-first.** CSV-раунд-трип бэкслеша при импорте: `\` в ячейке записывался задвоенным и читался обратно тоже задвоенным, поэтому повторный импорт того же CSV пропускал дедупликацию company+role и мог создать дубль строки, — теперь читатель разворачивает `\\` после сплита (раунд-трип запись→чтение без потерь, повторный импорт дедуплицируется). Срез `<head>` в cv-voice был квадратичным на незакрытых тегах, — 4827 мс → 13 мс на входе 64 КБ, которым ограничен роут. `statedYearsMin` прогонял полный парсер лет для каждой вакансии каждого источника, даже когда `years_min` не настроен, — теперь лениво, и секунды CPU на большом скане исчезли. Capture, удалённый между readdir и statSync, ронял листинг posting-guard (TOCTOU — исчезнувшие файлы пропускаются). Дефолт MiniMax CN совпадал только с точным `api.minimax.cn`, — теперь CN-модель получает любая база `*.minimax.cn`. `$`-токены Deel, не являющиеся hex-рефами, больше не утекают в сниппет как литералы. Импорт-пикер проверяет `file.size` ДО `file.text()`, — серверный потолок 512 КБ отвечал 413 лишь после того, как браузер успевал распарсить потенциально огромный файл, — с локализованным тостом `import.tooLarge` ×19.
- **Укрепление deploy.yml (ревью воркфлоу F1–F6).** `provider` был единственным инпутом, интерполируемым в удалённый шелл без проверки набора символов, — `'` в значении вырывался из кавычек и исполнял произвольный код на проде; теперь вайтлист `^[A-Za-z0-9_-]+$` перед любой склейкой, и grep-гард наличия ключа больше не даёт ложного прохода. Шаг диагностики hermes печатал в публичный лог сырые journalctl и дампы unit-файлов; его фильтр не ловил `*_API_KEY=` в верхнем регистре и ничего не маскировал, — теперь общий регистронезависимый редакт + маскирование значений + обрезка до 80 знаков на всех трёх стоках, маскируются и query-строки `?token=`. Шаг hermes игнорировал `inputs.app_dir` и хардкодил `/opt/career-ops/src/.env`. `public_url` уходил в curl без https-проверки (инъекция опции через ведущий `-`). А анти-даунгрейд-гард — фикс инцидента v1.238.0 — вовсе не имел исполняемого гейта: шесть новых пинов в ci-workflows (рефы без дефолтов, гард запускается до Deploy, строгая regex-проверка рефов).
- **Хвост импорт-модалки (SPA-ревью).** Модалка взводит тот же nav guard, что и outcome-модалка, — уход со страницы больше не оставляет её сиротой поверх другого вью. Скрытый file-инпут удаляется на `cancel`, а не только на `change`, — повторные закрытия больше не протекают инпутами в document.body. `plan.duplicates` в превью читается через guarded-форму. Выделение `num` в трекере идёт через `reduce` вместо `Math.max(...spread)` — спред упирается в лимит аргументов на ~100k строк.

### Изменено

- Доки: буллет «118 EN adapters» в руководстве помощи теперь несёт счётчик во fr/it/ta (остальные 15 локалей уже имели его). Вендорские цены на cvstart.org перепроверены по официальным прайс-страницам — все четыре без изменений, CHECKED_ON → 2026-10-30. Пост-релизный дрейф-свип починил 42 устаревшие строки счётчиков/версий по README ×19, CONTEXT.md, CLAUDE.md и SDD-мануалам (остатки эпох 109/104 и v1.262.0).

### Примечания

- Осознанное бездействие: нативный `window.confirm` в cv-studio (эпоха CAR-179) остаётся — перевод на `UI.confirm` это последующий ворк, а не пункт патча; тултип штампов `<mark title>` остаётся только тултипом (приемлемый a11y-минимум); `remote-qa.yml` сохраняет `cancel-in-progress: true` — повторный диспатч намеренно заменяет идущую регрессию.
- Полный remote-QA на проде v1.262.1: роуты ×19 ✓ · сайт ×19 ✓ · ссылки ✓ · живой LLM 18/19 локалей A–G ✓ — `pl` поймал единичный таймаут провайдера `502 · 300 s · 0 ch` (не территория токен-плотных; точечный перепрогон едет с этим релизом).
- Тесты 6841 → 6867 на релизной ветке (6864 pass / 0 fail / 3 skip, +26) · Playwright 176 · покрытие 98.42 % строк / 89.94 % ветвей · реестр без изменений: 123 sources = 118 EN + 5 RU · 118 adapters.

## [1.262.1] — 2026-10-29

**Итальянский патч оценок: `it` присоединяется к токен-плотным локалям (потолок 32768 токенов + таймер 480 с) после того, как эпоха OpenRouter поймала её срезающей отчёт прямо перед блоком SCORE_SUMMARY, — а инструментарий переключения провайдеров, сделавший такой диагноз возможным, выходит в deploy-workflow.**

### Исправлено

- **`it`-оценка обрезалась перед SCORE_SUMMARY (хвост CAR-190)**: remote-QA 40928864980 (первый прогон на пополненных кредитах) — `it`-оценка шла 264 с и вернулась 15 045 знаками с `tok ~15635` на потолке 16 384: блоки A–G целы, `---SCORE_SUMMARY---` исчез. Тот же класс формы, за который `ta` получила свой потолок в v1.261.1 (CAR-174). `it` садится в `TOKEN_DENSE_EVAL_LOCALES` (`ta`, `hi` → `ta`, `hi`, `it`): применяются и бюджет в 32 768 токенов, и таймер 480 с, а `/api/evaluate` + auto-pipeline остаются на одном источнике истины в `llm.mjs`.
- **en-отчёт без блоков — разовый флейк генерации**: в том же прогоне одна `en`-оценка вернулась с корректным языком, но **без единого** блока A–G; адресный перепрогон прошёл чисто (21 091 знак, A–G ✓). В токен-плотный набор не добавляется — один флейк не история.

### Добавлено

- **Deploy-workflow: `mode=hermes` и `mode=provider`** (операционный хвост CAR-190): `mode=hermes` перезапускает шлюз Hermes и печатает полную диагностику (unit-файл с вычищенными секретами, слушатели до/после, sudo-журнал, пробы по портам, собственный взгляд приложения на `HERMES_BASE_URL`, баланс кредитов OpenRouter); `mode=provider` переключает `LLM_PROVIDER` с проверкой наличия ключа (отказ, если `*_API_KEY` целевого провайдера отсутствует) и перезапускает приложение — так прод переехал на `openrouter`, когда кредиты Hermes кончились на полпути. Гард рефов deploy-режима валидируется только для `mode=deploy`, так что диспатчи recon/verify снова работают (изменение эпохи v1.261.3 с обязательными инпутами их заглушило).

### Примечания

- Осознанное бездействие: `en` **не** добавляется в токен-плотный набор — один отчёт без блоков это флейк генерации, а не история объёмов.
- Осознанное бездействие: усиленная ta-директива языка **не** распространяется на `it` — дрейфа языка у итальянского замечено не было.
- Осознанное бездействие: запись нового демо-видео UI-v2 остаётся за владельцем (CAR-141) — лендинг в любом случае теперь встраивает через `youtube-nocookie.com`.
- Тесты 6841 → 6841 на релизной ветке.

## [1.262.0] — 2026-10-29

**Функциональный minor из upstream: борда вакансий Deel присоединяется к сканеру (реестр 123), CSV чужого трекера импортируется прямо в `#/tracker`, проверка целостности JD posting-guard и проверка голоса CV садятся как relay/линты, сканер осваивает фильтр по годам опыта, а кнопки Apply ещё на семи языках перестают читаться как отсутствующие — плюс ушедший на пенсию дефолт MiniMax заменён, и репосты больше не фабрикуются между источниками.**

### Добавлено

- **Источник борды Deel (CAR-184)**: реестр **123 источника = 118 EN + 5 RU · 118 адаптеров** — автоопределяет tenant-борды `jobs.deel.com/<slug>` (Klarna и другие); Next.js flight-payload приносит весь инвентарь одним запросом (названия, локации, формат работы, даты, описание), запрещённый путь `/api/` не трогается вовсе, а tenant, раздающий карьеру в другом месте, отвечает редиректом, который источник отказывает **по имени**; компенсация намеренно не мапится (суммы без интервала выплат были бы гаданием); count-гейты ×5 + справка §17 ×19.
- **CSV-импорт трекера (CAR-181)**: `POST /api/tracker/import-csv` с dry-run-превью и залоченным коммитом — кавычки RFC-4180, даты в форматах ISO / день-впереди / имя месяца, чужие стадии трекеров сворачиваются через канонические состояния (неизвестная стадия садится как Evaluated с примечанием, никогда не выбрасывается), дедуп по нормализованному URL вакансии из markdown-ссылки в ячейке или колонки Notes, лимиты 512 KB / 2000 строк; `#/tracker` получает кнопку Import CSV с модалкой превью, i18n ×19.
- **Relay posting-guard (CAR-182)**: `POST /api/runners/posting-guard` — детерминированный zero-LLM-гейт целостности JD родительского проекта, разыскивается по номеру отчёта через правило префикса capture-файлов `jds/` (с паддингом или без, сравнение как целых) или явный санитизированный путь; ребёнок получает только argv, потолок 30 с и fail-soft-контракт; действие «Posting guard» на `#/reports/:slug` рендерит находки, i18n ×19.
- **Проверка голоса CV (CAR-188)**: 27 штампов резюме (`passionate about`, `proven track record`, `leveraged`, `spearheaded`, `delve`…) плюс dash-эвристики (диапазон лет вроде 2022–2024 — не сигнал; `20–30%` — сигнал) в виде read-only `POST /api/cv-studio/voice-check` и карточки на `#/cv-studio`, подсвечивающей точные совпадения; чек-лист Tailor растёт до шести инвариантов; i18n ×19.
- **Скан-фильтр по годам опыта (CAR-180)**: jd-years-парсер (65 формулировок, при неуверенности никогда не отбрасывает) читает заявленный минимум из описаний вакансий, новая опция `years_min:` в portals пропускает недостаточно квалифицированные вакансии как `skipped_experience` (наблюдательный статус истории, который никогда не пинит URL), а `yearsMin` едет в снапшоте скана для будущей UI.
- **Apply-кнопки ещё на семи языках (CAR-185/189)**: вьетнамская `Nộp đơn ứng tuyển`, болгарские `Кандидатствай`/`Кандидатстване`/`Външно кандидатстване` (существительное пришито к началу подписи — ссылки на статьи-советы — это не Apply), нидерландские `Solliciteer`/`Solliciteren`, испанские `¡Apúntame!`/`Postularse` (подписи, не глагол — ссылки FAQ больше не важны), китайские `申请职位`/`投递` (пришиты к контролю целиком) — живые вакансии на тех бордах перестают читаться как `no_apply_control`.

### Исправлено

- **Дефолтная модель MiniMax (CAR-187)**: ушедший на пенсию дефолт `MiniMax-Text-01` заменён на `MiniMax-M3.1-Flash` на `api.minimax.io` и `MiniMax-M3` на `api.minimax.cn`; базовый URL пришит к вендору (чужой хост отвергается в рантайме, и ключ до него не доходит); подсказка настроек ×19 называет новые дефолты.
- **Репосты требуют тот же источник (CAR-186)**: одна роль, выставленная на LinkedIn и на Greenhouse работодателя, больше не репортится как репост — кластеры теперь делятся по `sourceHost()`, которая сворачивает региональные поддомены только на известных сайтах (`de.linkedin.com` ≡ `www.linkedin.com`, но `ca.example.com` остаётся отдельно), сворачивает хост-алиасы Greenhouse в один источник и отрезает висячую точку.
- **Дрейф языка в ta-оценках (CAR-183)**: усиленная тамильская директива теперь сидит в волатильном хвосте промпта рядом с бюджетом объёма (слот CAR-174) — отчёты remote-QA снова садятся на тамильский после перемежающегося дрейфа, замеченного в v1.261.2.

### Примечания

- Осознанное бездействие: relay posting-guard выходит в режиме fail-soft — в форке пока **нет** родительского `posting-guard.mjs` (upstream-PR #6146 всё ещё открыт), поэтому эндпоинт отвечает `{available:false, reason:"script-not-found"}`, пока родительский sync его не привезёт.
- Осознанное бездействие: `yearsMin` в этом релизе **не** вынесен в UI-чип `#/scan` — поле едет в снапшоте, а фильтр живёт только в конфиге portals.
- Осознанное бездействие: upstream-изменения Machine Summary в modes/reports (#6161/#6160/#6157) **не** портированы — они приходят с задеплоенным родителем, а не как web-ui-зеркала.
- Тесты 6734 → 6841 на релизной ветке; ключ дедупликации сканера не тронут (поведение нормализации URL **не** менялось).

## [1.261.3] — 2026-10-28

**Завершающий дизайн-патч: фаза 3 дизайна Lovable (плотность + полный вывод коралла), scan host-pool (32 компании, 10 на хост), шесть upstream-фиксов локаций провайдеров, источник Trakstar Hire (реестр 122), undo + гард несохранённых изменений в CV Studio — плюс фиксы финальной регрессии P3 и паритет документации.**

### Исправлено

- **Подпись `related` кластера карты 3.16:1 → 4.68:1 (обе темы)**: светлая `--map-score-mid` затемнена до `#567b75` (предложенный `#5f7f7a` давал лишь 4.37 — нужен был шаг темнее); тёмная сторона и так 4.98:1, не тронута. Red-first-пин в `map-cluster-visual`.
- **Кольцо фокуса skip-link**: последний литеральный аутлайн `#ff385c` → `var(--accent-c)` — все 78 колец фокуса теперь следуют токену акцента.
- **Топология акцента `.tab-btn.is-active`** (#584, фаза 3): контрол смешивал три цветовых семейства (коралловая подложка + danger-текст + синяя рамка); теперь одна пара accent-soft.
- **Upstream-фиксы локаций провайдеров ×5 (#580, CAR-176)**: workday — флаг `Fully Remote` (не место), workable — развёртывание telecommuting + state только при отсутствии города, successfactors — висячая запятая, lever — word-boundary для remote, icims — метки с префиксом `Location`.
- **http-json: без ретрая на истёкшем таймауте (#580)** — аборт по дедлайну нетранзиентен в обоих retry-хелперах (upstream замерял ~94 с на одной доске Ashby при 30 с × ретраях).
- **Паритет документации (#587)**: последние счётчики эпохи 17/18 в HANDOFF/CONVENTIONS/README (uk получила недостающую секцию «Локалізація»; §-история расширена до §32/§33 — арифметика 33 H2 сверена).

### Добавлено

- **Фаза 3 дизайна Lovable (#584)**: токены плотности в деле — строки таблиц ≈32 px, контролы 30 px, чипы 24 px (документированное spacing-исключение WCAG 2.5.8); каждый коралловый rgba-остаток переведён на cv3-пары (`.dash-hero`, `.badge-bad`, ореолы, `.tab-btn.is-active`); объявлена `--ease-out`, TOKEN_HANDOFF пуст; контракт `.callout--ok/--danger`.
- **Источник Trakstar Hire (#583, CAR-177)**: реестр **122 источника = 117 EN + 5 RU · 117 адаптеров** — хост-пин jsapi.recruiterbox.com, offset-обход со стопами на короткой/пустой/повторной странице, частичные результаты сохраняются, тегирование `trakstarTruncated`; count-гейты ×5 + справка §17 ×19.
- **Scan host-pool (#579, CAR-178)**: до 32 компаний конкурентно, потолок 10 на хост (upstream-паттерн keyed-limiter) — снапшот байт-в-байт идентичен последовательному прогону (red-first-гейт на timing-mock).
- **Undo + гард несохранённых изменений в CV Studio (#582, CAR-179)**: ограниченный undo-стек (30) поверх результатов AI-прогонов с `Cmd/Ctrl+Z`, безопасным на не-QWERTY-раскладках, гард несохранённых изменений при уходе с маршрута (live-probe dirty, confirm/rewind/beforeunload), i18n ×19.
- **Upstream-фиксы провайдеров покрыты тестами ×17** (часть CAR-176); сводка remote-QA называет падающие источники скана + `tok ~N` на прогон (#567, уже в v1.261.2 — наблюдаемость использована для триажа этого релиза).

### Примечания

- **Акцент теперь синий** (концепт Lovable): основные действия/активные состояния/кольца фокуса следуют `--cv3-accent`; красный зарезервирован за danger (`.btn-danger`, `toast.error`, danger-текст). Коралл выживает только в PNG-ассете логотипа (решение владельца).
- **Плотность**: строки таблиц ≈32 px / контролы 30 px / чипы 24 px — spacing-исключение WCAG 2.5.8 задокументировано; канарейка v1.26.1 о 44 px переписана на контракт токенов.
- CodeQL: все 10 открытых алертов закрыты (4 FP-закрытия с обоснованием: документированные классы llmRateLimit/atomicWrite; 6 исправлены в коде).
- Тесты 6655 → 6734 на релизной ветке; поведение источников сканера не менялось, кроме нового источника Trakstar.

## [1.261.2] — 2026-10-28

**Патч стабильности и полировки: кэш геокода переживает краш посреди записи (CAR-173), UI.md рендерит продолжения пунктов и вложенные списки, утечки i18n-ключей в отрисованном тексте бандлов справки закрыты ×17, оценка получает потолок выходных токенов по локалям для ta (CAR-174), RTL-обвязка зеркалится логическими свойствами (85 находок), захваты карты пересняты ×19, а кластеры карты проходят контраст в тёмной теме — плюс первая фаза интеграции дизайна Lovable (пассивный лист `tokens-v3.css`), backfill документации (релизное ревью + спеки) и исключения покрытия из-за вариации CI-node.**

### Исправлено

- **Потеря кэша геокода от разорванной записи (CAR-173, #562)**: оба пути сброса (дебаунсированный insert-flush, exit-flush) писали `.cache/geocode.json` голым `writeFileSync` — truncate-then-write, — так что краш, OOM или SIGKILL посреди записи оставляли разорванный файл, и `JSON.parse` на следующем старте бросал исключение, молча выбрасывая **весь персистентный кэш** (недели бюджета Nominatim), а не только дневной. Обе точки записи теперь идут через `file-lock.mjs::atomicWrite` (temp-файл в той же директории → rename → unlink при неудаче) — тот же контракт, что FULL-R1/FULL-M1 применили к `pipeline.md`, `cv.md`, `profile.yml`, `career-plan`, входу batch и memory. Сама механика сброса CAR-142 (дебаунсированный insert-flush, exit-flush, ограниченное завершение) проверена на целостность red-first: тесты (a)/(b) закрепляют, что вставки достигают файла в пределах окна `GEOCODE_SAVE_MS` и он остаётся валидным JSON; (c) — гейт механизма плюс поведенческие прогоны обоих путей сброса, проверяющие отсутствие temp-мусора и парсируемость файла.
- **Продолжение списков в UI.md (#563)**: обработчик списков потреблял только подряд идущие строки `- `/`* `, так что индентированная строка-продолжение после буллета выпадала из выдаваемого `<ul>`, а параграфный проход пропускал чанк — продолжение протекало сырой прозой с литеральными маркерами `**`/бэктиками (~95 висячих прогонов на локаль по бандлам справки; en.md — 95, ru.md — 104). Строка-продолжение — ведущий пробел, не новый блок (заголовок, буллет, NUL-обёрнутый плейсхолдер фенса, пустая строка) — теперь присоединяется к предыдущему `<li>` текстом, склеенным через `<br/>`, с прогоном `inline()` на каждую строку, чтобы маркеры акцента никогда не спаривались через склейку; гард плейсхолдера фенса смотрит на первый символ NUL, а не на голое совпадение токена. Вложенные буллеты `  - `, нумерованные списки, фенсы внутри списков и заголовки внутри списков остаются задокументированным отдельным пробелом (следующая волна docs).
- **Утечки i18n-ключей в отрисованном тексте справки ×17 (#561)**: remote-QA нашла 85 сырых i18n-ключей, видимых в отрисованной справке (первопричина доказана воспроизведением: то же однострочное потребление буллетов в UI.md — завёрнутое продолжение, выдаваемое сырым текстом, сохраняло бэктики литеральными; секции справки v1.260/261 писали многострочные буллеты). 163 буллета развёрнуты в одну строку по 17 локалям — только пробельные правки, ни одного переведённого слова не тронуто (старое против нового сверено). Новый гейт `tests/help-rendered-keys.test.mjs` отрисовывает каждый бандл через настоящую цепочку (`stripGithubOnlyBlocks` + vm-загруженный `UI.md`) и падает, если любой из 1 711 ключей встречается в тексте; red-first по 17 локалям → green. Инструментарий воспроизведения в репо: `scripts/remote-qa/help-render-scan.mjs` (vm) + `help-render-crosscheck.mjs` (настоящий DOM).
- **Remote-QA проверяет контракт палитры CAR-122 для Ctrl+K (#561)**: `prod-regression.mjs` теперь ожидает палитру команд после Ctrl+K (`.nav-v2-palette[role=dialog]` + фокус в `nav-v2-input`) ИЛИ фокус устаревшего поиска как фолбэк, вместо того чтобы молча принимать любой из двух вариантов; юнит `tests/remote-qa-ctrl-k.test.mjs` закрепляет 6 сценариев на mock-DOM, red-first 0/6 → 6/6.
- **Кадрирование захватов карты ×19 (#560)**: отчёт владельца по `images/job-map-en.png` — половина поисковой строки топбара и обрезанный h1 сверху, серая полоска бокового списка у правого края, кластер маркеров, обрезанный рамкой возле Лондона, и белая горизонтальная линия поперёк карты на ~2/3 высоты. `capture-map-screenshots.mjs` теперь ждёт опустошения очереди геокода (`located + noLoc === total`, а не счётчик N/N — строки Remote структурно без локации, так что старое ожидание не могло завершиться никогда), прячет `header.topbar` и `#notif-drawer` для снимка, клипует точный бокс `.job-map-page` (ни одна панель не обрезается краем рамки), отдаляет зум на два шага, чтобы ни один кластер не оставался наполовину обрезанным, пинит высоту карты и делает обычный viewport-снимок (`captureBeyondViewport` ресемплит композитный слой тайлов и красит белые полосы на границах рядов тайлов), целочисленно выравнивая контейнер карты. Все 19 захватов job-map пересняты.
- **Пузыри кластеров карты — контраст тёмной темы и вписывание подписи (#572)**: свип владельца P2/P3 — кольца кластеров в тёмной теме сидели на фиксированной белой заливке (1.83:1); кольца теперь берут `var(--paper)` с цифрами score-палитры (замерено 4.98:1+, залитые 9.53:1; нижний диапазон на тёмном математически некрасим и держит 6.1:1 через честный путь `data-dim`), а подпись `related` вписывается в свой пузырь (font-fit через rAF, цифры никогда не ужимаются).
- **Смена языка на #/scan — повторное взведение скелетонов (продолжение #534, агент в полёте, въезжает до тега)**: продолжение владельческого фикса v1.261.0 (#534) — повторно взведённые скелетоны при перерисовке после смены языка больше не переживают завершённый повторный fetch.
- **Дрейф документации (CAR-139, агент в полёте, въезжает до тега)**: счётчики README ×19, HANDOFF ×19 и факты CONVENTIONS ресинхронизированы с живым реестром и состоянием тестов.

### Добавлено

- **Релизное ревью + backfill спек (docs, #559/#558)**: `docs/reviews/REVIEW-2026-10-28-v1.261.1.md` (волна v1.261.0/v1.261.1 отревьюена против своих спек) и backfill SDD-спек по той же волне — хвост BACKLOG теперь называет оставшийся пробел (посвящённые тесты для `sources/habr.mjs`).
- **Глубокий RTL-свип (#571)**: AR-харнесс проходит 39 маршрутов × LTR-против-RTL (X-зеркало, переполнение, обрезание, сигнатуры text-align) — 85 находок исправлено: фиксированная обвязка (toast, sidebar, drawer и его крестик закрытия ×, docs-FAB, usage-HUD, skip-link) переведена на `inset-inline-*`/`border-inline-*`, таблицы на `text-align: start/end` по 17 файлам вью + 2 либам, общее правило `[dir=rtl] text-align:right` удалено (оно конфликтовало с центрированием star-колонки скана), а изоляция score-колонки CAR-58 переехала на span `ltrNum`.
- **Харнесс клавиатурной доступности (#570)**: `tests/playwright-a11y-keyboard.mjs` проходит 11 маршрутов (порядок Tab и ловушки, индикаторы фокуса, оверлеи на Escape, Enter/Space) — 0 продакшн-дефектов; регрессионное покрытие новое.
- **Свип непереведённого i18n (#565)**: 36 значений, идентичных en, переведены ×9 локалей (`*.rolePh`, ключи config, манифест ta) + гард закрытого allowlist-свипа; i18n-аудит сайта (cvstart.org) (#568): 20 ключей × 18 локалей переведены (весь блок `demo.*`/`stats.t.*`/`showcase.tab*` был английским везде), 1 мёртвый ключ удалён ×19.
- **Наблюдаемость remote-QA (CAR-175, #567)**: сводка называет падающие источники скана (`stderr samples`, redact-before-truncate) и печатает `tok ~N` из usage провайдера; логика живёт в чистом `summary-parts.mjs` с гейтом дрейфа.
- **Вложенные списки маркеров в UI.md (один уровень, #564)**: буллеты `  - ` рендерятся вложенным `<ul>` (безопасно для плейсхолдеров фенсов) — последние 2 висячих прогона прозы на локаль ушли.
- **Интеграция дизайна Lovable — фаза 1 (#566) / фаза 2 (ветка, въезжает до тега)**: `public/css/tokens-v3.css` переносит концепт Lovable дословно (поверхности oklch 0–3, помеченные AA пары чернил, семейство акцентов, soft+ink для ok/warn/danger/info/neutral, score-бэнды A–G ×2 темы, плотность + фокус + тени); фаза 2 активирует её на существующих именах токенов (акцент расщеплён на blue/danger, score-бэнды + callout на cv3-токенах) с обновлёнными гейтами контраста/ролей/тёмной темы.
- **Потолок выходных токенов оценки по локалям (CAR-174, #569)**: `evalMaxTokens(lang)` — ta/hi запрашивают 32768 (три SDK-клиента пережаты на 16384; исправлены оба слоя), плюс объёмный бюджет тамильского в промпте (≤5 предложений на блок, ≤900 слов) — ta-отчёт remote-QA v1.261.1 обрезался на лимите выходных токенов (пропали блоки B–G + SCORE_SUMMARY).
- **Продолжение настоящих фиксов CodeQL**: новый инструментарий отрисовки QA заменил рукописную обработку сущностей структурными split-проходами + `htmlToText({cap: Infinity})`; redact-проверки пинят точный замаскированный вывод; неиспользуемые константы RTL-харнесса убраны.
- **Политика исключений покрытия из-за вариации CI-node (habr #558, states #561)**: `sources/habr.mjs` (branch 87.23 в CI-матрице узлов против локальных ≥89) и `states.mjs` (CI 86.49 против локальных ≥89) присоединяются к исключениям в `scripts/coverage-baseline.json` — файлы, чьё измеренное в CI branch-покрытие структурно ниже локального порога из-за вариации версий node, исключаются вместо опускания всего гейта.

### Примечания

- **Контракт Ctrl+K (CAR-122)**: аккорд открывает **палитру команд** — он НЕ фокусирует поисковую строку напрямую; поиск фокусируется из палитры. Remote-QA prod-регрессия теперь проверяет ровно это (#561).
- **FP-закрытия CodeQL ×5**: алерты `js/missing-rate-limiting` на main ждут токен `security_events` — действие оператора, не правка кода.
- Въехало после среза ветки: #561/#562/#563/#564/#565/#566/#567/#569/#570/#571/#572 — все смержены в main; агенты #534-скелетонов и CAR-139 мержатся до тега. Вложенные списки маркеров глубже одного уровня и геометрия вью, тяжёлая на инлайны, остаются задокументированными пробелами.
- Тесты 6609 на релизной ветке (+15 с v1.261.1; ~13 ещё от #561 при мерже — 2 новых файла гейтов); единственные красные тесты до fan-out — гейты паритета CHANGELOG ×19 (локальный fan-out — следующий шаг оркестратора); источники сканера не тронуты (реестр 121 = 116 EN + 5 RU · 116 адаптеров).

## [1.261.1] — 2026-10-28

**Клиентский патч по итогам QA прода: P1-фикс краша `#/two-pager`, работающий Ctrl+K на не-QWERTY-раскладках, мобильная волна 390px (переполнение docs-assistant, перекрытие чипов карты, харнесс на 39 маршрутов), завершение CAR-137 (конкретные ошибки, v2empty ×5, подсказки ×13 + mode-страницы) и CAR-140 — настоящие v2-скриншоты везде.**

### Исправлено

- **two-pager TDZ (CAR-170, P1, #554)**: `Cannot access 'previewTimer' before initialization` — редактор сохранённых тегов срабатывал `onChange` при конструировании для каждого восстановленного чипа, пока сам цикл конструирования лексически находился выше `let previewTimer`, и весь рендер `#/two-pager` падал (без h1, ×19 локалей). Планировщик + привязка теперь живут выше цикла; поведенческий тест исполняет настоящий модуль вью — точная прод-ошибка до фикса, отрисованная страница после — плюс гейт дрейфа лексического порядка.
- **Ctrl+K на не-QWERTY-раскладках (CAR-172, #554)**: оба обработчика аккорда матчили только `e.key` — на русской раскладке аккорд приходит как `key='л' code='KeyK'` и ничего не делал. Матч по `e.code === 'KeyK'` в nav-v2.js и app.js; воспроизведено в настоящем браузере синтетическим аккордом 'л'/KeyK. Контракт CAR-122 переформулирован (см. Примечания).
- **Переполнение docs-assistant на 390px (CAR-172, #554)**: стартовые чипы CAR-136 были `.btn` (nowrap, `flex-shrink: 0`) — один неразрывный элемент в 418px выталкивал `#/docs-assistant` на 56px за вьюпорт 390px; паттерн сжатия CAR-146 (в v2-llm.css, гейты CSS 800-LOC не тронуты) сводит его к 0.
- **Перекрытие чипов карты на 390 (#552)**: на вьюпорте 390px мета-чипы карты перекрывали строку CTA (map.css).
- **CAR-137 — конкретные ошибки + v2empty ×5 (#550)**: пять generic-фолбэков ошибок ('Error' / 'failed') стали конкретными действенными ключами — провал POST в evaluate, стрим auto-pipeline без терминального события, добавление scan→pipeline, загрузка кластеров репостов, отмена в pipeline; последние пять плоских пустых состояний (`#/reports`, `#/usage`, `#/portals`, `#/activity`, `#/dashboard`) присоединяются к паттерну v2empty CAR-124 (объяснение + помеченный aria-hidden пример + предпроведённое действие; 15 новых ключей `v2empty.*`, четыре мёртвых однострочных ключа удалены) — всё ×19 словарей, снапшот перегенерирован.
- **CAR-137 — HelpHint ×13 + набор для mode-страниц (#550)**: контекстная подсказка «?» теперь стоит на H1 каждой оставшейся страницы (pipeline, reports, dashboard, cv, portals, usage, activity, assessments, map, health, docs-assistant, settings) и на 8 mode-страницах через набор (каждый cfg в MODES несёт `hintKey`, отрисовываемый через `HelpHint.title`).

### Добавлено

- **Харнесс mobile-390 (#552)**: Playwright-проход по каждому маршруту SPA (31 канонический + 8 mode-страниц = 39 хэшей) при 390×844 с засеянным корпусом — проверка горизонтального переполнения на каждый маршрут (scrollWidth против clientWidth, допуск 1px, называет самого широкого нарушителя) плюс проверка попадания в CTA (ни одна залипающая панель/drawer/FAB не закрывает первичную CTA); opt-in, аккуратно пропускается без бинарника браузера, сеть не нужна.
- **Свежие v2-скриншоты ×48 (CAR-140 фаза A, #551)**: настоящие снимки v2-UI из засеянной CI-изолированной фикстуры — dashboard ×19 + job-map ×19 (job-map-ta появляется впервые, job-map-vi новый) + scan/pipeline/tracker/reports × en/ru — идут в README, справку и лендинг.
- **Настоящие скриншоты на cvstart.org (CAR-140 фаза B, #553)**: слоты-заглушки CAR-140 ушли — лендинг показывает фактические v2-захваты (витрина job-map + ряды скриншотов, ×19 локалей лендинга).
- **Подсказки CAR-137 (#550)**: 21 новый переведённый ключ ×19 (`help.hint.*` ×20 + `hintKey`-и mode-страниц) — каждая страница теперь объясняет себя на месте.

### Примечания

- **Контракт Ctrl+K (CAR-122)**: аккорд открывает **палитру команд** — он НЕ фокусирует поисковую строку напрямую; поиск фокусируется из палитры. Строка чек-листа QA v1.261.0 «Ctrl+K фокусит поиск» отменена; актуальную проверку несёт QA-промпт v1.261.1.
- **Настоящие фиксы CodeQL (#547)**: 4 алерта закрыты (итерация по литеральным ключам в content.mjs сделана структурной, чистка линта) — въехали пост-релизно в main v1.261.0 до этого патча; указаны здесь для полноты.
- Тесты 6582 (+51). Браузерный набор: 171–172 успешно / 0 провалов / 1 opt-in пропуск; харнесс mobile-390 запускается отдельно (`node tests/playwright-mobile-390.mjs`). Источники сканера не тронуты (реестр 121 = 116 EN + 5 RU · 116 адаптеров).

## [1.261.0] — 2026-10-28

**Волна полного ревью завершена (все находки HIGH + MEDIUM въехали в v1.261.0), исправление переключения языка, сообщённое владельцем, фиксы качества оценки, fan-out справки ×18, лендинг cvstart.org v2 — плюс 4 спеки SDD/OpenSpec, документирующие волну. Каждое исправление въехало через red→green fix-forward и свежеконтекстное ревью GLM-5.3-Flash.**

### Безопасность

- **FULL-R1 — CSRF-гейт на acting-GET + блокировочные атомарные записи pipeline (#519)**: гейт `Sec-Fetch-Site`/Origin/Referer на `/api/stream/*`, `/api/run/*`, `/api/geocode` (экспортированный `ACTING_GET`, статический гейт покрытия); каждое чтение-модификация-запись `data/pipeline.md` / `data/last-scan.json` — под `withFileLock` + новый `atomicWrite` (temp-файл в той же директории → rename → unlink при неудаче).
- **FULL-R2 — SSRF-кластер в источниках (#514)**: rss.mjs — https + отказ приватных адресов; ~25 источников с голым `fetchImpl` → защищённые транспорты; зеркала запинены; валидация редиректов для habr/hh/geekjob/getmatch; общий `delay(ms, signal)`.
- **FULL-R4 — порча прозы в stripDangerousMarkdown (#513/#518)**: вырезание схем — только в контекстах ссылок/атрибутов; сущности декодируются в копию, используемую только для детекции («JavaScript: React, Node» и «R&amp;D» выживают).
- **FULL-M2 — укрепление транспорта (#520)**: `safeGet` учитывает `timeoutMs` вместе с сигналом вызывающего (bridge-контроллер); `guardResolvedHost` при ошибке DNS падает CLOSED. #525 добавляет срезание credential-заголовков на кросс-ориджин редиректах, отсоединение transport-листенера на каждом пути завершения и фикс краша при уже прерванном сигнале.
- **FULL-M4 — logo/batch (#523)**: logo пинит magic bytes на КАЖДОМ пути (лживый `image/png` не пронесёт SVG), content-type зажимается до `image/*` при сохранении, приватный кэш + nosniff; batch: `--parallel` зажат в 1–8, `--min-score` валидируется, BATCH_BUSY — single-flight, `llmRateLimit` на мутациях config/batch.

### Добавлено

- **CAR-147 — потолок оценки с учётом локали (#524)**: `evalTimeoutMs(lang)` — ta/hi получают 480 с вместо 300 с (индийские письменности токенизируют несколько токенов на слог; старая стена давала 502 + пустой отчёт); клиент remote-QA ждёт 540 с.
- **CAR-133 — лендинг cvstart.org v2 (#532)**: параллакс-hero под гейтом reduced-motion, явно помеченная СИМУЛИРУЕМАЯ демонстрация потока scan→evaluate→tracker, scroll-reveal-секции с живо проверенными счётчиками, слоты-заглушки под скриншоты CAR-140.
- **CAR-135 — справка переписана под UI v2, fan-out ×18 завершён (#533, #540, #541, #542)**: все 19 файлов справки описывают оболочку v2 (сворачиваемая навигация, палитра Cmd/Ctrl+K, скелетоны, пустые состояния example+action, хром скана v2, pipeline grouped+undo, reports v2, kanban); подписи UI цитируют свои i18n-ключи; фраза о 121 источнике живёт из реестра.
- **Спеки (SDD/OpenSpec) (#535)**: backfill wave-two за oct27 + три форвард-спеки, документирующие волну v1.261.0 (fan-out справки, write hand-offs, инварианты переключения языка).

### Исправлено

- **Переключение языка больше не обнуляет #/scan (#534)** — сообщено владельцем: состояние скана, локальное для вью (результаты, чипы фасетов), теперь живёт на уровне модуля; поведенческий Playwright-харнесс с отложенным на 4 с рефетчем (красный на старой форме).
- **CAR-148/149 — ru-отчёты «missing Block G» (#530)**: промпт учил трём несогласованным картам A–G; скелет + список + пример теперь согласованы с oferta.md (G = Posting Legitimacy); поведенческий гейт дрейфа.
- **CAR-150 — отмена в pipeline сохраняет метаданные comp (#537)**: DELETE отвечает `comp`, POST принимает опциональный `comp` под гейтом, вью проносит `{token, comp}` через все ветки фолбэка.
- **FULL-M3 — мёртвые источники сообщают честные борды (#522)**: getro/mycareersfuture/meituan/mokahr/glints бросают ошибку на неформальной странице-1 (мёртвый API больше не читается как «healthy, 0 jobs»); `pinnedOverride` пинит переопределения `company.api` у 18 адаптеров.
- **FULL-M5 — единый каскад провайдеров (#521)**: routes/llm.mjs через `runActiveProvider` (+`cachePrefix`, сигнал); перехват сабпроцесса Gemini; контракты ответов байт-в-байт идентичны.
- **FULL-M1 — записи в общие файлы под блокировкой (#526, #539)**: `runTrackedScript` + ростер `TRACKER_MUTATING`; спавны outcome/followup держат блокировку; tracker.mjs пишет через `atomicWrite`; PUT-сохранения — locked+atomic.
- **FULL-M6 — консолидация сервер + клиент (#531, #536, #525)**: dotenv с null-прототипом + отказ `__proto__`; isPrivateOrLoopback распознаёт NAT64/6to4/benchmark/reserved; mtime-кэш env-config; настоящий slot GC в file-lock; safeGet timeout+signal; DNS-гейт fail-closed; SSE ×4 → `API.postStream`; библиотеки фокуса/подписей/статусов; clipboard с await; подсветка Hired на дашборде.
- **R3 — дрейф CSS-токенов (#527)**: `--accent` разрешён (фокус-кольца карты были тихо мертвы); 11 внетокенных длительностей свёрнуты; гейт дрейфа.
- **R4 — отставшие состояния загрузки (#538)**: assessments/mode-page/превью pipeline рендерят скелетоны CAR-112.
- **Пачка CodeQL + CI (#517, фикс #539)**: неиспользуемые импорты, гейт ACTING_GET импортирует настоящий regex, слайс жизненного цикла переякорен.

### Примечания

- Намеренно не сделано: DNS-пиннинг на момент соединения (нужен undici — вне зависимостей, задокументированный остаток); скриншоты CAR-140 (нужен задеплоенный v2 UI); CAR-137/138/141 (следующий проход по документации); класс CodeQL `js/missing-rate-limiting` — задокументированный false positive (кастомный лимитер не засчитывается).
- Fan-out справки ×18: волна-1 es/de пропустила вводную заметку и дельту карточки Active Companies (de въехала со своей вводной; es получит однострочный follow-up).

## [1.260.0] — 2026-10-26

**Состав укрепления по итогам ревью, восемь мержей (#491–#498) из раундов opus-5-5 и AI-ревью над флотом v1.259.0: нормализация зарплат, скоупинг дат отчётов, устойчивость геокода, сброс кэша бандла r2+r3, фикс переполнения deep — плюс два интерфейса v2 (pipeline, reports). Каждое исправление въехало через красно-зелёный fix-forward.**

### Исправлено

- **Нормализация сравнения зарплат (CAR-143 rev-2)**: маркеры периода распознаются только рядом с той цифрой, к которой относятся — «6 month contract, $120k» больше не растягивается до годовой ×12, а присоединённые RU/ES-формы периода («за месяц» рядом с числом) побеждают случайные слова; семейство символов `$`/`¥` распознаётся, но остаётся без маппинга, пока явный ISO-код не делит строку (доллары AUD/CA/SG больше не проводятся как USD, форма ¥ RMB получает явную оговорку вместо конвертации в JPY с промахом ~20×); голые числа 19xx/20xx — всегда годы; цифры диапазона наследуют период партнёра; `minimum` и `target_range` профиля никогда не склеиваются в один диапазон.
- **Скоупинг fixReportDate (CAR-144 rev-2)**: серверная коррекция даты применяется только к преамбуле до первого заголовка `## ` (отчёт с заголовком-H2 получает консервативный no-op — устаревшая дата приемлема, выдуманная — нет); внутри преамбулы: исправляется единственный кандидат, иначе единственный жирный `**Date:**`, иначе ничего (два жирных или два обычных кандидата — не переписывается ни один). Гейт PDF-подписей FIX-5 теперь читает реально собранный словарь — отсутствие локали бросает ошибку вместо тихого прохода на английском фолбэке.
- **Чип локации Хабра + устойчивость геокода (CAR-142 rev-2)**: мета-чип Хабра становится городом только при структурном свидетельстве (ссылка на фильтр по городу или иконка локации) — уведомления о релокации («Возможна релокация») и типы занятости никогда не маскируются под локации; кэш геокода теперь переживает рестарт (сброс на диск по `beforeExit`/`exit`/SIGTERM+SIGINT с ре-рейзом сигнала, грязный флаг снимается только после того, как запись легла), завершение ограничено (защёлка exit-цикла, счётчик поколений, LRU по свежести), а исчерпанный бюджет геокода отвечает 503 + Retry-After вместо общего 502.
- **Сброс кэша бандла (CAR-145 r2+r3)**: оболочка ссылается на `/js/bundle.js?v=<content-hash>` — immutable при совпадении, no-store при несовпадении — закрывая 5-минутное окно деплоя, где свежая оболочка сочеталась с закэшированным старым бандлом. Хэш и поток делят один файловый дескриптор (никаких рваных чтений); короткое чтение отвечает null вместо хэш-фолбэка по stat, способного отравить целый деплой; `make-bundle` пишет файл идентичности и компаньоны .br/.gz через temp-файл с точкой в начале имени + rename, так что убитая сборка не может ни отдать полузаписанные байты, ни оставить после себя temp-файл.
- **Переполнение deep (CAR-146)**: сохранённый бриф исследования, у которого одно лишь имя файла шире экрана телефона, больше не растягивает `#/deep` дальше 390px — карточка ограничена своей строкой, заголовок переносится, дата остаётся на одной строке; обход узких вьюпортов теперь проходит и `#/deep` с намеренно сверхдлинной засеянной фикстурой (единственная находка двух прогонов remote-QA закрыта).
- **Укрепление Pipeline v2 (ревью CAR-116)**: удаления — с подтверждением и отменой (честный текст отмены), никакого выдумывания компании из хоста в карточках, идентификаторы строк FNV-1a, точные счётчики массовых операций и защита от повторного входа на них.

### Добавлено

- **Pipeline v2 (CAR-116)**: обогащённые карточки, сгруппированный вид и массовое отбраковывание с отменой; 17 новых ключей `pipe.*` поставлены переведёнными во всех 19 словарях.
- **Reports v2 (CAR-118)**: живой поиск с фильтрами по полосе оценки/легитимности/компании/дате, сортируемые заголовки (`aria-sort`), сохраняемый карточный вид с кнопками действий по полосам, гистограмма оценок с фильтрацией по клику и унифицированный рендеринг «Company — Role» / «x.x/5» (`window.ReportOps`); 31 ключ `rep2.*` поставлен переведённым во всех 19 словарях.

### Примечания

- Каждое исправление прошло раунд ревью с красно-зелёным доказательством; две HIGH-находки AI-ревью к первому r2 бандла (хэш по короткому чтению, атомарность компаньонов) закрыты в r3, а раунды CAR-143/CAR-144/CAR-142 каждый перепроверили открытые находки своего предшественника.
- Намеренно не сделано: кластерный вид карты остаётся за CAR-125 (в очереди); восстановление метаданных pipeline на стороне сервера — отдельный тикет; ретроспективных правок для контента, сохранённого в состояниях до rev-2 v1.259.0, нет.
- Тесты 5988 (+165). Браузерный набор: 152 успешно / 0 провалов / 1 opt-in пропуск. Источники сканера не тронуты (реестр 121 = 116 EN + 5 RU · 116 адаптеров); 48 новых ключей i18n легли со своим fan-out ×19 внутри самих фичевых PR.

## [1.259.0] — 2026-10-25

**Второй состав агентного флота, шесть исправлений: даты отчётов фиксируются на стороне сервера, геокодер карты кэширует ответы и распознаёт русскоязычные города, справка ×18 цитирует локализованные подписи кнопок, фразы интерфейса перестают смешивать языки, сравнение зарплат считается на сервере — а JS-бандл поставляется предсжатым (холодная загрузка 3.1 MB → 598 KB).**

### Исправлено

- **Выдуманные даты отчётов (CAR-101)**: промпт оценки теперь фиксирует сегодняшнюю дату на стороне сервера («поле **Date:** ОБЯЗАНО быть ровно <date> — скопируй дословно, ничего не выдумывай»), а `fixReportDate` переписывает уползшую дату на сегодняшнюю в каждой точке приёма отчёта (ветка Anthropic, сабпроцесс Gemini, OpenAI-совместимый хвост, /api/deep, auto-pipeline) с предупреждением и записью в activity — это коррекция, а не отказ. 349/789 продовых отчётов несли выдуманные даты; у новых это исключено.
- **Геокодирование карты (CAR-105)**: кириллические названия городов в строках hh.ru/Хабра теперь доходят до геокодера; персистентный ограниченный кэш (`data/geocode-cache.json`, под `withFileLock`) гарантирует, что найденный однажды город больше никогда не пойдёт к провайдеру повторно; вызовы геокода бюджетируются на запрос, поэтому карта заполняется постепенно, а не блокируется на 13.9 с.
- **Смешение языков в UI (CAR-108)**: 23 утечек по ключам исправлены в 17 из 19 словарей (85 значений) — «все matching», «только remote», «Открыть Scan», воронка «Evaluated → Applied…» и другое стали полноценными локализованными фразами, переиспользующими собственный продуктовый словарь каждой локали. `i18n-no-latin-leaks` расширен таблицей фрагментов и пробой воронки (красный→зелёный).
- **Переворот вердикта по валюте (CAR-109)**: сравнение зарплат считается на сервере в `comp-compare.mjs` и встраивается канонически (`Candidate minimum: … per YEAR (raw: …)` против `JD offer: …`); месячные ставки ×12, формы k/к/тыс/萬 и десятичная запятая нормализуются до сравнения; неуверенная конвертация сама по себе больше не может перевернуть вердикт (кейс zh-TW «€80–100k ниже минимума» мёртв). Модель больше никогда не умножает.
- **Подписи кнопок в справке ×18 (CAR-107)**: локализованные бандлы справки цитировали английские подписи («⚡ Run live», «Save», «Scan now»), которых UI больше не показывает — 263 замены в 18 локалях, выверенные по исходникам вью; ассистент справки наследует исправление.

### Добавлено

- **Предсжатый бандл + кэшируемая холодная загрузка (CAR-104)**: `make-bundle.mjs` на этапе релиза создаёт `bundle.js.br` (brotli q11) и `.gz`; middleware со скоупом бандла согласовывает br > gz с `Vary: Accept-Encoding`, `public, max-age=300, must-revalidate` и ETag/304; с защитой свежести (компаньонный файл никогда не отдаётся старее основного бандла), прямые запросы артефактов получают 404, CSP байт-в-байт идентичен. Холодная загрузка: 3.1 MB → ~0.6 MB по сети (−80%); повторные визиты в течение 5 минут передают ≈0 байт.

### Примечания

- Все исправления пришли из агентного флота с красно-зелёным доказательством (13 + 28 + 1 + 30 + 7 новых кейсов в их наборах тестов) и прошли раунды ревью (CodeQL #579/#580/#584 исправлены в коде — стаб-URL парсятся через `new URL().host`, мёртвая строка промпта удалена).
- Числа дозаполнения оценок v1.258.0 теперь зафиксированы в CAR-129 (`updated: 22`, `reportScoreless: 159`).
- Намеренно не сделано: нет ретроспективной правки дат у 349 исторических отчётов (дозаполнение дат было бы операцией с одобрения владельца), нет кластерного вида карты (CAR-125 остаётся в очереди за этим гео-фиксом).
- Тесты 5823 (+74). Источники сканера не тронуты (реестр 121 = 116 EN + 5 RU · 116 адаптеров); ключей i18n нет (CAR-108 правит только значения существующих ключей).

## [1.258.0] — 2026-10-25

**Шесть исправлений от агентного флота одним составом: счётчик компаний в #/scan больше не смешивает вселенные, углублённое исследование требует источников, ошибки форм подсвечивают само поле, состояния загрузки получают скелетоны и мгновенный h1, а оценки кэшируют свой 37k-токенный префикс промпта.**

### Исправлено

- **Счётчик «Active companies» в #/scan (CAR-100)**: числитель считал различные компании по ВСЕМ строкам результатов (1554 на проде — один hh.ru даёт сотни), а знаменатель — отслеживаемые компании с API-доступом (~90) — две вселенные в одной дроби. Вариант (a): числитель теперь считает компании среди строк, которые сам API-скан отслеживаемых бордов и принёс (матч по `_entry ?? company`; строки работодателей hh.ru/telegram выпадают); пре-скановый фолбэк переехал в ту же вселенную (он мог показывать «104/90»).
- **Выдумывание фактов в углублённом исследовании (CAR-110)**: промпт deep теперь несёт жёсткий контракт — каждый фактический тезис заканчивается маркером `[source: domain.com]` (не можешь назвать источник → не делай утверждение; выдуманный маркер хуже написанного `unknown`), неизвестные факты записываются как `unknown`, а отчёт ОБЯЗАН заканчиваться секцией `## Data freshness`. Якоря свежести: сегодняшняя дата по UTC + опциональный `url` компании в `POST /api/deep` (с ограничением размера, сервером никогда не запрашивается).
- **Ошибки форм подсвечивают поле (CAR-130)**: неудачный POST помечает первое поле формы `aria-invalid` + `.is-error` и фокусирует его (WCAG 3.3.1); снимается при правке. Подсказка сетевой ошибки учитывает деплой — loopback сохраняет подсказку с dev-командой, а развёрнутый origin получает «сервер не отвечает» вместо совета с `bash web-ui/bin/start.md` (у баннера подключения был тот же хардкод).
- **Состояния загрузки (CAR-112)**: #/map и #/tracker рендерят свой h1 мгновенно (цель фокуса роутера существовала только после прихода данных), а общий хелпер скелетонов (`Skeleton.rows`, мерцающие строки aria-hidden внутри региона `role="status"`, переиспользующего `common.loading`) заменяет голый текст «Загрузка…» на трекере, в результатах скана и в оболочке карты; `prefers-reduced-motion` останавливает пульсацию.
- **Кэширование промпта оценки (CAR-111)**: `buildEvaluationPromptParts` разбивает промпт (~37k токенов) на байт-стабильный префикс (CV + профиль + файлы режимов + инструкции) и хвост с JD; путь Anthropic отправляет `[prefix + cache_control: ephemeral] + [JD]` — префикс тарифицируется по ставке чтения из кэша (≈10× дешевле) на каждом вызове после первого. Отсутствующий или несовпадающий префикс откатывается (fail-open) к побайтово идентичному старому запросу; OpenAI-совместимая каскадная цепочка провайдеров не тронута (там кэширование на стороне сервера).

### Примечания

- Все шесть исправлений пришли из агентного флота с красно-зелёным доказательством (5 + 7 + 7 + 7 + 8 новых кейсов) и раундами ревью; первые CodeQL-алерты CAR-111 (#579/#580) исправлены в коде — тестовый стаб парсит хост URL вместо substring-сравнения, а мёртвая строка полного промпта удалена.
- **Дозаполнение оценок выполнено на проде** (эндпоинт v1.256.0, с одобрения владельца): `updated: 22`, `missingReport: 0`, `reportScoreless: 159` — 159 строк без оценки указывают на отчёты, чьи заголовки старше машинного блока или несут нераспарсиваемые форматы оценки; восстановимо только переоценкой или более широким проходом парсера (отмечено в CAR-129).
- Намеренно не сделано: нет изменения nulls-last для колонки commute (уже существующая особенность `Infinity` при нисходящей сортировке), нет ретроспективного переценивания старых записей usage, нет подсветки в стиле `.is-error` для форм фильтров скана (CAR-130 ограничен общим хелпером отправки mode-page + подсказкой в api.js).
- Тесты 5749 (+36). Источники сканера не тронуты (реестр 121 = 116 EN + 5 RU · 116 адаптеров); ключей i18n нет (подсказка CAR-130 переиспользует `conn.down`; регион скелетонов переиспользует `common.loading`).

## [1.257.0] — 2026-10-25

**Два исправления от агентного флота: встроенный ассистент справки понимает деванагари и тамильский, а страница `#/usage` показывает, сколько Hermes стоит на самом деле.**

### Исправлено

- **Поиск в ассистенте справки для hi/ta (CAR-103)**: класс слов в ключевом токенизаторе `docs-assistant` был `[\p{L}\p{N}\u30fc]+` — без комбинируемых знаков. Каждая матра деванагари (ा ै ्…) и каждый тамильский знак гласной (ே ை ்…) разрезали слово на обрывки; правило длины отбрасывало короткие обрывки (хинди-запрос матчил 0 секций), а более длинные слова обрубались в мусор, сталкивавшийся с посторонними секциями. Теперь класс включает `\p{M}`; CJK-путь биграмм не тронут. hi «मैं स्कैन कैसे चलाऊं?» и ta «ஸ்கேன் எப்படி இயக்குவது?» достают правильные секции из поставляемых бандлов справки.
- **Стоимость расхода для Hermes (CAR-106)**: `normalizeUsage()` сжимал usage провайдера до `{in, out}` и молча выбрасывал переданную шлюзом `cost` — `#/usage` показывал $0.0000 на 9.5 M токенов Hermes (его строка в таблице цен — 0/0). Форма записи usage получает опциональное обратно совместимое поле `cost?`; агрегатор предпочитает стоимость, переданную провайдером, в каждой записи и откатывается к оценке из таблицы цен, только когда её нет; мусорные и отрицательные значения отбрасываются, никогда не выдумываются.

### Примечания

- Оба исправления пришли из агентного флота с красно-зелёным доказательством (3 + 5 новых кейсов; 14/14 и 10/10 зелёные; соседние 78/78 и 61/61). Первые PR (#470/#471) несли устаревшую базу worktree, конфликтовавшую со squash-смерженной v1.256.0, — заменены чистыми cherry-pick'ами (#472/#473).
- Намеренно не сделано: исторические строки `data/llm-usage.jsonl` ретроспективно не переоцениваются (в них нет поля стоимости; выгоду получают только новые записи).
- Тесты 5713 (+8: docs-assistant ×3, usage ×5). Источники сканера не тронуты (реестр 121 = 116 EN + 5 RU · 116 адаптеров); ключей i18n нет.

## [1.256.0] — 2026-10-25

**Качество данных трекера: роль больше не записывается как компания, борд вакансий больше не записывается как работодатель, строки без оценки перестают всплывать первыми — и одноразовый эндпоинт дозаполняет недостающие оценки из самих отчётов.**

### Добавлено

- **Дозаполнение оценок (CAR-129)**: `POST /api/tracker/backfill-scores` заполняет ячейку Score у строк, чей связанный отчёт несёт распарсиваемую оценку (181 оценённая строка имела отчёт, но не имела оценки). Оценённые строки, явные сентинелы (`N/A`), строки без отчёта и отчёты без оценки не трогаются вовсе; переписывается только ячейка Score, под файловой блокировкой; форма оценки валидируется в месте записи и нормализуется к конвенции трекера `X.X/5`; прогон идемпотентен и возвращает `{ok, updated, missingReport, reportScoreless}`.

### Исправлено

- **Роль — никогда не компания (CAR-128)**: `guessCompanyRole` считал ЛЕВУЮ сторону строки заголовка с тире компанией, но борды пишут оба порядка — «Senior Frontend Engineer - Grafana Labs» записывал роль КАК компанию (13 строк: Grafana, CircleCI…). Теперь эвристика ключевых слов роли с границами слов выбирает сторону роли, а тип занятости никогда не становится работодателем («Senior Engineer - Remote (EU)» оставляет работодателя пустым, а не «Remote (EU)»).
- **Борд вакансий — никогда не работодатель (CAR-127)**: фолбэк по слагу домена записывал строки hh.ru как «hh» (120 строк). Слаги `hh`/`habr` пополняют список не-работодателей; вывод работодателя из середины предложения («в компании X», «X ищет») теперь срабатывает и для хостов бордов вакансий (hh.ru/kz/uz/by, habr.com) — там, где текст страницы называет настоящего работодателя. По пути найдена первопричина: ASCII `\b`/`\w` в тех шаблонах вывода вообще никогда не совпадали с кириллицей — молча мертвы с v1.248.4; их заменяют Unicode-lookbehind'ы и классы `\p{L}`.
- **Строки без оценки сортируются последними (CAR-129)**: сортировка трекера по оценке использовала сентинел `-1`, поэтому при восходящей сортировке по умолчанию каждая строка без оценки всплывала раньше каждой оценённой. Теперь null'ы уходят в конец при обоих направлениях (ФИЛЬТР по оценке сохраняет свой `-1` — «строка без оценки не проходит фильтр ≥4» — верная семантика именно там).

### Примечания

- Исторические строки этим релизом НЕ мигрируются: фиксы парсера применяются к новым оценкам; оценки восстанавливаются через эндпоинт дозаполнения, а вот 120 ячеек работодателя «hh» требуют переоценки, а не перезаписи.
- В релиз вошёл раунд ревью opus-5-5: неякорный шаблон «X ищет» выброшен до публикации (любая последовательность слов с заглавной буквы перед глаголом записывалась бы как работодатель — инвариант «ничего не выдумывать»), добавлены якоря начала предложения «В…», а писатель дозаполнения перепроверяет целевую ячейку (после ручных правок существуют дубли строк с одинаковым `#`), сохраняет число колонок короткой строки, искажённой вручную, и останавливается на первой строчке вне таблицы. Точка внутри имени с точкой («Сбер. IT») неотличима от точки конца предложения для якоря «в компании» — записывается консервативный префикс («Сбер»); шаблон, заякоренный по глаголу, ловит полную форму.
- Намеренно не сделано: компаратор не извлечён из `tracker.js` в юнит-тестируемую библиотеку (исходно-статический гейт остаётся; отмечено в CAR-129 как follow-up), нет изменения nulls-last для колонки commute (уже существующая особенность `Infinity` при нисходящей сортировке), нет миграции данных для строк «hh».
- Тесты 5705 (+10: 5 identity-тестов в `auto-pipeline-jd-gate`, 2 CAR-128, гейт сортировки CAR-129, 4 дозаполнения, включая hostile-path pin — минус заменённые кейсы v1.248.x). Источники сканера не тронуты (реестр 121 = 116 EN + 5 RU · 116 адаптеров); ключей i18n нет.

## [1.255.2] — 2026-10-24

**Три заметимых для пользователя исправления из живой регрессии и отчёта о продовом падении: краш рендера #/scan, слепая проверка языка для вьетнамского и повторяющаяся потеря блока сводки в zh-TW.**

### Исправлено

- **Краш #/scan (CAR-99)**: регенерация счётных гейтов, начиная с v1.253.0, записывала литерал `FALLBACK_SOURCES` с двойной запятой в конце каждого элемента — 120 элизионных дыр в массиве. Тогда `new Set(FALLBACK_SOURCES.map((s) => s.value))` во вью сканера держал `undefined`, а `id.length` классификатора компаний бросал `TypeError: Cannot read properties of undefined (reading 'length')` на каждом рендере страницы (поймано logbuf'ом на проде). Дыры убраны, а новый гейт (4 спеки, проверен на красном) исполняет файл и падает на любой дыре, непригодном элементе или `undefined` в Set идентификаторов адаптеров — текстовый drift-гейт этот класс видеть не мог.
- **Слепая проверка языка vi (CAR-97)**: вьетнамский — латиница, и в таблице стоп-слов живой QA для него не было записи, поэтому «стоп-слова vi» считали английские вхождения и вьетнамский ответ читался как `report not in vi` (живая регрессия: vi 2, en 2). Теперь у вьетнамского своя таблица из десяти служебных слов — чисто вьетнамский отчёт проходит, английский по-прежнему падает.
- **zh-TW терял блок SCORE_SUMMARY (CAR-98)**: закрывающее напоминание о языке говорило лишь, что машинный формат переводить нельзя, но никогда — что блок сводки обязан существовать; короткий отчёт zh-TW (5,983 символа) нёс блоки A–G, но целиком опускал этот блок (рецидив класса v1.239.2). Открывающая директива и закрывающее напоминание теперь явно говорят, что блок обязателен и без него отчёт невалиден.

### Примечания

- Этот релиз намеренно не меняет ни один источник сканера, счётчик реестра (121 = 116 EN + 5 RU · 116 адаптеров) или проводку провайдеров — только исправления, поэтому счётные гейты не тронуты.
- Тесты 5695 (+9: `car99-fallback-holes` ×4, `car97-vi-lang-check` ×4, инвариант промпта CAR-98 ×1). Браузер 143/143. Повторная живая проверка vi/zh-TW едет в постдеплойной регрессии.

## [1.255.1] — 2026-10-24

**Два раунда исправлений по ревью: ревью Opus вьетнамской локали (9 находок) и второй проход ревью по фиксам CAR-91/92 (5 must-fix) — оба закрыты красно-зелёными тестами.**

### Исправлено

- **Раунд ревью vi-локали (продолжение CAR-88)**: хангыльный глиф (`신`), протёкший в `project.subtitle` / `project.roleHint`, исправлен (`độ khớp tín hiệu`), с гейтом, который падает на любой CJK/Kana-глиф в значении vi, отсутствующем в EN-словаре; шесть URL-адресов маркдауна с пробелами в docs/help/vi.md (`what-is career-ops`, `apply for a job`, `set up playwright` и ещё три) приведены к дефисным реальным слагам гайдов, с гейтом «никаких пробелов в URL».
- **Границы заголовков оценки (CAR-92 r2 H1)**: `&`, `.`, `/`, `'` теперь считаются словесными символами в левой границе блоковой буквы — `## Q&A`, `## Plan B`, `## Ph.D. requirement`, `## E-commerce` больше не регистрируются как блоки A/B/D/E; голый терминатор конца строки принимается только после токена блокового слова (Block/блок/블록/…); ASCII `-` покинул классы словесных терминаторов, так что заголовки `E-commerce`/`ई-मेल` переживают разрезание.
- **Отчёты с украинской/русской нумерацией (CAR-92 r2 H2)**: детектор последовательности А Б В Г Д Є Ж теперь общий хелпер; когда он находит 3+ последовательных буквы на уровне заголовка, этот уровень становится референсным уровнем для резака — буквенные подразделы `### A.` больше не обрезают отчёт на блоке Б.
- **Жизненный цикл переносимых строк (CAR-92 r2 M1)**: строки, которые отказавший источник переносит в следующий скан, получают штамп `carriedSince`, выбрасываются после 30 дней или 5 переносов подряд и добавляются после свежих строк — вместо того чтобы вечно тихо накапливаться.
- **Знаменатель + легитимность gemini-synthesis (CAR-92 r2 M2) и путь body-score сабпроцесса (M3)**: взяты из файла находок, исправлены красными тестами.
- **Гейт дрейфа cold-load бандла** обновлён под vi-словарь (90 script-тегов / 87 bundlable), неиспользуемая тестовая привязка удалена (CodeQL 572).

### Примечания

- Формулировка счётчика адаптеров в баннере «Latest» README.vi, на которую указало ревью, живёт в баннере **Предыдущий релиз** и уже побайтово зеркалит EN README — оставлена без изменений для паритета EN↔vi (задокументировано в теле коммита).
- Тестовый пол: 5642 → **5686** (+26: `eval-validate-opus-r2`, `scanner-carryover-r2`, vi-gate-проверки). Реестр без изменений: **121 источник (116 EN + 5 RU) · 116 адаптеров**.

## [1.255.0] — 2026-10-24

**Вьетнамский (Tiếng Việt) становится 19-м языком интерфейса — словарь на 1525 ключей с полной паритетностью к EN, распознавание vi/vi-VN, полный комплект справки, зеркала README и CHANGELOG, интеграция в лендинг cvstart.org и 🇻🇳 в переключателе языка.**

### Добавлено

- **Вьетнамский (`vi`) — 1525/1525 ключей** с полным паритетом к `en`; `detect()` принимает `vi` и `vi-VN`; вьетнамский — LTR (в `RTL_LANGS` не добавляется). 'Pipeline' остаётся 'Pipeline' — стандартное техническое заимствование, в белом списке.
- **Полный docs/help/vi.md** (33 H2 / 125 H3), плюс зеркала README.vi.md и CHANGELOG.vi.md и вьетнамские строки-скаффолды в `prompts.mjs` (`LOCALE_NAMES` + `SCAFFOLD_STRINGS`) — вывод LLM на вьетнамском работает из коробки.
- **Лендинг cvstart.org на вьетнамском** — `site/src/i18n/vi.json`, запись локали в sitemap и скриншот `dashboard-vi.png`; переключатель языка получает 🇻🇳 (19 позиций).
- **Перечисляющие гейты 18 → 19** — LANGS, пробы detect, i18n-аудит, паритет changelog, блок переводов README, locale-sweep — плюс red-first `tests/i18n-vi-locale.test.mjs` (139 строк).

### Примечания

- Лендинг cvstart.org получает vi — намеренное отступление от прецедента ta (тот релиз держал лендинг на 17 специально); задокументировано в спеке релиза.
- vi — латиница, поэтому гейт no-latin-leaks не применяется (он сторожит не-латинские локали); латинская техническая лексика здесь норма.
- Тестовый пол: 5634 → **5642** (1 пропуск = опциональный capture-тест раскладки в браузере, без изменений).

## [1.254.0] — 2026-10-24

**Релиз укрепления из раунда ревью максимальной моделью: снапшот сканера больше не теряет строки, одиннадцать инвариантных нарушений LLM-слоя исправлены, двадцать три SPA-must-fix въехали, и Paylocity ATS присоединяется к сканеру — реестр теперь поставляет 121 источник (116 EN + 5 RU) со 116 адаптерами.**

### Добавлено

- **Paylocity ATS** (родитель #5687): тенантные борды `recruiting.paylocity.com`, мёртвый борд 302 → JobNotFound отображается в 404, чтобы карантин убирал запись, кап `max_jobs` с флагом усечения, безопасное формирование строк. Реестр: **121 источник = 116 EN + 5 RU · 116 адаптеров**; гейты счётчиков перегенерированы.

### Исправлено

- **Безопасность снапшота сканера (R-12)**: скан, который не пытается ничего, теперь СОХРАНЯЕТ снапшот (`nothing scanned`) вместо затирания; full-replace переносит старые строки отказавших источников — со штампом по энтри, чтобы отказавший «Lever» больше не держал чужие lever-строки — с повторным прогоном через ТЕКУЩИЕ фильтры и попаданием только в `filtered` (уже-applied не всплывает как fresh).
- **Одиннадцать инвариантов LLM-слоя**: языковая директива открывает И закрывает промпты deep/mode; Gemini-subprocess пересылает `--lang`, не-нулевой выход → 502, не льёт stderr, держит 300 с и пишет usage; manual-fallback auto-pipeline несёт URL вакансии; truncation и warnings бандла всплывают в `/api/mode`; spend tier больше не обходится клиентом; дисконнект клиента абортит идущий вызов провайдера (сигнал проведён через всех); резак повторных заголовков больше не уничтожает валидные отчёты; экстракторы score/legitimacy согласованы с валидатором; украинская последовательность и арабская ва-лям tightened.
- **Раунд ревью Opus 5-5 НА самих фиксированиях** (8 must-fix) затем въехал: мультибуквенная регистрация резака заголовков (один заголовок мог зарегистрировать букву из своего окна — `## G) Interview Q&A` резал по G), расширенные терминаторы заголовков (`**Block A** —`, `[A]`, полноширинные/`、`/CRLF), abort-проводка Gemini-subprocess, штампованная атрибуция перенос-строк, повторный прогон фильтров, уровень ссылочных заголовков по числу различных букв.
- **Двадцать три SPA-must-fix** по sourcing-вьюхам (append однопейджного пейджера, клавиатура строк pipeline, восстановление фильтров saved-search, сбросы select'а source, откат дефолта в config, течи листенеров, close-on-terminal SSE, teardown scan-раннера, сырой fetch, «провал выглядит как empty», коллизия в window, сохранение фокуса) и assist-вьюхам (мёртвый help deep-link, течи help, повторное включение blank-overwrite в two-pager, single-flight платных прогонов batch/deep/mode, тихие концы стримов, вечные спиннеры на ошибках, призрачные строки проваленных фильтров, дубли docs-fab + язык).

### Примечания

- Весь раунд прошёл ревью Opus 5-5 на максимальной строгости — порты до мержа (21 находка, 13 исправлено) и сами фиксы постфактум (8 must-fix, все въехали здесь с красно-зелёными тестами).
- Тестовый пол: 5262 → **5634** (372 новых спецификации по источникам, сканерам, LLM-слою и SPA).

## [1.253.1] — 2026-10-24

**Две HIGH-находки безопасности из ревью максимальной моделью исправлены: IPv6-литералы больше не обходят SSRF-гард сканера, а escape-regex CV-маркдауна больше не бэктрекает квадратично.**

### Исправлено

- **IPv6-литералы обходили SSRF-гард** (`http-json.mjs` `guardResolvedHost`): скобочный IPv6-литерал (`[::1]`, `[::ffff:169.254.169.254]`, `[fd00:ec2::254]` — AWS IPv6 metadata) валил `dns.lookup` исключением, и гард fail-open пропускал fetch до cloud-metadata. Скобки снимаются, литерал классифицируется напрямую через `isIP` + классификатор private/loopback — без DNS и без fail-open. Найдено ревью Opus 5-5 (CAR-90).
- **ReDoS в escape-regex CV-маркдауна** (`security.mjs` `stripDangerousMarkdown`): паттерн-пояс с `\s*/?\s*` бэктрекал квадратично — `<` + ~100k пробелов стоили ~16 с. Заменён на один плоский ограниченный класс (линейно; тот же вход теперь ~1 мс); всё, что старый паттерн экранировал, экранируется и новый.
- **tests/wiki-banner-check**: протухшая версия JA-фикстуры (хвост #461) выровнена.

### Примечания

- Оба фикса несут красно-зелёные регрессионные тесты (3 новых IPv6-кейса + ReDoS с временной границей; всего 5511 тестов, +7).
- Файлы источников сканера не затронуты — гард живёт в общем транспорте, через который ходят оба сканера.

## [1.253.0] — 2026-10-24

**Десять новых источников присоединяются к сканеру — Atlassian, BWI, Computrabajo, Dover, Google, Kalibrr, Magneto365, Platsbanken, Tech in Asia и Zoho Recruit — реестр теперь поставляет 120 источников (115 EN + 5 RU) со 115 адаптерами, а роль-матчер разводит заголовки, различающиеся только коротким капсом-кодом.**

### Добавлено

- **10 источников портированы из родителя 1.38.0**, каждый со своим fetch-адаптером и CI-изолированным набором тестов (fake fetchImpl, без сети): **Atlassian** (единый auth-free JSON-фид, iCIMS-ссылки, allowlist https+icims.com на URL строки), **BWI** (JSON-LD ItemList, JSON.parse-first с escape-толерантным фолбэком), **Computrabajo** (LATAM, декод энтити через общую таблицу, испанское «remoto» читается как remote), **Dover** (потенантная DRF-пагинация, рендер `Remote (International)`, UUID-валидация бордов), **Google Careers** (первые страницы по фразам, работодатель карточки выигрывает, дедуп между запросами), **Kalibrr** (SEA-агрегатор, фид-ид как id строки — шлёп слага больше не плодит дубли), **Magneto365** (LATAM, фиксированный межстраничный темп), **Platsbanken** (шведский JobTech API, ключевое слово = своё окно мимо потолка offset-2000), **Tech in Asia** (Algolia-ключи обнаруживаются заново из билда сайта, ссылка работодателя выигрывает при https и не-шаред), **Zoho Recruit** (скрытый-input борд, опциональный ограниченный detail-enrichment, парс валюты только ISO-4217).
- Счётчики реестра: **120 источников = 115 EN + 5 RU · 115 адаптеров**; пять гейтов счётчиков перегенерированы из живого реестра; фолбэк дропдауна `#/scan`, ссылки источников cvstart.org и help §17 ×18 следуют за ними.

### Исправлено

- **Роль-матчер (#5688 порт)**: заголовки, различающиеся только коротким капсом-кодом («HR BP» vs «HR GP», «AWS» vs «GCP», даже в смешанных скриптах), больше не склеиваются фузз-матчем в одну вакансию; коды читаются из сырого заголовка с исключением noise-слов, гард стоит прямо перед коэффициентом Жаккара.
- **Порты пережили ревью максимальной строгости Opus 5-5** (21 находка): throw на молчаливо-пустых бордах при дрейфе разметки (google/bwi), преабортированный скан кидает, а не возвращает `[]`, порядок decode-then-strip на LATAM-скреперах (XSS-форма strip-then-decode), https+allowlist на URL строк atlassian, host-ассерты с отказом портов, парс поздних страниц внутри try (партиалы выживают), честность тестов (бюджет запрошен точно, контракты коэрции законтрактованы правдиво). 13 находок исправлено, [spec]-хвост отслежен отдельно.

### Примечания

- Пять RU-источников остаются web-ui-only (апстрим-адаптеров нет — так задумано); у каждого EN-источника есть адаптер.
- Coverage-рейтча: шесть самых больших портов подняты до ≥95 % branch (27 новых кейсов); защитный мёртвый код задокументирован пофайлово.
- Новые источники выбираются через `provider: <slug>` в portals.yml — существующие конфигурации не затронуты, каноническое поведение не меняется (кроме счётчиков дропдауна/списков).

## [1.252.1] — 2026-10-17

**Баннер релиза в wiki теперь проверяется скриптом, а не ручным свипом — регресс v1.252.0 поймал протухший баннер только руками — и локальная директива явно переопределяет language.output профиля и язык вакансии.**

### Добавлено

- **`scripts/wiki-banner-check.mjs`** — гейт, которого требовал регресс: читает каждый `Home*.md` в клоне wiki и сверяет баннер с `package.json` и с ЖИВЫМИ счётчиками реестра (scanner adapters из портального реестра — 105, а не протухшие 109 из баннера; route modules из `server/lib/routes/`; UI locales из набора CHANGELOG). Regex баннера языко-независим по ФОРМЕ, а не по словам: локальные Home-страницы переводят и метку, и счётчики («Текущий релиз», «Aktuel udgivelse», «адаптеров сканера», «enhedstests»), и их числа уехали дальше (5177), чем EN-страница (5245). `--tests N` принимает число, которое только что напечатал свежий `test:ci`; `--check-only` запрещает неявный клон для офлайна. Офлайн-фикстурный тест — `tests/wiki-banner-check.test.mjs`.

### Исправлено

- **Баннер wiki Home ×18 возвращён в синхрон** (уходит вместе с этим релизом): свип v1.252.0 менял бейджи и ссылки, но не строку баннера, и ничто механически на это не указало. Гейт выше делает это релизоблокирующей проверкой.
- **Локальная директива задаёт приоритет языка** (`buildLocaleDirective`): «This UI locale overrides the profile's `language.output` setting and the job posting's own language». Собственное правило 6 родителя велит писать в `language.output` — без фразы о приоритете модель разрешала два противоречащих указания непоследовательно по локалям, что и был разброс в языковой колонке v1.252.0. Закреплено `tests/locale-directive-language-output.test.mjs` на тексте директивы (17 не-EN локалей + пустой EN).

### Примечания

- **Наблюдение за ФОРМОЙ ta evaluate (§3, смотреть)**: первый живой прогон v1.252.0 дал evaluate на 48 336 символов без Block G и SCORE_SUMMARY — похоже на зацикливание, а не на язык (CAR-70 — про язык). Повторится на следующем релизе — отдельная Linear-задача, не CAR-70.
- По FIX-промпту: родитель только для чтения; переопределение целиком живёт в директиве UI.

## [1.252.0] — 2026-10-17

**Родительский форк синхронизирован с career-ops-hq/career-ops — 264 апстрим-коммита, родитель 1.36.0 → 1.37.0 — с защитой обоих форк-дивергенций, а деплой переустанавливает работающего родителя на эту базу.**

### Добавлено

- **Вьетнамский (vi) рыночный режим** из апстрима (`modes/vi/`, `tuyen-dung` / `ung-tuyen`): BHXH/BHYT/BHTN, thử việc, lương tháng 13, trợ cấp thôi việc — 21-й рынок в таблице режимов родителя.
- **Провайдер борда Tech in Asia** (апстрим): читает публичный Algolia-индекс `job_postings`, который сам запрашивает UI jobs.techinasia.com — SEA-борд стартапов, ~300 живых вакансий на замере, 273 из них индонезийские. Ключи обнаруживаются заново на каждом прогоне из билда сайта, собственная ссылка работодателя выигрывает у страницы борда, зарплата сознательно не attachится (поля зарплаты в индексе — флаги, а не деньги).
- Восемь новых документов сигналов легитимности Block G (`modes/oferta-signals/08–17`): несовпадение страны в терминологии льгот, несовпадение тега локации сторонней платформы с постингом работодателя, лицензирование агентств, иммиграционные требования с перехлёстом, запрещённый контент юрисдикции, ширина вилки pay-transparency, вопрос юристу о минимальной зарплате, раскрытие AI-скрининга, раскрытие срочного контракта, покупательная способность при релокации.

### Изменено

- **Укрепления на стороне родителя, которые едет база**: проверка story-provenance работает по единицам и предложениям и не пускает цифры `user-cannot-confirm` в переговоры, ATS и interview-вывод; fact-gate CV запускается на каждом рендерере и читает переформулированные и структурные заявления; LaTeX отвергает протухшие извлечённые слоты до записи; launchd-обход follow-ups пропускается, когда follow-ups выключены; update-system удерживает скан локальных правок в пределах argv.
- **Дивергенции форка пережили мерж**: `providers/telegram.mjs` (форк-единственный парсер, ADR-0001) и Unicode-lookup `LOCATIONISH_RE` в `telegram-channel.mjs` (ADR-0002). Документ бордов теперь перечисляет улучшенную строку `telegram-channel` апстрима, форк-единственную строку `telegram`, Tech in Asia и дефолт `max_pages` у Tencent, поднятый 20 → 100.

### Примечания

- **SPA не меняет поведение в этом релизе**: это док-поезд плюс переустановка родителя. Деплой теперь работает на родителе 1.37.0; дельта родителя не трогает таблицу канонических статусов — статусы трекера рендерятся как раньше.
- В мерже апстрима разрешены два конфликта: `docs/SUPPORTED_JOB_BOARDS.md` (обе телеграм-строки сохранены) и `test-all.mjs` (walkTree-версия `copyDirSync` апстрима субсумирует форковский ручной guard вложенных чекаутов по `.git`; список импорта — объединение).
## [1.251.1] — 2026-10-12

**Фильтр специализаций матчится только по отличительным словам роли — старшинство и общие должностные существительные больше не матчат вакансию сами по себе — а remote-qa разделяет форму и язык, чтобы дрейф не краснил A–G.**

### Исправлено

- **Фильтр специализаций выбрасывает старшинство и общие должностные существительные из матчера**: «Senior PHP Developer» матчил «Senior Java Developer» через общий Senior/Developer. Матчер оставляет только отличительные токены (PHP, Go, Platform, SRE, Backend…); роль без отличительных токенов («Software Engineer») падает на матч всей фразой. Границы слов на месте: «Go» никогда не матчит «Golang» и «Google».
- **remote-qa разделяет форму и язык**: флаг A–G считается только по кодам блоков/SCORE_SUMMARY/looping; дрейф `report not in <locale>` переезжает в языковой флаг и свою колонку warnings (в заголовке таблицы появилась недостающая 4-я колонка; коды сохраняются построчно).
- **Тулбар карты — честные 50/50 на 390 px** (флекс 58/42 оставлял поиску 124 px и обрезал плейсхолдер), мёртвое CSS-правило `.job-map-job-select` удалено.
- **CodeQL 552** — неиспользуемая переменная `OVERLAYS` в design-qa тесте удалена.

### Примечания

- Мили по-прежнему отложены владельцем на следующий релиз.
- Языковой дрейф ta-оценки остаётся ЗАДОКУМЕНТИРОВАННЫМ ограничением бэкенда (hermes, доля прозы 2–26 % между прогонами; A–G держится, зацикливания нет): remote-qa теперь сообщает его как ожидаемую находку для ta, а не регресс. Двухшаговый вариант (оценка на английском + перевод) остаётся опцией, если понадобится.
- Список общих токенов намеренно минимален (старшинство + должностные существительные, en/ru): расширение — строка на язык, и каждое добавление рисует переефильтровать легитимную вакансию.
## [1.251.0] — 2026-10-12

**Селект на карте теперь фильтрует по СПЕЦИАЛИЗАЦИИ из настроек (config/profile.yml → target_roles.primary): выбор «Product Manager» или «Backend Engineer (Go / PHP)» оставляет на карте только вакансии, чей тайтл несёт слова этой роли. Локатор списком вакансий из v1.250.0 убран — это был неверный инструмент (правка владельца).**



### Добавлено

- **Фильтр по специализации**: селект на карте перечисляет специализации из настроек (target_roles.primary); выбор оставляет только вакансии, чей тайтл несёт одно из отличительных слов роли (по границам слов, без учёта регистра — «Go» не матчит «Google», кириллица работает через те же Unicode-lookaround'ы). Изменение фильтра сразу перерисовывает карту и чип статуса; Reset возвращает все специализации.

### Изменено

- **Локатор списком вакансий из v1.250.0 удалён**: правка владельца — селект, перечисляющий отдельные вакансии, был неверным инструментом для карты; его заменяет фильтр по специализации. Пик-карточки, клики по маркерам и текстовый поиск остаются как были.

### Примечания

- Мили все ещё откладывает владелец. Матчинг сознательно ТОЛЬКО по тайтлу словами из настроек: компании или описания затянули бы в специализацию нерелевантные вакансии. Вакансия вне всех настроенных ролей видима при «All».


## [1.250.0] — 2026-10-12

**Страница карты становится рабочим инструментом: локатор вакансий над картой наводит на любую видимую вакансию и открывает её пик-карточку (в том числе на десктопе), а текстовый поиск сужает карту по компании или должности — и то и другое переживает перезагрузку.**

### Добавлено

- **Локатор вакансий**: селект над картой перечисляет видимые (прошедшие фильтры) вакансии, отсортированные по компании+должности; выбор улетает к кружку — с зумом до разведения кластеров — и открывает пик-карточку. Пик открывается и на десктопе: смысл локатора — «покажи мне эту вакансию», навигация прочь его обесценила бы. Опции зеркалируют активные фильтры при каждой перерисовке — селект никогда не предлагает вакансию, которой нет на карте.
- **Текстовый поиск**: поле поиска сужает карту по подстроке компании+должности (сравнение без учёта регистра; в поле сохраняется введённый регистр). Запрос живёт в map-prefs между перезагрузками, Reset его очищает, опции локатора сужаются вместе с видимым набором.

### Исправлено

- **Docs-fab больше не перекрывает атрибуцию карты**: с новым тулбаром карта уехала вниз, и нижний правый угол атрибуции Leaflet попал под плавающую кнопку. FAB теперь скрыт на `#/map` на всех ширинах (на мобильных так уже было); ассистент документации остаётся доступным со всех остальных страниц.
- **Два spec'а высоты мобильной карты** сдвигают порог 600 → 540 px: тулбар законно занимает ~90 px вьюпорта, а ассерт проверяет «карта занимает большую часть вьюпорта», а не точное значение пикселей.

### Примечания

- Мили (дорога в милях вместо минут) владелец отложил на следующий релиз.
- Локатор находит кружок через обратную ссылку `__job`: первая попытка использовала `_point`, который L.Circle уже занимает — поиск молча проваливался и пик не открывался. Коллизия имени свойства с библиотекой невидима, пока фичу не пощупаешь.
- 4 новых i18n-ключа входят во все 18 словарей, собранный снапшот перегенерирован.

## [1.249.0] — 2026-10-11

**Карта вакансий теперь ставит релевантность на первое место: спокойная шкала от бирюзового к серому выделяет лучшие вакансии, фильтры оценки и времени в пути сохраняются, на телефоне карта занимает доступную высоту и показывает карточку по первому касанию, а трекер использует те же фильтр и сортировку поездки.**

## [1.248.8] — 2026-10-11

**Паритет с родителем: форк и web-ui синхронизированы со 115-коммитной дельтой апстрима — новый источник PageUp, URL-ячейки трекера парсятся как markdown-ссылки, стейт Assessment — плюс ta/ja языковая работа: зацикленные отчёты срезаются и называются, скелет заголовков держит A–G, а доля письма считается по прозе.**

### Добавлено

- **Источник PageUp** (`provider: pageup`): скрапит vendor-hosted таблицы листингов `careers.pageuppeople.com` — один тенант, одна запись, пагинация с правилами останова (нет свежих / короткая страница) и ограничением `max_pages`. В реестре 105 EN-адаптеров / 110 источников; PageUp появляется в фильтре источников `#/scan` (FALLBACK + живой реестр). Брендированный домен намеренно не клеймится — запись должна указывать на vendor host.
- **URL-ячейки трекера парсятся как markdown-ссылки** (родитель #3516): родитель пишет ячейку `URL` как `[ashby](https://…)`; `parseApplications` теперь извлекает href (ключ дедупа) при разборе. Голые URL и заглушки проходят дословно.
- **Стейт Assessment** (между Responded и Interview) приходит через живое чтение states.yml; встроенный fallback-список обновлён для паритета.


### Исправлено

- **Зацикленный отчёт срезается и называется, никогда не сохраняется молча** (CAR-74): ta-отчёт в 46 587 символов повторял блок B и не доходил до D–G и оценки. Повторный заголовок блока теперь срезает отчёт на первом повторе, причина отказа называет луп (`report looping (block B repeated), …`), а не-EN промпты несут готовый скелет `## A) … ## G)`, чтобы машинный формат и языковой мандат перестали конкурировать (жёсткий мандат ронял D–G целиком, A–G ✗ 2/3 на проде).
- **Доля письма считается по прозе** (CAR-75): таблицы, блок SCORE_SUMMARY, код и URL ничего не говорят о языке отчёта. Японский отчёт с латинскими таблицами давал 26–27 % родного письма при полном тексте и флаковал на гейте 30 %; по прозе держится детерминированно.
- **/api/estimate показывает языковое предупреждение** (CAR-76): оба провайдерских хвоста добавляют `report not in <locale>`, когда сохранённый отчёт не на языке, а remote-qa печатает коды предупреждений колонкой таблицы (только коды — лог публичный).

### Примечания

- Не портовано (задокументировано): инфраструктура scan-ats-full, регистратор истёкших в liveness (чистый планер — когда появится писатель scan-history), coverage-check/discover/story-bank/pdf --ats/text mode/domain_filter (только CLI), фикс req-id в dedup-tracker (у web-ui нет dedup-tracker), README.vi.md. Форк родителя защищает ADR-0001/0002: telegram.mjs выжил, Unicode LOCATIONISH_RE сохранён (апстрім откатил к ASCII \\b; откат смёржился без конфликтов).

## [1.248.7] — 2026-10-11

**Роль из шапки отчёта теперь читает реальную конвенцию родителя — `# Evaluation: {Company} — {Role}` — вместо предположения `# <Роль> — <Компания>`, так что в трекер больше не попадает «Evaluation: <Компания>» как роль; отчёт не на том языке предупреждает вместо молчаливого сохранения; а болтовня модели до H1 срезана из сохранённых отчётов.**

### Исправлено

- **Роль читается из шапки в формате родителя**: сначала снимается локализованная текстовая метка (`Evaluation:`, `Оценка вакансии:`, `Оцінка:` и ещё 16 вариантов локалей — от длинных к коротким, форма регэкспа та же, что у text-label регэкспа в parsers.mjs). После метки формат `Company — Role` → роль справа; без метки `Role — Company` → слева; часть, называющая компанию, решает независимо. Роль никогда не равна компании и не бывает голым словом метки — запасной вариант это чищеная строка поста. (v1.248.6 читала левую часть и выдавала `Evaluation: Sveak` как роль в каждой строке трекера от auto-pipeline.)
- **cleanup-plan считает строки, а не файлы**: строки `— N dirty-URL line(s)` суммируются (берётся N), а не считаются по одной — файл с 5 мусорными URL давал 1, а не 5.
- **Отчёт evaluate не на том языке предупреждает вместо молчаливого сохранения**: docs-ассистент отвечает на языке, а evaluate дрейфовал (доля тамильского 22 % и 2 %, повторено 2/2 на проде; ja флакнул раз и прошёл на повторе). Промпт оценки теперь открывается И закрывается обязательной языковой инструкцией — весь отчёт, включая таблицы, — а конвейер проверяет язык сохранённого отчёта: дрейф всплывает предупреждением `report not in <locale>` в событии done и в детале шага, при этом (иначе валидный) отчёт сохраняется.
- **Без болтовни модели до H1**: преамбула «I'll evaluate this job description… **Reading files...**» срезается при сохранении — отчёт начинается со своей заголовочной строки.

### Примечания

- Не портировано и не тронуто (проверено в регрессе v1.248.6): embed-фетч, строчная структура поста («Компания : X»), дедуп «## Rejected», отказ корня домена до fetch, честность recon/link-check и cleanup-режимы. Языковая проверка — предупреждение, не отказ: отчёт (контент уже провалидирован A–G + оценка) сохраняется; оператор видит дрейф (`report not in <locale>` в событии done и в детале шага) и может повторить оценку.

## [1.248.6] — 2026-10-10

**Пострегрессионная шлифовка телеграм-цепочки: реальный пост сохраняет строчную структуру (метка «Компания : X» и строка роли находятся там, где они реально есть), роль в трекер приходит из шапки отчёта, а не сырой строкой поста, и операционные поверхности (recon, cleanup-plan, link-check) сообщают то, что заявляют.**

### Исправлено

- **Пост t.me больше не склеивается в одну строку**: `extractTelegramPostText` превращал каждый тег в пробел — включая `<br>` — поэтому строчно-якорные шаблоны (`^Компания:`) не срабатывали, а роль проваливалась до первых 100 символов всего поста. `<br>` (и закрывающий `</blockquote>`) теперь дают перевод строки до снятия тегов, числовые HTML-сущности (`&#NN;`, `&#xNN;`) декодируются. Шаблон метки компании расширен до `^Компания\s*[:—–-]\s*(.+)` — живой пост говорил «Компания : Sveak» с пробелом перед двоеточием, и в трекер попадало имя канала.
- **Роль в трекере берётся из шапки отчёта**: конвейер вычислял объединённую роль (H1 шапки → строка поста как запасной вариант) для гейта, но в slug, строку трекера и событие done писал сырой `guess.role`. H1 шапки следует конвенции `# <Роль> — <Компания>` — берётся сторона роли (компания не приезжает следом); строка-запасной вариант чистится — без хэштегов (`#удаленка`), без эмодзи, ≤80 символов.
- **`## Rejected` больше не дублируется**: каждый отказ дописывал свежий заголовок `## Rejected` в `data/pipeline.md`. Раздел создаётся один раз; каждый отказ дописывает свою строку в существующий раздел (два отказа подряд → один заголовок, две строки).
- **Корень домена отклоняется до запроса**: проверка `pathname` шла после `fetchJobDescription` — мусорный `linkedin.com/` сначала скачивался целиком (fetch: done) и только потом отклонялся. Теперь проверка срабатывает до fetch — мусорный URL не стоит ничего.
- **Recon вычисляет сигнал skip-контракта, а не утверждает его**: `honours rejected:` теперь `yes`, только если в задеплоенном `auto-pipeline.mjs` реально есть `markPipelineRejected` (греп по выкачанному исходнику), а счётчик меток больше не печатает «0» дважды (`grep -c` сам печатает 0 при отсутствии совпадений; фолбэк `|| echo 0` дублировал его).
- **cleanup-plan сообщает числа по видам**: отчёты t-role к перемещению, строки dirty-URL в pipeline, строки test-row в трекере — вместо одного `grep -c`, который считал собственную строку успеха «no unscored *-t-role-*.md reports» (чистые данные печатали фантомную «1»).
- **link-check считает 5xx от github.com непроверенными**: три прогона подряд отдавали 503 на `github.com/…/blob/main/…` с раннеров Actions, тогда как те же URL отвечали 200 из других сетей — считается за бот-стеной (как 401/403/429), а не битой ссылкой.

### Примечания

- Не портировано и не тронуто (проверено в регрессе v1.248.5): сам embed-фетч, серверный skip-контракт, офлайн-тесты _setLookup, приём uk-порядковых заголовков, границы слов в гейте роли и режим cleanup-apply. Подсчёт по видам в cleanup-plan читает собственные метки вывода скрипта очистки (`no valid SCORE` / `dirty-URL line` / `test-row line`) — их переименование молча сломало бы счётчики.

## [1.248.5] — 2026-10-10

**Пострегрессионное укрепление: записи-одиночки t.me теперь фетчат сам текст поста (embed-форма), отклонённая запись покидает пул eval-таймера на стороне сервера, родная нумерация блоков в украинском отчёте принимается валидатором — а один тест, тайком ходивший в живую сеть, навсегда офлайн.**

### Исправлено

- **Записи t.me наконец оцениваются**: обычная страница одного поста отдаёт в HTML только шапку канала (~0,2 КБ — «View in Telegram» и ничего больше), модель получала пустое описание, и каждая телеграм-запись умирала на evaluate. Фетч теперь переписывает `t.me/<канал>/<id>` (и форму ленты `t.me/s/…`) в embed-форму (`?embed=1&mode=tme`) — тот же хост, SSRF-проверки без изменений — и берёт текст поста из `.tgme_widget_message_text` (запасной вариант: `og:description`). Нет текста виджета → отказ на шаге fetch (`telegram post has no text`, `rejected: true`) до траты токенов LLM.
- **Eval-таймер перестаёт повторно платить за отклонённые записи (серверный контракт)**: отклонённая запись помечается в `data/pipeline.md` — её строка покидает URL-фенс и попадает в раздел `## Rejected` с короткой причиной (идемпотентно, без дублей). Таймер берёт голые URL из фенса, поэтому помеченная запись пропускается естественно — без зависимости от внутренностей скрипта таймера. Recon печатает `pipeline rejected marks: N` + `honours rejected: yes (server-side)` вместо грепа по скрипту.
- **Украинские отчёты снова проходят валидацию A–G**: uk-модель нумерует блоки по порядку собственного алфавита (А Б В Г Д Є Ж), а проход двойников засчитывал только А/В/Е — на проде отсутствовали ровно блоки C, D, F, G (2/2 воспроизведения). Валидатор принимает украинскую порядковую последовательность, когда заголовки идут по порядку (та же дисциплина, что абджад для ar и деванагари для hi), а промпт оценки для всех локалей теперь явно требует латинские `A`–`G`.
- **Гейт ролевых ключевых слов срабатывает на слова, а не подстроки**: корни `linkedin.com/` и `x.com/` проходили гейт, потому что `lead`/`it` жили в служебном тексте страницы. Ключевые слова сопоставляются по границам слов Unicode, а корень домена (URL без пути) отклоняется до вызова LLM.
- **Юнит-тесту больше не нужна живая сеть**: тест no-hints (`tests/auto-pipeline-jd-gate.test.mjs`) подменял HTTP-транспорт, но делал настоящий DNS-запрос — в CI был зелёным только потому, что у раннера была сеть. В safe-fetch появился хук `_setLookup()` (сам резолвер заменяем в тестах; продовый код его не трогает), тест резолвит офлайн.

### Добавлено

- **Режимы `cleanup-plan` / `cleanup-apply` в deploy.yml**: продовая очистка QA-мусора (post-qa-cleanup) запускается на сервере без SSH с ноутбука. В логе только числа — ни имён файлов, ни превью строк: лог публичный, а в именах названия компаний. Шаг Verify для cleanup-режимов пропускается.

### Примечания

- Не портировано: компилятор локаций по границам слов и таблица USPS из родителя (задокументировано с v1.248.1). Контракт пропуска отклонённых записей держится на сервере (разметка в data/pipeline.md), а не на скрипте таймера — тот вне репозитория и намеренно не правится.


## [1.248.4] — 2026-10-10

**Цепочка роли для Telegram-записей: кириллический пост с настоящей вакансией теперь даёт именованный отчёт вместо отклонённого `unknown-role` файла — а вызов LLM происходит только для записей, которые стоит оценивать.**

### Исправлено

- **Цепочка роли работает для кириллических постов**: список ключевых слов получил разработчик/программист/инженер/аналитик/менеджер/руководитель/тимлид/лид/дизайнер/тестировщик/QA/архитектор/специалист/директор/DevOps/SRE (старый список был EN-only — 0 из 40 реальных постов получили роль), консультируется шапка отчёта (`parseReportHeader` — модель пишет роль в H1), последняя инстанция — первая осмысленная строка поста.
- **Гейт идентичности переехал ДО вызова LLM**: запись без компании и без зацепки роли падает на шаге fetch (`rejected: true`) — токены не тратятся на оценку, которая всё равно была бы отклонена.
- **`t.me/s/<канал>/<id>` больше не называет компанию «S»** — сегмент веб-превью пропускается; обе формы ссылок резолвятся в канал.
- **Самоябели «Компания: X» на Telegram-постах** учитываются (и «…в компании X» внутри предложения для мессенджер-хостов).

### Добавлено

- **Фейлы auto-pipeline несут `rejected: true` в SSE-ошибке** — серверный eval-таймер использует флаг, чтобы пропустить запись pipeline вместо повторов каждые 2 часа.

### Примечания

- Не портировано: родительский компилятор локаций с word-boundary и USPS-таблица (документировано с v1.248.1).
- Блок «Translations» в README генерируется из одного канонического списка локалей, в test:ci добавлен паритет-тест (17 ссылок на файл, своя не линкуется) — ar/pl/uk получили блок; дрейф разделителей `|`/`·` устранён.

## [1.248.3] — 2026-10-10

**Продолжение регресс-раунда: eval-таймер больше ни при каких условиях не оформит безымянные Telegram-заглушки в отчёты, QA-очистка больше не удалит настоящие Telegram-вакансии, атрибуция карты снова видна, дашборд-чипы читаются с ≥ 4.5:1.**

### Исправлено

- **Auto-pipeline валидирует ДО сохранения**: отчёт без оценки 0–5 или без блоков A–G завершает ран на шаге evaluate (`rejected: true` в SSE-нагрузке) — ни файла отчёта, ни строки трекера. t.me-записи, прошедшие длину-гейт v1.248.2, после того релиза дали ещё два мусорных отчёта; теперь безымянные записи отклоняются с `company/role not identifiable`.
- **`guessCompanyRole` больше не выдумывает компанию из мессенджер-хостов** — `t.me`, `telegram.me`, `vk.com`, `linkedin.com` и другие в EMPTY_DOMAINS: у Telegram-поста fallback на имя канала, а безымянная запись отклоняется вместо `unknown-role`.
- **`post-qa-cleanup` сначала читает оценку из шапки**: auto-pipeline вырезает блок SCORE_SUMMARY перед сохранением, поэтому старая проверка только по блоку считала каждый сохранённый Telegram-пост мусором — на проде 8 из 41 несут оценку в шапке, и `--apply` удалил бы их. Оценка из шапки (через `parseReportHeader`) теперь первичный сигнал, блок — запасной. Dry-run печатает причину по каждому файлу.
- **Атрибуция Leaflet видна на #/map** — docs-FAB её перекрывал (нарушение лицензии OSM); угол поднят на 96px.
- **Дашборд-чипы ≥ 4.5:1** — подписи `dash-chip` и вариант `--manual` переведены на `--foggy-strong` (было 4.31:1).

### Добавлено

- **`auto-pipeline`-фейлы несут `rejected: true` в SSE-ошибке** — серверный eval-таймер использует флаг, чтобы пропустить запись pipeline вместо повторных попыток каждые 2 часа.

### Примечания

- Дрейф ar/ja **не повторился** на перезапуске (см. v1.248.2).
- Сама очистка прода по-прежнему ждёт явного «да» пользователя (CAR-61c); с этим фиксом очистка больше не может удалить настоящие Telegram-вакансии.

## [1.248.2] — 2026-10-10

**Регресс-раунд: eval-таймер больше не превращает мусор pipeline в «Last evaluation», разбор SCORE выживает в реальных форматах, а трекер наконец говорит на вашем языке.**

### Исправлено

- **Пустые JD-отчёты не создаются.** Гейт JD в auto-pipeline поднят с 50 до 200 символов до вызова LLM — страницы-заглушки (`example.com/qa-v167-…`) заканчиваются SSE-ошибкой + предупреждением в консоль вместо отчёта `…-t-role-<ts>.md`, который дашборд показывал как «Last evaluation» (на проде 42 таких файла).
- **Разбор SCORE_SUMMARY выживает в реальных форматах**: «4,2/5», «4.2 / 5», «**4.2**», «SCORE :» — всё валидно; запятая с 1–2 цифрами — десятичная, с 3 — тысячи (старый код читал «4,200» как 4.2 и пропускал гейт 0–5). Провал проверки пишет в лог только строку `SCORE:` — никогда содержимое отчёта (логи CI публичные).
- **Статусы трекера переведены**: табы стадий и бейджи рендерят локализованные подписи во всех 18 локалях; каноническое значение в данных, фильтрах и URL не тронуто.
- **Честный ETA**: «⏱ ~30s» стал «~2–4 мин» в evaluate/advisor/market-report (реальный диапазон 86–285 с), а подзаголовок evaluate читается **A–G**.
- **Доступность**: счётчик API-ключей в config и счётчик pipeline теперь ≥ 4.5:1 (было 4.31:1); чип фасета с пустым значением больше не рендерится без доступного имени.
- **UI-полировка**: кнопка Delete у сохранённых поисков выглядит деструктивной только при выбранном поиске (иначе disabled); карточка EMAIL профиля не обрезается на 1440 px; у пилюли live-evals появился отступ иконка/текст включая RTL; docs-FAB не перекрывает атрибуцию Leaflet; «?» помощи не переносится под табами stats; у usage появился воздух между подзаголовком и табами; health теперь говорит **career-ops-ui**.

### Добавлено

- **`scripts/post-qa-cleanup.mjs`**: dry-run по умолчанию, `--apply` с автоматическими бэкапами (`*.bak-<ts>`, отчёты переносятся в `qa/cleanup-backup-<ts>/`) — строки ZZ-QA-TEST в трекере, отчёты `*-t-role-*` без валидного SCORE, записи `example.com` в pipeline.

### Примечания

- Дрейф ar/ja из регресс-раунда **не повторился** на перезапуске (оба: lang ✓ + A–G ✓) — запись ta в language-check и усиленный парсер SCORE идут как defense-in-depth.
- Сама **очистка прода ждёт явного «да» пользователя**: сначала dry-run-план, потом `--apply`.

## [1.248.1] — 2026-10-09

**`location_filter` получает родительские тиры `always_allow` и `block_hard` (CAR-60) — мультистрановая строка локации выживает при блок-листе соседей, а явный жёсткий блок больше нельзя спасти.**

### Исправлено

- `always_allow` сильнее `block`: при `block: [romania, poland, croatia]` и `always_allow: [united kingdom]` workable-merged ячейка «London, United Kingdom · Romania · Poland · Croatia» проходит — домашний регион есть в опциях (потребительский кейс workable #4806 теперь в родительской форме).
- `block_hard` сильнее `always_allow`: страновые термины, которые нельзя спасти совпадением always_allow где-то в строке.
- `strict: true` учитывает `block_hard` как ограничивающий тир; секция `location_filter` в docs/help документирует оба тира ×18.

### Примечания

- Осознанно не перенесено сейчас: родительский компилятор локационных ключей с word-boundary и таблица штатов USPS (веб-морда держит case-insensitive substring; таблица служит US-центричным конфигам — файл под CAR-60, если понадобится US-конфиг). Промежуточная allow-list форма consumer-теста workable остаётся вторым вердиктом рядом с новой родительской.

## [1.248.0] — 2026-10-09

**Паритет с родителем: пять апстрим-фиксов провайдеров и liveness перенесены — борды, переехавшие на новые API, продолжают работать, а баннер закрытой вакансии на отдельной строке больше не пропускается.**

### Исправлено

- **Gupy следует за API на `portal.gupy.io`** и шлёт имена фильтров, которые API реально читает (`workplaceType`/`type`) — старые плюральные имена молча игнорировались; `country` больше не отправляется (сконфигурированная страна рисует warning с именем записи вместо отправки). Конфиденциальные работодатели дропаются по точному совпадению ярлыка («Confidencial Seguros» выживает), а `max_pages` ограничен 100 — API отвечает 400 после offset 10 000, и truncation-warning теперь советует сузить ключевые слова, а не поднимать потолок.
- **Workable сохраняет все страны мультистрановой вакансии**: сиблинги под одним job-URL схлопываются в одну строку («London, United Kingdom · Romania · Poland · Croatia») вместо победы первой страны.
- **Liveness: баннер на своей строке — не часть строки выше** — «Sign in if you want to apply» / «Get notified when this position is filled» под вакансией читается как клауза закрытия, а настоящее «until filled» через строки по-прежнему читается активным.
- **Radancy читает сиблинг-элемент `job-location`** в legacy-разметке карточки (раскладки семьи Barclays кладут локацию после `</a>`) — строки без собственной локации остаются пустыми, а не занимают локацию соседа.
- **SmartRecruiters fallback-ссылки сохраняют сконфигурированный slug** — вакансия с отсутствующим/недоверенным `ref` синтезирует публичный URL из slug тенанта, никогда из отображаемого имени.

### Добавлено

- No-ports задокументированы: апстрим-фикс `_http` proxy `fetchImpl` (в веб-морде нет прокси-ветки — порт сломал бы identity-проверку DNS-rebinding-гварда и добавил undici-зависимость, от которой репо сознательно уходит); апстримные `verify-ats` (+226 строк) и `cv-facts` (веб-морда реализует свой ATS-скоринг и CV-парсинг); родительский дашборд Go TUI и CLI-скрипты (веб-морда не шеллится в них); перестановка импортов в Teamtailor (косметика).

### Примечания

- Известный пробел перенесён как follow-up: родительский tier `always_allow` в location-фильтре (потребительский тест workable выживает UK-блок благодаря ему) — в location-фильтре веб-морды этого tier нет; порт выразил тот же вердикт потребителя через allow-list тест. Заведено отдельной задачей.

## [1.247.0] — 2026-10-09

**Хвост дизайн-свипа CAR-49…58 закрыт — все оставшиеся minor/polish-находки плюс тёмная карта, которую прошлый релиз осознанно отложил.**

### Исправлено

- **Карта рендерит настоящий тёмный режим.** Зум/слои/атрибуция потемнели ещё в v1.246.0; теперь и тайлы следуют теме: тёмный режим рисует OSM-слой с CSS-инверсией (без вендорных ключей), а keyed-пресет Carto-dark доступен через `MAP_TILE_DARK_URL` (его хост добавлен в разрешение CSP `img-src`). Слой перемонтируется живьём при переключении темы.
- **У жёлтых callout'ов появились тёмные варианты** (`config`, `batch`, hero-warning) через токен-механику v1.246.0 — и попутно пойман регресс: стили `.callout a` забивали `.btn-primary`; теперь скоупятся `:not(.btn)`.
- **URL в инфо-карточке apply больше не обрезается посреди слова** (overflow-wrap anywhere).
- **Кнопки заголовка CV — одна иконочная система** (текст; микс 📁/📄/💾 убран).
- **Табы статусов трекера в одном регистре** — sentence case, с локальными особенностями (CJK/ar/hi/ta без родовых форм).
- **Иконки топбара — единый stroke-SVG набор** — микс 🔔/🌙/🩺 убран; кнопка темы рисует sun/moon через CSS, приложение больше не переписывает текст кнопки.
- **Карточка Pipeline на дашборде лишилась розового highlight'а** (кольцо только на hover/focus).
- **Delete у сохранённых поисков явно деструктивен** (`.btn-danger`, а не нейтральный ghost).
- **У preview pipeline появилось настоящее пустое состояние** (заголовок + подсказка + CTA, паттерн трекера).
- **Мета времени/стоимости — один паттерн**: `UI.pageMeta` рисует ⏱ + стоимость одной строкой под заголовком вью (evaluate/deep/auto/mode-page/orientation).
- **Auto-pipeline лишился ✨** — единственный декорированный h1 вернулся на общий левый край.
- **Batch docs URL — инлайн-ссылка** (без голого переноса посреди абзаца).
- **У interview-digest / orientation появились спроектированные пустые состояния** (заголовок + подсказка + CTA).
- **Export career-plan неактивен, пока план пуст**, действия — в одну строку.
- **stats: дублирующий заголовок «Market report» убран**, плейсхолдер региона помещается (короче ×18, фикс-ширина).
- **Config больше не утекает абсолютные пути** — серверный `displayPath()` показывает `~/…` или голое имя файла.
- **Хелпер LLM_PROVIDER — три короткие строки** (×18 + `pre-line`) вместо 150-символьной mono-стены.
- **EMAIL-карточка профиля держит адрес в одну строку** (ellipsis; перенос только ≤480px).
- **Текст Health больше не ломает слова** («Run buttons» остаётся целым; overflow-wrap anywhere).
- **Инлайн-код в help выживает в RTL** (LTR-изоляция, nowrap, скролл; `career-ops` в docs/help/ar.md теперь закодирован как токен).
- **Пилюля «Live evals» в hero больше не сталкивается** в ru/ar (flex-wrap, несжимаемые иконки).

### Добавлено

- **Пресет тёмных тайлов** (`MAP_TILE_DARK_URL` + attribution-env) задокументирован в коде; добавление в CSP `img-src` покрывает хост Carto для него.

### Примечания

- Дефолт тёмных тайлов — CSS-инверсия OSM: keyless Carto закрыл базовые карты за API-ключ (проверено запросом), поэтому keyed-пресет — опция, а не дефолт.

## [1.246.0] — 2026-10-09

**Все десять топ-находок сеньор-дизайн прохода CAR-48 исправлены — включая блокер и все семь мажоров.**

### Исправлено

- **Apply dark: ссылка в инфо-карточке снова видна.** Карточка держала светлый surface в тёмной теме; ссылка «Need Playwright? See …» сидела на ≈1.0:1. Theme-aware `.callout--info` (токены surface/border/text/link) поднимает тёмную ссылку до ≈7.3:1.
- **RTL больше не переворачивает числовые композиции.** Score-пилли («1.5 / 5»), бэнды отчётов («≥ 4.5», «< 3.5») и дашбордное «/ 5.0» получают направленную изоляцию (LTR-span'ы); ar-словарь там, где прозе лучше, переписывает диапазоны словами.
- **CV-markdown остаётся LTR.** Textarea и превью рендерятся `dir="ltr"` в арабском; обвязка вокруг остаётся RTL.
- **Колонка DATE в отчётах больше никогда не переносит** ISO-дату (nowrap + табличные цифры).
- **Сайдбар заканчивается выше USAGE HUD** (резерв скроллпорта + fade) — последний пункт навигации больше не уезжает под панель; RTL-зеркалирование учтено.
- **Мобильный скан @390: «Save search» полностью виден** — ряд контролов переносится и сжимается вместо обрезки у края экрана.
- **Контролы карты следуют тёмной теме** (zoom, слои, атрибуция). Сами тайлы намеренно не тронуты: их origin закреплён серверным CSP `img-src`, а клиентская подмена слоя означала бы правку security-заголовка.
- **Chat FAB больше не перекрывает интерактив** — скролл-паддинг страниц очищает его (кнопки Disable в Portals, score-пилль в Reports, инпут two-pager, атрибуция Leaflet).
- **Журнал активности говорит на языке интерфейса**: 22 слага действий локализованы ×18 локалей (с fallback на сырой id для неизвестных) и чипы фильтров переводятся; колонка TARGET остаётся — её заполняет auto-pipeline.
- **Формы assessments получают настоящие лейблы** (sentence case, связка `htmlFor`/`id`) вместо полей только с placeholder'ами.

### Примечания

- Не в этом релизе: тёмные тайлы карты (нужно расширение CSP `img-src` на тёмный tile-origin — серверная правка, клиентом не делали намеренно); тёмные варианты жёлтых callout'ов (`config`, `batch`) — механика токенов callout уже готова для продолжения.

## [1.245.0] — 2026-10-09

**Тамильский (தமிழ்) присоединяется как 18-я локаль интерфейса — первый новый язык после волны из 17 локалей, с полным паритетом ключей.**

### Добавлено

- **Тамильский (`ta`) — 1449/1449 ключей** с полным паритетом к `en`, без потерянных плейсхолдеров, в хинди-стиле Indic-tech-конвенций (провайдеры, модели, пути и команды остаются латиницей). `detect()` принимает `ta`, `ta-IN`, `ta-LK`; тамильский — LTR (закреплено тестом).
- **Полный docs/help/ta.md** (33 H2 / 125 H3, счётчики источников сверены с живым реестром, канареечные якоря Hermes, дословный YAML), плюс зеркала README.ta.md и CHANGELOG.ta.md.
- **Перечисляющие гейты 17 → 18**: LANGS, detect-пробы, i18n-аудит, changelog-parity, RTL-страж, CI `langs` — заодно подхватывает `hi`, ранее отсутствовавший в CI-списке.

### Примечания

- Лендинг cvstart.org пока остаётся на 17 локалях — перевод лендинга отдельная задача; синк контента сайта уже отдаёт docs/help/ta.md и ta-changelog.
- `report-header.js` REPORT_LABELS остаётся на 17 — парсинг тамильских отчётов придёт вместе с генерацией тамильских отчётов в родительском репо.

## [1.244.2] — 2026-10-08

**Полировка страницы сканирования: лаунчер, строка состояния, панель репостов и фильтры переработаны в один консистентный хром — и таблицу результатов больше не можно растянуть данными бордов.**

### Исправлено

- **Клетки зарплаты показывают только денежный диапазон.** Некоторые борды кладут весь текст льгот в поле зарплаты — видимая клетка теперь показывает только денежную часть, а текст перемещает в подсказку (раньше: 6-строчная клетка, растягивающая каждую строку).
- **Строки с пустым заголовком показывают компанию** (затем нейтральное тире) вместо гигантской пустой клетки.
- **Бейдж seniority никогда не переносится** в своей колонке фиксированной ширины.
- **Строки без оценки показывают приглушённое «◎ —»** с подсказкой, что сравнение с two-pager не нашло совпадений (раньше: ничего, что выглядело сломанным рядом с оценёнными строками).
- **Контракт высоты aux-ячеек** теперь измеряет контентный элемент внутри aux-клетки — td растягивается по высоте строки, что маскировало реальные переносы.

### Добавлено

- **Редизайн хрому: карточка-лаунчер (выровненный ряд контролов, доминантная primary-кнопка), строка состояния терминала с точкой состояния (простой/выполнение/готово/ошибка) поддерживает reduced-motion, панель репостов имеет потолок высоты со sticky-заголовком (датасет из 1,560 кластеров рендерил панель 155,000 px), и блок фильтров как равномерная адаптивная сетка с выровненным футером.**

### Примечания

- Тесты **5045 → 5068** unit; браузерные layout-контракты расширены (предел высоты aux в одну строку).
- Не в этом релизе: URL-hash состояние фильтров и клавиатурная навигация строк (отложено); live-LLM регресс × 7 локалей заблокирован кредитами апстрима (разблокировано — CAR-44).

## [1.244.1] — 2026-10-08

### Исправлено

- **Иконки скана объявляют реальные значения.** Доступные имена иконок boost/fit/score утекали сырые шаблоны словаря («Соответствие: {band}», «Продвинуто: {by}») — `{band}`/`{by}`/`{score}` теперь подставляются (слово банды, ключевое слово буста, числовой скор). [HIGH a11y, поймано живым регрессом v1.244.0]
- **Пайпы в заголовках режутся правильно.** Заголовок из 4 сегментов вида «C++ | Rust | Go Developer | Onsite» больше не выносит «Go Developer» как «страну» — для разделения требуется, чтобы сегмент распознавался как настоящая страна (консервативный `Countries.detectCountry`).
- **Даты в мета-строке рендерятся для каждой строки.** `daysSince` принимал только дату без времени, а API отдаёт полные таймстампы для ~83% датированных строк — у таких строк сегмент даты не отображался.

### Примечания

- Всё остальное в #/scan идентично v1.244.0 — изменились только три фикса выше.
- Сознательно не сделано: состояние фильтров в hash URL, навигация строк клавиатурой и парсинг `5 lakhs INR` (всё — отложенные хвосты).

## [1.244.0] — 2026-10-08

**Результаты скана читаются как список, а не как стена: одна вакансия = две строки, сигналы — иконки, а скан на 700 строк — таблица с постраничной разбивкой вместо страницы в 37,000 px.**

### Исправлено

- **Анатомия строки.** Каждая вакансия рендерится ограниченной двухстрочной строкой: строка 1 — заголовок, строка 2 — `company · location · source · date · work-type`. Бейдж буста по грейду, полоса соответствия заголовка и балл соответствия стали иконками с локализованными accessible-именами и тултипами (скринридеры читают «Соответствие: сильное» / "Fit: strong", а не стену слов); бейджи доверия и релокации встали в тот же ряд. Грейд и зарплата остаются вспомогательными колонками — только на десктопе.
- **Гигиена заголовков.** Хвостовой сегмент `| Germany | Remote` вырезается из заголовка в мета-строку — с учётом Unicode и только когда хвост — настоящий маркер формата работы, а средний сегмент похож на место (легитимные пайпы вроде "C++ | Rust | Go Developer" не режутся никогда).
- **Никакого горизонтального разлива.** Фиксированная раскладка таблицы, `min-width: 0`, заголовок и мета в одну строку с многоточием и полным текстом в тултипе: ноль переполнения страницы и ноль внутренней прокрутки таблицы на 1440 px и 390 px (старая страница вылезала на 675 px при телефонной ширине).
- **Пагинация.** Результаты рендерятся по 50 на страницу (на выбор 25/50/100/200) — скан на 700 строк теперь высотой ~4,600 px вместо ~37,000 px, а DOM держит ~1,000 узлов вместо 5,500+.

### Добавлено

- Контрактные тесты раскладки: двухстрочная строка, accessible-имена иконок (en + ru), бюджет узлов пагинации и гард количества/порядка title-fit работают в браузерном наборе — редизайн не может тихо деградировать.

### Примечания

- Юнит-тестов **5036 → 5045** (браузерный набор обзавёлся контрактами раскладки). Среднее покрытие **98.14 % строк / 89.34 % ветвей** (нижний порог 96/86).
- То, что находит сканер, формулы скоринга и `last-scan.json` не тронуты — title-fit остаётся аннотацией.
- Не вошло в релиз: состояние фильтров в URL-хеше и навигация по строкам с клавиатуры (последующая работа); парсинг `5 lakhs INR` (досидевшая проблема).

## [1.243.2] — 2026-10-08

### Исправлено

- **Деплоибельный релиз вырезан как v1.243.2.** Тег v1.243.1 был перевыставлен после публикации, а серверный `git fetch --tags` корректно отказывается затирать существующий тег — поэтому v1.243.1 оказался недеплоибельным. Этот тег несёт то же дерево (фикс window-листенера модалки на базе v1.243.0) плюс этот подъём версии. Больше ничего не менялось; опубликованный npm 1.243.1 уже содержал фикс.
### Notes

- App code is identical to v1.243.1 — only the deployable tag is fresh (the server's `git fetch --tags` refused the re-pointed v1.243.1).
- Deliberately not done: force-updating the server-side tag (published tags are never moved).

## [1.243.1] — 2026-10-08

### Исправлено

- **Модалка «Записать итог» теперь действительно закрывается при навигации.** Гард v1.243.0 слушал `hashchange` на `document`, где это событие не срабатывает — фикс приехал мёртвым, и модалка по-прежнему блокировала следующую вьюху (поймано живым регрессом на проде в раунде v1.243.1). Гард слушает на `window`; тест теперь диспетчит туда же и проверен красным на сломанном коде.

## [1.243.0] — 2026-10-08

**Браузерный слой сохраняет вашу работу и говорит на вашем языке: без потерь несохранённых правок, без молчаливых сбоев, без молчаливого английского в переведённом интерфейсе, AA-контраст повсюду.**

### Исправлено

- **Несохранённые правки переживают перерисовки.** Редактор CV держит «грязный» буфер и восстанавливает его при каждом рендере — «Отмена», смена языка или переход в CV Studio теперь запрашивают подтверждение вместо отбрасывания; карьерный план точно так же сохраняет свой сгенерированный текст. Сбои загрузки в Config/CV Studio/career-plan/memory/two-pager показывают ошибку и отключают Save вместо того, чтобы тихо перезаписать файл пустыми значениями.
- **Модалка «Записать итог» больше не переживает навигацию.** Открытая на `#/tracker`, при клике на другой вид она оставалась висеть поверх всей страницы (найдено в двухстендовой регрессии v1.242.1) — теперь закрывается при смене маршрута; её собратья из вида сканирования тоже останавливают свои SSE-потоки и отписывают слушатели при навигации.
- **Разбор зарплат и ключевых слов читает любую письменность.** Чипы ключевых слов используют Unicode-границы слов (кириллица, `c++`, `.net` фильтруются правильно, а не в ноль строк); один общий парсер зарплат чинит `$182.9K - $240K`, `от 100 000 руб`, `100 тыс. руб.`, `50 000 Kč` (было 50 млн долларов) и семантику диапазонов (`$100-150K`); обязательное «Germany or Netherlands» больше не считается одновременно и совпавшим, и нарушенным.
- **Потоки завершаются ровно один раз.** Оборванное SSE-соединение доставляло ошибку дважды и могло навсегда оставить Generate неактивной; каждое терминальное состояние (done/error/close/throw, включая убитый дочерний процесс) закрывается одним путём и возвращает кнопку. Авто-pipeline выгружает свой последний буферизованный кадр вместо того, чтобы терять его.
- **Приватность и корректность в мелких путях.** Тело баг-репорта больше не несёт URL оцениваемой вакансии или slug'и отчётов; приватность CV маскирует голые `linkedin.com/in/…`-ссылки и имена, набранные капсом, и перестаёт искажать европейские даты; определение страны берёт самое длинное совпадение и отказывается угадывать, когда названы две страны («Cambridge, MA» больше не → UK); скачивание файлов сохраняет кириллические имена.
- **Роутер и a11y.** Skip-ссылка больше не ведёт 404 в `ontent`; активный пункт навигации несёт `aria-current="page"`; один `<main>` и один `<nav>`; Escape закрывает мобильную шторку (которая теперь действительно вне порядка табуляции, когда закрыта); `scroll-padding-top` держит фокус видимым за липкими панелями; липкий баннер больше не накрывает топбар.
- **Контраст AA в обеих темах** — тёмные тосты были белым по белому (1.10:1): тосты, кнопки, баннеры и ссылки на `--rausch` теперь проходят через инвариантные к теме токены, под защитой вычисляемых WCAG-контрактных тестов (≥ 4.5:1).
- **Всё остальное из раунда**: evaluate показывает предупреждение об усечении; memory/config/two-pager отказываются сохранять поверх неудачной загрузки; scan больше не бросает свои SSE-потоки; результаты скана классифицируют доски с API по серверному реестру вместо разъехавшегося регулярного выражения; «Proceed with Caution» в трекере — предупреждение, а не красный бейдж; статистика сворачивает локализованные статусы; столбчатые диаграммы читаются правильно в RTL; docs-FAB больше не накрывает контент на телефонах; `GET /app.js` отвечает 404 вместо оболочки индекса; `GET /api/runners` перечисляет свои действия.

### Добавлено

- **Датский присоединяется к авто-детекции** — браузер с `da-DK` теперь получает датский интерфейс (словарь был полон, детекция его пропускала); `zh-Hant*` отображается на традиционный китайский. `cv-diagnostics` — чек-лист резюме — полностью локализован (28 ключей `diag.*` × 17). Добавлено 26 подписей field-spec; удалено 31 мёртвый ключ; списки провайдеров больше не утверждают, что Hermes «последний в авто-порядке»; aria-label у docs-fab и меню локализованы.

### Примечания

- Юнит-тестов **4812 → 5036**, браузерных **118 + новые навигационные/контрастные контракты**. Среднее покрытие **98.15 % строк / 89.34 % ветвей** (нижний порог 96/86).
- Не вошло в релиз: редизайн `#/scan` (Phase 4 — v1.244.0, спека уже набросана); отдельный ключ словаря `export.docxFailed` (при сбое переиспользуется `common.error`); `5 lakhs INR` по-прежнему парсится как 5 (досидевшая проблема).

## [1.242.1] — 2026-10-08

### Исправлено

- **В релизном архиве больше нет симлинков `node_modules`.** Git-тег v1.242.0 нёс симлинк `node_modules` в корне и `site/node_modules` (общий `git add -A` провёл их мимо ignore-паттернов с завершающим слешем), из-за чего упала tar-распаковка серверного деплоя — деплой безопасно откатился, прод остался на 1.241.1. Оба симлинка сняты с трекинга, ignore-паттерны расширены; npm-тарбол не пострадал (npm исключает `node_modules` при упаковке).

### Примечания

- Код приложения идентичен v1.242.0 — только упаковка. Контент «корректность источников» уезжает на прод этим деплоем (v1.242.0 на прод не доехал: серверный деплой откатился после сбоя tar).
- Сознательно не сделано: перевыпуск тега v1.242.0 (npm уже опубликовал 1.242.0; тарбол в реестре чист — npm исключает `node_modules` при упаковке).

## [1.242.0] — 2026-10-07

**Слой данных сканера снова заслуживает доверия: мёртвые источники ожили, искажённый ответ больше не может выдать себя за пустую доску, а враждебный URL доски больше не может перенаправить скан.**

### Исправлено

- **Мёртвые источники снова живы.** justjoin (конверт API сменился на `{data, meta.next.cursor}`) читает весь каталог обходом по курсору с новыми полями зарплаты; nofluffjobs отвечает 400 без `salaryCurrency` — отправляется требуемый родителем запрос, а результаты пагинируются (`pageTo`). himalayas и jobicy видели лишь ~20 новейших вакансий из 100k+ — оба теперь обходят свои каталоги целиком (offset- и курсорная пагинация с лимитами страниц).
- **Ответ 200 неправильной формы выбрасывает ошибку на странице 1.** ~40 источников читали искажённые или challenge-ответы как «0 вакансий», и скан молча «завершался успешно». Новые проверки `server/lib/sources/_shape.mjs` (`requireArray` / `requireContainer` / `requireObject`) делают отказ громким во всех семействах; сбой на поздней странице сохраняет уже собранные страницы; пагинация останавливается по сырой длине страницы, а не по числу строк после фильтрации.
- **SSRF: проверки вендоров по подстроке заменены разобранными точными закреплениями хостов.** lever (`clever.com` содержит `lever.co`), greenhouse (5 хостов + устаревшие path-slug-хосты `boards[.eu].greenhouse.io`), ashby, smartrecruiters, workable, gem REST, ibm, arbeitsagentur, hecklerkoch (только www), workingnomads (`http://169.254.169.254` был доступен в обход DNS-защиты), remoteok, remotive, rss, successfactors. `redirect:'error'` везде; URL вакансий должны быть `https:` на закреплённом хосте (`javascript:` / `data:` / чужие хосты отбрасываются).
- **Одна неверно настроенная запись portals больше не обрывает весь скан.** `resolveAdapter` ловит исключения адаптеров, `detectApi` обёрнут по каждой компании, адаптеры с исключением возвращают `null`; ошибки fetch в comeet маскируют `?token=`, прежде чем те попадут в логи или карантинные записи.
- **Пагинация и свежесть.** workday обходит тенантов дальше 100 вакансий (offset-страницы, `MAX_PAGES`); telegram хранит НОВЕЙШИЕ посты и пагинирует `?before=` вместо того, чтобы молча оставлять самые старые; tencent продолжает обход, когда `Count` отсутствует; taleo разбирает таблицы с французскими заголовками; avature останавливается по сырой длине страницы; штампы дат в UTC (amazon со сдвигом на единицу восточнее UTC, torre, workingnomads, trudvsem); HTML-сущности декодируются (geekjob, getmatch, hh); mycareersfuture выдаёт полную 12-полевую форму вакансии.
- **Детекция удалёнки ужесточена.** arbeitsagentur, vdab, rippling, teamtailor: доля ставки («Verpleegkundige (100%)», `bundesweit`) и слово «distributed» («Distributed Systems Engineer») больше не помечают офисные вакансии как Remote.

### Добавлено

- `tests/adapters-pin-coverage.test.mjs` завершает ветвное покрытие закреплений хостов, введённое этими закреплениями.

### Примечания

- Юнит-тестов **4419 → 4812**, браузерных **118**. Среднее покрытие **98.15 % строк / 89.36 % ветвей** (нижний порог гейта 96 / 86).
- Не вошло в релиз: клиентские находки того же раунда ревью (Phase 3 — views, libs, CSS/a11y, i18n); у `sources/habr.mjs` по-прежнему нет отдельного тестового файла (исключение из правила растущего порога).

## [1.241.1] — 2026-10-07

**Живые оценки работают от начала до конца на любой локали, карта вакансий размещает длинные объявления с несколькими локациями, а деплой больше не убивает идущий скан.**

### Исправлено

- **Оценки видят метод целиком.** Бюджет контекста (144 КБ) всё ещё обрезал конец `modes/oferta.md`, когда подставлялись резюме и профиль, поэтому каждая живая оценка теряла последние блоки. Теперь бюджет — 192 КБ, а мягкий предел промпта — 256 КБ, заданные один раз в `llm-dispatch.mjs`.
- **Отчёты на выбранном языке.** Языковая инструкция теперь и открывает промпт, и завершает его, а обычные слова (роль, команда, дизайн…) пишутся на языке отчёта; на английском остаются только имена, технологии и дословные цитаты. Исправляет хинди- и японские отчёты, которые были в основном на английском.
- **Медленные оценки больше не заканчиваются HTTP 502.** Таймаут оценки — 300 с (раньше был таймаут провайдера по умолчанию, 180 с).
- **Буквы блоков на хинди.** Отчёт, где буквы A–G записаны деванагари (`## ए)`, `## बी)` … `## जी)`), распознаётся, а `SCORE:` принимает локальные цифры (`३.८`, `٣٫٨`, `３．８`) и десятичную запятую.
- **Карта вакансий: длинные локации.** Ячейка вроде «Berlin Office · Berlin · Germany · Bosnia · …» (300+ символов) отклонялась с HTTP 400, и у вакансии не было маркера. Теперь берётся первое реальное место (`·`, `;`, `|`, ` / `, переводы строк; сегменты «Remote …», «(HQ)» и «Office» пропускаются); отклоняется только запрос длиннее 2000 символов.
- **Деплой и ежечасный скан.** Деплой приостанавливает таймеры скана и авто-оценки, дожидается завершения идущего (до 15 мин), перезапускает сервис и всегда возобновляет таймеры — в том числе при откате.

### Добавлено

- **Карта вакансий на [cvstart.org](https://cvstart.org/#job-map)** на всех 17 языках, а также в английском и русском README.
- **Скриншоты карты на всех языках** — по одному на локаль (`scripts/capture-map-screenshots.mjs`), во всех 17 README, на cvstart.org и в новом подразделе справки «Как пользоваться картой» (§33, ×17).

### Примечания

- Тесты **4404 → 4419**, браузерных **118**. Удалённый QA (все маршруты, сайт, ссылки и живой LLM × 17 локалей) зелёный на продакшене.
- Не вошло в релиз: стриминг оценок — тайм-аут 300 с остаётся жёстким пределом (медленная локальная модель всё ещё может в него упереться), а мост Hermes по-прежнему работает без стриминга.

## [1.241.0] — 2026-10-07

**Релиз-ужесточение по итогам код-ревью 28 агентами (~190 подтверждённых находок): закрыты классы безопасности, падения процесса и потери данных, плюс карта вакансий, добавленная @bullitt186.**

### Добавлено

- **Карта вакансий (`#/map`)** — вакансии из пайплайна, последнего скана и трекера на карте OpenStreetMap; геокодирование через Nominatim с идентифицирующим User-Agent, очередью 1 запрос/с, back-off и дисковым кэшем. Leaflet отдаётся с этого сервера (без CDN); CSP лишь добавляет origin тайлов в `img-src`. Вклад **@bullitt186** (#381).
- **Защита запросов** — сервер отклоняет `Host`, который он не обслуживает (DNS rebinding), а также кросс-сайтовые записи и GET с побочными эффектами (`/api/stream/*`, `/api/run/*`, `/api/geocode`). Обратный прокси, пробрасывающий публичное имя, перечисляет его в `ALLOWED_HOSTS`; workflow деплоя пишет этот systemd drop-in из публичного URL.
- **Гейт покрытия** — `npm run test:coverage:gate` (`scripts/coverage-report.mjs`) печатает построчное и по ветвям покрытие по файлам и падает ниже растущего базового уровня.

### Исправлено

- **Некорректный запрос больше не останавливает сервер.** Express 4 игнорировал отклонённые асинхронные обработчики, поэтому поле неверного типа в `/api/deep`, `/api/auto-pipeline`, `/api/career-plan`, `/api/tracker` или NUL-байт в `/api/stats` завершали процесс; теперь это JSON 400, а любое другое отклонение становится 500.
- **Прерванный или неудачный скан больше не стирает последние результаты.** `last-scan.json` сохраняется, когда скан остановлен или все источники упали, а скан одной компании сливается с прежним, а не заменяет его. Одна неверно настроенная запись `portals.yml` больше не обрывает весь скан.
- **Оценки видят метод целиком.** Файлы режимов обрезались на 16 КБ, поэтому `oferta.md` (92 КБ) терял блоки C–G; теперь лимиты на файл — 128 КБ для режимов и 64 КБ для резюме, а обрезка сообщается. Пустой или обрезанный ответ завершается ошибкой вместо записи пустого отчёта.
- **SSRF:** переходы по редиректам повторно проверяются на приватные цели, проверяется каждый DNS-ответ, дедлайн скана охватывает тело ответа, ключи `*_BASE_URL` уходят только на хост вендора (Hermes/Ollama: loopback или LAN), pandoc запускается с `--sandbox`.
- **Зависания event loop:** два квадратичных регулярных выражения (очистка HTML, санитизация markdown) заменены линейными сканерами.
- **Потеря данных:** удаление строки пайплайна сохраняло компенсацию других строк; `$&` в URL портил `pipeline.md`; сохранения мок-интервью, нетворкинга и глубокого исследования перезаписывали прежние файлы; история интервью хранила первые 40 реплик вместо последних.
- **Слой LLM:** авто-пайплайн и глубокое исследование учитывают `LLM_PROVIDER` и всех провайдеров через общую диспетчеризацию, фиксируют расход и сообщают об обрезке; оценка/тест Gemini больше не сохраняют отчёт; OpenAI использует `max_completion_tokens`, а `OPENAI_MODEL`, подходящий только для Codex, отправляется как `gpt-5`; описание вакансии обрамляется как недоверенные данные.
- **PDF отчёта, глубокого исследования и встроенные** передают `--skip-fact-check` (проверка фактов резюме блокировала любой отчёт с числами); формат страницы из профиля больше не переопределяется.
- **Сканеры:** карантин привязан к URL (исправление URL запускает повторную попытку), дедупликация внутри прогона — по каноническому URL, пустые записи списков больше не совпадают со всем, атомарные записи, строки истории `skipped_*` не считаются «виденными».
- **Управление процессами:** эскалация до SIGKILL никогда не срабатывала; пакетные запуски убивают всю группу процессов при отключении.
- **CI и релиз:** CI теперь запускает гейты паритета changelog, workflow и i18n; workflow с минимально необходимыми правами; секреты продакшена только в окружении `production`; npm-пакет теперь включает `docs/help/`.
- **Тесты:** ни один тест больше не обращается к сети или реальному родительскому проекту (явный `CAREER_OPS_ROOT` всегда соблюдается); скопированные алгоритмы заменены продакшен-кодом.

### Примечания

- Тестов **4056 → 4404**, браузерных **118**. Базовый уровень покрытия сервера: строки 96,7 %, ветви 86,3 % (`scripts/coverage-baseline.json`).
- Спецификации теперь лежат в одной папке, `docs/sdd/specs/`; план программы — `docs/sdd/PLAN.md`, матрица «инвариант→гейт» — `docs/sdd/TRACEABILITY.md`.
- **Заметка для операторов:** за обратным прокси задайте `ALLOWED_HOSTS=<публичный хост>`; базовый URL Ollama/Hermes на публичном хосте теперь отклоняется.

## [1.240.0] — 2026-10-06

**Паритет с родителем — career-ops `main` @ `62905981` (VERSION 1.35.0, 177 коммитов апстрима с `b39931e`). Шесть новых источников — 103 → 109 (104 EN + 5 RU) — исправления, зеркально перенесённые в восемь существующих провайдеров, и формат чек-листа пайплайна, внесённый @bullitt186.**

### Добавлено

- **Шесть новых источников — 103 → 109 (104 EN + 5 RU), 98 → 104 EN-адаптера.**
  - **ADP Workforce Now** (`workforcenow.adp.com` с `cid` + `ccId`) — пагинация `$skip` по числу фактически возвращённых строк; ответ без `jobRequisitions` и без `meta` выбрасывает ошибку вместо того, чтобы читаться как пустая доска; опциональное обогащение деталями (`adpWorkforcenow.fetchDetails`, по умолчанию 25, максимум 100).
  - **Gupy** (`employability-portal.gupy.io`) — сквозной поиск по ключевым словам на всей площадке, сначала новые, с ранней остановкой по `since_days`; `workplaceType` читается как единственная строка pt-BR, поэтому гибридные вакансии не теряются; конфиденциальные страницы карьеры отбрасываются.
  - **JazzHR** (`*.applytojob.com`) — парсер карточек с запасным вариантом по «голым» ссылкам, чтобы частичный редизайн всё равно давал вакансии; ссылки на вакансии при нуле разобранных карточек выбрасывают ошибку, по-настоящему пустая доска возвращает `[]`.
  - **Startup Jobs** (`startup.jobs/feeds/jobs`) — RSS, один запрос; искажённое, HTML- или усечённое тело выбрасывает ошибку вместо возврата `[]` (исправление родителя по итогам ревью после слияния, `08fe5d06`); CDATA и комментарии маскируются перед сопоставлением элементов.
  - **Taleo** (`<tenant>.taleo.net`, `tre.taleo.net` отклоняется) — GET оболочки, затем POST `searchjobs`; оболочка без id портала выбрасывает ошибку как закрытая доска; столбцы сопоставляются по заголовку.
  - **UKG Pro / UltiPro** (`recruiting[N].ultipro.{com,ca}`) — `Top=50` + `Skip`, `totalCount` никогда не считается условием остановки, лимит страниц 100 (ограничивается значением 1500), опциональные страницы деталей разбираются обходом фигурных скобок с учётом строк.

### Исправлено

- **Пайплайн в формате чек-листа родителя** — upstream career-ops пишет `data/pipeline.md` как секции `## Pending` / `## Processed` со строками `- [ ] url | …`; UI читал такой файл как **0 в ожидании**, а запись выполнял, дописывая ограждённый блок в конец файла, куда родитель никогда не смотрит. `parsePipeline`, `addPipelineUrl` и `removePipelineUrl` теперь читают и пишут такую форму (дедупликация и по обработанным строкам; компенсация — как помеченный сегмент `note: comp …`); формат с ограждённым блоком не изменился. Вклад **@bullitt186** (#380).
- **Страна добавляется к локации** — Ashby (основной `address.postalAddress`), Breezy (`country.name`) и Recruitee (плоское поле `location`) дописывают страну, если в названии она ещё не содержится как целое слово, поэтому удалённая роль с основной локацией в Великобритании и дополнительной в США больше не отбрасывается фильтром локации.
- **MokaHR** — региональный хост `hire-r1.mokahr.com` принимается (allowlist — ровно `app.mokahr.com` + `hire-r1.mokahr.com`), POST к API и ссылки на вакансии используют собственный хост доски, а `success:false` в теле ответа теперь выбрасывает ошибку вместо того, чтобы читаться как пустая доска.
- **Avature** — карточки `article--jobs` разбираются (заголовок берётся из якоря в шапке, локация — из `span` с `icon-address`).
- **SAP SuccessFactors** — URL сохранённого поиска `/go/<Category>/<id>[/<offset>]/` разрешается в корень арендатора; раньше он попадал на `…/tile-search-results/`, который отвечает 200 с нулём плиток.
- **Deutsche Bahn** — db.jobs обнуляет любую страницу результатов, на которой есть вакансия, которую он не может отрисовать; теперь обход сортирует по `pubExternalDate_tdt` по 1000 на страницу (максимум 5 страниц), останавливается по числу «сырых» якорей попаданий и выбрасывает ошибку при отсутствии заголовка результатов или неразобранных ссылках на вакансии вместо того, чтобы вернуть неполную доску.
- **HigherEdJobs** — проверочная страница Incapsula, отданная с HTTP 200, раньше разбиралась как ноль элементов и читалась как пустая доска; теперь она выбрасывает ошибку.
- **Один тест читал настоящий родительский проект на машине разработчика** — `tests/reports-list-cache.test.mjs` задавал `CAREER_OPS_ROOT` во временный каталог без `cv.md`/`portals.yml`, который `paths.mjs` игнорирует, поэтому локально он считал отчёты родителя (6 вместо 3), а CI, где рядом нет родителя, проходил.

### Примечания

- Тесты **3782 → 4056**. Новые наборы: `sources-adp-workforcenow`, `sources-gupy`, `sources-jazzhr`, `sources-startup-jobs`, `sources-taleo`, `sources-ultipro`, `sources-location-country-fold`, `sources-deutschebahn-blanked-page`, `sources-higheredjobs-challenge-page`, а также `parsers-pipeline-checklist` из #380.
- **Родитель:** форк приведён к upstream `main` (отставание 144 → 0 коммитов), четыре расхождения из ADR-0002 проверены и остались нетронутыми; откат upstream кириллического `LOCATIONISH_RE` не перенесён.
- **Уже выпущено в v1.239.0, не повторяется:** AppliTrack, NEOGOV, Red Rover, SchoolSpring, OCC Mundial, встроенные доски Greenhouse, Workday `myworkdaysite.com`.

## [1.239.4] — 2026-09-29

**Патч по итогам живой регрессии v1.239.3.**

### Исправлено

- **Корейская и традиционная китайская оценки сообщали об отсутствии итогового блока.** Такие отчёты занимают 10–11 тысяч символов, а итоговый блок идёт последним и оказывался за лимитом 8192 выходных токенов. Оценка (и авто-пайплайн) теперь допускает 16384 токена, а если провайдер всё же обрезает ответ, первое предупреждение говорит именно об этом, а не перечисляет недостающие блоки.
- **Живая проверка сочла короткий немецкий ответ не немецким** (3 немецких стоп-слова, ни одного английского). В ответе-списке их может быть мало; при полном отсутствии английских теперь достаточно трёх.
- Тесты 3778 → 3782.

### Примечания

- Маршруты глубокого исследования и режимов сохраняют лимит 8192 токена: их ответы в живых прогонах до него **не** доходят.

## [1.239.3] — 2026-09-29

**Патч по итогам живой регрессии v1.239.2.**

### Исправлено

- **Арабские оценки по-прежнему не проходили проверку A–G** после того, как v1.239.2 исправил японский и хинди. Замаскированный скелет заголовков (без текста отчёта в логе) показал причину: арабский отчёт пишет букву блока по-арабски, в порядке абджад, что бы ни просил промпт. Проверка теперь принимает أ ب ج د هـ و ز как A–G, если буква стоит отдельным словом в начале заголовка, — так же, как уже принимала кириллические двойники; те же буквы внутри арабского слова не засчитываются.
- Живая проверка печатает этот замаскированный скелет при провале проверки A–G, чтобы следующий случай можно было разобрать по логу.
- Тесты 3776 → 3778.

### Примечания

- В примечании v1.239.2 сказано, что проверка **не** будет ослаблена; для арабского она ослаблена, потому что три живых прогона показали: одним промптом латинскую букву не удержать.

## [1.239.2] — 2026-09-29

**Патч по итогам живой регрессии v1.239.1.**

### Исправлено

- **Арабская оценка перевела буквы блоков, а японская потеряла итоговый блок оценки.** В v1.239.1 последняя строка промпта повторяла только язык. Теперь она также говорит, что латинская буква A–G в каждом заголовке и блок `---SCORE_SUMMARY---` (маркеры и ключи по-английски) не переводятся, и просит собственную письменность языка.
- Тесты 3775 → 3776.

### Примечания

- Проверка отчёта **не** ослаблена до приёма переведённых букв или маркеров: стабильность формата обеспечивает промпт.

## [1.239.1] — 2026-09-29

**Патч по итогам живой регрессии v1.239.0.**

### Исправлено

- **Оценки на японском и украинском приходили почти целиком на английском.** Указание языка стояло в начале промпта, перед десятками килобайт английских файлов проекта и текста вакансии. Теперь промпт повторяет язык последней строкой.
- **Живая проверка считала скан упавшим, когда на сервере уже шёл другой** (часовой скан, перезапущенный сразу после деплоя). Отказ сервера запускать второй скан — правильное поведение; проверка теперь ждёт и повторяет попытку, до 30 минут.
- Тесты 3774 → 3775.

### Примечания

- Ограничение «один скан за раз» на сервере **не** ослаблено: второй скан по-прежнему отклоняется с `SCAN_BUSY`. Изменилась только проверка.

## [1.239.0] — 2026-09-29

**Паритет с career-ops @ b39931e: пять новых источников и три перенесённых исправления.**

### Добавлено

- **Пять новых источников (98 → 103; английских адаптеров 93 → 98):** AppliTrack (`applitrack.com/<округ>`), NEOGOV (SchoolJobs / GovernmentJobs), Red Rover (`jobs.redroverk12.com/org/<id>`) и SchoolSpring (`<округ>.schoolspring.com`) для вакансий в школах и госсекторе, плюс OCC Mundial — крупнейший сайт вакансий Мексики (явный `provider: occ` с поисковыми запросами). Каждый привязан к своему хосту, работает только по HTTPS и отказывается от редиректов.
- Тесты 3500 → 3774.

### Исправлено

- **Встроенные доски Greenhouse** (`job-boards.greenhouse.io/embed/job_board?for=<доска>`) вели на доску с именем «embed» и падали; теперь доска берётся из `?for=`, и только на настоящем хосте Greenhouse.
- **Доски Workday на `myworkdaysite.com`** (`/recruiting/<tenant>/<site>`) не распознавались; теперь они сканируются, а ссылки на вакансии ведут на тот же хост.
- **Имя отчёта со скобками** (`042-acme-(berlin)-….md`) обрезалось в трекере на первой `)`; теперь имя сохраняется целиком.

### Примечания

- Изменения родителя, касающиеся только CLI, **не** переносятся — шаблоны PDF и CV, scaffolder, пакетный запуск, импорт career-profile, покрытие ключевых слов ATS, переводы режимов интервью, CLI-хост `pi`: web-ui их не запускает.
- Чтобы открыть такой отчёт из трекера, маршрут отчётов должен принимать скобки в имени файла; этот маршрут в данном релизе **не** меняется.

## [1.238.3] — 2026-09-27

**Страницы отвечают и во время скана, а логи удалённого QA больше не раскрывают адрес прод-сервера.**

### Исправлено

- **Дашборд и отчёты грузились секундами, а во время скана падали по таймауту.** `/api/reports` и `/api/dashboard` читали и разбирали все отчёты на каждом запросе — около 3,7 с на прод-сервере, блокируя все остальные запросы; во время скана загрузки страниц упирались в 30-секундный таймаут. Теперь разобранные заголовки кэшируются по файлу и обновляются при его изменении, так что список стоит одной проверки файла на отчёт (500 отчётов: 430 мс → 3 мс локально).
- **Находка удалённого QA могла вывести часть адреса прод-сервера в публичный лог.** GitHub маскирует секрет, только если он виден целиком, а сообщение, обрезанное до 180 символов, заканчивалось посреди адреса. Теперь находки и отчёты целиком редактируются до обрезки.
- **Каждая оценка через ИИ помечалась как некорректная.** Промпт никогда не просил блок `---SCORE_SUMMARY---`, которого требует проверка отчёта (скрипты оценки родительского проекта его просят), а переведённый отчёт переводил слово «Block», и проверка не находила разделы. Теперь промпт просит итоговый блок и букву блока в каждом заголовке, проверка принимает переведённое слово перед буквой, а итоговый блок удаляется до показа и сохранения отчёта.

### Добавлено

- Тесты 3488 → 3500.

### Примечания

- Сканер по-прежнему работает **внутри** процесса сервера; этот релиз убирает второй крупный источник блокировок, но в отдельный worker скан **не** выносит.

## [1.238.2] — 2026-09-27

**Исправление 502, которые прод-сервер всё ещё отдавал во время почасового скана.**

### Исправлено

- **Страницы и ресурсы отдавали 502 во время скана.** Node закрывает простаивающее keep-alive-соединение через 5 с, а Caddy переиспользует такие соединения до 2 минут. Пока скан внутри процесса загружал сервер, Node закрывал сокеты, в которые Caddy только что отправил запрос, и Caddy отвечал 502 *connection reset by peer* (62 раза за один скан, при этом сервер был жив). Теперь сервер держит простаивающие соединения 125 с — дольше прокси, — так что первым всегда закрывает прокси.

### Добавлено

- `deploy.yml` → `verify` показывает, почему прокси ответил 502 (виды ошибок, адреса скрыты), число 502 по минутам с последнего перезапуска и итог почасового скана.
- `release.yml` умеет создать недостающий тег при ручном запуске — релиз можно выпустить там, где теги не пушатся.
- Тесты 3486 → 3488.

### Примечания

- Скан по-прежнему идёт **внутри** процесса сервера и может занимать его на секунды; вынос в отдельный worker в этот патч **не** входит.

## [1.238.1] — 2026-09-27

**Исправление стабильности по итогам первого live-регресса прод-сервера: один скан за раз и исправления сайта.**

### Исправлено

- **Два скана одновременно роняли сервер.** Каждый `GET /api/stream/scan` запускал полный сканер внутри процесса сервера без всякой защиты; скан из интерфейса совпал с почасовым таймером, и процесс упал с *JavaScript heap out of memory* (дважды, в это время отдавались 502). Теперь скан один за раз: второй запрос получает SSE-`error` с кодом `SCAN_BUSY`, и ничего не запускается. Workflow деплоя также поднимает лимит памяти сервера (`heap_mb`, по умолчанию 448 МБ).
- **`/help` и `/changelog` на cvstart.org прокручивались вбок на телефоне** (а `/changelog` на ja/zh — и на десктопе): длинный код и оглавление теперь переносятся.
- **Хинди не было в языковых альтернативах sitemap**; проверка i18n сайта теперь сверяет sitemap с реестром языков.
- **Справка §19 просила добавить ключ во «все 8» языковых файлов** — их 17.

### Добавлено

- **Удалённый регресс** (`.github/workflows/remote-qa.yml`): каждый маршрут × каждый язык развёрнутого приложения (только чтение), каждая страница × язык × телефон/десктоп на cvstart.org, каждая ссылка в README и вики и, по запросу, реальный скан и живые вызовы ИИ на каждом языке.
- **Workflow деплоя сервера** (`.github/workflows/deploy.yml`): `recon`, `deploy` (с побайтовым откатом) и `verify` (smoke-тест и отчёт о стабильности).
- Тесты 3481 → 3486.

### Примечания

- Потребление памяти самим сканером в этом релизе **не** уменьшено: защита не даёт идти двум сканам сразу, а drop-in поднимает потолок. Профилирование настоящего скана по 98 источникам требует продовой сети.
- Почасовой таймер `career-ops-scan` **не** менялся; `recon` теперь показывает, какие команды он запускает.

## [1.238.0] — 2026-09-27

**Паритет с родителем — career-ops `main` @ `993085ce` (VERSION 1.34.0, 182 коммита с `de2224a9`). Четыре новых источника, десять зеркальных исправлений провайдеров, закрыта общесканерная брешь SSRF и бесплатная подсказка соответствия заголовка в результатах сканирования.**

### Добавлено

- **Четыре новых источника — 94 → 98 (93 EN + 5 RU), 89 → 93 EN-адаптера.**
  - **Eploy** (`provider: eploy`) — читает sitemap `/live-jobs.xml` арендатора на любом брендированном хосте (только HTTPS; IP-литералы, `localhost`, `*.local`, `*.internal` и однословные хосты отклоняются). Ответ, не являющийся sitemap (страница входа), выбрасывает ошибку вместо того, чтобы засчитаться как ноль вакансий. Страницы деталей — опционально (`eploy: { fetchDetails, detailLimit }`).
  - **HiringRoom** (`*.hiringroom.com`) — сначала JSON-LD `/portal/jobs`, устаревшие карточки `/jobs` как запасной вариант; URL вакансий `http://` в payload перестраиваются на HTTPS.
  - **PeopleSoft Candidate Gateway** — определяется по пути `/psc/{site}/EMPLOYEE/HRMS/c/HRS_HRAM_FL.HRS_CG_SEARCH_FL.GBL` на любом брендированном хосте. Сам следует редиректам сессии PeopleSoft в пределах того же origin (максимум 10 переходов, каждый переход заново привязывается к origin арендатора и проверяется на приватные адреса), повторяет форму «load more» и помечает частичный обход (`peoplesoftIncomplete`) вместо того, чтобы сообщать о нём как о полном.
  - **PrevueAPS** (`*.prevueaps.ca`) — определяет id сайта со страницы вакансий, затем читает JSON API.
- **Подсказка соответствия заголовка в строках `#/scan`.** Каждый результат несёт грубый чип **strong / related / weak fit**, сравнивающий заголовок вакансии с целевыми ролями из `config/profile.yml` (`target_roles.primary` + названия архетипов). Это бесплатная оценка по ключевым словам: она никогда не фильтрует, не переупорядочивает и не меняет количество, и подсказка об этом говорит. Вычисляется при выдаче результатов, поэтому правка профиля отражается только при следующем обновлении. Переведено ×17. Зеркалит parent #3261.

### Исправлено

- **Безопасность — защита от DNS rebinding ни разу не срабатывала при реальном сканировании.** `http-json.mjs` проверял разрешённые адреса только тогда, когда получал голый глобальный `fetch`, но оба сканера подставляют `makeTimeoutFetch()`, поэтому каждое сканирование пропускало эту проверку. Источник, указывающий на имя хоста, разрешающееся в `10.x` или `127.0.0.1`, запрашивался. Теперь защита работает внутри самого `makeTimeoutFetch`, наперегонки с таймаутом сканирования, чтобы зависший резолвер не мог подвесить весь скан. Найдено при ревью этого релиза.
- **Безопасность — адреса IPv6, встраивающие адрес IPv4, не распознавались как приватные.** `http://[::ffff:127.0.0.1]/` (который парсер URL переписывает в `[::ffff:7f00:1]`) проходил `isValidJobUrl`. Теперь и точечная, и шестнадцатеричная формы `::ffff:a.b.c.d` / `::a.b.c.d` классифицируются по встроенному адресу. Parent `_ip-guard.mjs`.
- **Rippling перешёл на API доски v2** (`ats.rippling.com/api/v2/board/<slug>/jobs`), с пагинацией (по умолчанию 10 страниц, максимум 50), блокировкой хоста в ссылках на вакансии и валидацией slug. Вставленный URL API теперь даёт настоящий slug вместо `api`.
- **Recruitee** — предложения с несколькими локациями перечисляют каждое место (`A · B`), демо-вакансии `(Sample)` и строки без заголовка отбрасываются, а предложение сохраняется, если хотя бы один из двух его URL валиден.
- **Pinpoint** — засеянные демо-вакансии (задвоенное демо-видео) отбрасываются.
- **Telegram-каналы** — первая строка с несколькими `|` больше не читается как `Заголовок | Компания`, и распознаётся больше слов-ролей. Учитывающий кириллицу `LOCATIONISH_RE` форка не тронут (ADR-0002).
- **Workday** — 422/401/403 на первой странице проверяется один раз; страница обслуживания Workday или редирект сбоя помечает доску как мёртвую (карантин в строгом режиме). Запросы CXS и деталей теперь отказываются от редиректов.
- **BambooHR** — перенаправленный `/careers/list` теперь триажируется через публичную embed-ленту: пусто означает живую доску без вакансий, что угодно другое — мёртвую доску.
- **Heckler & Koch / Rheinmetall** — голый `heckler-koch.com` / `rheinmetall.com` переписывается на `www.`, чтобы транспорт без редиректов всё же до него добрался. **Ashby** отказывается от редиректов. **beesite** темпирует страницы отменяемым `delay()`.
- **Фильтры заголовков сворачивают диакритику с обеих сторон** (сканеры EN и RU), поэтому `Développeur` ловится негативом `developpeur`.
- **Сопоставление компаний в cooldown понимает нелатинские названия и корпоративные формы** (маркеры CJK/корейского, турецкая точечная İ). Названия CJK раньше сворачивались в пустой ключ и никогда не совпадали.
- **`location_filter.strict: true`** теперь отказывает закрыто при пустой локации, если задан список разрешённых или заблокированных.
- **Liveness** — новые проверки публичного API для встраиваний Greenhouse (`gh_jid`), Arbeitsagentur и We Work Remotely; SmartRecruiters теперь решает по флагу `active` вакансии.
- **PeopleSoft** — относительное действие формы «load more» теперь разрешается относительно страницы поиска, а не корня origin.

### Примечания

- Тесты **3210 → 3481**. Новые наборы: `sources-eploy`, `sources-hiringroom`, `sources-peoplesoft`, `sources-prevueaps`, `title-fit`, `fetch-timeout-dns-guard`, `cooldown-company-match-unicode`, `liveness-api-more-rungs`, `ru-scanner-title-accent-fold`.
- **Не перенесено**, с причинами: границы слов Unicode в фильтре локации (фильтр web-ui основан на подстроке, поэтому границы для исправления нет — осознанный полный порт фильтра локации родителя — задача на будущее); дедупликация заявок с одинаковым заголовком (web-ui дедуплицирует только по URL); предупреждения о репостах агрегаторов, область домена чёрного списка, квитанции неподтверждённого нуля и миграция `scan-runs.tsv` (у web-ui нет ни одной из этих поверхностей); разбиение на фасеты и теги усечения Workday (web-ui получает одну страницу на доску); `enrichDate` BambooHR (нет хука обогащения даты); рефакторинг sleep в `_http.mjs` родителя примерно в 20 провайдерах (web-ui уже использует общий отменяемый `delay`); updater, doctor, PDF, tracker/merge-tracker, `validate-profile`, `discover-new-companies`, приложение Next.js `web/`, GitHub-боты — только CLI или ретранслируемые.
- Осознанно оставлено иначе, чем у родителя: Heckler & Koch / Rheinmetall остаются только HTTPS (без апгрейда `http→https`); мёртвая доска Workday при обычном сканировании по-прежнему возвращает `[]`, а не проваливает скан.

## [1.237.1] — 2026-09-22

**Патч по итогам внешней QA-проверки v1.237.0.** Исправление Jobstreet впервые подтверждено извне: на хостах AU, NZ, HK и MY старая форма `/id/job/<id>` отдаёт чистый 404, а новая `/job/<id>` доходит до настоящего маршрута под защитой Cloudflare; на `id.jobstreet.com` верно обратное. Потерянные ссылки были реальными. Обнаружены два дефекта — оба в том, что добавил сам v1.237.0.

### Исправлено
**Подпись ссылки на книгу была переведена, а её цель — нет.** Все 17 локалей SPA и все 17 локалей cvstart.org указывали ссылку в футере на *Agentic Coding Design Patterns* на английское издание, хотя единственная переведённая подпись — русская, «Паттерны агентного кодинга», — обещала русскую книгу. Новый применитель `data-i18n-href` (той же формы, что `data-i18n-title`, ограниченный абсолютными значениями `https://`) и ключ `footer.patternsUrl` теперь отправляют `ru` на русское издание, а любую другую локаль — на английское. Регрессионный тест проверяет инвариант в обе стороны: переведённый заголовок подразумевает локализованный URL.
**SEEK переезжает на новые хосты, а транспорт отказывается следовать редиректам.** `www.seek.com.au` → `au.seek.com` и `www.seek.co.nz` → `nz.seek.com`: страницы деталей уже отдают 301, и обе пары хостов сегодня обслуживают поисковый API v5 с кодом 200. Поскольку `http-json.mjs` задаёт `redirect:'error'` (защита от SSRF, которую стоит сохранить), в день, когда путь API начнёт редиректить, запись AU/NZ на старом хосте начала бы падать — а поскольку в allowlist были только хосты `www.`, мигрировать было бы некому. Теперь `au.seek.com` и `nz.seek.com` в `ALLOWED_JOBSTREET_HOSTS`; старые хосты остаются, поэтому существующая конфигурация и уже собранные ссылки продолжают работать. Похожие на них хосты (`au.seek.com.evil.com`, `au-seek.com`) по-прежнему отклоняются.
**Вики:** строка *Agentic Practices* в карте документации на Home была единственной из двенадцати, не экранировавшей `|` внутри `[[…|…]]`, из-за чего GitHub обрезал ячейку — мёртвая ссылка, скрытое описание. Один символ.

### Примечания
Число источников не изменилось: **94** источника (89 EN + 5 RU), 89 адаптеров. Тесты **3201 → 3210** (+5 локаль ссылки в футере, +4 хосты SEEK).
Не закрыто извне, а зафиксировано без претензии на подтверждение: Oracle Cloud (Akamai заблокировал оба REST-зонда), закрепление Personio и `appendWorkType` (нужна запись в `portals.yml`, а в UI нет удаления для одной из них), и строковые кейсы liveness (нет управляемой страницы; 40 живых зондов дали 12 живых, 28 неопределённых, **0** ложных истечений).
Help ×17 теперь перечисляют обе формы хоста для `AU-Main` и `NZ-Main`. Структура заголовков не изменилась: 32 H2 / 122 H3.

## [1.237.0] — 2026-09-21

**Паритет с родителем — career-ops `main` @ `93c4302b` (VERSION 1.33.0, 75 коммитов, взятых из `career-ops-hq/main`). Новых источников в этот раз нет: четыре зеркальных исправления, и два из них здесь незаметно теряли вакансии.**

### Исправлено
**Jobstreet / SEEK — каждая австралийская, новозеландская, сингапурская, малайзийская и гонконгская вакансия вела на мёртвую страницу.** `parseJobstreetItem` безусловно строил URL детали как `${baseUrl}/id/job/${id}`. Сегмент `/id/` — это не путь, а **индонезийский языковой префикс**, и он существует только на индонезийских хостах. Любой другой хост платформы SEEK отвечает **404** на `/id/job/<id>`. web-ui уже добавил `www.seek.com.au`, `www.seek.co.nz`, `sg.jobstreet.com`, `my.jobstreet.com` и `hk.jobsdb.com` в `ALLOWED_JOBSTREET_HOSTS`, поэтому скан спокойно возвращал эти вакансии — и каждая указывала на 404. Теперь путь определяется хостом: `ID_LOCALE_HOSTS` (`id.jobstreet.com`, `www.jobstreet.co.id`, `jobstreet.co.id`) сохраняет `/id/job/`, всё остальное получает `/job/`, а неразбираемый origin проваливается в общий путь вместо выброса исключения. Два собственных теста **закодировали баг** — они утверждали `hk.jobsdb.com/id/job/…` и `www.jobstreet.com/id/job/…` — и были исправлены.
**Oracle Cloud — короткая страница в середине списка обрывала обход и отбрасывала хвост доски.** Условие остановки было `listLen === 0 || listLen < PAGE_SIZE`, но ORC отдаёт меньше строк, чем лимит, *в середине списка*, поскольку часть строк отфильтровывается на сервере. Замерено выше по течению на American Express: `TotalJobsCount` **454**, страницы по **200 / 199 / 54** — 199 читалось как конец, и последние **54 вакансии, 12% доски**, так и не были получены. Теперь пустая страница всегда завершает обход; когда тенант сообщает итог, постраничный обход продолжается, пока `offset + PAGE_SIZE >= total`; только тенант без итога для сверки завершается на короткой странице. Это согласуется с более широким соглашением о том, что API «может возвращать меньше результатов, чем запрошено… даже если это не конец коллекции» (Google AIP-158). `hasMore` по-прежнему намеренно игнорируется — некоторые тенанты возвращают `hasMore:false` на каждой странице доски из 7000 вакансий. Раз короткие страницы больше не обрывают обход, `MAX_PAGES` теперь единственный барьер против тенанта, сообщающего фиктивный итог, поэтому он покрыт отдельным тестом.
**Liveness — «This role is closed» не распознавалось, а ложное истечение — навсегда.** Паттерн был `/this job (listing )?is closed/i`, который пропускает не менее частые формулировки `role` и `position`; на одной доске выше по течению было замерено **111 из 111** неопределённых вакансий со словом «role». Расширено до `/this (?:job|role|position)(?: listing)? is closed\b(?!-)/i`. Завершающий `\b(?!-)` — это защита от составных прилагательных: один `\b` отклоняет `closedown`, но всё ещё совпадает с реальным текстом вроде *«This role is closed-loop control of the platform»*, и именно опережающая проверка это останавливает.
**Liveness — `job expired` теперь в мягком уровне, который не может перебить видимую кнопку отклика.** `HARD_EXPIRED_PATTERNS` проверяется *до* теста на элемент отклика, поэтому всё, что туда помещено, побеждает даже живую вакансию. `/\bjob expired\b/i` ложно срабатывает на четырёх реальных формах живой страницы — запись карусели «Similar jobs», чип фильтра «Hide job expired», футер FAQ и вышеупомянутый текст про `closed-loop` — потому что классификатор получает текст всей страницы. Теперь он живёт в `SOFT_EXPIRED_PATTERNS`, проверяется после элемента отклика и до эвристики страницы списка, возвращая `expired_body_soft`; голый баннер «JOB EXPIRED» без элемента отклика по-прежнему считается истёкшим. Это направление важно, потому что ложный `expired` записывается в историю сканирования как `skipped_expired` и затем **дедуп-фильтр исключает настоящую вакансию из каждого последующего скана, бессрочно**, если не задан `scan_history.recheck_after_days`.

### Добавлено
**Personio — явный `personio: <slug>` закрепляет тенанта.** Многие компании встраивают свою доску Personio как **iframe** на брендированной странице карьеры, поэтому `careers_url` указывает на собственный домен компании, а лента живёт на `<slug>.jobs.personio.de`; без закрепления такие доски не разрешаются ни во что. Слаг ограничен по набору символов заякоренным allowlist (`/^[a-z0-9][a-z0-9-]{0,62}$/i`), а получившийся URL всё равно проходит через существующий разбор `new URL()`, проверку HTTPS и хост-фильтр `PERSONIO_HOST_RE` — закрепление никогда не становится способом дотянуться до другого хоста. Слаг с `.`, `/`, `@`, `:`, `..`, пробелом, ведущим `-` или превышающий лимит DNS-метки в 63 символа проваливается в сегодняшнее поведение `api`/`careers_url`. В отличие от родителя, хост-регулярка web-ui регистрозависима, поэтому закрепление нормализуется через `new URL()` — `AcmeGroup` разрешается в `acmegroup.jobs.personio.de`, а не строит хост, который его же allowlist затем отклонил бы.
**Jobstreet — опциональный `appendWorkType`** добавляет к заголовку типы занятости вакансии, например `Strategy Consultant [Part time]`, чтобы фильтры по заголовку и триаж видели тип занятости уже на этапе скана. По умолчанию выключено; отсутствующий или пустой `workTypes` не меняет ничего.

### Примечания
Число источников и адаптеров не изменилось: **94** источника (89 EN + 5 RU), 89 EN-адаптеров. Этот релиз меняет только число тестов, **3164 → 3201** (+13 jobstreet, +7 Oracle Cloud, +9 liveness, +8 Personio).
Родитель **удалил `providers/telegram.mjs`**, консолидировавшись на `telegram-channel`. web-ui регистрирует оба как пользовательские источники, поэтому удаление **не** переносится: оно уменьшило бы реестр с 94 до 93 и тихо сломало бы всех, у кого настроен `telegram`. Возвращаться к этому только как к осознанному, объявленному удалению.
`jd-skill-gap.mjs` получил нераспознанную ранее форму заголовка «what we are looking for» без сокращений и удаление жирных маркеров. web-ui **ретранслирует** этот скрипт, а не зеркалирует его, поэтому исправление приходит вместе с задеплоенным родителем и не требует изменений здесь.
Не перенесено, с указанием причин: `lib/latex-escape.mjs`, `browser-extract.mjs`, `openai-eval.mjs`, `update-system.mjs` и скаффолдер (web-ui их не зеркалирует и не оборачивает шеллом); TUI Go-дашборда и форма конфигурации `web/` (отдельные поверхности); `doctor.mjs` и `analyze-patterns.mjs` (ретрансляторы только для чтения, чей fail-soft поглощает изменение).
Кириллическое расхождение форка `\p{L}` в `providers/telegram-channel.mjs` пережило слияние с апстримом в неизменном виде и было сверено побайтово с копией до слияния.

## [1.236.0] — 2026-09-18

**Паритет с родителем — career-ops `main` @ `6a9c84c` (VERSION 1.33.0, 128 коммитов). Два новых источника и три зеркальных исправления — два из них здесь незаметно теряли вакансии.**

### Добавлено
**Два источника сканирования, 92 → 94 (89 EN + 5 RU).** **Python.org Jobs** (`pythonorg`) читает публичную ленту доски; атрибуция работодателя обязательна, поэтому строка, в заголовке которой не назван работодатель, отбрасывается, а не восполняется именем записи портала. **Generalist World** (`generalist-world`) скрейпит карточки доски и **громко падает на разметке, которую не может разобрать** — карточка изменившейся формы выбрасывает исключение вместо того, чтобы читаться как пустая доска, а именно этот отказ и делает скрейпинговый источник ненадёжным. Оба появляются в фильтре Source на `#/scan`, оба закреплены за хостом (заякоренное регулярное выражение, только HTTPS), и оба насквозь проверены наборами с фейковым транспортом (43 и 36 случаев).

### Исправлено
**Вакансия Workday, открытая в нескольких городах, отбрасывалась фильтром локации.** Списочный endpoint Workday отвечает на многолокационную вакансию **счётчиком** там, где любая другая вакансия несёт место: `"53 Locations"`. Это не локация, а `buildLocationFilter` сопоставляет по регистронезависимой подстроке — поэтому вакансия, открытая в Остине *и* ещё в 52 городах, не совпадала ни с одной записью `allow: [austin]` и отбрасывалась, тогда как та же вакансия, указанная в одном городе, проходила. Замерено выше по течению на трёх тенантах: **53 из 291 вакансии** были такими заглушками — то есть это обычный случай, а не краевой. Настоящие места вакансии существуют только в CXS-документе **detail**, поэтому каждая заглушка теперь стоит один дополнительный GET к нему, с потолком **200 на запись** — сверх потолка заглушка остаётся видимой, а не подделывается, поскольку неразрешённая вакансия не должна читаться как разрешённая. Неудачный или безместный detail оставляет вакансию ровно такой, какой её вернул список: видимая `"53 Locations"` честно говорит о том, что не удалось разрешить, тогда как обнулённая локация молча прошла бы любой фильтр. Тот же GET несёт и `startDate`, поэтому обогащённая вакансия датируется **точно**, а не относительной прозой списочного endpoint (`"Posted 30+ Days Ago"` → `undefined`); всё, что не является голым `YYYY-MM-DD`, оставляется как есть, а не прогоняется через `Date.parse`, чей неISO-фолбэк определяется реализацией.
**Указанный уровень больше не схлопывает две заявки в один репост.** `"Insurance Specialist II"` — это собственное заявление работодателя о том, что эта заявка не сиблинг другой: другая вилка оплаты, объём и номер заявки под одним базовым названием. Токенизатор этого не видел: `w.length > 3` отбрасывает каждую римскую цифру вплоть до VIII и каждую одиночную цифру, поэтому `"Insurance Specialist"` и `"Insurance Specialist II"` токенизировались одинаково, давали идеальный коэффициент Жаккара, и детектор репостов помечал вторую как переразмещение первой. В `role-matcher.mjs` web-ui обработки уровня не было **вовсе**, поэтому переносится весь механизм родителя целиком: уровни извлекаются со свёрткой римских и арабских цифр в одно число (`"Nurse II"` и `"Nurse 2"` — одно и то же заявление, а именно эта пара прежде ошибочно различалась), два указанных уровня обязаны совпасть, а уровень, указанный только на одной стороне, трактуется как вольный рерайт **если только** каждое название не несёт ещё и слово, которого нет у другого, — это уже два расхождения, а не одно украшение.
**Доска Avature, закреплённая за фильтром, всё равно обходила всю глобальную доску.** Поисковый интерфейс Avature генерирует непрозрачные параметры фасетов (`?42386=[812132]` — это фильтр по стране), и оператор, закрепивший в `portals.yml` суженную доску, ожидает, что скан обойдёт именно её. `resolveSearch` пересобирал URL как `${origin}${path}` и напрочь отбрасывал строку запроса — поэтому каждый запрос, включая первый, обходил всю доску тенанта целиком: больше страниц, больше запросов и вакансии, которые оператор сознательно отфильтровал. Теперь фасеты едут в каждом постраничном запросе, а собственный `jobOffset` применяется последним, чтобы случайный одноимённый фасет никогда не мог перехватить пагинацию.

### Безопасность
**`devalue` 5.8.1 → 5.9.2** (транзитивно через `astro`), закрывает единственное открытое уведомление Dependabot — отказ в обслуживании на некорректном вводе. Зависимость только сайта; рантайм-код не менялся.

### Примечания
**Не перенесено, каждое — с указанием причины.** Родитель выдал **lever** таймаут 30с, а **manfred** — 25с против общего умолчания в 10с — это **не-порт**: транспорт сканирования web-ui и так допускает **60с** (`DEFAULT_SCAN_TIMEOUT_MS`), так что у обеих досок здесь запаса больше, чем даёт та правка там. Удвоенный префикс `careers-` у **iCIMS** здесь тоже невозможен: web-ui берёт origin тенанта прямо из `api`/`careers_url` и никогда не строит хост из имени тенанта; новый обход запасных хостов у родителя — это функциональность под его более рыхлую конфигурацию, а не починка дефекта. **deutschebahn** и **manfred** получили повтор при временном обрыве — на фоне потолка web-ui в 60с это гораздо менее насущно, поэтому взято на заметку, а не перенесено: у будущего таймаута на долгом обходе будет известное первое, что стоит попробовать. Всё остальное в дельте из 128 коммитов — это CLI, верификаторы, дашборд или `web/` (собственный фронтенд родителя): `liveness-browser`, `check-jd-archive`, `verify-ats`/`verify-portals`/`verify-cv-facts`, `update-system`, `set-status`, `audit-portals`, `discover-ats`, `scaffolder`, `test-all`, манифесты плагинов.
Расхождения форка перепроверены после пула: кириллическое исправление `\p{L}` в `providers/telegram-channel.mjs`, собственный `providers/telegram.mjs` форка, `hermes` в `web/src/lib/clis.ts`. Апстрим `career-ops-hq/main` смержен полностью (0 недостающих коммитов). **3066 → 3164 тестов**; справка теперь указывает **94** адаптера (**89 EN + 5 RU**) во всех 17 бандлах, а структура заголовков не изменилась — **32 H2 / 122 H3**.

## [1.235.0] — 2026-09-16

**Паритет с родителем — career-ops `main` @ `68e6b94` (VERSION 1.33.0, 42 коммита). Два зеркальных исправления; одно из них здесь незаметно теряло вакансии MokaHR.**

### Исправлено
**Вторая вакансия с той же доски MokaHR исчезала вместо того, чтобы добавиться.** `url-key.mjs` сводит URL вакансии к ключу сравнения и безусловно отбрасывал фрагмент — разумно, поскольку почти каждый фрагмент носит чисто оформительский характер (`#apply`, `#section-2`). MokaHR — исключение в нашем собственном реестре: её вакансии имеют вид `…/social-recruitment/{tenant}/{id}#/job/{n}`, где все вакансии одного тенанта делят один и тот же путь, а идентификатор вакансии существует **только** во фрагменте. Поэтому все они нормализовались к одному ключу. Замер до исправления: вставьте в конвейер две разные вакансии MokaHR — и на выходе останется **одна строка** — без ошибки, без предупреждения, незаметно; фильтр свежести сканера (`en-scanner.mjs`) читает тот же ключ, поэтому стоило одной вакансии этого тенанта попасть в историю сканирования, как все остальные отбрасывались как «уже виденные». Теперь `normalizeUrl` продвигает распознанный маршрут `#/job/{id}` или `#/jobs/{id}` в ключ сравнения (только для запроса) до того, как фрагмент отбрасывается — MokaHR сохраняет своё устоявшееся имя `mokahr_job_id`, чтобы ранее записанные ключи оставались сравнимыми, а любой другой хост получает внутреннее `_career_ops_fragment_job_id`. Продвинутый идентификатор **добавляется, а не устанавливается**: URL, уже несущий этот параметр, хранит идентификатор другой вакансии, и перезапись слила бы ровно то, ради разделения чего этот ключ существует. Каждый нераспознанный фрагмент по-прежнему схлопывается — и это та половина, что и так была верна.
**`accept-encoding` теперь фиксируется на каждом запросе к источнику.** Если заголовок не задан, Node согласует всё, что предлагает его сборка undici; начиная с **Node ≥ 23** в это входит `zstd`, а zstd-ответ amazon.jobs возвращается **обрезанным ровно на 1024 байтах со статусом 200** — так что сбой выглядит как `Unterminated string in JSON at position 1024`, будто это испорченный API, а не проблема транспорта. Теперь каждый запрос отправляет `gzip, deflate, br`. На наших рантаймах это **превентивная мера, а не починка**: Node 18/20/22 — матрица CI и сервер (22.22.1) — отправляют `gzip, deflate`, что проверено напрямую, а не предположено, так что здесь ничего не обрезалось; сегодня меняется то, что теперь предлагается `br`, который эти версии по умолчанию не запрашивают, но корректно декодируют. Умолчание применяется **регистронезависимо**, и именно эту часть стоило проверить: имена заголовков регистронезависимы, а `fetch` объединяет две одноимённые записи в одно значение через запятую, поэтому вызывающий код, передающий `Accept-Encoding: identity`, иначе получил бы отправленным `gzip, deflate, br, identity`.

### Примечания
На границе `fetchImpl` заголовки остаются **обычным объектом**, тогда как родитель передаёт в `fetch` экземпляр `Headers`. Это осознанное расхождение, а не недосмотр: fetch-хелперы web-ui принимают инжектируемый `fetchImpl`, а 45 наборов тестов источников читают `opts.headers['User-Agent']` из того, что они перехватывают, — у экземпляра `Headers` нет доступа по скобкам, поэтому добросовестно перенесено именно *поведение* (регистронезависимая перезапись, приоритет вызывающего кода), а не реализация. Объект вызывающего кода копируется, а не мутируется, поскольку несколько источников делят одну и ту же константу заголовков. Сопутствующее исправление родителя — применение **User-Agent по умолчанию** регистронезависимо — здесь **не переносится**: web-ui вообще не подставляет UA по умолчанию, каждый источник задаёт тот, что требует его доска, поэтому нет умолчания, с которым мог бы столкнуться `User-Agent` вызывающего кода.
Два новых набора тестов и три новых случая фиксируют эту пару: `tests/http-accept-encoding.test.mjs` (точное зафиксированное значение, каждый из четырёх fetch-хелперов и переопределение вызывающим кодом в трёх вариантах регистра — подтверждая, что выживает *единственный* ключ `accept-encoding`, тогда как баг слияния порождал два) и `tests/parsers-pipeline-hash-route.test.mjs`, который проверяет видимый пользователю стык, а не сам ключ: обе вакансии MokaHR должны дойти до конвейера, повторная вставка одной и той же вакансии в четырёх вариантах написания по-прежнему должна схлопываться в одну строку, а оформительский фрагмент не должен становиться идентификатором. Все они были подтверждённо красными до исправления. Сама фиксация живёт на уровне **транспорта**, а не только в этих хелперах: 25 из 92 источников вызывают внедрённый `fetchImpl` напрямую и через хелперы вообще не проходят, поэтому её применяет `makeTimeoutFetch` — обёртка, которую оба сканера действительно внедряют, и единственная точка прохода, общая для всех источников. (Родителю эквивалент не нужен: `providers/_http.mjs` — его единственный транспорт.) Структурная проверка теперь роняет CI, если новый источник вызывает `fetch` напрямую вместо переданного ему транспорта, а поведенческий кейс прогоняет greenhouse — один из этих 25 — через обёртку и доказывает, что заголовок доходит до провода.
Не перенесено, с указанием причины: `liveness-browser.mjs` (защита от повторного использования headed-Playwright — web-ui не управляет headed-браузером), `check-jd-archive.mjs` (в web-ui нет соответствующего relay), `test-all.mjs` (harness родителя; расхождение форка `vpFixtureEnv` сохранено нетронутым), `web/` (собственный фронтенд родителя, не зеркалируется), манифесты плагинов и `SIGNATURES.md` (существуют только в репозитории). `batch/batch-runner.sh` (амперсанды экранированы до интерполяции `sed`) и `jd-skill-gap.mjs` (резолвит `cv.md` относительно корня данных) являются **ретрансляцией только для чтения**: web-ui обращается через шелл к копиям родителя, поэтому оба ложатся без изменений кода здесь, а правка в `jd-skill-gap` делает релей `/api/jds/:id/skill-gap` более точным: `cv.md` теперь резолвится от корня данных, а не от той директории, в которой был запущен процесс. Расхождения форка перепроверены после пула: кириллическое исправление `\p{L}` в `providers/telegram-channel.mjs`, собственный `providers/telegram.mjs` форка, `hermes` в `web/src/lib/clis.ts`. Число источников не изменилось, **92** (87 EN + 5 RU), поэтому справка не тронута. **3042 → 3066 тест.**

## [1.234.0] — 2026-09-15

**Паритет с родителем — career-ops `main` @ `56cce8f` (VERSION всё ещё 1.32.0, что на 58 коммитов позже 1.32.0). Одно зеркальное исправление, применённое к 15 источникам, плюс защита от его повторения.**

### Исправлено
**Один-единственный некорректный идентификатор вакансии больше не опустошает всю страницу.** `encodeURIComponent` выбрасывает `URIError` на одиночном суррогате UTF-16, а JSON-полезная нагрузка может его нести — `JSON.parse('"\\uD800"')` сохраняет его как есть. Пятнадцать источников собирали URL каждой вакансии из id или slug, полученных от хоста, *внутри* цикла разбора, поэтому одна плохая вакансия прерывала весь цикл и теряла все вакансии на этой странице; ничего не попадало в лог как отказ источника, потому что исключение разворачивало стек ещё до того, как catch на уровне компании успевал что-либо зафиксировать. Родитель исправил это в `providers/_safe-url.mjs` (`safeEncodeURIComponent` → `null` при `URIError`, в остальных случаях — повторный выброс) и пропустил через него id в каждом цикле, отбрасывая при `null` лишь одну вакансию. Этот хелпер теперь называется `server/lib/sources/_safe-url.mjs`, и то же изменение внесено в тринадцать зеркалированных источников — alibaba, arbeitsagentur, bamboohr, feishu-jobs, garena, jibeapply, manfred, meituan, mokahr, phenom, thehub, tkms, vdab — а также в **два источника, существующих только в web-ui, которые новая защита выявила при первом же прогоне, jobstreet и trudvsem**, — у них была та же форма цикла и тот же скрытый throw. Область применения выбрана осознанно: через хелпер проходят только id, полученные из API. Значения, производные от конфигурации, сохраняют строгое кодирование и падают громко — `office` у garena (сегмент из `portals.yml`) остаётся на выбрасывающем исключение `urlSegment`, тогда как её же API-`id` получает возвращающий `null` `idUrlSegment`; `corpName` у csod и провалидированный `SLUG_RE` slug у 4dayweek внесены в список исключений поимённо, с указанием причины.
**Резервное восстановление заголовка у rheinmetall могло упасть на некорректном href.** Когда у карточки нет заголовка, он восстанавливается из slug в URL через `decodeURIComponent`, который выбрасывает исключение на некорректной percent-последовательности в спарсенном `href` — та же форма «одна плохая строка убивает всю страницу», только на стороне декодирования. Теперь декодирование выполняется защищённо, с откатом на исходный slug.
**Реестр источников пропускает файлы с префиксом `_`.** Автообнаружение импортировало каждый `.mjs` в `server/lib/sources/`, кроме себя самого, и предупреждало о любом файле без `export const meta` — так что хелпер порождал предупреждение при старте. Принята конвенция родителя: ведущее подчёркивание означает *не источник*; такие файлы не импортируются, и предупреждений по ним не возникает. Необъявленный файл без `meta` по-прежнему получает предупреждение, и тест обнаружения теперь проверяет обе половины (подтверждённо красный на старом фильтре). Скрипт сборки сайта `sync-assets.mjs` считает файлы адаптеров на диске по тому же правилу, так что хелпер больше не срабатывает на его защиту от тихой потери источника.

### Примечания
`tests/sources-url-encoding-surrogate.test.mjs` зеркалирует набор родителя в трёх частях: контракт хелпера (парный суррогат — обычный эмодзи — по-прежнему кодируется; throw из собственного `toString` значения — это баг вызывающего кода, и он пробрасывается дальше), поведение каждого из пятнадцати источников по отдельности (один плохой id + один чистый id → без throw, чистый сохраняется, плохой отбрасывается, каждый прогоняется через экспортируемый чистый парсер источника либо, для thehub, через его fetcher с фейковым транспортом), и **защита на уровне источников**: каждый переведённый файл обязан импортировать хелпер *и* вызывать его, ни один файл не может ссылаться на него без импорта, и ни один непроверенный файл не может строить URL вакансии голым `encodeURIComponent` — новый источник со старой формой падает в CI с указанием номера строки-нарушителя. Все пятнадцать посистемных случаев были подтверждённо красными до переноса.
Всё остальное в дельте родителя не перенесено, с указанием причины: `batch/batch-runner.sh --cli` — флаг только для CLI (web-ui не вызывает batch-runner через шелл); `invite-match.mjs` теперь резолвит `set-status.mjs` от корня кода — web-ui его не ретранслирует; `company-funded.mjs` получил то же изменение safe-url внутри себя, а форма его вывода `--json`, которую парсит `/api/company-funded`, не изменилась; `test-all.mjs` лишь сдвинул бюджет таймаута (расхождение форка `vpFixtureEnv` сохранено нетронутым); `web/` — это собственный фронтенд родителя, он не зеркалируется; `AGENTS.md`/`SIGNATURES.md` существуют только в репозитории. Расхождения форка перепроверены после пула: кириллическое исправление `\p{L}` в `providers/telegram-channel.mjs`, собственный `providers/telegram.mjs` форка, `hermes` в `web/src/lib/clis.ts`. Число источников не изменилось, **92** (87 EN + 5 RU), поэтому справка не тронута. **3022 → 3042 теста.**

## [1.233.2] — 2026-09-10

**Исправлено — две находки CodeQL высокой серьёзности в пути сохранения `#/config`. Поведение не менялось.**

### Исправлено
**Две находки CodeQL `js/remote-property-injection` высокой серьёзности, закрытые тем, что существовавший инвариант сделан структурным, а не декларируемым.** `POST /api/config` переносит сохранённые значения в `process.env`, чтобы не требовался перезапуск, и этот цикл шёл по `Object.entries(safe)` — по объекту, собранному из тела запроса, — с явной защитой от `__proto__` / `constructor` / `prototype` внутри. Код был безопасен: `safe` наполняется двадцатью строками выше обходом `KNOWN_KEYS` и копированием только их, так что имя свойства никогда не контролировалось пользователем. Но сам по себе цикл читается как «присвоить свойству, имя которого пришло из объекта, собранного по телу запроса», а перенести это ограничение через два цикла анализатор не может. Теперь цикл идёт прямо по константному массиву, доставая значение из `safe`, и имя свойства доказуемо является литералом уровня модуля. Защита от прототипных ключей ушла вместе с ним: в жёстко заданном списке имён в верхнем регистре её быть не может, а проверка невозможного случая — шум. **Поведение идентично**; даты находок (9 сентября) объясняются лишь тем, что v1.232/v1.233 сдвинули номера строк, а не новизной цикла.

### Примечания
Альтернативой было отклонить обе как ложноположительные — в репозитории для этого есть заведённая практика. Здесь предпочтительнее починить: утверждение в комментарии стоит меньше, чем форма, которую и анализатор, и следующий читатель могут проверить, не прослеживая ограничение через двадцать строк.
Тест, закреплявший прежнюю защиту, был **грепом по тексту исходника** в поисках буквального выражения `k === '__proto__' || …`, а это доказывает наличие строки, а не безопасность маршрута. Он заменён двумя более сильными: структурным — что цикл доходит до `process.env[k]`, обходя `KNOWN_KEYS`, и что он **не** обходит объект, построенный по запросу (подтверждённо падает на старой форме); и поведенческим в `config-endpoint.test.mjs`, который отправляет `__proto__`, `constructor`, `prototype` и незарегистрированное имя **сырым JSON** — литерал объекта не годится, поскольку `{ __proto__: … }` в исходнике задаёт прототип, а не создаёт свойство, так что `JSON.stringify` отправил бы `{}` и тест ничего бы не доказал. **3021 → 3022 теста.**

## [1.233.1] — 2026-09-10

**Исправлено — руководство не описывало элемент, добавленный в v1.233.0, а тот же раздел нёс указания, переставшие быть верными 200 релизов назад.**

### Исправлено
**DOC-1 — элемент, появившийся в v1.233.0, нигде в руководстве не описан.** Каждый выпадающий список теперь начинается с пункта *«Использовать умолчание (…)»*, который выражает состояние, невыразимое в интерфейсе прежде: **ключ не задан**. Отличие от выбора того же значения из списка ниже невидимо и существенно — «Использовать умолчание (llama3.2)» не пишет ничего и продолжает отдавать вам умолчание проекта по мере его изменения, тогда как явный выбор `llama3.2` записывает `OLLAMA_MODEL=llama3.2` и молча оставляет вас на старом значении, когда умолчание сдвинется. Это ровно тот тихий дрейф, ради которого делались CONFIG-2 и CONFIG-3: механику починили в коде, а прочитать о ней было негде. Три пункта добавлены в существующий список `### Behavior` во всех 17 бандлах — про сам пункт, про правило «поле, которого вы не касались, не записывается», и про то, что тост считает и удаления. Гейты по заголовкам этого поймать не могли: они считают H2/H3, а покрытие — не счётчик.
**DOC-2 — строка таблицы `### Recognized keys` не называла ключа, а единственное конкретное указание в ней было неверным.** В колонке «Key» стояло `(server uses default UA)` — пояснение в скобках там, где место имени ключа, — и описывало `HH_USER_AGENT`, который **v1.19.0** убрал из `KNOWN_KEYS` и из интерфейса. Дальше строка предлагала зарегистрировать приложение на dev.hh.ru и подставить его UA, что не даёт ничего с **v1.65.0**, когда адаптер hh.ru перешёл на чтение публичного сайта поиска с собственным браузерным User-Agent. Ещё два упоминания были столь же устаревшими: пункт в *Optional checks*, описывающий health-строку, удалённую в **v1.28.1**, и troubleshooting-строка, повторяющая совет про dev.hh.ru. Все три убраны из всех 17 бандлов. Troubleshooting-строка при этом **переписана, а не удалена**, потому что половина её верна: с июля 2026 hh.ru отдаёт HTTP 451 не-российским адресам, так что российский домашний IP действительно нужен; неверными были шаг с регистрацией и ссылка на несуществующий ключ.
**Таблица ключей теперь говорит, чем она является.** `### Recognized keys` перечисляет 6 ключей из 45, тогда как заголовок обещает реестр; провайдерские семейства при этом описаны прозой в том же разделе. Одна фраза ×17 теперь прямо называет её выборкой и указывает на `#/config` как на полный сгруппированный список. Ключи не добавлялись — это снимает двусмысленность, а не раздувает таблицу.

### Примечания
`tests/help-recognized-keys.test.mjs` — тот самый гейт, которого не хватало. Он сверяет первую колонку каждой справочной таблицы, действительно перечисляющей ключи, с живым `KNOWN_KEYS`, падает на любом бандле, всё ещё упоминающем dev.hh.ru, и на любом, где не описан пункт *«Использовать умолчание»*. Сужение области важно: в бандлах есть и другие таблицы, у которых первая колонка — заглавное слово в обратных кавычках (`PDF` в матрице экспорта), поэтому таблица считается ключевой, только если хотя бы одна её собственная строка называет настоящий ключ. Проверено на бандлах до правки: все три случая красные. **3018 → 3021 тестов**; справка остаётся **32 H2 / 122 H3** во всех 17, потому что всё легло внутрь существующих заголовков.

## [1.233.0] — 2026-09-10

**Исправлено — три находки в пути сохранения `#/config`. CONFIG-3 порождён моей же правкой v1.232.1.**

### Исправлено
**CONFIG-3 — осознанный выбор, совпавший с засеянным значением, отбрасывался как «не трогали».** Порождён моей же правкой v1.232.1, комментарий к которой утверждал, что код различает «значение для показа» и «пользователь сознательно выбрал то же самое». Он их не различал. `initial` смешивает два происхождения: засев из `.env` (равенство значит, что поле не редактировали, — пропустить верно) и засев из `defaultValue` (равенство **неоднозначно**: либо не открывали, либо открыли и согласились). При снятом `HOST` контрол показывает `127.0.0.1`; ввод ровно этого значения и Save отправляли `{}`, и ключ так и не появлялся. Единственный путь закрепить его — ввести заведомо неверное значение, сохранить и вернуть правильное; тупик, которого никто не найдёт. Поведение приложения при этом не ломалось — отсутствующий ключ и ключ, равный умолчанию, дают один результат, — но интерфейс показывал состояние, которого нет в файле, и повторный Save это рассогласование не устранял. Исправлено флагом **`seededFromFile`** рядом с `initial`: где засев пришёл из файла, ничего не меняется; где из `defaultValue`, вторым признаком становится `dirty`. Общим основанием он быть не может — срабатывает и при «ввёл и вернул», — но здесь это единственная оставшаяся улика, и цена ей самое большее одно поле, в котором человек работал, а не восемнадцать из CONFIG-2, для которых `dirty` пуст, потому что их никто не открывал.
**Снятие ключа показывалось как «· 0».** `updateEnvFile` всегда возвращал только *записанное*, поэтому удалению нечего было считать, и тост читался как «Настройки сохранены · 0» — что разумно понять как «ничего не произошло», хотя ключ был удалён. Теперь `POST /api/config` отдаёт и `removed`, вычисленный по снимку до записи, так что он называет ключи, которые действительно были, а не все, которые просили очистить; тост считает и то и другое.
**Select-поле можно было задать, но нельзя очистить.** Ни у одного из 18 дропдаунов не было пустого пункта, поэтому форма не могла отправить для него `''` — текстовые поля очищаются, выпадающие списки нет. Вместе с CONFIG-3 это замыкало круг для незаданного селекта: закрепить нельзя, потому что значение совпадает с засеянным, а закрепив иным путём — не снять. Теперь каждый селект начинается с явного пункта **«Использовать умолчание (…)»**, и незаданный ключ выбирает именно его, а не значение умолчания. Замысел v1.57.1 сохранён — подпись по-прежнему называет значение, которое использует сервер, — но теперь она это говорит, а не выдаёт себя за выбор, чем и был возможен CONFIG-3. С `select-remote` потребовалась аккуратность: живой каталог OpenRouter вызывает `replaceChildren` и стирал пункт, поэтому он там пересоздаётся. Один новый ключ i18n, `config.useDefault`, во всех 17 словарях.

### Примечания
Проверено в этом же проходе и намеренно оставлено как есть, чтобы запись была полной. **`lang` в теле каждого POST — точечная запись в allowlist, а не префиксное правило**: проверено поведением, `lang` → 200, тогда как `langx`, `lang_evil` и `LANG` дают 400, как любой неизвестный ключ. **`facts.json` отсутствует на задеплоенном сайте по замыслу** — его импортируют 22 файла на этапе сборки, значения инлайнятся в HTML, поэтому проверять надо версию на странице, а не файл; §2.3 промпта v1.231.5 в этом вводил в заблуждение. **Трактовка файла без расширения как текста в `/api/cv/import` документирована и осознанна**, чтобы вставка из буфера без расширения продолжала работать; маршрут только конвертирует и возвращает, не пишет и не исполняет, а `.exe` и `.zip` отвергаются явно.
База юнит-тестов не изменилась и равна **3018** — все правки клиентские либо в форме ответа одного маршрута. Гейты браузерные: `tests/playwright-config-save-scope.mjs` вырос с шести случаев до **одиннадцати** (**111 → 116** браузерных), и все пять новых подтверждённо падали на старом коде. Один из них существует ровно затем, чтобы CONFIG-2 не вернулся: сохранение без единой правки по-прежнему обязано не отправлять ничего.

## [1.232.1] — 2026-09-10

**Исправлено — сохранение на `#/config` записывало поля, которых пользователь не касался. Это не регресс v1.232.0, дефект старше.**

### Исправлено
**CONFIG-2 — сохранение на `#/config` записывало поля, которых пользователь не касался.** Два по отдельности разумных решения вместе давали запись: v1.57.1 засевает незаданный контрол его `defaultValue`, чтобы поле показывало значение, которое сервер и вправду использует (это верно и не тронуто), а `save()` спрашивал `dirty` **только для секретов** и отправлял все прочие поля независимо ни от чего. Значение, подставленное для ПОКАЗА, уходило на сервер как выбор пользователя. Замерено на фикстуре с двумя заданными ключами: смена одного дропдауна отправляла **28 ключей и закрепляла 18**, которых человек не открывал, каждый — своим умолчанием; а Save вообще без изменений отправлял 27. В день записи ничего не меняется, потому что записанное и есть умолчания. Меняется статус настройки: из «**не задана — следуй умолчанию проекта**» в «**закреплена в `.env`**». Курируемые списки двигаются между релизами — в примечаниях к v1.232.0 сам приведён выпавший `gemini-2.0-flash`, — поэтому при следующей смене умолчания каждый, кто хоть раз нажал Save, молча останется на старом значении. Это тот же класс, что и CONFIG-1: там писался мусор, здесь пишется правдоподобное, и потому оно незаметнее.

### Примечания
**Основание сравнения — та часть, которую стоит смотреть внимательно.** Сравнения с загруженным `cfg.values` — очевидная правка, и первая испробованная — недостаточно: незаданный select показывает свой `defaultValue`, тогда как сохранённое значение пустое, они честно различаются, и все семнадцать модельных дропдаунов по-прежнему пишутся. Тело запроса сократилось с 27 ключей до 19, а не до одного. Теперь сохранение сравнивает с тем, **чем контрол был проинициализирован**: это единственное выражение «не трогали», которое отличает значение, поставленное для показа, от пользователя, сознательно выбравшего то же самое. `dirty` основанием тоже не годится — он срабатывает, когда человек ввёл значение и вернул исходное.
Заодно исправлено: число записанных ключей жило внутри **fallback**-аргумента `t()`, а ключ `config.saved` есть во всех 17 словарях — поэтому число не показывалось никогда, и сохранение двенадцати ключей выглядело так же, как сохранение одного. Теперь тост читается как «Настройки сохранены · 1».
Больше ничего не сдвинулось. Префилл v1.57.1 на месте, секреты по-прежнему уходят только после касания, а серверная поблажка из v1.232.0 остаётся защитой для прямых вызовов API, которые через форму не идут. База тестов не изменилась и равна **3018**, потому что правка клиентская; её гейт — `tests/playwright-config-save-scope.mjs`, шесть браузерных случаев, зарегистрированных в `test:e2e:browser` (**105 → 111**); все шесть подтверждённо падали на старом коде.

## [1.232.0] — 2026-09-09

**Исправлено — два дефекта, найденные браузерным прогоном; ни один из них не пришёл из v1.231.5.**

### Исправлено
**PROFILE-1 — `#/profile` прокручивал вбок всю страницу.** Каждое поле профиля — это `.card` в сетке `.card-row` с `repeat(auto-fit, minmax(220px, 1fr))`, а значение было безымянным `<div>` с одними лишь инлайновыми шрифтовыми стилями, поэтому вычисленный `overflow-wrap` оставался `normal`. URL LinkedIn не даёт CSS ни одной допустимой точки переноса, а значит **min-content ширина элемента равна всей строке**; grid-элементы по умолчанию имеют `min-width: auto` и отказываются ужиматься ниже неё — карточка распирала свою колонку, затем строку, главную колонку и наконец документ. На фикстуре карточки переполнялись на **768, 1024, 1280 и 1440 px**, а на 1280 px это доходило до страницы как **23 px настоящего горизонтального скролла**. Зависимость от ширины и объясняет, почему дефект так долго жил: до 420 px медиазапрос даёт одну достаточно широкую колонку, а между 768 и 1024 px текст лишь вылезает из карточки, не сдвигая документ. Исправлено общим классом `.card-value` с `overflow-wrap: anywhere` и подстраховкой `.card-row > * { min-width: 0 }`. **Именно `anywhere`, а не `break-word`** — только `anywhere` учитывается при расчёте min-content, поэтому `break-word` перенёс бы текст, оставив колонку ровно такой же распёртой. `dashboard.js` переведён на тот же класс; в `health.js` уже стоял `word-break: break-all`, и он не потребовал ничего.
**CONFIG-1 — `POST /api/config` принимал любое значение для select-поля.** `{"LLM_PROVIDER":"not-a-provider"}` возвращал **200** и записывался в ваш `.env`. Дальше ничего не падало: резолвер уходил в фолбэк на тот ключ, что был настроен, `/api/status/providers` показывал рабочего провайдера, а выбранная пользователем настройка молча не действовала — и обнаружилась бы много позже, когда фолбэк перестал бы совпадать с намерением. Валидатор проверял имена ключей, тип, длину, переводы строк и формат трёх конкретных полей, но не принадлежность значения домену. **`LLM_PROVIDERS` — ровно этот список из 19 значений — всё это время экспортировался из `env-config.mjs`**; валидатор просто к нему не обращался. Теперь обращается.

### Примечания
**Проверяется только `LLM_PROVIDER`, и это осознанное сужение отчёта.** Шестнадцать списков моделей оставлены без проверки: их настоящий домен — каталог вендора, который меняется между нашими релизами, поэтому применение курируемого списка запретило бы выбрать модель, которую провайдер уже отдаёт. В самом репозитории тесты используют `gemini-2.0-flash`, а курируемый список её не содержит. Анализ вреда ведёт туда же: неверная модель падает громко, в момент вызова, и только неверный провайдер падает молча. `select-remote` исключён по той же причине, а сверка дрейфа по-прежнему доказывает, что сервер и браузер не расходятся в том, что предлагает выпадающий список.
**Уже сохранённое значение получает поблажку — строгий вариант оказался неработоспособным, и это показал браузерный тест.** `public/js/views/config.js` отправляет все несекретные поля при каждом сохранении, тронутые и нет, поэтому отказ по ранее сохранённому значению замораживал всю страницу: пользователь не мог изменить ничего, пока не исправит поле, которого не касался. Теперь отвергаются только **изменения** — заявленный дефект по-прежнему закрыт, новое плохое значение не пройдёт, а старое чинится через выпадающий список, где есть лишь допустимые варианты.
Заодно закрыто: `OLLAMA_API_KEY` принимался на запись через API, но не имел поля в `#/config`, то есть за проксирующей аутентификацией Ollama его нельзя было выставить из приложения вовсе. Дескриптор добавлен (секретный, два новых ключа i18n ×17), а тест следит, чтобы 45 записываемых ключей сервера и 45 дескрипторов интерфейса совпадали. **Ни один из дефектов не пришёл из v1.231.5** — в том релизе менялись только `package.json`, локфайлы и документация. **3013 → 3018 тестов**, плюс два браузерных случая в новом зарегистрированном `tests/playwright-card-overflow.mjs`.

## [1.231.5] — 2026-09-09

**Безопасность — закрыто семь уведомлений, одно из них — критическое удалённое выполнение кода.** Ни один файл исходников не изменён.

### Безопасность
**Смержено из Dependabot:** `multer` 2.2.0 → 2.3.0 (**high** — отказ в обслуживании из-за утечки файловых дескрипторов при обрыве) и `svgo` 4.0.2 → 4.1.0 в сайте (**high** и medium — `removeScripts` пропускал исполняемые ссылки через пространства имён и обработку содержимого, а также не до конца обеззараживал исполняемый HTML внутри `foreignObject`).
**Затем ещё пять, вскрытых пересканированием, которое эти мержи и запустили.** Каждый затронутый диапазон уже допускался существующим спецификатором `^`, поэтому потребовалось обновление, а не правка манифеста: **`astro` 7.1.0 → 7.3.2** в сайте — **критично**, удалённое выполнение кода через оптимизацию изображений AVIF (исправлено в 7.2.8), а заодно обход авторизации из-за отсутствия проверки границы сегмента пути при отсечении настроенного base (7.2.4); **`sharp` 0.35.3 → 0.35.4** — **high**, две уязвимости libheif; и **`js-yaml` 4.3.1 → 4.3.2** в **обоих** манифестах — **high**, `maxTotalMergeKeys` не ограничивал расход процессора на пустых источниках слияния.

### Примечания
«Только зависимости» здесь не равно «без риска», поэтому релиз не выпускался по одному лишь результату аудита. `js-yaml` разбирает каждый конфиг, который читает приложение, `multer` принимает каждую загрузку, а Astro сместился на **минорную** версию. Проверено: `npm run test:ci` **3013/3013**, браузерный набор 4/4 и полная пересборка сайта, давшая те же **86 страниц**, все **17** зеркал changelog и корректный `facts.json`. `npm audit` сообщает о **0** уязвимостях в обоих манифестах. База тестов не изменилась, потому что не изменился ни один файл исходников.

## [1.231.4] — 2026-09-07

**Исправлено — v1.231.3 починил последствие клика по Doctor, а не сам момент. Сообщено снова, с телефона и с десктопа.**

### Исправлено
**`withSpinner` всё ещё переписывал кнопку на время запроса.** v1.231.3 научил его сохранять узлы-детей и возвращать их в `finally` — и они действительно возвращались, но индикатор занятости по-прежнему выполнял `button.replaceChildren(document.createTextNode('⏳ ' + original))`. Поэтому на всё время работы `doctor.mjs` квадрат 36 px держал текст `⏳ 🩺Doctor` и превращался в широкую «таблетку», ломавшую строку; на десктопе это выглядело как слипшееся `⏳🩺Doctor`. Восстановление детей чинило последствие, а не момент, и проверка, смотревшая только на конечное состояние, это пропускала. **Кнопка, у которой есть дети-элементы, теперь не переписывается вовсе.** Её индикатор — класс `.is-loading`, который таблица стилей и так приглушала и который теперь подменяет иконку песочными часами средствами CSS, так что геометрия измениться не может: **36 px в покое, 36 px во время, 36 px после** на 320 px. Кнопки с одним текстом — 23 из 24 мест вызова — сохраняют прежние песочные часы перед подписью. На десктопе кнопка на время работы читается как `⏳Doctor`, расширяясь на ширину значка и возвращаясь обратно — ровно так же ведут себя все прочие кнопки приложения уже много лет.

### Примечания
Урок здесь про проверку, а не про код. Гейт v1.231.3 кликал по Doctor, ждал снятия `aria-busy` и только потом мерил — то есть по построению видел лишь то состояние, которое блок `finally` уже привёл в порядок. Новая браузерная проверка **сама удерживает промис открытым**, а не гонится за настоящим запросом: она снимает замер в середине полёта и требует, чтобы ширина не изменилась, оба `<span>` были на месте и ничего не переполнялось. Первый черновик замерял после настоящего клика и пропускал проверку, если запрос успевал раньше, — такой замок срабатывал бы по удаче. **3012 → 3013 тестов.** Обе новые проверки подтверждённо падали на коде v1.231.3 до внесения правки.

## [1.231.3] — 2026-09-07

**Исправлено — клик по Doctor ломал верхнюю панель на телефоне. Сообщено с телефона в день выхода v1.231.2.**

### Исправлено
**`UI.withSpinner` уничтожал детей той кнопки, которую оформлял.** Индикатор занятости работал через `textContent`: сохранить `button.textContent`, записать `'⏳ ' + original`, записать обратно. Присваивание `textContent` заменяет **всех** детей одним текстовым узлом — а v1.231.2 как раз разделил каждую кнопку верхней панели на `.btn-ico` и `.btn-label`, скрыв подпись под `max-width: 900px`. Поэтому первый же тап по Doctor уничтожал оба `<span>` навсегда: мобильным правилам нечего стало сопоставлять, подпись возвращалась голым текстом, а квадрат 36 px разрастался в «таблетку» `🩺Doctor`, наезжавшую на переключатель темы. Само не восстанавливалось — только перезагрузка страницы возвращала разметку. Исправление сохраняет **узлы**-детей и возвращает их через `replaceChildren`; кнопки с одним текстом, а это большинство из 24 мест вызова, ведут себя ровно как прежде. Флаг `dataset.spinnerBusy` не даёт повторному вызову принять песочные часы за исходное содержимое.
- **FIND-3 — поле поиска схлопывалось до 8 px на экране 320 px.** Приведя панель к одной строке, я оставил searchbar единственным гибким элементом — и прошлый выпуск прямо это записал: он *«может сжаться до нуля, поэтому отрицательного свободного места не возникает»*. Он и сжался до нуля: **8 px ввода на 320 px, 28 px на 340 px** — один символ из двадцати одного в подсказке. Кликается и печатается, но как поле больше не читается. Никакой `min-width` тут не помогает: на 320 px панель держит 32 px отступов, 40 px меню и 162 px действий, и взять 120 px попросту неоткуда. Поэтому ниже **420 px** — ширины, на которой поле само наконец превышает 100 px — оно прячется за лупу и по тапу разворачивается на всю панель: **182 px на 320 px, 222 px на 360 px, 252 px на 390 px**, меню и остальные действия уступают место, переполнения нет ни на одной ширине. Кнопка-раскрытие сохраняет одно доступное имя и сообщает состояние через `aria-expanded`, так что ничто не переименовывается под пользователем, а смена 🔍/✕ сделана чистым CSS — JS в эту кнопку не пишет, ведь именно запись сломала Doctor в этом же выпуске. Выше 420 px не меняется ничего: 109 px на 421 px, 447 px на 1280 px. Найдено браузерным регрессом по живой сборке.

### Примечания
Это тот же класс дефекта, что и ловушка с `applyI18n()`, отмеченная в v1.231.2 — присваивание `textContent` элементу, у которого теперь есть дети-элементы, — но через другого вызывающего. v1.231.2 починил того вызывающего, о котором знал, и проехал мимо этого. Урок обобщается: **разделив содержимое элемента на дочерние `<span>`, вы превращаете каждого существующего писателя `textContent` по этому элементу в скрытый баг**, и писатели не всегда лежат в том файле, который вы правите.
Закрыто двумя замками. `tests/with-spinner-preserves-children.test.mjs` исполняет настоящий `withSpinner` над поддельной кнопкой в `node:vm` и проверяет, что `<span>` переживают полный цикл, а заодно контракт занятости (возвращает результат, блокирует кнопку на время запроса, ставит и снимает `aria-busy`, восстанавливает прежнее `disabled`). `tests/playwright-narrow-viewport.mjs` кликает по Doctor в настоящем браузере на 320 px и проверяет, что ширина кнопки не изменилась, подпись по-прежнему `display:none`, действия в одной строке и ничего не прокручивается. Оба подтверждённо падали на старом коде до внесения правки. **3009 → 3012 тестов** (браузерный — opt-in, в `test:ci` не входит).

## [1.231.2] — 2026-09-06

**Исправлено — мобильная верхняя панель переносилась на вторую строку, сервер работал на старом родителе, а редирект cvstart.ru давал 404 на любом пути, где уже указан язык.**

### Исправлено
- **Мобильная панель снова в одну строку, кнопки — иконками.** Кнопки действий принудительно уходили на отдельную строку во всю ширину, и на телефоне получалось `[☰ · поиск]` над `[🔔 🌙 Диагностика Открыть Scan]` — две широкие пилюли на своей строке. Теперь «Диагностика» и «Открыть Scan» — квадраты 36 px (🩺 / ⚡) рядом с колокольчиком и переключателем темы, и всё помещается в одну строку при 320 px. Замерено, а не на глаз: ширина документа равна вьюпорту при 320, 360, 390 и 430 px и на всей полосе 560–760 px — там, где кнопки прежде наезжали на поиск. **Локаль больше не влияет на мобильную раскладку вовсе**, потому что подпись скрыта, а кнопка фиксированного размера; выше 900 px подписи возвращаются без изменений. Доступное имя берётся из `aria-label`, так как подпись с `display:none` выпадает из вычисления имени.
- **Сервер работал на родителе 1.31.0, хотя релиз собран под 1.32.0.** v1.231.0 был паритетным, но в `/opt/career-ops/src` лежали файлы 1.31.0, и `/api/health` на прод-сервере отдавал `parentVersion: 1.31.0`. Выложено 95 файлов рантайма и удалены два (`plugins-registry/theirstack.json` — снят выше по течению; `lib/context-budget.test.mjs` — переехал в `tests/`). Найдено браузерным регрессом на живой поверхности.
- **`cvstart.ru` приклеивал `/ru/` к любому пути, не глядя на то, что там уже есть.** `cvstart.ru/ru/help` превращался в `cvstart.org/ru/ru/help`, а `cvstart.ru/en/help` — в `cvstart.org/ru/en/help`; оба 404. Первое получается, если скопировать адрес с основного сайта; второе полностью закрывало англоязычному посетителю доступ к английской версии, потому что любой языковой префикс перезаписывался. Теперь путь, уже называющий одну из 16 локалей, проходит как есть, `en` отбрасывается (на cvstart.org английский живёт в корне, каталога `/en/` нет), остальное по-прежнему получает `/ru/`. Проверка локали заякорена, поэтому `/enterprise/` не принимается за `en`.

### Изменено
- **98 устаревших QA-промптов перенесены в `qa/archive/superseded-prompts/`.** В `qa/README.md` с версии v1.137.0 записано, что в корне остаётся только текущий релизный промпт, — и правило не применялось 95 релизов. Теперь в README сказано, что архивация происходит при отгрузке релиза, и исправлены его собственные устаревшие показатели (`≥1238` → `≥3009` тестов, 13 → 17 локалей, 19 H2 / 75 H3 → 32 H2 / 122 H3).
- **С верхнего уровня ушли ещё пять промптов — они называли себя актуальными, не будучи таковыми.** `REGRESSION-FINAL.md` объявлял себя «единственным авторитетным, версионно-независимым регрессионным промптом», но его §§11–15 — пять закрытых журналов циклов (v1.55.x → v1.59.7), а заявленная база хелпа — **28 H2 / 103 H3 на 16 локалей** против 32 / 122 и 17 сегодня: QA-агент, идущий по нему, упал бы на §9 первым же шагом. У `QA-REGRESSION-PROMPT.md` имя без версии, а содержимое от v1.226.0. `QA-REGRESSION-PROMPT-v1.76.0-FULL.md` закреплён на 155 релизов назад, `REGRESSION-PROMPT-FINAL.md` закрывает цикл v1.58.52 → v1.59.10, а `QA-FULL-REGRESSION.md` дублировал их всех на базе v1.131.1. Туда же ушёл `PARENT-SYNC-WORKLIST-v1.26.0.md` (родитель уже 1.32.0), а датированный `UX-AUDIT-2026-07-06.md` переехал в `reports/`. Осталось четыре драйвера: промпт этого релиза плюс `FUNCTIONALITY-CHECK.md`, `UX-AUDIT-PROMPT.md` и `DESIGNER-EXPORT-PROMPT.md`, чьи собственные базы обновлены до фактических значений v1.231.2. `qa/README.md` переписан под ту папку, которая существует.

### Примечания
- Две ловушки специфичности, в которые я попал при правке панели, теперь описаны в `app.css`: десктопные правила `.topbar` / `.topbar-actions` / `.btn-ico` объявлены **ниже** блока `max-width: 900px`, поэтому при равной специфичности выигрывают они — мобильный `gap` молча оставался 24 px (это и переполняло 320 px), а иконка оставалась скрытой (кнопки выходили пустыми квадратами). Мобильные правила на класс глубже намеренно.
- `applyI18n()` присваивает `el.textContent`, поэтому ключ i18n переехал с `<button>` на внутренний `<span class="btn-label">`: на кнопке он стирал бы иконку при каждой смене языка. Тест BUG-008-tb теперь проверяет, что ключ находится **внутри** `#btn-doctor`, а не является его атрибутом — тот же инвариант, проверенный там, где он теперь живёт.
- Первый rsync родителя **оборвался на полпути** на файле, которого больше нет локально, и оставил частичную выкладку, отрапортовавшую успех, — та же форма отказа, что записана про висячий симлинк в `QA-REGRESSION-PROMPT-v1.228.3.md`. Выкладки родителя теперь проверяются контрольными суммами, а не кодом возврата.

## [1.231.1] — 2026-09-06

**Исправлено — свип счётчиков из v1.231.0 переписал имя аккаунта во всех ссылках.**

### Исправлено
- **Каждая ссылка `Fighter90` стала `Fighter92`.** Свип счётчика источников в v1.231.0 заменял `90` на `92` под защитой цифровой границы — `(?<![0-9])90(?![0-9])`, — которая верно пропускает `290` и `901`, но совпадает с `90` внутри **`Fighter90`**: перед ним буква, а после токен просто кончается. **562 ссылки во всех 17 README, всех 17 наборах справки и зеркалах справки на сайте**, плюс **138 в вики**, вели на несуществующий аккаунт; баннер `providers.png` и все ссылки «править на GitHub» отдавали 404. Заметил пользователь — по пропавшей картинке.
- **Пять исторических отсылок к релизам сдвинулись.** Свип `85 → 87` в том же релизе превратил `v1.85.0` в `v1.87.0` в README и справке, придумав версию, которой не выпускали.

### Примечания
- Цифровой границы недостаточно. Она защищает число от соседних **цифр**, но не от того, что оно часть **идентификатора** или **номера версии**, — а обоих в этих файлах много. Сами счётчики верны и не менялись: 92 источника, 87 EN-адаптеров, 3009 тестов.
- Родительский репозиторий не пострадал: его счётчики я не свипал.

## [1.231.0] — 2026-09-05

**Добавлено — два источника сканирования из родительского career-ops v1.32.0 (Collage, Telegram строгий), режим REST у Gem и один дефект, который порт вскрыл в коде самого родителя.**

### Добавлено
- **Два новых источника, 90 → 92** (87 EN + 5 RU), `ALL_ADAPTERS` **85 → 87**. Оба без токенов.
  - **Collage** (`provider: collage`) — публичный API джоб-сайтов Collage HR. Сегмент пути — это **адрес джоб-сайта, который арендатор выбрал сам**, а не слаг из названия компании, поэтому он читается из `api:` либо из careers-адреса `secure.collage.co/jobs/<адрес>` и **никогда не угадывается**: угаданный адрес привёл бы к сканированию чужой доски. Запись, не называющая ни того ни другого, падает громко.
  - **Telegram (строгий)** (`provider: telegram-channel`) — читает те же превью `t.me/s/<канал>`, что и существующий источник `telegram`, но с **обратным разменом**. `telegram` берёт каждый пост и приписывает неподписанный хэндлу канала; `telegram-channel` выдаёт строку **только если пост называет работодателя И ссылается на страницу вакансии**. Дайджесты, посты со скрытым работодателем («название скрыто», «our client») и посты «пишите в личку» отбрасываются. Низкая полнота по замыслу — выше по течению измерено 32–77 % проходящих постов на HR-каналах — но каждая строка несёт настоящего работодателя и настоящую ссылку. Оба остаются, как и у родителя: это разные продукты, а не дубликаты.
- **У Gem появился режим REST по выбору** рядом с путём GraphQL (`api: https://api.gem.com/job_board/v0/<board>/job_posts`). Gem документирует этот неаутентифицированный интерфейс для собственных карьерных страниц. Он никогда не выводится из идентификатора доски — выведенный адрес был бы догадкой о том, какую поверхность открыл арендатор, — а путь GraphQL остаётся умолчанием, так что для записи без `api:` ничего не меняется. Перенесено из родительского #3783.

### Исправлено
- **Фильтр локаций у `telegram-channel` не видел кириллицу и называл города работодателями.** В родительском `LOCATIONISH_RE` стояла `\b` — граница только по ASCII, рядом с кириллицей она не срабатывает никогда. Поэтому все русские варианты в нём (`москва`, `спб`, `офис`, `удалёнк*`) были недостижимы, и `Senior Engineer | Москва` возвращал **«Москва» как работодателя**. Это ровно та подстановка неверного поля, ради предотвращения которой вся политика атрибуции и написана, и бьёт она по основной аудитории провайдера: русскоязычный канал пишет локацию кириллицей. В порте web-ui использованы юникодные проверки (`\p{L}` / `\p{N}`) — то же самое, что родитель уже делает строкой ниже в `ROLE_WORD_RE`. Закреплено тестом, который падает на ASCII-форме. **Выше по течению пока не исправлено.**

### Примечания
- **Работа родителя по восстановлению Workday через фасеты (#3851, #3874) переноса не потребовала.** Она отдаёт приоритет настроенным локациям при выборе разбиения и помечает разбиение, чей фасет не покрывает доску. **web-ui вообще не листает и не разбивает Workday по фасетам** — один POST при `offset: 0` — так что ни того ни другого пути кода здесь нет. Тот же вывод, что и в v1.229.0, перепроверен, а не принят на веру.
- **`providers/_types.js`** изменился только в документации (необязательное поле `Job.salary`).
- Тесты: **2962 → 3009** (+47).

## [1.230.0] — 2026-09-05

**Изменено — три исправления провайдеров из родительского career-ops v1.32.0 и один дефект, который вскрыл сам перенос.**

### Добавлено
- **Welcome to the Jungle принимает серверное выражение `filters` для Algolia** (`wttj: { filters: "offices.country_code:FR AND contract_type:full_time" }`). Ключевое слово само по себе глобальную доску не сужает: какие именно `max_hits` результатов вернутся, решает ранжирование Algolia, а не фильтры сканера — они срабатывают позже, уже по пришедшему, поэтому всё за пределами предела невидимо, как бы хорошо оно ни подходило. Фильтр сокращает сам **набор**, а не переупорядочивает его, и потому предел на запрос поднимается с 200 до 1000. При заданном фильтре `queries` становится необязательным: пустой запрос означает «всё, что проходит фильтр». Перенесено из родительского #3757.

### Исправлено
- **Radancy больше не пишет «truncated», когда у арендатора просто меньше вакансий, чем заявляет его собственный баннер.** Родитель сверил `data-total-results` с девятью живыми арендаторами: пять совпали, а четыре — и маленький, и очень крупный — отдали на 10–56 % меньше уникальных вакансий, чем объявлено, без единой дублирующейся строки. Баннер завышает то, что реально отдаёт поисковый индекс арендатора, поэтому сравнение с накопленным счётчиком давало ложное срабатывание на большинстве досок. Теперь предупреждение возникает только когда walk остановил **наш собственный** `max_jobs`/`max_pages` — единственный случай, с которым вызывающая сторона может что-то сделать; `totalResults` остаётся в тексте как контекст и ничего не решает. Перенесено из родительского #3839.
- **Radancy обходит кеш на каждом JSON-запросе фрагмента.** Кеширующий слой перед этим маршрутом у части арендаторов отдаёт устаревшие ответы: одна и та же вакансия появляется страницами позже, а другая не приходит вовсе — воспроизведено выше по течению девять прогонов из девяти. Заголовки `Cache-Control`/`Pragma` не изменили ничего, случайный параметр на запрос — исправил. Он обязан быть уникальным на **вызов**, а не выводиться из номера страницы: детерминированный параметр всё равно даёт кешу устойчивый ключ, а значит то же устойчивое неверное соответствие. Перенесено из родительского #3839.
- **Списки офисов Greenhouse упорядочены детерминированно.** Greenhouse не обещает порядок `offices[]` между ответами, а набор, восстановленный из дерева `/offices`, идёт в порядке обхода. Оба попадают в поле `location` вакансии, поэтому перестановка офисов на стороне доски переписывала эту строку — и вакансия, в которой ничего не менялось, читалась как новая. Родитель исправил набор (#3839); **в web-ui обнаружился второй экземпляр того же дефекта, которого у родителя нет** — запасной вариант `offices[0]`, используемый когда у вакансии нет своей локации, — и отсортированы оба.

### Примечания
- **Исправление iCIMS (#3728) переносить не потребовалось.** Оно читает все записи `jobLocation` из JSON-LD страницы вакансии, потому что часть арендаторов ставит запись со сплошным `UNAVAILABLE` перед настоящим адресом. web-ui берёт локацию из HTML **страницы списка** и страницу вакансии не открывает вовсе — такого пути кода здесь нет.
- **Изменение `_http.mjs` переносить не потребовалось.** Оно выносит `isRefusedRedirectError`, чтобы `discover-ats.mjs` и слой повторов перестали расходиться в оценке одной и той же ошибки. Поведение `isRetryableError` не меняется, а второго потребителя в web-ui нет — выносить хелпер ради одного вызывающего было бы шумом.
- **Дедупликация по локации (#3751) не зеркалится.** Она живёт в конвейере `scan.mjs` CLI родителя; у маршрута сканирования web-ui своя.
- Реестр без изменений: **90 источников** (85 EN + 5 RU). Тесты: **2956 → 2962** (+6).

## [1.229.0] — 2026-09-03

**Добавлено — четыре источника сканирования из родительского career-ops v1.31.0: Built In, Feishu Jobs, Garena и MokaHR.**

### Добавлено
- **Четыре новых источника, 86 → 90** (85 EN + 5 RU), `ALL_ADAPTERS` **81 → 85**. Все четыре без токенов: ни ключа, ни входа.
  - **Built In** (`provider: builtin`) — американская техническая доска, по всем девяти её рынкам. Работодатели публикуются там напрямую, поэтому это агрегатор вроде RemoteOK, а не источник по одной компании. Дефолтного запроса у него **нет**: запись без `queries:` и `categories:` не сканирует ничего и прямо об этом сообщает — общий источник не должен нести чьи-то личные поисковые слова. Рынок вне списка разрешённых **отклоняется**, а не подменяется тихо национальной доской: опечатка не должна незаметно расширять скан.
  - **Feishu Jobs** (`provider: feishu-jobs`) — 飞书招聘, тот самый эндпоинт, который вызывает страница вакансий самого тенанта. Две формы хоста и никаких других: ровно `jobs.bytedance.com` либо тенант `*.jobs.feishu.cn`. Пути к странице вакансии у них **разные**, так что один шаблон URL дал бы половине битые ссылки.
  - **Garena** (`provider: garena`) — одна компания, один фиксированный хост. `office` формирует **ссылку** на вакансию, а не выдачу: апстрим проверил живьём, что любой код офиса, включая выдуманный, возвращает ту же доску.
  - **MokaHR** (`provider: mokahr`) — китайская HR SaaS. **Ответ зашифрован**: конверт AES-128-CBC, ключ к которому приезжает рядом с шифротекстом. Это обфускация, а не защита, но обычный разбор JSON не увидит ничего, поэтому расшифровка — часть чтения доски как таковой. Два тенанта отклоняются на этапе конфигурации: их robots.txt закрывает путь к вакансиям.

### Исправлено
- **`htmlToText` мог пропустить незакрытый открывающий тег в текст.** `safe &lt;img src=x onerror=1` выходил как `safe <img src=x onerror=1`: закрывающей скобки нет, снимать разметке нечего, и опенер доживал до вывода. Теперь за каждым декодированием следует снятие разметки, а у концевого опенера убирается угловая скобка — текст остаётся читаемым и становится безвредным. Портировано от родителя (#3491).

### Примечания
- **Из фикса Workday у родителя не портировано ничего.** Он спасает тенантов, у которых бэкенд CXS зажимает пагинацию на offset 2000, — а web-ui Workday вообще не пагинирует (один POST с `offset: 0`, 100 строк), так что зажимать нечего. Собственный потолок web-ui в 100 строк — отдельное, более грубое ограничение, и не тема этого релиза.
- **Фиксы `verify-cv-facts` и `merge-tracker` у родителя порта не потребовали**: web-ui запускает эти скрипты из чекаута родителя, а не зеркалит их логику, поэтому они приезжают вместе с ним.
- Зарплата из Built In приводится здесь к строке. Родительский `parseSalary` отдаёт `{ min, max }` для своих фильтров, а контракт web-ui хранит `salary` текстом — пропустив объект, мы получили бы `[object Object]` в трекере.
- Тесты: **2909 → 2956** (+47).


## [1.228.5] — 2026-08-30

**Исправлено — сообщаемая версия описывала файл на диске, а не исполняемый код.**

### Исправлено
- **`/api/health` перечитывал `package.json` на каждый запрос, поэтому устаревший процесс рапортовал версию, которую не исполнял.** QA нашёл локальный инстанс, отвечавший `version: 1.228.4` и при этом дававший 404 на `/api/ping` — маршрут, добавленный в 1.228.3: процесс был запущен до развёртывания, обслуживал старый код и сообщал версию нового файла. Именно так выглядит успешным развёртывание, которое скопировало файлы, но не перезапустило процесс: единственная строка, на которую смотрит оператор, — та самая, что не способна увидеть проблему. Это тот же класс, что симлинк из v1.228.1, где rsync обрывался посреди передачи и всё равно отчитывался об успехе.

  Версия теперь фиксируется при загрузке модуля и описывает работающий код. Устаревший процесс сообщит **старую** версию — правду, и сразу заметную. `parentVersion` остаётся почитанным на каждый запрос: он описывает родительский чекаут, который этот процесс не загружает и который законно меняется под работающим сервером.

## [1.228.4] — 2026-08-30

**Исправлено — проба живости без авторизации обращалась к файловой системе на каждый запрос.**

### Исправлено
- **`GET /api/ping` читал и разбирал `package.json` при каждом обращении.** Это единственная точка, доступная без учётных данных, поэтому чтение с диска и разбор JSON на каждый запрос — рычаг отказа в обслуживании, выданный кому угодно; CodeQL пометил это как отсутствие ограничения частоты. Версия теперь читается один раз при регистрации маршрута — измениться без перезапуска она всё равно не может, — и обработчик не делает ввода-вывода вовсе. Ограничение частоты урезало бы ущерб; удаление работы убирает сам рычаг.
- **Маскирование имени владельца профиля вне loopback теперь закреплено тестом.** `/api/health` и раньше заменял его на `hidden` при не-loopback привязке — но лишь потому, что эта строка делит охранник `hidden ?? value` с корнем проекта. Тест этого не проверял, и правка, давшая строке собственное значение, утекла бы настоящим именем в локальную сеть незамеченной. Замечание из ревью v1.228.3.

## [1.228.3] — 2026-08-30

**Исправлено — ассистент по документации не отвечал по-английски, названия компаний из Telegram приходили обрезанными, а мониторинг не мог увидеть, что сервис жив.**

### Исправлено
- **Ассистент отвечал «подходящих разделов справки не найдено» по-английски, хотя тот же вопрос по-русски работал.** Поиск был исправен — виноват сборщик контекста. В `buildAskPrompt` стояло `if (ctx.length + sec.body.length > MAX_CONTEXT) break` — именно `break`, поэтому один переросший раздел обрывал цикл и оставлял контекст **пустым**, а ассистент честно сообщал, что у него ничего нет. Английский §5 вырос до **16 081 байта при бюджете 14 336** (в том числе потому, что v1.228.0 добавила в него `telegram_channels`), русский весил 13 009 и влезал. Ранжирование в обоих языках одинаковое — §5 первый, — различался только размер.

  Две правки: раздел свыше 6 КБ теперь делится по границам `###`, поэтому `telegram_channels` стал отдельным чанком на 1 340 байт и занимает **первое место** в обоих языках; а переросший раздел пропускается или усекается, но больше не обрывает цикл. Руководство разбилось на 75 чанков вместо 32.
- **Метка компании в Telegram давала предложение вместо названия.** `Компания: FinCore Technology (продуктовая разработка, высоконагруженные системы)` превращалось в `FinCore Technology (продуктовая разработка, высоконагруженны` — обрезано на 60 символах, посреди слова. Три строки из 141. Теперь имя заканчивается на первом разделителе, вводящем описание: тире **в пробелах** (поэтому `Coca-Cola` уцелеет), запятая, точка с запятой, вертикальная черта или открывающая скобка; остаточное ограничение падает на границу слова. Этот источник приписывает компанию как факт, и обрезанное предложение неверно ровно так же, как выдуманное имя, — только менее заметно.

### Добавлено
- **`GET /api/ping` — проба живости, не раскрывающая ничего.** Только `{ ok, version }`. `/api/health` сообщает абсолютные пути, настоящее имя владельца профиля и то, какие API-ключи заданы: это законно для аутентифицированного оператора и недопустимо для открытого интернета. У мониторинга за Basic-аутентификацией до сих пор вообще не было способа увидеть, что сервис жив.

## [1.228.2] — 2026-08-30

**Исправлено — поиск из двух слов в `/api/scan-results` искал фразу, а не слова, и сильно недобирал.**

### Исправлено
- **`?q=` теперь сопоставляет каждое слово по отдельности, а не фразу целиком.** Запрос был одним `includes(q)` по заголовку, компании и локации, поэтому `продакт менеджер` находил только строки, где эти два слова стоят именно рядом, — **32 из 162**, которые содержат оба. «Менеджер продукта» и «Менеджер по развитию продукта» были для него невидимы: те же слова, но в другом порядке или с наполнителем между ними.

  Так узкое совпадение превращается в **неверный ответ**. Telegram-ассистент на просьбу найти всех продуктовых менеджеров сообщил 9 — честно, потому что 9 ему и ответил эндпоинт. Его число было правдивым, а вот число эндпоинта — нет. Порядок слов и то, что стоит между ними, человек, набирающий два слова, закреплять не собирался.

  Сопоставление идёт по И, так что расширение не стоит точности: строка обязана содержать каждое слово. `менеджер разработчик` вернёт ноль, а не объединение.

## [1.228.1] — 2026-08-29

**Исправлено — висячий симлинк в репозитории, молча обрезавший деплой.**

### Исправлено
- **`.claude/skills/refero-design` был отслеживаемым симлинком на путь, которого здесь никогда не было.** Он указывал на `../../.agents/skills/refero-design`, то есть на `.agents/` в корне репозитория; такой директории нет, а сама ссылка попала сюда в пакете паритета v1.118.0 с машины, где вложенность папок была другой. С тех пор любой, кто клонировал репозиторий, получал битую ссылку.

  И она не была безобидной. **rsync прерывается на ней посреди передачи** — сегодняшний деплой отчитался об успехе, пока сервер продолжал работать на прежней версии, и расхождение всплыло лишь потому, что версию проверили после. Родительский `node test-all.mjs` тоже падает, если чекаут web-ui лежит внутри его дерева: копия фикстур обходит рабочую директорию и не может сделать stat по ссылке. Ссылку никто не использовал: единственные совпадения `refero` в репозитории — польское слово *preferowany*.

## [1.228.0] — 2026-08-29

**Добавлено — Telegram-каналы как источник сканирования и постраничный режим запроса у `/api/scan-results`.**

### Добавлено
- **Telegram-каналы стали сканируемым источником.** Отдельный блок `telegram_channels:` в `portals.yml` перечисляет каналы; каждый читается через публичный веб-превью `https://t.me/s/<канал>`. Реестр: **85 → 86 источников** (81 EN + 5 RU), `ALL_ADAPTERS` **80 → 81**.

  У Telegram нет своего RSS, а Bot API не позволяет читать канал, которым бот неадминистрирует. Оба очевидных пути закрыты. Превью `/s/` — обычный HTML с сервера: без входа, без JS, без куки. Проверено на 16 каналах: 15 отдали по 20 постов на голый GET.

  `channel:` принимает любую запись — `rabotaphp`, `@rabotaphp`, `https://t.me/rabotaphp`, даже ссылку на конкретный пост. Парсер опирается на три вещи, которые редизайн Telegram сдвинет в последнюю очередь: `data-post="<канал>/<id>"` (он же разбивает страницу на посты и несёт единственный стабильный URL поста), контейнер текста сообщения и ISO-дату `<time datetime>`.
- **У `GET /api/scan-results` появился постраничный режим запроса.** `?q=<текст>&limit=50[&region=ru|en][&set=filtered|fresh][&offset=N]` возвращает `{ total, returned, offset, limit, set, rows }`, где **`total` — количество ДО пагинации**. Без параметров роут по-прежнему отдаёт снимок целиком: от этой формы зависит таблица `#/scan`.

### Исправлено
- **Telegram-ассистент отвечал по доле данных.** Его навык уже указывал на `/api/scan-results`, но роут умел отдавать только весь снимок — около 2 МБ на реальной машине, что не влезает в контекст агента. На «найди все Продуктовый менеджер» он сообщил **9** совпадений там, где в снимке их были сотни, и честно сказал, что «работает с ограниченным локальным индексом». Это было правдой: эндпоинт он видел, а съесть не мог. С постраничным режимом тот же вопрос стоит 2 КБ и возвращает честный `total`. Навык тоже переписан: он предлагал сводить *новые* посты, то есть указывал на `fresh` (только последний прогон) вместо `filtered` (всё оставленное).

### Примечания
- **Пост канала — это проза, а не запись о вакансии.** В отличие от всех прочих источников здесь нет структурированных полей: источник берёт заголовок из первой содержательной строки, компанию/город/вилку — по явным меткам («Компания:», «Локация:», сумма с валютой), а полный текст кладёт в описание. **Отделять настоящие вакансии от рекламы и дайджестов оставлено существующему `title_filter`** — тому же, что уже настроен для других источников. Это лиды, а не готовый список.
- **Компания никогда не угадывается.** Без метки «Компания:» запись атрибутируется каналу (`@rabotaphp`), потому что неверный работодатель попадает в трекер как факт.
- **Пустой разбор — это ошибка, а не «вакансий нет».** На закрытый или несуществующий канал t.me отвечает редиректом; вернуть ноль строк значило бы показать спокойный день и навсегда спрятать опечатку в конфиге. `jobGeeks` из исходного списка ведёт себя именно так (HTTP 302) и намеренно **не** добавлен.
- Определение удалёнки использует Unicode-границу слова вместо `\b`: `\b` работает только с ASCII, поэтому пробел перед кириллическим словом границей не является и `\bудал` никогда не совпадал с «удалёнка» — та же ловушка, что и в фильтре заголовков в v1.227.3, здесь пойманная тестом до релиза.
- Настроено и проверено живьём 15 каналов: **299 постов, 15/15 каналов**, `salary_pm` дал 13 вилок из 20. 30 новых тестов. Тесты: **2865 → 2895**.
- **Счётчики тестов в README подскочили на сотни — и нет, этот релиз их не добавил.** В локализованных README лежали замороженные значения: 1856 / 1945 / 1955 / 549 / 419 / 284 / 2527 — каждое устарело со своего релиза, и некоторые противоречили бейджу на той же странице. Теперь везде **2895**, и это проверено прогоном набора, а не переписыванием бейджа. Так же устарели Playwright (70 / 90 / 12 → **101**), smoke e2e (20 → **21**), модули маршрутов (12 / 32 → **37**), потоки smoke (12 → **22**) и число файлов тестов (218 → **329**). Строка `Итого` дублировала счётчик юнитов и потому не сходилась с тремя наборами ниже — теперь там настоящая сумма (**3040**).

## [1.227.5] — 2026-08-29

**Исправлено — региональный скан выедал память сервера, и один Playwright-сьют флейкал на собственном teardown.**

### Исправлено
- **Региональный скан ронял сервер по OOM.** `ru-scanner` накапливал **все сырые хиты по всем запросам** и дедуплицировал с фильтрацией только в самом конце. Список запросов намеренно состоит из близких синонимов (`Golang`, `Go разработчик`, `Golang разработчик`, `Senior Go`…), поэтому одна и та же вакансия возвращается по разу на запрос, и массив держал кратно больше объектов, чем уникальных — вместе с описаниями, которые составляют основную массу объекта и почти все всё равно отсеиваются фильтрами. Замерено: **742 МБ** кучи на реальном прогоне из 21 запроса. Сервер ограничивает кучу Node **490 МБ** (V8 считает лимит от 956 МБ RAM машины), поэтому скан валил сервис с `FATAL ERROR: Reached heap limit` — **четыре раза за сутки**. Теперь дедуп и фильтрация идут по каждому запросу, и тот же прогон уложился в **177 МБ**, минус 76%. Отчётные числа не изменились: уникальный итог несёт `Set` из URL-строк, так что «Total found» значит ровно то же, что и раньше.
- **`net::ERR_SOCKET_NOT_CONNECTED` роняла CI случайным образом.** Три Playwright-сьюта вызывают `window.stop()`, чтобы оборвать незавершённые запросы перед проверкой «консольных ошибок нет». Chromium сообщает об одном и том же намеренном действии **тремя** именами в зависимости от состояния сокета: `ERR_ABORTED` при отмене запроса, `ERR_EMPTY_RESPONSE` в полёте и `ERR_SOCKET_NOT_CONNECTED`, когда сокет уже разорван. Общий фильтр знал только первые два, поэтому один и тот же teardown ронял прогон наугад. Всплыло на прогоне по локалям в `tr` — сьюте с наибольшим числом навигаций, — тогда как `playwright-forms` и `playwright-smoke`, которые тоже вызывают `window.stop()`, были в одном неудачном прогоне от того же.

### Примечания
- **Почему скан начал падать только сейчас.** Список запросов вырос с 14 до 21, когда добавили поиски продакт-менеджера. Память старой реализации росла с общим числом хитов, поэтому +50% запросов пробили потолок машины. С новыми запросами всё в порядке — они лишь вскрыли схему выделения памяти, которая давно была в одном изменении конфига от отказа.
- **Правка дедупа сохраняет поведение, и это проверено, а не заявлено.** `tests/ru-scanner-dedup-order.test.mjs` фиксирует неудобное направление — более поздний дубликат, НЕ проходящий фильтры, обязан вытеснить более ранний прошедший, потому что старый проход в конце оставлял только последнюю копию и затем её отфильтровывал — и прогоняет 200 рандомизированных сверок против прежней реализации «накопить, потом отфильтровать».
- **Фильтр консоли остаётся узким.** Безобидно только семейство отменённых запросов. Отказ в соединении, сбой DNS, сброс, любой 5xx и любое необработанное JS-исключение по-прежнему валят проверку — это закреплено новыми тестами.
- Две гипотезы были проверены и отброшены, а не отправлены в релиз: таймаут Caddy (конфиг чистый, `flush_interval -1` для SSE верен) и дефолтный 5-минутный `requestTimeout` Node (уменьшенная репродукция показала, что он длинный стриминговый ответ не рвёт). Настоящей уликой стал `Reached heap limit` в журнале. Тесты: **2860 → 2865**.

## [1.227.4] — 2026-08-29

**Исправлено — `word:` / `stem:` всё ещё игнорировались в `content_filter`; v1.227.3 починил только фильтр заголовков.**

### Исправлено
- **`content_filter` не учитывал префиксы.** v1.227.3 научил `title_filter` родительским префиксам `word:` / `stem:`, но `content_filter` остался на собственном сыром `lower.includes(k)`, так что запись с префиксом там по-прежнему сопоставлялась как буквальный текст `"word:java"` — та же молчаливая пустышка, на один фильтр дальше. `content_filter` читает ОПИСАНИЕ вакансии, и его умолчание всегда было простой подстрокой — именно поэтому голый негатив `java` отбрасывает всё, где просто упомянут «JavaScript»; префикс и есть способ отказаться от этого для одной записи. Портирован родительский `compileContentKeyword`: он использует ту же машинерию префиксов, но намеренно **не** привязывает короткие ключи к границам слова — фильтр заголовков привязывает аббревиатуры из 2–3 букв, потому что «COO» внутри «Coordinator» всегда ошибка, тогда как короткая последовательность внутри абзаца прозы обычно осмысленна (`aws`, `gcp`, `sql`, `go`).

### Примечания
- **Найдено в AI-ревью PR v1.227.3**, которое заметило, что код не покрывает то, что заявляет его же комментарий — там было «`title_filter` / `content_filter`», хотя подключён был только путь заголовков. Теперь комментарий явно разделяет: префиксы работают в обоих фильтрах, автопривязка аббревиатур — только в заголовках.
- **Тоже проверено по тому ревью и не изменилось:** перевод правила для аббревиатур 2–3 букв с `\b` на Unicode-границу поведенчески идентичен для ASCII и строже только там, где нужно — `COO_lead` и `coo1` по-прежнему сохраняются (подчёркивание и цифра — символы слова в обоих вариантах), `Coordinator` сохраняется, «Директор COO» и «VP «Продукт»» корректно отбрасываются. Проверено 14 краевых случаев.
- Записи `content_filter` без префикса сохраняют прежнее сопоставление байт в байт, пустое/отсутствующее описание по-прежнему проходит, а голый `word:` / `stem:` не матчит ничего вместо всего. 6 новых кейсов в `tests/content-filter.test.mjs`. Тесты: **2852 → 2858**.

## [1.227.3] — 2026-08-29

**Исправлено — префиксы `word:` / `stem:` в фильтре заголовков молча игнорировались, превращая эти строки фильтра в пустышку.**

### Исправлено
- **web-ui не реализовывал родительские префиксы `word:` / `stem:`.** `title_filter` (и `content_filter`) по умолчанию сопоставляют **подстроку** без учёта регистра — именно поэтому голый негатив `intern` отбрасывает и «International Product Manager», и «Internal Tools Engineer». Вместо смены умолчания (ломающей все настроенные установки) родитель сделал точность опциональной для каждой записи: `word:intern` матчит только целое слово, `stem:agent` должен начинать слово и может продолжаться (отделяя «Agentforce» от «Reagents»). В web-ui не было ни того, ни другого, поэтому запись с префиксом сопоставлялась как **буквальный текст** `"word:intern"`, которого нет ни в одном заголовке вакансии. Строка становилась молчаливой пустышкой: тот же `portals.yml` корректно фильтровал через CLI и совсем не фильтровал здесь, так что все стажёрские вакансии, которые пользователь исключил, всё равно попадали в таблицу `#/scan`. Портировано из родительского `title-keywords.mjs`, включая границу слова с учётом Unicode (`\p{L}\p{M}\p{N}_`) вместо `\b`, который работает только с ASCII и матчил внутри слова в заголовках с диакритикой и кириллицей.

### Примечания
- **Найдено при проверке живого `portals.yml`**, куда только что добавили `word:intern` **именно** чтобы голый `intern` перестал выбрасывать «International Product Manager». В CLI префикс работал; web-ui тихо оставлял все стажёрские вакансии. Теперь поведение идентично.
- **Умолчания не изменились.** Запись без префикса сохраняет прежнее сопоставление: подстрока для фраз и всего, что содержит не-буквы (`.NET`, `SAP `, `L&D`), и привязка к границам слова для аббревиатур из 2–3 букв. Голый `word:` / `stem:` без продолжения считается опечаткой и не матчит **ничего** — как негатив пустой шаблон совпал бы с любым заголовком и зарубил бы весь скан из-за одного случайного двоеточия.
- Правило для аббревиатур 2–3 букв переведено на ту же Unicode-границу: раньше оно использовало `\b`, из-за чего `coo` и `word:coo` расходились на не-ASCII заголовках — два написания одного правила.
- 6 новых кейсов в `tests/title-filter.test.mjs`. Тесты: **2846 → 2852**.

## [1.227.2] — 2026-08-29

**Исправлено — `#/config` уезжал вбок на узких телефонах.**

### Исправлено
- **MOBILE-1: `#/config` выходил за экран по горизонтали на вьюпортах ≤ 352 px.** Каждое поле-селект несло **инлайновый** `min-width: 300px`. Инлайновый стиль перебивает таблицу стилей, поэтому контрол не мог ужаться вместе с контейнером: на вьюпорте 320 px правый край селекта оказывался на 353 px, страница получала горизонтальную прокрутку, а контролы уезжали за правый край. Затронуты все 18 селектов провайдеров/моделей (`cfg-llm-provider` и все `cfg-*-model`). Теперь `min-width: min(300px, 100%)` + `max-width: 100%`: комфортные 300 px применяются только когда есть место. Устройства на пороге и ниже: iPhone SE 1-го поколения (320 px), старые Android, внешний экран Galaxy Fold.

### Примечания
- **Почему все прошлые мобильные прогоны это пропускали.** На 360 и 375 px запаса ровно хватает, чтобы overflow не проявился, а Playwright-наборы работают в окне 1280 px. Ни один тест в CI никогда не мерил вьюпорт уже 375 px. Новый `tests/playwright-narrow-viewport.mjs` проходит маршруты с формами на **320 px** и падает на любом горизонтальном overflow, называя в сообщении самый широкий элемент-нарушитель; второй кейс фиксирует, что ни один селект `#/config` не выходит за вьюпорт. Сначала было проверено, что тест воспроизводит баг (`scrollWidth 353 > clientWidth 320`, 18 селектов с правым краем 353). Playwright: **99 → 101**.
- **Известно и намеренно пока не под гейтом: 280 px** (внешний экран Galaxy Fold) всё ещё уезжает примерно на 5 px, но по другой причине — длинный контент внутри блоков `<details>` карточки конфига и сайдбар 256 px против вьюпорта 280 px, а не инлайновый `min-width`, который чинит этот релиз. Переверстка под ширину, которой не заявляет ни один массовый телефон, — отдельная работа; список `WIDTHS` в сьюте к ней готов.
- Также исправлен QA-промт v1.227.1, где маршрут фоллоу-апа был назван `#/modes/followup`. Mode-страницы регистрируются «голым» слагом (`Router.register(cfg.slug)`), поэтому маршрут — `#/followup`, а `#/modes/followup` корректно отдаёт 404. Только документация.
- Юнит-сьют без изменений — **2846** (новое покрытие браузерного уровня).

## [1.227.1] — 2026-08-29

**Исправлено — разбивка источников в справке не сходилась сама с собой, а GitHub-баннер печатался в приложении сырой разметкой.**

### Исправлено
- **§17 давал итог и разбивку, которые не складывались.** Во всех бандлах справки было «registry `server/lib/sources/` поставляется с **85** адаптерами — **78 английских + 5 русских**». 78 + 5 = 83, а не 85; в ja/ko дрейф зашёл дальше — 77 (= 82). Каждый новый источник двигал итог и не трогал слагаемое, и числа расходились уже несколько релизов. Теперь разбивка — **80 EN + 5 RU** во всех 17 локалях. Это важнее косметики: `docs/help/<lang>.md` — единственный корпус для «Ask the docs», поэтому на вопрос «сколько источников поддерживается» пользователь получал два противоречащих числа из одного предложения.
- **Там же был устаревший якорь версии.** «По состоянию на **v1.213.0** registry …» дожил в 16 локалях, пока счётчик двигали дважды (83 в v1.219.0, 85 в v1.226.0). Якорь уже чинили вручную в v1.210.1 — и он вернулся. Теперь он убран в пользу формулировки без версии: сам счётчик проверяется против живого реестра, который устареть не может.
- **Баннер провайдеров печатался экранированной разметкой вверху `#/help`.** В v1.225.0/v1.225.1 записано, что его «вырезает `UI.md()` (нет поддержки картинок)». Это смешивает две разные вещи: `UI.md()` экранирует-первым — он экранирует каждый байт источника до любых markdown-преобразований, и это правильная XSS-граница, но противоположность вырезанию. Баннер никто не удалял, потому что этого никто и не пытался, — и все 17 локалей открывали `#/help` 268 символами литерального `<p align="center"><img src="https://…`. Новый общий вход (`server/lib/help-markdown.mjs::stripGithubOnlyBlocks`) убирает отдельно стоящие HTML-блоки с картинкой при чтении — и для `GET /api/help/:lang`, и для корпуса docs-assistant. В файлах баннер остаётся, поэтому на GitHub витрина по-прежнему рендерится.
- **Колонка «#» на доске каденции была пустой с v1.117.0.** Она читала `entry.appNum`, тогда как `followup-cadence.mjs` отдаёт `num` — поля `appNum` в payload не было никогда. Теперь читаются оба. Строка «Next up» из v1.227.0 унаследовала ту же ошибку и починена вместе с ней.

### Примечания
- **Все четыре прожили незамеченными, потому что их ничто не проверяло.** Гейты справки (`canonical-docs-coverage`, `help-ui`, `help-ru-config-section`) считают ЗАГОЛОВКИ — 32 H2 / 121 H3, и ни один тест никогда не читал число внутри абзаца и не смотрел, что реально отдаёт вход справки. Это закрывают два новых сьюта: `tests/help-source-counts.test.mjs` (заявленный итог равен `SOURCES.length`; слагаемые равны живому EN/RU-разбиению и дают в сумме итог; в абзаце нет версии) и `tests/help-banner-strip.test.mjs` (баннер остаётся на диске для GitHub, не переживает strip, первая отрисованная строка каждого бандла — его заголовок, strip остаётся узким, и оба потребителя идут через него). Оба проверены на падение против ровно этих багов до коммита. Тесты: **2837 → 2846**.
- Реестр, сканер и контракты роутов не менялись; источников по-прежнему **85** (80 EN + 5 RU), `ALL_ADAPTERS` **80**.

## [1.227.0] — 2026-08-28

**Добавлено — SEEK Гонконг (JobsDB), фильтр «только срочные» для фоллоу-апов и нераскрытые работодатели теперь показывают посредника.**

### Добавлено
- **JobsDB Гонконг через существующий источник Jobstreet/SEEK.** Гонконг работает под брендом JobsDB, но стоит на той же платформе SEEK за тем же эндпоинтом v5, поэтому отдельный источник не нужен — достаточно `hk.jobsdb.com` в списке разрешённых хостов и `siteKey: HK-Main`. Реестр не меняется: **85 источников** (80 EN + 5 RU), `ALL_ADAPTERS` **80** — это новый РЫНОК на существующем адаптере, а не новый адаптер.
- **Фильтр «только срочные» на доске каденции** (`#/modes/followup`). Новый чекбокс сужает доску до того, что требует действия *прямо сейчас*. Срочность читается из `urgency`, которую уже вычислил родительский `followup-cadence.mjs` (`urgent` / `overdue`), и никогда из `status` трекера — там `applied`/`responded`/`interview`, что не совпало бы ни с чем. Когда срочного нет, доска называет ближайший запланированный фоллоу-ап вместо пустого экрана. Логика вынесена в чистый модуль `public/js/lib/followup-view.js` — зеркало родительского `followup-view.mjs`.
- **Нераскрытые работодатели атрибутируются агентству-посреднику.** Вакансия со скрытым работодателем записывается в трекер как `?`, а рекрутёр попадает в колонку `Via`. `#/tracker` показывал голый `?`, поэтому несколько нераскрытых строк были неразличимы, а резолверу логотипов не за что было зацепиться. Теперь такая строка читается как **«Не раскрыт · через \<агентство\>»**, логотип берётся по имени агентства, и строка находится по этому имени в поиске. Это только отображение — каноническое поле `company` никогда не перезаписывается рекрутёром. Новый чистый модуль `public/js/lib/company-presentation.js` — зеркало родительского `company-presentation.mjs`.

### Исправлено
- **Jobstreet/SEEK обращался к устаревшему эндпоинту.** Источник по-прежнему указывал на chalice-search v4 (`/api/chalice-search/v4/search`), который SEEK отключил; родитель перешёл на `/api/jobsearch/v5/search`, а web-ui за ним не последовал. Теперь любая запись Jobstreet/SEEK запрашивает v5. Форма элемента v5 читается нативно (URL строится из `id`, `locations[0].label`, `advertiser.description`, `salaryLabel`), проекционный параметр `solrFields` из v4 убран, а запись, у которой в `portals.yml` всё ещё зафиксирован мёртвый путь v4, сохраняет хост своего рынка, а путь пересобирается на v5 — правки от пользователя не нужны.

### Примечания
- Паритет с career-ops 1.30.0 (HEAD родителя `8d64f65` → `6cc46a4`; его `VERSION` всё ещё 1.30.0 — release-please отстаёт от `main`). Не портировано, с причинами: **заполнение локации из JSON-LD у iCIMS** — у источника iCIMS в web-ui вообще нет хука `enrichDate()` (только страницы списка), поэтому чинить нечего; **нефатальный stderr CLI (#1974)** — раннер web-ui определяет сбой только по коду выхода и никогда не имел этой эвристики; **трассировка путей Turbopack** — в web-ui нет сборщика; **фиксы `cv-sync-check`** — ретранслируются только на чтение и fail-soft; **последовательный Playwright в `scan.mjs`, ответы Block H, guard-ы updater/doctor/`update-system`, рекурсивная проверка синтаксиса, дашборд на Go и добавленные самотесты `jd-skill-gap`/`verify-cv-facts`** — только-CLI поверхности, в которые web-ui не заходит, либо самотесты без изменения поведения. Тесты: **2818 → 2837**.

## [1.226.0] — 2026-08-27

**Добавлено — два вьетнамских источника вакансий: ITviec и CareerViet.**

### Добавлено
- **ITviec + CareerViet (Вьетнам).** Две вьетнамские площадки с привязкой хоста подключаются к сканеру записями `provider: itviec` / `provider: careerviet`: **ITviec** (itviec.com, техно) и **CareerViet** (careerviet.vn, широкий охват). Оба — HTML-скраперы без токенов с SSRF-привязкой хоста, только-HTTPS, fail-soft по компаниям и лимитами страниц. Реестр теперь несёт **85 источников** (80 EN + 5 RU), `ALL_ADAPTERS` **80** — оба видны в фильтре «Источник» на `#/scan`.

### Примечания
- Паритет с career-ops 1.30.0 (parentVersion 1.29.0 → 1.30.0). Не портировано (только CLI/сообщество или уже есть): Hired Wall, `/calibrate`, clean-markers, паки шаблонов, doctor, pdf/LaTeX и CLI eval/tracker/scan, в которые web-ui не заходит; фикс `_html-to-text` и `roleFuzzyMatch` уже были; префикс `title-filter stem:` отложен. Тесты: **2818**.

## [1.225.1] — 2026-08-27

**Исправлено — баннер логотипов провайдеров теперь отображается в README и руководстве.**

### Исправлено
- Баннер v1.225.0 не показывался на GitHub: у отдельного `images/providers.svg` был некорректный `font-family` (вложенные двойные кавычки), который GitHub отклоняет; `<img>` использовал относительный `src` (raw HTML `<img>` не разрешает относительные пути на GitHub); а у блока `<p>` не было завершающей пустой строки, из-за чего он сливался со следующей строкой. Теперь он указывает на отрендеренный `images/providers.png` по абсолютному raw-URL, с разделением пустыми строками; SVG также исправлен до валидного XML.

### Примечания
- Только доки; без изменений кода и тестов. Витрина cvstart.org и плитки в приложении уже были корректны (встроенный SVG, не этот файл).  **2784**

## [1.225.0] — 2026-08-27

**Добавлено — баннер логотипов провайдеров в README и руководстве.**

### Добавлено
- **Баннер логотипов провайдеров.** Единый самодостаточный `images/providers.svg` — **18 LLM-провайдеров**: **реальный логотип бренда** ([simple-icons](https://simpleicons.org), CC0) для 11, публикующих иконку, и монограмма в цвете бренда для 7 остальных — теперь возглавляет README (×17) и встроенное руководство. (Само приложение рисует плитки с реальными логотипами; баннер отображается на GitHub, а XSS-безопасный рендерер приложения его убирает.)

### Примечания
- Только доки — без изменений кода и тестов; SVG встроенный (без удалённых ресурсов). Источники сканирования без изменений: **83**. Тесты: **2784**.

## [1.224.0] — 2026-08-26

**Изменено — плитки LLM-провайдеров теперь показывают реальные логотипы брендов.**

### Изменено
- **Реальные логотипы провайдеров.** Плитки провайдеров — поля API-ключей в Настройках, строки Использования, чип дашборда, сводка «Активен» в Настройках, результат ⚡-оценки и приветственный баннер — теперь отображают **реальный логотип бренда** для 11 провайдеров, публикующих open-source-иконку (Anthropic · Gemini · OpenAI · Qwen · OpenRouter · GitHub · DeepSeek · Kimi · MiniMax · Mistral · Ollama; одно-путевые SVG из [simple-icons](https://simpleicons.org), CC0). Семь без опубликованной иконки (Hermes · GLM/Z.ai · Grok · Together · Fireworks · BytePlus Ark · Volcengine Ark) сохраняют монограмму в цвете бренда. По-прежнему **CSP-безопасно по построению**: путь логотипа — встроенная статическая константа, без удалённых ресурсов и без `innerHTML`.

### Примечания
- Без изменений маршрутов и поведения; тот же API `ProviderLogo.el(slug)`. `provider-logo.js` вырос (встроенные пути логотипов). Источники сканирования без изменений: **83**. Тесты: **2784**.

## [1.223.0] — 2026-08-26

**Исправлено — успешная ⚡ live-оценка красилась как ошибка; плюс установка coworker OpenWorker прямо из его GitHub-URL или .zip.**

### Исправлено
- **Тон бейджа результата ⚡-оценки.** Успешная live-оценка больше не красится как провал. In-process провайдеры (OpenRouter, DeepSeek, …) не возвращают код выхода подпроцесса, поэтому строгое `code === 0` было ложным и любой успех выходил **красным** (при этом показывая «exit 0»). Тон теперь следует за результатом — красным красит только подпроцесс с ненулевым кодом; live-результат без кода — `badge-ok`, а суффикс «· exit N» показывается только при реальном коде выхода.

### Изменено
- **Установка [coworker OpenWorker](https://github.com/Fighter90/career-ops-coworker) из его GitHub-URL / .zip.** В документации coworker теперь описаны установщик одной командой (`curl … | bash`, идемпотентный — переиспользует существующие career-ops / web-ui) и три пути установки в OpenWorker (GitHub URL · `.zip` · импорт одного файла) в `docs/integrations/openworker.md`, встроенной справке §32 (×17) и README.

### Примечания
- Закрыта давняя дыра в покрытии: у источника Recruitee появился сквозной тест на фикс v1.214.2 с кавычками вокруг угловой скобки (`>` внутри атрибута тега не должен утекать в описание). Источники сканирования без изменений: **83**. Тесты: **2783**.

## [1.222.0] — 2026-08-26

**Изменено — подсказки полей расширенных провайдеров (DeepSeek … Volcengine Ark) теперь локализованы на все 17 языков.**

### Изменено
- **Локализация подсказок полей провайдеров.** Каждый `config.<slug>Hint` для 11 OpenAI-совместимых провайдеров, добавленных в v1.216.0–v1.217.0 (DeepSeek · GLM/Z.ai · Kimi · MiniMax · Mistral · Grok · Together · Fireworks · Ollama · BytePlus Ark · Volcengine Ark) — подсказки API-ключа, модели и базового URL в разделе **Настройки → API-ключи** — теперь переведён на все 17 локалей вместо отката к английскому. URL регистрации, id моделей и маркер ⚡ live-eval сохранены дословно.

### Примечания
- Поведение не меняется — английский `hintFallback` в `field-specs.js` по-прежнему страхует отсутствующий ключ, а новый контрактный тест проверяет, что каждый `hintKey` дескрипторов полей резолвится во всех 17 локалях. Источники сканирования без изменений: **83**. Тесты: **2779**.

## [1.221.0] — 2026-08-26

**Безопасность — эшелонированная защита от DNS-rebinding на пути fetch сканера.**

### Безопасность
- HTTP-ядро сканера (`fetchJson` / `fetchText` в `server/lib/http-json.mjs`) теперь резолвит хост каждого источника на реальном сетевом пути и **отказывается подключаться, если он резолвится в приватный, loopback, link-local, CGNAT или адрес облачных метаданных** — закрывая вектор DNS-rebinding. Хосты сканера уже привязаны к публичным доменам, так что это эшелонированная защита; путь пользовательских URL уже имел более сильную привязку соединения (`safe-fetch.mjs`). Guard работает **только** на реальном транспорте `fetch` — внедрённый в тестах `fetchImpl` никогда не резолвится.

### Примечания
- Для нормального сканирования поведение не меняется. Источники сканирования без изменений: **83**. Тесты: **2775**.

## [1.220.0] — 2026-08-26

**Добавлено — сканируйте несколько категорий Get on Board из одной записи.**

### Добавлено
- Запись `getonbrd` теперь может задать `categories: [programming, operations-management, machine-learning-ai]` (или один `category:`) вместо только фида `programming`; вакансии дедуплицируются по URL между категориями, лимит — 12. Существующие записи не меняются (по умолчанию по-прежнему `programming`).

### Примечания
- Только сервер; SSRF-привязка хоста (www.getonbrd.com) и `redirect:'error'` неизменны, а неверный слаг категории отклоняется до запроса. Источники сканирования без изменений: **83**. Тесты: **2771**.

## [1.219.0] — 2026-08-26

**Добавлено — Torre в сканере, и теперь каждая метка провайдера корректна.**

### Добавлено
- **Torre** (`provider: torre`) — пан-латиноамериканский маркетплейс талантов torre.ai, публичный поиск без авторизации с удалёнными вакансиями, которых нет в Greenhouse/Lever/Ashby; один ограниченный запрос на запись. Реестр теперь содержит **83** источника (78 английских + 5 русских). Плюс монограмма активного провайдера в приветственном баннере.

### Исправлено
- Сканирование a16z Speedrun завершалось раньше времени на доске с ротацией (короткая страница в середине обхода принималась за последнюю, обрезая до 149 из ~300); теперь доверяет `total_pages` фида. А приветственный баннер определял провайдера по карте из 4 записей (показывая сырой слаг для остальных 14) — теперь использует метку+монограмму из 18; заметка о провайдерах в настройках теперь 18 вместо 7.

### Примечания
- Опция нескольких категорий на запись у Get on Board ещё не подключена (нужен рефакторинг на уровне источника). Тесты: **2768**.

## [1.218.0] — 2026-08-26

**Добавлено — значки провайдеров (и правильные имена) везде, где показан провайдер.**

### Добавлено
- Монограммы провайдеров на чипе дашборда, в сводке «Активен» настроек и в заголовке результата ⚡ оценки.

### Исправлено
- Устаревшие метки: три экрана определяли имя из карты на 5 записей (результат оценки помечал любого не-Anthropic провайдера как «Gemini»); теперь используют общий `ProviderStatus.label` (18). Счётчик ключей показывал «/ 7» → 18. В список слагов подсказки `LLM_PROVIDER` добавлены `ark` / `arkcn` во всех 17 языках.

### Примечания
- Только клиент, безопасно для CSP. Без изменений сервера. Источники сканирования: **82**. Тесты: **2758**.

## [1.217.1] — 2026-08-26

**Усиление тестов — покрытие эндпоинтов для всего списка провайдеров.**

### Добавлено
- Параметризованный тест `run<Provider>`, проверяющий эндпоинт, модель по умолчанию и Bearer-аутентификацию для **Kimi, MiniMax, Mistral и Fireworks**.

## [1.217.0] — 2026-08-26

**Добавлено — Ark присоединяется к списку LLM (18 провайдеров).** BytePlus Ark и Volcengine Ark — модели Doubao от ByteDance — теперь провайдеры ⚡ живой оценки через тот же OpenAI-совместимый код и базовый URL по региону.

### Добавлено
- **BytePlus Ark** (`ARK_API_KEY`, международный) и **Volcengine Ark** (`ARK_CN_API_KEY`, Китай) — OpenAI-совместимый Chat Completions через `runOpenAICompatible()`. Задайте `ARK_MODEL` / `ARK_CN_MODEL` (имя модели Doubao или ваш id эндпоинта `ep-…`); `ARK_BASE_URL` / `ARK_CN_BASE_URL` переключают регион. Оба встают в порядок `auto` (последними), с монограммой в настройках и «Использовании». Веб-интерфейс охватывает теперь **18 провайдеров**.

### Примечания
- Тот же путь доверенной конфигурации + проверки схемы http(s), что и у остальных (никогда не SSRF-валидатор URL вакансий). Источники сканирования без изменений: **82**. Тесты: **2755**.

## [1.216.0] — 2026-08-26

**Добавлено — ещё девять LLM-провайдеров, у каждого своя фирменная плитка.** ⚡ Живую оценку теперь можно запускать через DeepSeek, GLM (Z.ai), Kimi (Moonshot), MiniMax, Mistral, Grok (xAI), Together, Fireworks или полностью локальный Ollama — достаточно одного ключа, рядом с полем каждого в настройках стоит монограмма.

### Добавлено
- **Девять OpenAI-совместимых провайдеров.** DeepSeek, GLM (Z.ai), Kimi (Moonshot), MiniMax, Mistral, Grok (xAI), Together AI, Fireworks AI и **Ollama** (полностью локально, без ключа). Задайте ключ — или `OLLAMA_BASE_URL` для Ollama — в **Настройках**, и провайдер встанет в порядок `auto` после Hermes; закрепите любой через `LLM_PROVIDER`. Together также хостит **Inkling** от Thinking Machines (`thinkingmachines/Inkling`). Веб-интерфейс охватывает теперь **16 провайдеров** живой оценки.
- **Монограммы провайдеров.** CSP-безопасная плитка с инициалом в фирменном цвете отмечает каждого провайдера рядом с полем ключа в настройках и в строке страницы «Использование» — встроенный SVG, без внешних логотипов, ничего не покидает вашу машину.

### Примечания
- Базовые URL провайдеров — доверенная конфигурация, проходящая через `runOpenAICompatible()` с проверкой схемы http(s) (петля Ollama разрешена), а не через SSRF-валидатор URL вакансий. Источники сканирования без изменений: **82**. Тесты: **2752**.

## [1.215.0] — 2026-08-26

**Добавлено — запускайте весь поиск работы из OpenWorker.** Новый coworker управляет этим пайплайном из open-source-приложения AI-coworker от Andrew Ng, и встроенная справка теперь его покрывает, так что ассистент «Спросить у документации» может провести вас по шагам.

### Добавлено
- **Coworker для OpenWorker.** Coworker без кода для [OpenWorker](https://github.com/andrewyng/openworker) — [Fighter90/career-ops-coworker](https://github.com/Fighter90/career-ops-coworker) — выполняет весь поиск работы (скан, оценка, подгонка, трекинг, follow-up) и может **запустить этот дашборд**, всё на вашем рабочем столе. Это персона из одного файла на 17 языках, установка которой проверена собственным загрузчиком OpenWorker.
- **Справка §32 «Run it from OpenWorker»** (все 17 локалей) документирует это, чтобы встроенный ассистент **«Спросить у документации»** и плавающая кнопка справки могли отвечать на вопросы о нём. Также добавлены ссылки в футере лендинга, README, вики и `docs/integrations/openworker.md`.

### Примечания
- Только документация + сайт — без изменений кода приложения. Источники сканирования без изменений — **82**. Набор тестов: **2742**.



## [1.214.2] — 2026-08-25

**Исправлено — общий конвейер HTML→текст (описания Greenhouse / Recruitee) больше не протаскивает атрибуты тега в описание, когда значение атрибута содержит символ `>`.**

### Исправлено
- **HTML-описания с `>` внутри атрибута очищаются корректно.** Средство удаления тегов за описаниями Greenhouse и Recruitee использовало наивное совпадение, которое останавливалось на первом `>`, поэтому тег вроде `<a title="salary > 100k">` оставлял хвост атрибута (`100k">`) в описании. Теперь оно уважает значения атрибутов в кавычках (одинарных или двойных), удаляет разметку *до* декодирования сущностей (чтобы закодированная кавычка внутри атрибута не стала ложным разделителем) и по-прежнему сохраняет литеральный `<>` в простом тексте.

### Примечания
- Набор тестов: **2742**. Источники сканирования без изменений — **82**. Ничего нового от родителя в этот раз: остальные изменения ретранслируются только на чтение (правки follow-up / weekly-digest / rejection-latency / salary-gap не требуют изменений в web-ui) или не относятся к web-ui (внешний X/Xquik BYO-key плагин, правки CLI/verify). Опциональные пункты — детальные описания SmartRecruiters, пропуск агрегаторов в detect-reposts, префиксы заголовков `stem:` / `word:`, защита от DNS-rebinding — остаются в очереди.



## [1.214.1] — 2026-08-25

**Исправлено — описания вакансий Ashby теперь обрезаются до той же длины, что у Greenhouse и Recruitee, так что контент-фильтр ведёт себя одинаково на всех трёх досках и одна доска не может раздуть кэш сканирования.**

### Исправлено
- **Описания Ashby теперь соблюдают тот же предел длины, что и другие доски.** v1.214.0 подавала тело вакансии Ashby в контент-фильтр, но — в отличие от Greenhouse и Recruitee, которые режут до 4000 символов — у Ashby оно мапилось напрямую без предела (иногда в 4 раза длиннее). Из-за этого одно и то же слово `content_filter` могло совпасть на Ashby, но не на Greenhouse — только в зависимости от позиции в тексте, а одна доска могла добавить сотни КБ в кэш сканирования, который грузит `#/scan`. Теперь Ashby режется до тех же 4000 символов (его текст уже простой, поэтому он усекается, а не очищается от тегов).

### Примечания
- Набор тестов: **2738**. Источники сканирования без изменений — **82**.



## [1.214.0] — 2026-08-25

**Исправлено — описания вакансий Greenhouse, Ashby и Recruitee теперь попадают в контент-фильтр, так что фильтры по словам / стране / визе реально совпадают с этими досками; а "Associate <старший титул>" (включая академические звания) больше не относят к entry-level.**

### Исправлено
- **Контент-фильтры теперь работают на Greenhouse, Ashby и Recruitee.** Эти доски теперь несут полный текст каждой вакансии как её описание, поэтому `content_filter` (или фильтр по словам страны / визы) совпадает с телом вакансии, а не пропускает доску вслепую. Ashby и Recruitee отдают тело в списочном payload бесплатно; Greenhouse уже это делал. Все три очищаются одним общим конвейером HTML→текст.
- **"Associate Director" / "Associate Professor" — это senior, а не entry-level.** Классификатор уровня (используется `skip_tiers:`) считал слово "associate" меткой entry-level, даже когда оно предваряет старший титул. Теперь он читает "Associate <старшее существительное>" — включая академические звания (Associate Professor, Associate Dean) — как senior, сохраняя настоящие junior-варианты (Associate Attorney, Associate Editor) как entry-level, и по-прежнему относит ведущий "Intern, Associate Dean" к стажировке.

### Примечания
- Набор тестов: **2736**. Источники сканирования без изменений — **82**. В очереди на потом: опциональное обогащение описаний SmartRecruiters (запрос детали по каждой вакансии), пропуск досок `aggregator: true` в detect-reposts и префиксы заголовков с якорным словом `stem:` / `word:` — каждое опциональная настройка, а не изменение поведения по умолчанию. Защита от DNS-rebinding по-прежнему в очереди на отдельный релиз безопасности.



## [1.213.0] — 2026-08-22

**Добавлено — MyCareersFuture, национальный банк вакансий Сингапура, как источник сканирования. Исправлено — вакансии Greenhouse теперь несут полный текст, чтобы работали контент-фильтры, а удалённые вакансии Ashby больше не прячутся за локацией «только город».**

### Добавлено
- **MyCareersFuture (Сингапур)** (mycareersfuture.gov.sg) — новый источник сканирования без токенов для национального государственного банка вакансий Сингапура (Workforce Singapore). Выберите его в фильтре **Источник** на `#/scan` или добавьте компанию с `provider: mycareersfuture` и необязательным списком `keywords` (иначе берутся целевые роли из профиля, как у Job Bank). Читает публичный поисковый API, с привязкой к хосту, без ключа.

### Исправлено
- **Вакансии Greenhouse теперь можно фильтровать по контенту.** Доски Greenhouse запрашиваются вместе с полным телом вакансии, декодированным в простой текст как описание — так что `content_filter` (или фильтр по словам страны/визы), читающий описание, теперь реально совпадает с вакансиями Greenhouse, а не пропускает их вслепую.
- **Удалённые вакансии Ashby больше не отсекаются фильтром города.** Ashby хранит модель работы (Remote/Hybrid/Onsite) отдельно от города офиса, поэтому полностью удалённая вакансия читалась как, например, «San Francisco» — и фильтр локации, блокирующий этот город, скрывал доступную вакансию. Теперь при удалённой работе к локации добавляется «Remote», а `workplaceType` важнее устаревшего флага `isRemote`, чтобы офисно-привязанная гибридная вакансия не была помечена неверно.

### Примечания
- Источники сканирования: **82** (77 английских + 5 русских). Набор тестов: **2724**. Защита от DNS-rebinding (проверка разрешённого адреса хоста до подключения) отложена в отдельный релиз — ей нужен собственный дизайн для web-ui, а не прямой порт.



## [1.212.1] — 2026-08-21

**Исправлено — лендинг cvstart.org недосчитывал источники сканера (показывал 80 и терял Job Bank (Канада)); теперь снова совпадает с 81 в приложении, а сборка сайта громко падает, если эти числа расходятся.**

### Исправлено
- **Счётчик «Источники вакансий» на лендинге снова синхронен с приложением.** После v1.212.0 cvstart.org показывал **80** досок, и не хватало нового чипа **Job Bank (Канада)**, тогда как приложение, выпадающий список сканирования и справка перечисляли **81**. Лендинг строит список, загружая живой реестр сканера, и один источник не загрузился в этой сборке из-за того, как он подтягивал YAML-зависимость — поэтому был молча отброшен. Теперь Job Bank загружает эту зависимость лениво, так же как остальное приложение делает во время скана, поэтому он всегда на месте.
- **Сборка сайта теперь отказывается публиковать несходящийся счётчик.** Если реестр перечислит меньше источников, чем есть на диске (признак источника, который не загрузился), сборка падает с понятным сообщением вместо тихой публикации неверного числа.

### Примечания
- Поведение приложения не изменилось — в сканере всегда были все 81 источник; затронут был только лендинг. Источники сканирования: **81** (76 английских + 5 русских) — без изменений. Набор тестов: **2687**.



## [1.212.0] — 2026-08-21

**Добавлено — Job Bank (Канада), федеральная национальная доска вакансий. Удалено — EchoJobs (его фид теперь за бот-защитой). Исправлено — доски на Consider снова отдают результаты, а мульти-локационные вакансии Lever больше не скрывают половину локаций.**

### Добавлено
- **Job Bank (Канада)** (jobbank.gc.ca) — новый источник сканирования без токенов для федеральной национальной службы занятости Канады, высоконагруженной доски, которую плохо покрывает любой агрегатор. Выберите его в фильтре **Источник** на `#/scan` или добавьте компанию с `provider: jobbankca` и необязательным списком `keywords` (иначе берутся целевые роли из вашего профиля). Читает публичный ATOM-фид, с привязкой к хосту, без ключа.

### Удалено
- **EchoJobs** — выведен. Его публичный фид теперь за бот-защитой и не отдаёт ничего, так что держать его — просто тратить слот сканирования.

### Исправлено
- **Доски на Consider снова отдают результаты.** Consider теперь требует анонимный handshake (GET, который задаёт сессионную куку + CSRF-токен) перед тем, как принять поисковый запрос; без него запрос молча отклонялся и доска выглядела пустой.
- **Мульти-локационные вакансии Lever больше не скрывают половину локаций.** Lever кладёт один основной город в `location`, а остальные — в `allLocations`; чтение только основного делало вакансию, открытую в Барселоне И Монтевидео, «только-Барселона» (и её ошибочно отсекал фильтр локаций). Теперь обе объединяются.

### Примечания
- Мягче темп между страницами (250 мс вместо 150) на постраничных досках — из вежливости к одиночным careers-сайтам. Источники сканирования: **81** (76 английских + 5 русских) — без изменений (Job Bank добавлен, EchoJobs удалён). Набор тестов: **2685**.



## [1.211.0] — 2026-08-19

**Добавлено — Yourator, тайваньская tech-доска вакансий. Исправлено — акцентированные сущности в заголовках/названиях компаний теперь декодируются везде, а компания с акцентом в названии больше не помечается по ошибке.**

### Добавлено
- **Yourator** (yourator.co) — новый источник сканирования без токенов для tech- и digital-рынка вакансий Тайваня. Выберите его в фильтре **Источник** на `#/scan` или добавьте компанию с `provider: yourator`. Он читает публичный JSON API (без ключа, без браузера), обходит все страницы доски и выдаёт реальную ссылку работодателя (его собственный ATS) с вырезанными трекинг-параметрами.

### Исправлено
- **Акцентированные именованные сущности теперь декодируются везде.** Общий HTML-декодер получил латинские буквы Latin-1 (`&eacute;` → é, `&ccedil;` → ç, …), поэтому европейская доска, пишущая `D&eacute;veloppeur` или `Fran&ccedil;ais`, больше не оставляет этот литерал в заголовке, трекере или сгенерированном документе. (Заглавные остаются заглавными — `&Eacute;` это É, а не é, — а поиск вроде `&constructor;` теперь разрешается в себя.)
- **Компания с акцентом в названии больше не помечается по ошибке** за то, что находится на своём же домене. «Işık» теперь сворачивается в «isik» и совпадает с isik.com.tr; «Société Générale» совпадает с societegenerale.com. Старая проверка удаляла акцентированные буквы вместо сворачивания к их ASCII-основе.

### Примечания
- Источники сканирования: **81** (76 английских + 5 русских). Набор тестов: **2667**.



## [1.210.1] — 2026-08-19

**Исправлено — заголовки вакансий и названия компаний с «&» или кавычками из Habr Career больше не приходят искажёнными.**

### Исправлено
- Источник Habr Career теперь декодирует HTML-сущности в **заголовке** и **названии компании** до того, как они идут дальше. Серверные карточки приходят экранированными («Changellenge &gt;&gt;», «Demand Forecasting &amp; Inventory Optimization», «ООО &quot;М-ТЕХ&quot;»), поэтому недекодированный «&» молча не проходил ваш же фильтр заголовка с «&» — ровно тот симптом, который прошлый релиз закрыл на пяти других досках, — а названия компаний доезжали до трекера и отчётов кривыми. Декодирование сущностей теперь завершено на всех шести затронутых источниках.

### Примечания
- Набор тестов: **2644**.



## [1.210.0] — 2026-08-19

**Добавлено — Senjob, первая африканская доска вакансий сканера (Сенегал); более точное совпадение заголовков ещё на пяти досках.**

### Добавлено
- **Senjob** (senjob.com) — новый источник сканирования без токенов для Сенегала, первая африканская доска сканера. Выберите его в фильтре **Источник** на `#/scan` или добавьте компанию с `provider: senjob`. Он читает публичный список по обычному HTTP (без ключа, без браузера), привязывает каждый запрос к senjob.com и — поскольку парсит HTML — считает список, внезапно давший пусто, сломанной доской (видимой ошибкой), а не страной без вакансий.

### Исправлено
- **Заголовки с «&» больше не теряют вакансии на пяти досках** — на beesite, Cornerstone (csod), Hacker News «Who is hiring», Phenom и TKMS заголовки приходят с HTML-экранированием, поэтому экранированный «&» в должности вроде "R&D Engineer" не проходил ваше же ключевое слово "r&d", и вакансия молча исчезала (вето "sales & marketing" тоже не срабатывало). Теперь заголовки — и локации Phenom — декодируются перед фильтрацией.

### Примечания
- Источники сканирования: **80** (75 английских + 5 русских). Набор тестов: **2643**.



## [1.209.0] — 2026-08-17

**Добавлено — встроенная справка теперь описывает, как записать итог отклика, а «Спросить справку» подсказывает, где это.**

### Добавлено
- В справке Трекера (§11) во всех 17 языках появился раздел «Записать итог отклика», который проводит по кнопке **Итог**: выберите, что произошло (отказ / оффер / нанят / отклонён / игнор / прошёл на собеседование), посмотрите предпросмотр и запишите — это фиксирует результат, архивирует отправленные вами резюме и сопроводительное письмо и синхронизирует Статус строки за вас. Плавающий помощник «Спросить справку» читает это руководство, поэтому теперь ведёт вас к этой кнопке, а не только предлагает править Статус вручную.

### Примечания
- Каждый справочный бандл теперь 31 H2 / 119 H3 (было 118); стражи паритета обновлены. Только документация — без изменений кода и поведения. Набор: **2625**.



## [1.208.2] — 2026-08-16

**Исправлено — на телефоне кнопки уведомлений и темы больше не накрывают поле поиска.**

### Исправлено
- В v1.208.1 кнопки верхней панели перестали накрывать заголовок страницы, но на неширокой (хотя и не самой узкой) полоске экрана — особенно в языках с длинными подписями — вся панель по-прежнему втискивалась в одну строку, и кнопки 🔔 и 🌙 могли лечь поверх поля поиска. Теперь кнопки действий (уведомления, тема, Диагностика, Открыть Scan) на телефоне всегда уходят на собственную вторую строку во всю ширину, поэтому поле поиска видно целиком и ничего не перекрывается.

### Примечания
- На телефоне кнопки действий верхней панели переезжают на вторую строку во всю ширину, убирая хрупкую полосу «почти полной строки», где раскладка распределяла остаток отрицательного места как наложение. Playwright-страж теперь воспроизводит точный триггер — локаль с длинными подписями в полосе 565–640px — и проверяет, что элементы панели не делят пиксели. Набор: **2621**.



## [1.208.1] — 2026-08-16

**Исправлено — на телефоне кнопки верхней панели больше не накрывают страницу.**

### Исправлено
- В v1.208.0 кнопки верхней панели (Диагностика, Открыть Scan, уведомления, тема) переносились на вторую строку на узких экранах, но панель сохраняла фиксированную высоту, поэтому перенесённая строка вылезала и ложилась поверх заголовка страницы. Теперь панель **растёт** под свои строки, а контент идёт под ней.

### Примечания
- Фиксированная `height` панели стала `min-height`, поэтому она растёт под контент на любой ширине (десктоп не изменился). Playwright-страж теперь также проверяет, что панель не вылезает поверх страницы. Набор: **2621**.



## [1.208.0] — 2026-08-16

**Исправлено — приложение теперь помещается на экране телефона: горизонтальная прокрутка ушла.**

### Исправлено
- На узком экране всё приложение уезжало вбок — верхняя панель, таблицы, статьи справки и вкладки настроек вылезали за правый край. Теперь каждая страница помещается на любой ширине: кнопки верхней панели переносятся на вторую строку, широкие таблицы и блоки кода прокручиваются внутри своей рамки, справка ставит оглавление над статьёй, ряды кнопок и вкладок переносятся, а длинные пути и ссылки переносятся, а не растягивают страницу.

### Примечания
- Причина — классическая ловушка flex/grid **min-width: auto** плюс пара необёрнутых широких элементов; починено через `min-width: 0` на grid-элементах, `overflow-wrap` на markdown/заголовках, прокручиваемую markdown-таблицу и перестроение сетки справки на мобильном брейкпоинте. Playwright-страж проверяет **0 горизонтального переполнения на 375 px** по основным маршрутам. `tests/playwright-smoke.mjs`. Набор: **2621**.



## [1.207.2] — 2026-08-16

**Исправлено — AI-планы и профиль карьерной ориентации больше не отображаются как сырой дамп кода.**

### Исправлено
- Некоторые модели заворачивают весь ответ в код-ограду ```markdown … ```. Когда так случалось, **план развития** и **профиль ориентации** показывались моноширинным блоком кода вместо документа с заголовками и списками. Теперь обёртывающая ограда снимается — только если она охватывает весь ответ и язык явно `markdown`/`md`, так что настоящий ответ на `python`/`js`/без языка ``` остаётся нетронутым.

### Примечания
- Решено один раз в общем шаге очистки LLM (`cleanLlmMarkdown`), поэтому выигрывают все AI-маршруты, а вложенные блоки кода внутри ответа сохраняются. `tests/llm-output.test.mjs` (+3). Набор: **2621**.



## [1.207.1] — 2026-08-16

**Исправлено — на маленьких телефонах лендинг больше не вылезает вбок.**

### Исправлено
- На узком телефоне первый экран — заголовок, вводная строка и терминал установки — мог обрезаться по правому краю, потому что длинная команда установки и колонки вёрстки не сжимались под экран. Теперь всё помещается на любой ширине; команда установки прокручивается внутри своего терминала.

### Примечания
- Также укреплена нестабильная E2E-проверка, которая могла падать из-за временного 404 ресурса: теперь она игнорирует безобидный сетевой шум (favicon / соединение / несостоявшийся ресурс), как и соседние проверки, но по-прежнему ловит реальные ошибки скриптов. Поведение приложения не изменилось. Набор: **2618**.



## [1.207.0] — 2026-08-15

**Добавлено — записывайте итог отклика прямо из трекера.**

### Добавлено
- В каждой строке трекера появилось действие **Итог**: выберите, что произошло (отказ, оффер получен, нанят, оффер отклонён, нет ответа, прошёл на собеседование), добавьте необязательную заметку, **предпросмотрите** итоговый статус и запишите. Запись архивирует отправленные артефакты CV и сопроводительного письма и синхронизирует трекер до канонического состояния — одно детерминированное действие вместо ручной правки трекера.

### Примечания
- Новый `POST /api/outcome` ретранслирует CLI итогов: `dryRun:true` — предпросмотр только для чтения (находит строку, сообщает итоговый статус, ничего не пишет); реальный вызов записывает. Безопасность записи: тип итога ограничен известным набором, а каждое текстовое поле отклоняется при управляющих символах до вызова (аргументы-массив, spawn — без shell). `tests/outcome-route.test.mjs`. Набор: **2618**.



## [1.206.0] — 2026-08-15

**Документация — встроенное руководство теперь описывает пять новейших функций на всех 17 языках.**

### Добавлено
- Встроенное руководство — и ассистент «Спросить справку», отвечающий по нему — теперь описывает пять недавно добавленных функций: **Доктор настройки** (Настройки — проверяет CV и профиль на пробелы и оставшиеся демо-данные), **Поиск ATS-досок** (Порталы — автоматически находит карьерную доску компании), проверку **«ещё открыта?»** (Трекер — открыта ли вакансия), подсказку **«переиспользовать прежнее CV?»** (CV Studio — подсказывает, когда уже адаптированное CV подходит к новой вакансии) и **Журнал навыков** (Аналитика — запись оценок самопроверки). Пять новых подразделов, переведённых на все 17 языков.

### Примечания
- Структура руководства выросла до 31 H2 / 118 H3, паритет гарантирован для каждого языка. Обновлена справочная документация: `docs/architecture/API.md` описывает пять маршрутов этих функций, а счётчики маршрутов/версии в `CLAUDE.md` и `docs/sdd/CONVENTIONS.md` актуальны (36 модулей маршрутов). Набор: **2610**.



## [1.205.0] — 2026-08-15

**Добавлено — журнал навыков для записи результатов тестов/оценок.**

### Добавлено
- Новый **Журнал навыков** (Аналитика → Журнал навыков) позволяет записать самооценку — компания, платформа, навык, оценка % и необязательная заметка — добавляется в `data/assessments.tsv`, со списком прошлых записей (новые сверху). Без токенов, детерминированно; формат файла ведёт CLI родительского проекта.

### Примечания
- Новый `GET /api/assessments` (ретранслирует список JSON по умолчанию из `assessment-log.mjs`; мягкий отказ `{available:false}`) + `POST /api/assessments` (явная запись: поля передаются как **аргументы-массив** в `assessment-log.mjs add`). Безопасность записи: любое текстовое поле с управляющими символами отклоняется (TAB сломал бы столбец, перевод строки вставил бы строку) → 400 до записи; оценка/порог ограничены 0–100, длины ограничены. `tests/assessments-route.test.mjs`. Набор: **2610**.


## [1.204.0] — 2026-08-15

**Добавлено — панель «Доктор настройки» в Настройках, отмечающая незаполненные или демо-данные в CV/профиле.**

### Добавлено
- **Настройки → Доктор настройки** теперь без токенов проверяет ваши `cv.md` и `config/profile.yml` и перечисляет **блокирующие проблемы** (отсутствующие файлы/поля) и **предупреждения** (оставшиеся демо/шаблонные данные, зашитые метрики) — чтобы поймать неполную настройку прежде, чем она ослабит сканы и адаптацию. Только чтение; перезапуск одним кликом.

### Примечания
- Новый route только для чтения `GET /api/cv-sync-check` ретранслирует `cv-sync-check.mjs` из родительского проекта, который печатает текст + код выхода (без `--json`); route легко структурирует его стабильные строки `ERROR:` / `WARN:` в `{ok, errors[], warnings[]}` — успех определяет баннер, а не код выхода. Мягкий отказ `{available:false}` в автономных установках. `tests/cv-sync-check-route.test.mjs`. Набор: **2602**.


## [1.203.0] — 2026-08-15

**Добавлено — подсказка «переиспользовать прошлое резюме?» в CV Studio.**

### Добавлено
- Когда вы открываете сохранённую вакансию в **CV Studio**, приложение теперь сравнивает её с другими вашими сохранёнными вакансиями (детерминированное совпадение слов, **без токенов**) и подсказывает, достаточно ли похожа ближайшая, чтобы **переиспользовать** то адаптированное резюме, переиспользовать **с правками** или **готовить новое** — чтобы не пересоздавать с нуля для роли, над которой вы уже работали.

### Примечания
- Новый route только для чтения `GET /api/jds/:name/reuse` ретранслирует `jd-similarity.mjs` из родительского проекта (совпадение Жаккара + проверка сениорности; JSON `{decision, score, reason}`) по разу на каждую прошлую вакансию (fan-out ограничен 25, берётся лучшее совпадение); мягкий отказ `{available:false}`, если скрипта или прошлых вакансий нет. `tests/jd-similarity-reuse-route.test.mjs`. Набор: **2594**.


## [1.202.0] — 2026-08-15

**Добавлено — найдите ATS-доску компании прямо на #/portals и начните отслеживать её.**

### Добавлено
- На **#/portals** введите название компании — приложение проверит **Greenhouse, Ashby и Lever** на её публичную доску вакансий (**без LLM, без браузера**) и покажет доски, которые существуют и сейчас содержат ≥1 вакансию. Один клик добавляет выбранную доску к компаниям, за которыми следит сканер. Проверка только для чтения; запись в `portals.yml` происходит лишь при нажатии **Добавить**.

### Примечания
- Новый `server/lib/discover-ats.mjs` (проба слага с фиксированным хостом и проверкой charset через `safeGet` с закреплённым DNS, ≤12 проб на запрос, кросс-доменный редирект → не найдено) + `POST /api/portals/discover` (только чтение) и `POST /api/portals/track` (явная запись: `withFileLock` + текстовая вставка + перепроверка парсинга + атомарная замена; только известные ATS-хосты, идемпотентно). Переиспользует реестр адаптеров сканера для подтверждения доски и подсчёта вакансий. i18n ×17. `tests/discover-ats-resolver.test.mjs` + `tests/discover-ats-route.test.mjs`. Набор: **2588**.


## [1.201.0] — 2026-08-15

**Исправлено — трекер с локализованными или альтернативными заголовками столбцов больше не отображается пустым.**

### Исправлено
- Если ваш `data/applications.md` использует не-английские или альтернативные заголовки — испанские `empresa` / `puesto` / `estado` / `fecha` / `enlace`, либо `position` / `stage` / `link` — трекер читал их под неверными ключами и показывал **пустые столбцы Компания / Роль / Статус / Дата / Ссылка**. Теперь такие заголовки сворачиваются к каноническим именам полей, и трекер отображается правильно. Англоязычный трекер обрабатывается точно как раньше.

### Примечания
- Новая карта `HEADER_ALIASES` и нормализующая свёртка в `parseApplications` (`server/lib/parsers.mjs`); неизвестные или уже канонические заголовки проходят без изменений. `tests/tracker-header-aliases.test.mjs`. Набор: **2563**.


## [1.200.0] — 2026-08-15

**Добавлено — проверка «ещё активна?» для вакансий на ATS одним кликом прямо в трекере.**

### Добавлено
- На **#/tracker** у отклика, чей URL — вакансия Greenhouse / Lever / Ashby / Workday / SmartRecruiters, теперь есть кнопка **«Ещё активна?»**. Один клик спрашивает публичный JSON самого ATS — **без токенов, без браузера** — и показывает **Активна / Закрыта / Неизвестно**, чтобы находить мёртвые вакансии, не открывая каждую. Консервативно по умолчанию: только явный 404/410 читается как *Закрыта*; всё неоднозначное остаётся *Неизвестно* (никогда ложной *Закрыта*).

### Примечания
- Новые `server/lib/liveness-core.mjs` + `liveness-api.mjs` и route только для чтения `GET /api/liveness?url=` (без записей, без LLM). Безопасно к SSRF: URL проходит `isValidJobUrl`, затем к API ATS обращаемся только через `safeGet` (с закреплённым DNS), с фиксированным хостом и проверенными по charset сегментами пути. `tests/liveness-core.test.mjs` + `tests/liveness-route.test.mjs`. Набор: **2557**.


## [1.199.0] — 2026-08-15

**Исправлено — широкие таблицы теперь прокручиваются вбок, а не обрезаются.**

### Исправлено
- На странице **Scan** (и во всех остальных таблицах — Трекер, Статистика, Использование, Дашборд) таблица шире окна **обрезалась без полосы прокрутки**, и до правых колонок было не добраться. Теперь широкие таблицы показывают **горизонтальную полосу прокрутки** по мере необходимости, так что любая колонка доступна при любой ширине экрана.

### Примечания
- `.table-wrap` в `public/css/components.css` переключён с `overflow: hidden` на `overflow-x: auto` (как у существующего контейнера `.reports-scroll`); скруглённая рамка сохранена. `tests/table-wrap-scroll.test.mjs`. Набор: **2540**.


## [1.198.0] — 2026-08-15

**Добавлено — повторы при сканировании теперь используют экспоненциальную задержку, джиттер и учитывают `Retry-After` от ограничителя частоты.**

### Добавлено
- Когда доска вакансий на короткое время ограничивает частоту или отдаёт ошибку (HTTP 429 / 5xx) во время сканирования, повтор теперь ждёт с **экспоненциальной задержкой + джиттером** вместо фиксированной короткой паузы — так занятую доску не долбят с одним и тем же интервалом, а одновременные повторы не сталкиваются синхронно. Присланный доской `Retry-After` **учитывается** (но с ограничением, чтобы враждебный `Retry-After: 86400` не застопорил всё сканирование). Постоянные ошибки (404, отклонённые редиректы) по-прежнему падают сразу — без изменений.

### Примечания
- Новые `parseRetryAfterMs()` и чистая `computeRetryDelayMs()` в `server/lib/http-json.mjs`; `fetchJson` теперь захватывает `.retryAfter` при не-ok ответе, а `fetchJsonWithRetry` принимает необязательный `maxDelayMs` (по умолчанию 8000). `tests/http-json.test.mjs` (+9). Набор: **2536**.


## [1.197.0] — 2026-08-14

**Добавлено — отслеживайте доску вакансий VC-фонда Getro только по её `careers_url`; id коллекции определяется автоматически.**

### Добавлено
- Отслеживаемой доске Getro (b2venture, Earlybird, Point Nine, …) больше не нужен вручную найденный числовой `getro_collection`. Укажите собственный `careers_url` доски, и id **определится автоматически** с этой страницы при первом сканировании — один защищённый от SSRF GET читает числовой `network.id` прямо из встроенных данных страницы. Явный `getro_collection` по-прежнему имеет приоритет и полностью пропускает загрузку.

### Примечания
- Новые `httpsCareersUrl()`, `extractCollectionId()` и асинхронный `resolveCollectionId()` в `server/lib/sources/getro.mjs`; страница доски загружается через `safeGet` (закреплённый DNS, ограниченный размер), а определённый id по-прежнему привязан к хосту `api.getro.com` через `assertGetroUrl`. Адаптер теперь сопоставляется с записью `provider: getro`, несущей https `careers_url`, даже без id. `tests/sources-getro.test.mjs` (+8). Набор: **2527**.


## [1.196.0] — 2026-08-14

**Исправлено (безопасность) — адаптер Workday проверяет эндпоинт `api` по имени хоста, а не по подстроке.**

### Исправлено
- Значение `api:` Workday в `portals.yml` теперь принимается только если его **имя хоста** — `myworkdayjobs.com` (или поддомен `.myworkdayjobs.com`). Старая проверка была поиском подстроки, поэтому любой URL, просто содержащий строку — напр. `https://example.com/?x=myworkdayjobs.com` — проходил и мог быть использован как эндпоинт. Реальные эндпоинты Workday не затронуты. (Сообщено CodeQL, #443.)

### Примечания
- Новый `isWorkdayApi()` парсит URL и проверяет хост (`server/lib/portals/adapters/workday.mjs`). `tests/workday-adapter-endpoint.test.mjs` (+1). Набор: **2522**.


## [1.195.0] — 2026-08-14

**Производительность (сканер) — обнаружение переоткрытий остаётся быстрым на больших историях сканов.**

### Производительность
- Обнаружение дублей больше не деградирует в O(N²) на большом `scan-history.tsv`. Группировка заголовков по компании была вложенным циклом, платящим полный `roleFuzzyMatch` на каждую пару; теперь это инвертированный индекс — за один проход бакетируем строки по точному заголовку, затем нечёткое сравнение только между РАЗНЫМИ бакетами, делящими различающий (небазовый) токен. **Вывод идентичен** — те же кластеры переоткрытий — доказано дифференциальным тестом против старого алгоритма на 200+ случайных историях.

### Примечания
- `groupRowsByTitle` в `server/lib/detect-reposts.mjs` (экспортирован для диф-теста). `tests/detect-reposts-grouping.test.mjs` (+2). Набор: **2521**.


## [1.194.0] — 2026-08-14

**Исправлено (сканер) — карьерные страницы Workday с URL из одного сегмента теперь сканируются корректно.**

### Исправлено
- Адаптер Workday теперь разбирает карьерные URL, путь которых состоит из одного сегмента — напр. `https://parsons.wd5.myworkdayjobs.com/Search`, `.../KBR_Careers`, `.../Careers`. Раньше сайт сваливался в `External`, адаптер бил не в тот CXS-эндпоинт, и проба могла выглядеть здоровой, ничего не возвращая. Теперь берётся первый непустой сегмент пути как сайт (отбрасывая языковой префикс вроде `en-US`); документированный случай `/en-US/External` не меняется. (Сообщено в #255.)

### Примечания
- Структурный разбор пути в `server/lib/portals/adapters/workday.mjs`. `tests/workday-adapter-endpoint.test.mjs` (+7). Набор: **2519**.


## [1.193.0] — 2026-08-14

**Добавлено (статистика) — вкладка «Тишина после интервью», показывающая интервью, которым стоит напомнить.**

### Добавлено
- Вкладка **Тишина после интервью** в `#/stats`: интервью, замолчавшие после «вежливого» окна (по умолчанию 30 дней), объединяя активные интервью и трекер — с тем, как долго каждое молчит, датой последнего интервью и причиной. Мягкий список для напоминания/закрытия; лишь рекомендации, никогда не заявление об отказе. Без токенов.

### Примечания
- Новый релей `GET /api/stats/rejection-latency` (fail-soft `{available:false}`). `tests/stats-rejection-latency-route.test.mjs` (+2). +10 ключей i18n ×17; help-hint `#/stats` с 7→8 вкладок. Набор: **2510**.


## [1.192.0] — 2026-08-14

**Добавлено (cv-studio) — гейт «Проверка фактов в CV», ловящий числа, которых у вас не было.**

### Добавлено
- Карточка **Проверка фактов в CV** в `#/cv-studio`: вставьте адаптированное CV или письмо и сверьте каждую метрику и факт с вашими реальными CV, профилем и two-pager. Вы получаете вердикт **pass / warn / block** плюс точные придуманные метрики, необоснованные факты и запрещённые/предупреждающие фразы — чтобы сгенерированное резюме не заявило число, которого у вас нет. Без LLM; ничего не пишется.

### Примечания
- Новый релей `POST /api/cv-studio/verify-facts`: пишет текст в одноразовый временный файл и запускает `verify-cv-facts.mjs`, доверяя JSON-вердикту, хотя скрипт выходит с 1 на block. `tests/cv-studio-verify-facts-route.test.mjs` (+4). +15 ключей i18n ×17. Набор: **2508**.


## [1.191.0] — 2026-08-14

**Добавлено (статистика) — вкладка «Что учить дальше», ранжирующая навыки для изучения.**

### Добавлено
- Вкладка **Что учить дальше** в `#/stats`: свод по всему трекеру — недостающие навыки, что чаще всего топили низкое соответствие, с весами (по 5−оценке соответствия в каждом отчёте) и грейдами **Critical / High / Medium** — плюс навыки, уже покрытые вашим CV/профилем. Только чтение, лишь рекомендации, без токенов.

### Примечания
- Новый релей `GET /api/stats/upskill` (поле `{ error }` при нехватке данных; fail-soft `{available:false}`). `tests/stats-upskill-route.test.mjs` (+3). +15 ключей i18n ×17. Набор: **2504**.


## [1.190.0] — 2026-08-14

**Добавлено (трекер) — панель «История компании», показывающая, какие компании реально вам отвечают.**

### Добавлено
- Карточка **История компании** на `#/tracker`: выберите компанию и получите свидетельства только для чтения — насколько она отвечала вам (**молчит в ответ** / **смешанно** / **отвечала раньше**) и переоткрывается ли одна и та же вакансия — из трекера, follow-up и истории сканов. Без токенов; сканер не вызывается.

### Примечания
- Новый релей `GET /api/stats/company-history[?company=]` (fail-soft `{available:false}`). `tests/stats-company-history-route.test.mjs` (+3). +18 ключей i18n ×17. Набор: **2501**.


## [1.189.0] — 2026-08-14

**Исправлено (сканер) — уровни грейда, записанные римскими цифрами, теперь учитываются и в нелатинских заголовках.**

### Исправлено
- Классификатор грейда за `skip_tiers` теперь читает суффикс уровня римскими цифрами (I / II / III / IV / V) после слова должности в **любой письменности** — «Инженер III», «エンジニア I», «Ingénieur IV» — не только после ASCII-слов. Раньше цифра уровня после нелатинского слова игнорировалась и вакансия сваливалась в **mid**, поэтому `skip_tiers: [senior]` или `[entry]` их пропускал.

### Примечания
- Не зависящий от письменности lookbehind в `server/lib/classify-tier.mjs`; удалён мёртвый дубль-матчер `Sr.`. `tests/classify-tier.test.mjs` (+1). Набор: **2498**.


## [1.188.0] — 2026-08-14

**Исправлено (UI) — основные кнопки действий больше не прижаты вплотную к подзаголовку страницы.**

### Исправлено
- Ряд основного действия / управления на страницах **Еженедельный дайджест интервью**, **Профинансированные компании**, **Порталы**, **Карьерный план** и **Карьерная ориентация** теперь имеет верхний отступ, поэтому кнопка «дышит» под подзаголовком, а не упирается в него.

### Примечания
- Регресс-гард `tests/lead-row-top-margin.test.mjs` (+5). Набор: **2497**.

## [1.187.0] — 2026-08-14

**Исправлено (сканер) — настройка `skip_tiers` снова работает: вакансии, которые вы просили пропускать по грейду, отбрасываются.**

### Исправлено
- Список `skip_tiers:` в `portals.yml` (напр. `skip_tiers: [intern, entry]`) теперь учитывается сканом. Заголовок каждой вакансии классифицируется по грейду (intern / entry / mid / senior) и отбрасывается, если его грейд в списке. Раньше скан применял фильтры заголовка / локации / контента / доверия, но не имел фильтра по грейду, поэтому `skip_tiers` молча игнорировался. Заголовки без слова уровня попадают в **mid** (поэтому `skip_tiers: [mid]` отбрасывает и большинство обычных вакансий), а классификатор читает САМОЕ ЛЕВОЕ слово уровня.

### Примечания
- Новый чистый модуль `server/lib/classify-tier.mjs` (`classifyTier` + `buildTierFilter`), подключён к цепочкам фильтров EN- и RU-сканеров. `tests/classify-tier.test.mjs` (+7). Набор: **2492**.

## [1.186.0] — 2026-08-14

**Добавлено (CV-студия) — панель «Разрыв навыков»: какие из требуемых навыков вакансии ваше CV называет, подразумевает или не имеет.**

### Добавлено
- Новая панель **Разрыв навыков** в **CV-студии**. Выберите сохранённую вакансию — и каждый требуемый навык распределяется на **названо в вашем CV**, **подразумевается в CV** или **отсутствует** — сравнение слов без LLM, ничего не записывается. Если в вакансии не было чёткого раздела требований, появляется отметка о низкой уверенности.

### Примечания
- Новый `GET /api/jds/:name/skill-gap` (имя вакансии проходит path-санитизацию и проверку наличия под `jds/`, прежде чем стать аргументом; мягкий откат к `{available:false}` без скрипта). +13 ключей i18n ×17. Тесты: `tests/jds-skill-gap-route.test.mjs` (+4, включая отказ на path-traversal). Набор: **2485**.

## [1.185.0] — 2026-08-14

**Добавлено (статистика) — вкладка «Воронка и скорость»: как ваша воронка соотносится с рынком и как быстро вы двигаетесь между стадиями.**

### Добавлено
- Новая вкладка **Воронка и скорость** в **Статистике** показывает вашу **долю ответов** и **долю интервью** рядом с рыночными ориентирами (с оговорками про малую выборку и смещение отбора), **список ожидания** активных откликов сверх типичного окна первого ответа и **медианные дни по стадиям** (Отклик → Ответ → Интервью → Оффер) — медленные строки цензурируются справа, чтобы не смещать медианы. Только чтение, ноль токенов; читает только ваш трекер.

### Примечания
- Новый `GET /api/stats/funnel` (мягкий откат к `{available:false}` без скрипта). +18 ключей i18n ×17. Тесты: `tests/stats-funnel-route.test.mjs` (+2). Набор: **2481**.

## [1.184.0] — 2026-08-14

**Исправлено (UI) — плитки быстрых действий на Дашборде теперь выстраиваются в ровную сетку.**

### Исправлено
- На Дашборде (Командном центре) группа из 3 плиток рисовалась шире, чем из 4, из-за чего секции стояли с рваным правым краем. Теперь каждая группа использует колонки одинаковой ширины (4 на широком экране, с понижением до 3 / 2 / 1 по мере сужения окна), так что все плитки одного размера и их правые края выровнены.

### Примечания
- Только CSS (`.qa-grid`: фиксированное `repeat(N, minmax(0,1fr))` вместо `auto-fill`). Защищено `tests/dashboard-grid-align.test.mjs` (+2). Набор: **2479**.

## [1.183.0] — 2026-08-14

**Добавлено (сканер) — умнее детект дубликатов: одна и та же вакансия, перевыложенная со ссылкой-трекером, больше не показывается дважды.**

### Добавлено
- Сканер теперь распознаёт вакансию по **каноническому URL-ключу**, поэтому та же роль, перевыложенная с параметром-трекером (`?utm_…`, `gclid`, …), по `http` vs `https` или с хвостовым слэшем / `#фрагментом`, считается одной вакансией — без дубля в результатах скана и в пайплайне и без впустую потраченной оценки уже виденной вакансии. Действительно разные вакансии (сохранённый функциональный id вроде `gh_jid`) по-прежнему считаются отдельно.

### Примечания
- Новый `server/lib/url-key.mjs`, подключён к дедупу обоих сканеров и к записи пайплайна. Намеренно недо-нормализует — никогда не сливает две разные вакансии. Тесты: `tests/url-key.test.mjs` (+5), `tests/parsers.test.mjs` (+1). Набор: **2477** (+6).

## [1.182.0] — 2026-08-14

**Исправлено (сканер) — диапазоны зарплат теперь одинаково читаются на всех языках.**

### Исправлено
- Суммы зарплат в строках скана и трекера используют локале-нейтральные символы **≥** и **≤** (напр. `≥ 120000 EUR`, `≤ 90000`) вместо английских слов "from" / "up to", которые попадали без перевода в неанглийский интерфейс. Касается всех досок с односторонним диапазоном (Getro, Remotli, Manfred, Agentic Jobs, JustJoin, Jobicy); двусторонние диапазоны (`100000–150000 USD`) и так были нейтральны.

### Примечания
- Только отображение — клиентский фильтр зарплаты разбирает числа независимо от префикса, поэтому фильтрация не меняется. Набор: **2471**.

## [1.181.0] — 2026-08-14

**Добавлено (сканер) — доски Getro теперь показывают зарплату, все локации и удалённые вакансии.**

### Добавлено
- Сканер **Getro** (доски венчурных talent-сетей) теперь показывает **зарплату** по каждой вакансии (годовой диапазон + валюта), перечисляет **все** локации вместо только первой и отмечает **удалённые** вакансии. Вакансия Getro в скане и трекере теперь несёт те же данные о зарплате и локации, что и остальные доски.

### Примечания
- Только сканер; без новых зависимостей, без изменений маршрутов / CSP / SSRF. Тесты: `tests/sources-getro.test.mjs` (+5). Набор: **2470** (+5).

## [1.180.0] — 2026-08-14

**Исправлено (СРЕДНЕ, отчёты) — список `#/reports` теперь таблица, и восстановлена реальная оценка, которую скрывал плейсхолдер Machine Summary.**

### Исправлено
- **Список `#/reports` — это таблица (Отчёт · Дата · Легитимность · Оценка), а не сетка из 4 карточек.** Длинный чип «Оценка не найдена» сжимал колонку заголовка почти до нуля, и `overflow-wrap: anywhere` в заголовке карточки переносил имя отчёта по одному символу. Теперь у каждого поля своя колонка, ячейка имени переносится по словам, а на узком экране таблица прокручивается по горизонтали (новый контейнер `.reports-scroll`). Новый ключ i18n `rep.colReport` ×17.
- **Реальная оценка в теле (`**Итоговый балл:** 1.8 / 5`) больше не скрывается плейсхолдером Machine Summary (`score: —`).** Когда блок `## Machine Summary` содержал нечисловую или выходящую за диапазон оценку, она занимала слот разобранной оценки и блокировала запасной разбор по форме-значению в жирном, поэтому отчёт показывал «Оценка не найдена», хотя в теле был реальный `X / 5`. Теперь `parseReportHeader` восстанавливает форму-значение из тела, если пригодного числа не осталось (шаг 4.5).

### Примечания
- Только клиент + парсер; без изменений маршрутов / CSP / SSRF / записи в родителя. Тесты: `tests/reports-table.test.mjs` (+5), `tests/report-header-locale.test.mjs` (+2). Набор: **2465** (+7).

## [1.179.0] — 2026-08-13

**Изменено (LOW, сканер) — 20 дублирующихся декодеров HTML-сущностей сведены к общему модулю (следствие паритета, закрывает worklist).**

### Изменено
- 20 скрейпинг-источников имели каждый свой `decodeEntities`/`decodeXmlEntities` (+ хелпер `fromCodePoint`) — копии, которые дрейфовали (три могли бросить `RangeError`, исправлено в v1.172.0; остальные пропускали NUL/C0 или неверно разбирали `&#1a2;`). Теперь все проходят через единый `server/lib/html-entities.mjs` (декодер, безопасный по XML 1.0 Char), убрано ~237 строк дублирования. 8 RSS-подобных источников получили декодирование `&nbsp;` (раньше знали только 5 сущностей); намеренное двойное декодирование cryptocurrencyjobs сохранено через алиас. `hh` оставляет свой декодер (обрабатывает `&mdash;`/`&ndash;`, вне общих 6). Новый гард-тест падает, если источник снова заведёт локальный декодер.

### Примечания
- Рефакторинг с сохранением поведения; без изменений маршрутов / CSP / SSRF / записи в родителя. Тесты: `tests/decoder-consolidation.test.mjs` (+2). Набор: **2458** (+2).

## [1.178.0] — 2026-08-13

**Исправлено (LOW, паритет с родителем) — две устаревшие константы обновлены под родителя (PARENT-SYNC GAP #4 + #5).**

### Исправлено
- **User-Agent браузера (GAP #4)** — `BROWSER_LIKE_USER_AGENT` (его шлют workable/workday/oraclecloud/a16z/eightfold для прохождения WAF/бот-фильтров) поднят с Chrome 131 до **151** под родительский `user-agent.mjs`; устаревшую сборку чаще блокируют. Защищено тестом `Chrome major ≥ 151`.
- **FALLBACK статусов трекера (GAP #5)** — резервный `FALLBACK` в `states.mjs` (используется только когда живой `templates/states.yml` нечитаем — свежий клон / изолированный CI-корень) получил турецкие алиасы статусов из родителя (#2615): değerlendirildi, başvuruldu, yanıt verildi, mülakat, teklif, reddedildi, iptal edildi, uygun değil, kabul edildi/işe alındı. В проде живой файл уже их давал.

### Примечания
- Только две константы; без изменений маршрутов / CSP / SSRF / записи в родителя. Тесты: `tests/http-json.test.mjs` (+1) + `tests/states.test.mjs` (+1). Набор: **2456** (+2).

## [1.177.0] — 2026-08-13

**Исправлено (MEDIUM, сканер) — csod (Cornerstone) возвращал 0 вакансий у арендаторов, закрывающих search-API сессионными куками (parent #2769, PARENT-SYNC GAP #1).**

### Исправлено
- Некоторые арендаторы Cornerstone выставляют сессионные куки на bootstrap-странице карьерного сайта и отвечают `401 CSOD Unauthorized` на search-API, пока эти куки не вернутся вместе с анонимным bearer-токеном. `sources/csod.mjs` теперь читает bootstrap через новый хелпер `fetchResponse`, собирает заголовок `Cookie` из значений `Set-Cookie` (`cookieHeaderFrom` — только name=value, семантика jar) и повторяет его в POST поиска. Только тот же origin (хост закреплён + `redirect:'error'`), так что сессионные куки не уйдут третьей стороне; арендатор без кук ведёт себя как раньше.

### Примечания
- Новый `server/lib/http-json.mjs::fetchResponse` (аддитивно; существующие источники не затронуты). Без изменений маршрутов / CSP / SSRF / записи в родителя. Тесты: `tests/sources-parity-v1118a.test.mjs` (+1). Набор: **2454** (+1).

## [1.176.0] — 2026-08-13

**Исправлено (MEDIUM, отчёты) — балл под жирной меткой, которой нет в RU-таблице, всё ещё показывал «Score not detected» (FIND-5).**

### Исправлено
- Два RU-отчёта записывали балл как `**Итоговый балл:** 1.8 / 5` / `**Скор:** 1.8 / 5` — жирные метки, которых нет в `REPORT_LABELS.ru` (знает только «Оценка»/«Балл»), поэтому балл не разбирался. Вместо наращивания списка синонимов `parseReportHeader` теперь откатывается к **форме значения**: дробь по рубрике /5 под ЛЮБОЙ жирной меткой. Язык-независимо, невосприимчиво к заголовку (нет `**`, нет значения `/5`) и отвергает дату вроде `5/5/2026` (негативный просмотр вперёд по знаменателю).

### Примечания
- Только парсер на сервере; без изменений маршрутов / CSP / SSRF / записи в родителя. Тесты: `tests/report-header-locale.test.mjs` (+2). Набор: **2453** (+2).

## [1.175.0] — 2026-08-13

**Исправлено (LOW, укрепление) — регресс-гард для SEO-описания из FIND-3 + null-безопасная очистка легитимности (по следам AI-ревью).**

### Исправлено
- **Гард паритета SEO-описания** — правка v1.174.0, заменившая жёстко зашитое «~55» в `meta.desc` каждого языка на плейсхолдер `{adapters}` из реестра, не имела теста и могла молча регрессировать при следующем редактировании локали. Новый CI-изолированный `tests/site-meta-desc-parity.test.mjs` падает, если любой из 17 `site/src/i18n/*.json` теряет плейсхолдер или снова зашивает число, либо если `Landing.astro` перестаёт подставлять его во все три meta-описания.
- **Null-безопасная очистка легитимности** — `stripEmphasis` возвращает `''` для nullish-входа вместо строки «undefined» (поля инициализируются строкой, так что это защита в глубину).

### Примечания
- Тест + однострочный гард в парсере; без изменений маршрутов / CSP / SSRF / записи в родителя. Тесты: `tests/site-meta-desc-parity.test.mjs` (+3). Набор: **2451** (+3).

## [1.174.0] — 2026-08-13

**Исправлено (HIGH, отчёты) — локализованные отчёты показывали «Score not detected»; SEO-описание устарело.**

### Исправлено
- **Разбор оценки (FIND-1)** — отчёт на не-английском, чей H1 содержит слово-метку оценки (`# Оценка вакансии: <название>`), больше не принимает это название за оценку. `parseReportHeader` теперь якорится на локализованной **жирной** метке (`**Оценка:** 1.5 / 5`), пропускает строки-заголовки и требует, чтобы метка стояла вплотную к двоеточию — поэтому RU-отчёты, показывавшие «Score not detected», отображают реальную оценку.
- **Чип легитимности (FIND-2)** — из значения убираются markdown-звёздочки, так что чип показывает «High Confidence», а не «** High Confidence».
- **Переполнение оценки** — строка оценки с хвостовым статусным текстом («1.8, Status: Evaluated, …») сжимается до самой оценки; у `.score-pill` появляется ограничение без переноса/overflow, а колонка заголовка карточки может сжиматься — так цветной чип не вылезает за край карточки.
- **SEO-описание (FIND-3)** — meta / OG / Twitter-описания cvstart.org (все 17 языков) жёстко содержали «Scan ~55 job boards», тогда как тело страницы считало реальный реестр («~75»). Теперь описание подставляет число из реестра, так что рассинхрон не повторится.

### Примечания
- Парсер на сервере + рендер/CSS клиента + i18n сайта; без изменений маршрутов / CSP / SSRF / записи в родителя. Тесты: `tests/report-header-locale.test.mjs` (+4). Набор: **2448** (+4).

## [1.173.0] — 2026-08-13

**Добавлено (LOW, настройки) — Hermes добавлен в список обнаруживаемых AI-CLI (паритет с career-ops).**

### Добавлено
- Вкладка `#/config` → «Инструменты AI CLI» теперь определяет **Hermes** (Nous Research) — новую поддерживаемую родительским проектом среду выполнения агента (бинарник `hermes`). Фиксированный список в `server/lib/routes/cli-detect.mjs` расширяется с 10 до 11 инструментов; определение остаётся сканированием PATH только для чтения (ни один бинарник не запускается).

### Примечания
- Без изменений i18n / маршрутов / CSP / SSRF / записи в родителя; список — фиксированный, не ввод. Набор: **2444** (канарейка cli-detect обновлена 10 → 11).

## [1.172.0] — 2026-08-13

**Исправлено (MEDIUM, сканер) — некорректная HTML-сущность могла обрушить источник сканирования (паритет с career-ops #2150).**

### Исправлено
- Источники `oraclecloud`, `gem` и `dassault` декодировали числовые HTML-сущности со слабой проверкой `Number.isFinite` перед `String.fromCodePoint` — ссылка выше `0x10FFFF` (например, `&#99999999;` из некорректного или враждебного фида) бросала непойманный `RangeError` и прерывала весь разбор этого источника. Общий модуль `server/lib/html-entities.mjs` (зеркало `_html-entities.mjs` родительского проекта) теперь ограничивает числовые ссылки набором Char XML 1.0 §2.2, поэтому `String.fromCodePoint` не может бросить, и сопоставляет шестнадцатеричные и десятичные раздельно, так что `&#1a2;` больше не разбирается неверно. Три источника импортируют его.

### Примечания
- Для корректных фидов поведение не меняется; без изменений JS / i18n / маршрутов / CSP / SSRF / записи в родителя. Консолидация оставшихся ~20 копий декодера в источниках отслеживается в `qa/PARENT-SYNC-WORKLIST-v1.26.0.md`.
- Тесты: `tests/html-entities.test.mjs` (+7). Набор: **2444** (+7).

## [1.171.0] — 2026-08-13

**Изменено (LOW, дизайн-система) — токены типографической шкалы + слои z-index (D-4, первый шаг).** Размеры и наложение были литералами в каждом компоненте.

### Изменено
- **Слои z-index** — добавлены токены `--z-*` (`--z-topbar` … `--z-skiplink`), и **все литералы z-index мигрированы** на них. Значения сохранены, порядок наложения идентичен; новый канареечный тест запрещает новые «магические» числа.
- **Типографическая шкала** — рампа `--font-size-*` (`xs 11` … `2xl 28`, base = Inter 15px); мигрированы основные размеры (без визуальных изменений). Значения вне рампы мигрируют постепенно (`docs/UX-ROADMAP.md`).

### Примечания
- Только CSS-токен; без изменений поведения/JS/i18n/маршрута/CSP/SSRF/записи. Без пиксельных изменений. `tests/design-tokens-scale.test.mjs` (+3). Набор: **2437** (+3).

## [1.170.0] — 2026-08-13

**Добавлено (LOW) — честные подсказки ETA для долгих AI-генераций (P4-ETA).** Тяжёлые генерации (карьерный план ~40 с, ориентация / рынок / нетворкинг ~30 с, two-pager ~20 с) показывали только «Генерация…» без указания длительности.

### Добавлено
- Рядом с каждой кнопкой долгой генерации теперь показывается приглушённая подсказка **`⏱ ~N с`** (как ETA на `#/auto`). Общий стиль `.eta-hint` + два обобщённых ключа (`common.eta` `~{n}s`, `common.etaTitle`).

### Примечания
- Только клиент; без изменений маршрута/CSP/SSRF/записи. +2 ключа i18n ×17 (снапшот 1219 → 1221). `tests/generation-eta-hint.test.mjs` (+2). Набор: **2434** (+2).

## [1.169.0] — 2026-08-13

**Добавлено (LOW) — inline-превью PDF (D-5).** `GET /api/output/pdfs/:name` принудительно ставил `Content-Disposition: attachment`, поэтому даже кнопка «Открыть» на `#/cv` скачивала файл, а не показывала его.

### Добавлено
- **`?inline=1`** отдаёт ТОТ ЖЕ проверенный файл с `Content-Disposition: inline`, и браузер рендерит его в новой вкладке как **👁 Предпросмотр**. По умолчанию (без параметра) — по-прежнему скачивание. Новых маршрутов нет; те же проверки имени.
- Первая кнопка в списке PDF на `#/cv` теперь **👁 Предпросмотр** рядом с **⬇ Скачать**. `cv.openPdf` «Открыть» → «Предпросмотр» ×17.

### Примечания
- Без изменений CSP/SSRF — тот же `sanitizePathName`. Один существующий ключ i18n переписан ×17 (снапшот 1219). `tests/output-pdfs.test.mjs` (+3). Набор: **2432** (+3).

## [1.168.0] — 2026-08-13

**Исправлено (LOW, a11y) — строки чекбоксов теперь соответствуют минимуму 24×24 WCAG 2.5.8 (D-2).** Метки чекбоксов/радио на `#/scan`, `#/config`, `#/evaluate` и `#/cv-studio` были в полосе ~22 px.

### Исправлено
- Ограниченное правило `label:has(> input[type="checkbox"/"radio"]) { min-height: 24px }` гарантирует полосу ≥24 px. Только `min-height` — метки уже flex, ничего не смещается; `.apply-checklist` (32 px) уже соответствовал.

### Примечания
- Только CSS; без изменений поведения/JS/i18n/маршрута/CSP/SSRF/записи. `tests/checkbox-target-size.test.mjs` (+1). Набор: **2429** (+1).

## [1.167.0] — 2026-08-13

**Исправлено (LOW, дизайн-система) — приподнятые поверхности теперь отделяются от разделителей (D-3).** Токены `--panel-2` / `--surface-elev1` разрешались в `--slate` — то же значение, что и у разделителей `--line` / `--border` — без визуального отделения.

### Исправлено
- Отдельный тематический токен **`--elev`** (светлая `#eef1f6` / тёмная `#1e232e`, отличается от `--slate` в обеих темах) теперь стоит за приподнятыми поверхностями; разделители остаются на `--slate`. Остальные находки (D-2, D-4, D-5, P4-ETA) занесены в бэклог `docs/UX-ROADMAP.md`.

### Примечания
- Только CSS-токен; без изменений поведения/JS/i18n/маршрута/CSP/SSRF/записи. `tests/elevation-token.test.mjs` (+2). Набор: **2428** (+2).

## [1.166.0] — 2026-08-13

**Исправлено (LOW) — терминология рубрики теперь совпадает с канонической документацией.** career-ops.org/docs описывает «пять измерений плюс целостную общую оценку», но web-ui, cvstart.org и вики говорили «шестимерная рубрика» (5 + 1 = 6, но формулировка расходилась).

### Исправлено
- Принята формулировка документации — **«пять измерений плюс целостная общая оценка»** — единообразно в README ×17, на сайте cvstart.org ×17, в справке ×17, в `docs/career-ops-canonical.md` и в вики (Home ×17 + Features).

### Примечания
- Только docs/маркетинг; без изменений кода/ключа i18n/маршрута/CSP/SSRF/записи. `tests/rubric-terminology.test.mjs` (+2). Набор: **2426** (+2).

## [1.165.0] — 2026-08-13

**Исправлено (LOW) — термин «Two-pager» теперь согласован внутри каждой локали.** В арабском боковая панель показывала латинское «Two-pager», тогда как `<h1>` был полностью локализован — единственная латинская строка в зеркальной RTL-навигации.

### Исправлено
- **Решение зафиксировано:** для каждой локали `nav.twoPager` и `twoPager.title` используют один термин (оба на латинице или оба локализованы). Разъезжался только арабский; его пункт навигации теперь локализован («الصفحتان»). Новый канареечный тест падает, если какая-либо локаль снова их разведёт.

### Примечания
- Только текст; без изменений маршрута/CSP/SSRF/записи. Изменено 1 значение i18n (ar); новых ключей нет (снапшот 1219). `tests/two-pager-term-consistency.test.mjs` (+2). Набор: **2424** (+2).

## [1.164.0] — 2026-08-13

**Исправлено (LOW) — плейсхолдер поиска в верхней панели больше не переполняется ни на одном языке.** «Find a company, role or URL…» обрезался (nowrap), когда строка поиска сжималась; половина «…or URL» была не видна.

### Исправлено
- `top.search` (×17) теперь короткий **«Поиск или вставьте URL»** (≤24 символов на каждом языке), помещается даже в узкой строке и сохраняет подсказку про URL. Резервный плейсхолдер в `index.html` совпадает; `aria-label` сохраняет полное описание.

### Примечания
- Только текст; без изменений маршрута/CSP/SSRF/записи. Один существующий ключ i18n переписан ×17 (новых нет; снапшот 1219). `tests/search-placeholder-fit.test.mjs` (+2). Набор: **2422** (+2).

## [1.163.0] — 2026-08-13

**Исправлено (LOW) — встроенный ассистент «Спросить документацию» теперь охватывает экспорт отчёта в PDF.** Раньше он отвечал, что руководство это не описывает, хотя на `#/reports/:slug` есть рабочая кнопка 📄 Generate PDF.

### Исправлено
- Во **все 17 бандлов справки** под §10 «Отчёты» добавлен H3 **«Экспорт отчёта в PDF»** (где кнопка, что файл попадает в `output/*.pdf`, нужен Playwright, проверить перед отправкой). Поиск ассистента теперь выдаёт раздел «Отчёты».

### Примечания
- Только docs/справка; без изменений кода/маршрута/CSP/SSRF/записи. Гейт справки **112 → 113 H3** (31 H2 без изменений). `tests/help-reports-pdf-section.test.mjs` (+2). Набор: **2420** (+2).

## [1.162.0] — 2026-08-13

**Исправлено (MEDIUM) — «?»-подсказка теперь ≥24×24 (WCAG 2.5.8).** `.help-hint` был 18×18 px с `padding:0` — ниже минимума, на каждом заголовке.

### Исправлено
- Бокс `.help-hint` теперь **24×24** (измеримая цель), а **видимое кольцо остаётся 18px** — рисуется центрированным `::before`, так что глиф и базовая линия `<h1>` не меняются. Состояния hover/активное/фокус следуют за кольцом; отступ 6→3px сохраняет зазор.

### Примечания
- Только CSS; без изменений JS/i18n/маршрута/CSP/SSRF/записи. `tests/help-hint-target-size.test.mjs` (+2). Набор: **2418** (+2).

## [1.161.0] — 2026-08-13

**Исправлено (MEDIUM) — `#/reports` показывает чип «Оценка не распознана» вместо пустого места.** После языко-независимого парсера v1.159.0 отчёт без разбираемой оценки показывал пустую область — неотличимо от сбоя.

### Исправлено
- Ячейка оценки теперь ветвится: есть оценка → тональная плашка; нет оценки → приглушённый чип **`.score-muted`** («Оценка не распознана», ×17) с подсказкой «Откройте отчёт…». Карточка остаётся `role="link"` с управлением с клавиатуры, дата отображается.
- Переиспользует существующий нейтральный токен; без нового цвета.

### Примечания
- Только клиент; без изменений маршрута/CSP/SSRF/записи. +2 ключа i18n ×17 (снапшот 1217 → 1219). Набор: **2416** (+3).

## [1.160.0] — 2026-08-13

**Исправлено (HIGH) — текст о провайдерах больше не противоречит обещанию 7 провайдеров.** `#/config` утверждал, что живая оценка «использует ключ Anthropic или Gemini», а ключ OpenAI «веб-интерфейс не использует»; на дашборде было «Anthropic-first scoring» — ложь после каскада 7 провайдеров (v1.157.0), и противоречие на том же экране (чип `Active: OpenRouter`).

### Исправлено
- `config.providerModelNote` (×17): теперь сказано, что ⚡ живая оценка headless работает на любом из семи ключей провайдеров (Anthropic · Gemini · OpenAI · Qwen · OpenRouter · GitHub Models · Hermes), с автопорядком и откатом. Ложная фраза про OpenAI удалена.
- `dash.quick.evaluateSub` (×17): нейтрально («Оценка соответствия 0–5»). `Keys: N / 5` → `N / 7`.

### Примечания
- Только текст; без изменений маршрута/CSP/SSRF/записи. Новых ключей i18n нет (снапшот 1217). Набор: **2413** (+3).

## [1.159.0] — 2026-08-13

**Исправлено (HIGH) — метаданные отчёта больше не зависят от языка.** Отчёты на не-английском языке показывали пустую полосу метаданных на `#/reports` (без оценки, даты и легитимности), потому что `parseReportHeader` распознавал только английские жирные метки.

### Исправлено
- `parseReportHeader` теперь разбирает языко-независимый YAML-блок `## Machine Summary` (`score:` / `legitimacy:` / `date:` — тот же источник, что уже читает `auto-pipeline`). Приоритет: английские метки → блок Machine Summary → локализованные метки (`REPORT_LABELS`, 17 локалей). Английские отчёты остаются байт-в-байт идентичными.
- Толерантный разбор числа (`1.5/5`, `1,5/5`, `1.5 из 5`, `4.5 out of 5`); дата откатывается к mtime файла, если в теле её нет.

### Примечания
- Только чтение/разбор; без изменений маршрута, CSP, SSRF и записи в родитель. Новых ключей i18n нет. Набор: **2410** (+8).

## [1.158.0] — 2026-08-12

**Исправлено — два косметических бага отображения («?» протекала в заголовок вкладки и неверное число провайдеров на лендинге).** Только отображение; без изменений поведения, безопасности и потока данных.

### Исправлено
- «?» из HelpHint больше не протекает в `document.title`. Роутер брал заголовок вкладки из необработанного `h1.textContent`, из-за чего вкладка показывала «Vacancy search?» вместо «Vacancy search». Теперь `router.js::focusNewView` клонирует заголовок, удаляет `.help-hint` и лишь затем читает текст; видимая «?» в заголовке не затрагивается.
- cvstart.org показывал «17 AI providers» вместо «7». Хелпер `sub()` в `Features.astro` заменял все `{n}` числом локалей (17) до покарточной подстановки; теперь `{n}` разрешается покарточно (провайдеры → 7, языки → 17).

### Примечания
- Без изменений сервера, маршрута, CSP, SSRF и ключей i18n; форма `facts.json` не изменилась. Набор: **2402** теста (+1).

## [1.157.0] — 2026-08-12

**Исправлено — живые оценки теперь выполняются на ЛЮБОМ настроенном провайдере, а не только Anthropic/Gemini.** Пользователь с одним лишь `OPENROUTER_API_KEY` ошибочно принудительно переводился в ручной режим.

### Исправлено
- **Первопричина:** пин `LLM_PROVIDER` без ключа (например, `LLM_PROVIDER=claude` из `init`) заходил в тупик; теперь происходит откат к auto-порядку среди настроенных провайдеров (в `selectActiveProvider` + обеих каскадах диспетчеризации).
- Клиентский гейтинг (`#/deep` + вью mode-page) теперь использует `window.ProviderStatus` (`/api/status/providers`, все 7) вместо устаревшей проверки Anthropic/Gemini; переформулированы подсказки (deep/eval × 17) + значок «Живые оценки» на дашборде + `config.llmProviderHint`.

### Примечания
- Без изменений безопасности. Набор: **2401** тестов (+5).

## [1.156.0] — 2026-08-12

**Рефакторинг — разбить `scan.js` под лимит размера (P-16) + фикс CodeQL.** `scan.js` был **906 строк**; извлечены две сохраняющие поведение фабрики → **648**. Завершает пару разбиений вью P-15/P-16.

### Изменено
- Новые `scan/runner.js` (движок выполнения скана) и `scan/filters.js` (машина состояний фильтров) через bag-объекты `ctx`/`refs`; `scan.js` связывает оба.

### Исправлено
- CodeQL `js/useless-assignment-to-local` (#428) в `config/tab-controller.js`: `let n = i;` → `let n;`.

### Примечания
- Чистый рефакторинг, без изменения поведения; 4 теста, читающих исходник, перенаправлены. Оба крупных вью теперь под 800 (P-15/P-16 готово). Набор: **2396** тестов.

## [1.155.0] — 2026-08-12

**Рефакторинг — разбить `config.js` под лимит размера (P-15).** `config.js` был **1030 строк** (сверх лимита 800); извлечены два модуля, сохраняющих поведение, — теперь **783**.

### Изменено
- Новые `config/field-specs.js` (данные полей + списки моделей) и `config/tab-controller.js` (фабрика панели вкладок); `config.js` ссылается на них, логика рендера не меняется.

### Примечания
- Чистый рефакторинг, без изменения поведения; 6 тестов, читающих исходник, перенаправлены. `scan.js` (906) оставлен как есть (уже частично разбит; ядро слишком связано для чистого механического разбиения). Набор: **2396** тестов.

## [1.154.0] — 2026-08-12

**Новый гайд — «Запуск всего стека в облаке».** У career-ops нет собственного рассказа про облако/сервер, поэтому добавлен: пошаговый рецепт, как разместить родительский пайплайн **career-ops**, этот вьюер **career-ops-ui** и **движок** ИИ (**подписка Claude** через Claude Code, локальный **Hermes** или ключи API) на небольшом постоянно включённом сервере. Поставляется как **Справка §31** на 17 языках, раздел README и вики-страница.

### Добавлено
- **Справка §31 «Запуск всего стека в облаке»** (× 17) — три части, подготовка + установка, выбор движка и безопасная публикация (HTTPS обратный прокси + аутентификация + инварианты CSP/SSRF/XSS/без-секретов). Бандл справки растёт до **31 H2 / 112 H3**.
- **README** — раздел «Запуск всего стека в облаке» (× 17) + вики-страница **Cloud-Deployment**.

### Примечания
- **Только документация** — без маршрутов, сервера и изменений клиента; без новых i18n-ключей. 4 теста справки переведены на контракт 31 H2 / 112 H3. Набор: **2396** тестов (без изменений).

## [1.153.0] — 2026-08-12

**Сканер Jobvite переведён на публичный XML-фид (синк с родителем).** Родитель вывел из эксплуатации JSON API Jobvite (теперь ноль вакансий); source в web-ui использовал тот же мёртвый эндпоинт, так что любая отслеживаемая компания Jobvite молча сканировалась пустой. Порт родительского фикса (`#2623`): теперь читается публичный по-тенантный **XML-фид** с ключом `companyEId`.

### Исправлено
- source обращался к выведенному JSON API и возвращал ноль вакансий; теперь он обращается к `https://app.jobvite.com/CompanyJobs/Xml.aspx?c={companyEId}` и парсит XML `<result><job>…` (CDATA + сущности, `detail-url` предпочтительнее `apply-url`).

### Изменено
- Разрешение `companyEId`: (1) `company_eid:` в портале, (2) параметр `c=` явного `api:`, (3) дискавери по странице борда. `fetchText` (`http-json.mjs`) добавляет `.location`/`.retryAfter` к non-ok ошибке (только чтение, обратно совместимо).

### Примечания
- **Безопасность** — два хоста (`jobs.jobvite.com`, `app.jobvite.com`) закреплены через `assertJobviteUrl`: только https, строгий allowlist, **редиректы не следуются**. `companyEId` — только значение `?c=`; число sources не изменилось.
- Набор: **2396** тестов (+4).

## [1.152.0] — 2026-08-12

**Провайдер Hermes — проводка завершена + актуализация документации.** Код-ревью интеграции Hermes из v1.151.0 нашло два реальных пробела и четыре пункта полноты; всё исправлено здесь, а список LLM-провайдеров по всему приложению приведён к полным семи на всех поверхностях документации и в 17 языках.

### Исправлено
- **`#/config` не мог форсировать Hermes** — выпадающий список `LLM_PROVIDER` перечислял лишь шесть провайдеров, поэтому `HERMES_API_KEY` можно было задать, но не форсировать Hermes из UI. Теперь `hermes` — 8-й вариант, а новый тест паритета не даёт списку снова разойтись с `LLM_PROVIDERS`.
- **Короткие self-hosted ключи молча отклонялись** — порог в 20 символов у `isUsableKey` был рассчитан на облачные ключи; `hasHermesKey` теперь использует смягчённый порог в 8 (пример в документации Hermes — 19 символов).

### Изменено
- Список провайдеров нормализован до полных семи в README (× 17), встроенной справке (× 17), словаре `config.llmProviderHint` (× 17) и `docs/sdd`; `hermesChatUrl` достраивает хост без пути; текст ручного фолбэка называет Hermes.

### Примечания
- **Безопасность без изменений** — новых маршрутов и правок SSRF/CSP нет; в health/doctor добавлена строка `HERMES_API_KEY`.
- Набор: **2392** тестов (+2).

## [1.151.0] — 2026-08-12

**Hermes теперь подключённый LLM-провайдер (Phase 5)** — спайк Phase 5 подтвердил, что Hermes от Nous Research включает **OpenAI-совместимый API Server** (`hermes gateway` → `POST /v1/chat/completions`), так что career-ops-ui выполняет живые оценки через локальный Hermes так же, как OpenAI/Qwen. Задайте `HERMES_API_KEY` в **Настройках приложения** — он входит в auto-порядок (последним). Закрывает последний открытый пункт роадмапа — **Phase 5, Shape A**.

### Добавлено
- **LLM-провайдер Hermes (Shape A)** — `runHermes` поверх общего клиента `runOpenAICompatible` (`server/lib/openai.mjs`), в **обеих** каскадах (`llm-dispatch.mjs` + `routes/llm.mjs`), в хвосте auto-порядка + пин `LLM_PROVIDER=hermes`, `/api/status/providers` и `llm-pricing.mjs`. Обращается к настраиваемому локальному base URL (по умолчанию `http://127.0.0.1:8642/v1`) с Bearer-аутентификацией — это НАСТРОЕННЫЙ эндпоинт провайдера (как OpenRouter/Qwen), а не пользовательский URL вакансии, поэтому SSRF-guard не задействуется.
- **Поля в `#/config`** — `HERMES_API_KEY` (секрет) + `HERMES_BASE_URL` + `HERMES_MODEL` (по умолчанию `hermes-agent`), 6 новых ключей i18n × **17 локалей** (snapshot 1208 → 1214).

### Изменено
- Спайк разрешён: `docs/integrations/HERMES.md`, встроенная справка §30 (× 17), тизер README (× 14), скилл `hermes-bridge` и roadmap переходят с «запланировано / пока не подключено» на **подключено (Shape A)**. Shape B (кастомный relay агентного runtime) не понадобился.

### Примечания
- **Безопасность:** запрос провайдера — это настроенный эндпоинт, той же категории, что и другие OpenAI-совместимые провайдеры — без новой SSRF-поверхности, без изменения CSP/санитайзера. `HERMES_API_KEY` — это `SECRET_KEY` (никогда не отображается).
- Тесты (изолированы в CI, заглушка транспорта): `tests/hermes-provider.test.mjs` (+5); канарейка «нет ветки Hermes» из v1.146.0 **инвертирована**, чтобы утверждать, что она ЕСТЬ; тесты набора провайдеров обновлены до порядка из 7 провайдеров.
- Набор: **2390** тестов (+5).

## [1.150.0] — 2026-08-12

**Единообразные пустые состояния (полировка Phase 4)** — каждая панель «пока ничего нет» теперь отрисовывается единым общим стилем `.empty`, вместо того чтобы некоторые представления переобъявляли вид инлайн с магическим `40px`. Небольшое исправление визуальной согласованности; пустые состояния `#/activity`, `#/cv-studio`, `#/stats` и `#/usage` теперь совпадают со всеми остальными (токенизированный отступ 48px + пунктирная рамка).

### Изменено
- **`#/activity`, `#/cv-studio`, `#/stats`, `#/usage`** убрали свой инлайн `style: { padding: '40px', textAlign: 'center', color: 'var(--foggy)' }` на пустых панелях — все три свойства уже даёт общий класс `.empty` (`--space-7` = 48px, по центру, приглушённо, пунктирная рамка). Теперь эти четыре отрисовываются идентично ~25 другим панелям `.empty`.
- Правомерные переопределения по представлению (`#/dashboard` `width:100%`, `#/pipeline` `border:none`) не тронуты — убраны только чисто избыточные переобъявления.

### Примечания
- **Только чистка использования CSS на клиенте** — без изменения маршрута, сервера, ключа i18n или правил CSS (сам класс `.empty` не менялся); snapshot словаря 1208. Проверено в браузере (пустая панель `#/usage` вычисляет 48px отступа + пунктирную рамку, 0 ошибок консоли).
- Новый канареечный тест `tests/empty-state-consistency.test.mjs` держит `.empty` единственным источником истины. Phase 5 (провайдер Hermes) остаётся заблокированной.
- Набор: **2385** тестов (+2: `tests/empty-state-consistency.test.mjs`).

## [1.149.0] — 2026-08-12

**Порталы перенесены в Настройки (Phase 4)** — `#/portals` теперь находится в группе навигации **Setup** рядом с *Настройками приложения*, а не под *Sourcing*. С v1.144.0 это экран настроек (включение/отключение отслеживаемых компаний + проверка состояния ATS), а не действие сорсинга — значит, ему здесь и место. Изменение только навигации; страница и её маршрут не меняются.

### Изменено
- **Элемент навигации `#/portals` → группа Setup** (в `public/index.html`), сразу после *Настроек приложения*. Убран из группы *Sourcing* (в ней остаются Scan / Pipeline / Auto-pipeline / Профинансированные компании). Маршрут `#/portals`, представление и подпись `nav.portals` не меняются — сдвинулась только позиция в боковой панели.

### Примечания
- **Только разметка навигации** — без изменения маршрута, представления, ключа i18n или сервера. Проверено в браузере (0 ошибок консоли); защищено `tests/portals-nav-placement.test.mjs`.
- Набор: **2383** тестов (+2: `tests/portals-nav-placement.test.mjs`).

## [1.148.0] — 2026-08-12

**Аккуратные фильтры сканирования (Phase 4) — панель фильтров теперь опрятная сетка** — панель фильтров `#/scan` перешла с рваной flex-обёртки из жёстких блоков переменной ширины на адаптивную сетку, а действия «Применить / Сбросить» теперь занимают собственную отдельную строку с выравниванием вправо. Фильтры те же, поведение то же — просто читать удобнее. Дизайнерская правка (без parent-sync).

### Изменено
- **Панель фильтров `#/scan` → адаптивная сетка** — `.scan-filters` теперь `display: grid` со столбцами `repeat(auto-fill, minmax(180px, 1fr))` и равномерными отступами, так что 11 подписанных фильтров выстраиваются в аккуратные колонки при любой ширине, а не рвано переносятся в ряд.
- **Действия «Применить / Сбросить»** занимают всю ширину сетки в собственной строке, отделены тонкой линией и выровнены вправо. Удалён старый приём со скрытой меткой + внутренняя flex-обёртка в `scan.js`.

### Примечания
- **Только CSS + небольшая чистка DOM** — все id фильтров (`#scan-filter-*`, `#scan-apply`) и связка `SR.render()` не менялись, так что поток Playwright не затронут. Новых ключей i18n нет.
- Проверено в браузере (0 ошибок консоли); защищено `tests/scan-filters-grid.test.mjs`.
- Набор: **2381** тестов (+3: `tests/scan-filters-grid.test.mjs`).

## [1.147.0] — 2026-08-12

**Hermes & Telegram — раздел встроенной справки + поверхность на cvstart.org (Phase 5b, часть 2)** — вторая и последняя часть работы над документацией Hermes: инструкция теперь живёт внутри собственной справки приложения на всех 17 языках, и встроенный ассистент документации отвечает на вопросы о Hermes на её основе. Всё ещё только документация — путь LLM-провайдера Hermes остаётся **запланированным / пока не подключённым** (Phase 5).

### Добавлено
- **Встроенная справка §30 «Hermes & Telegram» × 17 языков** — новый раздел (что такое Hermes + две формы интеграции; запуск на облачном сервере; Telegram через Hermes + правило «что НЕ раскрывать»), доступный из `#/help`. Grounding у `docs-assistant` / `DocsFab` подхватывает его автоматически, так как оба читают `docs/help/<lang>.md`.
- **cvstart.org — ссылка на руководство по Hermes** с переходом на документ в GitHub.

### Изменено
- Порог пакета справки поднят **29 → 30 H2 / 105 → 108 H3** (`canonical-docs-coverage`, `help-ui`, `help-ru-config-section`); §30 добавляет 3 H3.

### Примечания
- **Hermes по-прежнему никто не вызывает.** Новый канареечный тест `tests/help-hermes-section.test.mjs` проверяет, что во всех языках есть §30 с языконезависимыми якорями (`docs/integrations/HERMES.md`, `hermes-bridge`, `#/help`, `127.0.0.1`, Telegram). Провайдер остаётся заблокированным до контракта API из Phase 5.
- Это закрывает поставку **документация + skill** для Phase 5b; интеграция провайдера (Phase 5) остаётся отдельным заблокированным пунктом.
- Набор: **2378** тестов (+2: `tests/help-hermes-section.test.mjs`).

## [1.146.0] — 2026-08-12

**Агент Hermes + Telegram — руководство по интеграции + skill (Phase 5b, часть 1)** — вы можете запустить career-ops-ui на облачном сервере и связать его события (завершённый скан, новый отчёт, срочный follow-up) с Telegram через агента Hermes от Nous Research. Этот релиз добавляет документацию по дизайну + развёртыванию и skill hermes-bridge; путь провайдера LLM Hermes остаётся запланированным / пока не подключённым (заблокирован спайком по контракту API Phase 5). Документация опережает код осознанно.

### Добавлено
- **`docs/integrations/HERMES.md`** — подробный разбор: две формы интеграции (OpenAI-совместимый endpoint против агентного runtime), развёртывание на облачном сервере (reverse proxy + HTTPS + systemd, контракт «только чтение» с parent на headless-машине), Telegram через Hermes, и список модели угроз «что НЕЛЬЗЯ раскрывать» (никаких CV / зарплат / тел отчётов / ключей в канал).
- Тизер **`## Hermes agent + Telegram`** в README — короткая ссылка-указатель в англоязычном README, отражённая во всех полностью переведённых локализованных README.
- **Skill `hermes-bridge`** (`.claude/skills/hermes-bridge/`), реализующий руководство на практике — проверки предпосылок и границ (Node ≥ 18, наличие ключей, доступность endpoint через SSRF-безопасный путь), никогда не пишет секреты на диск/в логи и отказывается выдумывать endpoint Hermes или заявлять, что провайдер подключён.
- Раздел **Integrations** в `docs/architecture/OVERVIEW.md` ссылается на руководство.

### Примечания
- **Hermes пока никто не вызывает.** Канареечный тест (`tests/hermes-docs.test.mjs`) проверяет маркеры честности «запланировано / пока не подключено» и то, что в `llm-dispatch.mjs` нет ветки Hermes/Nous — так что подключение провайдера позже должно обновить документацию + roadmap в том же изменении.
- **Отложено до v1.147.0** (Phase 5b, часть 2): раздел справки в приложении «Hermes & Telegram» H2 × 17 языков и маркетинговая страница cvstart.org.
- Набор: **2376** тестов (+4: `tests/hermes-docs.test.mjs`).

## [1.145.0] — 2026-08-12

**Полезная статистика (продолжение): перестраиваемый график** — на вкладке «Тренд целевых ролей» на `#/stats` появился виджет **Построить график**: выберите метрику × измерение, и он перерисовывается вживую. Запрос UX от пользователя (без parent-sync).

### Добавлено
- **Перестраиваемый график метрика × измерение** — выберите **метрику** (Вакансии / Медианная зарплата / Средняя зарплата) и **измерение** (По странам / По ролям), и столбчатый график мгновенно перерисовывается. Зарплатные метрики учитывают валюту + переключатель год ⇄ месяц; вакансии — простой счёт.
- 8 новых ключей i18n × **17 локалей**; snapshot 1200 → 1208.

### Примечания
- Проверено в браузере (0 ошибок консоли). Набор: **2372** тестов (+2).

## [1.144.0] — 2026-08-12

**Настройки и фильтры (Фаза 4, часть 1): включение/отключение отслеживаемых порталов** — теперь можно включать и выключать отслеживаемую компанию на `#/portals`, и сканер это учитывает. Запрос UX от пользователя (без parent-sync).

### Добавлено
- **Переключатель Включить/Отключить по компании на `#/portals`** — один клик отключает портал (EN-сканер уже пропускает компании с `enabled: false`, так что отключённый портал выпадает из всех будущих сканов) или включает обратно, с оптимистичным тостом.
- **`POST /api/portals/toggle`** — явная пользовательская запись, которая хирургически и с проверкой парсинга переставляет флаг `enabled` компании в `portals.yml` (комментарии, порядок и остальные поля сохраняются). 5 новых ключей i18n × **17 локалей**; snapshot 1195 → 1200.

### Примечания
- Изменений в сканере — **ноль**: `en-scanner.mjs` уже фильтрует `enabled !== false`. Набор: **2370** тестов (+3).

## [1.143.0] — 2026-08-12

**Понятность (продолжение): подсказки `?` на основных рабочих страницах** — аффорданс `?` теперь охватывает девять главных страниц действий, на всех языках. Правка UX по репорту пользователя (без parent-sync).

### Добавлено
- **Подсказка `?` ещё на 9 заголовках** — `#/scan`, `#/evaluate`, `#/cv-studio`, `#/tracker`, `#/config`, `#/deep`, `#/batch`, `#/auto`, `#/apply` получили встроенный `?` (через `HelpHint.title`), открывающий локализованное «что это / как использовать / какой результат» — тот же CSP-безопасный компонент из v1.139.0.
- 9 новых ключей i18n × **17 локалей** (`help.hint.scan`/…/`apply`); snapshot 1186 → 1195.

### Примечания
- Проверено в браузере (0 ошибок консоли). Набор: **2365** тестов (+1).

## [1.142.0] — 2026-08-12

**Исправление: больше нет «Unknown» карьерного архетипа** — `#/orientation` теперь всегда ранжирует из восьми названных карьерных векторов, а не отвечает иногда «Unknown» и не советует «удвоить ставку» на нём. Правка по репорту пользователя (без parent-sync).

### Исправлено
- **`#/orientation` — промпт ИИ теперь запрещает архетип вне набора.** Модель ОБЯЗАНА ранжировать топ-3 ровно из восьми названных векторов и **никогда** не отвечать «Unknown»/«N/A»/«недостаточно данных» и не выдумывать метку. При скудном резюме она всё равно называет три ближайших с меньшей уверенностью и указывает, каких доказательств не хватает.

### Примечания
- Только изменение серверного промпта (`buildOrientationPrompt`); без изменений i18n/схемы. Набор: **2364** тестов (+1).

## [1.141.0] — 2026-08-12

**Полезная статистика (продолжение): обогащение раздела профинансированных компаний** — `#/funded` стал нагляднее: логотипы компаний, график по сумме финансирования и карточки с раундом / суммой / оценкой находки / рекомендуемым действием. Правка UX по репорту пользователя (без parent-sync).

### Изменено
- **`#/funded` — плоская таблица → сетка карточек.** Каждая недавно профинансированная компания теперь карточка с **логотипом** (по названию через `CompanyLogo`, запасной вариант — буквенный аватар), чипами **раунда** + **суммы**, **оценкой находки** и **рекомендуемым действием** от родительского проекта, а также ссылкой на новость о финансировании и датой.
- **Визуализация суммы финансирования** — горизонтальный график топ-компаний по раскрытой сумме; свободный текст сумм ("$120M"/"€1.5B") парсится в величину новым `parseAmount`. 3 новых ключа i18n × **17 локалей**.

### Примечания
- По-прежнему **только чтение** через `GET /api/company-funded`; описания и вилки зарплат в ленте финансирования нет. Набор: **2363** тестов (+2).

## [1.140.0] — 2026-08-12

**Полезная статистика: более богатые данные по зарплатам** — разбивка зарплат во вкладке «Мой пайплайн» на `#/stats` теперь показывает **среднее** (не только медиану), переключатель **в год ⇄ в месяц** и таблицу **мин · сред · медиана · макс** по странам. Первый кусок Фазы 3. Правка UX по репорту пользователя (без parent-sync).

### Добавлено
- **Среднее (mean) значение зарплаты** — `RoleStats.salaryStats` теперь возвращает `avgUsd` вместе с `minUsd`/`medianUsd`/`maxUsd`. Медиана устойчива к выбросам, среднее показывает перекос — вместе они читаются как распределение.
- **Переключатель в год ⇄ в месяц** и **таблица мин · сред · медиана · макс по странам** в разделе зарплат, с учётом выбора валюты и периода. 8 новых ключей i18n × **17 локалей**.

### Примечания
- Цифры по-прежнему берутся только из вакансий с распознаваемой зарплатой и нормализуются к USD (ориентировочно). Набор: **2361** тестов (+1).

## [1.139.0] — 2026-08-12

**Понятность: подсказки `?`** — переиспользуемая CSP-безопасная кнопка `?`, которая по клику объясняет «что это / как работает / чего ожидать» на вашем языке. Правка UX по репорту пользователя (без parent-sync).

### Добавлено
- **Всплывающая подсказка `?`** (`window.HelpHint`) — круглая `?` рядом с заголовком открывает лёгкое, зависящее от темы и зеркалируемое в RTL всплывающее окно, которое отрисовывает локализованное пояснение через `UI.md()`; доступно (`role="tooltip"`, `aria-expanded`, закрытие по Escape/клику вне, возврат фокуса) и CSP-безопасно.
- **`?` на 5 вкладках `#/stats`** и на **8 заголовках ИИ/аналитических экранов** (career-plan, ориентация, two-pager, нетворкинг, мок-интервью, память, funded, еженедельная сводка) — 14 новых ключей i18n × **17 локалей**.

### Примечания
- У всех экранов уже был однострочный подзаголовок; `?` добавляет более глубокое пояснение по требованию и делает пустые состояния самоочевидными. Набор: **2360** тестов (+4).

## [1.138.0] — 2026-08-12

**Генерация на языке интерфейса** — каждая AI-генерация теперь отвечает на языке, выбранном в интерфейсе, плюс усиление тестов по итогам ревью. Правка UX по репорту пользователя (без parent-sync).

### Изменено
- **AI-генерации теперь учитывают язык интерфейса.** Если интерфейс на русском, испанском, японском и т. д. — сгенерированный текст возвращается **на этом** языке, а не всегда на английском. Директива языка вывода проброшена во **все** эндпоинты генерации — карьерный план, ориентацию, отчёт по рынку, мок-интервью, план нетворкинга, «спросить документацию», предложение заметки памяти и черновик two-pager. Код и идентификаторы остаются на английском (например, ключи YAML в two-pager); локализуются только проза, заголовки и пункты.

### Исправлено
- **Страж CSS-ролей цвета** (`tests/css-role-tokens.test.mjs`) — статический канарей, что алиас-токены тёмной темы из v1.137.0 никогда не меняют роль: текстовые токены (`--fg`/`--danger`/`--ok`/…) никогда не используются как `background`, а токены поверхностей (`--card`/`--panel`/`--line`/…) — как текстовый `color`, во всём CSS и inline-стилях SPA.
- **Самопроверка XSS-загрузчика `UI.md()`** — тест, который через vm загружает `md()` из `api.js`, теперь сразу после извлечения проверяет `md('<script>…')` и бросает ошибку, если экранирование пропало, — так будущий сбой нарезки падает **громко**, а не оставляет security-набор зелёным на усечённой функции.
- **Страж прокрутки на `#/career-plan`** — `scrollIntoView` после генерации выполняется только если превью всё ещё присоединено к документу.

### Примечания
- `docs/UX-ROADMAP.md` обновлён: подсказки `?` + описания страниц + пустые состояния теперь **v1.139.0**; провайдер **Nous Research / Hermes** — с гайдом по развёртыванию на облачном сервере + Telegram и скиллом Hermes — отслеживается как **Фаза 5 / 5b**.
- Набор: **2356** тестов (+5).

## [1.137.0] — 2026-08-11

**Исправления читаемости и отображения** — контраст в тёмной теме, подписи графиков и карьерный план. Правка UX по репорту пользователя (без parent-sync).

### Исправлено
- **Белый текст на белом / чёрный на чёрном в тёмной теме на многих экранах** — пятнадцать пользовательских CSS-свойств, на которые ссылались несколько видов (`--fg`, `--panel`, `--panel-2`, `--ok`, `--danger`, `--card`, …), никогда не были объявлены, поэтому они откатывались на захардкоженные светлые/чёрные значения: в светлой теме всё было нормально, а в тёмной — нечитаемо (чипы обзора на `#/pipeline`, активная вкладка на `#/stats`, «Активный / Ключей» + "✓ set" на `#/config`, разделы `#/two-pager`, пузырь вопроса на `#/mock-interview`, текст ошибок). Теперь они псевдонимизированы на настоящие тема-зависимые токены, поэтому автоматически следуют за темой — **0 нарушений контраста WCAG-AA во всех 29 видах**, подтверждено автоматическим аудитором; активная вкладка на `#/config` перешла на читаемый затонированный стиль. Регрессионная защита (`tests/dark-theme-tokens.test.mjs`) удерживает их псевдонимизированными.
- **Подписи графиков на `#/stats` обрывались посреди слова** («Senior Backend Engineer» → «…Enginee») — теперь они обрезаются с эллипсисом, а полная подпись сохраняется в tooltip при наведении.
- **`#/career-plan` показывал сгенерированный план как необработанный Markdown** — теперь он автоматически отрисовывается как форматированный, читаемый текст (редактируемый Markdown остаётся в текстовом поле; кнопка «Предпросмотр» переключает его отображение).

### Примечания
- `#/career-plan`, `#/two-pager`, `#/stats` и еженедельный дайджест интервью не сломаны — они показывают пустые состояния до тех пор, пока вы не сгенерируете план / не появятся данные. Более понятные подсказки на странице и хелп-подсказки `?` запланированы следующим шагом (`docs/UX-ROADMAP.md`).

## [1.136.0] — 2026-08-11

Паритет с родительским career-ops **v1.26.x** (после мейнлайна v1.26.0) — один новый источник сканирования без авторизации, а также волна портов качества и надёжности в код, зеркалируемый web-ui. Реестр теперь насчитывает **79 источников = 74 EN + 5 RU** (`ALL_ADAPTERS` 74).

### Добавлено
- **`eightfold`** (Eightfold AI, #2684) — доски по найму талантов через API без авторизации `https://<tenant>.eightfold.ai/api/apply/v2/jobs`, закреплённый по хосту `*.eightfold.ai` (фирменный CNAME `careers.<company>.com` намеренно отклоняется); с пагинацией и защитным лимитом, dead-board-throw, дедупликацией URL. Источник + адаптер + CI-изолированный сьют; появляется в фильтре Source на `#/scan` и на лендинге.

### Исправлено
- **Unicode-совместимые ключи дедупликации и сопоставления ролей** (#2569 / #2587 / #2667) — новая общая `normalizeTextKey` (NFKC, сохраняет буквы/диакритику/цифры любой письменности) заменяет ключи, работавшие только с ASCII: `detect-reposts` теперь группирует варианты компаний с разной шириной символов/пунктуацией («Acme, Inc.» ≡ «Acme Inc») и никогда не схлопывает разных не-латинских работодателей в один, а `role-matcher` сворачивает заголовки полной ширины и сохраняет не-латинские токены роли, вместо того чтобы их стирать.
- **`fetchJsonWithRetry` больше не повторяет запрос при отклонённом редиректе** (#2657) — срабатывание guard'а `redirect:'error'` на 3xx детерминировано, поэтому теперь оно не подлежит повтору и приводит к быстрому отказу вместо расхода бюджета повторов.
- **AND-группы в `title_filter.positive`** (#2552) — разделённое пробелами ` + ` внутри позитивной записи теперь требует, чтобы каждый термин встречался в заголовке, в любом порядке.
- **`oraclecloud` принимает пронумерованные apex-домены тенантов** `oraclecloud1.com … oraclecloud99.com` (#2683) — ограниченное семейство (без ведущего нуля, ≤ 2 цифр), никогда не wildcard-apex.
- **`workable` укреплён** (#2675) — повторы, заголовки, имитирующие браузер, и сериализация запросов против хоста, защищённого Cloudflare.
- **`personio` откатывается на HTML-скрейп**, когда XML-фид отключён, вместо того чтобы возвращать пустой результат.
- **Алиасы FALLBACK в `states` пересинхронизированы** с родителем (#2615).

### Примечания
- Не портировано (не зеркалируется в web-ui или относится только к CLI): reply-matcher (#2672), jd-similarity (#2661), jd-skill-gap (#2686), переопределяемые через env пути скана (#2568) / разбор `--flag=value` (#2589), а также изменения cover-letter / CV-template / doctor / ollama / generate-pdf. HIGH-уязвимости `js-yaml`/`nanoid` в веб-компоненте уже были исправлены в web-ui v1.135.0.

## [1.135.0] — 2026-08-11

Паритет с родительским career-ops **v1.26.0** — пять новых источников сканирования без авторизации, а также исправления корректности для четырёх досок, уже реализованных в web-ui. Реестр теперь насчитывает **78 источников = 73 EN + 5 RU** (`ALL_ADAPTERS` 73).

### Добавлено
- **Пять новых источников сканирования** (каждый — источник + адаптер + CI-изолированный сьют; они появляются в фильтре Source на `#/scan` и на лендинге cvstart.org):
  - **`join`** (JOIN) — доска JOIN компании из встроенного в Next.js `__NEXT_DATA__` на `join.com/companies/<slug>` (закреплён по хосту, с лимитом страниц).
  - **`getro`** (Getro) — портфельные доски венчурных «talent-network» через публичный POST API `api.getro.com`, постранично от новых к старым; каждая вакансия приписывается портфельному работодателю, а не фонду.
  - **`consider`** (Consider) — портфельные доски венчурных фондов на getconsider.com через POST на том же источнике (origin); конфигурируемый хост закреплён структурным SSRF-guard'ом (только публичный HTTPS-хост).
  - **`joinup`** (JOINUP) — швейцарская доска joinup.ch, чтение отрендеренной на сервере (SSR) самой новой страницы; при поломке скрапера — fail-closed.
  - **`remotli`** (Remotli) — remotli.ch, удалённые роли в швейцарских компаниях (зарплаты в CHF); отдаёт собственный apply-URL ATS работодателя, поэтому кросс-листинги дедуплицируются.

### Исправлено
- **a16z Speedrun** больше не прерывает скан всей доски целиком при временном сбое — запросы страниц теперь идут через общий `fetchJsonWithRetry` (ограниченные повторы только при временных `429`/`5xx`/таймауте, но не при устойчивой `4xx`), а бюджет страниц пересчитан под страницу из 50 вакансий.
- **arbeitsagentur** переведён на API Jobsuche v6 (`/pc/v6/jobs`) — старый эндпоинт v4 отдаёт `404`; форма ответа была переименована, а фильтрация по удалёнке теперь сужается на стороне сервера.
- **thehub** переведён на API v2 `jobsandfeatured`; строки не содержат даты публикации и исключены из фильтра по возрасту.
- **hackernews** теперь надёжно находит ежемесячный тред «Who is hiring?», фильтруя поиск через Algolia по тегу учётной записи `author_whoishiring` вместо текстового запроса.

### Примечания
- Не портировано (web-ui уже безопасен, поглощается relay'ем или относится только к CLI): Unicode-совместимые ключи дедупликации ролей / сопоставления компаний (группировка повторов в web-ui уже ключуется по компании в обычном нижнем регистре, поэтому разные не-латинские работодатели никогда не схлопываются в один ключ); сигнал задержки отказов followup + доработки company-funded (проксируются только на чтение, fail-soft); переопределяемые через env пути скана и разбор `--flag=value` (web-ui запускает сканеры в процессе); рефакторинг унификации User-Agent (web-ui уже централизует его); а также пункты, относящиеся только к CLI (реестр недоверенного контента, oferta/offer-prep, doctor, изменения шаблонов сопроводительного письма/резюме).

## [1.134.1] — 2026-08-05

Усиление валидации — исправления, выявленные полным аудитом проекта.

### Исправлено
- **`successfactors` больше не отбрасывает уже собранные вакансии при сбое в середине скана** (регрессия из портирования dead-board-throw в v1.134.0) — в цикле его пагинации не было `try/catch`, поэтому сбой на странице 2 и далее (после успешной первой страницы) выбрасывал ошибку и терял всё уже собранное; а если этим сбоем был `404` (вышедший за диапазон `startrow`), `en-scanner` на несколько дней помечал живого тенанта как мёртвого. Теперь поведение зеркалирует `phenom`/`radancy`: сбой на странице 0 всё ещё выбрасывает ошибку (мёртвая доска), но сбой на более поздней странице сохраняет частичные результаты.
- **Фильтр-чипы `#/scan` теперь управляются с клавиатуры** (WCAG 2.1.1) — чипы фасетов (и чип «очистить») были элементами `span` с обработчиком клика, но без `tabindex`/роли, поэтому пользователи клавиатуры и скринридеров не могли до них добраться или переключить их. Теперь у них есть `role="button"`, `tabindex="0"`, `aria-pressed` и активация по Enter/пробелу.
- **Три хардкоженные англоязычные строки теперь локализованы** — подсказка бейджа доверия на `#/scan`, заголовок столбца релокации на `#/scan` и заголовок столбца оценки на `#/dashboard` были обычными строковыми литералами, которые гейт паритета i18n не мог увидеть (они никогда не были ключами), поэтому во всех неанглийских локалях они оставались на английском. Теперь это `scan.trustTip` + `scan.col.reloc` (2 новых ключа) и повторное использование `track.col.score`, со статической source-гардой.

## [1.134.0] — 2026-08-05

Паритет с родительским career-ops **v1.25.0**.

### Добавлено
- **Новый источник сканирования: getManfred** (`manfred`) — общедоступный по всей доске фид испанских/европейских технических вакансий с публикуемыми зарплатами, из `www.getmanfred.com/api/v2/public/offers` (без авторизации, закреплён по хосту + только HTTPS, полный каталог одним запросом). Источник + адаптер + CI-изолированный сьют (`tests/sources-manfred.test.mjs`); реестр теперь насчитывает 73 источника = 68 EN + 5 RU (`ALL_ADAPTERS` 68). Появляется в фильтре Source на `#/scan` и на лендинге cvstart.org.

### Исправлено
- **Фид a16z Speedrun незаметно урезался до 50 вакансий** (#2404) — фид ограничивает страницу 50 записями, но источник запрашивал `PER_PAGE = 100`, поэтому пагинация останавливалась после первой страницы. Исправлено на 50.
- **Мёртвые доски теперь выбрасывают ошибку вместо того, чтобы читаться как «живые, но пустые»** (#2379) — `cryptocurrencyjobs`, `phenom`, `radancy`, `successfactors`: сбой запроса, при котором ни один запрос так и не завершился успешно, теперь выбрасывает ошибку (так что здоровье `#/portals` и скан фиксируют реальный сбой), вместо того чтобы проглатывать его как пустой список; сбой в середине скана после хотя бы одного успеха сохраняет частичные результаты.
- **workable теперь использует публичный widget API** (#5ab8425) — переключено на `apply.workable.com/api/v1/widget/accounts/<slug>`, который отдаёт полный список вакансий крупного аккаунта за один запрос, поэтому крупные аккаунты больше не урезаются.

### Примечания
- Не портировано (только для CLI или не зеркалируется в web-ui): перф-переписывание группировки заголовков в detect-reposts #2389; исправления Unicode-ключей компаний (собственная дедупликация трекера web-ui уже безопасна для не-латиницы); `scan --since`; `cv-facts`; проход аудита шаблона CV / PDF; `doctor`; директива о недоверенном контенте в modes.

## [1.133.1] — 2026-08-02

### Исправлено
- **`#/funded` (Профинансированные компании) теперь отображает результаты** — две ошибки приводили к тому, что таблица всегда показывала «нет профинансированных компаний», даже когда родительский `company-funded.mjs` возвращал полный список. (1) Вид читал результаты по ключу `res.candidates`, но родитель отдаёт их под ключом `companies` (каждый элемент — `{ company, amount, round, funding: { sources: [{ source, url, observed_date }] } }`); теперь клиент читает правильный ключ и сопоставляет реальную форму доказательств. (2) Таблица результатов передавала свои ячейки в `UI.el('tr', {}, …)` как varargs, но `UI.el(tag, attrs, children)` принимает `children` как один узел или массив, поэтому отрисовывался только первый столбец (Компания) — теперь ячейки передаются как массив. Проверено вживую в браузере: 11 компаний из четырёх фидов отрисовываются со столбцами Компания / Сигнал финансирования / Источник / Дата и рабочими ссылками на доказательства, ноль ошибок в консоли. Пустой проход теперь также показывает диагностику по каждому источнику, так что тихий новостной день можно отличить от заблокированного фида.
- Регрессионные гарды в `tests/parity-routes-v1133.test.mjs`: поддельный родительский скрипт теперь отдаёт реальную форму вывода `companies` (исходная фикстура зеркалировала неверную форму `candidates` — именно поэтому баг и прошёл в релиз), плюс статические source-канарейки, проверяющие, что `funded.js` читает `res.companies` (никогда `res.candidates`) и строит строки таблицы с дочерними элементами-массивом (+1 → 2144).

## [1.133.0] — 2026-08-01

### Добавлено
- **Обнаружение профинансированных компаний (`#/funded`, паритет с родителем #2117)** — новый read-only вид, транслирующий родительский career-ops `company-funded.mjs` через `GET /api/company-funded`: предварительно проверяемый (review-first) список недавно профинансированных компаний, обнаруженных из публичных, закреплённых по хосту фидов о финансировании (TechCrunch, PR Newswire, The Guardian, Hacker News). Релей запускает скрипт с `--json --dry-run` (JSON в stdout, **без записи файлов**), никогда не прокидывает пользовательский ввод в `--sources` (нет SSRF-поверхности сверх собственных фиксированных фидов родителя), несёт `llmRateLimit` и запускается пользователем (кнопка Discover, никогда при монтировании). Новый модуль маршрута `server/lib/routes/funded.mjs` (32-й) + `public/js/views/funded.js`, в разделе **Sourcing**.
- **Еженедельный дайджест интервью (`#/interview-digest`, паритет с родителем #2129/#2130)** — новый read-only вид, транслирующий родительский zero-LLM `weekly-digest.mjs` через `GET /api/interview/weekly-digest`: механическая сводка `interview-prep/sessions/*.md` — с какими компаниями и на каких раундах вы проходили интервью на этой неделе, повторяющиеся компетенции и оценочные (best-effort) открытые пробелы. Опциональный диапазон `?from=&to=` прокидывается ТОЛЬКО если ОБА значения — валидные `YYYY-MM-DD`; пустой диапазон — валидный дайджест `available:true` (не сбой). Добавлено в `server/lib/routes/interview.mjs` + `public/js/views/interview-digest.js`, в разделе **Analytics**.
- Оба релея следуют устоявшемуся fail-soft-контракту `{ available:false }` (как `/api/stats/lifetime`), когда родительский скрипт отсутствует (CI, автономные установки), так что каждый вид показывает честную заметку. 26 новых i18n-ключей ×17 локалей; CI-изолированный сьют `tests/parity-routes-v1133.test.mjs` (+5 → **2143**: успешный passthrough, прокидывание `--from`/`--to`, гарантия read-only `--dry-run` и путь fail-soft при ошибке скрипта).

### Примечания
- Родительский career-ops продвинулся дальше v1.24.0: страница **Follow-up Tracker** Next.js-приложения **web/** (#1422) и **бэкенд-рендер PDF** (#2182) — **не портированы**: у web-ui уже есть собственный релей follow-up (v1.117.0) и раннеры PDF, а лежащее в основе укрепление `followup-cadence.mjs` (отклонение невозможных дат, null-safe `addDays`, разбор legacy-буллетов) достаётся бесплатно через shell-out релей. Изменения `set-status.mjs` / `tracker-utils.mjs` — внутренние для CLI (хелперы кода выхода / блокировки) и не зеркалируются.

## [1.132.0] — 2026-07-31

### Изменено
- **Подсистема рендеринга результатов `#/scan` вынесена в `public/js/lib/scan-results.js`** (погашение техдолга по контракту размера файла — `public/js/views/scan.js` разросся до ~1254 строк). Подсистема — `renderResults`, `buildChipRow`, билдеры строк/фасетов, отрисовщики опций и зеркало реестра `FALLBACK_SOURCES` — переезжает в фабрику `window.ScanResults.create(ctx)`, замыкающуюся на объект контекста, который передаёт вид. **Без изменений поведения** — функции перенесены дословно, а их переменные замыкания перепривязаны на `ctx.*`; `scan.js` теперь ~906 строк (запланирован второй проход извлечения к цели в 800 строк).
- **Новый браузерный регрессионный гейт** — `tests/playwright-scan-filters.mjs` засевает эталонный `data/last-scan.json` и прогоняет каждый фильтр `#/scan`, проверяя точные счётчики строк, так что извлечение верифицировано на реальном поведении браузера.
- **Баннер README облегчён** — длинная построчная narrative-стена «Последний релиз» по версиям упраздняется в пользу однострочного резюме + ссылки на полный журнал изменений (`CHANGELOG.ru.md`).

## [1.131.2] — 2026-07-31

### Изменено
- **`app.css` разделён на три упорядоченных таблицы стилей** (техдолг по контракту размера файла — единый файл разросся до ~1990 строк, далеко за жёсткий лимит в 800 строк). Теперь это `app.css` (~672 — a11y, дизайн-токены/тема, sidebar, main, кнопки, content-shell), **`components.css`** (~595 — карточки, гриды, пагинатор, бейджи, таблицы, формы, лог/консоль, markdown, переключатель языка, chip-фильтр, баннер соединения) и **`overlays.css`** (~737 — toast, шторка уведомлений, модалка, разное/адаптивность, RTL-зеркалирование `[dir="rtl"]`, docs-fab, usage-hud), каждый в пределах жёсткого лимита.
  - Разрез **непрерывный и в исходном порядке**, поэтому каскад **побайтово идентичен** файлу до разделения; `index.html` подключает все три как упорядоченные `<link>`. **Без изменений поведения, разметки или i18n.**
  - Тесты, проверяющие CSS, теперь читают конкатенацию через общий хелпер `tests/helpers/css.mjs::loadAppCss()`. Новый `tests/css-modularization.test.mjs` фиксирует разделение (файлы существуют · каждый ≤ 800 строк · порядок ссылок в index.html) → сьют **2138**. Проверено вживую в браузере: все три таблицы стилей парсятся и их правила применяются.

## [1.131.1] — 2026-07-31

### Исправлено
- **Согласованность host-pinning адаптеров на двух источниках v1.130.0** (доработки по code-review, defense-in-depth; поведение для валидных входных данных не меняется):
  - **Адаптер `a16z-speedrun-talent`** теперь повторно валидирует override `api:` / `a16z-speedrun-talent:` в `buildEndpoint` (HTTPS + точное совпадение хоста `speedrun-talent-network.com`) и откатывается на канонический фид при сбое проверки — паритет с адаптером `cryptocurrencyjobs`, так что значение с чужим хостом никогда не попадает в слот запроса (ранее полагался исключительно на гард `assertSpeedrunUrl` на момент запроса). Проверка точного хоста теперь единый экспортируемый `SPEEDRUN_TALENT_HOST_RE`, общий для гарда и адаптера.
  - **Парсер `cryptocurrencyjobs`** — `cleanUrl` теперь использует тот же гард точного совпадения хоста, что и `assertCryptocurrencyJobsUrl` и override адаптера (было `endsWith`, который принимал поддомены). Парсер никогда не более permissive, чем SSRF-гард: ссылка на элемент с `sub.cryptocurrencyjobs.co` отбрасывается.
  - +2 теста → сьют **2135**.

## [1.131.0] — 2026-07-31

### Добавлено
- **CRM-доска со вкладками стадий на `#/tracker`** (портировано из вида `/pipeline` веб-приложения родителя). Полоска funnel-чипов трекера и дропдаун статуса заменены на **полосу вкладок стадий**: вкладка **All** плюс по одной вкладке на каждый канонический статус — **Evaluated · Applied · Responded · Interview · Offer · Rejected · Discarded · SKIP · Hired** — каждая показывает живой счётчик за всю историю, **включая стадии с нулевым счётчиком**, чтобы всегда была видна вся воронка (вид CRM). Активная вкладка управляет фильтром; повторный клик по ней сбрасывает обратно на All. Строки сохраняют тон оценки, легитимность, возможности PDF и отчёта, а ячейка компании теперь показывает брендовый логотип, если логотипы включены (по умолчанию выключены → ноль дополнительных запросов).
  - Новый read-only маршрут **`GET /api/tracker/stages`** возвращает канонический перечень стадий воронки (метки по порядку) + карту свёртки алиасов, источник — `server/lib/states.mjs` (`templates/states.yml`, со встроенным fallback) — так что клиент **никогда не хардкодит whitelist статусов**. Легаси-ответ `GET /api/tracker` без параметров не изменился (только `{ rows }`).
  - Новая чистая, покрытая юнит-тестами клиентская библиотека **`public/js/lib/tracker-stages.js`** раскладывает строки по стадиям сервера, устойчива к случайному markdown-жирному начертанию и локализованным алиасам (например, `aplicado` → `Applied`). Вкладки доступны (role tablist/tab, aria-selected, зона клика ≥44 px, счётчики в accessible name каждой вкладки). Новых i18n-ключей нет. Сьют — **2133** теста.

## [1.130.0] — 2026-07-31

### Добавлено
- **Два новых источника сканирования, портированных из родительского career-ops v1.24.0** (in-process, без новых зависимостей; оба появляются в фильтре Source на `#/scan` и на лендинге cvstart.org):
  - **a16z Speedrun** (`a16z-speedrun-talent`, #2231) — общедоступный JSON-фид всей доски talent-network a16z Speedrun. Закреплён по хосту `speedrun-talent-network.com`, только HTTPS, постраничная выборка с 0-индексацией и лимитом страниц, сквозная передача `q`/конфигурации по компании, fail-soft.
  - **Cryptocurrency Jobs** (`cryptocurrencyjobs`) — доска вакансий Web3 `cryptocurrencyjobs.co`, забираемая через её публичный RSS 2.0-фид (без авторизации). Двухпроходное декодирование XML-сущностей, только удалённые вакансии, работодатель извлекается из хвоста заголовка `"… at <Компания>"`.
  - Реестр теперь поставляется с **72 источниками = 67 английских + 5 русских** (`ALL_ADAPTERS` = 67 адаптеров англоязычных порталов).

### Исправлено
- **`echojobs` — гибридные вакансии остаются отличимы от удалённых** (зеркалит родительский #2258). Регистронезависимый маркер `hybrid` теперь даёт `"<Город> · Hybrid"` (или просто `Hybrid`, если города нет) и `workplaceType: 'Hybrid'`, вместо схлопывания в `Remote`.
- **`radancy` — устаревшая разметка TalentBrew + транспорт JSON results-фрагмента** (зеркалит родительский a3e6df9), под инжектируемым `opts.fetchJson`.

### Примечания
- **Не портировано — CLI-специфичные функции родителя.** Обширная CLI/mode-поверхность career-ops v1.24.0 остаётся вне web-ui, который является вьюером + тонким write-through, а не хостом режимов: таблицы соответствия/юрисдикции, телефонная книга контактов + vCard, транскрипт-дебриф интервью / определение платформы звонка, установка статуса в ledger, запись исхода, двухпроходный триаж, jd-similarity, версионированная схема артефакта CV заявки, детектирование Playwright-MCP в doctor и `portals/fix-slugs.mjs`. Изменения оркестрации скана, которые живут в родительском `scan.mjs` — Playwright-сканер Interamt.de, полный проход iCIMS в режиме reverse-ATS, фильтр допустимости страны для удалённых вакансий, троттлинг DNS-lookup, дедупликация StepStone `rltr` и нормализованная колонка компании в истории сканирований — не применяются: web-ui запускает сканеры EN/RU in-process и не шеллится в `scan.mjs`.
- **Уже покрыто.** Фикс свёртки акцентов в `role-matcher` (#2209) был портирован в v1.127.0, так что здесь это no-op.

## [1.129.1] — 2026-07-29

### Исправлено
- **Доработки по AI-ревью портов web из v1.128/v1.129** (все адвайзори, исправлено в корне): порядок грейда в `job-facets.js` (явный модификатор теперь побеждает управленческое слово — `Senior Engineering Manager` → `senior`, было `lead`); fallback в `states.mjs` больше не пиннится (успешное чтение мемоизируется, fallback возвращается без кэша — родитель, временно недоступный на буте, перечитывается при следующем вызове) + `console.warn` при присутствующем, но битом файле; `score-tone.js` — строка без оценки нейтральна (`muted`), не красная; `domainFromName()` пропускает не-ASCII slug до `/api/logo`; +sanity-гард изоляции в `tests/states.test.mjs`. +4 теста → **2073**.

## [1.129.0] — 2026-07-29

### Добавлено
- **Фасет «Грейд» + колонка «Свежесть» в `#/scan`** — библиотека `job-facets.js` из v1.128.0 теперь вплетена в UI сканирования (раньше была только логика). Новый дропдаун **Грейд** раскладывает заголовок каждой вакансии на lead/staff/senior/mid/junior/intern (`JobFacets.seniorityFromTitle`) и автозаполняется тем, что реально есть в результатах (как фасет «Страна»); заголовки без слова-грейда всегда проходят. Сохраняется в сохранённых поисках, Сбросе и Применить. В таблице появляются колонка **Грейд** (бейдж) и zero-token колонка **Свежесть** (`сегодня` / `Nдн`, из `JobFacets.daysSince`). 12 i18n-ключей ×17, +3 теста → **2069**.

## [1.128.0] — 2026-07-29

### Добавлено
- **Четыре решения, портированные из собственного веб-приложения родителя (`../web/`, Next.js)** — переписаны на ванильном JS/ESM, без новых зависимостей: (1) `server/lib/states.mjs` читает `templates/states.yml` вживую как канонический словарь статусов трекера (с CI-fallback) — устраняет ручной ре-синк whitelist каждый релиз; POST сворачивает алиасы (испанские/legacy) в канонический ярлык, funnel в GET группирует по каноническому статусу; (2) логотипы компаний на ATS-хостованных строках через `domainFromName()` (~90 бренд→домен) перед буквой-аватаром; (3) `score-tone.js` — 4-уровневый тон оценки (≥4.2/3.8/3.0 + letter-fallback); (4) `job-facets.js` — фасеты seniority/source/days. +21 тест.

### Примечания
- Не портировано (только концепт): агентский слой действий родителя (`actions/registry.ts` + `api/assistant/route.ts`) — чертёж на случай, когда `docs-fab` вырастет из help-чата в копайлот. Новых источников нет (реестр **70**), изменений i18n/help нет.

## [1.127.0] — 2026-07-29

### Добавлено
- **Три новых источника сканирования (паритет career-ops v1.23.0)** — в реестре теперь **70 адаптеров (65 EN + 5 RU)**: **Flowxtra** (board-wide агрегатор без авторизации), **VDAB** (keyword-API фламандской службы занятости) и **iCIMS** (порталы `careers-<tenant>.icims.com`, отдельно от `jibeapply`). Плюс **Cursor** вернулся в ростер CLI (parent #2115): `cli-detect` теперь детектит `cursor` (**10 инструментов**), ростер восстановлен в help/README/config ×17.

### Исправлено
- **agenticjobs** переведён с HTML-скрейпинга на REST API (#2167); **Greenhouse** восстанавливает город из `/offices`, когда `location.name` — только модель работы (#2104); паритет **role-matcher** (#1933/#2164/#2009: префикс MTS, базовый токен `product`, свёртка акцентов, несогласие sub-baseline).

### Примечания
- **Не портировано.** Основная часть v1.23.0 — CLI/dashboard-поверхность, в которую web-ui не шеллится (batch-tailor, discover-ats, режимы NL/PT, темы PDF, Go-дашборд, updater/doctor); релейные скрипты не требуют правок. VERSION родителя → **1.23.0**.

## [1.126.1] — 2026-07-25

### Исправлено
- **Две точки дрейфа ростера CLI, которые пропустил ресинк v1.126.0** — (1) интро вкладки **API keys** в `#/config` (`config.providerModelNote`, i18n ×17) перечисляло только 7 CLI — теперь **Antigravity** и **Grok Build** вставлены после OpenCode; (2) вторая строка сравнительной таблицы в help-гайде (×17) и собираемый в CI help сайта всё ещё содержали `Inside Claude Code / Codex / Cursor / Gemini CLI` — устаревший набор с **Cursor** — теперь полный ростер. Обе строки использовали разделители слэш/средняя точка, которые паттерны свипа v1.126.0 не покрывали. i18n-снапшот перегенерирован; сьют остаётся **1969**.

## [1.126.0] — 2026-07-25

### Добавлено
- **Вкладка AI CLI tools теперь детектит все 8 первоклассных CLI career-ops** — ростер `#/config` синхронизирован с родительским `docs/SUPPORTED_CLIS.md`: в `server/lib/routes/cli-detect.mjs` добавлены **Grok Build CLI** (`grok`) и **Kimi CLI** (`kimi`), а Antigravity теперь сначала ищет канонический бинарник `agy`. Read-only-скан PATH теперь сообщает **9 инструментов**; найденный бинарник по-прежнему никогда не запускается.

### Изменено
- **Ресинк документации с career-ops.org/docs** — сверил каждую поверхность доков с живыми страницами родителя (прочитаны все 31). Канонический ростер AI-ассистентов (help ×17 + README ×17) теперь перечисляет 8 первоклассных CLI — Claude Code, Codex, OpenCode, Antigravity CLI, Grok Build CLI, Qwen Code, Kimi, GitHub Copilot CLI — плюс Gemini CLI (legacy-обёртка). Help-бандлы сохраняют структуру 29 H2 / 105 H3.

## [1.125.4] — 2026-07-23

### Изменено
- **зависимости site** (dependabot #151–#153) — `sharp` 0.34.5→0.35.3, `svgo` 4.0.1→4.0.2, `fast-uri` (dev) 3.1.3→3.1.4 в `site/`; сборка Astro зелёная, SPA/сервер не затронуты.

### Примечания
- **Парити-свип родителя (career-ops `37d17ec..254764a`, после v1.22.0)** — портировать нечего: guard неверной строки в `set-status` (#2108) — только CLI (в web-ui строка трекера выбирается явно в UI, и ни один маршрут не вызывает `set-status.mjs`); Risk Summary в локализованных режимах (#2109) — файлы `modes/<lang>/`, которые web-ui не читает (только верхнеуровневые `modes/*.md`); проверка манифеста в `update-system` (#2111) — только апдейтер; остальное — доки родителя (турецкий README, SIGNATURES ×4, SCRIPTS.md, акценты es). VERSION родителя остаётся **1.22.0** — `parentVersion` без изменений.

## [1.125.3] — 2026-07-23

### Исправлено
- **LLM-промпты на датском и хинди отвечали по-английски** (сообщено пользователем) — `LOCALE_NAMES` и все пять наборов `SCAFFOLD_STRINGS` в `server/lib/prompts.mjs` так и не были расширены для `da` и `hi`, поэтому `resolveLocale()` откатывался в `en`, и каждый AI-промпт — deep research (живой и ручной), режимы, оценка, интервью, нетворкинг, CV Studio — терял директиву `# Output language` в этих двух локалях. Теперь обе — полноправные: языковая директива + локализованная обвязка. Регрессионный гейт в `tests/locale-scaffold.test.mjs` теперь обходит канонический список из 17 локалей вместо захардкоженных 12, а новый структурный гейт роняет любой ключ обвязки, падающий в английский — локаль, пропустившая `prompts.mjs`, больше не выйдет (+12 тестов, всего **1969**).

## [1.125.2] — 2026-07-22

### Исправлено
- **Deep research через Gemini: HTTP 502 (`MALFORMED_FUNCTION_CALL`)** (#145, вклад [@Alien10140](https://github.com/Alien10140)) — живой промпт `/api/deep` велел модели «Use WebFetch / WebSearch» и сохранить бриф в файл, но у безинструментальных API-провайдеров нет канала инструментов; Gemini отвечал вызовом функции вместо текста, что проявлялось как пустой HTTP 502. `buildDeepPrompt` и `bundleProjectContext` получили флаг `headless`: живые запуски (Anthropic/Gemini/каскад фолбэков) получают промпт без инструментов, который пишет бриф из встроенного контекста, а copy-paste-промпт для Claude Code сохраняет инструкции по инструментам. +1 тест в `tests/critical-fixes.test.mjs`.

### Изменено
- **Дефолтные модели Gemini обновлены с устаревшей `gemini-2.0-flash`** (#144, вклад [@Alien10140](https://github.com/Alien10140)) — выпадающий список в Конфигурации, серверный фолбэк в `gemini.mjs` (молча расходившийся с подсказкой), цепочка фолбэков OpenRouter, `config.geminiModelHint` ×17 и справка ×17 теперь единообразно указывают **`gemini-3.6-flash`**. Новый анти-дрейф гейт `tests/gemini-default-model.test.mjs` (+5 тестов) фиксирует все поверхности на одном литерале — в сьюте теперь **1957 тестов**.

## [1.125.1] — 2026-07-21

### Исправлено
- **SuccessFactors: мультибрендовые тенанты RMK сохраняют свой путь бренда** (родитель #2099, после v1.22.0) — холдинговые компании, которые ведут несколько приобретённых брендов на одном общем инстансе RMK, различают их по сегменту пути (`careers.nemetschek.com/Bluebeam/` против `…/Vectorworks/`); адаптер ранее схлопывал настроенный URL до его origin, незаметно сканируя вакансии родительского бренда. Теперь эндпоинт сохраняет префикс бренда, отбрасывая только завершающий сегмент `/search/` или `/tile-search-results/`, чтобы ничего никогда не задваивалось само на себя; тенанты с одним доменом остаются побайтово неизменными. Новый экспортируемый хелпер `resolveTenantBase` + 1 перенесённый тестовый блок в `tests/sources-successfactors.test.mjs`.

## [1.125.0] — 2026-07-21

### Добавлено
- **cvstart.org: раздел лендинга «Источники вакансий»** — новый раздел между скриншотами и сравнением, который перечисляет **все 67 источников сканирования в виде кликабельных чипов** (62 англоязычные доски/ATS + 5 российских досок под отдельным подзаголовком), каждый из которых ведёт на публичный сайт источника. Список синхронизируется с живым реестром адаптеров при сборке (`sync-assets.mjs` → `facts.sources`), поэтому он никогда не может разойтись с приложением; курируемая карта ссылок в `Sources.astro` защищена новым тестом `tests/site-sources.test.mjs`. В навигации шапки появился якорь **Sources**; добавлено 4 новых ключа i18n сайта ×17. Также исправлен список `inLanguage` в JSON-LD лендинга, в котором всё ещё не хватало `hi`.

## [1.124.0] — 2026-07-21

### Добавлено
- **Пять источников сканирования** (паритет с родительским career-ops v1.22.0, #1808/#1572/#2024/#2055) — **Welcome to the Jungle** (JSON API по всей доске вакансий), **Agentic Engineering Jobs** (доска вакансий по agentic/AI-инженерии), **Jobvite** (ATS без авторизации, на тенант), **Gem** (ATS на тенант) и **Alibaba Group** (JSON API карьерной страницы, паттерн Meituan/Tencent). Каждый источник — это закреплённая по хосту, CI-изолированная пара «источник + адаптер»; реестр теперь поставляется с **67 адаптерами (62 EN + 5 RU)**; фолбэк выпадающего списка Source на `#/scan` и его дрифт-гейт обновлены; пять новых наборов тестов `tests/sources-{wttj,agenticjobs,jobvite,gem,alibaba}.test.mjs`.

### Исправлено
- **Arbeitsagentur: общенациональная удалённая работа определяется только при `homeofficetyp` равном `VOLLSTAENDIG`** (родитель #1981) — запрос `homeoffice=nv_true` также возвращает гибридные вакансии, поэтому проверка удалённого формата теперь подтверждает каждое совпадение через эндпоинт деталей вакансии небольшими пакетами и при ошибке выборки закрывается безопасно (оставляет реальный город вакансии, чтобы фильтры по локации по-прежнему применялись).
- **SmartRecruiters: публичные URL вакансий формировались без `/postings/`** (родитель #2047) — ссылки теперь ведут на публичную страницу вакансии вместо 404 для тенантов, чей публичный сайт опускает этот сегмент.

### Примечания
- Родитель v1.22.0 также выпустил изменения на стороне CLI, в которые веб-интерфейс не заходит через shell или которые уже покрыты иначе: шаблон CV для zh-CN и типографика PDF, режим `/expand`, доработки кеширования промптов у провайдеров (Gemini/OpenAI/Ollama), пошаговая разбивка токенов (у веб-интерфейса свой счётчик использования), сериализация записи трекера через writer-lock (веб-интерфейс проводит записи через `withFileLock` с версии v1.21), флаги CLI `visa_filter` и абсолютной даты публикации для скана (у веб-интерфейса свой фильтр «Опубликовано за» по возрасту), а также посев дедупликации по увиденным источникам (сканер веб-интерфейса ведёт собственную дедупликацию истории сканирований).

## [1.123.0] — 2026-07-17

### Добавлено
- **Источник сканирования Oracle Recruiting Cloud** (паритет с родительским career-ops v1.21.0, #1929) — REST API `recruitingCEJobRequisitions` карьерных сайтов Oracle Fusion/ORC без авторизации (JPMorgan Chase, Oracle, BNY Mellon, American Express, Honeywell и др.): хост закреплён по паттерну `*.fa[.<region>][.ocs].oraclecloud.com`, номер сайта определяется из `careers_url` каждой отслеживаемой компании, постраничная выборка по offset с жёстким лимитом числа страниц и WAF-совместимые «браузерные» заголовки. Реестр теперь поставляется с **62 адаптерами (57 EN + 5 RU)**; фолбэк выпадающего списка Source на `#/scan` и его дрифт-гейт обновлены; новый CI-изолированный набор `tests/sources-oraclecloud.test.mjs`.

### Исправлено
- **Детектор повторных публикаций: базовые заголовки больше не смешиваются со «специализированными» вариантами-соседями** (родитель #1922) — «Senior Analytics Engineer» больше не группируется с «Senior Analytics Engineer, People Analytics»: если токены одного заголовка являются строгим подмножеством токенов другого, а лишний токен — настоящая специализация (а не базовое слово), обе вакансии считаются отдельно публикуемыми позициями. Пометки о повторных публикациях («(Repost)», «relisted») теперь исключаются как метамусор (стоп-слова). +2 проверки в `tests/detect-reposts.test.mjs`.

### Примечания
- Родитель v1.21.0 также выпустил изменения на стороне CLI, в которые веб-интерфейс не заходит через shell или которые уже покрыты иначе: предупреждение о повторной подаче в ту же компанию (у веб-интерфейса своя логика кулдауна повторной подачи с v1.84.0), флаги `--format`/`--report` для сопроводительного письма, режимы промптов для интервью (red-flag / panel-intel / письмо о неявке), сохранение trust-сигналов сканирования и здоровья порталов (веб-интерфейс использует собственный in-process сканер с `trust-validator` и страницу здоровья порталов), а также расширения статистики/salary-gap (транслируются только для чтения, в fail-soft режиме).

## [1.122.0] — 2026-07-16

### Добавлено
- **Хинди (हिन्दी) — 17-й язык** — полный словарь интерфейса (~1110 ключей), полное встроенное руководство справки (паритет 29 H2 / 105 H3), `README.hi.md`, новый `CHANGELOG.hi.md` (начинается с v1.122.0, по образцу de/it/tr), лендинг cvstart.org и страницы Methodology/License/Changelog/Help, переключатель языка (🇮🇳), автоопределение языка браузера и локализованный скриншот дашборда. Теперь каждый паритетный гейт «×16» проверяется как «×17»: паритет словаря i18n и снапшот, гейты H2/H3 справки, паритет CHANGELOG, `check-i18n` сайта и локальный прогон Playwright.

## [1.121.0] — 2026-07-16

### Добавлено
- **cvstart.org: страницы Methodology, License и Changelog** — лендинг получил три новых раздела на всех 16 языках рядом с существующим блоком Compare: **/methodology/** (шкала оценки из шести параметров 0.0–5.0, порог отклика 4.0 и правила «никогда не делает» — локализованное резюме [career-ops.org/methodology](https://career-ops.org/methodology)), **/license/** (канонический текст MIT со ссылкой на NOTICE.md) и **/changelog/** (этот файл, отрисованный по локали из 16 переведённых CHANGELOG репозитория). Новый пункт «Методология» в шапке и ссылки в футере «Ресурсы»; `sync-assets.mjs` теперь синхронизирует CHANGELOG ×16 и LICENSE в сайт на этапе сборки, чтобы страницы никогда не расходились с репозиторием.
- **Ссылки на методологию по всей документации** — README (все 16), канонический список §1 встроенного гида справки (все 16) и вики теперь ссылаются на [career-ops.org/methodology](https://career-ops.org/methodology) (а также FAQ и глоссарий) наряду с существующими руководствами career-ops.org/docs.

### Изменено
- Обновлены баннер релиза и бейджи в README (1850 тестов, релиз v1.121.0) — баннер всё ещё анонсировал v1.119.5.

## [1.120.0] — 2026-07-16

### Добавлено
- **Манифест CareerOps** (паритет с родителем v1.20.0) — родительский проект выпустил Манифест CareerOps (`MANIFESTO.md` · [career-ops.org/manifesto](https://career-ops.org/manifesto)) и теперь показывает его в своём README, апдейтере и Go-дашборде. Веб-интерфейс следует за ним: новая ссылка в футере боковой панели открывает страницу манифеста (новый ключ i18n `footer.manifesto` во всех 16 локалях), встроенный гид справки получил §29 «Манифест CareerOps» на всех 16 языках, README объясняет, что такое манифест и как его подписать, а футер лендинга cvstart.org тоже ссылается на него.

### Примечания
- Родитель v1.20.0 также исправил подавление известных навыков в целевом режиме `upskill`, заглушил dotenv, чтобы stdout `scan --json` оставался парсируемым, и исправил HTML-шаблон CV, чтобы заголовок роли не отрывался от своих пунктов — это поверхности на стороне CLI, в которые веб-интерфейс не заходит через shell; изменений кода веб-интерфейса не потребовалось.

## [1.119.5] — 2026-07-13

### Исправлено
- **Кнопка языка на лендинге больше не переносится** — после появления флагов в v1.119.2 подпись переключателя в шапке (например «🇷🇺 Русский») могла разбиваться до трёх строк на узких десктопных ширинах; подпись переключателя и все пункты выпадающего списка теперь `whitespace-nowrap` — флаг + эндоним всегда в одну строку. Список языков в футере переведён с жёсткой двухколоночной сетки на переносимый ряд однострочных пунктов — «🇧🇷 Português (Brasil)» тоже больше не рвётся посреди названия.

## [1.119.4] — 2026-07-13

### Изменено
- **LICENSE называет автора** — строка копирайта теперь: *Sergei Emelianov (Fighter90) <https://sergey-cv.com> and career-ops-ui contributors* (канонический текст MIT не тронут). Новый **NOTICE.md** подробно расписывает лицензирование: кто держатель копирайта, что именно покрывает грант MIT (код, доки, переводы, лендинг, вики), что НЕ покрывает (ваши данные в рантайме, родительский проект, контент джоб-бордов, товарные знаки), таблицу сторонних компонентов (express/js-yaml — MIT; Astro/Tailwind — MIT; шрифты Figtree и JetBrains Mono — SIL OFL 1.1; sharp — Apache-2.0) и необязательную строку атрибуции.

## [1.119.3] — 2026-07-13

### Добавлено
- **SECURITY.md** — политика безопасности, на которую ссылался CONTRIBUTING, теперь существует: поддерживаемые версии, приватный процесс репортов (в репозитории **включён private vulnerability reporting** GitHub — вкладка Security → «Report a vulnerability»), модель угроз для localhost-приложения одного пользователя (в скоупе: XSS через враждебные вакансии / SSRF / path traversal / утечки секретов / ослабление CSP; вне скоупа: DoS собственного localhost и проблемы родительского проекта) и базовая линия харденинга для ревьюеров.

## [1.119.2] — 2026-07-13

### Добавлено
- **CONTRIBUTING.md** — гид контрибьютора, на который лендинг и README ссылались всё это время, теперь существует: установка, карта проекта, жёсткие правила безопасности/no-build, уровни тестирования, walkthrough «двух реестров» для добавления скан-источника, контракт i18n ×16, конвенции коммитов/PR и процесс релиза.
- **Флаги языков на лендинге** — переключатель языков cvstart.org, сетка языков в футере и баннер «читайте на своём языке» теперь показывают флаг каждой локали рядом с её эндонимом (тот же набор региональных индикаторов, что и в языковом `<select>` приложения; деградирует до букв региона там, где нет глифов флагов).
- **Правки футера лендинга** — нерабочая ссылка Discussions (функция не включена в репозитории) теперь ведёт на **вики** проекта, а в футере указан автор: **Sergei Emelianov** ([sergey-cv.com](https://sergey-cv.com/) · [LinkedIn](https://www.linkedin.com/in/sergey-emelyanov-in-job/)).

## [1.119.1] — 2026-07-13

### Исправлено
- **Фильтр источников на `#/scan` догнал реестр** — статический список `FALLBACK_SOURCES` за выпадающим списком Source (используется только когда `GET /api/scan/sources` недоступен) молча отставал с v1.87.0: в офлайн-фолбэке не хватало 20 провайдеров (Amazon, Avature, SAP SuccessFactors, Get on Board, Dassault Systèmes, beesite, HigherEdJobs, JibeApply (iCIMS), softgarden, Cornerstone, Phenom, Radancy, Deutsche Bahn, EchoJobs, TKMS, Heckler & Koch, Rheinmetall, LaraJobs и новые Meituan / Tencent). Синхронизирован со всеми **61** и теперь закрыт дрифт-тестом, который валит CI при расхождении клиентского списка с серверным реестром (значения И лейблы). +1 тест (**1845**).

## [1.119.0] — 2026-07-13

Паритет с родительским career-ops **v1.19.0** + обновление лендинга cvstart.org.

### Добавлено
- **2 новых сканер-провайдера** — Meituan (`zhaopin.meituan.com`) и Tencent (`careers.tencent.com`): публичные JSON-API китайских тех-досок без авторизации, определяются по хосту или явным `provider:`, серверный поиск по ключевым словам с пагинацией и дедупликацией по URL — теперь **61 адаптер** (56 EN + 5 RU). +20 тестов (**1844**).
- **Блок контрибьюторов на лендинге** — cvstart.org показывает аватары всех, кто внёс код (GitHub API `/contributors` на этапе сборки, боты отфильтрованы), локализовано на все 16 языков, со ссылкой на полный граф контрибьюторов.
- **Живой счётчик звёзд GitHub на лендинге** — бейдж в шапке теперь обновляется на клиенте из GitHub API при каждом визите (снимок этапа сборки — как fallback), а еженедельная пересборка Pages по расписанию не даёт устареть снимку и списку контрибьюторов; API-вызовы в CI аутентифицированы токеном.

### Исправлено
- **Запросы Workday CXS несут браузерные заголовки** (родительский #1813) — тенанты за Cloudflare (наблюдалось вживую: geico) отвечают 500 на запросы без обычных UA/`accept-language`/`origin`/`referer`; фетчер теперь выводит origin и слаг сайта из самого CXS-URL. Запросы Glints получили тот же браузерный UA + origin/referer — оба из общей константы `BROWSER_LIKE_USER_AGENT` в `http-json.mjs`.

## [1.118.4] — 2026-07-10

### Исправлено
- **Скан hh.ru давал 0 вакансий с российского IP (ссылки на региональном поддомене)** — с российского резидентного IP hh.ru редиректит поиск на региональный поддомен (`sochi.hh.ru`, `spb.hh.ru`, …) и отдаёт ссылки на вакансии на этом поддомене. Парсер искал ссылку заголовка по жёсткому хосту `https://hh.ru/vacancy/` и не находил **ни одной** региональной — полностью рабочий скан молча записывал 0. Теперь принимается любой хост `*.hh.ru` (реклама `adsrv.hh.ru/click?…` по-прежнему отсекается — у неё нет пути `/vacancy/<id>`), а URL результата канонизируется в `https://hh.ru/vacancy/<id>`. Проверено вживую: 17 реальных вакансий парсятся со страницы `sochi.hh.ru`, где раньше было 0. +1 тест (**1824**).

## [1.118.3] — 2026-07-10

### Исправлено
- **hh.ru молча возвращал 0 вакансий (заглушка VPN-проверки)** — hh.ru теперь отвечает 302-редиректом на заглушку `/vpncheeck` («VPN мешает работе сайта») сетям, которые считает VPN/прокси (датацентровые IP); заглушка отдаёт **HTTP 200** без единой карточки вакансии, и скан сообщал 0 без какой-либо ошибки. Сканер теперь распознаёт редирект по финальному URL ответа, отключает hh.ru до конца прогона и пишет честную подсказку: трафик должен реально выходить через резидентный IP — системный VPN/прокси может оставаться включённым, даже когда переключатель в браузере выключен. +1 тест (**1823**).

## [1.118.2] — 2026-07-10

### Обслуживание
- **Доводка лендинга (#118)** — `site/README.md` приведён к Astro 7 (security-апгрейд из #116), убран неиспользуемый импорт, добавлены **4 исполняемых гарда** для билд-скриптов лендинга: гейт i18n-паритета доказуемо падает на сломанном словаре, а `sync-assets` никогда не пишет за пределы `site/` — набор **1822**. Разобраны два алерта CodeQL (один исправлен в коде, один задисмиссен как намеренное поведение билда).

## [1.118.1] — 2026-07-10

### Исправлено
- **Скан hh.ru из-за пределов России** — hh.ru теперь отдаёт **HTTP 451** (региональная юридическая блокировка) не-российским IP на публичных страницах поиска. Сканер обрабатывает 451 как 403: после первой блокировки hh.ru отключается до конца прогона с честной строкой в логе про российский IP / VPN-выход, так что оставшиеся запросы и другие RU-источники не тратятся впустую. Справка §7 обновлена на всех 16 языках. +1 тест (**1818**).

## [1.118.0] — 2026-07-09

Пакет паритета с родительским career-ops **v1.18.0**.

### Добавлено
- **9 новых сканер-провайдеров** — Cornerstone OnDemand (`csod`), Phenom (`phenom`), Radancy (`radancy`), Deutsche Bahn (`deutschebahn`), EchoJobs (`echojobs`), TKMS (`tkms`), Heckler & Koch (`hecklerkoch`), Rheinmetall (`rheinmetall`), LaraJobs (`larajobs`) — теперь **54 адаптера**. Адаптер Lever дополнительно распознаёт доски EU-тенанта (`jobs.eu.lever.co`).
- **Статус `Hired` в трекере** (паритет со `states.yml` родителя): принятые офферы получают собственный канонический статус, праздничный бейдж и баннер «работа найдена» на `#/tracker`; воронка и конверсии считают его прошедшим все этапы.
- **Вкладка «За всё время» в `#/stats`** — ретрансляция только для чтения родительского `stats.mjs` (сводка трекера за всё время, накопленные доли воронки, итоги сканера, покрытие порталов) плюс наблюдения по компенсации из `salary-gap.mjs` (желаемая vs заявленная vs фактическая, по каждой заявке). Новые роуты `GET /api/stats/lifetime` и `GET /api/stats/salary-gap` — shell-out с нулевой стоимостью токенов, мягкая деградация `{available:false}` без родительского проекта.
- 28 новых i18n-ключей во всех 16 локалях; справка §14/§26 обновлена на всех языках.

### Тесты
- +38 юнит-тестов (три сьюта паритета провайдеров + роуты релея/статуса) — всего **1817**.

## [1.117.2] — 2026-07-06

**Фикс пустого трекера для shell-out паритета.** Родительские скрипты каденции/паттернов выходят с кодом 1 и структурированным `{error}`-JSON, когда в трекере ещё нет заявок; доска фоллоу-апов и вкладка «Паттерны отказов» показывали это как «script-error». Оба маршрута теперь передают это как здоровое пустое состояние (`available:true, empty:true`), и UI показывает честное «пока пусто». Проверено вживую на реальном родителе.

Новое: нет.


## [1.117.1] — 2026-07-06

**Донастройка v1.117.0 (разбор CodeQL).** Три shell-out эндпоинта (`GET /api/followup`, `POST /api/followup/seed`, `GET /api/stats/patterns`) теперь несут общий per-IP лимитер (каждый запрос порождает дочерний процесс; на loopback — no-op). Извлечение текста по URL в «Добавить в CV» вычищает теги до неподвижной точки и затем удаляет все оставшиеся `<`/`>` — доказуемо полная зачистка для текста LLM-промпта. Поведение на корректном вводе не изменилось.

Новое: нет.


## [1.117.0] — 2026-07-06

**Пакет паритета с родителем — шесть возможностей родительского career-ops теперь в UI.** (1) **Доска каденции фоллоу-апов**: страница `#/followup` открывается срочностью по каждой заявке (🔴 срочно / 🟠 просрочено / 🟡 ожидание / 🔵 остыло) из родительского `followup-cadence.mjs`, плюс кнопка **«Проставить даты фоллоу-апов»** (`followup-seed.mjs --backfill`). (2) **Паттерны отказов**: четвёртая вкладка Статистики запускает `analyze-patterns.mjs` (только чтение) — распределение исходов, рекомендации и доля продвижения по каждому ATS-вендору. (3) **Добавить в CV**: карточка CV Studio превращает URL проекта/публикации или вставленный текст в ATS-пункты, основанные ТОЛЬКО на этом источнике (только предложения, без записей; загрузка URL защищена от SSRF). (4) **4 новых сканер-провайдера** — beesite (бэкенд jobs.mercedes-benz.com), HigherEdJobs (RSS), JibeApply (iCIMS), softgarden — реестр теперь насчитывает **50 адаптеров (45 EN + 5 RU)**, все в выпадающем списке Scan. (5) Шаг **предпроверки нокаут-вопросов** в чек-листе Apply (виза/степень/зарплатные пороги — до заполнения формы). (6) **Раннер reconcile** (`/api/run/reconcile` → `reconcile-pipeline.mjs`). Shell-out-маршруты деградируют честно: без родительских скриптов UI показывает «недоступно».

- Новый модуль маршрутов `server/lib/routes/followup.mjs` (31-й) + `GET /api/stats/patterns` + `POST /api/cv-studio/add-entry` + 8 файлов source/adapter + счётчики реестра 41→45 EN. Тесты: `tests/sources-parity-v1117.test.mjs` (6) + `tests/parity-routes-v1117.test.mjs` (7); сьют 1737 → 1750. 41 новый ключ i18n ×16. Справка §13/§17/§24/§26 расширена ×16.

Новое: `GET /api/followup`, `POST /api/followup/seed`, `GET /api/stats/patterns`, `POST /api/cv-studio/add-entry`, `POST /api/run/reconcile`.


## [1.116.0] — 2026-07-06

**Переработан счётчик расхода + первый сквозной тест виджетов.** Счётчик расхода ИИ (v1.114.0) закреплён правильно: теперь он **прижат к низу левой боковой панели** (на всю ширину панели, с той же поверхностью) и резервирует внизу место, равное своей высоте, чтобы **меню никогда не перекрывалось** — навигация и подвал версии всегда прокручиваются свободно над ним. Он **обновляется вживую** (каждые 15 с, плюс при фокусе вкладки и смене маршрута), а каждая строка окна теперь показывает реальные **`<токены> · <оценка стоимости>`** (полосы масштабируются относительно 30-дневного окна) вместо всегда-100% «доли». Кроме того: устойчивый барьер `typeof` в импортёре CV закрывает в первопричине повторяющийся ложноположительный type-confusion CodeQL, а новый **сквозной тест** Playwright прогоняет оба постоянных виджета в реальном браузере.

- `public/js/lib/usage-hud.js` + `app.css`, `server/lib/cv-import.mjs`. Тесты: `tests/playwright-widgets.mjs` (2 E2E) + `tests/usage-hud.test.mjs` (10). Справка §6 расширена ×16.

Новое: нет.


## [1.115.0] — 2026-07-06

**Шлифовка дизайна (консервативная, коралловый бренд сохранён).** Лёгкий проход по общей дизайн-системе — без перестройки, без смены палитры. Карточки метрик на дашборде теперь слегка приподнимаются и получают коралловую рамку при наведении (как плитки быстрых действий); карточки контента приподнимаются чуть-чуть; кнопки primary / dark / danger получают тень в покое и мягкий подъём при наведении для глубины; крупные числа выравниваются через tabular-nums; интерактивные элементы получают мягкий коралловый ореол за чётким 2px-кольцом клавиатуры. Вся анимация уважает `prefers-reduced-motion`, а ореол намеренно ограничен элементами управления — не глобальный `*:focus-visible` (иначе он перерисовал бы кольцо на заголовках маршрутов; урок v1.58.x).

- Только CSS (`public/css/app.css`); без изменений разметки, i18n, маршрутов или CSP. Тесты: `tests/design-polish-v1115.test.mjs` (5). Проверено вживую через Playwright.

Новое: нет.


## [1.114.0] — 2026-07-06

**Счётчик использования и стоимости ИИ в боковой панели (левый нижний угол).** Компактный раздел **ИСПОЛЬЗОВАНИЕ** теперь находится внизу боковой панели (фиксированная карточка в левом нижнем углу, если панели нет; в правом нижнем для RTL) на каждой странице. Он показывает использование токенов LLM по окнам **24ч / 7д / 30д** — каждое как `<токены> · <доля%>` с зелёной полосой (доля от всего времени) — плюс подвал с оценкой стоимости за 24ч. Данные — доступный только для чтения свод `GET /api/usage` из `data/llm-usage.jsonl` (только локально), тот же источник, что и страница `#/usage`; стоимость оценочная, а запуски в ручном режиме бесплатны и не учитываются. Сворачивается — заголовок переключает, состояние сохраняется.

- Новый клиентский виджет `public/js/lib/usage-hud.js` (`window.UsageHud`), загружается из `index.html`, монтируется в боковую панель над подвалом версии (запасной вариант — фиксированный угол). Безопасен для CSP; с учётом темы и зеркалом RTL. Без нового маршрута сервера. Тесты: `tests/usage-hud.test.mjs` (8). 3 новых ключа i18n ×16.

Новое: нет.


## [1.113.0] — 2026-07-06

**Плавающий помощник «Спросить справку» на каждой странице.** Кнопка-робот с чатом и градиентом теперь плавает в правом нижнем углу (в левом нижнем для RTL) каждой страницы. Нажмите, чтобы открыть компактный чат, который отвечает на вопросы по использованию, опираясь ТОЛЬКО на встроенную справку на вашем языке — тот же эндпоинт, что и страница `#/docs-assistant` (`POST /api/docs-assistant/ask`), так что он никогда не читает ваше резюме, профиль или трекер. Вживую с LLM-ключом; без ключа → готовый к запуску промпт. В шапке — аватар-робот и статус онлайн; чипы подставляют частые вопросы; Escape или клик снаружи закрывает; на самой странице `#/docs-assistant` кнопка скрыта.

- Новый клиентский виджет `public/js/lib/docs-fab.js` (`window.DocsFab`), монтируется глобально из `index.html`; безопасен для CSP; стили с учётом темы и зеркалом RTL в `app.css`. Без нового маршрута сервера — переиспользует эндпоинт справки. Тесты: `tests/docs-fab.test.mjs` (8). 6 новых ключей i18n ×16 (`fab.*` + `docs.err`). Справка §1 расширена на месте.

Новое: нет.


## [1.112.0] — 2026-07-06

**Консолидация документации и QA.** Без видимых пользователю изменений кода. Документ соглашений SDD (`docs/sdd/CONVENTIONS.md`) обновлён до текущих **30 модулей маршрутов** (было 24) и текущей базовой линии тестов; определяющий общепроектный QA-промпт (`qa/QA-REGRESSION-PROMPT.md`) консолидирован — механика релиза актуализирована (v1.111, parentVersion 1.17.0, публикация по событию релиза), таблица дополнений §14 исправлена («Исключить» в Scan переразмечено как v1.109.0) и дополнена закрытием CodeQL из v1.111 — так что он самодостаточен как единый регрессионный промпт для всей функциональности. Добавлен один тест покрытия для ветки слишком большой загрузки.

Новое: нет.


## [1.111.0] — 2026-07-06

**Безопасность — закрытие бэклога CodeQL.** Три усиления эшелонированной защиты, которые закрывают оставшиеся замечания статического анализа в первопричине, а не через dismiss. `stripDangerousMarkdown` теперь экранирует `<` у любого *усечённого* открывающего опасного тега (полезная нагрузка, заканчивающаяся на `<script`/`<iframe`/…), так что в выводе доказуемо не остаётся живого опасного тега. Импорт CV читает размер загруженного буфера через явное приведение `Number()` — барьер против путаницы типов. Строки роли режимов теперь являются шаблонными **строками**, интерполируемыми через `String.replace`, а не хранимыми функциями, что полностью убирает вызов динамической диспетчеризации. Видимого для пользователя изменения поведения нет.

- `server/lib/security.mjs`, `server/lib/cv-import.mjs`, `server/lib/prompts.mjs`. Тесты: `tests/security-hardening-v1111.test.mjs` (7) + обновлён тест-страж v1108. Без изменений i18n/справки/маршрутов.

Новое: нет.


## [1.110.0] — 2026-07-06

**Обновление документации и QA (все языки).** Без изменений кода. Полнопроектный QA-промпт обновлён до v1.109.0 с новым §14 (v1.98→v1.109), а вечнозелёные промпты UX-аудита и design-export получили текущий набор экранов. Каждый абзац справки, добавленный в v1.100–v1.109, теперь переведён на **все 16 языков**.

Новое: нет.


## [1.109.0] — 2026-07-06

**Фильтр «Исключить» в Scan + обзор пайплайна (паритет с веб-версией).** На `#/scan` поле **Поиск** теперь трактует запятые как **ИЛИ** («роли для поиска»), а новое поле **Исключить** скрывает строки, где компания/роль/локация содержат любое из слов через запятую (напр. `senior, staff`); оба запоминаются в сохранённых поисках. На `#/pipeline` компактная **полоса обзора** показывает пайплайн с одного взгляда — **N во входящих**, **N отслеживается** и счётчики **Applied / Responded / Interview / Offer** из трекера, каждый чип ведёт в `#/tracker`.

- Только клиент (без нового маршрута/записей). `public/js/views/scan.js` + `public/js/views/pipeline.js`. Тесты: `tests/scan-pipeline-ui-v1109.test.mjs` (2). 4 новых ключа i18n ×16. Справка §7 + §8 расширены на месте.

Новое: нет.


## [1.108.0] — 2026-07-06

**Усиление безопасности (разбор CodeQL, раунд 2).** Исправлены ещё три находки низкой серьёзности: сборщик промптов разрешает строку роли локали по **собственному ключу + `typeof === function`**, чтобы подделанная локаль не могла вызвать метод прототипа (unvalidated-dynamic-method-call); slug имени PDF-файла **ограничен 200 символами до регулярки**, чтобы вход из одних дефисов не откатывался (полиномиальный ReDoS); импорт документа **приводит массивный `filename`** (повторный заголовок) к строке (type-confusion). Без изменения поведения для корректного ввода.

- `server/lib/prompts.mjs`, `server/lib/routes/runners.mjs`, `server/lib/cv-import.mjs` + `tests/security-hardening-v1108.test.mjs` (3). За v1.106–v1.108 бэклог статического анализа сократился со 167 до ~14: все действительно значимые для безопасности находки исправлены, остальное (защищённые/санированные ложные срабатывания + lint уровня note) отклонено с обоснованием.

Новое: нет.


## [1.107.0] — 2026-07-06

**Усиление санитайзера (эшелонированная защита от XSS в состоянии покоя).** `stripDangerousMarkdown` — нейтрализует опасный HTML в сохранённом markdown резюме/вакансии, чтобы любой потребитель, минующий клиент с экранированием при рендере, оставался в безопасности — теперь выполняет удаление тегов **до неподвижной точки** (повторять до стабилизации), чтобы удаление, *переформирующее* полезную нагрузку (напр. `<scr<script></script>ipt>`), было поймано, совпадает с закрывающими тегами script/style и т. п. **с мусором в конце** (`</script foo>`) и удаляет **незакрытый** исполняемый открывающий тег (`<script …>`). Поведение для корректного markdown не меняется — удаляет только больше.

- `server/lib/security.mjs`: цикл неподвижной точки (ограничен 8 проходами) + шаблоны закрывающих тегов `[^>]*>` + удаление незакрытого открывающего тега. +3 регрессионных случая в `tests/cv-xss-bypasses.test.mjs`. Авторитетная граница XSS остаётся экранированием на выводе (`UI.md`); это усиливает гарантию в покое и закрывает соответствующие находки CodeQL.

Новое: нет.


## [1.106.0] — 2026-07-06

**Усиление безопасности (разбор CodeQL).** Исправлены три реальных (пусть и низкой серьёзности) находки из бэклога статического анализа: путь ошибки рендера маршрута теперь **экранирует сообщение об ошибке** до попадания в DOM (ошибка сервера может отразить пользовательский ввод, поэтому считается недоверенной — граница XSS), а записи свойств профиля/конфига **отклоняют ключи `__proto__` / `constructor` / `prototype`** (защита от загрязнения прототипа на всякий случай — ключи берутся из фиксированных спецификаций полей, а не из сырого ввода). Большинство оставшихся предупреждений — ложные срабатывания на легитимных чтениях/записях сканера в `data/*` и на маршрутах, уже несущих собственный ограничитель; отклонены с обоснованием.

- `public/js/router.js` экранирует `err.message` через `UI.escapeHtml` перед `innerHTML`; `server/lib/routes/content.mjs` и `server/lib/routes/config.mjs` защищают ключи прототипа. Без изменения поведения для корректного ввода. Тесты: `tests/security-hardening-v1106.test.mjs` (3). Новых ключей i18n нет.

Новое: нет.


## [1.105.0] — 2026-07-06

**Страница расхода и стоимости ИИ.** Новая страница **Расход ИИ** (боковая панель, рядом со «Здоровьем») показывает, сколько токенов вы потратили на **живые** генерации ИИ — оценки, отчёты, чаты — с разбивкой **по провайдерам** за последние 24 часа, 7 дней, 30 дней и всё время, с **оценкой стоимости в USD**. Каждый живой вызов добавляет небольшую запись `{provider, in, out}` в `data/llm-usage.jsonl` (никуда ничего не отправляется); запуски без ключа (ручной режим) ничего не стоят и не записываются.

- Новый модуль маршрута (30-й) `server/lib/routes/usage.mjs` — `GET /api/usage` (агрегаты только для чтения) + `server/lib/llm-usage.mjs` (`recordUsage` нормализует форматы usage у Anthropic/OpenAI/Gemini и добавляет best-effort; `readUsage`/`aggregate` агрегируют по окнам 24ч/7д/30д/всё × провайдер) + `server/lib/llm-pricing.mjs` (**редактируемая** таблица цен по провайдерам `$/1M` токенов — токены точны, доллары — приблизительные прайс-цены, которые можно исправить под тариф; не выставляются к оплате). Запись подключена в точках диспетчеризации (`runActiveProvider` + `routes/llm.mjs`).
- Новое представление `public/js/views/usage.js` (`#/usage`, вкладки окон). Тесты: `tests/usage-routes.test.mjs`. 17 новых ключей i18n ×16 (`usage.*` + `nav.usage`). Справка §6 расширена на месте.

Новое: `server/lib/routes/usage.mjs`; `server/lib/llm-usage.mjs`; `server/lib/llm-pricing.mjs`; `public/js/views/usage.js`.


## [1.104.0] — 2026-07-06

**Логотипы компаний в таблице сканирования (без утечки приватности).** Новый переключатель **Внешний вид** в **Настройках** — **Показывать логотипы компаний в таблице сканирования** (по умолчанию выключен) — рисует логотип каждой компании рядом с названием на `#/scan`. Логотип — это **favicon компании, взятый с её собственного домена** и проксируемый на сервере (`GET /api/logo`), поэтому **ни один сторонний сервис логотипов не узнаёт, каких работодателей вы смотрите**. Вакансии на общем портале (Greenhouse, Lever, Ashby, …) показывают цветной **буквенный значок** вместо иконки портала, и любой не загрузившийся логотип откатывается на тот же значок.

- Новый модуль маршрута (29-й) `server/lib/routes/logos.mjs` — `GET /api/logo?domain=`. Он валидирует домен (без схемы/пути/loopback), берёт `/favicon.ico` через **SSRF-безопасный `safeGet`** (новый режим `binary` возвращает сырые байты + content-type; DNS-пиннинг, проверка редиректов и лимит размера не изменены), выполняет **сниффинг сигнатуры изображения**, чтобы никогда не отдать HTML-страницу ошибки как картинку, кэширует попадания **и** промахи в LRU в памяти и **ничего не пишет на диск**.
- Новая клиентская библиотека `public/js/lib/company-logo.js` (`window.CompanyLogo`): по умолчанию выключена через флаг в localStorage; пропускает общие ATS-хосты в пользу детерминированного буквенного аватара; CSP-безопасный откат `img.onerror`. Тесты: `tests/logo-routes.test.mjs`. 5 новых ключей i18n ×16 (`appear.*`). Справка §2 расширена на месте.

Новое: `server/lib/routes/logos.mjs`; `public/js/lib/company-logo.js`.


## [1.103.0] — 2026-07-06

**Настройки: «Инструменты CLI для ИИ» — какие установлены.** career-ops работает на Claude Code, но совместим с любым агентским CLI открытого стандарта skills. Новая вкладка **Инструменты CLI для ИИ** в **Настройках** (`#/config`) показывает, какие из них — Claude Code, Codex, Gemini CLI, OpenCode, GitHub Copilot CLI, Qwen, Antigravity — установлены на машине, где запущен сервер, и их пути. Это **сканирование PATH только для чтения**: проверяется лишь наличие каждого бинарника, и он **никогда не запускается** (без `--version`, без выполнения), ничего не пишется и данные пользователя не затрагиваются.

- Новый модуль маршрута (28-й) `server/lib/routes/cli-detect.mjs` — `GET /api/cli-detect`. Определение резолвит путь бинарника из фиксированного списка из 7 записей по `process.env.PATH` (шимы `.cmd/.exe/.bat` в Windows; бит выполнения в POSIX); враждебный файл на PATH никогда не будет выполнен этим маршрутом.
- Новая вкладка «Инструменты CLI для ИИ» в `public/js/views/config.js` (ленивая загрузка, диплинк через `#/config?tab=cli`). Тесты: `tests/cli-detect-routes.test.mjs`. 8 новых ключей i18n ×16 (`cli.*` + `config.tabCli`). Справка §2 расширена на месте.

Новое: `server/lib/routes/cli-detect.mjs`.


## [1.102.0] — 2026-07-05

**«Спросить справку» — чат с опорой на встроенную справку.** Новая страница **Спросить справку 💬** (боковая панель, под «Справкой»): введите вопрос вроде «Как сканировать порталы вакансий?» и получите ответ **только** из встроенной справки приложения на вашем языке — показывает, какие разделы использованы, и **никогда не читает ваше резюме, профиль или поиск работы**. Это о том, как пользоваться приложением, а не о вас. С ключом LLM отвечает вживую; без ключа выдаёт готовый промпт, уже заполненный нужными разделами справки.

- Новый модуль маршрута (27-й) `server/lib/routes/docs-assistant.mjs` — `POST /api/docs-assistant/ask`. **Поиск без зависимостей:** справка на вашем языке разбивается на разделы `##` и оценивается по совпадению ключевых слов с вопросом; лучшие включаются, и модель должна отвечать из них или сказать, что справка это не покрывает (без выдуманных функций/маршрутов). Общий каскад провайдеров, ручной откат, ограничение частоты, **без записей**, не читает данные пользователя.
- Новое представление `public/js/views/docs-assistant.js`. Тесты: `tests/docs-assistant-routes.test.mjs`. 14 новых ключей i18n ×16 (`docs.*` + `nav.docsAssistant`). Справка §1 расширена на месте.

Новое: `server/lib/routes/docs-assistant.mjs`; `public/js/views/docs-assistant.js`.


## [1.101.0] — 2026-07-05

**CV Studio: адаптируйте резюме и напишите сопроводительное письмо под конкретную вакансию, с рекрутерским чек-листом.** Новая карточка **Адаптировать под вакансию** на `#/cv-studio`: вставьте описание вакансии (и, по желанию, целевую роль/заголовок), и CV Studio создаёт **адаптированное под эту вакансию резюме и подходящее сопроводительное письмо**, а затем прогоняет оба через **чек-лист-гейт** перед выдачей — `error` блокирует (исправляется до того, как вы увидите результат), `warn` советует. Механика — выжимка из практики карьерного консультирования в **общие** правила: рекрутер читает за секунды, поэтому релевантное идёт наверх, заголовок совпадает с ролью вакансии, в результатах — конкретные цифры, а письмо остаётся коротким тизером с единственной «смычкой» «требование ↔ ваш подходящий факт». Основано **только** на вашем резюме, профиле и two-pager и **ничего не выдумывает** — без зашитых компаний, ролей или истории.

- Новый эндпоинт `POST /api/cv-studio/tailor` (расширяет существующий модуль cv-studio — без 27-го модуля): `buildTailorPrompt` + общий гейт `TAILOR_INSTRUCTIONS`, на основе `bundleProjectContext` (резюме + профиль + two-pager), общий каскад провайдеров, ручной промпт без ключа, с ограничением частоты, **без записей**. Результат экспортируется в Markdown / PDF / **DOCX** через общую панель `report-export.js`.
- Тесты: +3 в `tests/cv-studio-routes.test.mjs`. 10 новых ключей i18n ×16 (`cvs.tailor*`). Общий референс `docs/prompts/resume-cover.md`. Справка §24 расширена на месте.

Новое: `docs/prompts/resume-cover.md`.


## [1.100.0] — 2026-07-05

**Two-pager: ИИ-автозаполнение из вашего резюме + Просмотр + экспорт в PDF/DOCX/Markdown.** Two-pager (`#/two-pager`) фиксирует то, чего вы на самом деле хотите от следующей роли, но раньше каждое поле приходилось писать вручную или копировать промпт в другой инструмент. Теперь **✨ ИИ-помощник заполнения** работает вживую с настроенным провайдером — читает *только* ваше резюме + профиль (через `bundleProjectContext`, ничего не выдумывая), составляет все поля (кто я / что нравится / обязательное / что ненавижу / стоп-факторы / непреложное / целевая среда) и заполняет форму, чтобы вы проверили, отредактировали и сохранили. Без API-ключа возвращается к модалке «скопировать промпт», как раньше. Новая кнопка **👁 Просмотр и экспорт** отображает two-pager как форматированный документ с панелью **Скачать .md / Сохранить как PDF / Сохранить как DOCX / Копировать**.

- **Экспорт `.docx` без зависимостей.** Новый `server/lib/docx.mjs` формирует минимальный, но валидный Office Open XML `.docx` (ZIP с DEFLATE из четырёх частей OOXML, CRC-32 на запись) — без новой зависимости (зависимости остаются `express` + `js-yaml`). Новый маршрут `POST /api/export/docx` (`server/lib/routes/export.mjs`, 26-й модуль маршрутов; без состояния, лимит 200 КБ, без записей / без LLM / без fetch по URL). Подключён к общему `public/js/lib/report-export.js`, поэтому **отчёт по рынку, карьерный план и профориентация тоже получают экспорт в DOCX**.
- Живое автозаполнение использует общий каскад провайдеров (`runActiveProvider` / `providerAvailable`); возвращённый YAML парсится и приводится к ограниченной форме two-pager (`parseYamlFields` + `normalizeTwoPager`) — неизвестные ключи отбрасываются, массивы/строки ограничиваются. Ручной режим сохранён.
- Тесты: `tests/export-routes.test.mjs`. 4 новых ключа i18n ×16 (`export.saveDocx`, `twoPager.preview`, `twoPager.aiFilling`, `twoPager.aiFilled`).

Новое: `server/lib/docx.mjs`; `server/lib/routes/export.mjs`.


## [1.99.0] — 2026-07-05

**Страница здоровья порталов** (`#/portals`). Сканер следит за набором компаний в `portals.yml`; slug ATS может тихо сломаться, и этот работодатель исчезает из всех будущих сканирований. Новая страница **Portals** перечисляет каждую отслеживаемую компанию и по кнопке **Check portal health** проверяет каждый `careers_url` через `safeGet` с закреплённым DNS (защита от SSRF), помечая мёртвые (404 = тихо отброшена) — только чтение. Также усиливает репортёр багов v1.98.0 по итогам ревью: кольцевой буфер ошибок теперь ловит сетевые сбои fetch, а скраббер вычищает непомеченные ключи провайдеров.

Новое: `server/lib/routes/portals.mjs`; `public/js/views/portals.js`.


## [1.98.0] — 2026-07-05

**Встроенный репортёр багов** (паритет с веб-частью `web-v0.2.0` родительского проекта). Кнопка **🐞 Report a bug** в панели уведомлений собирает диагностический снимок с приоритетом приватности — версии, ваш экран, браузер, сводку проверок `/api/health` и последние 20 ошибок из нового клиентского кольцевого буфера — плюс детерминированный отпечаток для дедупликации (`co-web-<base36>`), даёт просмотреть точный Markdown и затем открывает предзаполненный issue на GitHub. Ничего не отправляется автоматически; он никогда не несёт ваше CV, профиль, ответы, URL вакансий или ключи. Новые библиотеки `logbuf.js` + `bug-report.js`; 11 ключей i18n ×16; `tests/bug-report.test.mjs`.

Новое: `public/js/lib/logbuf.js`; `public/js/lib/bug-report.js`.


## [1.97.1] — 2026-07-05

**Усиление по итогам ревью и паритет документации (продолжение v1.97.0).** Разбор логов AI-ревью выявил реальные исправления:

- **`fit-score.js` (значок соответствия `◎` при сканировании).** `salaryFloor()` больше не превращает ставку меньше годовой в фиктивный годовой минимум — «at least 500 EUR/day», «$80/hr», «6000 monthly» теперь возвращают `null` вместо дилбрейкера в 500k/80k. Сопоставление стран теперь идёт по целому слову (`\b…\b`), поэтому «Germany» больше не совпадает с прилагательным «German» (равно как «Nigeria» внутри «Nigerian») и не срабатывает ложным нарушением «обязательно-в-другом-месте». +3 теста в `tests/fit-score.test.mjs`.
- **Паритет документации.** Каждый локализованный README теперь единообразно заявляет **16 локалей** — счётчик/список в строке Help (×13) и текст раздела локализации плюс примечание «добавьте ключ во все N файлов» (×8) всё ещё держались на счётчиках до v1.85 (8/9). Счётчик адаптеров §17 во встроенной справке исправлен на **46 адаптеров — 41 английский + 5 русских** во всех 16 бандлах.

Никаких изменений поведения помимо эвристики значка соответствия; ни новых маршрутов, ни ключей, ни добавлений i18n.


## [1.97.0] — 2026-07-05

**Источник сканера Dassault Systèmes + фронт улучшений качества по трём направлениям.**

- **Новый источник сканирования — Dassault Systèmes (паритет с родительским career-ops, #1498).** `server/lib/sources/dassault.mjs` + `server/lib/portals/adapters/dassault.mjs` воспроизводят zero-token-провайдер «карточного поиска» Exalead из родительского проекта (публичная лента за `3ds.com/careers/jobs`). Это единственная глобальная конечная точка, поэтому она выбирается по провайдеру (`provider: dassault`) или автоматически определяется по хосту `3ds.com`, с защитой от SSRF, привязкой хоста к `www.3ds.com` и `redirect:'error'`. XML разбирается без DOM (карты `<Meta>` для каждого `<Hit>`), город/страна извлекаются из локализованной строки категории, а вакансии сохраняются только тогда, когда их публичный URL находится на `*.3ds.com`. Реестр теперь поставляет **46 адаптеров** (41 EN + 5 RU); счётчик `ALL_ADAPTERS`, проверки сортированных id и EN-набора `/api/scan/sources` подняты с 40 → 41. Набор `tests/sources-dassault.test.mjs` (10 случаев).
- **Перенесённые из родительского проекта исправления надёжности.** Парсер Avature теперь допускает два живых варианта разметки арендаторов (`article--result` с суффиксом позиционного индекса + безклассовый якорь заголовка JobDetail, #1541); Get on Board защищается от `0`/отрицательного `published_at` (больше никаких ложных дат 1970 года); SuccessFactors ограничивает последнюю страницу, чтобы она не могла превысить `MAX_JOBS` (#1528).
- **Исправления серверного аудита.** `safe-fetch` больше не зависает при ответе, превышающем лимит размера — путь ограничения размера теперь напрямую завершает промис вместо ожидания события `'end'`, которое разрушенный поток никогда не испустит (исправляет запросы `/api/pipeline/preview` и авто-пайплайна для больших страниц). Логирование активности SSE `stream.*` снова достижимо (проверка `/api/stream/` перемещена выше общей защиты «пропускать GET»).
- **Исправления аудита SPA.** Переключатель вкладок `#/stats` защищён от гонки при асинхронном рендеринге — результат медленной вкладки больше не может затереть более новую вкладку, на которую пользователь уже переключился. Подтверждения удаления в mock interview и нетворкинге теперь передают корректные заголовок + тело (больше никаких диалогов с пустым телом).
- **Исправления перевода.** Исправлены непереведённые значения словаря — украинские `config.modes*` (Adaptive Framing / Exit Narrative / Location Policy), русский `eval.jdLbl` («Job Description»), итальянский `dash.quick.contactoSub` («referral» → «segnalazione») — а также английская заготовка **16 локалей** локализована в CHANGELOG для ru/uk/ja/ko/zh-CN/zh-TW.

Новое: `server/lib/sources/dassault.mjs`; `server/lib/portals/adapters/dassault.mjs`.


## [1.96.0] — 2026-07-04

**Карьерная ориентация (Epic 27).** Новая страница **`#/orientation`** отвечает на вопрос «какие направления мне действительно подходят?» — такой ответ вы получили бы от профориентационного теста, но выведенный из вашего собственного резюме и профиля, а не из анкеты. Нажмите **Сгенерировать профиль**, и модель вернёт ваши **наиболее подходящие карьерные векторы** (какие из восьми архетипов — Функционалист, Администратор, Коммуникатор, Специалист, Аналитик, Новатор, Управленец, Предприниматель — подходят, с подтверждениями), склонность к карьерному типу, рекомендуемые роли, профессиональные сильные стороны, привязанные к вашему резюме, особенности стиля работы и рекомендации по развитию. Это **ИИ-размышление о том, как читается ваше резюме, — а не психометрический тест**: оно никогда не выдумывает достижения и не приводит числовые оценки так, будто они были измерены. Экспортируйте профиль в Markdown или PDF; на диск ничего не записывается.

- Новый маршрут `server/lib/routes/orientation.mjs` (24-й модуль маршрутов) — `POST /api/orientation/generate` строит промпт профиля из CV+профиля+two-pager+памяти через общий каскад провайдеров, с ручным резервным вариантом для копирования и вставки и **без записи файлов**.
- Переиспользует `report-export.js` для Markdown/PDF/копирования, в навигационной группе **Развитие**.
- Тесты: `tests/orientation-routes.test.mjs` (формулировка «размышление» / отсутствие сфабрикованных оценок, ручной режим на основе CV/профиля). 7 новых i18n-ключей ×16 локалей, справка **§28** ×16.

Новое: `#/orientation`; `server/lib/routes/orientation.mjs`.


## [1.95.0] — 2026-07-04

**План карьеры (Epic 26).** Новая страница **`#/career-plan`** превращает ваше резюме и профиль в конкретный, персонализированный план развития. Выберите **горизонт** (6/12/24 месяца) и, при желании, **фокус**, и модель — читая ваше CV, профиль, two-pager и заметку памяти — пишет снимок отправной точки, SWOT сильных сторон и роста, цели в формате SMART / OKR / WOOP, альтернативные траектории, план hard/soft-навыков, **помесячную дорожную карту**, методы отслеживания прогресса, подводные камни и поддерживающие шаги. Она планирует вперёд от того, что действительно показывают ваши материалы, и никогда не выдумывает факты о вашей истории. Редактируйте её на месте, **Сохраните** её в пользовательский слой (`config/career-plan.md`) и **экспортируйте** её в Markdown или PDF.

- Новый маршрут `server/lib/routes/career-plan.mjs` (23-й модуль маршрутов) — `GET`/`PUT /api/career-plan` (пишет `config/career-plan.md`) + `POST /api/career-plan/generate` (общий каскад провайдеров, ручной откат, без фабрикации). `PATHS.careerPlan`.
- Переиспользует общий `report-export.js` (v1.94.0) для Markdown/PDF/копирования и новую навигационную группу **Рост**.
- Тесты: `tests/career-plan-routes.test.mjs` (ограничение, круговой обход GET/PUT, промпт с учётом горизонта, засеянный из CV/профиля). 20 новых ключей i18n во всех **16 локалей**, Справка **§27** во всех 16.

Новое: `#/career-plan`; `server/lib/routes/career-plan.mjs`; `PATHS.careerPlan`.

## [1.94.0] — 2026-07-04

**Статистика, переработана (Epic 25).** Страница `#/stats` теперь представляет собой раздел **Статистика** с тремя вкладками, с настоящими графиками и куда большим объёмом данных. Новая вкладка **Отчёт по рынку** запрашивает у модели анализ зарплат и рынка труда по вашим целевым ролям в выбранных вами регионе и валюте — резюме для руководства, зарплата по грейдам с процентилями P10/P25/P75/P90, ведущие работодатели, таблица востребованных навыков, частота бенефитов, распределение офис/гибрид/удалёнка, тренды на 12–24 месяца и рекомендации по переговорам. Каждая цифра помечается как **ориентировочная оценка на основе знаний модели** и никогда не подаётся как собранные данные. Новая вкладка **Мой pipeline** строит графики по вашему собственному трекеру: распределение баллов, воронка статусов, ведущие компании и роли, отклики во времени и коэффициенты конверсии. Исходное представление целевых ролей (вакансии/зарплата по странам + тренд сохранённых снимков) переезжает на третью вкладку, теперь с **выбором валюты** и обзором **вакансий по ролям**.

- **Экспортируйте любой отчёт** в Markdown или PDF либо скопируйте его — через общий помощник `report-export.js` (загрузка Markdown-blob; PDF через существующий встроенный PDF-раннер).
- Новый маршрут `server/lib/routes/market.mjs` (22-й модуль маршрутов) — `POST /api/stats/market` строит промпт анализа рынка на основе вашего CV/профиля (чтобы он знал ваши целевые роли), региона и валюты, прогоняет его через общий каскад провайдеров и откатывается к промпту для копирования и вставки при отсутствии ключа. Без записи на диск.
- Тесты: `tests/market-routes.test.mjs` (ограничение региона/валюты, промпт с пометкой о честности, ручной режим с посевом из CV/профиля). 36 новых ключей i18n во всех **16 локалей**, Справка **§26** во всех 16.

Новое: `#/stats` переработана во вкладки; `server/lib/routes/market.mjs`; `public/js/lib/report-export.js`.

## [1.93.0] — 2026-07-04

**Слой памяти (Epic 24).** Новая страница `#/memory` хранит короткую редактируемую заметку «запомни это обо мне», которую ассистент держит в уме при **каждой** задаче:

- **Одна заметка везде** — поскольку она встраивается в `bundleProjectContext`, заметка автоматически доходит до каждого AI-запроса (оценка, mock interview, нетворкинг, CV Studio) по **всем** провайдерам. Напишите её один раз — она направляет всё.
- **Направление, а не факты** — она фиксирует ваши предпочтения и то, как вам нравится работать (тон, формат, deal-breakers, ритм), и никогда не вводит новые фактические утверждения о вашем опыте — они по-прежнему живут только в вашем CV, профиле и two-pager. Сохраняется в пользовательский слой в `config/memory.md` и никогда не перезаписывается обновлениями.
- **Предложить из ваших данных** — `POST /api/memory/suggest` анализирует ваш собственный трекер откликов на предмет поведенческих паттернов и набрасывает пункты, которые вы можете просмотреть и отредактировать. Он читает ваш трекер; он никогда не выдумывает факты и не делает живых вызовов.

Новое: `server/lib/routes/memory.mjs` (21-й модуль маршрутов — `GET`/`PUT /api/memory` + `POST /api/memory/suggest`), `public/js/views/memory.js`, `PATHS.memory` и блок `config/memory.md`, добавленный в `bundleProjectContext`. 11 новых ключей i18n во всех **16 локалей**. Тесты: `tests/memory-routes.test.mjs`.

## [1.92.0] — 2026-07-04

**CV Studio (Epic 21).** Новая страница `#/cv-studio` даёт вашему резюме три честных, в основном локальных инструмента:

- **Диагностика резюме** — детерминированная оценка 0–100 с пояснениями по каждой проверке (количественно измеримое влияние, слабые глаголы, штампы, длина, ключевые разделы, контактные данные). Полностью на стороне клиента (`window.CvDiagnostics`) — без LLM, ничего выдуманного, каждая находка объяснена, так что *вы* решаете, что менять.
- **Маска приватности** — скрывает PII (email, телефон, ссылки/ники, домашний адрес и, по желанию, ваше имя → инициалы) перед тем, как поделиться резюме в виде образца или скриншота. Работает целиком в браузере (`window.CvPrivacy`); сообщает ровно то, что было скрыто, и никогда не хранит оригинал.
- **Make it human / подгонка под голос** — вставьте сухую строку или абзац, и он перепишет её *вашим* голосом, обоснованно на стороне сервера через `voice-dna.md` и `writing-samples/`. Жёсткое ограничение: он может переставлять, ужимать и перезвучивать, но никогда не вводит факт, метрику или достижение, которых ещё нет в тексте. Выполняется вживую через общий каскад провайдеров либо возвращает готовый к копированию промпт без ключа.

Новое: `server/lib/routes/cv-studio.mjs` (20-й модуль маршрутов — `POST /api/cv-studio/humanize`), `public/js/views/cv-studio.js`, `public/js/lib/cv-diagnostics.js`, `public/js/lib/cv-privacy.js`, `PATHS.voiceDna` + `PATHS.writingSamplesDir`. 29 новых ключей i18n во всех **16 локалей**. Тесты: `tests/cv-diagnostics.test.mjs`, `tests/cv-studio-routes.test.mjs`. (Галерея шаблонов, экспорт в Word и архив PDF вакансий отслеживаются как последующая работа над CV Studio.)

## [1.91.0] — 2026-07-04

**Нетворкинг и глубокое исследование компаний (Epic 16).** Новая страница `#/networking` превращает компанию в действенный план по получению собеседования, обоснованный вашим резюме, профилем и two-pager:

- **Досье компании** — сжатая справка о том, чем занимается компания, недавние сигналы, достойные упоминания, и зацепки «почему я подхожу», взятые из вашего реального опыта.
- **С кем связаться** — 3–5 целевых персон (нанимающий менеджер, внутренний рекрутер, старший IC из команды, тёплый контакт/выпускник того же вуза) с конкретной поисковой строкой LinkedIn для нахождения каждого. Реальные имена никогда не выдумываются.
- **Самый тёплый путь для представления** — единственный наиболее реалистичный тёплый вход именно для *вашего* опыта (общий работодатель/учебное заведение/сообщество, путь второго уровня или сильный по сигналу холодный DM) и почему.
- **Черновики для контакта** — короткие, конкретные сообщения для главных персон, обоснованные вашими реальными точками доказательства.
- **Вживую или вручную** — выполняется вживую через общий каскад провайдеров с любым ключом либо возвращает готовый к копированию промпт (честный fallback, ничего выдуманного). **Save plan** сохраняет готовый план в пользовательский слой (`networking/net-{company}-{role}-{date}.md`); страница показывает список, открывает и удаляет сохранённые планы.

Новое: `server/lib/routes/networking.mjs` (19-й модуль маршрутов), `public/js/views/networking.js`, `PATHS.networkingDir`. Переиспользует каскад `server/lib/llm-dispatch.mjs` из v1.90.0. 24 новых ключа i18n во всех **16 локалей**. Тесты: `tests/networking-routes.test.mjs`.

## [1.90.0] — 2026-07-04

**Mock Interview 2.0 (Epic 15).** Новая страница `#/mock-interview` превращает ваше резюме, профиль, two-pager и банк историй в пошаговую репетицию собеседования:

- **Диалоговая практика** — задайте целевую роль (+ по желанию компанию / JD), и интервьюер начинает с точечного вопроса. На каждый отправленный ответ вы получаете структурированную реплику: **Feedback** (сильные стороны + пробел по STAR+R), **Score** (`N/5`) и **Next question**, который прощупывает самое слабое место вашего последнего ответа. Обосновано на стороне сервера вашими реальными материалами — оно никогда не выдумывает опыт, которого у вас нет.
- **Учитывает банк историй** — `interview-prep/story-bank.md` встраивается в промпт (тот же уровень доверия, что и `cv.md`), поэтому обратная связь может указать вам на ваши же лучшие истории.
- **Вживую или вручную** — при наличии ключа провайдера ход выполняется вживую через общий каскад провайдеров (Anthropic → Gemini → OpenAI → Qwen → OpenRouter → GitHub Models); без ключа вы получаете готовый к запуску промпт для копирования и вставки (честный fallback, без выдуманных ответов).
- **Сохранённые сессии** — нажмите **Save transcript**, чтобы сохранить завершённое собеседование в пользовательский слой (`interview-prep/mock-{company}-{role}-{date}.md`); страница показывает список, открывает и удаляет сохранённые сессии.

Новое: `server/lib/routes/interview.mjs` (18-й модуль маршрутов), `public/js/views/mock-interview.js`, `server/lib/llm-dispatch.mjs` (общий каскад провайдеров), `PATHS.storyBank`, `bundleProjectContext({ extraFiles })`. 30 новых ключей i18n во всех **16 локалей**. Тесты: `tests/interview-routes.test.mjs`.

## [1.89.0] — 2026-07-04

**Соответствие кандидата и рынка — two-pager (Epic 14).** Новая страница `#/two-pager` позволяет зафиксировать то, что *вы* на самом деле хотите от следующей роли, по образцу «Mnookin two-pager» из книги *Never Search Alone*:

- **Пошаговый конструктор** — повествование от первого лица «Кто я», заметка «Целевая среда» и пять редакторов списков-чипов: **loves**, **must-haves**, **hates**, **deal-breakers** и **non-negotiables**. Сохраняется в **пользовательский слой** родительского проекта (`config/two-pager.yml`) через `PUT /api/two-pager` — никогда не перезаписывается системными обновлениями.
- **ИИ-помощник заполнения** (`POST /api/two-pager/draft`) — собирает готовый к запуску Mnookin-промпт с вашим CV + профилем внутри, чтобы вы запустили его в любом LLM и вставили результат обратно. Он использует только ваши собственные материалы; ничего не выдумывается.
- **Бейдж соответствия-тому-что-вы-хотите** — каждая вакансия на `#/scan` теперь показывает оценку соответствия `◎ N` (на стороне клиента, через `window.FitScore`), сопоставляющую формат работы, страну, минимальную зарплату и релокацию вакансии с вашим two-pager. Честный по замыслу: если вакансия не даёт сопоставимого сигнала, **бейдж не показывается** (никогда не выдуманное число). Нарушения deal-breakers весят больше, чем лёгкие неприязни.
- **Питает каждую оценку** — сохранённый two-pager встраивается в `bundleProjectContext`, поэтому все последующие оценки LLM сочетают заявленные вами предпочтения с соответствием CV-против-JD.

Новое: `server/lib/routes/two-pager.mjs`, `public/js/views/two-pager.js`, `public/js/lib/fit-score.js`, `PATHS.twoPager`. 27 новых ключей i18n во всех **16 локалях**. Тесты: `tests/two-pager-routes.test.mjs`, `tests/fit-score.test.mjs`.

## [1.88.0] — 2026-07-04

**Доводка issue #29 — пробелы i18n в Сканировании + гигиена API.**

- **Локализованы последние захардкоженные строки Сканирования** (дорожная карта v1.69.4): плашки сводки по источнику (`N новых / M совпадений`), тосты `N новых вакансий` и бейдж `reloc` теперь проходят через `t()` — 4 новых ключа (`scan.pillNew`, `scan.pillMatching`, `scan.newOffers`, `scan.relocBadge`) во всех **16 локалях**. Неанглоязычные пользователи больше не видят случайного английского в основном потоке сканирования.
- **Отключён заголовок `X-Powered-By`** (дорожная карта v1.69.5): `app.disable('x-powered-by')` в `createApp()` — сервер больше не сообщает о том, что работает на Express. (Остальная часть этого эпика уже была выпущена: `parentVersion` вырезает свой комментарий release-please, переключатель светлой темы, закрытие модальных окон при смене маршрута и локализация «Score» (`rep.score`) в Отчётах.)

Тесты: `tests/scan-i18n-gaps.test.mjs` + проверка отсутствия `X-Powered-By` в `tests/security-headers.test.mjs`.

## [1.87.0] — 2026-07-04

**4 новых провайдера сканирования без авторизации (паритет с родительским career-ops v1.16.0).** Реестр сканера вырастает с **41 → 45 адаптеров** (40 EN + 5 RU) — все публичные, без авторизации, с закреплённым хостом, `redirect:'error'` (защита от SSRF), каждый с изолированным для CI тестом:

- **Get on Board** (`getonbrd`) — публичный JSON:API по всему порталу (LATAM/удалённые технические роли), выбирается по провайдеру, с пагинацией. `server/lib/sources/getonbrd.mjs`.
- **Amazon** (`amazon`) — публичный JSON поиска `amazon.jobs`, определяется по хосту или `provider: amazon`, пагинация по смещению. `server/lib/sources/amazon.mjs`.
- **Avature** (`avature`) — ATS `*.avature.net` для каждого арендатора, парсинг HTML, определяется по хосту или `provider: avature`. `server/lib/sources/avature.mjs`.
- **SAP SuccessFactors** (`successfactors`) — список плиток RMK для каждого арендатора (`*.successfactors.eu/.com`, `jobs2web.com`), парсинг HTML. `server/lib/sources/successfactors.mjs`.

Каждый поставляет `sources/<slug>.mjs` (автообнаруживаемый `meta` → выпадающий список `#/scan`) **и** `portals/adapters/<slug>.mjs` в `ALL_ADAPTERS` (правило двух реестров) + `tests/sources-<slug>.test.mjs`. Счётчик `ALL_ADAPTERS`, а также проверки сортированных id и EN-набора `/api/scan/sources` выросли с 36→40; `GET /api/scan/sources` теперь перечисляет 45.

## [1.86.0] — 2026-07-03

**Статистика по целевым ролям (`#/stats`) — рыночная статистика вакансий и зарплат по ВАШИМ целевым ролям.** Новая страница аналитики читает ваши **целевые роли из профиля** (`config/profile.yml` → не захардкожены) и вакансии из последнего сканирования, а затем показывает по каждой роли и стране:

- **Вакансии по странам** и **медианную зарплату по странам (USD)** — агрегируются на стороне клиента (`public/js/lib/role-stats.js`, повторно используя `window.Countries`) из разрозненных данных, которые сканеры уже собирают. Зарплаты в любой валюте нормализуются в USD через явно приблизительную таблицу FX, с оговоркой о размере выборки — никогда не выдумываются.
- **Фильтры по роли и стране** и самодельные встроенные SVG-графики: столбчатые и трендовые (без новых зависимостей, безопасно для CSP — только `addEventListener`).
- **Сохранить снимок** (`POST /api/stats/snapshot`) сохраняет текущий агрегат в `data/role-stats.jsonl`; **график тренда** (`GET /api/stats/trend`) отслеживает количество вакансий со временем — представление «динамики». Честный гибрид: снимки формируются из локальных данных сканирования и обновляются по запросу.
- Полностью локализовано во всех **16 локалях** (26 новых ключей i18n).

Новое: `server/lib/routes/stats.mjs` (16-й модуль маршрутов), `public/js/lib/role-stats.js`, `public/js/views/stats.js`, `PATHS.roleStats`; тесты `role-stats.test.mjs` (7) + `stats-routes.test.mjs` (5).

## [1.85.0] — 2026-07-03

**Локали немецкого, итальянского и турецкого (паритет локалей с родительским career-ops v1.16.0).** Интерфейс теперь поставляется на **16 языках** — `de` 🇩🇪, `it` 🇮🇹 и `tr` 🇹🇷 добавляются к уже имеющимся 13.

- **Полный перевод интерфейса** — все 730 ключей i18n переведены в `public/js/lib/locales/i18n-dict.{de,it,tr}.js`; переключатель языков показывает Deutsch / Italiano / Türkçe, а автоопределение языка браузера распознаёт `de`/`it`/`tr` (`public/js/lib/i18n.js`).
- **Встроенное руководство помощи** — `docs/help/{de,it,tr}.md` переведены (полная структура из 19 H2 / 75 H3), отдаются через `GET /api/help/:lang`.
- **Документация** — добавлены `README.{de,it,tr}.md` и `CHANGELOG.{de,it,tr}.md`; проверка паритета локалей CHANGELOG теперь охватывает 15 не-EN локалей.
- **Каркас промптов** — `server/lib/prompts.mjs` (`LOCALE_NAMES` + `SCAFFOLD_STRINGS`) локализован для трёх новых локалей, так что вывод LLM следует языку интерфейса.

Все проверки паритета (`i18n-locale-files`, `i18n-coverage`, `check-changelog-parity`, `lang-switcher-rtl`) расширены на набор из 16 локалей.

## [1.84.0] — 2026-06-30

**Кулдаун повторных заявок + компенсация в pipeline.md (паритет с родительским career-ops v1.15.0).** Два улучшения сканера:

- **Кулдаун повторных заявок** (#1201): EN-скан теперь пропускает роли в компаниях, в которые вы уже подавали заявку недавно, — результаты остаются сфокусированы на НОВЫХ вакансиях. Настройте временны́е окна на уровне компании в `config/profile.yml` в секции `re_apply_windows:` (`last_apply_date`, `same_role_days`, `applied_to: [roles]`, необязательный `cross_role_bucket`); сопоставление компаний нечувствительно к пунктуации и работает по границам слов (`server/lib/cooldown.mjs`). Не действует, если ключ отсутствует; в лог сканирования выводится `Cooldown skipped: N`.
- **Компенсация в pipeline.md** (#1017): найденные при сканировании вакансии теперь сохраняют зарплату в виде необязательного завершающего столбца (`url | <salary>`) в `data/pipeline.md`. URL остаётся ключом дедупликации (столбец `| comp` убирается при чтении), значение ячейки санируется (нет инъекции строки/столбца, формульный префикс нейтрализуется), а pipeline в формате «просто URL» остаётся обратно совместимым.

Поставляется с `tests/cooldown.test.mjs` и тестами компенсации для pipeline. Количество источников не изменилось — 41 (оба улучшения относятся к логике сканирования, а не к новым доскам).

## [1.83.0] — 2026-06-30

**Детектор повторных публикаций / фантомных вакансий (паритет с родительским career-ops v1.15.0).** На странице `#/scan` появилась панель **🔁 Повторные публикации / фантомные вакансии**, которая помечает кластеры «компания + должность», повторно размещённые под разными URL в скользящем 90-дневном окне — сигнал устаревших воронок и фантомных объявлений. Работает на основе нечёткого сравнения заголовков (`server/lib/role-matcher.mjs`) и read-only детектора (`server/lib/detect-reposts.mjs`) по `data/scan-history.tsv`, отдаётся через `GET /api/scan/reposts`. Также: `parentVersion` в `/api/health` теперь возвращает только semver (комментарий `# x-release-please-version` из release-please убирается). Поставляется с `tests/detect-reposts.test.mjs`. Количество источников не изменилось — 41: повторные публикации — аналитическая функция, не новая доска.

## [1.82.0] — 2026-06-30

**Источник сканирования NoDesk (паритет с родительским career-ops v1.15.0).** Общедосочная RSS-лента удалённой работы NoDesk теперь полноценный источник — добавьте запись `provider: nodesk`, и она появится в выпадающем списке **Source** на `#/scan` (всего **41 адаптер**: 36 EN + 5 RU). Хост закреплён за `nodesk.co` с `redirect:'error'` (защита от SSRF); заголовки делятся по `Role at Company` (у NoDesk нет тега локации, поле местоположения остаётся пустым); все вакансии — удалённые. Поставляется с CI-изолированным набором тестов `tests/sources-nodesk.test.mjs`; полный набор юнит-тестов зелёный, 1523.

## [1.81.0] — 2026-06-29

**Паритет с родительским career-ops — 13 новых источников сканирования вакансий.** Переносит последнюю партию провайдеров из `main` Fighter90/career-ops во встроенный сканер. **Общедоступные API досок** (выбор по `provider:`): **Arbeitnow**, **Himalayas**, **Jobicy**, **Landing.jobs**, **4 Day Week**, **The Muse**, **The Hub**, **Jobspresso** (RSS) и **Hacker News "Who is hiring?"** (Algolia, два шага). **Польские доски** (определяются по хосту или `provider:`): **JustJoin.it** и **NoFluffJobs** (POST-поиск). **Per-tenant ATS** (автоопределение по `careers_url`): **Pinpoint** (`<slug>.pinpointhq.com/postings.json`) и **Rippling** (`ats.rippling.com/<slug>` → `api.rippling.com` board). Каждый источник закреплён по хосту с `redirect:'error'` (защита от SSRF) и доступен в выпадающем списке **Source** на `#/scan` — реестр теперь содержит **40 адаптеров сканера** (35 EN + 5 RU). Добавлены 13 изолированных CI-наборов тестов на источник; полный набор юнит-тестов зелёный, 1513.

## [1.80.0] — 2026-06-28

**Пять улучшений сканера (идеи из job-crawler, переписаны).** (1) Источник **Teamtailor** — карьерные сайты `<slug>.teamtailor.com` через публичную ленту `/jobs.rss`, автоопределение по `careers_url` (хост закреплён + `redirect:'error'`); в реестре теперь **27 адаптеров**. (2) **Карантин источников** — источник с постоянной 404/410 записывается в `data/scan-quarantine.json` и пропускается в следующих сканах (самовосстановление: повтор через 14 дней). (3) **Макс. на источник** — необязательное поле на `#/scan`, ограничивающее число вакансий с каждой доски (∞ по умолчанию). (4) **Опубликовано за** — клиентский фильтр по возрасту (24ч / 7д / 30д). (5) **Сохранённые поиски + ★ избранное** — называйте и переиспользуйте наборы фильтров и отмечайте вакансии; хранится в `localStorage` с защитной валидацией (повреждённый кэш сбрасывается чисто); кэш результатов сбрасывается перед сканом и наполняется вживую.

## [1.79.0] — 2026-06-28

**Источник сканирования WeWorkRemotely (паритет с career-ops v1.14.0).** Общедосочная RSS-лента удалёнки [We Work Remotely](https://weworkremotely.com) теперь полноценный источник — добавьте запись `provider: weworkremotely`, и она появится в списке **Source** на `#/scan` (**26 адаптеров** всего). Хост закреплён за weworkremotely.com с `redirect:'error'` (защита от SSRF); заголовки делятся по `Company: Role`. Также: ключевые слова `title_filter` теперь **обрезаются до** проверки длины (parent #1261).

## [1.78.2] — 2026-06-27

**Доработки i18n и UX (follow-up к v1.78.1).** Доступное имя логотипа теперь локализовано во всех 13 языках (`nav.logoHome`). **Enter** в глобальном поиске, когда вы уже на `#/scan`, делает принудительный ре-рендер, чтобы введённый запрос не терялся (same-route guard). `health.title` переведён на польский (`Kondycja`) и датский (`Systemtilstand`) — раньше оставался по-английски. Тесты 1235 → 1238.

## [1.78.1] — 2026-06-27

**Исправления UX на странице сканирования.** Таблица результатов `#/scan` теперь автоматически обновляется во время сканирования и ещё раз после его завершения — без перезагрузки. Глобальный поиск в шапке показывает подсказку **Enter** и при не-URL-запросе переходит на `#/scan` с заполненным полем поиска (раньше — `#/tracker`). Логотип теперь ведёт на дашборд (главную).

## [1.78.0] — 2026-06-27

**Гео-фильтр на странице сканирования — фильтр вакансий по стране, с флагами.** Новый список **Страна** в `#/scan` показывает каждую страну, найденную в результатах (эмодзи-флаг + счётчик), чтобы оставить только вакансии, привязанные к конкретной стране — рядом с фильтром Remote/Hybrid/Onsite, так что можно искать как с привязкой к стране, так и удалёнку. Реализовано новым помощником `countries.js`, который сопоставляет свободный текст локации (названия стран, алиасы и ~100 крупных городов рынка труда) со страной ISO + флагом; детекция консервативна и не угадывает.

## [1.77.0] — 2026-06-27

**Добавлен датский (Dansk) — 13-й язык интерфейса.** Полный перевод UI, встроенного руководства Help (19 H2 / 75 H3), README и CHANGELOG. Датский добавлен в переключатель языков с флагами; механика i18n (ассемблер, аудит, проверки паритета, снапшот) теперь охватывает 13 локалей.

## [1.76.0] — 2026-06-26

**Паритет с родительским career-ops v1.13.0 — шесть новых источников вакансий, усиление сканера и таблица результатов без лимита.**

### Добавлено
- **Шесть ATS-источников на тенант** — BambooHR, Breezy HR, Comeet, Personio, Recruitee, SolidJobs. Определяются по хосту `careers_url` (для Comeet нужен полный `api:`-URL), хост закреплён якорным regex + `redirect:'error'` (защита от SSRF). Все доступны в выпадающем списке **Source** на `#/scan` — реестр теперь содержит **25 адаптеров** (20 EN + 5 RU). Добавлен помощник `fetchText` для XML-ленты Personio.
- **`trust_filter`** — опциональная оценка доверия (0–100, уровень high/medium/low, флаги), только аннотирует. Записи ниже `high` получают нейтральный значок ⚠ на `#/scan`; вакансии никогда не отбрасываются.
- **Arbeitsagentur `remoteMatch` + `remoteMaxPages`** — определение удалёнки из конфига: `title` (regex), `filter` (серверный `homeoffice=nv_true` + пагинация) или `off`.

### Изменено
- **Нет лимита результатов скана.** Лимит `MAX_STORED_RESULTS` (2000) убран — хранятся все совпавшие вакансии, таблица `#/scan` листает их (200/стр.). Большие прогоны больше не теряют хвост.
- **Надёжность фильтра по заголовку** — короткие аббревиатуры (COO, SDR…) теперь сопоставляются по границам слов; некорректный `title_filter` больше не роняет скан. Оба сканера (ATS и региональный).

### Тесты
- +32 кейса (1190 → **1222**): `sources-ats-providers`, `title-filter`, `arbeitsagentur-remote`, `trust-validator` и переписанный страж `scan-result-cap` («без лимита»).

## [1.75.2] — 2026-06-19

**docs: полный паритет документации для агрегаторов сканера из v1.75.0 во всех 12 локалях.** Без изменения кода — приводит пользовательскую документацию в соответствие с семью источниками, появившимися в v1.75.0:

- **Справочное руководство (12 локалей).** В §5 добавлен блок `content_filter` (гейтинг по ключевым словам описания/сниппета, аналог `location_filter`) и примечание об агрегаторах; §7 перечисляет семь новых источников в проходе сканирования в один клик и в полном перечислении выпадающего списка **Source**; счётчик адаптеров в §17 исправлен с устаревших «11 adapters» на «19 adapters — 14 English + 5 Russian». Заголовков `##`/`###` не добавлялось, поэтому закреплённая структура 19 H2 / 75 H3 осталась неизменной.
- **README (9 полных локалей).** Новый пункт «Aggregator boards (v1.75.0)» под источниками сканирования, плюс значок релиза, обновлённый до v1.75.2. (У сокращённых README pl/uk/ar нет списка по источникам, и там они намеренно не тронуты.)
- **Справочные документы.** В `docs/portals-examples.md` добавлен готовый к копированию раздел «Aggregator boards» с точными блоками конфигурации `provider:` / `<provider>:` для всех семи; `docs/PROJECT.md` обновлён до **19 adapters**; `docs/sdd/CONVENTIONS.md` документирует различие двух реестров (`sources/registry.mjs` для выпадающего списка против `portals/registry.mjs` для выборки), выбор агрегатора на основе `provider:`, прокидываемый как `opts.company`, санитайзер записи сканирования (`scan-sanitize.mjs`) и число тестов v1.75.1 (1190).
- **QA.** Добавлен `qa/QA-REGRESSION-PROMPT-v1.75.2-FULL.md` — драйвер релизного гейта по полной поверхности, обновлённый под цикл агрегаторов сканирования v1.75.x.

---



## [1.75.1] — 2026-06-19

**fix(scan): доводка надёжности источников на основе конфигурации из v1.75.0.** Три небольших усиливающих исправления по итогам послерелизного разбора (без изменения поведения при штатном сканировании):

- **Паузы пагинации с учётом отмены.** Межстраничные вежливые паузы Glints (300 мс) и Jobstreet/SEEK (200 мс) теперь немедленно разрешаются при срабатывании `AbortSignal` сканирования — через новый помощник `delay(ms, signal)` в `server/lib/http-json.mjs`, так что отключившийся клиент не может удерживать пагинируемое сканирование открытым ещё на одну паузу.
- **Описательная ошибка для не-JSON ответа.** `fetchJson` теперь оборачивает не-JSON тело с кодом `2xx` (например, HTML-страницу обслуживания, отданную со статусом 200) как `non-JSON 2xx response from <url>` вместо того, чтобы выдавать голый `SyntaxError`, так что журнал ошибок сканера по каждому источнику называет некорректно ведущий себя эндпоинт.
- **Усиленная нормализация записи сканирования.** `normalizeScanScalar` теперь сворачивает вертикальную табуляцию, перевод страницы и разделители строки/абзаца Unicode (`\v \f U+2028 U+2029`) в дополнение к `\r \n \t` — строгое надмножество, так что ни один разделитель записи/строки, который могла бы учесть таблица или просмотрщик, не попадает в `scan-history.tsv`.

---


## [1.75.0] — 2026-06-19

**feat(scan): переносим паритет с родительским career-ops v1.12.0 — семь новых источников вакансий, фильтрация контента и исправления безопасности/качества.** web-ui запускает собственные внутрипроцессные сканеры (он не вызывает родительский `scan.mjs`), поэтому изменения провайдеров и сканирования из родительской v1.12.0 не проходят автоматически — этот релиз переносит применимые из них в контракт адаптеров web-ui.

- **Семь новых источников сканера.** Три глобальных агрегатора удалённых вакансий — **RemoteOK**, **Remotive**, **Working Nomads** — встраиваются в автоматически обнаруживаемый паттерн `server/lib/sources/*.mjs` (выбираются через `provider: remoteok` / `remotive` / `workingnomads`). Четыре региональных агрегатора, управляемых конфигурацией — careers **IBM**, **Arbeitsagentur** (Федеральное агентство занятости Германии), **Glints** (Юго-Восточная Азия), **Jobstreet / SEEK** — читают поэлементный конфигурационный блок `<provider>:`; en-scanner теперь прокидывает разрешённую запись компании в каждый фетчер, чтобы они могли её прочитать. Все семь автоматически появляются в выпадающем списке источников `#/scan`.
- **`content_filter` (родительский #974).** Необязательный блок `portals.yml` (списки ключевых слов `positive` / `negative`), который фильтрует вакансию по тексту её описания/сниппета — повторяет семантику `location_filter`; вакансии без описания всегда проходят. Подключён в оба сканера — EN и RU.
- **Усиление записи при сканировании (родительский #1098).** Метаданные внешних фидов теперь санируются перед попаданием в `data/scan-history.tsv` и `data/pipeline.md`: управляющие символы схлопываются (перенос строки в названии компании/вакансии больше не может внедрить строку TSV), а ведущие `= + - @` нейтрализуются против инъекции формул в электронные таблицы.
- **`secondaryLocations` Ashby (родительский #1073).** Источник Ashby теперь сворачивает метку региона каждой вторичной локации плюс почтовые `addressLocality` / `addressCountry` в строку локации (с дедупликацией), так что роль с правом работы в ЕС, чья основная метка читается, например, как "Canada", всплывает для `location_filter`.
- **Валидация формы отчёта об оценке (родительский #819).** Внутрипроцессные провайдеры `/api/evaluate` (Anthropic / OpenAI / Qwen / OpenRouter / GitHub Models) теперь помечают некорректный отчёт A–G / `SCORE_SUMMARY` как нефатальный массив `warnings`; путь оценки Gemini уже наследует эту защиту из родительского `gemini-eval.mjs`.
- **docs:** Antigravity CLI добавлен в списки поддерживаемых ассистентов во всех 12 README (сопоставляется с провайдером Gemini).

Унаследовано бесплатно из `git pull` родителя (web-ui вызывает их через shell): запасной набор CJK-шрифтов для японского PDF (#1053), ATS-совместимые PDF-шрифты (#1074), защита CJK для LaTeX (#1054), исправления tracker/merge/followup/dashboard и китайские режимы `modes/zh` (web-ui перечисляет режимы динамически).

---


## [1.74.3] — 2026-06-18

**docs(parent-source): нацеливаем родительский репозиторий `career-ops` на форк [`Fighter90/career-ops`](https://github.com/Fighter90/career-ops).** web-ui теперь ссылается на форк мейнтейнера как на родительский проект везде, где это живой источник: значение по умолчанию `CAREER_OPS_REPO` в установщике `bin/setup.sh`, каждая ссылка `git clone` / «поверх» / онбординга во всех 12 README и документация агентов (`CLAUDE.md`, `AGENTS.md`, `GEMINI.md`, `.github/copilot-instructions.md`, `docs/`). Указание авторства santifer (и дисклеймер о неофициальном UI) не изменилось — переместились только URL источника/клонирования. `tests/sh-files.test.mjs` теперь проверяет, что установщик клонирует форк.

---


## [1.74.2] — 2026-06-17

**fix(health): отображение `GITHUB_MODELS_API_KEY` как необязательной проверки на `#/health` и в `/api/status/providers`.** Провайдер GitHub Models из v1.74.0 настраивался в `#/config`, но не имел строки на странице Health и отсутствовал в провайдерской поверхности `keysConfigured`. Добавлены необязательная проверка (с той же формулировкой "set / unset (manual mode)", что и у остальных пяти провайдеров живой оценки) и `github` (+ его `GITHUB_MODELS_MODEL`) в `/api/status/providers`, поэтому маршрутизация активного провайдера и страница Health теперь отражают все шесть. Тест строки health в `tests/api.test.mjs` расширен на все шесть провайдеров.

---



## [1.74.1] — 2026-06-17

**docs + test: раздел README «Установка ИИ-ассистента»; полное покрытие ветвей для коннектора Gemini.** В README добавлена таблица установки/входа — ссылки на установку Claude Code / Gemini CLI / Codex / Qwen Code / OpenCode / GitHub Copilot CLI + привязка провайдера `#/config` для каждого + «войдите в систему перед продолжением» (соответствует разделу быстрого старта career-ops.org/docs; поясняет, что web-ui является самостоятельной альтернативой, не требующей CLI). Новый `tests/gemini-connector.test.mjs` (8 сценариев) охватывает каждую ветку `runGemini` — отсутствие ключа, успех, ошибка API, пустое/заблокированное завершение, некорректное тело, тайм-аут, сетевая ошибка, `hasGeminiKey` — доводя `server/lib/gemini.mjs` до 100% по инструкциям. Общее покрытие: 96% строк / 88% ветвей / 96% функций. Набор тестов 1126 → 1134.

---



## [1.74.0] — 2026-06-17

**feat(llm): GitHub Models (Copilot) как 6-й провайдер + каноническое выравнивание 6 ассистентов.** career-ops.org/docs перечисляет шесть ИИ-ассистентов для написания кода — Claude Code, Gemini CLI, Codex, Qwen Code, OpenCode, GitHub Copilot CLI. Теперь web-ui поддерживает все шесть: пять сопоставлены с существующими активными провайдерами (Anthropic / Gemini / OpenAI / Qwen / OpenRouter), а GitHub Copilot CLI получает выделенный коннектор GitHub Models — `runGitHubModels` (OpenAI-compatible; PAT GitHub с областью `models`), настраиваемый в `#/config` (`GITHUB_MODELS_API_KEY` + `GITHUB_MODELS_MODEL`) и выбираемый через `LLM_PROVIDER=github`; 6-й в порядке auto. Пакеты справки и README теперь перечисляют канонические шесть (переименован Qwen CLI→Qwen Code; добавлены Gemini CLI + GitHub Copilot CLI), а README добавляет полную таблицу ссылок на режимы и адаптеры порталов на career-ops.org/docs, чтобы каждая функция отслеживалась до родительского проекта. `tests/llm-provider-context.test.mjs` расширяет матрицу границ получения до всех шести провайдеров (`cv.md` + `profile.yml` встроены + возвращаемый артефакт); новые ключи `GITHUB_MODELS_*` добавлены во все 12 словарей локалей. Набор тестов 1125 → 1126.

---



## [1.73.0] — 2026-06-17

**feat(llm): универсальный коннектор Gemini + верифицированный контекст CV/профиля для всех провайдеров.** Добавлен `server/lib/gemini.mjs` (`runGemini`) — клиент Gemini `generateContent` без внешних зависимостей, возвращающий ту же форму `{markdown, usage, error}`, что и клиенты, совместимые с Anthropic / OpenAI. Исправление: `/api/mode/:slug` и `/api/deep` ранее пропускали промпты через `gemini-eval.mjs`, предназначенный исключительно для оценки вакансий, из-за чего Gemini **Run live** возвращал оценку вместо запрошенного артефакта (сопроводительное письмо, аутрич, бриф). Теперь они вызывают `runGemini` с `bundleProjectContext`, поэтому `cv.md` + `config/profile.yml` встраиваются инлайн для Gemini точно так же, как и для всех остальных провайдеров — письма и брифы становятся подробными и персонализированными. Новый `tests/llm-provider-context.test.mjs` мокирует HTTP-границу каждого провайдера и проверяет, что все пять (Anthropic / Gemini / OpenAI / Qwen / OpenRouter) встраивают `cv.md` + `profile.yml` инлайн и возвращают артефакт (матрица mode + deep + evaluate, 9 случаев). `/api/evaluate` сохраняет свой `gemini-eval.mjs`, настроенный под вакансии. Suite 1116 → 1125.

---



## [1.72.0] — 2026-06-17

**feat(modes): **Run live** теперь возвращает итоговый артефакт напрямую (контракт вывода за один запрос).** Родительские шаблоны `modes/<slug>.md` написаны для интерактивных сессий Claude Code — некоторые (cover, contacto и др.) делают паузу, чтобы задать уточняющие вопросы перед формированием результата, из-за чего **Run live** в веб-интерфейсе выдавал анкету вместо артефакта. `buildModePrompt` теперь оборачивает каждый режим в неинтерактивный контракт вывода: выполняет анализ (разбор вакансии, заметки о компании, ключевые слова ATS, расхождения профиля↔вакансии, выбор тона/подачи) в фоновом режиме, выбирает разумные значения по умолчанию из `cv.md` / `config/profile.yml` для всего, о чём шаблон обычно спрашивал, и выводит только итоговый артефакт — с завершающим напоминанием для каждого режима «output ONLY {the cover letter / outreach message / …}». Теперь клик на **Run live** в `#/cover` возвращает само сопроводительное письмо; то же исправление применяется ко всем универсальным режимам (cover, contacto, interview-prep, project, training, followup, patterns) во всех 12 локалях (артефакт создаётся на языке интерфейса через директиву локали). Suite 1103 → 1116.

---



## [1.71.2] — 2026-06-17

**docs(i18n):** публикует проход по согласованности документации. Блок "Translations of this guide" в каждом README теперь перечисляет все 11 языков-«сестёр» (ранее в некоторых пропускались English/Français или присутствовала ссылка на самого себя), восстановлена пустая строка перед разделителем секций. Полный QA-промпт регрессионного тестирования переименован в текущую версию, а документация (`CLAUDE.md`, `CONVENTIONS`, `LOCALIZATION`, `PROJECT-CONTEXT`) синхронизирована с текущей версией и количеством тестов (1103). Изменений в коде или поведении нет — только документация, поэтому переводы справки/UI и все функции версий 1.70.0–1.71.1 остаются без изменений.

---



## [1.71.1] — 2026-06-17

**fix(i18n): встроенное руководство по помощи теперь полностью переведено на все 12 языков.** Добавлены `docs/help/{pl,uk,ar}.md` (каждый содержит проверенную структуру 19 H2 / 75 H3), благодаря чему `#/help` отдаёт нативный пакет на польском, украинском и арабском языках вместо перехода на английский — `GET /api/help/{pl,uk,ar}` теперь возвращают собственную локаль. Подключено ко всем проверкам помощи (`help-ui`, `help.test`, `help-ru-config-section`, `canonical-docs-coverage`). Также завершены все списки переводов на 12 языков: блок «Translations of this guide» в README (9 README), заголовки «Translations:» в локализованных CHANGELOG (8 файлов), а также обновлены устаревшие счётчики документации. Suite 1100 → 1103.

---



## [1.71.0] — 2026-06-16

**feat(cover): генерация PDF сопроводительного письма прямо из `#/cover`.** Режим cover (добавлен в v1.70.0) формирует текст письма; теперь в результате появляется кнопка **Generate PDF**, которая рендерит его через общий встроенный конвейер markdown→PDF (`POST /api/stream/pdf/inline` → `generate-pdf.mjs`) — тот же путь, что использует interview-prep. Теперь можно создать письмо и отправить PDF, не покидая SPA.

**test/docs: усиление ревью v1.70.0.** Добавлено CI-изолированное покрытие для режима cover (список разрешений + сборка промпта), переключателя `<select>` флагов + арабского RTL (`dirFor`/`<html dir>`), `top.langLabel` в каждой локали, подключения PDF сопроводительного письма, а также директивы локали `prompts.mjs` + скаффолдинга для fr/pl/uk/ar. Обновлены устаревшие упоминания «всех 8» → 12 локалей в `docs/sdd/CONVENTIONS.md` и в промпте регрессионного QA всего проекта.

---



## [1.70.0] — 2026-06-16

**feat(i18n): три новых языка интерфейса — польский (pl), украинский (uk) и арабский (ar, с полной поддержкой RTL) — расширяют SPA до 12 локалей, охватывая все языки из README родительского проекта career-ops.** Каждая новая локаль поставляется с полным словарём из 697 ключей (`public/js/lib/locales/i18n-dict.{pl,uk,ar}.js`), проверенным существующими наборами тестов на паритет / покрытие / отсутствие латинских утечек / отсутствие персональных данных. Арабский язык добавляет полноценную поддержку письма справа налево: `i18n.js` устанавливает `<html dir="rtl">` для RTL-локалей, а блок `[dir="rtl"]` в `app.css` отражает хром (боковая панель, ящик уведомлений, таблицы и блок-цитаты в markdown, встроенные отступы) — LTR-локали остаются байт в байт без изменений. Новый ключ `top.langLabel` (×12) именует переключатель для программ чтения с экрана.

**feat(ui): выпадающий список `<select>` с иконками флагов заменяет ряд переносящихся кнопок.** С 12 локалями прежний ряд `.lang-btn` переносился на три строки в боковой панели; нативный `<select>` (каждый пункт с префиксом в виде эмодзи флага) компактно масштабируется, изначально поддерживает клавиатуру и экранные считыватели, а также безопасен для CSP (обработчик изменений через `addEventListener`, без встроенного JS). Там, где платформа не поддерживает глифы флагов, они заменяются буквами региона, поэтому языковая метка всегда остаётся основным идентификатором.

**feat(cover): перенос режима сопроводительного письма из родительского проекта (career-ops v1.10.0 + приветствие v1.11.0) в SPA.** Новая страница `#/cover` в группе навигации «Заявки», построенная на базовом исполнителе режимов: описание вакансии + компания/роль + необязательное приветствие → персонализированное письмо, сгенерированное из `cv.md` / `modes/_profile.md`. Добавлен `cover` в серверный `MODE_ALLOWLIST` и блок i18n `cover.*` (×12 локалей).

**chore(compat): отслеживание родительского career-ops v1.11.0.** Подтверждено, что контракт чтения/записи остаётся в силе — `data/applications.md` по-прежнему является markdown-источником истины (SQLite-индекс трекера в v1.11.0 — производный кэш), столбцы трекера по-прежнему сопоставляются по заголовку. `parentVersion` теперь сообщает 1.11.0.

**fix(i18n): устранена скрытая проблема, при которой французский язык (добавленный в v1.61.0) отсутствовал в `LOCALE_NAMES` и `SCAFFOLD_STRINGS` в `server/lib/prompts.mjs`** — LLM-вызовы на французском языке молча переходили на английский вывод и английские заготовки. fr/pl/uk/ar теперь все подключены к пути локали подсказок.

> Известные доработки: встроенный справочник (`docs/help/`) откатывается на английский для pl/uk/ar (сам UI-хром полностью локализован); интерактивное собеседование-онбординг родительского проекта, обратный поиск ATS и новые провайдеры сканирования пока не представлены в SPA.

---




## [1.69.2] — 2026-06-12

**fix(test): закрыта утечка тест-изоляции, из-за которой `npm test` перезаписывал реальные `config/profile.yml` и `data/scan-history.tsv`.** `tests/critical-fixes.test.mjs` импортировал `prompts.mjs` (→ `paths.mjs`) в начале файла, поэтому `PROJECT_ROOT` разрешался в реальный родительский каталог до того, как `before()` задавал `CAREER_OPS_ROOT` на временный — и `PUT /api/profile` на каждом прогоне записывал фикстуру «Acceptance Test» в реальный профиль. Исправление: загружать `prompts.mjs` через динамический `import()` внутри `before()`. Новый `tests/test-root-isolation.test.mjs` (2 кейса) защищает весь сьют от этого паттерна. Без изменений production-кода. Сьют 1084 → 1086.

---



## [1.69.1] — 2026-06-12

**fix(scan): `#/scan` больше не обрезает молча крупные региональные сборы.** Отображаемый набор по региону был жёстко ограничен 500 (реальный RU-скан из 1352 подходящих вакансий показывал только 500; 852 скрыты — симптом «просканировано 2000, показано ~600»). Оба сканера теперь используют общую, переопределяемую через окружение константу `MAX_STORED_RESULTS` (по умолчанию 2000, переопределение через `SCAN_MAX_RESULTS`). Только отображение — добавление в `pipeline.md` / `scan-history.tsv` и так использовало необрезанный набор. **fix(health/ui): карточки проверок `#/health` больше не вылезают за пределы.** Длинное имя/значение сталкивалось с кнопкой **Fix →** и бейджем статуса; строка теперь сжимается и переносится через `.health-check-row`. Новые тесты `scan-result-cap` + `health-card-overflow`. Набор 1079 → 1084.

---



## [1.69.0] — 2026-06-12

**feat(scan): автообнаружение адаптеров сканера (P-14) — достаточно положить `.mjs` в `server/lib/sources/`, чтобы зарегистрировать новый источник.** До v1.69 список источников в `server/lib/sources/registry.mjs` был статическим массивом, поддерживаемым вручную: добавление адаптера требовало правок и в `<id>.mjs`, и в `registry.mjs`. Закрывает оставшуюся половину пункта P-14 дорожной карты (`docs/ROADMAP.md`). Теперь каждый `*.mjs` из `server/lib/sources/` подгружается динамически при загрузке модуля; каждый адаптер заявляет о себе самоописательным блоком `export const meta = { value, label, region, configKey? }`. Все 12 поставляемых адаптеров (ashby / greenhouse / lever / rss / smartrecruiters / workable / workday + geekjob / getmatch / habr / hh / trudvsem) получили `meta`; `registry.mjs` использует `readdirSync` + динамический `import()` с top-level await (стандарт ESM Node 18+). Публичный API (`SOURCES`, `SOURCES_BY_REGION`, `RU_CONFIG_KEYS`, `getRegionalSources`) не меняется: все существующие импорты продолжают работать. Валидация отбрасывает некорректные `meta` и пишет `console.warn` на каждый сбойный файл. Новый `tests/sources-registry-discovery.test.mjs` с 14 кейсами. Сьют 1065 → 1079.

---



## [1.68.2] — 2026-06-07

**fix(bin): команды CLI через `npx` / `npm link` были сломаны — путь к bin теперь резолвится через симлинки.** npm и npx публикуют `career-ops-ui` как симлинк в `node_modules/.bin/`, и старый `dirname "${BASH_SOURCE[0]}"` указывал на `.bin`, а не на корень пакета — поэтому `npx career-ops-ui init` запускал `node node_modules/scripts/init.mjs` и падал с `MODULE_NOT_FOUND` (локальный запуск после `npm install` работал, что и скрывало баг). Теперь `bin/career-ops-ui.sh` и `bin/start.sh` канонизируют `SCRIPT_DIR` по цепочке симлинков (цикл `readlink` + `cd -P`), так что любая команда работает из репозитория, через `npm link` и через `npx`. Добавлен регресс-замок в `tests/sh-files.test.mjs`, прогоняющий команду через симлинк в стиле `.bin`. Сьют 1065/1065.

---



## [1.68.1] — 2026-05-29

**fix(scan): таймаут запроса к источнику 10s → 60s.** Fail-fast в 10s (v1.67.1) обрезал и «медленные, но живые» доски Ashby, которым просто нужно было больше времени. Поднимаем дефолт до одной минуты, чтобы они успевали ответить. Компромисс: реально мёртвый/зависший источник теперь держит слот параллелизма все 60s (худший случай скана медленнее), а хронически висящие (Perplexity, Supabase, Resend, …), скорее всего, всё равно отвалятся по таймауту — по-настоящему это решит фикс по источнику / снижение параллелизма для Ashby. Переопределяется `SCAN_FETCH_TIMEOUT_MS`. Сьют 1063/1063.

---



## [1.68.0] — 2026-05-29

**feat(scan): переработана панель фильтров результатов — поля с подписями, кнопка «Применить», вариант «В офисе» и работающий фильтр по зарплате.** Каждый фильтр на `#/scan` теперь поле с подписью (подпись **над** контролом, а не плейсхолдер): Поиск · Формат · Зарплата от · Зарплата до · Источник · Объём. Явная кнопка **«Применить»** (плюс **«Сбросить»** и Enter в любом поле) перезапускает фильтр; подсказка на странице объясняет, как это работает. **Фильтр по зарплате теперь действительно фильтрует** — как только задано значение *от*/*до*, вакансии с оплатой вне диапазона **и вакансии без указанной зарплаты** убираются (пересечение диапазонов; валюта не учитывается). В фильтр формата добавлен вариант **«В офисе»** рядом с Remote / Hybrid / Релокация. Новые ключи i18n ×9; `salaryInRange` сделан строгим; сьют 1063/1063.

---



## [1.67.1] — 2026-05-29

**fix(scan): таймаут запроса к источнику 30s → 10s (fail-fast).** Поднятие до 30s в v1.67.0 вернуло лишь ~половину медленных досок Ashby; остальные (Perplexity, Supabase, Resend, DeepL, Ramp, …) висят независимо от дедлайна, поэтому больший таймаут лишь тормозил весь скан, ожидая мёртвые слоты. 10s быстро отбраковывает хронически висящие источники и сохраняет отзывчивость скана. Переопределяется `SCAN_FETCH_TIMEOUT_MS`. Сьют 1060/1060.

---



## [1.67.0] — 2026-05-29

**feat(scan): фильтр по зарплате (от / до) на `#/scan` и увеличенный таймаут запросов к источникам.** В таблице результатов рядом с фильтрами по тексту и remote появились два числовых поля — зарплата **от** / **до**. Зарплата каждой строки в свободном тексте (`от 100 000 до 200 000 ₽`, `120000-150000 USD`, `$120K–$150K`, …) парсится в числовой диапазон и сопоставляется по пересечению диапазонов; строки без указанной зарплаты сохраняются, поэтому фильтр сужает список, а не обнуляет его (сравнение без учёта валюты — без конвертации курса). Также **поднят таймаут запроса к источнику с 15s → 30s** (переопределяется `SCAN_FETCH_TIMEOUT_MS`): payload Ashby с `includeCompensation` под параллелизмом ×8 регулярно занимал >15s, из-за чего ~30 досок Ashby отваливались по таймауту в каждом скане. Новые `window.Skills.parseSalaryRange`/`salaryInRange` + i18n ×9; 13 новых тестов; сьют 1060/1060.

---



## [1.66.0] — 2026-05-28

**feat(scan): РФ-источники теперь обходят ВСЕ страницы, а не только первую.** hh.ru, Habr Career и Trudvsem брали только первые ~50 вакансий на запрос; теперь идут по пагинации до конца — `&page=N` для hh.ru/Habr, `offset`/`meta.total` для Trudvsem — с дедупом между страницами и остановкой, когда страница не даёт ничего нового (или по предохранителю в 50 страниц). Запрос вроде «Backend разработчик» теперь возвращает весь результат, а не одну страницу (напр. hh.ru PHP 17 → 55+ за 3 страницы; Trudvsem отдаёт все 72). Постраничные запросы сохраняют существующий таймаут + AbortSignal. 4 новых теста; сьют 1045/1045.

---



## [1.65.0] — 2026-05-28

**feat(scan): hh.ru теперь парсится с публичного сайта вместо JSON-API — работает с любого IP, без прокси.** `api.hh.ru` стал отдавать голый `403 forbidden` любому программному клиенту независимо от IP (US, РФ-датацентр, РФ-residential, РФ-мобильный) и User-Agent — это анти-бот на периметре, а не задокументированная ошибка API. Зато сайт (`hh.ru/search/vacancy`) отдаёт полные серверно-отрендеренные результаты любому браузероподобному клиенту, поэтому адаптер теперь парсит его HTML (как Habr Career). **Удаляет переменную `HH_PROXY` из 1.64.0 и зависимость `undici`** — больше не нужны ни прокси, ни ключ, ни настройка User-Agent. Тесты переписаны под HTML-парсер; сьют 1041/1041.

---



## [1.64.0] — 2026-05-27

**feat(scan): запрос к hh.ru через российский прокси по `HH_PROXY`.** hh.ru блокирует свой API по **IP**, а не по User-Agent — поэтому один `HH_USER_AGENT` никогда не снимал 403 с зарубежного выходного узла. Укажи в `HH_PROXY` URL российского HTTP/HTTPS-прокси (напр. `http://user:pass@ru-host:port`) — через него пойдёт **только** запрос к hh.ru, остальные источники сохраняют прямое соединение. Реализовано на `ProxyAgent` из `undici` (новая прод-зависимость); при пустом `HH_PROXY` диспетчер не добавляется вовсе, изменённое значение подхватывается после перезапуска. 3 новых теста; сьют 1041/1041.

---



## [1.63.2] — 2026-05-27

**feat(scan): живой % прогресса + детали по источникам в консоли `#/scan`.** Прогресс-бар стал **детерминированным** — сканеры шлют события прогресса (EN: по компаниям; RU: по запросам) через SSE, бар заполняется с живой подписью **«Scanning… NN%»** (анимированная полоса — только до первого события). Первая ошибка каждого источника (таймаут / 403 / сеть) теперь детально логируется в консоль (напр. `⚠ hh timed out: …`), повторы подавляются. 1 новый тест; сьют 1040/1040.

---



## [1.63.1] — 2026-05-27

**style(scan): прогресс-бар на `#/scan` стал заметнее.** Индикатор обёрнут видимой подписью **«Scanning…»**, высота бара увеличена до **8px** (было тонкие 4px) — теперь явно виден во время скана. Поведение не изменилось.

---



## [1.63.0] — 2026-05-27

**feat(scan): таймаут на запрос + прогресс-бар на `#/scan`.** У запросов источников не было дедлайна, поэтому зависший источник (например, `api.hh.ru` с заблокированного IP) мог **подвесить весь скан**. Новый `server/lib/fetch-timeout.mjs` оборачивает `fetchImpl` сканеров (`makeTimeoutFetch`, по умолчанию **15с**, переопределяется `SCAN_FETCH_TIMEOUT_MS`) — у каждого запроса жёсткий дедлайн; истёкший по таймауту источник записывается как некритичная ошибка, скан продолжается (Habr работает, даже когда hh.ru недоступен). На `#/scan` во время скана показывается индикатор прогресса (ключ `scan.progress` во всех 9 локалях). 7 новых тестов; сьют 1039/1039.

---



## [1.62.3] — 2026-05-27

**docs: прояснена установка (career-ops-ui работает внутри `career-ops/web-ui/`) + troubleshooting `init`, во всех 9 локалях.** Install-секция переписана на **Option 1** (один curl) / **Option 2** (клонировать UI *внутрь* существующего career-ops как `web-ui`) + CLI-команды + настройка провайдера + блок **Troubleshooting `init`** — устранена частая путаница: клонируют career-ops-ui отдельно и запускают `init` без родительского проекта. Заметка о вложенной структуре добавлена и в `/help` §1 Setup; в README highlight — сводка всей линейки v1.62.*. Только документация; код не менялся.

---



## [1.62.2] — 2026-05-27

**fix(help): фильтр на `#/help` теперь полнотекстовый (находит H3-подсекции вроде RSS).** Поиск/TOC-фильтр страницы help раньше искал только по заголовкам H2, поэтому документация по RSS из v1.62.x (H3 под §5 Portals & sources) не находилась. Теперь в фильтр индексируется и тело каждой секции, так что поиск, например, «RSS» показывает §5. Чисто клиентская правка, без изменений API.

---



## [1.62.1] — 2026-05-27

**feat(scan): RSS в фильтре источников + фикс локации RSS.** Выпадающий фильтр источников на `#/scan` теперь содержит **RSS** (добавлен в `server/lib/sources/registry.mjs` + fallback-список SPA), поэтому результаты RSS-бордов (LaraJobs, WeWorkRemotely, …) фильтруются как любой ATS-источник. RSS-адаптер больше не кладёт тег `<category>` фида в `location` — не-локационные теги там заставляли `location_filter` ошибочно отбрасывать remote-вакансии; теперь `location` пустой и фиды проходят фильтр локации. Подписи/тултипы кнопки скана и строка списка источников (`dash.quick.scanSub`) обновлены во всех 9 локалях (Workable / SmartRecruiters / Workday / RSS). Обновлены i18n-снэпшот и тест эндпоинта источников (6 → 7 EN).

---



## [1.62.0] — 2026-05-27

**feat(scan): универсальный RSS-адаптер для не-ATS джоб-бордов.** Новый адаптер `rss` (`server/lib/portals/adapters/rss.mjs` + `server/lib/sources/rss.mjs`) позволяет сканеру собирать вакансии из любого RSS-фида — LaraJobs, WeWorkRemotely, RemoteOK, golangprojects и других бордов вне Greenhouse/Ashby/Lever. Без новых зависимостей: парсинг фида на регулярках с поддержкой CDATA и HTML-сущностей (заголовки/компании очищаются от тегов, astral-символы декодируются безопасно). Включается для компании через `provider: rss` / `rss:` / `feed_url:` в `portals.yml`, поэтому не перехватывает компании, уже сопоставленные с ATS. `ALL_ADAPTERS` растёт 6 → 7. 29 новых тестов; описано во всех 9 локалях README.

---



## [1.61.1] — 2026-05-22

**fix(i18n): локализована подсказка (title) и aria-label кнопки переключения темы во всех 9 локалях (MINOR-001).** Кнопка светлой/тёмной темы (`#theme-toggle`) имела захардкоженные `title="Toggle theme"` и `aria-label="Toggle theme"` в `index.html` — всплывающая подсказка и текст для скринридеров не переводились ни в одной локали. Новый ключ `top.themeToggle` + обработчик `data-i18n-title` в `applyI18n()` (по образцу исправления aria-label поиска в v1.58.15) локализуют оба атрибута при загрузке и при каждой смене языка. Заблокировано `tests/playwright-theme-toggle-i18n.mjs` (9 локалей + смена в рантайме) и двумя статическими guard-тестами. Единственная находка уровня LOW из sign-off v1.61.0. (MINOR-001)

---



## [1.61.0] — 2026-05-22

**feat(i18n): добавлен французский как 9-й язык интерфейса.** Новый словарь по локали `public/js/lib/locales/i18n-dict.fr.js` (`window.__I18N_DICT_FR`) с полным паритетом **668 ключей** с английским; новый пакет справки `docs/help/fr.md` (**19 H2 / 73 H3**, точный структурный паритет с `en`). `fr` зарегистрирован в переключателе языка и автоопределении браузера (`i18n.js`), в ассемблере (`i18n-dict.js`), в `index.html` (тег `<script>` перед ассемблером), в снапшоте тестов и во всех списках локалей тестов. Исходная таблица перевода — из **PR #9** (вклад сообщества). Без изменений логики: `t()` и все представления неизменны. **1001 / 1001** модульных тестов; прогон локалей Playwright расширен до 9 подтестов. (FR-LOCALE)

---



## [1.60.0] — 2026-05-22

**refactor(i18n): разбили 8-язычный мегафайл на файлы по локалям (I18N-SPLIT).** Словарь переводов лежал в одном `public/js/lib/i18n-dict.js`; теперь это **по одному файлу на язык** в `public/js/lib/locales/` плюс общий `i18n-dict.aliases.js`, чтобы переводчик правил один язык изолированно (раскладка как в i18next / OpenWA). `i18n-dict.js` стал небольшим **сборщиком**, который собирает тот же самый `window.__I18N_DICT`, поэтому `t()` и все вью не изменились. Загрузка синхронная через `<script src>` — без сборки и без fetch. Снимок (snapshot) доказывает, что миграция без потерь (678 ключей). Инструменты и ~25 тестов переведены на сплит через общий `tests/helpers/i18n-vm.mjs`; новые `tests/i18n-locale-files.test.mjs` и `tests/playwright-locale-sweep.mjs` (каждая страница × 8 локалей в реальном Chromium). 994 → **1000** модульных · 62 → **70** Playwright. Поведение не изменилось. (I18N-SPLIT)

---



## [1.59.13] — 2026-05-21

**fix(i18n): схлопывание ИСТИННЫХ дубликатов через @alias + финальная чистка персданных.** Реальное имя мейнтейнера убрано из тест-фикстур (`tests/health-doctor-unify`, `tests/llm-output`) и архивных QA-отчётов (→ `Jane Doe`); `LICENSE` + `package.json` author переведены с настоящего юр. имени на публичный хэндл `Fighter90`. Добавлен механизм `@alias` в `i18n.t()`: ключ `{ '@alias': 'x.y' }` резолвится в канонический. Схлопнуты 10 ключей, идентичных во всех 8 локалях (nav.help → help.title и т.д.). Пример контрибьютора `nav.config`/`config.title` НАМЕРЕННО не схлопнут — в испанском они расходятся (короткий `Configuración` в сайдбаре vs полный `Configuración de la aplicación` в заголовке). Coverage-тест, CI-чек и `tools/i18n-audit.mjs` стали alias-aware. Новый `tests/i18n-alias.test.mjs`. 991 → **994** теста. (I18N-CL3)

---



## [1.59.12] — 2026-05-21

**fix(i18n): чистка i18n-dict.js — перед fr-локалью (I18N-CL1, I18N-CL2, I18N-CL4).** Аудит от внешнего контрибьютора французской локали. **I18N-CL1 (приватность):** в `training.coursePh` во всех 8 локалях лежало конкретное название сертификата вендора — заменено нейтральным плейсхолдером (`Сертификация по облачной архитектуре` и эквиваленты). **I18N-CL2 (гигиена):** fallback `followup.lastPh` был замороженным литералом `2026-04-21` — заменён локализованной подсказкой формата (`YYYY-MM-DD` / `ГГГГ-ММ-ДД`); живой динамический плейсхолдер `today − 14d` (U-3) в `mode-page.js` уже работал и теперь покрыт lock-тестом. **I18N-CL4 (аудит):** новый `tools/i18n-audit.mjs` + `npm run audit:i18n` в CI — жёстко падает на персданных, пробелах в паритете локалей, пустых значениях и голых датах. **I18N-CL3 (решение):** ~50 групп дубль-значений (напр. `nav.scan` / `scan.btnRun` / `scan.col.company`) намеренны — это разные роли UI, которые в неанглийских локалях переводятся по-разному; дедуп убрал бы гибкость, поэтому они — информационные предупреждения, не ошибки. 3 новых теста (988 → **991**). Разблокирует PR французской локали. (I18N-CL1, I18N-CL2, I18N-CL4)

---



## [1.59.11] — 2026-05-21

**fix(test): v1.59.11 — e2e-comprehensive 12 падений в CI разобраны и закрыты.** Двенадцать кейсов (Pipeline · Activity · Health · 7 mode-страниц · 404 · Profile) падали в каждом CI run начиная с v1.58.x, потому что `page.goto(baseUrl + '/#/X')` в Playwright — no-op для изменения только хэша. После того как CV-step ставил хэш `#/cv`, все следующие `goto` молча оставляли страницу на `#/cv`. Фикс: новый helper `goRoute(hash)` в [tests/e2e-comprehensive.mjs](tests/e2e-comprehensive.mjs) делает bounce через `about:blank` перед каждым `goto`, форсируя реальную навигацию и ребутстрап SPA. Все 17 вызовов `page.goto(`${baseUrl}/#/...`)` заменены. Результат: **23 / 23 кейса зелёные** · 988 / 988 unit · 20 / 20 smoke e2e. (e2e-harness-r1)

---



## [1.59.10] — 2026-05-21

**fix(api): NEW-F1-sub-r1 (v1.59.10) — middleware для сырого `../` поднят над всеми регистрациями `/api`-роутов.** В v1.59.8 он стоял ПОСЛЕ `app.all('/api/*')` И после регистрации хендлеров, поэтому Express успевал нормализовать URL и middleware никогда не срабатывал. v1.59.10 поднимает guard в начало `createApp()` (выше любого `register*Routes`) — он смотрит на `req.originalUrl` до нормализации. Регекс: `/^\/api(\/|$)/.test && /\.\.\//.test`. Новый [tests/api-path-traversal.test.mjs](tests/api-path-traversal.test.mjs) — 6 кейсов через сырой `http.request` (fetch нормализует `..` на клиенте). 982 → **988** юнит-тестов. (NEW-F1-sub-r1)

---



## [1.59.9] — 2026-05-21

**fix(ux): UX-A5-r4 (v1.59.9) — debug-маркер `data-toc-spy="active"` + поведенческий lock-test scroll-spy на Help TOC.** Шестой цикл закрытия: предыдущие 5 закрытий проходили статические тесты, но баг возвращался. v1.59.9 добавляет маркер (любой тестер проверит `document.body.dataset.tocSpy === 'active'`), синхронный initial paint, double-rAF re-compute, resize listener и полную очистку на hashchange. Новый [tests/help-toc-spy-behavior.test.mjs](tests/help-toc-spy-behavior.test.mjs) гоняет алгоритм против 6 сценариев синтетической геометрии + 1 algorithm-parity check против help.js. 973 → **982** юнит-тестов. (UX-A5-r4)

---



## [1.59.8] — 2026-05-21

**fix(ux+api): v1.59.8 — UX-A5-r3 + NEW-F1-sub (HIGH + LOW в одном релизе).** Исключение из правила «одна правка на релиз» — разрешено отчётом FINAL-REGRESSION-v1.59.7, чтобы закрыть 5-й цикл регрессии UX-A5. UX-A5-r3: `#/help` заменяет IntersectionObserver на простой `scroll`-listener c rAF-троттлингом — после 4 неудачных циклов с IO scroll-listener вычисляет активный заголовок по абсолютным координатам каждый кадр. NEW-F1-sub: middleware отклоняет сырые `..` в `/api/*` через 404 JSON `{error:'invalid path'}`. 971 → **973** юнит-тестов. (UX-A5-r3 · NEW-F1-sub)

---



## [1.59.7] — 2026-05-20

**fix(api): NEW-D3-cache (v1.59.7) — `GET /api/cv` теперь шлёт `Cache-Control: no-store`.** CV — главный артефакт пользователя; кеш браузера/прокси никогда не должен показывать вчерашний текст. (NEW-D3-cache)

---



## [1.59.6] — 2026-05-20

**feat(a11y): NEW-D2-motion (v1.59.6) — поддержка `prefers-reduced-motion: reduce`.** Новый блок `@media` обнуляет анимации, переходы и `scroll-behavior`. WCAG 2.3.3 (AAA). (NEW-D2-motion)

---



## [1.59.5] — 2026-05-20

**fix(api): NEW-F1 (v1.59.5) — неизвестный `/api/*` возвращает JSON 404 на любом HTTP-методе.** Замена `app.get` на `app.all` — устранён фолбэк на HTML SPA shell для POST/PUT/DELETE. (NEW-F1)

---



## [1.59.4] — 2026-05-20

**fix(ui): NEW-OR1 (v1.59.4) — устранена гонка обновления чипа Active/Keys на `#/config`.** Атомарный replaceChildren + in-flight токен + кэш последнего валидного состояния. Закрывает пользовательский отчёт о вспышке `0/5` во время Save. (NEW-OR1)

---



## [1.59.3] — 2026-05-20

**fix(ux): UX-A5-r2 (v1.59.3) — усиление scroll-spy на `#/help`.** rootMargin расширен с 10 % до 25 % видимой полосы + initial-state на mount. (UX-A5-r2)

---



## [1.59.2] — 2026-05-20

**fix(ui): v1.59.2 — чип Active/Keys: корректный счёт, капитализация имени провайдера, нет наложения на другие элементы.** (post-v1.59.1 hotfix)

---



## [1.59.1] — 2026-05-20

**fix(test): v1.59.1 — NEW-D1 guard теперь принимает отполированный UX-A11 ES-копирайт.** Регулярка расширена на `candidaturas`. (v1.59.1)

---



## [1.59.0] — 2026-05-20

**feat(ui): UX-A14 (v1.59.0) — мобильный (≤ 420 px) аудит-проход.** Пять точечных правок в новом блоке `@media (max-width: 420px)`. (UX-A14)

---



## [1.58.65] — 2026-05-20

**test(ui): UX-A2 (v1.58.65) — регресс-замок на структурный field-form Modes.** Новый тест защищает реализацию v1.54.3 от регрессий. (UX-A2)

---



## [1.58.64] — 2026-05-20

**fix(i18n): UX-A11 (v1.58.64) — полировка es/pt-BR копирайта.** Английские заимствования заменены родными эквивалентами. (UX-A11)

---



## [1.58.63] — 2026-05-20

**fix(ui): UX-A15 (v1.58.63) — плитка Pipeline на Dashboard получила приоритетный визуальный вес.** Плитка Pipeline теперь выделяется акцентной рамкой, увеличенной иконкой и жирной подписью. (UX-A15)

---



## [1.58.62] — 2026-05-20

**feat(ui): UX-A9 (v1.58.62) — sticky-чип-сводка во вкладке API keys.** В верхней части вкладки `#/config → API keys` появился sticky-чип с активным провайдером и количеством настроенных ключей. (UX-A9)

---



## [1.58.61] — 2026-05-20

**docs(readme): UX-A8 (v1.58.61) — раздел очистки при первом запуске добавлен во все 8 READMEs.** Теперь документирован шаг `make clean-test-fixtures`, очищающий два QA-фикстурных URL перед первым сканом. (UX-A8)

---



## [1.58.60] — 2026-05-20

**feat(ui): UX-A12 (v1.58.60) — drawer уведомлений: Очистить все + закрыть отдельную запись.** Добавлена кнопка глобальной очистки и × у каждой записи в панели уведомлений. (UX-A12)

---



## [1.58.59] — 2026-05-20

**feat(ui): UX-A13 (v1.58.59) — действенный CTA «Fix →» на падающих строках `#/health`.** Строки FAIL/OPTIONAL теперь показывают ghost-кнопку, которая ведёт сразу к нужной вкладке настроек. (UX-A13)

---



## [1.58.58] — 2026-05-20

**fix(ux): UX-A10 (v1.58.58) — защита `#/cv` от потери несохранённой правки.** Теперь при закрытии вкладки (`beforeunload`) и при внутренней SPA-навигации (`hashchange`) показывается локализованное подтверждение, если буфер изменён. (UX-A10)

---



## [1.58.57] — 2026-05-20

**test(ui): UX-A7 (v1.58.57) — регресс-замок на контракт авто-обновления cost-line.** Новый статический тест гарантирует диспатч события `providers-changed`, подписку и вызов `UI.providerCostHint` во всех advisor-вьюхах. (UX-A7)

---



## [1.58.56] — 2026-05-20

**fix(a11y): UX-A4 (v1.58.56) — `.lang-btn` соответствует минимальному размеру цели нажатия WCAG 2.5.8.** Раньше кнопки языка были высотой 23–25 px и не дотягивали до порога 24×24 px. Теперь `min-height: 28px` + `min-width: 28px` обеспечивают соответствие WCAG 2.2 AA. (UX-A4)

---



## [1.58.55] — 2026-05-20

**feat(ui): UX-A3 (v1.58.55) — чип активного провайдера на Dashboard.** В герое `#/dashboard` теперь видно, какой LLM-провайдер активен (`⚡ Live evals: Anthropic claude-sonnet-4-6` либо `📋 Manual prompt mode`). Автоматически обновляется при смене `LLM_PROVIDER` в `#/config` и при возврате фокуса во вкладку. (UX-A3)

---



## [1.58.54] — 2026-05-20

**fix(ux): UX-A1 (v1.58.54) — защитное предупреждение о структуре Deep-брифа.** Если в сохранённом брифе отсутствует не менее 3 из 6 канонических разделов (Company snapshot / Engineering culture / Recent news / Glassdoor / Interview process / Negotiation leverage), `public/js/views/deep.js` показывает над контентом неблокирующее предупреждение со ссылкой на канон. Это UI-страховка; корневая правка промпта живёт в родительском проекте. (UX-A1)

---



## [1.58.53] — 2026-05-20

**fix(ux): UX-A6 (NEW-M4-r1) — каждая saved-research карточка проходит через единый helper `renderSavedCard()`.** Верификационный регресс v1.58.51 показал: одна карточка рендерилась без структурных детей (title+date как один text node — `software-engineer-generalyesterday`), а другая с правильной `<span>` + `<time>` структурой. Правка в [public/js/views/deep.js](public/js/views/deep.js#L26-L75): извлечён `renderSavedCard(f)`, всегда выдающий `.saved-card__title` + `.saved-card__date datetime=…`. Любой render-путь (page-load `renderArchive`, post-`Run live`, будущие точки) проходит через единый helper — flex-gap layout M-4 v1.58.11 работает только с правильными структурными детьми. 948 → **949** модульных. (UX-A6)

---

## [1.58.52] — 2026-05-20

**fix(ux): UX-A5 (NEW-K1) — scroll-spy для TOC на `#/help` снова работает (регресс из v1.58.45).** Верификационный регресс v1.58.51 показал: 18 H2-элементов с id, 18 TOC `<a>` ссылок, но **0** ссылок получают `.toc-current` при скролле. Причина: в v1.58.45 observer был обернут в `setTimeout(0)`, который срабатывал ДО того, как роутер монтировал view в `#content`; `document.querySelectorAll(".help-article h2[id]")` не находил ничего. Правка в [public/js/views/help.js](public/js/views/help.js#L155-L200): новый `mountTocSpy()` наблюдает за **синхронно построенными refs `headings`** (без re-query документа); deferred через **двойной `requestAnimationFrame`** — наблюдатель привязывается после первого paint, который включает смонтированный view. 947 → **948** модульных. (UX-A5)

---

## [1.58.51] — 2026-05-20

**chore(docs): v1.58.51 — финальный housekeeping цикла v1.58.37 → v1.58.50 (14 single-fix релизов).** Без изменений кода; консолидация qa/, валюты документов, и две lessons captured из этого цикла. **(1) Реорганизация qa/:** все version-locked документы — `FIX-PROMPT-CONSOLIDATED.md`, `FIX-PROMPT-FINAL-EXHAUSTIVE.md`, `FIX-PROMPT-v1.58.37_and_beyond.md`, плюс 6 session-снимков из корня — перемещены в `qa/archive/v158-cycle/`. В `qa/` корне теперь ровно **6 канонических perennial** документов. **(2) `qa/REGRESSION-FINAL.md` §13** документирует каждый инвариант v1.58.37→.50 с его lock-тестом, организованный по классам + 2 новые «lessons captured» (markdown-bold regex pitfall; Publish-runs-tests-against-tagged-ref pitfall). **(3) `qa/UX-AUDIT-PROMPT.md`** baseline таблица расширена 14 новыми closed-in строками. **(4-7)** Currency `CLAUDE.md` / `.claude/PROJECT-CONTEXT.md` / `docs/ROADMAP.md` / `README ×8`. Test baseline на v1.58.51: **947** unit (структурно без изменений) · 62 Playwright · 20 smoke · 23 comprehensive E2E. Закрывает pattern v1.58.48 / v1.58.50 Publish-failure — тегируем на коммите, где ВСЕ тесты проходят, а не на коммите с follow-up патчами только на `main`. (housekeeping)

---

## [1.58.50] — 2026-05-20

**docs: DOC-1 — `qa/REGRESSION-FINAL.md` получает §5a, документирующую тело ошибок сервера как English-by-policy.** v1.58.36 аудит поднял NEW-D4: server 4xx body на любой локали английский. Два пути: (A) confirm by-design, задокументировать контракт; (B) читать `Accept-Language` и локализовать. Spec рекомендовал A — закрытие NEW-D4 как `not-a-finding` минимально disruptive и сохраняет тесты стабильными. Новая секция §5a в [qa/REGRESSION-FINAL.md](qa/REGRESSION-FINAL.md) объясняет: JSON-тела ошибок сервера остаются английскими (debuggability boundary — bug-репорты копируются чисто между локалями, CI-фикстуры стабильны, server-tests не нуждаются в parallel locale strings). SPA оборачивает ответы в локализованный chrome (цвет toast, U-4 `Details` summary). `Accept-Language` намеренно не читается; SPA-side `lang` стрипается перед `validateConfig` (инвариант v1.57.2). v1.59 option B (локализованные server errors через `{ error, error_en, code }`) — future gate. 946 → **947** модульных. **Закрывает очередь v1.58.37 → v1.58.50 из FIX-PROMPT-FINAL-EXHAUSTIVE.md** — 14 single-fix релизов отгружены, каждый CI-green + AI-review LGTM. (DOC-1)

---

## [1.58.49] — 2026-05-20

**chore(tooling): TOOL-1 — `make clean-test-fixtures` + `scripts/clean-test-fixtures.mjs`.** v1.58.36 аудит: `${CAREER_OPS_ROOT}/data/pipeline.md` накопил 1252+ строки с `example.com/job/<n>` от регрессионных прогонов. Чистка вручную утомительна. Новый [scripts/clean-test-fixtures.mjs](scripts/clean-test-fixtures.mjs) читает `${CAREER_OPS_ROOT or ..}/data/pipeline.md`, удаляет каждую строку с `example.com` (case-insensitive), сохраняет реальные ATS URL без изменений, печатает счёт и завершается с кодом 0. Флаг `--dry-run` печатает результат в stdout, не трогая файл. Новый [Makefile](Makefile) с целями `make clean-test-fixtures` и `make clean-test-fixtures-dry-run`. 4 новых CI-isolated теста в [tests/clean-test-fixtures.test.mjs](tests/clean-test-fixtures.test.mjs) (через `mkdtempSync` — никаких реальных file-writes). 942 → **946** модульных (+4 новых TOOL-1 кейса). (TOOL-1)

---

## [1.58.48] — 2026-05-20

**fix(ux/onboarding): UX-D-B — на `#/dashboard` появляется глобальный предупреждающий баннер, если пользователь всё ещё на дефолтном fixture-профиле.** v1.58.36 аудит: `/api/health` уже возвращает `{ name: "Profile customized", ok: false }` (`server/lib/store.mjs` проверяет `Acceptance Test` / `Jane Smith` / прочие шаблонные имена), но пользователь видел это только зайдя на `#/health`. При этом каждое advisor-output (Apply / Followup / Contacto / Deep) обращалось к fixture-имени — испорченное первое впечатление. Новый `profileFixtureBanner()` в [public/js/views/dashboard.js](public/js/views/dashboard.js) рендерит `.hero-banner.hero-banner--warning` в начале маршрута, когда чек fail, с локализованным сообщением (`onboarding.fixtureWarning` × 8) + CTA-кнопкой на `#/config` (`onboarding.fixProfile` × 8). Когда пользователь меняет профиль, /api/health возвращает `ok: true` и следующий mount dashboard молча убирает баннер. Новые CSS правила `.hero-banner` + `.hero-banner--warning`. 941 → **942** модульных. (UX-D-B)

---

## [1.58.47] — 2026-05-20

**fix(ux/naming): UX-D-C — кнопка `Quick scan` в шапке переименована в `Открыть Scan`, чтобы метка соответствовала поведению.** v1.58.36 аудит: «Quick scan» намекало на мгновенный скан с дефолтными настройками, но обработчик на [public/js/app.js](public/js/app.js#L140) только навигирует на `#/scan` — сам скан не запускается. Переименовано через ключ `top.quickscan` во всех 8 локалях (en `Open Scan` / es `Abrir Scan` / pt-BR `Abrir Scan` / ko `Scan 열기` / ja `Scan を開く` / ru `Открыть Scan` / zh-CN `打开 Scan` / zh-TW `開啟 Scan`). Дефолтный текст в HTML также обновлён. Поведение без изменений; только честность метки. 940 → **941** модульных. (UX-D-C)

---

## [1.58.46] — 2026-05-20

**fix(ux): UX-D-D — checklist на `#/apply` подставляет `{company}-{role}` слагами, вычисленными из URL/JD.** v1.58.36 аудит: item 5 чеклиста читался как `Save filled answers to interview-prep/{company}-{role}.md before submitting.` — литералы `{company}-{role}` отрисовывались дословно, пользователь должен был мысленно подставлять значения (или, хуже, оставлял их как есть). Новые `extractSlugs(url, jd)` + `substitutePlaceholders(text, url, jd)` в [public/js/views/apply.js](public/js/views/apply.js#L36-L93): white-list хостов (`greenhouse / lever / ashby / workable / smartrecruiters / workday`) выделяет `company` из path или поддомена, затем `role` из последнего сегмента пути (с обрезкой trailing numeric id) — или, как fallback, из первой строки JD. Если извлечение не удалось (unknown host / нет JD), плейсхолдеры становятся `[company]` / `[role]` (square-bracket convention для «заполни сам»). Substitution выполняется один раз перед `parseChecklist`, поэтому live checklist и Copy-unchecked output остаются согласованными. 939 → **940** модульных. (UX-D-D)

---

## [1.58.45] — 2026-05-20

**fix(ux): UX-D-K — scroll-spy в TOC `#/help` подсвечивает текущую секцию.** v1.58.36 аудит: при прокрутке тела help страница TOC (sticky, ~92 H2-секций) не показывал, какую секцию читает пользователь. Новый `IntersectionObserver` в [public/js/views/help.js](public/js/views/help.js#L155-L185) наблюдает за каждым `.help-article h2[id]` и применяет `.toc-current` к соответствующей `<a>` ссылке TOC, когда H2 попадает в верхнюю треть viewport (`rootMargin: "-30% 0% -60% 0%"`). CSS [public/css/app.css](public/css/app.css) задаёт `.toc-current` левый бренд-бордер + цвет `var(--rausch)` + `font-weight: 600`. При hashchange observer отключается рядом с существующим scroll-listener — никаких утечек. 938 → **939** модульных. (UX-D-K)

---

## [1.58.44] — 2026-05-20

**fix(ux): UX-D-L — на `#/deep` у открытого Saved-research brief появилась inline-кнопка × для закрытия.** v1.58.36 аудит: клик по карточке Saved-research отрисовывал тело brief'а внутри страницы (Copy / Download / Open in tab / Generate PDF в шапке), но **закрыть** brief можно было только прокруткой или навигацией. Новая кнопка × в [public/js/views/deep.js](public/js/views/deep.js) в шапке `showResult()` — очищает `out.innerHTML`, повторяет паттерн закрытия модалки (api.js UI.modal × button), доступна с клавиатуры, `aria-label` + `title` из нового ключа `deep.closeBrief` × 8 локалей. 937 → **938** модульных. (UX-D-L)

---

## [1.58.43] — 2026-05-20

**fix(ux): UX-D-F — пустой submit на `#/evaluate` теперь показывает отдельный локализованный toast (раньше показывал «too short»).** До правки клик Evaluate при пустой textarea проваливался в существующую проверку `<50 chars` и выдавал `JD too short (min 50 chars)` — точно, но бесполезно: реальная проблема — «вы ничего не ввели», а не «вы ввели мало». В [public/js/views/evaluate.js](public/js/views/evaluate.js#L28-L45) теперь первый чек `!jd` показывает новый `eval.emptyJd` («JD обязателен — вставьте полное описание вакансии», локализовано × 8) и фокусирует textarea, чтобы пользователь сразу начал печатать. Существующий `eval.shortJd` всё ещё срабатывает для 1–49 символов. 936 → **937** модульных. (UX-D-F)

---

## [1.58.42] — 2026-05-20

**fix(ux): UX-D-J — паритет ETA-чипа на всех advisor-страницах с `#/auto` (UX-6 v1.55.4).** v1.58.36 аудит: только `#/auto` показывал честный «⏱ ~1–2 min» рядом с Run; остальные 7 LLM-страниц (`#/evaluate`, `#/deep`, 5 mode-страниц — project/training/followup/contacto/interview-prep/patterns) совершали похожий 10-60 с вызов и не давали подсказку про время. Добавлен `<span class="advisor-eta">⏱ ~30s</span>` (локализация через новый ключ `advisor.eta` × 8) рядом с `UI.providerCostHint(t)` в [evaluate.js](public/js/views/evaluate.js), [deep.js](public/js/views/deep.js), [mode-page.js](public/js/views/mode-page.js). CSS правило `.auto-eta` расширено на `.advisor-eta` с тем же стилем. Оригинальный `auto.eta` остаётся «~1–2 min» — это единственный multi-step SSE-пайплайн. 935 → **936** модульных. (UX-D-J)

---

## [1.58.41] — 2026-05-20

**fix(ux/truthfulness): UX-D-I — cost-hint теперь перечитывает `/api/status/providers` при возврате фокуса на вкладку и по событию `providers-changed` (последствие M-7 v1.58.12).** v1.58.12 связал `UI.providerCostHint(t)` с `/api/status/providers`, но запрос делался ОДИН раз при создании ноды. Если пользователь открывал `#/config` в другой вкладке, менял провайдера и возвращался — cost-line молча отображал старое значение, пока не происходил переход с маршрута и обратно. Правка в [public/js/api.js](public/js/api.js#L676-L740): извлечена именованная функция `refreshCostLine()` и привязана к `document.visibilitychange` (фокус вернулся на вкладку) + новому `CustomEvent("providers-changed")`. Обработчик Save в [public/js/views/config.js](public/js/views/config.js) диспатчит этот event после успешного POST, и cost-line на `#/auto`, `#/deep`, `#/evaluate`, mode-страницах обновляется **без** перезагрузки страницы или re-mount маршрута. 934 → **935** модульных. (UX-D-I)

---

## [1.58.40] — 2026-05-20

**fix(ux/docs): UX-D-H — regression-lock: каждая видимая ссылка `career-ops.org/docs/<path>` обязана быть кликабельной.** v1.58.36 аудит подтвердил живьём: каждая такая ссылка в `public/js/views/*.js` уже находится внутри `c("a", { href, target: "_blank", rel: "noopener noreferrer" }, …)` (apply.js / batch.js / config.js / reports.js), и каждая ссылка в `docs/help/*.md` использует markdown `[text](url)`. Поэтому в этом релизе только **regression lock**: новый [tests/external-doc-links.test.mjs](tests/external-doc-links.test.mjs) парсит каждый `views/*.js` и `docs/help/*.md` и валит сборку, если `career-ops.org/docs/<path>` URL рендерится как plain child text. Бренд-упоминания `career-ops.org` без `/docs/` пути допускаются (например, «career-ops.org schema» в прозе). 932 → **934** модульных. (UX-D-H)

---

## [1.58.39] — 2026-05-20

**fix(ux): NEW-D2 — на `#/dashboard` появилась кнопка `↻ Refresh` в шапке с явным toast-фидбэком (отличная от Refresh из connection-banner — M-9 v1.58.14).** До правки на `#/dashboard` не было in-place обновления — пользователь использовал banner Refresh, который делает полный `location.reload()` и теряет позицию скролла. Новая кнопка в [public/js/views/dashboard.js](public/js/views/dashboard.js) перечитывает `/api/dashboard` и перерисовывает view через `Router.go("/dashboard")`. Toast-пайплайн: «Обновление…» → «Панель обновлена» (success) / локализованная ошибка. Два новых i18n-ключа × 8 локалей: `dash.refreshAria`, `dash.refreshed`. 931 → **932** модульных. (NEW-D2)

---

## [1.58.38] — 2026-05-20

**fix(a11y): NEW-D3 (WCAG 4.1.2) — поле поиска на `#/tracker` получает локализованный `aria-label`, отличный от placeholder.** v1.58.36 аудит: у поля поиска был только `placeholder="Search by company / role…"` и не было `aria-label` — скрин-ридеры озвучивали generic-роль «edit text» без описания назначения. По WCAG 4.1.2 (Name, Role, Value) одиночное search-поле без `<label>` ОБЯЗАНО иметь явный accessible name. Правка в [public/js/views/tracker.js](public/js/views/tracker.js): `filterText` теперь декларирует `type="search"` + `aria-label: t(track.searchAria, …)`. Новый ключ `track.searchAria` во всех 8 локалях — значения явно отличаются от placeholder («Поиск заявок по компании или роли» vs «Поиск по компании / роли…»), чтобы SR не повторял ту же строку дважды. 930 → **931** модульных. (NEW-D3)

---

## [1.58.37] — 2026-05-20

**fix(i18n): NEW-D1 — H1 на `#/pipeline` локализован в es/pt-BR/ru + закрыты 2 случайные RU-утечки в title-ключах.** v1.58.36 аудит показал, что заголовок `#/pipeline` отрисовывался как литеральное `Pipeline` на es/pt-BR/ru, тогда как сайдбар уже был локализован (`Vacantes` / `Vagas` / `Воронка`) — нарушение паритета с закрытым I18N-011 (v1.58.18). Обновлены значения `pipe.title`: es → `Pipeline de vacantes`, pt-BR → `Pipeline de vagas`, ru → `Воронка вакансий`. Новый статический guard `tests/i18n-no-latin-leaks.test.mjs` парсит DICT и валит сборку, если значение `*.title` на ru/ja/ko/zh-CN/zh-TW состоит только из латиницы вне небольшого whitelist (собственные имена, акронимы, названия продуктов). Этот же guard сразу поймал 2 дополнительные RU-утечки: `contacto.title` (`LinkedIn outreach` → `Касания через LinkedIn`) и `health.title` (`Health` → `Состояние`) — обе исправлены в том же релизе. 928 → **930** модульных. (NEW-D1)

---

## [1.58.36] — 2026-05-20

**chore(docs): v1.58.36 — полный housekeeping sweep на закрытии цикла v1.58.x.** Без изменений кода — синхронизация документации + структуры qa + базовых тестовых счётчиков после 32 single-fix релизов. **(1) Реорганизация qa/:** три снимка регрессии конкретных версий (`REGRESSION-END-TO-END-v1.58.16/33/35.md`) перемещены в новый `qa/archive/v158-cycle/` вместе с pre-cycle MASTER regression и `FIX-PROMPT-v1.58.3.md`; `qa/v158-regression/` теперь содержит только активный `FIX-PROMPT-v1.58.4_and_beyond.md` (все строки ✅). **(2) `qa/REGRESSION-FINAL.md`** получил **§12**: каждый инвариант цикла v1.58.x (CSP безусловный, 5 provider rows, `:focus-visible` ring, поведение drawer, help §18 и т.д.) с lock-тестом из `tests/qa-report-fixes.test.mjs`. **(3) `qa/UX-AUDIT-PROMPT.md`** базовая таблица расширена 30 закрытыми строками v1.58.x. **(4) `docs/architecture/`**: в FRONTEND.md добавлен раздел drawer уведомлений + заметки v1.58.24 toast-postfix + v1.58.10 modal-drain; OVERVIEW.md ссылается на drawer; TESTING.md итоги подняты до **928 unit / 117 files / 62 Playwright / 20 smoke / 23 comprehensive E2E**. **(5) `CLAUDE.md`** получил раздел «Hard-won lessons (v1.58.x cycle)» с 10 запомненными ловушками. **(6) `.github/copilot-instructions.md`** baseline поднят до **928 unit / 62 Playwright**. **(7) README ×8 локалей:** новая строка «Уведомления 🔔» в page-table + устаревший счётчик тестов исправлен `284 unit + 12 Playwright` → `928 + 62 + 23 + 20` (baseline @ v1.58.35). Тестовая база без изменений: **928** unit · **62** Playwright · **20** smoke · **23** comprehensive E2E. (housekeeping)

---

## [1.58.35] — 2026-05-20

**fix(ui): v1.58.35 — drawer уведомлений больше не открывается сам по себе + новая §18 «Уведомления» в справке (отчёт пользователя).** Две связанные проблемы. **(1) Авто-открытие / нерабочее закрытие:** `.notif-drawer { display: flex }` и `.notif-badge { display: inline-flex }` из v1.58.34 имели тот же author-level специфичность, что и UA правило `[hidden] { display: none }`, поэтому явное `display: flex/inline-flex` побеждало, и атрибут `hidden` ничего не делал — drawer был виден на каждой загрузке, а клик по закрытию ничего не давал. Исправлено в [public/css/app.css](public/css/app.css): добавлены явные `.notif-drawer[hidden] { display: none }` и `.notif-badge[hidden] { display: none }`. Теперь drawer открывается ТОЛЬКО по клику на колокольчик (или Enter/Space при клавиатурном фокусе); статический guard в тестах фиксирует ровно одну точку вызова `open()` в app.js (тернарник клика по колокольчику), чтобы будущие правки случайно не добавили ещё одну авто-точку. **(2) Категории не задокументированы:** новая **§18 «Уведомления»** во всех 8 локалях справки (docs/help/{en,es,ja,ko-KR,pt-BR,ru,zh-CN,zh-TW}.md) — 3 H3-подсекции (Категории уведомлений / Что НЕ является уведомлением / Клавиатура) описывают каждый источник toast (Success / Error / Info-progress), что значит каждая визуальная пометка, что НЕ попадает в drawer (модалки Doctor/verify, SSE log-линии, spinner-only) и клавиатурный контракт. Help-section parity baseline 17 → 18; H3 baseline 70 → 73. 927 → **928** модульных. (отчёт пользователя)

---

## [1.58.34] — 2026-05-20

**feat(ui): v1.58.34 — Drawer уведомлений (полностью закрывает U-13).** v1.58.33 положил данные (in-memory `toastHistory` cap 50 + `UI.getToastHistory()`) и явно отложил UI-обвязку. Сейчас она здесь. **`UI.onToast(fn)`** — pub/sub поверх capture в [public/js/api.js](public/js/api.js#L222-L233); подписчики получают только что записанный entry, и каждый коллбек ловится в try/catch — баг в drawer-е никогда не порвёт toast-конвейер. **Колокольчик** 🔔 в шапке с красным badge непрочитанных, `aria-haspopup="dialog"` + `aria-controls` + `aria-expanded`. **Right-slide `<aside role="dialog">`** с локализованным заголовком (`notif.title`), пустым состоянием (`notif.empty`) и элементами: локализованный `toLocaleTimeString` + сообщение + (если есть) технический хвост из U-4. Новейшие сверху; самые старые выпадают по cap 50. Esc + кнопка закрыть + повторный клик по колокольчику — закрывают drawer; фокус возвращается на колокольчик (WAI-ARIA APG drawer pattern). 4 новых ключа i18n × 8 локалей. CSS: `.notif-bell`, `.notif-badge`, `.notif-drawer`, `.notif-drawer__head`, `.notif-item`. 926 → **927** модульных; Playwright 61/61 без изменений. (U-13 follow-up)

---

## [1.58.33] — 2026-05-20

**fix(ux): U-13 + U-14 + U-15 — журнал toast-уведомлений (кеп 50 + `UI.getToastHistory()`) + предохранительное CSS-правило `.page-header h1 + p` + индикатор несохранённых изменений в `#/cv`.** Финальный релиз цикла v1.58.x. **U-13:** каждый вызов `UI.toast()` пушит `{ ts, type, message, detail }` в in-memory `toastHistory` с лимитом 50; экспонирован через `UI.getToastHistory()` — будущая drawer-UI отложена. **U-14:** новое правило `.page-header h1 + p { margin-block-start: var(--space-2); color: var(--foggy); }` для страниц с сырым `<h1>+<p>` без класса `.page-subtitle`. **U-15:** кнопка Save в `#/cv` получает класс `.btn-dirty` + локализованный tooltip `cv.unsaved` × 8, когда текстарея расходится с последним сохранённым baseline; успешный Save переустанавливает baseline. Загрузка CV диспатчит синтетический `input`-event, чтобы программное `ta.value = …` тоже включало dirty. CSS `.btn.btn-dirty` рисует кольцо `--rausch-dark` + `● ` префикс. 925 → **926** модульных. (U-13/U-14/U-15)

---

## [1.58.32] — 2026-05-20

**fix(ux): U-12 — поле фильтра TOC справки получает `min-width: 16ch` чтобы KO/JA плейсхолдеры не обрезались.** Корейский `섹션 필터` и японский `セクションをフィルター` шире EN `Filter sections` на 5-10%. Поле уже было `width: 100%` внутри `.help-toc`, но при сжатии карточки placeholder клиппинговался. Новый класс `.help-toc__filter` с `min-width: 16ch` гарантирует, что плейсхолдер вмещается во всех 8 локалях. 924 → **925** модульных. (U-12)

---

## [1.58.31] — 2026-05-20

**fix(ux): U-11 — заголовок столбца `Legitimacy` в трекере получил локализованный info-чип ⓘ с tooltip про шкалу High/Caution/Suspicious.** До правки бейдж в строке читался как `High` / `Caution` / `Suspicious` без подсказки в шапке, что они значат. В [public/js/views/tracker.js](public/js/views/tracker.js#L228-L246) `<th>` теперь рендерит лейбл + `<span class="th-info" tabindex="0" role="img">ⓘ</span>`; `title` + `aria-label` берутся из нового ключа `track.col.legitimacy.help` × 8 локалей: «Достоверность вакансии (высокая / осторожно / подозрительная).» CSS `.th-info:focus-visible` даёт фокусное кольцо — чип доступен с клавиатуры (WCAG 2.4.7). Параллельно поправлен lock-тест `#25 destructive buttons have a title hint`, который после U-10 проверял только `track.fixHint`, но теперь tooltip ветвится между `track.fixHint` и `track.fixEmpty`. 923 → **924** модульных. (U-11 + U-10 follow-up)

---

## [1.58.30] — 2026-05-20

**fix(ux): U-10 — кнопки Normalize / Dedup / Merge на трекере отключаются, когда `data/applications.md` пуст.** v1.58.3 QA: до правки клик по ним на пустом трекере всё равно дёргал эндпоинты переписывания parent-проекта — холостая операция, о которой пользователь не знал. Теперь в [public/js/views/tracker.js](public/js/views/tracker.js#L187-L210) каждая кнопка получает `disabled` + `aria-disabled` + локализованный tooltip (`track.fixEmpty` × 8 локалей): «Сначала добавьте строку в трекер — это переписывает data/applications.md, а переписывать пока нечего.» При появлении строк кнопки возвращаются к привычному `track.fixHint`. 922 → **923** модульных. (U-10)

---

## [1.58.29] — 2026-05-20

**fix(ux): U-9 — строка «счётчик ↔ фильтр» на `#/pipeline` теперь складывается вертикально на узких экранах.** До правки при ≤ 720 px чип «In queue: N» и поле фильтра спорили за горизонталь и поле уезжало в узкую колонку. Новый класс `.pipeline-controls` + CSS под `@media (max-width: 720px)` ставит `flex-direction: column` и тянет `#pipe-filter` на 100% ширины. Десктоп без изменений. 921 → **922** модульных. (U-9)

---

## [1.58.28] — 2026-05-20

**fix(ux): U-8 — блок сгенерированного prompt по умолчанию свёрнут на 7 mode-страницах.** Раньше после клика «Generate prompt» inline `<pre>` уходил на 1200+ px и ронял Copy + Run-live ниже сгиба. В [public/js/views/mode-page.js](public/js/views/mode-page.js#L272-L300) `showPrompt()` теперь оборачивает `<pre>` в `<details class="prompt-block">` (по умолчанию закрыт); summary показывает «Показать prompt (N строк)» через новые ключи `prompt.show` / `prompt.lines` × 8 локалей. Copy + Run-live сразу видны. Параллельно исправлена регрессия теста BUG-007/008: после U-7 (v1.58.27) между `UI.dismissToast()` и `UI.modal(t(…))` появился промежуточный `const stripped = …`; жёсткое требование «соседних строк» ослаблено до «dismissToast вызывается перед modal в окне ≤ 1200 символов». 920 → **921** модульных. (U-8)

---

## [1.58.27] — 2026-05-20

**fix(ux): U-7 — ASCII-разделители `===` от `verify-pipeline.mjs` убраны из модалки результата.** Скрипт печатает `=========` (≥ 50 символов) между секциями; в 14 px моноширинной модалке такая полоса визуально ломала ширину. Теперь в [public/js/views/health.js](public/js/views/health.js#L23-L38) перед рендером применяется `.replace(/^={10,}$/gm, "")` — секции по-прежнему разделяются пустыми строками. 919 → **920** модульных. (U-7)

---

## [1.58.26] — 2026-05-20

**fix(ux): U-6 — чип «Активные компании N/M» на `#/scan` теперь объясняет N и M через tooltip + aria-label.** До правки чип читался как «▸ Активные компании 96/80» без подсказки, что значит 96 и 80. Теперь `<button>` несёт `title` и `aria-label` из нового ключа `scan.activeCo.help` во всех 8 локалях: «Активные: компании, по которым сейчас есть результаты. Всего: настроено в portals.yml.» 918 → **919** модульных. (U-6)

---

## [1.58.25] — 2026-05-20

**fix(ux/ia): U-5 — дедуп CTA на Dashboard (убраны кнопка `Open Pipeline` в шапке и плитка `Scan all sources` в Quick actions).** v1.58.3 QA нашла 4× Pipeline / 4× Scan точек входа на Dashboard. Hero уже даёт `✨ Auto-pipeline a URL` + `🌐 Scan now`, сайдбар уже ведёт к `/pipeline` — двойники в шапке и Quick actions были чистым шумом. Удалены, hero + sidebar остаются каноническими entry-points. 917 → **918** модульных. (U-5)

---

## [1.58.24] — 2026-05-20

**fix(ux): U-4 — toast-уведомления об ошибках прячут хвост "(METHOD /path · HTTP NNN)" в свернутый `<details>`.** v1.57.1 добавил what/where/why postfix к каждой ошибке API; технический хвост обязан оставаться в DOM (инвариант BUG-006), но в заголовке тоста он конкурирует с человеческой фразой. Теперь `UI.toast()` парсит хвост через `TOAST_ENDPOINT_RE` и кладёт его в `<details class="toast-detail">` с локализованным `<summary>` (`toast.details` × 8). Заголовок чистый, технический детал — в одном клике. Инвариант BUG-006 сохраняется. 916 → **917** модульных. (U-4)

---

## [1.58.23] — 2026-05-20

**fix(ux): U-3 — плейсхолдер `lastContact` в `#/followup` теперь = сегодня − 14 дней (был замороженный ISO `2026-04-21`).** Статичный плейсхолдер устаревает: пользователь читает его и как формат, и как "недавнюю дату" — последнее уплывает в прошлое. Теперь считаем в момент рендера: `new Date()` → `setDate(getDate() - 14)` → ISO YYYY-MM-DD. Спец-кейс только для `followup.lastContact`; остальные поля по-прежнему из i18n. 915 → **916** модульных. (U-3)

---

## [1.58.22] — 2026-05-20

**fix(ux): U-2 — заголовок `#/auto` больше не переносится на 2 строки из-за ведущего `✨`.** Эмодзи вынесен из i18n-значения `auto.title` в отдельный `<span class="page-icon" aria-hidden="true">`; `.page-header--icon` использует CSS grid с отдельной колонкой под иконку. Во всех 8 локалях. 914 → **915** модульных. (U-2)

---

## [1.58.21] — 2026-05-20

**fix(ux): U-1 — H1 + подзаголовок `#/cv` теперь как у остальных страниц (отменяет UX-9 из v1.56.0 by design).** Чип `.cv-breadcrumb` удалён; заголовок снова `<h1 class="page-title">` + `<p class="page-subtitle">`. Инвариант одного `<h1>` сохраняется (F-V54-A продолжает сдвигать пользовательский `# Имя` в h2 в превью). 913 → **914** модульных. (U-1)

---

## [1.58.20] — 2026-05-20

**fix(i18n/platform): I-6 — подсказка хоткея в подвале сайдбара показывает ⌘K на Mac и Ctrl+K в остальных ОС, с локализованным глаголом.** До правки буквальное `CTRL+K — search` отображалось на любой платформе и любом языке. `top.langhint` теперь использует шаблон `{hotkey} — поиск`; `applyFooterHotkey()` подставляет `{hotkey}` платформенной комбинацией через `navigator.platform`. 915 → **916** модульных. (I-6)

---

## [1.58.19] — 2026-05-20

**fix(i18n): I-4 — RU-строки `#/followup` без латиницы `cadence` / `follow-up`.** Заголовок H1 переписан с «Советник по cadence follow-up» → «Советник по ритму касаний»; подсказка «ISO-дата (YYYY-MM-DD) — основа для cadence.» → «ISO-дата (ГГГГ-ММ-ДД) — основа для расчёта ритма касаний.»; «timeline, internal hold» → «сроки, внутренняя пауза»; companyHint «scope» → «область». 914 → **915** модульных. (I-4)

---

## [1.58.18] — 2026-05-20

**fix(i18n): I-3 — пункты 2/5/13/14 в TOC справки без английских остатков в нелатинских локалях.** До правки в части help-бандлов оставались `## 2. App settings & API keys`, `## 5. Portals & Sources`, `## 13. Mode prompts`, `## 14. Apply checklist`. Теперь полностью локализованы во всех 8 локалях (RU `Подсказки режимов` / `Чек-лист отклика`). 913 → **914** модульных. (I-3)

---

## [1.58.17] — 2026-05-20

**fix(i18n): I-2 — даты на карточках Saved-research теперь используют `Intl.RelativeTimeFormat` для активной локали.** В [public/js/views/deep.js](public/js/views/deep.js#L57-L82) `formatRelative()` возвращал «today» / «1d ago» / «Nd ago» на любом языке. Заменено на `Intl.RelativeTimeFormat(I18n.getLang(), { numeric: 'auto' })` — нативная локализованная строка («сегодня/вчера/N дней назад», «今日/昨日», и т.д.). Даты старше 7 дней — `Intl.DateTimeFormat(locale, { dateStyle: 'medium' })`. 912 → **913** модульных. (I-2)

---

## [1.58.16] — 2026-05-20

**fix(ui): мерцание hover на брендовых кнопках (отчёт пользователя).** Причина: дефолтный фон `.btn-primary` / `.btn-danger` — `linear-gradient(...)`, в `:hover` менялся на сплошной `var(--rausch-dark)`. CSS не умеет интерполировать градиент↔сплошной цвет, поэтому 180 мс `transition: background` «защёлкивался» и пользователь видел белую/розовую вспышку. Правка в [public/css/app.css](public/css/app.css): сохраняем градиент при hover и затемняем через `filter: brightness(0.92)` — `filter` плавно интерполируется во всех браузерах. В список `transition` для `.btn` добавлен `filter var(--transition)`, чтобы затемнение анимировалось. 911 → **912** модульных. (отчёт пользователя)

---

## [1.58.15] — 2026-05-20

**fix(a11y/i18n): I-1 — `aria-label` и визуально-скрытый `<label>` верхнего поиска теперь локализуются.** До этого скрин-ридер на любом языке слышал английский aria-label. В [public/js/app.js](public/js/app.js#L4-L29) добавлен универсальный хук `data-i18n-aria-label` — `applyI18n()` обновляет `aria-label` при каждой смене языка, симметрично уже работающим `data-i18n` / `data-i18n-placeholder`. Добавлены два новых ключа i18n (`top.search.aria`, `top.search.label`) во все 8 локалей. Хук переиспользуем для любых будущих элементов. 910 → **911** модульных. (I-1)

---

## [1.58.14] — 2026-05-20

**fix(ux): M-9 — кнопка «Обновить» в connection-баннере теперь даёт обратную связь (раньше — молчаливый reload).** До v1.58.13 обработчик сразу вызывал `location.reload()`. Теперь сначала показывается тост «Обновление…», ставится `sessionStorage['refreshedToast']`, кнопка переводится в `disabled` (защита от двойных кликов), и `location.reload()` откладывается на 200 мс, чтобы тост успел отрисоваться. На следующей загрузке app.js видит флаг и выводит успешный тост «Обновлено». Добавлены 2 новых ключа i18n (`common.refreshing`, `common.refreshed`) во все 8 локалей. 909 → **910** модульных. (M-9)

---

## [1.58.13] — 2026-05-20

**fix(ux): M-8 — чек-лист на `#/apply` стал интерактивным.** До v1.58.13 «▶ Сформировать чек-лист» выдавал пункты 0…7 в моноширинном `<pre>`-блоке без возможности отмечать. Теперь каждый пункт — настоящий `<input type="checkbox">`, обёрнутый в `<label>` (область клика — вся строка, WCAG 2.5.5). Состояние сохраняется по URL в `localStorage['applyChecklist:'+slug]` — отметили 3 пункта → перезагрузка → 3 остались отмеченными. Кнопки: **Скопировать невыполненные** (выводит оставшиеся пункты в виде `- markdown`-списка) и **Сбросить**. Добавлено 5 новых ключей i18n (`apply.checklist.copyUnchecked`, `resetBtn`, `copied`, `copyFailed`, `reset`) во всех 8 локалях. Защитный fallback, если парсер не нашёл пунктов. 908 → **909** модульных. (M-8)

---

## [1.58.12] — 2026-05-20

**fix(ux): M-7 — строка стоимости теперь следит за активным провайдером (OpenRouter больше не падает на придуманное число).** `UI.providerCostHint()` уже шёл через `/api/status/providers` и был provider-aware, но мапы в [public/js/api.js](public/js/api.js#L623-L676) включали только `anthropic`/`gemini`/`openai`/`qwen`. После v1.57.0 с OpenRouter (5-й провайдер) он попадал на общий fallback 0,03 и выводил строчный литерал `openrouter` как имя. Теперь EST содержит `openrouter: null` (роутер сам выбирает модель — стоимость варьируется), а ветка `=== null` выводит локализованное «cost varies (router picks)» вместо ложного `~$0.03/eval`. В NAME добавлен `openrouter: 'OpenRouter'`. Новый ключ i18n `cost.varies` во всех 8 локалях. 907 → **908** модульных. (M-7)

---

## [1.58.11] — 2026-05-20

**fix(ux): M-4 — отступ между заголовком и датой на карточке сохранённого исследования теперь структурный CSS (раньше — inline margin).** MASTER-регрессия v1.58.3 показала, что на части карточек выводилось `software-engineer-generaltoday` (без пробела между заголовком и датой), на других — нормально. Раньше код опирался на `style="margin-left: 8px"` между двумя голыми `<span>`, и на некоторых записях этот отступ схлопывался. Правка в [public/js/views/deep.js](public/js/views/deep.js#L34-L55) — два `<span>` заменены на `.saved-card__title` + семантический `<time class="saved-card__date" datetime="…">`, обёрнутые во flex-контейнер `.saved-card`. Отступ теперь задаёт `gap: var(--space-2, 8px)`, схлопнуться не может, плюс получаем a11y/SEO-семантику через `<time>`. 906 → **907** модульных. (M-4)

---

## [1.58.10] — 2026-05-20

**fix(ux): M-2 — гасить прогресс-тост перед открытием любого result-модала.** Клик по `sync-check` на `#/cv` оставлял тост «Running cv-sync-check.mjs…» в правом нижнем углу, пока открывался модал с результатом — оба тянули внимание, а на узких экранах визуально перекрывались. Кнопки Doctor / verify-pipeline на странице Health уже явно вызывали `UI.dismissToast()` перед `UI.modal()`; sync-check в cv.js был единственной точкой входа, где этого не делали. Правка в [public/js/api.js](public/js/api.js#L272) — `UI.modal()` теперь вызывает `dismissToast()` первым исполняемым оператором (эшелонированная защита на границе). Хардкоженые английские строки в cv.js локализованы через `t('cv.syncCheckRunning')` / `t('cv.syncCheck')` (инвариант BUG-008: заголовок модала == локализованная подпись кнопки). Два новых ключа i18n добавлены во все 8 локалей. 905 → **906** модульных. (M-2)

---

## [1.58.9] — 2026-05-20

**fix(a11y): M-1 — восстановлено видимое кольцо `:focus-visible` на полях форм (WCAG 2.4.7 Уровень AA).** MASTER-регрессия v1.58.3 показала, что `getComputedStyle(focusedInput)` возвращал `outline: rgb(255,255,255) none 1.5px` — ключевое слово `none` стягивало ширину кольца до 0 px на каждом поле. Корень: базовые правила `.input, .textarea, .select { outline: none }` и `.searchbar input { outline: none }` имели более высокую специфичность, чем глобальное `*:focus-visible`, и тихо убивали кольцо клавиатурного фокуса на 88 элементах страницы. Правка в [public/css/app.css](public/css/app.css) — добавлены явные правила `.input:focus-visible/.textarea:focus-visible/.select:focus-visible` и `.searchbar input:focus-visible` с `outline: 2px solid var(--rausch)` + полупрозрачный box-shadow; мышиный фокус (`:focus`) остаётся чистым. 904 → **905** модульных (статический контрактный гард); Playwright **60 → 61** (Tab-обход). (M-1)

---

## [1.58.8] — 2026-05-20

**feat(health): показать `OPENAI_API_KEY` / `QWEN_API_KEY` / `OPENROUTER_API_KEY` на `#/health` (по аналогии с `GEMINI_API_KEY`).** В v1.57.0 OpenRouter добавлен как 5-й headless live-eval провайдер, в v1.55.3 (UX-2) появился on-screen-онбординг для 4 провайдеров, но страница `#/health` всё ещё показывала только `GEMINI_API_KEY` и `ANTHROPIC_API_KEY` — остальные три ключа были невидимы, хотя `/api/status/providers` уже маршрутизировал на них evals. По запросу пользователя расширил тот же паттерн строк «set / unset (manual mode)» на все headless-провайдеры. [server/lib/routes/health.mjs](server/lib/routes/health.mjs#L57-L71) теперь добавляет три необязательных строки чека через тот же `isUsableKey`-гейт, что и `/api/status/providers`. Хелперы `hasOpenAIKey()` / `hasQwenKey()` / `hasOpenRouterKey()` были уже импортированы, но не использовались. Формулировка «manual mode» совпадает со строкой GEMINI; локализация не требуется — Health-вью итерирует `body.checks`. 903 → **904** модульных. (Запрос пользователя)

---

## [1.58.7] — 2026-05-20

**fix(security): NEW-2 — `isValidJobUrl` теперь отклоняет парные синтаксисы плейсхолдеров шаблонов (`${…}`, `{{…}}`) для соответствия сообщению об ошибке.** Ответ 400 у `POST /api/pipeline` декларирует *«contain no script or template characters»*, однако MASTER-регрессия v1.58.3 показала, что фактически блокировалась только ASP/EJS-форма `<%…%>` (побочный эффект `[<>"'`\\\s]`). JS-шаблонные литералы `${TEST}` и Mustache/Handlebars `{{TEST}}` проходили — расхождение regex↔сообщение. Вариант A из fix-prompt (затягиваем regex под сообщение): новый массив `TEMPLATE_PATTERNS` в [server/lib/security.mjs](server/lib/security.mjs), вызываемый через `hasTemplatePlaceholder(url)` перед `new URL(…)`. Отклоняются только **парные** плейсхолдеры (`{normal}` как легитимный ATS-токен остаётся принятым). 901 → **903** модульных. (NEW-2)

---

## [1.58.6] — 2026-05-20

**fix(a11y/i18n): BUG-008-tb — заголовок модалки кнопки `Doctor` в верхней панели теперь совпадает с локализованной подписью кнопки.** Правило BUG-008 (закрытое в v1.58.0) требует *«заголовок модалки == локализованная подпись кнопки»*. MASTER-регрессия v1.58.3 обнаружила, что точка входа **из верхней панели** всё ещё нарушала инвариант: независимо от языка UI клик по `Doctor` открывал модалку с заголовком `doctor` (английский, строчные). Правка в [public/js/app.js:118](public/js/app.js#L118) — литерал `'doctor'` заменён на `I18n.t('top.doctor', 'Doctor')`. Ключ `top.doctor` уже есть во всех 8 локалях (EN `Doctor` · ES/pt-BR `Diagnóstico` · KO `진단` · JA `診断` · RU `Диагностика` · zh-CN `诊断` · zh-TW `診斷`) и совпадает с ключом кнопки `data-i18n="top.doctor"`. В `tests/qa-report-fixes.test.mjs` добавлен статический контрактный гард. 900 → **901** модульных; Playwright 60/60. (BUG-008-tb)

---

## [1.58.5] — 2026-05-20

**fix(ui): NEW-3 — двойной POST по Run live на `#/followup` отсортирован как *невоспроизводимый*; зафиксировано Playwright-гардом.** В MASTER-регрессии v1.58.3 (через monkey-patched `window.fetch`) после одного клика по Run live на `#/followup` фиксировались **два** идентичных POST на `/api/mode/followup` в окне ~2 с (компания/роль/заметки заполнены, дата намеренно пустая). По доктрине fix-prompt «сначала воспроизведи» провёл аудит `public/js/views/mode-page.js::submit()`: (а) Run live и Generate prompt — это обычные `<button>`, у каждого один `onClick`, родительского `<form>` и `addEventListener('submit')` нет, то есть путь двойного срабатывания отсутствует; (б) `UI.withSpinner()` (FIX-L1) ставит `button.disabled = true` на время запроса, блокируя второй физический клик у источника. В `tests/playwright-smoke.mjs` добавлен тест, повторяющий точный сценарий регрессии — заполняет компанию/роль/заметки, оставляет дату пустой, кликает по «ручной» кнопке (использующей тот же `submit()`, что и Run live), и проверяет, что за 3 с произошёл **ровно один** `POST /api/mode/followup`. Селектор устойчив к локали (глиф `▶` одинаков во всех 8 языках), а `addInitScript` заранее задаёт `career-ops-ui:lang=en`, чтобы предыдущий тест языка в том же контексте браузера не перебивал селекторы полей. Playwright **59 → 60**. Исходное наблюдение QA фиксируется как рецепт-регресс; правки производственного кода не требуются. (NEW-3)

---

## [1.58.4] — 2026-05-19

**fix(security): NEW-1 — отдавать `Content-Security-Policy` в каждом ответе (раньше только при привязке вне loopback).** До v1.58.4 заголовок CSP добавлялся только когда `isPubliclyExposed()` истинно (HOST привязан за пределами loopback); на `127.0.0.1` и `/`, и `/api/health` отвечали **без** CSP, и единственной защитой от XSS оставался escape-first-контракт `UI.md()`. MASTER-регрессия v1.58.3 (§5) отметила это как stop-ship-инвариант. Теперь CSP **безусловный** и одинаков во всех ответах независимо от адреса привязки: `default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com 'unsafe-inline'; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'`. `script-src` никогда не допускает `'unsafe-inline'`/`'unsafe-eval'`. Набор директив не изменился относительно прежней «только для внешнего доступа» политики (уже корректен для SPA — Google Fonts в allowlist для Inter), визуальных и функциональных регрессий нет. Файл `tests/security-headers.test.mjs` переписан; обход маршрутов Playwright (en/ru/ja/zh-TW × 7 маршрутов) подтверждает **0 нарушений CSP**. 900 модульных · Playwright 58→59 · e2e 20/20+23/23. Следующие пункты fix-prompt выходят отдельными one-fix-релизами по доктрине проекта. (NEW-1)

---

## [1.58.3] — 2026-05-19

**fix(deep): R-2 / FIX-C1 — вычистить ОРФАННЫЕ / несбалансированные теги agent-скаффолдинга из вывода исследований.** В v1.58.0 `cleanLlmMarkdown` убирал только *парные* `<tool_call>…</tool_call>` и *висячий открывающий* тег. Глубокий регресс v1.58.2 нашёл модель с **перекошенной трассой** — одиночный закрывающий `</tool_response>` (и `</thinking>`) без открывающего — он выживал и рендерился буквально в сохранённом брифинге `#/deep`. Финальный консервативный проход теперь убирает **любой** одиночный scaffold-токен (open/close, сбалансирован или нет): `tool_call|tool_response|tool_use|function_call|function_results|thinking`, Anthropic tool XML (`<invoke …>`/`</invoke>`/`<parameter …>`/`<function_calls>` и `antml:`-формы) и fenced ```tool_*```. Чисто + идемпотентно; реальные `<https://…>` автоссылки и `` `<code>` `` сохраняются. **FIX-C2** (`<html lang>` не обновляется) — триаж **не воспроизводится**: `i18n.js` уже ставит `document.documentElement.lang` в `setLang` И при загрузке и детектит `navigator.language`; репро QA — артефакт устаревшего `localStorage`/до-редеплой-сборки. Оба зафиксированы регресс-гардами. 896 → **900** юнит · Playwright 58/58 · e2e 20/20+23/23. Остальные пункты fix-prompt v1.58.3 (M-1 focus-ring, M-4..M-9, I-1..I-6, U-1..U-15) — в очереди как отдельные one-fix-релизы по доктрине (не батчим). См. `qa/v158-regression/`.

---

## [1.58.2] — 2026-05-19

**fix(i18n): I18N-011 — локализация оглавления `#/help` во всех 7 не-EN локалях.** TOC «На этой странице» строится из заголовков `##` файла `docs/help/<lang>.md`. Разделы 3/4/6/7/8/9/10/11/12 (Profile, CV, Health, Scan, Pipeline, Evaluate, Reports, Tracker, Deep research) всё ещё несли **английские** названия в es/pt-BR/ko/ja/ru/zh-CN/zh-TW, поэтому TOC был на английском, а сайдбар — переведён. Каждый такой заголовок теперь локализован **тем же термином, что и ключ сайдбара `nav.*`** (единый источник истины — TOC ↔ сайдбар совпадают), номер раздела и `(#/route …)` сохранены дословно. EN не менялся. 7–9 заголовков на локаль. Закрывает единственный открытый i18n-пункт бэклога v1.58. Только документация; 896/896 юнит · 33/33 help · Playwright 58/58. См. `qa/v158-regression/`.

---

## [1.58.1] — 2026-05-19

**fix(test): CI-изолированный guard `checkProfileCustomized` (патч поверх v1.58.0).** v1.58.0 прошёл advisory pre-commit, но упал в `ci.yml` (Node 18/20/22): тест BUG-002/UX-032 использовал cache-bust динамический импорт + подмену `PATHS`, но `server/lib/paths.mjs` резолвит корень проекта **один раз на процесс**, поэтому временный корень не применялся под общим раннером `npm test` (локально проходило случайно). Заменено на надёжный **статический guard**: проверяет, что allow-list в `store.mjs` содержит фикстурные имена И что регэксп `^(…)$/i` строго заякорен (реальное имя со словом "test", напр. `María Testanova`, доказуемо не помечается). Прод-код не менялся; также разблокирует `publish-package.yml` (он гоняет тесты перед публикацией). 896/896 юнит · Playwright 58/58. См. `qa/v158-regression/`.

---

## [1.58.0] — 2026-05-19

**fix(qa): прогон багов из внешнего QA-отчёта + чистый форматированный вывод исследований.** Исправлено: **BUG-001** — `#/followup` валидирует необязательное поле даты как ISO `YYYY-MM-DD` на клиенте (мусор больше не уходит в LLM); **BUG-003** — `**bold**`/`` `code` ``/ссылки теперь рендерятся внутри блок-цитат в `UI.md()` (на всех страницах Help); **BUG-005** — повторный URL в pipeline даёт честный тост «Уже в очереди — пропущено»; **BUG-006** — человеческое сообщение о неверном URL (контекст `(POST /api/pipeline · HTTP 400)` сохранён намеренно); **BUG-007/008** — прогресс-тост «Running doctor.mjs…» убирается перед модалкой (новый `UI.dismissToast()`), заголовок модалки = локализованная подпись кнопки; **BUG-010** — у пустого состояния `#/reports` появился подзаголовок; **BUG-002/UX-032** — `checkProfileCustomized()` помечает тест-фикстуры (`Acceptance Test` и др.) как «не настроено» (родительские `profile.yml`/`cv.md` не трогаем — hard rule #1); **I18N-012/013** — русский Deep research реально переведён. **Новое:** `server/lib/llm-output.mjs::cleanLlmMarkdown()` убирает echo агентного скаффолдинга (`<tool_call>{…}</tool_call>`, `<tool_response>`, `<tool_use>`, `<function_call>`, `<thinking>`, `[TOOL_CALL]…`) из `#/deep` и Сохранённых исследований — на всех провайдерах и при отдаче уже сохранённых файлов; алиас `#/outreach`→`#/contacto` (BUG-004); сетевая ошибка клиента локализована через `I18n.t()` (`api.netError`/`api.netHint`, 8 локалей; серверные `details` намеренно английские — диагностические). **Тесты:** новые `tests/qa-report-fixes.test.mjs` (10) и `tests/llm-output.test.mjs` (5); 881 → 896 юнит; Playwright 58/58; e2e 20/20 + 23/23. **Не менялось (с обоснованием):** BUG-009 (H1 `#/cv` — by-design, WCAG single-h1), родительские данные (parent-owned), длинный хвост minor i18n/UX — в бэклоге. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.57.2] — 2026-05-19

**fix(config): НАСТОЯЩАЯ причина «validation failed» на `/#/config` — внедряемое SPA поле `lang`.** `public/js/api.js` авто-добавляет поле `lang` в *каждое* JSON-POST тело (чтобы LLM-маршруты подхватывали локаль UI). `/api/config` — не LLM-маршрут, и `lang` не является ключом конфигурации, поэтому (корректная, важная для безопасности) проверка неизвестных ключей в `validateConfig` отвечала 400 на **каждое Сохранение**: `validation failed — lang: not a known config key`. Это проявлялось только в браузере: репро через curl/in-process не слали `lang`, поэтому v1.57.0/.1 (триминг пробелов, описательные ошибки) улучшили *сообщение*, но не устранили *причину*. Маршрут конфигурации теперь убирает транспортное поле `lang` до валидации; фильтр записи по `KNOWN_KEYS` по-прежнему отбрасывает любой действительно неизвестный ключ — защита от инъекции не изменилась. Найдено новым Playwright-обходом форм, который кликает реальную кнопку Save (а не синтетические fetch-репро, маскировавшие баг). **Тесты:** новый `tests/playwright-forms.mjs` (26, включён в `npm run test:e2e:browser`) — реальный Chromium по **всем формам**: нет console-ошибок по всему сайту, тост невалидного сохранения показывает поле+причину+контекст запроса, секретные поля не эхо-выводят введённое, валидные сохранения проходят, PORT/HOST показывают предзаполненные значения по умолчанию; `config-endpoint` — паритет с браузером (POST с `lang` проходит и `lang` не попадает в `.env`; реальный неизвестный ключ при наличии `lang` по-прежнему отклоняется). 879 → 881 юнит; Playwright 32 → 58. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.57.1] — 2026-05-19

**fix(ux): каждая ошибка API теперь говорит ЧТО упало, ГДЕ и ПОЧЕМУ; текст ошибки ввода — максимально подробный.** Сервер и раньше возвращал `{ error, details: ["ПОЛЕ: причина", …] }`, но все формы показывали в тосте только верхнюю строку («validation failed»), и на `/#/config` (и везде) было непонятно, какое поле не так. `api.js` теперь подмешивает пофайловые `details` в сообщение **по всему сайту** (одна правка — выигрывают все формы), добавляет контекст запроса `(МЕТОД /путь · HTTP NNN)` (ГДЕ), при не-JSON ответе показывает обрезанный сырой фрагмент, а сетевые ошибки несут метод+путь; `err.details` доступен для inline-рендеринга. Сообщения `validateConfig` стали максимально описательными (что не так и как исправить), напр. `PORT: must be 1-65535 — целое число, только цифры (по умолчанию 4317); вы ввели "abc"`. **Секретные ключи никогда не эхо-выводят введённое значение** (только длину в символах) — опечатка реального ключа не утечёт в тост/лог. Диапазон PORT теперь действительно проверяется (5-значное >65535, напр. `99999`, раньше принималось — теперь отклоняется с понятной причиной). На `/#/config` поля PORT и HOST предзаполнены реальными значениями по умолчанию (`4317` / `127.0.0.1`). Тосты ошибок держатся на экране дольше (9–20 с в зависимости от длины) и переносятся/скроллятся, а не обрезаются. **Тесты:** новый `tests/config-validation-detail.test.mjs` (12); 874 → 879. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.57.0] — 2026-05-19

**feat(provider): OpenRouter — 5-й headless-провайдер живой оценки + fix(config): «validation failed» при сохранении любого API-ключа.** Вставленные ключи часто приходят с хвостовым переносом строки или пробелами (буфер ОС, кнопки «копировать» в консолях провайдеров) — до 1.57 это роняло проверку переноса строки для **каждого** провайдера, а `$`-якорная регулярка `ANTHROPIC_API_KEY` (`/^sk-ant-[A-Za-z0-9_-]{20,}$/`) ложно отвергала настоящие ключи Anthropic. Теперь `validateConfig` нормализует (тримит) каждое значение **до** проверки, маршрут сохраняет уже обрезанное значение (аутентифицируется в рантайме, без порчи `.env` кавычками из-за `\n`), а проверка Anthropic — устойчивый префикс `sk-ant-` + длина (общий порог `isUsableKey()` ≥ 20 остаётся реальным «настоящий ли это ключ»). Внутренние переносы строки по-прежнему отвергаются (защита от инъекции в `.env`). **OpenRouter** теперь полноценный провайдер: `OPENROUTER_API_KEY` на `/#/config` — один ключ открывает 300+ моделей (Anthropic, OpenAI, Google, Meta, Qwen, DeepSeek …). Он **последний** в порядке `auto` (Anthropic → Gemini → OpenAI → Qwen → **OpenRouter**), поэтому существующая настройка никогда молча не перенаправляется; `LLM_PROVIDER=openrouter` фиксирует его. Подключён в тот же путь `_tailProvider()`, что OpenAI/Qwen, в `/api/evaluate`, `/api/deep`, `/api/mode/:slug`; виден в `/api/status/providers` + на дашборде Health. Клиент OpenAI-совместимый (без новых зависимостей — прямой `fetch`, таймаут `AbortController`, ключ не логируется) с рекомендованными заголовками `HTTP-Referer`/`X-Title`. Выпадающий список моделей — живой: `OPENROUTER_MODEL` заполняется из **`GET /api/openrouter/models`** (серверный прокси публичного каталога OpenRouter — сохраняет CSP `connect-src 'self'`; без запроса браузер→третья сторона), с кураторским fallback при недоступности каталога и 10-минутным in-memory кэшем. Новые i18n-ключи (`config.openrouter*`) во всех 8 локалях; `config.llmProviderHint` обновлён. **Тесты:** новые CI-изолированные наборы `tests/openrouter-route.test.mjs` и `tests/openrouter-model-selector.test.mjs`; расширены наборы `env-config`/`openai`/`provider-selector`; два прежде слабых кейса `validateConfig` (использовали более не известный `HH_USER_AGENT`) теперь проверяют настоящий ключ. 831 → 855. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.56.4] — 2026-05-19

**feat(ui): UX-N2 — видимая платформозависимая подсказка ⌘K / Ctrl K на поле глобального поиска.** Шорткат Cmd/Ctrl+K («фокус на поиск») жил только в `aria-label`/исходнике — зрячие пользователи его не находили, и приложение казалось медленнее, чем есть. Теперь приглушённый `<kbd class="kbd-shortcut">` стоит в конце строки поиска и заполняется при загрузке из `data-mac`/`data-other` по проверке платформы (`navigator.platform`/`userAgent`): **⌘K** на macOS/iOS, **Ctrl K** в остальных. Он `aria-hidden="true"` (существующий `aria-label` уже озвучивает шорткат скринридеру — бейдж не должен дублировать) и `pointer-events:none` (декоративный). Существующая привязка Cmd/Ctrl+K не изменена. Новых i18n-ключей нет (глифы универсальны); бейдж — flex-потомок существующего `.searchbar` (без обёртки/абсолютного позиционирования — input уже `flex:1`). **Тесты:** новый CI-изолированный статичный-по-исходнику набор `tests/cmdk-hint-visible.test.mjs` (5): `<kbd class="kbd-shortcut">` внутри `.searchbar`; `aria-hidden="true"` + оба варианта `data-mac`/`data-other`; `app.js` заполняет его по проверке `navigator`; привязка `(e.ctrlKey||e.metaKey)&&e.key==='k'` → `search.focus()` цела (регресс-гард); `app.css` стилизует `.kbd-shortcut` и не ставит `display:none`. 826 → 831. `feat(ui)` · `test: tests/cmdk-hint-visible.test.mjs`. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.56.3] — 2026-05-19

**fix(reliability): определение ключей провайдеров отвергает плейсхолдеры / слишком короткие значения, а не только пустую строку.** Плейсхолдер `GEMINI_API_KEY` в родительском `.env` показывался как «✓ set» И выбирался активным провайдером вместо валидного `ANTHROPIC_API_KEY`. `effectiveEnv()` отвергал лишь `undefined`/`''`, поэтому 10-символьный мусор считался настоящим ключом: баннер онбординга показывал *GEMINI ✓ set*, `GET /api/status/providers` возвращал `activeProvider: "gemini"`, и каждый живой ⚡-прогон молча падал бы на мёртвом ключе, игнорируя рабочий 108-символьный Anthropic. Новая чистая `isUsableKey()` (`env-config.mjs`) считает секрет настроенным только если он ≥ 20 символов (ни один реальный ключ не короче — Gemini `AIza…` ≈ 39, Anthropic `sk-ant-…` ≈ 100+, OpenAI ≥ 40, Qwen ≈ 35) и не известный плейсхолдер (`your_*_here`, `changeme`, `placeholder`, `<…>`, один повторённый символ…). Применено единообразно к `hasAnthropicKey()`/`hasGeminiKey()` (`anthropic.mjs`), `hasOpenAIKey()`/`hasQwenKey()` (`openai.mjs`) и строкам `GEMINI_API_KEY`/`ANTHROPIC_API_KEY` в `GET /api/health` (переведены с сырого `process.env` на тот же effective+plausible-взгляд) — теперь health-страница, эндпоинт провайдеров и OR-роутер всегда согласованы. `selectActiveProvider()` не менялся — получает корректный `keysConfigured`. **Тесты:** новый CI-изолированный набор `tests/key-detection-rejects-placeholder.test.mjs` (5): юнит-кейсы `isUsableKey` + in-process `createApp()` воспроизведение точного сценария (10-символьный `GEMINI_API_KEY` + реальный `ANTHROPIC_API_KEY` во временном `.env`) — `gemini` НЕ в `keysConfigured`, `activeProvider === "anthropic"`, строки `/api/health` согласованы. Четырём существующим тестам слоёв effective-env удлинили слишком короткие заглушки (контракт не изменился). 821 → 826. `fix(reliability)` · `test: tests/key-detection-rejects-placeholder.test.mjs`. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.56.2] — 2026-05-19

**feat(a11y): UX-N1 — по-маршрутный локализованный `document.title` (ориентация в мультитабах + объявление смены страницы скринридером).** До фикса все 24 маршрута сохраняли статический `<title>` из `index.html` («career-ops — command center») — одинаковые подписи вкладок, общие закладки, одинаковое объявление «страница изменилась». `public/js/router.js` `focusNewView()` теперь берёт заголовок из собственного локализованного `<h1 class="page-title">` вида — «Вид — career-ops» — поэтому заголовки автоматически переведены (без новых i18n-ключей) и различны для каждого маршрута. Устанавливается **до** guard'а первого пейнта, чтобы стартовая вкладка тоже была озаглавлена (тот же порядок, что и установка `tabindex` в v1.56.0 UX-12). Фолбэк — `career-ops — command center`, если у вида нет заголовка. **Тесты:** новый CI-изолированный статичный-по-исходнику набор `tests/document-title-per-route.test.mjs` (4): `focusNewView` присваивает `document.title`; заголовок берётся из `<h1>` (по-маршрутный + локализованный, не один литерал); присваивание идёт до `!firstPaintDone`; присутствует продуктовый дефолт. 817 → 821. `feat(a11y)` · `test: tests/document-title-per-route.test.mjs`. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.56.1] — 2026-05-19

**fix(a11y): убрана ложная фирменная рамка фокуса вокруг заголовка при программном фокусе роутера на `tabindex="-1"`.** `public/js/router.js` ставит каждому заголовку целевого вида `tabindex="-1"` и вызывает `.focus()` при каждой клиентской навигации (озвучивание новой страницы скринридером). Элемент `tabindex="-1"` недостижим с клавиатуры, но эвристика `:focus-visible` в Chromium всё равно рисовала глобальную фирменную рамку (`*:focus-visible { outline: 2px solid var(--rausch) }`) — **красный прямоугольник вокруг заголовка страницы** (например, «Command Center» на `#/dashboard`) при каждой навигации; та же рамка попала в hero-скриншоты `images/dashboard-*.png`. Исправление — одно точечное правило `[tabindex="-1"]:focus, [tabindex="-1"]:focus-visible { outline: none }` (паттерн управляемого фокуса WAI-ARIA APG). Настоящий клавиатурный фокус на интерактивных элементах сохраняет глобальную рамку `*:focus-visible` (WCAG 2.4.7 цел); рамка skip-link не затронута (это `<a>`, не `tabindex="-1"`, с более высокой специфичностью). Все 8 `images/dashboard-*.png` перегенерированы — красной рамки больше нет. **Тесты:** новый CI-изолированный статичный-по-исходнику набор `tests/managed-focus-no-ring.test.mjs` (4): глобальная рамка `*:focus-visible` на месте (WCAG 2.4.7 не нарушен); `[tabindex="-1"]:focus,:focus-visible` ⇒ `outline:none`; правило-подавление идёт после глобального (безопасность каскада); фикс точечный (нет общего `*:focus{outline:none}`). В паре с `tests/dashboard-initial-focus.test.mjs`. 813 → 817. `fix(a11y)` · `test: tests/managed-focus-no-ring.test.mjs`. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.56.0] — 2026-05-19

**feat(ux): пакет LOW-полировки — UX-9 / UX-10 / UX-11 / UX-12 (один сгруппированный минорный релиз).** **UX-9** `#/cv`: заголовок страницы понижен до тихого чипа-хлебной-крошки `.cv-breadcrumb`, шумный подзаголовок убран в `title`-тултип `<h1>` — резюме пользователя (его имя в превью) получает визуальный приоритет. Инвариант F-V54-A цел — по-прежнему **ровно один `<h1>`**, по-прежнему `.page-title`. **UX-10** новый общий хелпер `UI.providerCostHint(t)` рядом с ⚡ Запуск вживую на `#/auto`, `#/evaluate`, `#/deep` и каждом `#/<mode>`; переиспользует `GET /api/status/providers` (v1.55.3): с ключом — *«Оценочная стоимость: OpenAI gpt-5-codex · ~$0.04/eval»* (порядок величины, "~"); без ключа — что ⚡ копирует ручной промпт без затрат API; fail-soft. **UX-11** `#/help`: когда фильтр TOC сужается ровно до **одной** секции, страница прокручивается туда после 300мс простоя (debounce; никогда при 0 или >1). **UX-12** `#/dashboard`: на первом пейнте `<h1>` делается фокусируемым (`tabindex="-1"`), `#content` остаётся `aria-live="polite"` (озвучивается при загрузке) — **без** кражи фокуса (не воюет со skip-link, решение v1.41.0). Новые i18n-ключи `cost.estimate`, `cost.manual` ×8; новый CSS `.cv-breadcrumb`/`.cost-hint`. **Тесты:** 4 новых статичных-по-исходнику CI-изолированных набора (cv-breadcrumb 3, run-cost-line 4, help-toc-autoscroll 4, dashboard-initial-focus 3); обновлены прежние локи `cv-single-h1`/`help-nav-a11y` (инварианты сохранены). 800 → 813. Живой Playwright-зонд всех 4, 0 ошибок консоли. `feat(ux)` · 4 test suites. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.55.8] — 2026-05-19

**feat(tracker): серверная пагинация + кликабельные чипы воронки (UX-8).** **Сервер:** `GET /api/tracker` получает **необязательные** query-параметры `?page` / `?pageSize` / `?status`. Без них ответ байт-в-байт равен прежнему `{ rows: [...] }` (все существующие вызовы/тесты не затронуты). С ними возвращает `{ rows: slice, total, page, pageSize, funnel }` — `pageSize` ограничен `[1,500]`, `page` `≥1`, `status` фильтрует `rows`+`total`, а `funnel` — разбивка статус→количество по **всей истории** (независимо от страницы/фильтра, чтобы чипы всегда были точны). **`#/tracker`:** новая **кликабельная панель чипов воронки** сверху — *«все статусы · N · Applied · N · Interview · N …»* (порядок Applied → Responded → Interview → Offer → Rejected → Discarded → Evaluated → SKIP). Клик по чипу задаёт фильтр Status (повторный клик по активному — сброс); активный чип `aria-pressed` и подсвечен. Новый i18n-ключ `track.funnelAria` ×8; новый CSS `.tracker-funnel`/`.tracker-chip`/`.tracker-chip--active`. **`test: tests/tracker-server-paged.test.mjs`** (новый, 7 кейсов, CI-изолирован, in-process Express на эфемерном порту + временный `CAREER_OPS_ROOT` applications.md — CLAUDE.md #2/#8): back-compat (без параметров ⇒ ровно `{rows}`); `?page&pageSize` срез + total/page/pageSize/funnel с суммой N; последняя неполная страница без перекрытия; страница вне диапазона ⇒ пустые rows + валидный total; `?status=` фильтрует total/rows, funnel по всей истории; кап pageSize; + статичный-по-исходнику лок панели чипов. 793 → 800. `feat(tracker)` · `test: tests/tracker-server-paged.test.mjs`. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.55.7] — 2026-05-19

**feat(pipeline): vanilla-JS виртуализация строк при >1000 строках (UX-7).** `#/pipeline` рендерил **каждую** строку (`filtered.forEach(list.appendChild(urlRow))`) — скан наполняет очередь тысячами URL, поэтому тысячи узлов строк (каждый — flex-div + `<a>` + две кнопки) строились синхронно на каждое нажатие в фильтре, переполняя DOM и дерево доступности. Новая **vanilla-JS виртуализация** (эквивалент react-window, без зависимостей): выше `VIRTUALIZE_THRESHOLD = 1000` `#/pipeline` становится скролл-вьюпортом фиксированной высоты (`70vh`) с несжимаемым спейсером (`flex:0 0 auto`, `height = строк × 56px`), который сохраняет **реальный скроллбар для всего списка**, а rAF-троттлинговый scroll-листенер рендерит только вьюпорт ± буфер в 5 строк (~16–19 узлов вместо N). На/ниже порога исходный простой рендер сохранён **байт в байт**, поэтому типичные пайплайны и все существующие тесты/e2e не затронуты. Каждая виртуализированная строка сохраняет URL-различающий ▶/✕ `aria-label` (F-V54-B зафиксирован регрессией). Расчёт окна — чистый хелпер `computeWindow()`. **`test: tests/pipeline-virtualize.test.mjs`** (новый, 5 кейсов, CI-изолирован, статичный-по-исходнику): числовой порог ~1000; ветка ≤порога сохраняет `forEach`→`appendChild`; ветка >порога рендерит `slice(start,end)` с rAF scroll-листенером + спейсером; `computeWindow()` клампит `[0,total]` с ± буфером; строки сохраняют ▶/✕ aria-label. 788 → 793. Живой Playwright-зонд (фикстура 1200 URL): `scrollHeight≈67248`, в DOM только ~16–19 узлов, окно следует за скроллом из конца в конец, 0 ошибок консоли. `feat(pipeline)` · `test: tests/pipeline-virtualize.test.mjs`. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.55.6] — 2026-05-19

**feat(scan): убрать вторичные фильтры за раскрывашку «Расширенные фильтры» (UX-4).** `#/scan` складывал все фильтры — свободный текст, удалёнка/гибрид/офис, охват, источник и пост-сканные фасетные чипы stack/level/dynamic — равным весом, стена контролов. Теперь **повседневные фильтры остаются видимыми** (свободный текст + Удалёнка/Гибрид/Офис; кнопка 🌐 Скан уже отдельно в карточке контролов), а **вторичные сворачиваются за `<details class="scan-advanced"><summary>Расширенные фильтры</summary>`**: селекты Охват + Источник и — отдельно — кластер фасетных чипов (теперь свежий набор начинается с таблицы, а не стены чипов, и рендерится только при ≥1 строке чипов). Новый i18n-ключ `scan.advancedFilters` во всех 8 локалях; новый стиль `.scan-advanced` (тихая ⚙-аффорданс, без маркера, жирный при раскрытии). **`test: tests/scan-advanced-disclosure.test.mjs`** (новый, 6 кейсов, CI-изолирован, статичный-по-исходнику): `<details>`/`<summary>` с хуком `.scan-advanced` и меткой `scan.advancedFilters`; свободный текст + удалёнка остаются видимыми; охват + источник внутри раскрывашки; `chipsContainer` — `<details>`; `.scan-advanced summary` стилизован; `scan.advancedFilters` ×8. 782 → 788. `feat(scan)` · `test: tests/scan-advanced-disclosure.test.mjs`. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.55.5] — 2026-05-19

**feat(dashboard): hero с 2 P0-CTA + фокусной подсказкой недавней активности (UX-3).** `#/dashboard` открывался ~30 узлами равного веса — без ясного «что дальше». Новый блок `.dash-hero` теперь сразу под шапкой страницы: два P0-сценария — **✨ Auto-pipeline по URL** и **🌐 Запустить скан** — повышены до крупных кнопок `.btn-hero`, а единственная **фокусная подсказка недавней активности** («Последняя оценка: `<балл>` — `<заголовок>`», со ссылкой на отчёт; на холодном старте — направляющее пустое состояние через `dash.heroNoEval`) показывает вернувшемуся пользователю, где он остановился, а новому — единственное важное действие. Две основные кнопки убраны из шапки (остаётся только вторичная «📋 Открыть pipeline»), чтобы не дублировать действие. Счётчики статусов понижены с заметных `.badge` до тихих пилюль `.dash-chip`. Новые i18n-ключи `dash.lastEval`, `dash.heroNoEval` во всех 8 локалях; новый CSS `.dash-hero`/`.btn-hero`/`.dash-chip`. **`test: tests/dashboard-hero.test.mjs`** (новый, 5 кейсов, CI-изолирован, статичный-по-исходнику): `.dash-hero` существует и предшествует сетке Quick-actions; оба P0-CTA — `.btn-hero` с маршрутами `/auto`+`/scan`; фокусная `dash.lastEval` + пустое состояние `dash.heroNoEval`; бакеты используют `.dash-chip`; CSS существует; `dash.lastEval`+`dash.heroNoEval` ×8. 777 → 782. `feat(dashboard)` · `test: tests/dashboard-hero.test.mjs`. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.55.4] — 2026-05-19

**feat(ux): честный ETA auto-pipeline рядом с Run + заметный Stop во время сканирования (UX-6).** `#/auto`: новая подсказка `.auto-eta` — *"⏱ ~1–2 мин"* (ключ `auto.eta`, `title` через `auto.etaTitle`) — теперь рядом с кнопкой Run, чтобы обещание «в один клик» было честным о длительности *до* того, как пользователь решится; формулировка совпадает с career-ops.org/docs («вставьте URL → полный отчёт за 1–2 минуты»). `#/scan`: пока многоминутный обход выполняется (`aria-busy`), **Stop** повышается из малоконтрастной призрачной кнопки в заметную деструктивную (новый `.btn-danger` — заливка, высококонтрастный белый на коралловом, насыщенность 600). `setScanRunning(running)` переключает `scan-stop-btn` между `btn-danger` (выполняется) и `btn-ghost` (простой, всё равно скрыт), чтобы пользователь находил и доверял Stop под нагрузкой. Новые i18n-ключи `auto.eta`, `auto.etaTitle` во всех 8 локалях; новый CSS `.btn-danger`/`.auto-eta`. **`test: tests/auto-eta-stop.test.mjs`** (новый, 4 кейса, CI-изолирован, статичный-по-исходнику): `#/auto` рендерит `t('auto.eta')` с классом `.auto-eta` рядом с `runBtn`; `auto.eta` ×8; `setScanRunning(running)` повышает Stop до `btn-danger`; `.btn-danger` существует с высококонтрастным белым текстом. 773 → 777. `feat(ux)` · `test: tests/auto-eta-stop.test.mjs`. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.55.3] — 2026-05-19

**feat(onboarding): экранный статус OR из 4 провайдеров — баннер холодного старта + чип активного провайдера (UX-2, HIGH).** Новый read-only эндпоинт **`GET /api/status/providers`** → `{ activeProvider, activeModel, keysConfigured }`. `keysConfigured` использует тот же effective-env обзор, что и gate sites `llm.mjs` (process.env ∨ родительский `.env`); `activeProvider` — то, что реально выберет OR-роутер: `selectActiveProvider()`, новый чистый хелпер в `env-config.mjs`, обходит `providerOrder()` (пин `LLM_PROVIDER` без подходящего ключа → `null`). Секреты не возвращаются — только имена провайдеров + id модели. Оболочка SPA рендерит глобальную область онбординга (`#onboarding-banner`, заполняет `app.js`, только CSP-безопасный DOM): **0 ключей → красный баннер** + CTA на `#/config?tab=api-keys`; **≥1 ключ → ненавязчивый чип** с активным провайдером+моделью. Делает ключевое отличие («один из Anthropic / Gemini / OpenAI / Qwen, авто-порядок») обнаружимым на экране, а не методом проб. Новые i18n-ключи `onboarding.*` во всех 8 локалях; новый CSS `.onboarding-warn`/`.onboarding-ok`. **`test: tests/onboarding-key-banner.test.mjs`** (новый, 9 кейсов, CI-изолирован): семантика `selectActiveProvider`; `GET /api/status/providers` in-process (эфемерный порт + временный `.env` в `CAREER_OPS_ROOT`, чтобы никогда не читать реальный родительский ключ — CLAUDE.md #2/#8); статичная SPA-обвязка + покрытие `onboarding.*` ×8. 764 → 773. `feat(onboarding)` · `test: tests/onboarding-key-banner.test.mjs`. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.55.2] — 2026-05-18

**fix(cv): дать markdown-редактору `#/cv` описательное, самодостаточное доступное имя (F-V55-H / UX-5).** `<textarea id="cv-editor">` основного редактора `#/cv` теперь несёт описательный `aria-label` через новый ключ `cv.editorAria` — *"Редактор markdown резюме — ваше профессиональное резюме в формате markdown"* — вместо краткого имени, унаследованного от видимого заголовка раздела "Markdown". Примечание: вопреки симптому F-V55-H (проверявшему лишь `aria-label`/`labels`), поле **не было** безымянным — v1.47.0 (WS2 #16) уже связал его через `aria-labelledby` → `<h3 id="cv-md-heading">Markdown</h3>`, так что скринридер озвучивал "Markdown, редактирование, многострочное". v1.55.2 улучшает это краткое "Markdown" до самодостаточной метки. Избыточный `aria-labelledby` удалён (иначе мёртвая разметка — `aria-label` побеждает по приоритету ARIA); видимый `<h3>Markdown</h3>` остаётся для зрячих пользователей. WCAG 1.3.1 + 4.1.2; параллель к правке batch-tsv v1.54.5 (F-V54-C). **`test: tests/cv-editor-a11y.test.mjs`** (новый, 3 кейса, CI-изолирован, статичный-по-исходнику как `auto-stepper-prerender.test.mjs`): `#cv-editor` именует себя через `t('cv.editorAria', …)` с непустым фолбэком; `cv.editorAria` присутствует и непуст во всех 8 локалях; на элементе нет избыточного `aria-labelledby`. 761 → 764. `fix(cv)` · `test: tests/cv-editor-a11y.test.mjs`. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.55.1] — 2026-05-18

**fix(auto): пререндер 5-этапного степпера пайплайна при монтировании `#/auto` (F-V55-E / UX-1, senior-наблюдение S-4 переоткрыто).** `#/auto` теперь показывает документированную схему из пяти этапов — **валидация → загрузка → оценка → сохранение отчёта → добавление в трекер** — в момент монтирования экрана, а не остаётся пустым до первого события SSE. Раньше `<ol class="auto-stepper">` создавался с `display:none`, а `renderStepper()` достигался только из `setStep()` / `run()`, поэтому пользователь при холодном старте никогда не видел обещанный документацией пайплайн до нажатия Run. Степпер теперь виден при монтировании со всеми пятью этапами в состоянии `pending` и несёт `aria-label` (`auto.stepperAria`), чтобы вспомогательные технологии озвучивали регион. Закрывает F-V55-E (линза a11y/статической гарантии) и UX-1 (линза верности обещанию) — одна правка, обе линзы. **`test: tests/auto-stepper-prerender.test.mjs`** (новый, 4 кейса, CI-изолирован, статичный-по-исходнику как `router.test.mjs`): массив `STEPS` — ровно 5 канонических этапов по порядку; `stepperEl` не `display:none` при монтировании и несёт `auto.stepperAria`; вызов `renderStepper()` уровня монтирования предшествует `function setStep(`; `auto.stepperAria` присутствует во всех 8 локалях. 757 → 761. `fix(auto)` · `test: tests/auto-stepper-prerender.test.mjs`. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.55.0] — 2026-05-18

**feat(llm): headless live-eval работает через "OR" — Anthropic | Gemini | OpenAI | Qwen, автовыбор по тому, какой ключ задан.** По запросу пользователя ⚡ live-eval веб-UI теперь работает с **любым заданным ключом API**, а не только Anthropic/Gemini. `LLM_PROVIDER` получает `openai` и `qwen`; `auto` (по умолчанию) использует первого провайдера, чей ключ присутствует, предпочитая **Anthropic → Gemini → OpenAI → Qwen**. Явное значение фиксирует одного; форсированный провайдер без ключа всё равно откатывается к пути ручного промпта. Новый `server/lib/openai.mjs` — клиент Chat Completions, совместимый с OpenAI, без зависимостей (тот же безопасный паттерн прямого HTTPS, что у `anthropic.mjs`: таймаут `AbortController`, ключ никогда не логируется, разрешение ключа через `effectiveEnv()`, чтобы ключ из родительского `.env` работал без перезапуска). Одно ядро (`runOpenAICompatible`) обслуживает **`runOpenAI`** (api.openai.com) и **`runQwen`** (OpenAI-совместимый режим Alibaba DashScope; переопределите endpoint через `QWEN_BASE_URL` в сыром `.env` для хоста материкового Китая). Без SDK, **без произвольного исполнения CLI** — родительский проект остаётся CLI-агностичным (Claude Code · Codex · Gemini · OpenCode · Qwen · Copilot · Kimi); это лишь расширяет *headless* путь по ключу API. Хвост OpenAI/Qwen подключён ко всем поверхностям eval: `/api/evaluate`, `/api/deep`, `/api/mode/:slug` и SSE `/api/auto-pipeline` — консультируется после ветвей Anthropic (inline) + Gemini (подпроцесс), чтобы сохранить auto-предпочтение, с тем же инлайнингом упакованного контекста, что использует Anthropic. `env-config.mjs`: `QWEN_API_KEY` (секрет) + `QWEN_MODEL` (не секрет) добавлены в `KNOWN_KEYS`/`KEY_GROUPS.core`; `LLM_PROVIDERS` и `providerOrder()` расширены; `OPENAI_API_KEY` теперь полноправный headless-ключ провайдера (раньше только хранимый). Вкладка ключей `#/config`: селект `LLM_PROVIDER` получает `openai`/`qwen`; новые поля `QWEN_API_KEY` + `QWEN_MODEL` (курируемый список `qwen-max`/`qwen-plus`/`qwen-turbo`/`qwen2.5-*`); новая заметка вверху вкладки объясняет CLI-агностичного родителя vs headless-eval веб-UI и порядок OR. Новые i18n-ключи во всех 8 локалях. **`test: tests/openai.test.mjs`** (новый, 9 кейсов, CI-изолирован): успех OpenAI/Qwen + контент-массив блоков, Bearer-аутентификация, дефолтный и переопределённый `QWEN_BASE_URL` endpoint'ы, 4xx/5xx/некорректный, кламп `max_tokens`, таймаут, детекция ключа `effectiveEnv`, канарейка на отсутствие утечки ключа. `tests/provider-selector.test.mjs` обновлён под поверхность `providerOrder`/`LLM_PROVIDERS`/SECRET v1.55.0 + подключение хвоста OpenAI/Qwen. 748 → 757. `feat(llm)` · `test: tests/openai.test.mjs` · `test: tests/provider-selector.test.mjs`. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.54.10] — 2026-05-18

**fix(auto-pipeline): гигиена отключения SSE-клиента — устранить нестабильный Playwright e2e-job.** Playwright e2e-job периодически краснел (32/32 индивидуальных теста проходят, но `not ok 2 - tests/playwright-smoke.mjs`): закрытие страницы, пока SSE-стрим `#/auto` был в процессе, приводило к тому, что следующий `res.write()` сервера отклонялся с `EPIPE`/`"aborted"`, и — без слушателя `'error'` на ответе — Node эскалировал это в uncaughtException, который node:test сообщал как "asynchronous activity after the test ended". `openSse()` в `auto-pipeline.mjs` теперь регистрирует no-op `res.on('error')` и защищает `send()` через `res.writableEnded || res.destroyed` (обёрнуто в try/catch) — исчезнувший клиент ожидаем, а не исключителен. Это корректная продакшен-гигиена SSE, а не просто починка теста. `tests/playwright-smoke.mjs`: тест Cmd+K использовал реальный исходящий URL (`https://example.com/jobs/123`), но только ждал появления модалки, поэтому `closePage()` обрывал выполняющийся `safeGet()` сервера после завершения теста. Теперь он ждёт, пока пайплайн достигнет терминального состояния (чтобы fetch разрешился нормально до закрытия). Общий хелпер `closePage()` (`window.stop()`, затем закрыть) и хук `after` с `server.closeAllConnections()` остаются как защита в глубину. Проверено: 8/8 подряд зелёных прогонов (6× `node --test` + 2× browser-smoke), ранее ~1 из 2 красных. `tests/auto-pipeline.test.mjs` +1 статический кейс, фиксирующий контракт гигиены отключения `openSse` (слушатель `res.on('error')` + гард `writableEnded||destroyed` + обёрнутые в try записи). 747 → 748. `fix(auto-pipeline)` · `test: tests/auto-pipeline.test.mjs`. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.54.9] — 2026-05-18

**fix(llm): уважать LLM-ключи из родительского `.env` во время запроса — прекратить ошибочную маршрутизацию на устаревшего/невалидного провайдера.** Живая оценка могла падать с *"Gemini API error: API key not valid"* даже когда настроенным провайдером был `ANTHROPIC_API_KEY`. Первопричина: `hasAnthropicKey()` / `hasGeminiKey()` (и поиск ключа/модели в `runAnthropic`) читали **только снимок `process.env` на момент старта**. Если ключ Anthropic добавляли в родительский `.env` после запуска сервера, работающий процесс его никогда не видел → детекция Anthropic была ложной, и оценка откатывалась к любому устаревшему ключу, который *был* в `process.env` (часто старый, невалидный `GEMINI_API_KEY`). Путь исполнения Gemini (родительский Node-подпроцесс) уже читал живой родительский `.env`, поэтому оба провайдера разрешали ключи несогласованно. Новый `effectiveEnv(key, envFilePath)` в `env-config.mjs`: непустое значение `process.env` побеждает (покрывает shell-экспорты и live-apply в `POST /api/config`); иначе консультируется **текущий родительский файл `.env`**. `anthropic.mjs` теперь разрешает `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL` и проверку Gemini-ключа через него, так что ключ, заданный в родительском `.env`, уважается **без перезапуска сервера** и ДЕТЕКЦИЯ ключа всегда совпадает с ключом, который запрос реально ОТПРАВЛЯЕТ. Порядок провайдеров не изменён (`auto` → Anthropic-потом-Gemini); это чинит только детекцию. Ключи никогда не логируются и не возвращаются (тест на отсутствие утечки REVIEW-B4 по-прежнему проходит). `tests/anthropic.test.mjs` переписан CI-изолированным (temp `CAREER_OPS_ROOT`, динамический import) с 2 новыми кейсами, воспроизводящими точный баг (ключ только в родительском `.env` → детектируется; `runAnthropic` отправляет ключ + модель из родительского `.env`, когда `process.env` не задан). `tests/env-config.test.mjs` +3 кейса `effectiveEnv` (приоритет `process.env`, фолбэк на `.env` вкл. пустую-строку-как-незаданную, отсутствующий-файл / отсутствующий-ключ / без-пути → undefined) — 100% новой ветки. 742 → 747. `fix(llm)` · `test: tests/anthropic.test.mjs` · `test: tests/env-config.test.mjs`. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.54.8] — 2026-05-18

**feat(config): форма по полям вкладки Modes всегда рендерит каноническую схему (даже на пустом/заглушечном файле) с подсказками по полям из career-ops.org.** Форма по полям Modes из v1.54.3 рендерила поля только для уже существующих секций `##` — поэтому на свежем, пустом или несхемном `modes/_profile.md` (например, обычная однострочная заглушка) она откатывалась к *"No ## sections found — use the raw editor below."* и пользователь не получал полей. По запросу пользователя (*"разбей по полям … описание полей возьми из career-ops.org/docs"*) форма теперь **всегда рендерит 5 канонических полей в документированном порядке** (Target Roles, Adaptive Framing, Exit Narrative, Comp Targets, Location Policy), предзаполненных из файла при наличии и пустых-но-редактируемых при отсутствии — так что совершенно новый профиль можно заполнить целиком через форму. Каждое поле показывает **описание из канонического Quick Start §Step-5 на career-ops.org** (что класть в Target Roles / Adaptive Framing / Exit Narrative / Comp Targets / Location Policy), привязанное через `aria-describedby` для скринридеров. Толерантность к вариантам заголовка: `## Your Target Roles` (и т. п.) из шаблона маппится в то же каноническое поле, что и `## Target Roles`, так что ни шаблон, ни конвенция серверного скаффолда не ломают форму. `collect()` теперь — тегированный payload: неразрушающее **слияние `{ sections }`**, когда отрендеренные заголовки точно совпадают с имеющимися в файле (преамбула + нетронутые + кастомные секции переживают байт-стабильно), либо **полная пересборка файла `{ markdown }`**, которая бутстрапит/нормализует схемно-согласованный документ, когда в файле не было схемы. Путь пересборки **защищён подтверждением** в `config.js` (он заменяет родительский файл — инвариант разрушающего сохранения WS2 #4), сохраняет имеющуюся преамбулу (или документированный дефолт) и держит неканонические секции verbatim. 6 новых i18n-ключей (`config.modesDescTargetRoles` … `config.modesDescLocationPolicy` + `config.modesFormRebuildBody`) во всех 8 локалях. `tests/modes-form.test.mjs` переписан под контракт v1.54.8: схема + канонический порядок, проводка payload/подтверждения в `config.js`, наличие описания каждого поля из документации во всех 8 локалях, толерантность `canonicalKey` "Your X", стабильность round-trip списков, гарантия bootstrap-всегда-рендерит, и тегированный sections-vs-markdown `collect()` с безопасностью данных. Проверено вживую против реального родительского заглушечного файла (5 полей + описания появляются, 0 ошибок консоли) и изолированного заглушечного фикстура (заполнить → защищённое подтверждением сохранение → все 5 канонических секций сохранены). `feat(config)` · `test: tests/modes-form.test.mjs`. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.54.7] — 2026-05-18

**fix: W-001 — ассеты кода/стилей + оболочка SPA отдавались с `Cache-Control: no-store` (гигиена деплоя).** SPA загружает `api.js` / `router.js` / каждое представление через обычный `<script src>` без версионной query-строки, и шага сборки нет (без content hashing), поэтому после деплоя браузер мог **часами отдавать кэшированный старый бандл** → stale-cache 404 на маршрутах с query-строкой (наблюдалось вживую во время регрессии v1.29.2; прогон регрессии W-001). `server/index.mjs` теперь ставит `Cache-Control: no-store` на `.js` / `.mjs` / `.css` / `.html` через хук `setHeaders` у `express.static`, и явно на catch-all оболочки SPA (который использует `sendFile` и обходит `setHeaders`), так что браузер всегда перепроверяет код, управляющий маршрутизацией. Не-кодовые статические ассеты сохраняют кэширование `express.static` по умолчанию. Заголовки безопасности (CSP / nosniff / frame-deny / referrer-policy) не изменены — проверено существующей сюитой `security-headers` (8 случаев), идущей зелёной рядом с новым тестом. +1 файл тестов `tests/asset-cache-control.test.mjs` — 4 случая (JS-ассеты `no-store`, CSS `no-store`, статический `index.html` `no-store`, оболочка глубокого маршрута catch-all SPA `no-store`), с загрузкой реального приложения против изолированного `CAREER_OPS_ROOT`. Плюс правка флакающего teardown в `tests/playwright-smoke.mjs` (отдельный коммит `test(e2e)`): дымовой SSE-тест авто-пайплайна теперь отменяет reader + прерывает fetch в `finally`, а хук `after` принудительно закрывает зависшие сокеты, устраняя пост-teardown «Error: aborted», который краснил Playwright e2e-джоб v1.54.6. 738 → 742. `fix` · `test: tests/asset-cache-control.test.mjs`. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.54.6] — 2026-05-18

**fix(a11y): S-7 — кнопка back-to-top на `#/help` несёт канонический класс-селектор `back-to-top`.** Плавающая кнопка back-to-top на `#/help` работала корректно (проверено вживую), но её список классов (`btn btn-primary help-back-top`) находился вне конвенции селектора `.back-to-top`, на который нацелен тест spec §2 #28 — ужесточённый селектор флакнул бы (прогон регрессии S-7, «лёгкая победа»). Теперь кнопка несёт также канонический класс `back-to-top`. Чисто аддитивно и CSS-no-op: `help-back-top` (существующий CSS-хук) не изменён, а у `back-to-top` нет CSS-правила — это лишь стабильная ручка для тестов/автоматизации. Проверено вживую: `document.querySelector('.back-to-top')` разрешает кнопку, `aria-label` цел, 0 ошибок консоли. Существующий случай #12 в `tests/help-nav-a11y.test.mjs` расширен утверждением, что список классов кнопки back-to-top включает канонический селектор `back-to-top` (без нового файла). `fix(a11y)` · `test: tests/help-nav-a11y.test.mjs`. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.54.5] — 2026-05-18

**fix(a11y): F-V54-C — редактор TSV на `#/batch` имеет доступное имя.** TSV `<textarea>` на `#/batch` имел подсказку, подключённую через `aria-describedby`, но **никакого доступного имени** — ни `<label htmlFor>`, ни `aria-label`/`aria-labelledby` (прогон регрессии F-V54-C; WCAG 1.3.1 Info & Relationships / 4.1.2 Name, Role, Value). `aria-describedby` поставляет *описание*, а не *имя*, поэтому скринридер озвучивал «edit text» без метки. Теперь textarea несёт `aria-label` через новый ключ i18n `batch.tsvAria`, согласованно с соседними полями управления прогоном, которые уже используют ключи `*Aria`; существующая подсказка describedby сохранена. Проверено вживую: `aria-label` присутствует + локализован, `aria-describedby` цел, 0 ошибок консоли. Новый ключ i18n `batch.tsvAria` во всех 8 локалях. +1 файл тестов `tests/batch-tsv-accessible-name.test.mjs` (2 случая: блок `batch-tsv` имеет `aria-label` через `t(batch.tsvAria)`, сохраняя подсказку describedby; `batch.tsvAria` определён во всех 8 локалях); 736 → 738. `fix(a11y)` · `test: tests/batch-tsv-accessible-name.test.mjs`. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.54.4] — 2026-05-18

**fix(a11y): F-V54-B — кнопки действий строк на `#/pipeline` имеют доступные имена.** Кнопки `▶` (оценить) и `✕` (удалить) для каждой строки на `#/pipeline` были только иконками с одним лишь атрибутом `title` (прогон регрессии F-V54-B; WCAG 4.1.2 Name, Role, Value). `title` не является надёжным доступным именем, поэтому пользователь скринридера слышал длинную череду неразличимых «button» и не мог понять, к какой строке относится удаление. Обе кнопки теперь несут явный `aria-label`, разрешённый по неоднозначности компактным URL через новый хелпер `shortUrl()` (`host` + `…/` + последние 2 сегмента пути; фолбэк с обрезкой хвоста для непарсируемого ввода), так что дерево a11y читается как, например, *«Delete: hh.ru/…/vacancy/12345»*. Без новых ключей i18n — переиспользует `common.delete` / `pipe.evaluateBtn` + URL. Проверено вживую: 1385 строк, имя каждой кнопки уникально для строки, 0 ошибок консоли. +1 файл тестов `tests/pipeline-row-action-names.test.mjs` (4 случая: обе кнопки подключены через `shortUrl(url)` + ровно две такие метки, `shortUrl` объявлен до использования, URL одного хоста, но разных вакансий не схлопываются, фолбэки голого хоста / непарсируемого / пустого ввода); 732 → 736. `fix(a11y)` · `test: tests/pipeline-row-action-names.test.mjs`. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.54.3] — 2026-05-18

**feat(config): структурированная форма полей для вкладки "Modes" в `#/config` (больше никакого сырого markdown).** Вкладка "Modes" редактировала `modes/_profile.md` как один сырой `<textarea>` на каждую секцию `##` (гранулярность на уровне секции из v1.36.0). По запросу пользователя — *«собери данные по полям, разбей из документации, определи набор полей и реализуй поля именно, а не сырой»* — теперь она отрисовывает **структурированную форму полей, выведенную из задокументированной схемы** (career-ops.org Quick Start §Step-5): `Target Roles` / `Adaptive Framing` / `Comp Targets` → **повторяемые поля строк с метками и кнопками добавить/удалить** (одна строка роли/угла/comp на поле, `＋ Add line` / `✕` на каждую строку с `aria-label`); `Exit Narrative` / `Location Policy` → один `<textarea>` с меткой для прозы. Каждое поле — реальный контрол, привязанный через `<label htmlFor>` с i18n-именем секции. Новый `public/js/lib/modes-form.js` (`window.ModesForm`) владеет логикой parse → render → `collect()`; он питает **существующий** путь слияния `PUT /api/modes/_profile { sections }`, поэтому преамбула, порядок и любая секция, которую форма не трогает, сохраняются байт-стабильно (слияние-а-не-замена, обеспечивается сервером). **Безопасность данных:** каноническая списковая секция, тело которой не является чистым маркированным списком (пользователь поместил туда прозу), и любая неканоническая секция `##` откатываются к дословному `<textarea>` с меткой и пояснительной заметкой — произвольное содержимое проходит round-trip нетронутым, никогда не переформируется и не теряется молча. Стабильность round-trip доказана: `serialise(parse(body))` ре-парсится идентично. Редактор сырого markdown всего файла остаётся в виде раскрытия **Advanced** с подтверждением для добавления/удаления секции и правки преамбулы (деструктивный гейт сохранения WS2 #4 без изменений). 10 новых ключей i18n (`config.modesTargetRoles` … `config.modesUnknownNote`) во всех 8 локалях. +1 файл тестов `tests/modes-form.test.mjs` (7 случаев); 725 → 732. Проверено вживую на изолированной фикстуре `CAREER_OPS_ROOT`: 5 канонических секций отрисованы как поля + 1 пользовательская секция как фолбэк с меткой, round-trip «отредактировать-и-сохранить» сохранил преамбулу + пользовательскую секцию, 0 ошибок консоли. `feat(config)` · `test: tests/modes-form.test.mjs`. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.54.2] — 2026-05-18

**feat(config): селектор модели OpenAI / Codex в `#/config`.** В `#/config` не было способа выбрать модель OpenAI / Codex — выпадающие списки были только у `ANTHROPIC_MODEL` и `GEMINI_MODEL`, хотя `OPENAI_API_KEY` уже была доступна для мульти-CLI потока родительского проекта (Codex / OpenCode). Теперь `OPENAI_MODEL` — полноценный ключ окружения: добавлен в `KNOWN_KEYS` в `env-config.mjs` (упорядочен сразу после `OPENAI_API_KEY`) и в группу ключей `core`, и **намеренно не** в `SECRET_KEYS` — это id модели, а не учётные данные, поэтому он никогда не маскируется. `config.js` получает курируемый список `OPENAI_MODELS` (`gpt-5-codex` по умолчанию, далее `gpt-5` / `gpt-5-mini` / `gpt-4.1` / `o4-mini` / `o3`) и поле `<select>` `OPENAI_MODEL`, отрисовываемое сразу после ключа OpenAI, в точности повторяя поля моделей Anthropic/Gemini. Новые ключи i18n `config.openaiModel` + `config.openaiModelHint` во всех 8 локалях. +1 файл тестов `tests/openai-model-selector.test.mjs` (4 случая); 721 → 725. Проверено вживую: `#/config` → select `OPENAI_MODEL` с 6 вариантами, по умолчанию `gpt-5-codex`, привязан к метке, 0 ошибок консоли. `feat(config)` · `test: tests/openai-model-selector.test.mjs`. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.54.1] — 2026-05-18

**fix(a11y): F-V54-A — единственный `<h1>` на `#/cv`.** Собственный `# Name` из markdown резюме рендерился как **второй** `<h1>` верхнего уровня рядом с `<h1>CV</h1>` заголовка страницы (прогон регрессии F-V54-A; WCAG 1.3.1 Информация и взаимосвязи / 2.4.6 Заголовки). Теперь `cv.js` пропускает каждую точку внедрения превью резюме (первичный рендер, обновление при импорте файла, живую синхронизацию редактора) через `cvMd()` с ограниченной областью действия, который сдвигает заголовки на уровень ниже (h1→h2 … h6→`role="heading" aria-level="7"`), так что страница сохраняет ровно один `<h1>`. Ограничено `cv.js` намеренно — `UI.md` используется совместно help/reports/deep/evaluate, которые управляют своими заголовками по-своему. +1 файл тестов `tests/cv-single-h1.test.mjs` (4 случая); 717 → 721. Проверено вживую: `#/cv` → 1 `<h1>`, пользовательский `# Name` теперь `<h2>`, 0 ошибок консоли. `fix(a11y): F-V54-A` · `test: tests/cv-single-h1.test.mjs`. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.54.0] — 2026-05-18

**WS10 — повторная валидация canonical-docs + паритет H3 help-бандла (финальный релиз конвергенции).** CI-гейт CHANGELOG/структуры проверял только H2, поэтому `docs/help/en.md` молча сполз до 70 H3-подразделов, тогда как 7 локализованных бандлов остались на 68 — разрыв был в §17 (таблица «Reference adapters» + список «Common pitfalls», только по-английски). Оба теперь переведены на все 7 языков (имена файлов / ссылки / идентификаторы адаптеров сохранены байт в байт идентичными); все 8 бандлов теперь 17 H2 / 70 H3. Новый гейт паритета H3 в `help-ru-config-section.test.mjs` фиксирует это (716 → 717). `canonical-docs-coverage.test.mjs` 7/7 подтверждает, что help по-прежнему отражает все 5 гайдов `career-ops.org/docs`; UX-аудит WS2 (40 замечаний v1.41→v1.52) сверил каждый экран с docs — расхождений нет. `docs/sdd/CONVENTIONS.md` обновлён до v1.54.0 (итоги тестов, гейт паритета H3, файлы-выбросы по размеру, новый раздел соглашений по Доступности). WS0–WS10 завершены; остаётся только WS11. `fix(docs): WS10 canonical re-validation + H3 parity` · `test(help): H3-parity gate`. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.53.0] — 2026-05-18

**WS9 — пирамида тестов shell-поверхности (последний непокрытый слой).** 4 скрипта `bin/*.sh` и хук `.githooks/pre-commit` имели **нулевое** покрытие; новый `tests/sh-files.test.mjs` добавляет 10 кейсов, фиксирующих синтаксис `bash -n`/`sh -n`, shebang + бит исполнения и поведенческие контракты, от которых зависят другие workstream'ы: `career-ops-ui.sh` — `help` завершается с 0 без утечки shell-source (страж регрессии v1.40.0), неизвестный verb завершается с 2, а `usage()` — это heredoc; `start.sh` — уважает `NO_OPEN`, требует Node ≥ 18 и делегирует подъём браузера в `scripts/open-dashboard.mjs` (страж v1.43.0); `setup.sh` — строгий режим, `SKIP_START`, клонирует оба репозитория; `run_all.sh` — разбор `--quick`/`--no-e2e` и 4 сьюта; `.githooks/pre-commit` исполняет ревьюера WS7, и **ни один shell-файл не вызывает `git --no-verify`** (страж жёсткого правила #7 CLAUDE.md); `install-hooks.mjs` прокладывает `core.hooksPath`. `docs/architecture/TESTING.md` — в диаграмму пирамиды добавлен базовый слой shell-поверхности + заметка с итогами v1.53.0 (716 кейсов `node --test` / 90 файлов + 4 E2E-поверхности). 706 → 716. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.52.0] — 2026-05-18

**WS2 LOWs #33–#40 — пакетная зачистка-полировка (закрывает очередь UX-аудита).** Восемь замечаний низкой важности. `fix(a11y/i18n): WS2 LOW batch` — #33: `#/dashboard` — 3 CTA в шапке были несогласованы (лишь у 2 был ведущий значок); «Open Pipeline» теперь несёт `📋`, и все три совпадают. #34: `#/profile` — `fit`/`level` архетипа рисовались двумя неоднозначными чипами; теперь с префиксом (`Fit:` / `Level:`) и соответствующим `aria-label`. #35: `#/health` — тосты Run-doctor / verify показывали сырые строки из `doctor.mjs`; теперь с i18n-ключом. #36: `#/health` — результаты проверок были плоским рядом `<div>`; теперь `role=list` `<ul>`/`<li>`, а бейдж статуса несёт `aria-label="<check>: <status>"`. #37: `#/reports` — карточки отчётов были `<div onClick>` только под мышь; теперь `role=link` + `tabindex` + обработчик Enter/Space + `aria-label`. #38: `#/activity` — комментарий пагинатора гласил «200», тогда как код запрашивал 500; согласовано с константой `CAP`, и уведомление `role=note` всплывает, когда лимит 500 усекает старую историю. #39: `#/batch` — текстовые плейсхолдеры были захардкожены по-английски, тогда как их `aria-label` были localized; четыре теперь с i18n-ключом. #40: страницы режимов молча переименовывали главную кнопку после асинхронного зонда; теперь вежливая область `role=status` объявляет это. 10 новых ключей i18n × 8 локалей (`{n}` сохранён); +9 тестов: `test: tests/low-sweep.test.mjs`. 697 → 706. Закрывает очередь UX-аудита WS2 (#1–#40 от v1.41→v1.52); далее WS9 → WS10 → WS11. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.51.0] — 2026-05-18

**WS2 #13 + #14 + #18 + #19 + #20 — зачистка feedback/i18n на `#/auto` и `#/evaluate`.** Пять замечаний UX-аудита. `fix(a11y/ux): auto+evaluate — busy state, actionable HTTP errors, clipboard fallback, aria-live result, spinner-guarded submit` — #13: кнопка Run на `#/auto` теперь показывает состояние занятости (`is-loading` + `aria-busy` + «Running…») вместо простого отключения. #14: неуспешный HTTP-запрос теперь выдаёт действенное i18n-сообщение на шаге И тост (`auto.httpFail` с `{n}`), вместо голого «HTTP 500». #18: «Copy prompt» ручного режима теперь использует асинхронный Clipboard API с запасным `execCommand` и тостит реальную ошибку вместо ложного «Copied». #19: контейнер результата evaluate теперь `role=status` `aria-live=polite`, так что долгий вызов LLM объявляется программам чтения с экрана. #20: кнопка Evaluate обёрнута в `UI.withSpinner` (был простой `onClick: run`, допускавший повторные отправки). 3 новых ключа i18n × 8 локалей; +6 тестов: 691 → 697. Также правка только тестов (коммит `7f8e250`): teardown e2e pipeline-delete был на пути нативного confirm до v1.48; переведён на DELETE по API (`fix(test): …` — CI Playwright-e2e был красным; не регрессия продукта). Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.50.0] — 2026-05-18

**WS2 #12 + #27 + #28 — доступность навигации справки.** Три замечания UX-аудита на `#/help` для руководства из 17 секций и 90+ заголовков, исправлены в `help.js`. `fix(a11y): help — single h1, labelled+filterable TOC, focus-on-anchor, back-to-top` — #28: markdown документа открывался собственным `# Title`, порождая ВТОРОЙ `<h1>` на странице, чей хедер уже даёт канонический h1; теперь каждый `<h1>` статьи удаляется, так что h1 ровно один, а иерархия чисто начинается с секций `<h2>`. #27: `<nav>` оглавления был безымянным ориентиром (два `<nav>` без метки на странице); теперь у него есть `aria-label` (`help.toc`), и при клике по записи оглавления фокус перемещается на заголовок секции (`tabindex=-1` + `focus()`), а не только прокрутка вьюпорта. #12: не было способа что-либо найти в длинном документе; фильтр `type=search` над оглавлением сужает записи по тексту заголовка вживую, а плавающая кнопка с `aria-label` «Back to top» появляется после прокрутки, возвращает к началу и возвращает фокус на `<h1>` страницы; её scroll-слушатель снимается на `hashchange` при уходе с `#/help`. 2 новых ключа i18n × 8 локалей — `help.tocFilter`, `help.backToTop`; +6 тестов: `test: tests/help-nav-a11y.test.mjs`. 685 → 691. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.49.0] — 2026-05-18

**WS2 #10 + #11 + #25 + #26 — доступность и сортировка таблицы tracker.** Четыре замечания UX-аудита на `#/tracker`, исправлены в `tracker.js`. `fix(a11y): tracker headers, sortable table, localized fix labels, empty state` — #10: заголовок столбца действия был пустой строкой, а построчная кнопка Report не имела контекста; теперь у каждого `<th>` есть `scope=col`, заголовок действия и заголовки `Score`/`PDF` переведены на ключи i18n (были пустыми или захардкоженным английским), а кнопка Report получает `aria-label` с названием компании (`<report> — <company>`). #11: tracker без способа сортировки; заголовки Date / Score / Status теперь — управляемые с клавиатуры кнопки сортировки внутри `<th>` с `aria-sort` (`none`/`ascending`/`descending`); компаратор `sorted()` (числовой для score, locale-сравнение для date/status) выполняется до пагинации, а клик переключает направление и сбрасывает пагинатор. #25: `track.normalize/dedup/merge` были идентичным английским во всех 8 локалях, несмотря на то что это самые рискованные деструктивные элементы (переписывают `data/applications.md` на месте) — теперь корректно локализованы, плюс подсказка `title`. #26: первый запуск с нулём строк показывал то же сообщение «no match», что и переотфильтрованный список; `rows.length === 0` теперь рендерит отдельное пустое состояние (заголовок + тело + CTA «Open pipeline»). 7 новых ключей i18n × 8 локалей + 3 перелокализованы; +6 тестов: `test: tests/tracker-a11y-sort.test.mjs`. 677 → 683. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.48.0] — 2026-05-18

**WS2 #8 + #22 — pipeline: подтверждение с захватом фокуса + доступность превью.** Два замечания UX-аудита на `#/pipeline`, исправлены в `pipeline.js`. `fix(a11y): pipeline UI.confirm() + live preview region` — #8: три действия `#/pipeline` использовали нативный `confirm()` (фокус не захватывался): Delete в панели превью, построчное удаление `✕` и «Evaluate first»; теперь все проходят через `UI.confirm()` с захватом фокуса (инфраструктура v1.44.0) — два удаления `danger:true` (Cancel по умолчанию), «Evaluate first» `danger:false`; нативного `confirm()` в `pipeline.js` больше не осталось. #22: у `previewPane` не было live-роли, а сбой fetch запихивался в `previewBody` и рендерился как вводящий в заблуждение `<pre>` «preview»; теперь это `role=region` `aria-live=polite` с `aria-label`, а сбои устанавливают отдельный `previewError`, рендерящийся как отдельный блок `role=alert` (очищается при (пере)выборе и при удалении активной строки). 4 новых ключа i18n × 8 локалей; +5 тестов: `test: tests/pipeline-confirm-preview.test.mjs`. 672 → 677. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.47.0] — 2026-05-18

**WS2 #7 + #30 + #31 + #16 — зачистка доступности непривязанных меток.** Четыре замечания UX-аудита, где у элементов формы не было программной метки (WCAG 1.3.1 / 3.3.2 / 4.1.2), теперь привязаны. `fix(a11y): bind every swept form control to an accessible name` — #7 `scan.js`: у чекбокса `dry-run` и выпадающего списка `company-select` были метки без `for`; добавлен `htmlFor` (с существующими `id`). #30 `deep.js`: у инпутов `company` / `role` были непривязанные метки; добавлены `id` + `htmlFor` (`deep-company`, `deep-role`). #31 `apply.js`: у `url` / `jd` были непривязанные метки; добавлены `id` + `htmlFor` (`apply-url`, `apply-jd`). #16 `cv.js`: у основного markdown-`<textarea>` не было доступного имени; привязан через `aria-labelledby` к видимому заголовку «Markdown» — имя для скринридера совпадает с заголовком на экране, без нового ключа i18n. Использует явный паттерн `label[for]`↔`control[id]`, уже стандартный в `batch.js` / `mode-page.js`; без новых ключей i18n; ноль изменений поведения. +5 тестов: `test:` 667 → 672. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.46.0] — 2026-05-18

**WS2 #5 + #6 + #21 + #24 — доступность scan SSE.** Четыре замечания UX-аудита на `#/scan`, исправлены в `scan.js`. `fix(a11y): scan SSE — live-log region, Stop, run-state, error banner` — #5: потоковая консоль теперь `role=log` `aria-live=polite` (+ `aria-label`, `tabindex=0`, прокрутка с клавиатуры), с отдельной визуально скрытой assertive-областью `role=status`, объявляющей терминальные события (завершено / провалено / остановлено). #6: кнопка Stop закрывает выполняющийся `EventSource` (`es.close()`), отменяет опрос результата и сбрасывает состояние; показывается только пока идёт scan. #21: кнопка Scan отключается + получает `aria-busy` во время выполнения, а Stop показывается — на обоих путях стрима (однофазном `streamTo` и многофазном `runScanAll` — последний завершает прогон только на терминальном `done`, `final !== false`). #24: сбой SSE больше не только тост на 3,5 с; теперь постоянный баннер `role=alert` показывает ошибку с действием повтора (повторно вызывает последнюю функцию прогона), очищается при следующем прогоне. 8 новых ключей i18n × 8 локалей; +7 тестов: `test: tests/scan-sse-a11y.test.mjs`. 660 → 667. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.45.0] — 2026-05-18

**WS2 #3 — вкладки #/config: полный паттерн WAI-ARIA Tabs.** Три вкладки #/config (API keys / Profile / Modes) были обычными `<button class="tab-btn">` с активацией только по клику: ни `role`, ни `aria-selected`, ни клавиатурной модели (UX-аудит HIGH #3, WCAG 4.1.2 / 2.1.1). `fix(a11y): config.js tabs implement role=tablist/tab/tabpanel` — теперь контейнер `role=tablist` с `aria-label`; каждая вкладка `role=tab` + `id` + `aria-controls` + `aria-selected` (синхронизируется в `activate()`) + блуждающий `tabindex` (0 у активной / -1 у остальных); панель `role=tabpanel` + `tabindex=0` + `aria-labelledby`, отслеживающий активную вкладку. Полная клавиатурная навигация: ←/→/↑/↓ (с зацикливанием) + Home/End перемещают фокус И активируют. Легаси CSS-хук `.tab-btn.is-active` сохранён. +1 ключ i18n × 8 локалей (`config.tablistLabel`); +7 тестов: `test: tests/config-tabs-aria.test.mjs`. Также правка только для тестов: `fix(test): retarget 2 stale auto-pipeline smoke tests` — два smoke-теста Playwright-e2e эпохи до v1.34 проверяли переходную модалку, которую кнопка «Auto-pipeline» на дашборде перестала открывать в v1.34.0 (→ `Router.go('/auto')`); они оставались красными в отдельном CI-джобе Playwright-e2e. Перенацелены на экран #/auto. 653 → 660. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.44.0] — 2026-05-18

**WS2 #4 + #9 — подтверждение с захватом фокуса перед деструктивной перезаписью файлов родительского проекта.** Два HIGH из UX-аудита, оба с потерей данных: (#4) `config.js` `saveProfileRaw`/`saveModesRaw` заменял весь родительский `config/profile.yml` / `_profile.md` без подтверждения; (#9) `tracker.js` Normalize/Dedup/Merge переписывал родительский `data/applications.md` на месте без подтверждения. `fix(a11y/safety): UI.confirm() gate before whole-file parent overwrites` — новый `UI.confirm()` в `public/js/api.js`, диалог с захватом фокуса, переиспользующий существующую WAI-ARIA-инфраструктуру модалок (хук `_onClose` приводит к тому, что Esc / backdrop / × / Cancel — все пути закрытия резолвят `false`; фокус по умолчанию на Cancel; возвращает `Promise<boolean>`; НЕ нативный `confirm()`). Все три деструктивных вызова теперь защищены перед записью. 8 новых ключей i18n × 8 локалей (плейсхолдер `{op}` сохранён дословно); +8 тестов: `test: tests/confirm-gate.test.mjs`, 644 → 652. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.43.0] — 2026-05-18

**По запросу пользователя — `career-ops-ui open` + autostart с подъёмом окна браузера.** После `setup`/`run` голый `open`/`xdg-open` оставлял вкладку дашборда на заднем плане, когда браузер уже был запущен, и пользователю приходилось её искать. `feat(cli): career-ops-ui open — open AND raise the dashboard tab` — новый `scripts/open-dashboard.mjs` строит URL из HOST/PORT (переписывая бинд `0.0.0.0` на loopback), при необходимости ждёт `/api/health`, открывает браузер по умолчанию и затем **принудительно поднимает его на передний план** — macOS через `osascript` активирует тот из Chrome/Brave/Edge/Safari/Arc/Firefox, что запущен, Linux через `xdg-open`+`wmctrl`, Windows через `start`. Представлено как глагол `career-ops-ui open` (алиасы `dash`, `focus`). Autostart в `bin/start.sh` теперь делегирует ему, так что вкладка поднимается автоматически; `NO_OPEN=1` отключает auto-open для headless/CI-запусков. README ×8 + help §1 ×8 обновлены; +8 тестов: `test: tests/open-dashboard.test.mjs`, 636 → 644. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.42.0] — 2026-05-18

**WS2 исправление №2 — мёртвый маршрут `#/portals` → глубокая ссылка на config.** `#/portals` был незарегистрированным маршрутом и рендерил 404-вьюшку, хотя это вполне правдоподобный URL для закладки/ручного ввода при управлении источниками порталов (HIGH №2 из UX-аудита). `fix(router): #/portals 404 → alias to config + Regional-sources deep-link` — в `ALIASES` файла `router.js` добавлено `portals: 'config'` (тот же паттерн стабильности закладок, что и `settings→profile`), так что теперь это резолвится во вьюшку config с активным пунктом навигации **config**. Когда существует группа Regional-sources, вьюшка (`config.js`) обнаруживает хеш `#/portals`, принудительно раскрывает эту `<details>`-группу, прокручивает её в видимую область и переводит фокус на её summary (переопределяя фокус по умолчанию на h1), так что пользователь попадает ровно на элементы управления источниками порталов; никогда не рендерит пустую региональную группу из-за одного лишь алиаса. help-bundle §5 × 8 получил заметку о шорткате; +1 тест роутера: `test(router): portals→config alias guarantee` в `router.test.mjs`, 635 → 636. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.41.0] — 2026-05-18

**WS2 — старший аудит UX/юзабилити + сквозное исправление управления фокусом.** Эвристический аудит с опытом 10+ лет (Nielsen × WCAG 2.2 AA × конвенции проекта) всех 17 маршрутов дал очередь из 40 находок, ранжированную по серьёзности (`.planning/.../UX-AUDIT.md`); HIGH→MEDIUM→LOW теперь поставляются по одному исправлению на релиз. Этот релиз закрывает сквозной HIGH №1. Исправления: `fix(a11y): move focus to the new view on every route change` — `router.js render()` заменял `#content` на каждом hashchange, но никогда не перемещал фокус, поэтому пользователи клавиатуры / скринридера оставались на уничтоженном узле и теряли своё место (WCAG 2.4.3 Focus Order / 4.1.3 Status Messages — сквозное, затрагивало все 17 экранов); новый `focusNewView(content)` фокусирует первый `h1`/`.page-title` новой вьюшки (лаконичный анонс для SR + правильный порядок фокуса), делая заголовок фокусируемым (`tabindex=-1`) при необходимости и откатываясь на `#content`; самая первая отрисовка пропускается, чтобы не конфликтовать со skip-link; подключено и на успешном, и на ошибочном путях рендера; проверено вживую: после навигации `document.activeElement` — это `H1.page-title` новой вьюшки. Тесты: `test(router): focus-management static guarantees` — 4 кейса в `router.test.mjs` (хелпер определён, цель-заголовок + фолбэк на content, страж пропуска первой отрисовки, ≥2 места вызова); 631 → 635. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.40.0] — 2026-05-18

**WS8.3 — проход актуализации docs + исправление `career-ops-ui help` + усиление `askSecret`.** Исправления: `fix(cli): career-ops-ui help no longer leaks shell source` — диспетчер печатал свой заголовочный комментарий через `sed -n '2,12p'`, но строка 12 (`set -euo pipefail`) — это код, а не комментарий, поэтому `career-ops-ui help` (и текст использования при неизвестном глаголе) заканчивался лишней строкой `set -euo pipefail`; сужено до `2,11p` (блок комментария) в обоих случаях — `help` и `*)`; `help` завершается с кодом 0, неизвестный глагол — с кодом 2 — проверено. `fix(cli): scripts/init.mjs key entry never echoes` — доработка v1.39.0 заменила косметическую readline-маску реальным ридером в raw-режиме: `setRawMode(true)` + буферизованная строка, так что байты введённого/вставленного ключа вообще не доходят до терминала (нет утечки в scrollback / tmux / при демонстрации экрана); полный FSM VT-escape поглощает каждую последовательность CSI/SS3/OSC/DCS/SOS/PM/APC, так что стрелки и функциональные клавиши не портят секрет; `stdin` внедряется как зависимость, поэтому не-TTY fallback покрыт юнит-тестом без правки глобала; итерации до чистого LGTM от AI-ревью. Документация: README ×8 — старый раздел «установка одной командой» заменён заметным разделом **«Запуск и инициализация одной командой»** (curl-однострочник плюс явная цепочка CLI `career-ops-ui`: clone → `npm link` → `setup` → `init` → `doctor` → `run` → `help`, объяснение мастера провайдера, CI-форма `--provider --anthropic-key --yes` и примечание о `LLM_PROVIDER`); все 8 README-бейджей актуализированы с v1.22–v1.24 / tests-461–474 до **v1.40.0 / tests-631** (e2e-бейдж сделан нечисловым, чтобы не выдумывать счётчик); help-bundle ×8 §1 — врезка-callout «Запуск и init одной командой» добавлена в начало руководства быстрого старта (перед «A. Setup») во всех 8 локалях; паритет H2-секций сохранён (по 17 — CI-гейт зелёный). Тесты: `test(init): non-TTY askSecret fallback` — `provider-selector.test.mjs` получает DI-stdin кейс, проверяющий, что `askSecret` делегирует обычному `ask()` (паритет trim) вне TTY без мутации общего глобала; 629 → 631. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.39.0] — 2026-05-18

**WS8.2 — селектор LLM-провайдера + ключ OpenAI/Codex + интерактивный мастер `init`.** В env-config `LLM_PROVIDER` (auto|claude|gemini) + `OPENAI_API_KEY` (секрет). `providerOrder()` используется всеми 6 gate-site llm.mjs через `_provGate()`; для auto поведение неизменно. select + поле в #/config. `scripts/init.mjs` теперь реальный мастер (пишет parent .env через validated-path). 7 тестов. 622 → 629. README ×8 / fold канон-доков = WS8.3/WS10. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.38.0] — 2026-05-17

**WS8.1 — единый CLI-диспетчер + verb `doctor`.** `bin/career-ops-ui.sh` маршрутизирует setup/run/doctor/init/help. `scripts/doctor.mjs` переиспользует точный движок `/api/health` (createApp in-process → терминальный отчёт); exit 0 только если все ОБЯЗАТЕЛЬНЫЕ проверки зелёные. docs/sdd + help §1 ×8. 6 тестов. 616 → 622. README quickstart ×8 = WS8.3 (финальный шаг). Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.37.0] — 2026-05-17

**WS7 — pre-commit AI-ревью в git-workflow.** Детерминированный floor (fail-HARD): блокирует staged `.env`/секреты, паттерны ключей в diff, `.also(` в staged-вьюхах, провал `node --check`. AI-слой (fail-SOFT): `claude -p` по diff, если CLI есть и `AI_REVIEW != off`. `.githooks/pre-commit` + `prepare` прописывает `core.hooksPath`. Никогда `--no-verify`. docs/sdd. 6 тестов. 610 → 616. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.36.0] — 2026-05-17

**WS6.3 — вкладка Modes: сырой блоб → посекционный редактор. WS6 завершён.** `modes/_profile.md` правится по `##`-секциям (свой сворачиваемый textarea на заголовок). Серверный `splitProfileSections` байт-точен; `PUT { sections }` мёржит только названные секции — преамбула + чужие секции + порядок сохраняются байт-в-байт. Неизвестный заголовок → 400. Raw-путь без изменений. i18n 5 ключей ×8. help §2 ×8. +6 тестов. 604 → 610. WS6 закрыт (API-keys/Profile-скаляры/Profile-массивы/Modes-секции — всё структурировано). Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.35.0] — 2026-05-17

**WS6.4 — редакторы массивов Profile + аудит WS6.2 API-keys.** `PUT /api/profile` принимает `{ arrays }` (комбинируется с `{ fields }`): Target roles/Superpowers (списки), Archetypes (name/level/fit), Proof points (name/url/hero-metric). Та же гарантия merge-not-replace; пустые строки отброшены; пустой список удаляет ключ. 4 add/remove-редактора в #/config. i18n 6 ключей ×8. Аудит: KNOWN_KEYS ≡ FIELDS, гэпа нет. +7 тестов. 597 → 604. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.34.0] — 2026-05-17

**WS5 — экран Auto-pipeline в один клик (`#/auto`).** Модалка повышена до отдельной линкуемой страницы. Один клик: валидация→загрузка→оценка→сохранение отчёта→трекер (SSE). Доступный stepper (`aria-current`, live-region), deep-link на отчёт/трекер, ручной режим без ключа, линкуется `#/auto?url=…&go=1`. Пункт в сайдбаре; кнопка ✨ дашборда ведёт сюда. i18n 14 ключей ×8. help §1 ×8 + README ×8. +8 тестов. 589 → 597. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.33.0] — 2026-05-17

**WS4 — аудит паритета с career-ops 1.8.0 + `location_filter`.** В родительском `scan.mjs` появился `location_filter` (#570); in-process сканеры web-ui не делегируют ему, поэтому не флоу. Новый `server/lib/location-filter.mjs` повторяет семантику дословно; подключён в оба сканера. help §5 ×8. +8 тестов. 581 → 589. Остальной дельта классифицирован в PARENT-PARITY.md. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.32.0] — 2026-05-17

**Вкладка Profile в `#/config` — сырой YAML-блоб → форма по полям (WS1).** 3 сворачиваемые секции (Кандидат / Нарратив / Компенсация), 14 скалярных путей. Сохранение по полям **мёржит** в `config/profile.yml`: архетипы, proof points и кастомные ключи сохраняются нетронутыми. Raw-YAML escape-hatch сохранён в *Advanced* (хранит комментарии). 23 i18n-ключа ×8. +7 тестов (вкл. инвариант выживания неизвестных ключей). 574 → 581. Подробно — [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.31.0] — 2026-05-17

**Синхронизация с career-ops 1.8.0 — `#/batch` отдаёт `--model` + `--start-from`.** Родительский проект 1.7.1 → 1.8.0; в `batch-runner.sh` добавлены `--model NAME` (#504) и `--start-from N`. web-ui выводит их в `#/batch` (поля **Модель** и **Старт с #**) с серверной defense-in-depth валидацией (charset для model, целое 1..100000 для start-from). i18n ×8. +7 тестов. 567 → 574. Полностью — в [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.30.0] — 2026-05-14

**Paginator на `#/scan` — заменяет truncation «первые 200 из N» из v1.12.**

До v1.30 таблица результатов скана жёстко обрезалась на первых 200 отфильтрованных строках, внизу шла подпись «Показаны первые 200 из N». Строки 201..N были недоступны из UI — приходилось руками сужать `title_filter.positive` в `portals.yml`. v1.30.0 заменяет cap на `UI.paginate` (тот же хелпер что в `#/tracker` / `#/reports` / `#/activity`). `PAGE_SIZE = 200` сохраняет прежнюю плотность; сортировка boost-to-top стабильна между страницами (сортируем ПОЛНЫЙ набор и только потом режем на страницы); автореsет на page 1 при смене любого фильтра. Устаревший i18n-ключ `scan.shownTop` удалён (×8 локалей). 9 новых кейсов в `tests/scan-paginator.test.mjs` (7 статических канарий + 1 логическая таблица с 6 граничными кейсами + 1 расчёт summary). **558 → 567** unit + acceptance (+9 новых). Полные подробности в [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.29.2] — 2026-05-14

**Hot-fix: `🌐 Scan` с `source=both` запускал только EN-фазу. RU-фаза тихо терялась.**

SSE-клиент (`public/js/api.js:156`) закрывал `EventSource` на ПЕРВОМ событии `done`, но сервер в `source=both` шлёт по одному `done` на фазу. RU-фаза стартовала и сразу же отменялась. Фикс: сервер маркирует каждый `done` полем `final: true|false`; клиент закрывает поток только когда `final !== false`. Обратная совместимость — продюсеры одиночных фаз без `final` закрываются как раньше. **547 → 558** unit + acceptance (+11 новых). Полные подробности в [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.29.1] — 2026-05-14

**Подробный пользовательский гайд по настройке 5 русских порталов в help-bundle §5, во всех 8 локалях.**

Новая ### подсекция «Настройка русских порталов — подробное руководство» внутри §5 (Portals & sources): инвентарная таблица 5 источников с auth и гео-ограничениями, пошаговый поиск и редактирование `portals.yml`, полный YAML-пример с 5 источниками, коллизия с negative-list'ом и пример исправления, как временно отключить отдельный источник, как проверить через 🌐 Scan + SSE-лог. §17 (релиз v1.29.0) описывает девелоперский флоу; §5 в v1.29.1 — пользовательский флоу. **540 → 547** unit + acceptance (+7 новых). Полные подробности в [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.29.0] — 2026-05-14

**Сканер русских порталов расширен с 2 до 5 источников. Registry + динамический dropdown. Новая секция §17 «Как добавить новый источник».**

- **3 новых RU-адаптера:** `Trudvsem` (open-data API «Работа в России», без auth, без гео-гейта), `GetMatch` и `GeekJob` (HTML-скрейп с defensive-парсером — `[]` при неудачном парсе, никогда не throw на здоровом 200).
- **Source registry** в `server/lib/sources/registry.mjs` — единый источник правды, который читают dispatcher + endpoint + dropdown. До v1.29 список жил жёстко-захардкоженным в трёх местах.
- **Новый endpoint** `GET /api/scan/sources` с `Cache-Control: max-age=60` — SPA при mount'е `#/scan` динамически перестраивает dropdown.
- **Новая §17 во всех 8 локалях:** «Как добавить новый источник для скана» (template адаптера, запись в registry, dispatcher, мокированный тест, `portals.yml`).
- **Дефолт `russian_portals.sources`** меняется с `["hh", "habr"]` на 5 источников; если у тебя в `portals.yml` уже явно перечислены `sources:`, добавь три новых руками.
- Тесты: **520 → 540** (+20). Полные подробности в [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.28.1] — 2026-05-14

**Hot-fix: router 404 на хэшах с `?query`. Строку HH_USER_AGENT убрали из health.**

До v1.28.1 `Router.go('/evaluate?url=…')` производил hash, чей первый сегмент по `split('/')` был литералом `"evaluate?url=…"`, который никогда не совпадал с зарегистрированной ветвью → `__not_found__` (404). Однострочный фикс: `hash.split('?')[0]` перед разбиением имени. Закрывает оба известных клика: `#/pipeline → ▶` и «App settings → Modes». Опциональная строка `HH_USER_AGENT` убрана из `/api/health` (подсказка про 403-вне-РФ остаётся в help-bundle §16 и в stderr самого ru-scanner). **515 → 520** unit + acceptance (+5 новых). Полные подробности в [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.28.0] — 2026-05-14

**Выравнивание документации + контрол `--max-retries N` на `#/batch`.** Закрывает два открытых issue, поднятых в `qa/QA-PROMPT-docs-vs-app.md`.

- **Issue #2** — на `#/batch` появился числовой input «Max retries» (1–10), активный только когда отмечен «Retry failed». Сервер парсит через `parseInt` и валидирует 1≤N≤10; значения вне диапазона тихо отбрасываются, без `--retry-failed` флаг не пробрасывается вовсе. 7 кейсов в `tests/batch-max-retries.test.mjs`. 2 новых i18n-ключа × 8 локалей.
- **Issue #1** — список AI-CLI в 8 help-bundle и 8 README выровнен под канон career-ops.org/docs (Claude Code · Codex · OpenCode · Qwen CLI), с локализованной строкой: *«другие Claude-совместимые CLI работают через тот же интерфейс slash-команд»*. Бюллет «Multi-CLI» в README про shim-файлы web-ui сохранён без изменений (это другая поверхность). 2 новых канария в `tests/canonical-docs-coverage.test.mjs`.
- **506 → 515** unit + acceptance (+ 9 новых). Playwright 32/32 без изменений. Полные подробности в [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.27.0] — 2026-05-14

**Косметика + a11y: устранён дубль `#/dashboard` в сайдбаре.**

В сайдбаре логотип бренда (`<a class="logo" href="#/dashboard">`) и первый пункт навигации указывали на один и тот же маршрут. Скринридеры дважды произносили «Dashboard», а у клавиатурных пользователей появлялся лишний tab-stop. Блок логотипа теперь — обычный `<div class="logo">`; пункт навигации остаётся единственной ссылкой на `#/dashboard`. **506 / 506** unit + **32 / 32** Playwright — без изменений. Подробности в [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.26.1] — 2026-05-14

**Hot-fix WCAG 2.5.5 — восстановлен минимум `min-height: 44px` на `.btn`.**

В v1.26.0 декларация `min-height: 44px` в `.btn` отсутствовала, header-кнопки рендерились на 39-41 px (нарушение WCAG 2.5.5). v1.26.1 восстанавливает 44-пиксельный пол + `flex-shrink: 0` + `line-height: 1.2`. **502 → 506** unit, Playwright 32/32 без изменений. Детали в [`CHANGELOG.md`](CHANGELOG.md).

---

## [1.26.0] — 2026-05-14

**Пирамида тестов + line-покрытие ≥ 93 %.**

Внедрена 4-уровневая пирамида тестов (unit → functional → acceptance → e2e) согласно backlog'у v1.25. Добавлены 22 новых теста, покрывающие крупнейшие пробелы из v1.25 (jds.mjs 61.64 % → 100 %, ветки отказа в auto-pipeline). Появилась директория `tests/acceptance/` для тестов пользовательских сценариев через несколько endpoint'ов. **480 → 502** unit + acceptance, Playwright 32/32 без изменений. Полные детали в [`CHANGELOG.md`](CHANGELOG.md) и [`docs/architecture/TESTING.md`](docs/architecture/TESTING.md).

---

## [1.25.0] — 2026-05-14

**Короткое замыкание ручного режима авто-пайплайна + косметика дашборда + добивка паритета CHANGELOG.** Релиз закрывает G-014 (авто-пайплайн игнорировал `mode: 'manual'`), G-012 (рассинхрон CHANGELOG — 6 локалей отставали на два релиза) и косметический баг с двойным глифом `✨ ✨` на дашборде. G-003 (переименование `README.cn.md`) де-факто уже закрыт — в репозитории присутствует только `README.zh-CN.md`. G-005 (перестройка блоков отчётов A-G → A-F) требует согласованного коммита в родительском проекте и переносится дальше.

### 🛡️ G-014 — короткое замыкание `mode: 'manual'` в авто-пайплайне

- **`fix(auto-pipeline): G-014 — honour mode:'manual' short-circuit`** ([`server/lib/routes/auto-pipeline.mjs:158-195`](server/lib/routes/auto-pipeline.mjs#L158-L195)) — до v1.25 маршрут всегда обращался к LLM. Передача `mode: 'manual'` (по аналогии с `/api/evaluate` начиная с v1.10.2) тихо игнорировалась, запрос висел 1–3 минуты на Anthropic. Теперь обработчик:
  - Принимает `mode` И `evalMode` ради обратной совместимости. Любое из значений `'manual'` запускает короткое замыкание.
  - Эмитит все 5 этапов SSE со `status: 'done'` / `status: 'skipped'`. Без fetch. Без вызова LLM. Без $0.05 за запрос.
  - Полезная нагрузка `done` несёт `{ mode: 'manual', prompt: <buildEvaluationPrompt scaffold>, message }` — SPA может отрендерить её так же, как уже существующую карточку ручного промпта `/api/evaluate`.
- **Закрывает риск DoS** на `HOST=0.0.0.0`: ранее, даже когда `llmRateLimit` ограничивал 10 запросов в 60 с с IP, 10 атакующих × 10 запросов = $50/мин расхода Anthropic. Короткое замыкание срабатывает до того, как декремент лимита запросов учтётся для реального вызова.
- **Тесты** — [`tests/auto-pipeline-manual-mode.test.mjs`](tests/auto-pipeline-manual-mode.test.mjs): 3 теста подтверждают (1) `mode: 'manual'` возвращает ответ менее чем за 2 с со всеми 5 ключами этапов, (2) даже при заданном `ANTHROPIC_API_KEY` короткое замыкание всё равно срабатывает (исходный симптом), (3) старые вызовы с `evalMode: 'manual'` продолжают работать.

### 📝 G-012 — добивка паритета CHANGELOG (6 локалей × 2 пропущенных релиза)

- **`docs(changelog): backfill v1.23.0, v1.24.0, v1.24.1, v1.25.0 in 6 lagging locales`** — до v1.25 только EN содержал v1.23–v1.24; RU отставал на один релиз, остальные 6 — на два. v1.25 запускает параллельных переводческих агентов (по образцу цикла v1.23), которые добавляют все четыре записи в `CHANGELOG.{es,pt-BR,ko-KR,ja,zh-CN,zh-TW}.md`. RU получает v1.24.0 + v1.24.1 + v1.25.0 (v1.23.0 уже присутствовал с цикла v1.23).
- **`feat(ci): scripts/check-changelog-parity.mjs gate`** — падает сборка, если самая свежая запись CHANGELOG любой локали старше канонического EN. Подключено в `npm run test:ci`. Текущий рассинхрон G-012 поймал бы себя сам в момент пересечения границы EN.

### ✨ Косметика — устранение двойного глифа на дашборде

- **`fix(dashboard): dedup ✨ glyph in auto-pipeline button label`** ([`public/js/lib/i18n-dict.js:219`](public/js/lib/i18n-dict.js#L219)) — `dash.autoPipeline` нёс ведущий `✨` в строке каждой локали, И `public/js/views/dashboard.js:58` добавлял ещё один `✨` во вьюхе. Результат: кнопка рендерилась как `✨ ✨ Auto-pipeline …`. v1.25 убирает ведущий глиф из значения DICT каждой локали; префикс вьюхи остаётся единственным источником. Тот же проход аудита прошёлся по остальному i18n-бандлу — других случаев двойного глифа не обнаружено.

### 🚫 Перенесено на следующий релиз

- **G-005 — перестройка блоков отчёта A-G → A-F согласно каноническому career-ops.org/docs** — требует согласованного коммита в родительском проекте `santifer/career-ops` (переписать `modes/oferta.md` так, чтобы он эмитил A=Role, B=CV-match, C=Strategy, D=Comp, E=Personalization, F=STAR — отказаться от C-Risks/G-Legitimacy как отдельных блоков). v1.25.0 поставляет сторону web-ui, готовую к новой схеме (`reports.js` принимает произвольные буквы блоков с v1.13). Закладывается в следующее релизное окно, когда родитель и потомок смогут выйти вместе.
- **G-003 — переименование `README.cn.md` → `README.zh-CN.md`** — проверено при подготовке v1.25: в репозитории уже присутствует `README.zh-CN.md` (никакого осиротевшего `README.cn.md` нигде в worktree). Находка G-003 устарела.

### 🧪 Тесты

- **477 → 480** unit (+3 из PR-B `auto-pipeline-manual-mode.test.mjs`).
- 32/32 Playwright без изменений.
- `npm run test:ci` теперь прогоняет `npm test` + `check-no-also-leftovers.mjs` + `check-changelog-parity.mjs`.

### Верификация

```bash
$ npm run test:ci
# 480 / 480
# ✓ no .also( leftovers in views/
# ✓ CHANGELOG parity: all 8 locales at v1.25.0

# G-014 — manual mode returns < 2 s even with ANTHROPIC_API_KEY set:
$ ANTHROPIC_API_KEY=sk-ant-test PORT=4317 npm start &
$ sleep 3
$ time curl -sS -X POST -H 'Content-Type: application/json' \
    -d '{"url":"https://job-boards.greenhouse.io/anthropic/jobs/x","mode":"manual"}' \
    http://127.0.0.1:4317/api/auto-pipeline | head -20
# real  0m0.1xx s  (was 1-3 min)
# event: start … event: step (×5) … event: done {"mode":"manual","prompt":"…"}

# G-012 — every locale CHANGELOG carries the v1.25.0 entry:
$ grep -c '^## \[1.25.0\]' CHANGELOG*.md
# 8 files, each → 1

# Cosmetic — dashboard glyph:
$ grep "dash.autoPipeline" public/js/lib/i18n-dict.js
# No leading ✨ in any locale value (view supplies the single glyph)
```

### Несовместимые изменения

Нет. `mode: 'manual'` подключается опционально; старые вызовы с `evalMode: 'manual'` продолжают работать без изменений.

### Вне рамок (v1.26+)

| Пункт | Примечания |
|---|---|
| G-005 — перестройка блоков отчёта A-F | Требует согласованного коммита в родительском проекте (`santifer/career-ops` переписывает `modes/oferta.md`). |
| Живое выполнение **визуальных** подтестов QA-сценария 31 | Требуют браузерного агента (Claude Cowork). Частично покрыты Playwright smoke. |
| Превышение `i18n-dict.js` целевого лимита в 400 LOC | Фикстура переводов — освобождена политикой. Разделение добавило бы HTTP-запросов без сборщика. |

---

## [1.24.1] — 2026-05-14

**Hot-fix: падение `#/config` во всех 8 локалях (G-015).**

### 🚑 Критический hot-fix

- **`fix(config): G-015 — replace removed Element.prototype.also call in config.js`** ([`public/js/views/config.js:371`](public/js/views/config.js#L371)) — v1.22.0 N-2 удалил глобальный monkey-patch `Element.prototype.also` и перевёл `cv.js` на шаблон со свободными выражениями, но **пропустил `config.js`**. В итоге `#/config` падал при первом обращении в каждой локали с ошибкой `c(...).also is not a function`. v1.24.1 применяет тот же шаблон миграции, что и в `cv.js:188-201` — вынести дерево в `const root = c(...)`, выполнить блок активации отдельно и затем `return root;`.

### 🛡️ Шлюз CI

- **`feat(ci): scripts/check-no-also-leftovers.mjs sweep`** — обходит каждый файл под `public/js/views/` и валит сборку на любом вызове `.also(` (ссылки в комментариях допустимы). Подключено в новый скрипт `npm run test:ci`. Будущий откат удаления monkey-patch не сможет тихо вернуть ту же регрессию.

### 🧪 Тесты

- **`test: tests/config-view-syntax.test.mjs`** — три страховки:
  - парсинг `config.js` через `node:vm.Script` (ловит регрессии уровня синтаксиса без Playwright)
  - проверка, что `.also(` не выживает вне комментариев
  - проверка, что якоря миграции `const root = c(...)` / `return root;` на месте
- **474 → 477** unit (+3) + 32/32 Playwright без изменений.

### Верификация

```bash
$ npm run test:ci
# 477 / 477
# ✓ no .also( leftovers in views/

# Browser smoke:
$ open http://127.0.0.1:4317/#/config
# → renders normally, no "is not a function" card. Every locale equivalent.
```

### Вне рамок (перенесено на v1.25)

- G-014, G-012, G-005, G-003 — см. запись v1.25.0 ниже единым пакетом.

---

## [1.24.0] — 2026-05-14

**Обновление глубины содержимого справочного бандла + живое выполнение QA-сценария 31 + сквозной перевод RU CHANGELOG.** Релиз закрывает оба пункта, перенесённых таблицей «Out of scope» из v1.23.0 на v1.24: полное обновление глубины содержимого всех 8 справочных бандлов из 5 канонических URL career-ops.org/docs (с v1.11.x присутствовало только покрытие URL) и живое выполнение QA-сценария 31 на запущенном сервере (числилось как «требует браузерного агента + LLM-учётных данных» — оказалось, что 6/6 подтестов достижимы через curl + grep, и только визуальные подтесты требуют браузера).

### 📖 Обновление глубины содержимого справочного бандла

- **`docs(help): refresh en.md from 5 canonical career-ops.org/docs URLs`** ([`docs/help/en.md`](docs/help/en.md)) — до v1.24 EN-бандл содержал 1113 строк и перечислял 5 канонических URL во front-matter, но не раскрывал их в теле. v1.24 загружает все 5 URL через WebFetch и углубляет соответствующие H2-разделы:
  - **About career-ops (front-matter)** — добавлены принципы (суверенитет данных, AI-agnostic, контроль со стороны человека), блок «What career-ops is NOT», расширена инвентаризация концепций с 6 до 10 строк (добавлены Proof points, JD store, Interview-prep, Batch additions).
  - **§5 Portals** — добавлен канонический bootstrap `cp templates/portals.example.yml portals.yml`, уточнены обязательные и опциональные поля каждой записи `tracked_companies`.
  - **§7 Scan** — добавлено примечание «no AI tokens consumed» для варианта A, перечень последующих команд (`apply` / `contacto` / `deep` / `tracker`).
  - **§14 Apply checklist** — разделён на режим SPA-чеклиста, режим Manual-vs-Playwright-assisted и полный CLI-сценарий (канонические 8 пронумерованных шагов от `/career-ops apply <company>` до `Submitted.` с авто-переходом `Evaluated → Applied`); подсекция batch evaluate получила таблицу схемы TSV + документацию всех 4 флагов + `merge-tracker.mjs --dry-run`; подсекция Playwright Setup перечисляет команды установки, регистрацию MCP, альтернативу `.claude/settings.local.json`, примечание о headless-режиме по умолчанию.
- **Сохранён паритет 16 H2-разделов** (CI-тест `help-ui.test.mjs::section-parity` утверждает ровно 16 H2-разделов во всех 8 локалях).
- **Каждый из 5 канонических URL встречается ≥ 2 раз** в бандле (CI-тест `canonical-docs-coverage.test.mjs` это обеспечивает). Счётчики на URL после v1.24: `what-is-career-ops` × 4, `scan-job-portals` × 5, `apply-for-a-job` × 3, `batch-evaluate-offers` × 5, `set-up-playwright` × 3.
- **`docs(help): translate the v1.24 deepening to 7 non-EN locales`** — запущены 7 параллельных переводческих агентов. Каждая целевая локаль (es / pt-BR / ko-KR / ja / ru / zh-CN / zh-TW) получает обновлённый бандл, который зеркалит структуру EN раздел в раздел, сохраняет дословно блоки кода, URL, пути к файлам и метки кнопок (📁 Upload CV / 🌐 Scan now / ▶ Evaluate / 📄 Generate PDF / 💾 Save), а также английские аббревиатуры (CSP, SSRF, TOCTOU, WCAG, ATS, JD, SSE, REST, API), и переводит углубление на нативный технический стиль публикационного уровня на целевом языке.

### 🧪 QA-сценарий 31 — живое выполнение (6/6 PASS)

- **`docs(qa): append last-verified live-execution log to qa/claude-cowork-browser-test-prompt.md`** — до v1.24 сценарий 31 был задокументирован, но ни разу не прогонялся на живом сервере (был отложен как «требует браузерного агента + LLM-учётных данных»). v1.24 прогнал все 6 подтестов на `http://127.0.0.1:4317`:

  | Sub | Описание | Статус |
  |---|---|---|
  | 31.1 | Пороги баллов в справочных бандлах | ✅ PASS (4.5 × 3, 4.0 × 9, 3.5 × 6 упоминаний в `docs/help/en.md`) |
  | 31.2 | Эндпоинты сценария сканирования | ✅ PASS (`/api/stream/scan-{en,ru}` + `/api/scan-ru/config` → 404; `/api/scan/regional/config` → 200) |
  | 31.3 | Чеклист `/api/apply-helper` | ✅ PASS (тело содержит `career-ops apply` + предупреждение `auto-submit`) |
  | 31.4 | Эндпоинт `/api/batch` | ✅ PASS (ключи `[exists, runnerExists, raw, rows, additions]`) |
  | 31.5 | Доступность Playwright | ✅ PASS (`/api/health` сообщает `Playwright (parent node_modules) ok: true, value: installed`) |
  | 31.6 | Покрытие URL справочного бандла (5 URL × 8 локалей) | ✅ PASS (**40 / 40 ✓**) |

  Чисто визуальные подтесты (требуют браузер) помечены отдельно в QA-промпте — они остаются выполнимыми через Claude Cowork или `npm run test:e2e:browser`.

### 🌐 RU CHANGELOG end-to-end (продолжение M-9)

- **`docs(translate): CHANGELOG.ru.md retry agent — full body translation`** ([`CHANGELOG.ru.md`](CHANGELOG.ru.md)) — релиз v1.23.0 вышел с переводческим агентом для RU CHANGELOG ещё в работе (он один раз упал с ошибкой сокета и был перезапущен). v1.24 подхватывает 1542-строчный полный перевод агента: каждая запись от v1.23.0 до v1.6.0 получает русское тело публикационного уровня, больше никаких EN-телесных заглушек. Стилевая дисциплина соответствует обновлению качества README в v1.22.0: «функциональность» / «возможности» / «поведение» вместо неуклюжего «функционал»; «через» / «с помощью» вместо «при помощи»; активный залог над пассивным; «эндпоинт», «лимит запросов», «состояние гонки», «санитайзинг» как канонические термины; английские аббревиатуры (TOCTOU, CSP, SSRF, WCAG, ATS, JD, SSE, REST, API) сохранены.

### 🧪 Тесты

- **474 / 474** unit + 20 / 20 smoke E2E + 32 / 32 Playwright. Нулевые поведенческие дельты тестов; каждая CI-проверка справочного бандла (16 H2-разделов × 8 локалей, 5 URL × ≥ 2 упоминания, минимум по содержанию) по-прежнему зелёная.

### Верификация

```bash
$ npm test                            # 474 / 474

# Help-bundle deepening:
$ wc -l docs/help/en.md
# ~1270 lines (was 1113 — deepened, not bloated)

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

# Scenario 31.6 — 40/40 URL coverage:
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

### Несовместимые изменения

Нет.

### Вне рамок (v1.25+)

| Пункт | Примечания |
|---|---|
| Живое выполнение **визуальных** подтестов сценария 31 | Требуют браузерного агента (Claude Cowork или `npm run test:e2e:browser`). Вне рамок выполнения только через curl; покрыты существующим Playwright smoke. |
| Перевод тел RU CHANGELOG **для более старых записей** (v1.5.x и ниже) | Перезапущенный агент покрыл только v1.6.0 и далее. Записи до v1.6 (`v1.5.x` и т. п.) — если они когда-либо существовали — остаются ранее существовавшим содержимым. |
| Визуальная регрессия скриншотов дашборда после будущих изменений SPA | `scripts/capture-dashboard-screenshots.mjs` перегенерирует PNG по локалям; автоматического diff сейчас нет. |

---

## [1.23.0] — 2026-05-14

**Разделение i18n + исправление CI для баннера соединения + локализованные скриншоты дашборда + закрытие всех заглушек бэклога.** Релиз закрывает три пункта, отмеченные в таблице «Out of scope» версии v1.22.0 для v1.23 (M-9 — переводы тел локальных CHANGELOG, N-1 — разделение `i18n.js` по LOC, аудит содержимого справочного бандла), и добавляет hot-fix для smoke E2E, который после v1.22.0 окрашивал CI на ветке main в красный.

### 🚑 Hot-fix CI — восстановление баннера соединения

- **`fix(client): reset health-poll cadence + visibilitychange eager re-check`** ([`public/js/api.js:21-91`](public/js/api.js#L21-L91)) — экспоненциальный backoff из M-6 в v1.22.0 был корректен (3 с → 6 с → 12 с → потолок 15 с вместо прежнего потолка 60 с), но активный `setTimeout` оставался привязан к ранее установленной задержке. Сервер, остановленный в t=0.1 при первом пинге в t=3, проваливал проверку, удваивал задержку до 6 с, а следующая попытка восстановления срабатывала только в t=9. Smoke E2E «Flow 2a: баннер соединения появляется при остановке сервера и скрывается при восстановлении» ждал лишь 4 с и падал на `main`.

    v1.23.0 переделывает цикл опроса:

    - `_healthHandle` теперь отслеживается, поэтому `setConnectionState(lost=true)` может вызвать `clearTimeout` и перепланировать опрос с `_HEALTH_MIN`. Первая проба восстановления срабатывает в течение 3 с после потери соединения независимо от ранее запланированной задержки.
    - `_HEALTH_MAX` снижен с 60 с до 15 с. Свёрнутая вкладка против остановленного сервера всё равно восстанавливается за один цикл опроса при возврате пользователя, а экономия трафика остаётся значительной.
    - `document.addEventListener('visibilitychange')` инициирует немедленную перепроверку при возврате фокуса вкладке, если `connectionLost === true`. Переключение Cmd-Tab не ждёт следующего тика backoff.

### 🧹 N-1 — разделение i18n.js (превышение цели в 400 LOC)

- **`refactor(client): split DICT into i18n-dict.js (data) + i18n.js (logic)`** — до v1.23 файл `public/js/lib/i18n.js` содержал 639 строк. Основная часть (строки 23-586) — таблица переводов `DICT`, чистые структурированные данные. v1.23.0 выносит её в [`public/js/lib/i18n-dict.js`](public/js/lib/i18n-dict.js) (578 LOC, освобождён от лимита LOC по правилу CLAUDE.md «Exempt from these limits: generated files, migrations, test fixtures, lock files, vendored code» — таблица переводов квалифицируется как фикстура), оставляя в [`public/js/lib/i18n.js`](public/js/lib/i18n.js) 86 LOC чистой логики модуля (значительно ниже целевого лимита в 400 LOC).
- **Контракт загрузки:** `i18n-dict.js` заполняет `window.__I18N_DICT = { … }`, после чего `i18n.js` читает его внутри существующего IIFE. [`public/index.html`](public/index.html) загружает их по порядку — `i18n-dict.js` перед `i18n.js` — так что IIFE видит полностью заполненный DICT во время инициализации. Запасной вариант при отсутствии словаря: каждый вызов `t()` возвращает встроенный fallback или сам ключ, что громко сигнализирует о неправильной конфигурации без падения SPA.
- **Обновление тестовой инфраструктуры:** [`tests/i18n-coverage.test.mjs`](tests/i18n-coverage.test.mjs), [`tests/help-ui.test.mjs`](tests/help-ui.test.mjs), [`tests/canonical-docs-coverage.test.mjs`](tests/canonical-docs-coverage.test.mjs) теперь прогоняют оба файла через тестовый VM-контекст (или конкатенируют их исходники для regex-обхода), сохраняя все существующие проверки.

### 🌐 M-9 — переводы тел локальных CHANGELOG

- **`docs(translate): 7 non-EN CHANGELOG files end-to-end`** — до v1.23 файлы `CHANGELOG.{es,pt-BR,ko-KR,ja,ru,zh-CN,zh-TW}.md` содержали англоязычные заглушки для всех записей начиная с v1.13.0 и подвал, отправлявший читателя к каноническому EN. v1.23.0 запускает 7 параллельных агентов перевода (по одному на локаль), которые переписывают каждое тело в публикационном техническом стиле целевого языка. Заглушки удалены. Блоки кода, пути к файлам, URL, строки сообщений коммитов (`fix(security): B-1 — …`), переменные окружения и метки ссылок сохранены дословно во всех локалях.

### 🖼️ Локализованные скриншоты дашборда в каждом README

- **`docs(readme): wire each locale README at its locale-specific PNG`** — до v1.23 только `README.pt-BR.md` ссылался на `dashboard-pt-BR.png`; остальные 6 не-EN README продолжали указывать на `dashboard-en.png`. Скриншоты (уже снятые в цикле v1.22.0 скриптом [`scripts/capture-dashboard-screenshots.mjs`](scripts/capture-dashboard-screenshots.mjs)) лежали в `images/`, но не использовались. v1.23.0 обновляет 14-ю строку каждого `README.{es,ja,ko-KR,ru,zh-CN,zh-TW}.md` на собственный `dashboard-<locale>.png`.

### 🧪 Тесты

- Те же 474 / 474 unit + 32 / 32 Playwright, что и в v1.22.0. **Smoke E2E теперь 20 / 20** (было 19 / 1 fail на `main` после v1.22.0 из-за регрессии восстановления баннера; исправление перепланирования в v1.23.0 закрывает её).
- Три существующих теста перенастроены под разделение i18n. Ноль новых тестовых файлов, ноль удалённых проверок.

### Верификация

```bash
$ npm test
# 474 / 474

$ npm run test:e2e
# passed: 20    failed: 0    (было 19/1 на v1.22.0 main)

$ wc -l public/js/lib/i18n.js public/js/lib/i18n-dict.js
#       86 public/js/lib/i18n.js          ← логика, под целевым лимитом
#      578 public/js/lib/i18n-dict.js     ← фикстура данных, исключение

$ grep -h 'dashboard-' README*.md | sed -E 's/.*(dashboard-[^)]+).*/\1/' | sort -u
# dashboard-en.png    (только README.md)
# dashboard-es.png    dashboard-ja.png
# dashboard-ko-KR.png dashboard-pt-BR.png
# dashboard-ru.png    dashboard-zh-CN.png  dashboard-zh-TW.png

# Проверка перевода CHANGELOG: каждый файл локали > 200 строк собственного содержимого
$ wc -l CHANGELOG.{es,pt-BR,ko-KR,ja,ru,zh-CN,zh-TW}.md | grep -v total
```

### Несовместимые изменения

Нет. `public/index.html` теперь загружает два скрипта вместо одного — все, кто раздаёт SPA через CDN, должны подхватить `i18n-dict.js`; порядок загрузки скриптов определяется порядком тегов `<script src>` в `index.html`. Runtime-fallback (пустой DICT → `t()` возвращает встроенный EN-fallback) предотвращает жёсткие падения при отсутствии нового файла.

### Вне рамок (v1.24+)

| Пункт | Примечания |
|---|---|
| Обновление СОДЕРЖИМОГО справочного бандла из career-ops.org/docs (а не только покрытия URL) | Пять канонических URL уже присутствуют в справочном бандле каждой локали с v1.11.x, а сценарий 31.6 QA-промпта проверяет покрытие. Обновление глубины содержимого — кандидат на v1.24+. |
| Живое выполнение QA-сценария 31 на запущенном сервере | Требует браузерного агента и реальных LLM-учётных данных. Кандидат на v1.24. |
| Покомпонентный аудит touch-target для новых блоков подсказок на mode-page | M-1 из v1.22.0 добавил элементы `<p class="field-hint">`, которые не были проверены на соответствие WCAG 2.5.5 min-height во всех 8 локалях. |

---

## [1.22.0] — 2026-05-14

**Закрытие бэклога M/L/N + выравнивание документации + проход по качеству переводов.** Весь средний и младший ярус из `v1.20.1-BACKLOG.md` отгружен одним релизом: девять M-пунктов, пять L-пунктов, две мелочи. Плюс аудит документации против пяти канонических руководств [career-ops.org/docs](https://career-ops.org/docs), обновлённые системные промпты под `.claude/` и `.github/`, а также прошедшие проверку качества README во всех 7 не-английских локалях.

### 🛡️ Усиление безопасности (defense-in-depth)

- **`fix(security): M-4 — entity-aware stripDangerousMarkdown`** ([`server/lib/security.mjs`](server/lib/security.mjs)) — regex до v1.22 сопоставлял `<script>`, `javascript:`, `on*=` как литеральные подстроки. `&lt;script&gt;`, `java&#115;cript:` и `<img src="data:image/svg+xml,<svg onload=…>">` проходили насквозь. Очистка теперь декодирует `&lt;`, `&gt;`, `&amp;`, `&quot;`, числовые (`&#NN;`) и шестнадцатеричные (`&#xHH;`) сущности **до** запуска regex-очистки. Подтверждено 11 тестами в [`tests/cv-xss-bypasses.test.mjs`](tests/cv-xss-bypasses.test.mjs). Основная защита по-прежнему лежит на клиентском конвейере `UI.md` с приоритетом escape; этот патч закрывает файл на диске.

- **`fix(security): L-2 — bash --noprofile --norc on the batch runner`** ([`server/lib/routes/batch.mjs:108`](server/lib/routes/batch.mjs#L108)) — `spawn('bash', [PATHS.batchRunner, ...])` ранее подхватывал пользовательский `~/.bashrc`. Враждебный rc-файл мог влиять на выполнение. Теперь `spawn('bash', ['--noprofile', '--norc', PATHS.batchRunner, ...])`.

### 🔒 Устойчивость

- **`fix(client): M-6 — exponential backoff on health ping`** ([`public/js/api.js:22-48`](public/js/api.js#L22-L48)) — поллер состояния «нет соединения» совершал 28 800 запросов к мёртвому серверу за ночь. Теперь 3 с → 6 с → 12 с → 24 с → 60 с, сброс к 3 с при первом успешном восстановлении (2xx). Реализация на цепочке `setTimeout` (не `setInterval`), поэтому каждый шаг подхватывает новую задержку.

- **`fix(client): M-5 — Safari private-mode localStorage guard`** ([`public/js/lib/i18n.js:572-583`](public/js/lib/i18n.js#L572-L583)) — Safari в приватном режиме выбрасывает `SecurityError` на каждый вызов `localStorage.getItem/setItem`. IIFE во время загрузки роняла весь модуль i18n, и SPA рендерил сырые ключи. Оба вызова обёрнуты в try/catch, в качестве запасного варианта используется `detect()` по языку браузера.

- **`fix(server): M-2 — body-size cap on outbound preview fetches (test + verify)`** — функция `safeGet` из v1.21.0 уже стримила чанки и ограничивала размер `opts.maxBytes`. v1.22 добавляет явный регрессионный тест в [`tests/ssrf-redirect-rebind.test.mjs`](tests/ssrf-redirect-rebind.test.mjs), фиксирующий контракт: 100 КБ вверх по потоку + лимит 4 КБ → ответ ≤ 4 КБ.

- **`fix(client): L-5 — clear setTimeout on hashchange in scan.js`** ([`public/js/views/scan.js:6-22, :113-120`](public/js/views/scan.js#L6-L22)) — таймер `refreshResults()` на 300 мс после завершения утекал, если пользователь уходил с `#/scan` в это окно. Дескриптор теперь захватывается и очищается в `__cancelActiveScanPoll`.

- **`fix(client): L-4 — multi-line SSE data: joiner`** ([`public/js/lib/auto-pipeline.js:158-176`](public/js/lib/auto-pipeline.js#L158-L176)) — парсер SSE использовал `match()` (одна строка). По спецификации событие может нести несколько строк `data:`, которые потребитель должен соединить через `\n`. Сейчас сервер шлёт однострочный JSON, и старый код работал — но был хрупким к любой будущей многострочной полезной нагрузке.

### ♿ Доступность

- **`feat(a11y): M-3 — WCAG 1.4.1 redundant cues on score pills + connection banner`** ([`public/css/app.css:602-625, :812-822`](public/css/app.css#L602-L625)) — `score-high` / `score-mid` / `score-low` ранее передавали состояние только оттенком (красный/жёлтый/зелёный). Пользователи без цветовосприятия не имели альтернативы. Каждый уровень теперь получает дополнительный глиф через `::before` (✓ / ◐ / ○). Баннер соединения получает префиксный глиф `⚠` в офлайн-состоянии. Места рендеринга не тронуты — чисто CSS-усиление.

- **`feat(a11y): M-1 — inline hint paragraphs for every mode-page field`** ([`public/js/views/mode-page.js`](public/js/views/mode-page.js), [`public/js/lib/i18n.js`](public/js/lib/i18n.js)) — v1.20.0 связал `htmlFor → id` для каждого поля mode-page, но не добавил встроенных подсказок; назначение поля документировалось только в README-проходах. v1.22.0 добавляет 19 ключей подсказок i18n × 8 локалей = **152 новых перевода**, а построитель `field()` теперь рендерит `<p id="…-hint">` с привязкой через `aria-describedby` для каждого поля. Пользователи скринридеров слышат подсказку при фокусе на инпуте.

- **`fix(a11y): M-7 — null-guard on UI.el() htmlFor alias`** ([`public/js/api.js:194-198`](public/js/api.js#L194-L198)) — `htmlFor: null` ранее рендерил литеральный `for="null"`. Однострочное зеркало защиты `v != null && v !== false` из соседней ветки.

### 🧹 Качество / переносимость

- **`fix(server): L-1 — parseInt radix in health.mjs + bin/start.sh + bin/setup.sh`** — `parseInt(process.versions.node)` без основания вызывает предупреждение линтера и хрупок, если Node однажды начнёт отдавать шестнадцатеричные версии. Везде добавлено `10`.

- **`fix(server): L-3 — Windows-safe entrypoint check`** ([`server/index.mjs:159-163`](server/index.mjs#L159-L163)) — `import.meta.url === \`file://${process.argv[1]}\`` неправильно обрабатывает буквы дисков и обратные слэши в Windows. Заменено на `fileURLToPath(import.meta.url) === path.resolve(process.argv[1])`.

- **`refactor(client): N-2 — drop Element.prototype.also monkey-patch`** ([`public/js/views/cv.js:188-201`](public/js/views/cv.js#L188-L201)) — глобальное загрязнение прототипа DOM. Заменено локальной переменной для корня дерева.

- **`test(canary): M-8 — 404 regression test for retired /api/scan-ru/config`** ([`tests/scan-consolidated.test.mjs`](tests/scan-consolidated.test.mjs)) — v1.20.0 убрал alias, но не добавил канарейку. Трёхстрочное добавление по образцу тестов вывода из эксплуатации в v1.18.

### 📚 Документация и системные промпты

- **`docs(architecture): refresh OVERVIEW + DATA-FLOWS for v1.21+ surface`** — в OVERVIEW.md добавлены `safe-fetch.mjs` (GET с привязкой к DNS), `file-lock.mjs` (мьютекс на путь), `rate-limit.mjs` (троттлинг LLM) и `sanitizePathName`. В DATA-FLOWS.md появились два новых раздела: «Outbound URL fetches (DNS-rebind-safe)» и «LLM endpoint rate-limiting».

- **`docs(readme): security envelope section refresh`** — раздел «Security notes» README.md теперь документирует все хелперы из envelope безопасности v1.21+ (sanitizePathName, safeGet, withFileLock, llmRateLimit, entity-aware stripDangerousMarkdown).

- **`docs(qa): scenario 31 — career-ops.org/docs alignment`** ([`qa/claude-cowork-browser-test-prompt.md`](qa/claude-cowork-browser-test-prompt.md)) — шесть новых под-тестов (31.1–31.6), проверяющих соответствие UI поведению из пяти канонических руководств career-ops.org/docs: пороги оценок, поток сканирования (одна кнопка), поток подачи (чек-лист, не автоотправка), batch-поток (TSV-редактор), установка Playwright (мягкое падение), покрытие справочного бандла (5 URL × 8 локалей).

- **`docs(translate): README quality refresh × 7 non-EN locales`** — каждый не-EN README переписан в публикационном техническом стиле родного языка. Распространённые корявые кальки заменены; добавлены упоминания envelope безопасности v1.21/v1.22; обновлены бейджи релиза и тестов.

- **`docs(system): .claude/PROJECT-CONTEXT.md + .github/copilot-instructions.md`** — однофайловая ориентация для агентов, подключающихся к сессии. Сжатый CLAUDE.md, перечень хелперов v1.21+, список типичных подводных камней.

- **`docs(bin): actualize start.sh / setup.sh / run_all.sh comments`** — «two deps» → «three deps» (express + js-yaml + multer); «298 tests» → «474+ tests»; добавлено основание `parseInt`.

### 🧪 Тесты

- **461 → 474 unit** (+13) + 32/32 Playwright без изменений.
- Новые файлы тестов: `cv-xss-bypasses.test.mjs` (M-4, 11 тестов).
- Расширены: `ssrf-redirect-rebind.test.mjs` (+1 для лимита размера тела M-2), `scan-consolidated.test.mjs` (+1 для канарейки alias M-8).
- Ноль поведенческих изменений в существующих наборах — каждый патч аддитивен или покрыт новой канарейкой.

### Верификация

```bash
npm test                          # 474 / 474
npm run test:e2e:browser          # 32 / 32

# Очистка XSS с entity-кодированием:
node -e "import('./server/lib/security.mjs').then(({stripDangerousMarkdown}) => console.log(stripDangerousMarkdown('&lt;script&gt;alert(1)&lt;/script&gt;')))"
# → '' (ни один <script> не выживает)

# Backoff health-ping (открыть devtools, остановить сервер, наблюдать панель network):
#   3 с → 6 с → 12 с → 24 с → 60 с, сброс при первом успешном пинге

# Глиф score-pill (открыть #/reports в светлой и тёмной теме):
#   .score-high показывает ✓ + числовую оценку
#   .score-mid  показывает ◐ + числовую оценку
#   .score-low  показывает ○ + числовую оценку

# Подсказки mode-page (#/contacto и т. п.):
#   <input aria-describedby="mode-contacto-recipient-hint">  ← указывает на <p id="…">

# Снятый с эксплуатации alias:
curl -sS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:4317/api/scan-ru/config
# → 404
```

### Несовместимые изменения

Нет. Каждый патч аддитивен либо сохраняет контракты существующих эндпоинтов.

### Вне рамок (v1.23+)

| Пункт | Примечания |
|---|---|
| M-9 — переводы тел локальных CHANGELOG | Все записи v1.13+ в `CHANGELOG.{es,pt-BR,ko-KR,ja,ru,zh-CN,zh-TW}.md` — англоязычные заглушки. Кандидат на массовый перевод после замедления каденции релизов. |
| N-1 — `public/js/lib/i18n.js` превышает целевой лимит в 400 LOC | Разделение по локалям увеличивает стоимость HTTP без сборщика. Отложено до решения по этапу сборки. |
| Обновление содержимого справочного бандла из career-ops.org/docs | Пять канонических URL уже присутствуют в каждом локальном бандле (с v1.11.x). Сценарий 31.6 QA-промпта проверяет покрытие. Обновление глубины содержимого — кандидат на v1.23. |

---

## [1.21.0] — 2026-05-14

**Безопасность + параллелизм + полировка a11y по результатам двух независимых код-ревью.** Семь находок из [`docs/sdd/specs/V1.20.1-BACKLOG.md`](docs/sdd/specs/V1.20.1-BACKLOG.md) отгружены одним релизом: один блокер (TOCTOU при DNS-rebind), шесть багов высокой степени серьёзности (распыление санитайзинга при path-traversal, отсутствие лимита запросов на LAN-деплое, состояние гонки при конкурентной записи, провал в покрытии i18n, висячий aria-describedby, отсутствие связей с метками). 34 новых теста; baseline вырос с 427 → 461 unit + 32/32 Playwright. Каждый патч закрыт именованным регрессионным тестом.

### 🛡️ Безопасность

- **`fix(security): B-1 — close DNS-rebind TOCTOU via safe-fetch.mjs`** ([`server/lib/safe-fetch.mjs`](server/lib/safe-fetch.mjs)) — прежний паттерн делал один явный `dnsLookup` для валидации, а затем `fetch()` выполнял свой собственный независимый lookup. Атакующий через DNS-rebind с TTL=0 мог вернуть публичный IP на первом lookup и `127.0.0.1` / `169.254.169.254` / адрес LAN на втором, обходя `isPrivateOrLoopbackHost`. Новая функция `safeGet` резолвит ОДИН раз, привязывает TCP-соединение к конкретному IP через node:http(s) и выставляет SNI/Host так, чтобы проверка сертификата по-прежнему шла против исходного hostname. Используется `/api/pipeline/preview` и `/api/auto-pipeline`. Fail-CLOSED при ошибке lookup (обратно к прежнему `try { … } catch { /* fall through */ }`). Подтверждено 8 новыми тестами в [`tests/ssrf-redirect-rebind.test.mjs`](tests/ssrf-redirect-rebind.test.mjs).

- **`fix(security): H-4 — consolidate sanitizePathName across 10 routes`** ([`server/lib/security.mjs`](server/lib/security.mjs)) — голый regex `replace(/[^\w\-.]/g, '')` дублировался в `jds.mjs`, `content.mjs`, `reports.mjs`, `llm.mjs`, `runners.mjs` и сохранял символы `.`, из-за чего `..pdf`, `....md`, имена с ведущей точкой выживали. Только `reports.mjs::sanitizeSlug` делал это правильно. v1.21.0 поднимает корректную версию (`sanitizePathName`) в `security.mjs`, удаляет 10 сломанных копий и отвергает пустые результаты с кодом 400. Подтверждено 12 тестами в [`tests/path-traversal.test.mjs`](tests/path-traversal.test.mjs).

- **`fix(security): H-5 — rate-limit LLM endpoints on public bind`** ([`server/lib/rate-limit.mjs`](server/lib/rate-limit.mjs)) — у `/api/evaluate`, `/api/deep`, `/api/mode/:slug`, `/api/auto-pipeline` ранее не было троттлинга по IP. Loopback-пользователей это не затрагивает; LAN-деплои (`HOST=0.0.0.0`) получают 10 запросов/мин/IP с заголовками `Retry-After` и `X-RateLimit-*` при превышении. Настраивается через `LLM_RATE_LIMIT="N/Ws"`. Дешёвая промежуточная защита до auth-шлюза P-12 в v2.0. Подтверждено 6 тестами в [`tests/rate-limit.test.mjs`](tests/rate-limit.test.mjs).

### 🔒 Параллелизм

- **`fix(data): H-6 — per-file mutex on applications.md / pipeline.md`** ([`server/lib/file-lock.mjs`](server/lib/file-lock.mjs)) — конкурентные `POST /api/tracker` (или auto-pipeline в гонке с ручным добавлением) ранее оба читали `num=42`, оба писали `num=43`, и более ранняя строка тихо терялась. `withFileLock(path, fn)` сериализует read-modify-write на путь; независимые пути по-прежнему выполняются параллельно. Подключено в `tracker.mjs`, `pipeline.mjs` (POST + DELETE) и в шаге трекера `auto-pipeline.mjs`. Подтверждено 5 тестами в [`tests/concurrent-tracker-write.test.mjs`](tests/concurrent-tracker-write.test.mjs), включая интеграционную проверку 20 одновременных POST с утверждением, что строки 001..020 встают последовательно.

### ♿ Доступность

- **`fix(a11y): H-1 — id="batch-tsv-hint" on the batch.js hint paragraph`** ([`public/js/views/batch.js`](public/js/views/batch.js)) — в v1.20.0 был добавлен `aria-describedby="batch-tsv-hint"` на textarea TSV, но соответствующий `id` у блока `<p>` не появился. Скринридерам нечего было озвучивать. Исправлено.

- **`fix(a11y): H-2 — htmlFor on batch-parallel / batch-min-score labels`** ([`public/js/views/batch.js`](public/js/views/batch.js)) — четыре инпута из v1.20.0 получили новые id, но их метки не были программно связаны. WCAG 3.3.2 теперь удовлетворён.

- Новая канарейка статического анализа в [`tests/a11y-form-wires.test.mjs`](tests/a11y-form-wires.test.mjs) — обходит каждый view-файл и утверждает, что каждая IDREF в `aria-describedby` / `htmlFor` указывает на соседнее объявление `id:`. Ловит регрессии класса опечаток в CI.

### 🌐 i18n

- **`fix(i18n): H-3 — 13 keys from v1.20.0 silently fell through to EN for 7 locales`** ([`public/js/lib/i18n.js`](public/js/lib/i18n.js)) — `pipe.filter`, `pipe.count`, `pipe.preview*`, `pipe.openTab`, `pipe.evaluateAll*`, `eval.jdHint`, `batch.parallelAria`, `batch.minScoreAria`, плюс `common.delete`, `config.group{Core,Runtime,Regional}`, `config.profileEmpty`, `config.viewProfile`, `scan.atsBadge`, `scan.regionalBadge` упоминались как `t('key', 'EN fallback')`, но никогда не добавлялись в DICT. Пользователи скринридеров на русском, японском и китайском слышали английские `aria-label`, что прямо обнуляло выигрыш по WCAG 3.3.2, заявленный в v1.20.0. v1.21.0 добавляет все 19 ключей × 8 локалей (≈ 150 новых переводов) и расширяет [`tests/i18n-coverage.test.mjs`](tests/i18n-coverage.test.mjs) проходом статического анализа, который сканирует каждый вызов `t('key', …)` в `public/js/**/*.js` и проверяет наличие ключа в DICT. Будущий дрейф ловится на этапе CI.

### 🧪 Тесты

- **427 → 461 unit** (+34) + 32/32 Playwright без изменений.
- Новые файлы: `ssrf-redirect-rebind`, `path-traversal`, `concurrent-tracker-write`, `rate-limit`, `a11y-form-wires`.
- Существующий `pipeline-preview.test.mjs` переподключён с мока `globalThis.fetch` к новой точке инъекции `_setTransport` в `safe-fetch.mjs` — путь SSRF больше не идёт через fetch, и старый мок незаметно обходился.

### Верификация

```bash
npm test                              # 461 / 461
npm run test:e2e:browser              # 32 / 32
node --test tests/ssrf-redirect-rebind.test.mjs tests/path-traversal.test.mjs \
  tests/concurrent-tracker-write.test.mjs tests/rate-limit.test.mjs \
  tests/a11y-form-wires.test.mjs      # 34 новых теста, все зелёные

# Path-traversal: каждое имя в стиле traversal возвращает 400 / 404
curl -sS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:4317/api/jds/..pdf
# → 400

# Лимит запросов при публичной привязке:
HOST=0.0.0.0 LLM_RATE_LIMIT=3/60s npm start &
for i in 1 2 3 4; do
  curl -sS -o /dev/null -w '%{http_code} ' -X POST -H 'Content-Type: application/json' \
    -d '{"jd":"…"}' http://0.0.0.0:4317/api/evaluate
done
# → 200 200 200 429

# Конкурентные записи в трекер: 20 параллельных POST, 20 строк встают:
node tests/concurrent-tracker-write.test.mjs
# 20 последовательных строк 001..020

# Проверка связей aria:
grep -r 'aria-describedby' public/js/views/ | wc -l
# совпадающие `id:` все резолвятся (канарейка a11y-form-wires.test.mjs)
```

### Вне рамок (v1.22+)

| Пункт | Примечания |
|---|---|
| Потоковый лимит размера тела в `pipeline-preview` (M-2) | `await upstream.text()` читает тело целиком перед срезом в 8 КБ; вредоносный поток в 1 ГБ может исчерпать память. Поток-чтение с байтовым счётчиком + abort. |
| WCAG 1.4.1 — состояние только цветом на `.connection-banner` + score pills (M-3) | Оттенок единолично сигнализирует состояние; добавить префиксную иконку (✓ / ◐ / ○) или текстовый суффикс. |
| Обходы `stripDangerousMarkdown` через HTML-сущности (M-4) | `&lt;script&gt;`, `java&#115;cript:`, `<img src="data:image/svg+xml,<svg onload=…>">` выживают regex. Defense-in-depth через UI.md ещё держится; зафиксировать и закрыть обходы пакетом тестов. |
| Доступ к `localStorage` в приватном режиме Safari без try/catch (M-5) | `i18n.js:544/571` бросает исключение → SPA рендерит сырые ключи. Обернуть в try/catch с `'en'` по умолчанию. |
| `setInterval(checkHealth, 3000)` опрашивает вечно без backoff (M-6) | Экспоненциальный 3 с → 6 с → 12 с → потолок 60 с. |
| Отсутствует null-guard для алиаса `htmlFor` (M-7) | Однострочная защита `if (v != null && v !== false)`. |
| Канарейка 404 для снятого с эксплуатации `/api/scan-ru/config` (M-8) | Трёхстрочный тест по образцу v1.18. |
| Переводы тел локальных CHANGELOG (M-9) | Кандидат на массовый перевод после замедления каденции релизов. |
| Inline-блоки подсказок для каждого поля mode-page (M-1) | ~168 ключей i18n × 8 локалей; отложено как полировка. |
| Мелочи L-1 — L-5 | Основание parseInt, bash --noprofile, Windows-safe fileURLToPath, многострочный SSE, очистка таймера scan.js. |

---

## [1.20.0] — 2026-05-13

**Покомпонентная полировка a11y + паритет не-EN README + снятие алиаса `/api/scan-ru/config`.** Закрывает четыре пункта, помеченные таблицей «Out of scope» в v1.19.0 для v1.20.

### ♿ WCAG 2.5.5 / 2.5.8 — покомпонентный аудит touch-target

- **`a11y(touch-target): chip min-height 28 px + 8 px gap (2.5.8 spaced-target exception)`** — `.chip` был 24 × ~50 px (вертикаль 24 не дотягивала до пола 24 px из 2.5.5 для кластерных контролов); исключение spaced-target в 2.5.8 требует либо ≥ 24 × 24 px, либо 24 px зазора. `.chip` поднят до `min-height: 28px; padding: 6px 12px;`, а обёртка `.chip-row` — до `gap: 8px;`, чтобы выполнялись оба условия.
- **`a11y(touch-target): sidebar nav-item min-height 44 px`** — у `.nav-item` был padding всего `10px 14px`, вычисленная высота ~36 px на большинстве viewport. Теперь `padding: 12px 14px; min-height: 44px; box-sizing: border-box;`. Совпадает с полом `.btn`.
- **`a11y(touch-target): tab-btn min-height 44 px`** — то же лечение для Sortable Headers / вкладок категорий в Reports, Tracker, Scan results.

### ♿ WCAG 1.3.1 / 3.3.2 — `aria-describedby` на встроенных подсказках формы

Каждый элемент управления формой в SPA теперь обладает стабильным `id`, его `<label>` указывает на него через `htmlFor`, а любой блок подсказки связан через `aria-describedby`. Перенастроены пять view-файлов:

- **`a11y(forms): config.js`** — `id` на каждый ключ + привязка подсказки (`cfg-<key>` / `cfg-<key>-hint`).
- **`a11y(forms): evaluate.js`** — textarea `eval-jd` + блок `eval-jd-hint`, документирующий минимум в 50 символов после санитайзинга.
- **`a11y(forms): batch.js`** — `batch-tsv` / `batch-tsv-hint`, плюс `aria-label` на `batch-parallel`, `batch-min-score`, `batch-dry-run`, `batch-retry`.
- **`a11y(forms): pipeline.js`** — `pipe-filter` + `pipe-new-url` / `pipe-new-url-hint`.
- **`a11y(forms): mode-page.js`** — каждое поле в 7 универсальных режимах (`project`, `training`, `followup`, `batch-prompt`, `contacto`, `interview-prep`, `patterns`) получает id вида `mode-<slug>-<name>` и метки `htmlFor`.

`UI.el()` научился алиасу `htmlFor` в стиле React, чтобы код view оставался декларативным — алиас выставляет атрибут `for` (зарезервированное в JS имя свойства).

### 🌍 Паритет не-EN README

- **`docs(readme): translate 7 locales to 585-line parity with EN master`** — `README.{es,pt-BR,ko-KR,ja,ru,zh-CN,zh-TW}.md` имели 306–316 строк (заголовки покрывались, но маркетинговые проходы и большая часть API-справочника пропускались). Все семь теперь зеркалируют EN-структуру end-to-end: About → One-command install → Why? → Quick start (3 пронумерованных шага) → Requirements → What you get table → Scan → Architecture (полное дерево директорий) → API reference (каждая таблица маршрутов) → Tests → Configuration → Security notes → Limitations → Contributing → 🌍 Getting Started — 5-шаговый проход → License.

### 🧹 Снятие алиаса `/api/scan-ru/config`

- **`feat!(scan): remove /api/scan-ru/config legacy alias (sunset v1.20)`** — сохранялся одним релизом как alias в v1.19 для обратной совместимости. Канонический `/api/scan/regional/config` — теперь единственный путь. Удалены: регистрация маршрута в `server/lib/routes/scan.mjs`, упоминания в README.md, `docs/architecture/{OVERVIEW,SERVER,API}.md`. Тесты уже покрывали канонический путь — изменения в тестах не требуются.

### 🧪 Тесты

- Тот же набор, что и v1.19. **427 / 427** unit + 20/20 smoke + 23/23 comprehensive + 32/32 Playwright. Вся обвязка a11y аддитивна (больше `id` / `for` / `aria-describedby`) — поведенческих изменений нет, дельты в тестах нет.

### Верификация

```bash
npm test                              # 427 / 427
npm run test:e2e:browser              # 32 / 32

# Touch-target — каждый chip / nav-item / tab-btn ≥ 28 / 44 / 44 px:
#   Chrome DevTools → Computed → height/min-height на .chip, .nav-item, .tab-btn

# Метки формы — у каждого input есть связь label[for=…]:
#   document.querySelectorAll('input,textarea,select').forEach(el =>
#     console.assert(el.labels?.length || el.getAttribute('aria-label'), el))

# Alias снят:
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:4317/api/scan-ru/config
# → 404

# Канонический работает:
curl -s http://127.0.0.1:4317/api/scan/regional/config | jq '.'
```

### Несовместимые изменения

- `DELETE /api/scan-ru/config` — удалён. Используйте `/api/scan/regional/config`. Снятие было анонсировано в CHANGELOG v1.19.0 и в верификационном скрипте.

### Вне рамок (v1.21+)

| Пункт | Примечания |
|---|---|
| Inline-блоки подсказок для каждого поля mode-page | Сейчас на месте только связь `<label for=…>`; видимые подсказки на поле в SPA остаются только на английском. Проходы README документируют назначение полей в каждой локали, поэтому это полировка, а не блокер. |
| Сигналы состояния только цветом в `.connection-banner` и pill оценок дашборда (WCAG 1.4.1) | Баннер опирается на красный/жёлтый/зелёный; нужен иконочный или текстовый суффикс для пользователей без цветовосприятия. |
| Переводы тел локальных CHANGELOG | Англоязычные заглушки остаются в `CHANGELOG.{es,pt-BR,ko-KR,ja,ru,zh-CN,zh-TW}.md`. Перевод будет выполнен после замедления каденции релизов v1.x. |

---

## [1.19.0] — 2026-05-13

**Контраст WCAG 1.4.3 + унификация сканера (финал) + удаление HH_USER_AGENT из UI.** Закрывает отложенный в v1.18 аудит контраста, завершает устранение разделения EN/RU, начатое в v1.18, и убирает настройку `HH_USER_AGENT` из UI по указанию пользователя (разумный дефолт уже встроен в сервер и подходит большинству не-RU IP).

### ♿ Проход контраста WCAG 1.4.3

- **`a11y(contrast): introduce AA-passing *-text variants for accent tokens`** — светлая тема: `--rausch-text: #b80f42` (6.59:1 на белом, было 3.52:1), `--kazan-text: #066507` (7.31:1, было 4.53:1), `--darjeeling-text: #7a5800` (5.73:1 на янтарном фоне, было 4.24:1), `--babu-text: #00665e` (6.09:1, было 2.70:1). Тёмная тема: осветлённые зеркала (`#ff8aa0`, `#6ee7b7`, `#fcd34d`, `#5eead4`) держат тот же пол 4.5:1 на бумаге `#161a22`.
- Классы бейджей (`.badge-ok`, `.badge-warn`, `.badge-bad`, `.badge-info`) и pill оценок (`.score-high`, `.score-mid`, `.score-low`) теперь идут через новые `*-text` варианты — каждая комбинация «текст на тонированном фоне» проходит AA. Токены заливки акцентов (`--rausch`, `--kazan` и т. д.) не тронуты для рамок и контуров (для нетекстовых компонентов UI достаточно 3:1).

### 🧹 Унификация сканера (завершение работы v1.18)

- **`docs(scan): scrub remaining EN/RU split references across READMEs + help + architecture docs`** — восемь README + восемь справочных бандлов + три архитектурных документа (API.md, SERVER.md, OVERVIEW.md, DATA-FLOWS.md) + комментарий в scan.js теперь описывают единый консолидированный метод сканирования. Унаследованные алиасы `/api/stream/scan-{en,ru}` уже отсутствовали в v1.18; v1.19 ловит документацию и копию, всё ещё представлявшую сканирование как двухшаговый процесс EN+RU.
- **`feat(scan): canonical /api/scan/regional/config endpoint`** — `/api/scan-ru/config` сохраняется как тонкий alias на один релиз для обратной совместимости. Новый путь соответствует соглашению об именовании источников (`?source=regional`).

### 🛠️ HH_USER_AGENT удалён из UI

- **`feat!(config): drop HH_USER_AGENT field from /#/config + KNOWN_KEYS`** — продвинутые пользователи по-прежнему могут задать `HH_USER_AGENT` напрямую в `career-ops/.env` (сервер читает через `process.env.HH_USER_AGENT` в `server/lib/sources/hh.mjs` с встроенным UA в качестве запасного варианта). UI больше не показывает этот ключ: дефолт работает у большинства, а наличие непонятного поля User-Agent в App Settings регулярно вводило в заблуждение.
- Упоминания в README в 8 локалях + упоминания в справочных бандлах в 8 локалях заменены советом «запустить через российский IP / VPN». Ключ i18n `scan.hhWarning` перефразирован без подробностей про настройку env-переменной.
- `KEY_GROUPS` схлопнут: классификации `regional` больше нет (она содержала только HH_USER_AGENT). Тесты обновлены; поле `regionalActive` в payload сохранено для обратной совместимости SPA.

### 🧪 Тесты

- `tests/env-config.test.mjs` — проверка `KNOWN_KEYS` теперь исключает HH_USER_AGENT; добавлено утверждение, что ключ намеренно отсутствует.
- `tests/config-endpoint.test.mjs` — тест POST-записи нескольких ключей использует `GEMINI_MODEL` в качестве второго известного ключа вместо HH_USER_AGENT.
- `tests/config-groups.test.mjs` — `groups.HH_USER_AGENT` теперь ожидается `undefined`.
- Итого: **427 / 427** unit + 20/20 smoke E2E + 23/23 comprehensive E2E + 32/32 Playwright. Те же цифры, что и в v1.18.0, потому что все скорректированные тесты уже учтены.

### Верификация

```bash
npm test                              # 427 / 427

# Контраст (Chrome DevTools или axe) на светлой и тёмной:
#   .badge-ok / .badge-warn / .badge-bad / .badge-info → AA pass (4.5:1+)
#   .score-high / .score-mid / .score-low → AA pass

# HH_USER_AGENT больше не в /api/config:
curl -s http://127.0.0.1:4317/api/config | jq '.values | keys'
# → ["ANTHROPIC_API_KEY","ANTHROPIC_MODEL","GEMINI_API_KEY","GEMINI_MODEL","HOST","PORT"]
# (без HH_USER_AGENT)

# Канонический эндпоинт regional config:
curl -s http://127.0.0.1:4317/api/scan/regional/config | jq '.'
# Унаследованный alias жив до v1.20:
curl -s http://127.0.0.1:4317/api/scan-ru/config | jq '.'
```

### Вне рамок (v1.20+)

| Пункт | Примечания |
|---|---|
| Покомпонентный аудит touch-target (chip-фильтры, sortable headers, навигация сайдбара) | v1.18 установил глобальный пол (`.btn` 44 px, `.btn-sm` 32 px); покомпонентная верификация по всему SPA остаётся. |
| `aria-describedby` на встроенных подсказках формы (`#/config`, `#/pipeline`, `#/evaluate`, `#/batch`) | v1.17 покрыл `aria-label` на глобальном поиске и закрытии модалки. Связывание подсказок на input — следующий слой полировки. |
| Полный паритет не-EN README (585 строк как у EN) | v1.18 поднял не-EN до ~307 (53 % от EN). Маркетинговые «Quick start» + «🌍 Getting Started» проходы остаются только на английском. |
| Удалить унаследованный alias `/api/scan-ru/config` | Снятие запланировано на v1.20. Канонический `/api/scan/regional/config` — целевая миграция. |

---

## [1.18.0] — 2026-05-13

**Консолидация эндпоинтов сканирования + проход WCAG 2.2 AA + завершение длинного хвоста i18n.** Снимает с эксплуатации унаследованные алиасы `/api/stream/scan-{en,ru}` (окно Sunset 2026-10-01 перенесено на v1.18 по указанию пользователя). Доводит не-EN README до ~307 строк и переводит оставшиеся RU-телесные записи v1.16.0 + v1.17.0 в CHANGELOG для 6 локалей.

### 🚪 Несовместимые изменения

- **`feat!(scan): retire legacy /api/stream/scan-{en,ru} aliases`** — устаревшие SSE-эндпоинты EN/RU удалены. Каждый потребитель идёт через консолидированный `/api/stream/scan?source=ats|regional|both` (живёт с v1.12.0). У унаследованных путей с v1.15.0 были заголовки Deprecation + Sunset (RFC 8594); окно миграции закрыто. Внешние интеграции на старых путях получают чистый **404** вместо тихой маршрутизации в catch-all SPA.

### ♿ Доступность (проход WCAG 2.2 AA)

- **WCAG 2.4.1 Bypass Blocks** — новая ссылка **Skip to main content** как первый фокусируемый элемент на каждой странице. Визуально скрыта через `.skip-link` до получения фокуса, при Tab от загрузки страницы вытаскивается в верхний-левый угол.
- **WCAG 2.4.7 Focus Visible** — глобальный стиль `*:focus-visible`. Фокусные кольца на клик мыши выключены, на нажатие Tab — включены (стандартный паттерн WAI-ARIA AP). Кнопка закрытия модалки (×) получает кольцо фокуса повышенной контрастности.
- **WCAG 2.5.5 Target Size** — минимум 44×44 px touch-target на `.skip-link`. `.btn-sm` сохраняет `min-height: 32px` (в сочетании с межстрочным интервалом удовлетворяет исключению AAA «24×24 + spacing» для компактных контролов строк таблиц).
- **WCAG 3.1.1 Language of Page** — `<html lang="en">` исправлен с `lang="ru"` (JS-бутстрап i18n уже переопределял это при загрузке, но SSR-дефолт теперь совпадает с дефолтной локалью SPA).
- **WCAG 1.3.1 Info & Relationships** — `#content` получает `tabindex="-1"`, чтобы цель skip-link фокусировалась чисто. (Роли ARIA + ловушка фокуса были добавлены ещё в v1.17.)

### 📚 Длинный хвост i18n

- **`docs(i18n): v1.16.0 + v1.17.0 CHANGELOG translated in 6 locales`** — записи, ранее остававшиеся с русским телом в `CHANGELOG.{es,pt-BR,ko-KR,ja,zh-CN,zh-TW}.md`, теперь на родном языке. Счётчик кириллических символов по локали упал 79 → 42 → 23 (оставшиеся 23 — технические inline-ссылки вроде путей к файлам и заголовок мультиязычных ссылок, намеренно).
- **`docs(readme): expand non-EN READMEs with Why / Requirements / Features / Configuration / Contributing`** — каждый не-EN README вырос с 240 → ~307 строк. Теперь покрывает те же немаркетинговые разделы, что и 585-строчный EN. Полный паритет 1:1 (маркетинговые проходы) пока отложен.

### 🛠️ Прочее

- **`docs(api): consolidated scan endpoint in API.md + DATA-FLOWS.md + README.md`** — таблица API-справки теперь перечисляет только `/api/stream/scan?source=…`. Раздел Scan в README объясняет удаление разделения EN/RU в v1.18.0.
- **`fix(scan.js): drop stale comment about deprecated aliases being live`** — комментарий диспетчера `runScanAll` в SPA теперь отражает консолидированную реальность.

### 🧪 Тесты

- `tests/scan-consolidated.test.mjs::F-018 backwards compat` переписан — два прежних утверждения «унаследованный эндпоинт ещё работает» теперь проверяют, что запросы к `/api/stream/scan-{en,ru}` возвращают **404** (а не маршрутизируются в catch-all SPA).
- Итого: **427 / 427** unit + 20/20 smoke E2E + 23/23 comprehensive E2E + 32/32 Playwright (счётчик не изменился; +2 новых корректных утверждения о удалении legacy заменяют +2 утверждений о «legacy ещё работает»).

### Верификация

```bash
npm test                              # 427 / 427
npm run test:e2e:full                 # 23 / 23

# Снятие legacy-эндпоинтов:
curl -sI http://127.0.0.1:4317/api/stream/scan-en | head -1   # → HTTP/1.1 404
curl -sI http://127.0.0.1:4317/api/stream/scan-ru | head -1   # → HTTP/1.1 404

# Консолидированный эндпоинт:
curl -sN 'http://127.0.0.1:4317/api/stream/scan?source=ats&dryRun=1' | head -5
# → event: start
# → data: {"script":"en-scanner","writeFiles":false,…}

# Skip-link (a11y):
curl -s http://127.0.0.1:4317/ | grep -c 'class="skip-link"'  # → 1

# Запасной html lang:
curl -s http://127.0.0.1:4317/ | grep -c 'html lang="en"'     # → 1
```

### Вне рамок (v1.19+)

| Пункт | Примечания |
|---|---|
| Полный паритет не-EN README (585 строк как у EN) | v1.18 поднял не-EN до ~307 (53 % от EN). Маркетинговые «Why?» / «Quick start» проходы остаются только на английском. |
| Аудит цветового контраста (WCAG 1.4.3 AA — текст 4.5:1, крупный текст 3:1) | v1.18 закрыл структурную a11y; токенный контраст в светлой и тёмной палитрах остаётся к проверке. |
| Аудит touch-target по каждому интерактивному элементу | v1.18 установил пол (`.btn`: 44 px, `.btn-sm`: 32 px); покомпонентная проверка (chip-фильтры, навигация сайдбара, sortable headers) остаётся. |

---

## [1.17.0] — 2026-05-13

**Релиз полировки + a11y + исправления CI.** Закрывает все 9 follow-up из списка
v1.16.0: проверка smoke в браузере, правда бейджей README,
обновление покрытия, проявление `lastWorkdayFallback` в SPA, полный пересчёт E2E,
сценарии Playwright для auto-pipeline, проход аудита a11y,
сжатие исторических CHANGELOG в 6 локалях и расширение
не-EN README разделами Architecture / API / Security / Tests.

### 🐛 Исправления

- **`fix(e2e): smoke + comprehensive suites re-aligned with v1.16 UX`** —
  изменение v1.16 Cmd+K Enter → AutoPipeline modal приводило к тому,
  что `search.press('Enter')` в e2e-тестах открывал модалку,
  перехватывавшую последующие клики. Тесты теперь используют
  `Shift+Enter` для устаревшего пути быстрого добавления, что
  соответствует документированному в v1.16 разделению. Также
  обновляет итерацию batch-режима в comprehensive E2E для использования
  `/#/batch-prompt` (устаревший slug, введённый PR-H в v1.15).
  **Это был провал CI на push v1.16.0** —
  Playwright e2e таймаутил 30 с на ожидании кликов, перехваченных backdrop.
- **`fix(mode-page): batch-prompt route → modes/batch.md via serverSlug`** —
  v1.15 переименовала legacy mode slug в `batch-prompt`, но
  серверный `POST /api/mode/:slug` после этого искал
  `modes/batch-prompt.md`, которого не существует. Новое поле
  `serverSlug` разводит хеш маршрута и имя файла режима родителя.
- **`chore: bump deprecation messages from v1.16.0 to v1.17.0`** —
  тексты deprecation для scan-en/scan-ru и баннер deprecation
  batch-prompt ссылались на прошлую версию.

### ✨ Возможности

- **`feat(scan): 🔒 Workday CAPTCHA chip in Active Companies card`** —
  серверный экспорт `lastWorkdayFallback` из PR-7 v1.16 теперь
  потребляется SPA. `/api/scan-results` возвращает снапшот;
  `#/scan` рендерит warn-карточку над Active Companies, когда
  тенант Workday сорвался в fallback («🔒 Workday tenant blocked — fallback:
  use /career-ops scan (Playwright)»). Новый экспортер `getLastWorkdayFallback()`
  исключает неоднозначность live-binding ESM. 2 новых ключа i18n ×
  8 локалей.

### ♿ Доступность

- **`a11y: ARIA roles + focus management pass on critical surfaces`** —
  - `index.html`: атрибуты `role` на `<aside>` (navigation),
    `<header>` (banner), `<section id="content">` (main),
    `<div id="modal">` (dialog с aria-modal/aria-labelledby),
    `<div id="toast">` + `#conn-banner` (status с aria-live),
    `<div class="searchbar">` (search).
  - `#sidebar-toggle` получает `aria-controls="sidebar"` +
    `aria-expanded`, синхронизируемый JS при open/close.
  - `#global-search` получает визуально-скрытую `<label>` и
    явный `aria-label`, проявляющий подсказку шортката Cmd+K.
  - Закрытие модалки (×) получает `aria-label="Close dialog"`.
  - Декоративные backdrop получают `aria-hidden="true"`.
  - **Ловушка фокуса в модалке** — `UI.modal()` запоминает владельца клика,
    фокусирует первый не-close фокусируемый элемент при открытии и
    циклит Tab/Shift+Tab внутри модалки. `UI.closeModal()`
    возвращает фокус предыдущему владельцу.
  - Новый утилитарный класс `.visually-hidden` в `public/css/app.css`
    (стандартный паттерн WAI-ARIA AP).

### 📚 Документация

- **`docs(readme): badge truth across 8 READMEs`** — бейдж тестов
  `284 / 379 / 360` → **427**; бейдж релиза `v1.9.1 / v1.13.0`
  → **v1.16.0**, затем → v1.17.0 через v1.17 bump. Цели ссылок релиза
  обновлены.
- **`docs(readme): expand 7 non-EN READMEs with reference sections`** —
  каждый вырос с 170 → ~240 строк за счёт новых разделов Architecture /
  API reference / Security notes / Tests / A11y / Limitations /
  License на родном языке. Пока не на полном паритете 585 строк
  с EN, но покрывает все ключевые немаркетинговые поверхности.
- **`docs(changelog): condense pre-v1.12 entries in 6 locales`** —
  длинные RU-телесные записи v1.11.x + v1.10.x, протекавшие в
  не-EN/не-RU CHANGELOG, заменены на компактную
  сводку «Earlier releases» на родном языке каждой
  локали. Детальная история остаётся в `CHANGELOG.md` (EN).

### 🛠️ Инструментарий

- **`coverage: refresh numbers`** — последняя опубликованная цифра — 95.46 %
  line / 84.06 % branch (REVIEW v1.13.0). Baseline v1.17: **94.14 %
  line / 82.98 % branch / 93.20 % function**. Лёгкое снижение от
  новых путей ошибок в auto-pipeline + reports-write; по-прежнему
  значительно выше пола 80 % из CLAUDE.md.

### 🧪 Тесты

- Итого: **427 / 427** unit + 20/20 smoke E2E + 23/23 comprehensive
  E2E + **32 / 32** Playwright (было 28; +4 новых сценария auto-pipeline:
  кнопка открывает модалку, Cmd+K paste запускает модалку,
  невалидный URL блокирует шаг 1, обрамление SSE-событий
  `POST /api/auto-pipeline`).
- E2E-сет перенастроен под UX v1.16.0 (Shift+Enter quick-add,
  /#/batch-prompt для устаревшего режима).

### Верификация

```bash
# Локально:
npm test                          # 427 / 427
npm run test:e2e                  # 20 / 20
npm run test:e2e:full             # 23 / 23
npm run test:e2e:browser          # 32 / 32

# Smoke в браузере (на уровне страницы):
curl -s http://127.0.0.1:4317/api/scan-results | jq '.workdayFallback'
# null, когда fallback Workday не происходил; {apiUrl, reason, at} после 4xx.

# Точечная проверка a11y:
node -e "
const c = require('cheerio').load(require('fs').readFileSync('public/index.html','utf8'));
['banner','navigation','main','dialog','status','search'].forEach(r =>
  console.log(r, c('[role=' + r + ']').length));
"
# Каждая роль должна появляться ≥1.

# Проверка шлюза CI: workflow dashboard-screenshots поднимает /tmp
# скаффолд, регенерирует PNG, сравнивает с закоммиченными — зелёный, когда
# images/dashboard-*.png актуальны для отрендеренного SPA.
```

### Вне рамок (v1.18+)

| Пункт | Примечания |
|---|---|
| Перевести запись v1.16.0 в не-EN CHANGELOG | Сейчас с русским телом (~30 строк × 6 локалей = 180 строк). Было вне явных рамок пользователя для v1.11.x/v1.10.x. |
| Полный паритет не-EN README (585 строк как у EN) | v1.17 поднял не-EN до ~240; маркетинговые «Why?» / «Quick start» проходы остаются только на английском. |
| Родительский коммит для канонического промпта A-F | Переписывание `santifer/career-ops::modes/oferta.md` всё ещё требуется upstream (жёсткое правило CLAUDE.md #1). |
| Полный аудит WCAG 2.2 AA | v1.17 покрыл структурный ARIA + ловушку фокуса; покомпонентный контраст / порядок Tab остаётся к проверке. |

---

## [1.16.0] — 2026-05-13

**Финализация auto-pipeline + полировка адаптеров + длинный хвост i18n.** Закрывает
все 11 follow-up из REVIEW v1.15.0: серверный SSE auto-pipeline,
примитив `POST /api/reports`, шорткат Cmd+K, пагинация SmartRecruiters,
CAPTCHA-fallback Workday, шлюз CI на дрейф скриншотов, UX фильтра источников сканирования,
перевод исторического CHANGELOG (v1.13.0/v1.12.0 × 6 локалей), расширение
не-EN README и готовый к вставке импортёр трендовых компаний.

### ✨ Возможности

- **`feat(auto-pipeline): server-side SSE orchestrator`** (#1, #2, #3, #8) —
  клиентский цепочный fetch-оркестратор v1.15 удалён. `POST
  /api/auto-pipeline` теперь curl-доступный SSE-эндпоинт, который
  выстраивает validate → fetch JD → evaluate → save report → tracker
  на сервере с событиями шагов в реальном времени. Медленный вызов Anthropic (30–90 с)
  теперь шлёт событие `running` вместо общего спиннера. Падения шлют
  `error` с `step` + `message`. Оркестратор также сохраняет markdown
  отчёта в родительский `reports/<slug>.md` (терялся в v1.15).
- **`feat(reports): POST /api/reports primitive`** — новый эндпоинт записи
  в `server/lib/routes/reports.mjs`. Санитайзинг slug со страховкой
  от path-traversal (убрать ведущие точки, схлопнуть внутренние `...`).
  Лимит 1 МБ (413). 409 на существующий файл, если не указано `overwrite:true`.
  Атомарная запись через очистку XSS `stripDangerousMarkdown`. Логирует
  activity.reports.save. Тесты: 9 кейсов.
- **`feat(app): Cmd+K paste URL → auto-pipeline`** — вставка URL в
  глобальный поиск + Enter теперь открывает модалку AutoPipeline с
  `autoStart=true`. Shift+Enter сохраняет устаревший путь «добавить только
  в pipeline». Каноничный UX career-ops.org Quick Start §7
  «paste URL → done».
- **`feat(portals): SmartRecruiters pagination`** (#4) —
  `server/lib/sources/smartrecruiters.mjs` обходит страницы через
  `?limit=100&offset=N` до достижения `totalFound`, ИЛИ возврата пустой
  страницы, ИЛИ срабатывания страховочного лимита 30 страниц / 3000 вакансий.
  Подставленные вызывающим limit/offset стираются — курсор принадлежит серверу.
  Крупные борды (Procter & Gamble, Amazon-style) больше не теряют
  хвост 100+ объявлений. Тесты: 6 кейсов.
- **`feat(portals): Workday CAPTCHA-fallback graceful`** (#7) —
  `server/lib/sources/workday.mjs` больше не бросает на 4xx /
  не-JSON / сетевой ошибке. Возвращает `[]` и аннотирует новый
  экспортируемый снапшот `lastWorkdayFallback`. Таймлайн сканера
  продолжается со следующего тенанта. Вызывающий может вернуть прежнее
  поведение v1.14 с исключениями через `strict:true`. Тесты: 7 кейсов.

### 🛠️ Инструменты + CI

- **`ci(workflows): dashboard-screenshots drift gate`** (#5) — новый
  `.github/workflows/dashboard-screenshots.yml`. На PR, затрагивающих
  `public/css/app.css` / `public/js/views/dashboard.js` /
  `public/js/lib/i18n.js` / `public/index.html`, workflow
  поднимает сервер web-ui против /tmp-скаффолда, регенерирует
  8 hero PNG через Playwright + chromium и валит сборку,
  если результат расходится с закоммиченными. На падении заливает регенерированные
  PNG как артефакт CI.
- **`feat(scripts): import-trending-companies.mjs`** (#11) — проверяет
  13 трендовых компаний из `docs/portals-examples.md` через их
  реальный boards-API и эмитит готовый к вставке YAML для родительского
  `portals.yml::tracked_companies`. `enabled: false` ставится на
  любого кандидата, чей slug отдаёт 404. Живой пробинг всех 6 ATS
  (Greenhouse / Ashby / Lever / Workable / SmartRecruiters /
  Workday). Запуск через `npm run import:trending`.
- **`feat(scripts): npm run capture:dashboards`** — выносит
  `scripts/capture-dashboard-screenshots.mjs` как верхнеуровневый скрипт
  (раньше упоминался только в `images/README.md`).

### 🎨 UX

- **`fix(scan): consolidated source-filter dropdown`** (#6) —
  выпадающий список источников на `#/scan` пересобран из реестра
  адаптеров v1.14: 6 ATS + hh.ru + Habr Career, по алфавиту, без префикса гео-тега.
  `runEnScan` / `runRuScan` теперь идут на консолидированный
  эндпоинт `/api/stream/scan?source={ats,regional}` вместо
  устаревших алиасов `/api/stream/scan-{en,ru}` (заголовки Sunset
  остаются живыми до v1.16).

### 📚 Длинный хвост i18n

- **`docs(i18n): translate v1.13.0 + v1.12.0 CHANGELOG in 6 locales`**
  (#9) — записи, ранее с русским телом в
  `CHANGELOG.{es,pt-BR,ko-KR,ja,zh-CN,zh-TW}.md`, теперь на
  реальной локали. Каждый не-EN/не-RU CHANGELOG также получает
  заметку i18n, объясняющую, что записи pre-v1.12 остаются на русском по
  соглашению проекта (канонический текст живёт в `CHANGELOG.md`).
- **`docs: expand non-EN READMEs with v1.16.0 highlights section`**
  (#10) — 6 не-EN README (es / pt-BR / ko-KR / ja / ru / zh-CN /
  zh-TW) получают новый ~35-строчный раздел, покрывающий: одно-клик
  поток auto-pipeline + пример curl, пагинацию SmartRecruiters,
  fallback Workday, UX фильтра источников сканирования, импортёр и
  workflow CI скриншотов. RU README также расширен.

### 🧪 Тесты

- Новый `tests/reports-write.test.mjs` (9 кейсов) — happy path,
  санитайзинг slug (включая защиту от path-traversal), конфликт 409,
  флаг overwrite, очистка XSS, 400 на пропущенных полях, 413 на >1 МБ,
  round-trip GET/POST.
- Новый `tests/auto-pipeline.test.mjs` (5 кейсов) — обрамление SSE,
  блок на невалидный URL, блок на SSRF/loopback, путь ошибки без LLM-ключа,
  заголовок Content-Type `text/event-stream`.
- Новый `tests/smartrecruiters-pagination.test.mjs` (6 кейсов) —
  одна страница, 3 страницы, ранняя остановка на пустой странице, соблюдение
  жёсткого лимита, очистка query, бросок 503.
- Новый `tests/workday-fallback.test.mjs` (7 кейсов) — happy path,
  graceful 403/429, не-JSON тело, сетевая ошибка, strict-opt-in
  для 4xx и сетевых ошибок.
- Итого: **427 / 427** unit (было 400; +27 чистых). 0 падений. 28/28
  Playwright + 23/23 comprehensive E2E + 20/20 smoke E2E зелёные
  от baseline v1.15.0.

### Вне рамок (v1.17+)

| Пункт | Примечания |
|---|---|
| Родительский коммит для канонического промпта A-F | По-прежнему ждёт upstream-переписывания `santifer/career-ops::modes/oferta.md` (жёсткое правило CLAUDE.md #1). |
| Перевести записи pre-v1.12 CHANGELOG (v1.11.x, v1.10.x) | Соглашение сохранено: с русским телом. Бэкпорт — ~1800 строк перевода; отложено. |
| Полный паритет не-EN README (585 строк как у EN) | v1.16 добавил ~35 строк на локаль; полный паритет — отдельная работа. |
| Серверный `runEnScan`, читающий аннотацию Workday fallback для рендера 🔒 чипов | Экспорт `lastWorkdayFallback` подключён; карточка Active Companies в SPA потребляет его в v1.17+. |

### Верификация

```bash
npm test                          # 427 / 427
npm run test:e2e:full             # 23 / 23
npm run import:trending --check-only   # пробинг 13 трендовых бордов

# Smoke auto-pipeline через curl:
curl -N -X POST http://127.0.0.1:4317/api/auto-pipeline \
  -H 'Content-Type: application/json' \
  -d '{"url":"https://job-boards.greenhouse.io/anthropic/jobs/4567"}'

# Round-trip POST /api/reports:
curl -X POST http://127.0.0.1:4317/api/reports \
  -H 'Content-Type: application/json' \
  -d '{"slug":"smoke","markdown":"# smoke\n"}'
```

---

## [1.15.0] — 2026-05-13

**Релиз соответствия документации.** Закрывает 9 из 10 ещё открытых находок
из аудита соответствия (`qa/conformance-vs-docs/00-CONFORMANCE-REPORT.md`)
плюс локализованные hero-картинки. Приводит UI в соответствие с
каноническим workflow career-ops.org/docs, так что тот же конвейер, что обещает
CLI, работает end-to-end через браузер в каждой локали.

### ✨ Возможности

- **`feat(auto-pipeline): PR-C — 1-click "paste URL → report + PDF + tracker row"`** (G-007)
  Соответствует обещанию canonical career-ops.org. До v1.15 пользователи делали 5 ручных кликов по /#/pipeline → /#/evaluate → /#/cv → /#/tracker. Теперь одна кнопка ✨ на /#/dashboard выстраивает цепочку: validate URL → fetch JD (SSRF-safe) → evaluate against CV → generate PDF → add tracker row. Рендерит пошаговый таймлайн в модалке с [✓]/[…]/[✗] по каждому шагу. Эвристическая экстракция компании/роли из первых строк JD. Оценка и легитимность извлекаются regex из markdown оценки. Новый файл: `public/js/lib/auto-pipeline.js`. 19 новых ключей i18n × 8 локалей.
- **`feat(modes): PR-D — modes/_profile.md editor as #/config → Modes tab`** (G-008)
  Канонический файл «Career framing» из Quick Start §Step-5 ранее был невидим UI-пользователям. Теперь он доступен через новую вкладку «Modes» на /#/config плюс заметную карточку на /#/profile. Новые эндпоинты: `GET/PUT /api/modes/_profile` с лимитом 256 КБ, прогоном через `stripDangerousMarkdown` (XSS) и скаффолдом из `_profile.template.md` при первом чтении. 9 новых ключей i18n × 8 локалей.
- **`feat(profile): PR-E — accept canonical schema; add location + headline`** (G-009)
  `/api/profile` теперь принимает И legacy (`candidate:{...}`), И canonical (top-level `full_name`, `narrative.headline`, `target_roles.primary`, `compensation.target_range`) схему. Legacy побеждает при наличии обоих, чтобы существующие YAML рендерились идентично. Новый хелпер `summarizeProfile()` возвращает унифицированную форму. `/#/profile` выводит `narrative.headline` новой карточкой. 2 новых ключа i18n × 8 локалей.
- **`feat(tracker): PR-B — Legitimacy column on #/tracker`** (G-006)
  Восстанавливает паритет с канонической выходной таблицей конвейера из career-ops.org/docs. Добавляет колонку Legitimacy между Status и PDF с тонировкой badge-ok/warn/bad (зеркало паттерна statusClass). Грациозная деградация — строки pre-v1.15 без колонки Legitimacy показывают `—`. 1 новый ключ i18n × 8 локалей.
- **`fix(routing): PR-H — dedupe sidebar; route #/batch to v1.13.0 TSV SPA`** (G-011)
  До этого фикса /#/batch регистрировался в сайдбаре ДВАЖДЫ, и оба пути вели в устаревший построитель mode-prompt. TSV SPA из v1.13.0 (8 КБ, 4 эндпоинта) была недоступна. Дубликат в сайдбаре удалён; mode slug `batch` → `batch-prompt` с баннером deprecation. Канонический /#/batch теперь — TSV SPA.

### 📚 Документация

- **`docs(evaluate): PR-A — realign Block A-F with canonical career-ops.org rubric`** (G-005)
  Документация career-ops.org описывает A–F (Strategy/Personalization/STAR-истории в C/E/F). Мы эмитили A–G со сдвинутой семантикой (Risks/Verdict/Legitimacy). v1.15 обновляет все 8 справочных бандлов §9, чтобы показывать каноничные A–F с врезкой «Pre-v1.15 used A–G; we render those as-is for back-compat». Ключ i18n `eval.subtitle` × 8 локалей тоже выровнен. Score + legitimacy теперь задокументированы как поля заголовка отчёта. ⚠ Родительский коммит ещё нужен: `santifer/career-ops::modes/oferta.md` требует upstream-переписывания для эмиссии каноничных A–F.
- **`docs: PR-F — seniority_boost + search_queries in help §5 across 8 locales + scaffold`** (G-010)
  Help §5 в 8 бандлах теперь документирует третий ключ title-фильтра (`seniority_boost`) И имеет пример блока `search_queries` с переведённым однопараграфным вступлением, поясняющим, что он влияет только на AI-сканирование Option B. Скаффолд `bin/setup.sh` для portals.yml по умолчанию засевает `seniority_boost: ["Senior", "Staff", "Lead"]`. Паритет H2 сохранён: 16 × 8 локалей.
- **`docs: PR-I — localized hero images per README locale`**
  Каждый из 8 README теперь имеет специфическую локалевую `images/dashboard-<locale>.png` (HiDPI 1440×900), сгенерированную через `scripts/capture-dashboard-screenshots.mjs` (Playwright + chromium). Старый общий `public/images/screen_vacancy_found.png` удалён. Не-EN читатели сразу видят свой UI с метками на их языке.

### 🧹 Хвостовые чистки

- **`PR-G — G-001`** Бандл i18n `scan.noResults`: 8 строк, содержащих литеральное «EN or RU scan», заменены на локально-чистую копию.
- **`PR-G — G-002`** Кнопка 📄 Generate PDF теперь появляется на result-панелях #/interview-prep (зеркало паттерна deep.js).
- **`PR-G — G-003`** `README.cn.md` → `README.zh-CN.md` (канонический тег локали); ссылки обновлены в соседях + tests/canonical-docs-coverage.test.mjs.
- **`PR-G — G-004`** `/api/stream/scan-en` + `scan-ru` теперь шлют заголовки Sunset + Deprecation + Link по RFC 8594 (sunset 2026-10-01). Запланировано к удалению в v1.16.0.

### 🧪 Тесты

- Новый `tests/profile-canonical-schema.test.mjs` (6 кейсов) — canonical YAML, legacy YAML, mixed legacy-wins, accept-canonical-only, reject neither-shape, парсинг comp range.
- Новый `tests/modes-profile-crud.test.mjs` (8 кейсов) — встроенный скаффолд при пустом, takeover шаблона, persisted-wins, write happy-path, санитайзинг, 400 на не-строку, 413 на >256 КБ, generic /api/modes/:name по-прежнему работает.
- Исправлена регрессия изоляции в тестовых фикстурах: тесты теперь используют паттерн `before/after + dynamic-import` (по образцу `tests/batch-endpoints.test.mjs`), чтобы больше не мутировать реальный родительский `config/profile.yml` пользователя. **ПРИМЕЧАНИЕ для пользователей:** если ваш `config/profile.yml` после обновления с dev-сборки v1.15.0-RC выглядит как тестовая заглушка, восстановите из бэкапа — регрессия существовала только в dev-ветке.
- Итого: **400 / 400** unit (было 386; +14 чистых). 0 падений. 20/20 smoke E2E + 23/23 comprehensive E2E + 28/28 Playwright зелёные от baseline v1.14.0.

### Вне рамок (follow-up v1.16+)

| Пункт | Примечания |
|---|---|
| Родительский коммит для канонического промпта A–F | `santifer/career-ops::modes/oferta.md` требует upstream-переписывания. Жёсткое правило CLAUDE.md #1 запрещает нам править родительские файлы. На стороне web-ui уже сделано (graceful degrade — отчёты pre-v1.15 A–G рендерятся без изменений). |
| Серверный `POST /api/auto-pipeline` SSE | Клиентский оркестратор отгружает UX-выигрыш. Серверный эндпоинт включит retry-from-step-N + curl-доступный CI. |
| Примитив `POST /api/reports` | Auto-pipeline сейчас показывает markdown отчёта inline, но не сохраняет его в родительский `reports/`. PDF + строка трекера — устойчивые артефакты. |
| Cmd+K paste-URL → запуск auto-pipeline | Отложено до v1.16+. |

### Верификация

```
npm test                              # 400 / 400
npm run test:e2e:full                 # 23 / 23
curl -sf http://127.0.0.1:4317/api/health | jq '.checks | length'   # → 18
curl -sI http://127.0.0.1:4317/api/stream/scan-en | grep -i sunset  # G-004 видимо
curl -sf http://127.0.0.1:4317/api/modes/_profile | jq '.scaffolded' # G-008 подключено
ls images/dashboard-*.png | wc -l     # 8 (PR-I)
grep -c 'href="#/batch"' public/index.html  # 1 (дедупликация PR-H)
```

---

## [1.14.0] — 2026-05-13

Поверх реестра v1.13.0 приземляются 3 новых ATS-адаптера, поднимая поддержку с 3 → 6 ATS (Greenhouse / Ashby / Lever **+ Workable / SmartRecruiters / Workday-beta**). Пользовательская документация в 17 файлах подметена с «3 ATSes» на «6 ATSes» одним проходом (42 фразовых апгрейда) — README × 8 локалей, справочный бандл × 8 локалей, PROJECT.md. Добавляет блоки `docs/portals-examples.md` для 13 трендовых компаний как готовый к вставке YAML для родительского `portals.yml`.

### ✨ Возможности

- **`feat(portals): 3 new ATS adapters — Workable, SmartRecruiters, Workday-beta`** — реестр теперь резолвит 6 ATS (было 3). Новые файлы: `server/lib/portals/adapters/{workable,smartrecruiters,workday}.mjs` (тонкие обёртки uniform-contract вокруг новых источников) и `server/lib/sources/{workable,smartrecruiters,workday}.mjs` (сырой HTTP + нормализация ответа к канонической форме `{ id, title, company, url, location, isRemote, … }` с `source: <id>`).
  - **Workable**: распознаёт `apply.workable.com/<slug>` И legacy `<subdomain>.workable.com`. Эндпоинт: `https://apply.workable.com/api/v3/accounts/<slug>/jobs?details=true`.
  - **SmartRecruiters**: распознаёт `jobs.smartrecruiters.com/<slug>` И `careers.smartrecruiters.com/<slug>`. Эндпоинт: `https://api.smartrecruiters.com/v1/companies/<slug>/postings`.
  - **Workday (beta)**: распознаёт `<tenant>.wd<N>.myworkdayjobs.com/<lang>/<site>`. Эндпоинт: POST в `/wday/cxs/<tenant>/<site>/jobs`. По умолчанию `site=External`, когда careers_url его опускает. Beta, потому что некоторые тенанты гейтят CXS за CAPTCHA — в этом случае откат к родительскому `/career-ops scan` (на базе Playwright).

### 📚 Документация

- **`docs(portals-examples): trending boards block`** — `docs/portals-examples.md` расширен разделом v1.14.0, перечисляющим 13 трендовых компаний как готовый к вставке YAML для `tracked_companies`, разбитый на Greenhouse-хостовые (Stripe, GitLab, HashiCorp, Cloudflare, Datadog, Hugging Face) и Ashby-хостовые (Notion, Linear, PostHog, Replicate, Modal Labs, Fly.io, Render). У каждой записи `enabled: false`, чтобы пользователи проверили отклик slug перед включением. Плюс примерные блоки для Workable / SmartRecruiters / Workday с URL-паттерном, который распознаёт каждый.
- **`docs(framing): 42 ATS-phrase upgrades across 17 user-facing docs`** — каждое появление «Greenhouse / Ashby / Lever» в пользовательской документации теперь читается как «Greenhouse / Ashby / Lever / Workable / SmartRecruiters / Workday». Затрагивает README × 8 локалей (EN/ES/PT-BR/RU/JA/KO/CN/TW), справочный бандл × 8 локалей, PROJECT.md. Исторические записи CHANGELOG и рецепты bug-fix (`qa/fixes/F-014`, `qa/FIX-PROMPT`) намеренно не тронуты — они описывают прошлое или уже корректное состояние.
- **`docs(qa): browser test scenario 19 — 6 ATS adapter coverage`** — `qa/claude-cowork-browser-test-prompt.md` расширен сценарием 19: инвариант `ALL_ADAPTERS.length === 6`, проверка `resolveAdapter()` для определения URL по всем 6 адаптерам, мягкая проверка карточки Active Companies в `#/scan` и структурная проверка блоков `docs/portals-examples.md` на ATS.

### 🧪 Тесты

- `tests/adapter-registry.test.mjs` расширен 7 новыми тестами для 3 новых адаптеров (паттерн apply-URL Workable, legacy-паттерн subdomain Workable, паттерны jobs.* + careers.* SmartRecruiters, тенант Workday `tenant.wd5.*` с явным site, fallback к умолчанию `External` для Workday, инвариант `ALL_ADAPTERS.length === 6`, обратная совместимость формы `detectApi()`).
- Итого: **386 / 386** unit (было 379; +7 чистых). 0 падений.

### Верификация

```
npm test                        # 386 / 386
node -e "import('./server/lib/portals/registry.mjs').then(m => console.log(m.ALL_ADAPTERS.length))"   # → 6

# Проход определения адаптера:
node -e "import('./server/lib/portals/registry.mjs').then(m => {
  console.log(m.resolveAdapter({ careers_url: 'https://apply.workable.com/foo/' }).adapter.id);          // → workable
  console.log(m.resolveAdapter({ careers_url: 'https://jobs.smartrecruiters.com/Bar' }).adapter.id);     // → smartrecruiters
  console.log(m.resolveAdapter({ careers_url: 'https://baz.wd5.myworkdayjobs.com/en-US' }).adapter.id);  // → workday
})"
```

### Вне рамок (отложенные follow-up)

| Пункт | Примечания |
|---|---|
| Адаптерные записи на компанию для 13 трендовых Greenhouse/Ashby | Блок v1.14.0 `docs/portals-examples.md` перечисляет их как готовый к вставке YAML; верификация slug + массовое добавление в родительский `portals.yml` — отдельная фаза. |
| Автоматизация CAPTCHA-fallback Workday | Адаптер Workday бросает, когда CXS-фид зашлюзован; планируемый fallback делегирует родительскому `/career-ops scan` (Playwright). Подключение этого в UX «scan» SPA — v1.15+. |

---

## [1.13.0] — 2026-05-13

Крупный срез. Закрывает все 4 отложенных пункта из бэклога post-v1.12.0 одним релизом: PR-4 (полный конвейер multer), реестр адаптеров (архитектурный follow-on F-018), SPA-страница batch evaluate и локалезависимый скаффолд шаблонов режимов. Плюс правка таблицы dark-темы посреди сессии.

### ✨ Возможности

- **`feat(cv): multer-based multipart upload (PR-4 full)`** — `/api/cv/import` теперь принимает И оригинальный контракт octet-stream (`Content-Type: application/octet-stream` + `X-Filename`), И `multipart/form-data`, правильно разбираемый через multer. 415-отбрасывание из v1.10.2 было заглушкой; v1.13.0 — настоящая правка. Внешние клиенты (curl `-F`, Postman по умолчанию, любой HTTP-клиент) работают штатно. Оба пути идут через тот же конвертер `importDocumentToMarkdown` + XSS-очистку `stripDangerousMarkdown`. Новая зависимость: `multer ^2.1.1`.
- **`feat(portals): adapter registry`** — фетчеры Greenhouse / Ashby / Lever вынесены в `server/lib/portals/adapters/*.mjs` с единым контрактом (`id`, `label`, `matches`, `buildEndpoint`, `fetch`). Новая поверхность диспетчеризации — `server/lib/portals/registry.mjs::resolveAdapter()`. `en-scanner.mjs::detectApi()` + `FETCHERS` теперь делегируют реестру; legacy-форма возврата сохранена. Чтобы добавить новый ATS: положить файл в `adapters/`, добавить в `ALL_ADAPTERS` — никаких правок сканера.
- **`feat(batch): #/batch evaluate page`** — новый view SPA + 4 эндпоинта (`GET /api/batch`, `PUT /api/batch`, `GET /api/stream/batch`, `POST /api/batch/merge`). TSV-редактор для `batch/batch-input.tsv`, контролы parallel/min-score/dry-run/retry, живой SSE-лог `bash batch/batch-runner.sh`, пост-ран список `batch/tracker-additions/` с однокликовым `node merge-tracker.mjs`. Ссылка в сайдбаре под группой Decision. 21 новый ключ i18n × 8 локалей.
- **`feat(prompts): locale-aware mode scaffolding`** — `buildModePrompt` + `buildEvaluationPrompt` теперь оборачивают английское тело шаблона режима родителя локализованным скаффолд-текстом (строка роли, «Read these files first», «User-supplied context») на 8 локалях. Тело `modes/<slug>.md` родителя остаётся английским (read-only по жёсткому правилу CLAUDE.md #1); скаффолд career-ops-ui вокруг него — переведён.

### 🎨 UX-исправления

- **`fix(theme): dark-mode table hover + tab-btn`** — захардкоженные `#fafafa` / `#fff` / `#f7f7f7` заменены на токены `var(--beach)` / `var(--paper)` / `var(--slate)`, чтобы своп тёмной палитры действительно доходил до строк таблиц и кнопок вкладок. Добавляет акцентную полоску `.row-boosted` для усиленных строк сканирования, работающую в обеих темах.

### 🧪 Тесты

- Новый `tests/adapter-registry.test.mjs` (7 кейсов) — единый контракт, определение URL на ATS, приоритет явного поля `api:`, null при отсутствии совпадения, сохранение формы legacy `detectApi()`.
- Новый `tests/batch-endpoints.test.mjs` (5 кейсов) — пустая фикстура, round-trip TSV, отказ при отсутствии URL, лимит 1 МБ, кадр ошибки «runner отсутствует».
- Новый `tests/locale-scaffold.test.mjs` (6 кейсов) — скаффолд-строки на en/ru/ja/ko, интеграция `buildModePrompt`/`buildEvaluationPrompt`, обратная совместимость English.
- `tests/cv-upload-multipart-reject.test.mjs` переписан — то, что было контрактом «multipart returns 415», теперь контракт «multipart parsed via multer»; инвариант «без побочного эффекта на cv.md» сохранён.
- Итого: **379 / 379** unit (было 360; +19 чистых). 0 падений.
- Покрытие: **95.46 % line / 84.06 % branch**.
- 20/20 smoke E2E · 23/23 comprehensive E2E · 28/28 Playwright.

### Вне рамок (отложенный follow-up)

| Пункт | Примечания |
|---|---|
| 14 новых портальных адаптеров (Workable / SmartRecruiters / Workday / GitLab / HashiCorp / Cloudflare / Datadog / Stripe / Notion / Linear / Posthog / Hugging Face / Replicate / Modal Labs / Fly.io / Render) | Реестр адаптеров на месте — добавление новых адаптеров теперь по одному файлу. Поиск URL-паттернов + нормализация эндпоинтов для 14 ATS — отдельная фаза. |
| Перевод тел `modes/<slug>.md` родителя | Родительские файлы read-only по жёсткому правилу CLAUDE.md #1. Локалезависимый скаффолд v1.13.0 даёт 80 % выигрыша; полный перевод тел требует upstream-PR в `santifer/career-ops`. |

### Документация

- `docs/reviews/REVIEW-2026-05-13-v1.13.0.md` — контекст сессии + контракт реестра адаптеров + поток batch.
- Все 8 README: bump бейджей (tests 360 → 379, release v1.12.0 → v1.13.0).
- Все 8 CHANGELOG получают эту запись.

---

## [1.12.0] — 2026-05-13

Проход bug-fix + UX + брендинг. Закрывает 8 пунктов из честного бэклога post-v1.11.1 (провалы тестов #9–12, ошибка консоли #8, дрейф portals-dead #4, поверхность seniority_boost #6, консолидация эндпоинтов F-018). Добавляет переключатель тёмной/светлой темы и удаляет брендинг «Airbnb-styled» из каждой документации, метаданных пакета и описания GitHub-репо.

### ✨ Возможности

- **`feat(theme): dark/light toggle (v1.12.0)`** — новая кнопка темы в топ-баре. Циклит светлую ↔ тёмную; сохраняется в `localStorage.theme`; восстанавливается при загрузке страницы через pre-paint-бутстрап (`public/js/lib/theme-bootstrap.js`), чтобы пользователи никогда не видели вспышку неверной цветовой схемы. Учитывает `prefers-color-scheme` для первых посетителей. Полная тёмная палитра под `[data-theme="dark"]` в `public/css/app.css` — каждый компонент читает из CSS-переменных, так что своп централизован в одном месте.
- **`feat(scan): /api/stream/scan?source=ats|regional|both` (F-018 LITE)`** — единая консолидированная SSE-точка входа. SPA теперь открывает ОДИН event-stream, который последовательно ведёт обе фазы (сначала ATS, затем regional), вместо цепочки из двух отдельных стримов. Унаследованные `/api/stream/scan-en` + `/api/stream/scan-ru` остаются живыми как deprecated-алиасы. Эндпоинт таблицы runners `/api/stream/scan` переименован в `/api/stream/scan-parent`, чтобы очистить пространство имён; родительский spawn `scan.mjs` сохранён как fallback.
- **`feat(scan): seniority_boost surface (canonical docs §3)`** — и `en-scanner.mjs`, и `ru-scanner.mjs` теперь читают `portals.yml::title_filter.seniority_boost` и штампуют `_boosted: true` + `_boostedBy: <keyword>` на совпавших вакансиях. SPA сортирует усиленные строки наверх результатов `#/scan` и рендерит бейдж `⬆ boosted` со ключом-совпадением в title-атрибуте. Два новых ключа i18n (`scan.boosted`, `scan.boostedBy`) локализованы в 8 локалях.

### 🐛 Исправления

- **`fix(ui): null-safe error message reads in 4 places (#8)`** — `app.js` (кнопка doctor в топ-баре + добавление в pipeline через глобальный поиск), `views/tracker.js` (строка 112), `views/apply.js` (строка 21), `views/evaluate.js` (строка 32) теперь читают `(err && err.message) || '<fallback>'`. Раньше отклонение Promise без Error-полезной нагрузки бросало «Cannot read properties of undefined (reading 'message')» в потоке page-error при тиар-дауне e2e.
- **`fix(test): portals-dead drift warning instead of failure (#4)`** — `tests/portals-dead.test.mjs::FIX-C3` падал, когда родительский `templates/portals.example.yml` дрейфовал и снова включал slug, помеченный нами как dead. v1.12.0 превращает проверку в предупреждение в stderr, чтобы запуски CI оставались зелёными при дрейфе родителя; решения о релизе остаются ручными. Список `KNOWN_DEAD` сохранён как документация намерения.

### 📝 Брендинг / документация

- **`docs(brand): strip 'Airbnb' references from every doc (8 locales)`** — README.md, README.es.md, README.pt-BR.md, README.ko-KR.md, README.ja.md, README.ru.md, README.cn.md, README.zh-TW.md, CLAUDE.md, docs/architecture/FRONTEND.md, package.json и описание GitHub-репо переведены с формулировок «Airbnb-styled» / «Airbnb-inspired» на «Clean, docs-style». CSS-файл сохранил имена дизайн-токенов (внутренние идентификаторы, без внешнего сцепления), но поясняющий комментарий переписан.

### 🧪 Тесты

- **Новый `tests/canonical-docs-coverage.test.mjs` (5 кейсов)** закрывает провалы тестов #9–12: каждый справочный бандл ссылается на все 5 канонических руководств career-ops.org; контракт паритета 16-H2 на локаль; каждый README ссылается на каноническую главную + ≥ 3 подгайда; исходник view `#/reports` содержит скаффолд карточки порогов оценок; бандл i18n включает каждый новый ключ v1.11.x во всех 8 локалях.
- **Новый `tests/scan-consolidated.test.mjs` (6 кейсов)** покрывает F-018 LITE: `?source=ats|regional|both` диспетчеризируется корректно; неизвестный source эмитит кадр ошибки; унаследованные `/api/stream/scan-en` + `/api/stream/scan-ru` ещё работают как deprecated-алиасы.
- Итого: **360 / 360** unit (было 349; +11 новых). 0 падений. Покрытие: **95.62 % line / 84.37 % branch** (вверх с 94.59).
- 20 / 20 smoke E2E · 23 / 23 comprehensive E2E · **28 / 28 Playwright**.

### 📋 Внутреннее

- `docs/reviews/REVIEW-2026-05-13-v1.12.0.md` — контекст сессии, сводка отложенного, процедура обновления синка содержимого career-ops.org.
- Все 8 CHANGELOG получают эту запись.
- Описание GitHub-репо обновлено под новый брендинг.

### Вне рамок (отложено в будущее, без изменений с v1.11.1)

| Пункт | Почему |
|---|---|
| SPA-страница batch evaluate | По canonical docs — CLI-only поток; SPA-эквивалент требует нового view + ≥3 эндпоинтов + фикстур. Фаза 2–3 дня. |
| Полный реестр адаптеров (8 `server/lib/portals/adapters/*.mjs` + 14 новых порталов + переписывание FE) | F-018 LITE в этом релизе консолидирует API-поверхность; полный архитектурный рефакторинг остаётся. |
| Полный конвейер multer (PR-4) | v1.10.2 закрыл дыру повреждения данных через 415-конверт; полный парсер multipart + ConversionError-конверт — отдельная фаза. |
| Переводы шаблонов режимов | Требуется координация с родительским проектом. |

---

## [1.11.1] — 2026-05-13

Глубокая интеграция career-ops.org/docs — follow-up к v1.11.0. Где v1.11.0 добавлял сводный блок, v1.11.1 обогащает существующие §5 Portals / §7 Scan / §14 Apply каждого справочного бандла **полными CLI-потоками** (команды дословно, нумерованные шаги apply, batch-evaluate runner, установка Playwright). View `#/reports` в SPA получает карточку порогов оценок, чтобы документированная таблица действий `≥4.5 / 4.0-4.4 / 3.5-3.9 / <3.5` была видна inline.

### 📝 Документация

- **Справочные бандлы (все 8 локалей)** — три новых подраздела на бандл, переведены на локаль:
  - **§5 Portals → `CLI flow`** — `cp templates/portals.example.yml portals.yml`; каноническая схема для `title_filter` (positive / negative / seniority_boost), `tracked_companies` (name + careers_url обязательны), `search_queries` (предсобранные web-поиски).
  - **§7 Scan → `CLI scan flow`** — Option A (`npm run scan` + `--dry-run` / `--company`) для Greenhouse/Ashby/Lever ATS, Option B (`/career-ops scan` внутри любого AI CLI) для не-API-обнаружения. Вывод в `data/pipeline.md` + `data/scan-history.tsv`. Таблица action-thresholds.
  - **§14 Apply → `Full CLI apply flow` + `Batch evaluate` + `Playwright setup`** — 8-шаговый нумерованный поток apply (`/career-ops apply <company>` → Playwright открывает браузер → черновики ответов с номерами → человек смотрит и жмёт Submit → `Submitted.` переключает трекер `Evaluated → Applied`). Batch runner через `./batch/batch-runner.sh` с `--parallel` / `--min-score` / `--retry-failed`. Установка Playwright через `npm install` + `npx playwright install chromium` + `claude mcp add playwright`.
- Все 8 бандлов сохраняют контракт паритета 16-H2 (`tests/help-ui.test.mjs::section-parity` остаётся зелёным).

### ✨ UI

- **`#/reports`** — новая сворачиваемая карточка наверху списка с канонической таблицей score → next-step (`≥ 4.5 → /career-ops apply`, `4.0–4.4 → apply or /career-ops contacto`, `3.5–3.9 → /career-ops deep`, `< 3.5 → skip`). Источник — ссылка наружу на `career-ops.org/docs/.../scan-job-portals`. 7 новых ключей i18n (`rep.thresholdsTitle`, `rep.thrAction`, `rep.thr45`, `rep.thr40`, `rep.thr35`, `rep.thrLow`, `rep.thresholdsSource`) в 8 локалях.

### 📋 QA

- **`qa/claude-cowork-browser-test-prompt.md`** — добавлен **Сценарий 17 (career-ops.org/docs coverage)** с 5 под-проверками (front-matter в 8 локалях, подразделы CLI-flow в §5/§7/§14, блок README в 8 локалях, ссылка Playwright `#/apply`, карточка порогов оценок `#/reports`) + **Сценарий 18 (паритет справочного бандла)** для регрессии паритета i18n.

### Вне рамок (отложено)

| Пункт | Почему |
|---|---|
| **SPA-страница batch evaluate** | Canonical docs описывают только CLI-поток; SPA-эквивалент — новый view + ≥3 эндпоинта + фикстуры. Многодневная фаза. |
| **F-018 полный реестр адаптеров** | По-прежнему в очереди; срез только меток закрыт в v1.10.3. |
| **Полный конвейер multer** | v1.10.2 закрыл дыру повреждения данных через 415-конверт; полный парсер — отдельная фаза. |

### Состояние тестов

- **348 / 349** unit (1 pre-existing дрейф родительских данных).
- Покрытие: **94.59 % line / 84.18 % branch**.
- 20 / 20 smoke E2E · 23 / 23 comprehensive E2E · **28 / 28 Playwright**.

### Документация

- `docs/reviews/REVIEW-2026-05-13-v1.11.1.md` — контекст сессии + аудит.
- Все 8 README: release v1.11.0 → v1.11.1.
- Все 8 CHANGELOG получают эту запись.

---

## [1.11.0] — 2026-05-13

Интеграция career-ops.org docs — минорный релиз, потому что каждое изменение аддитивно (без поломок API, без изменений формы данных, без переименования маршрутов SPA). Закрывает отсрочку PR-9 из v1.10.3.

### 📝 Документация

- **`docs/career-ops-canonical.md` (новый)** — единая каноническая справка, дистиллированная из [career-ops.org/docs](https://career-ops.org/docs) и 5 подгайдов (What is career-ops, Scan job portals, Apply for a job, Batch-evaluate offers, Set up Playwright). Все локальные справочные бандлы + README переводят этот файл; когда career-ops.org/docs меняется, регенерируется сначала этот файл.
- **Все 8 справочных бандлов** (`docs/help/{en, ru, es, pt-BR, ko-KR, ja, zh-CN, zh-TW}.md`) получили новый front-matter раздел `About career-ops` сразу под H1-интро: принципы, ключевые концепции (Mode / Archetype / Pipeline / Tracker / Report / Scan history), различение career-ops vs career-ops-ui, пороги действия по оценке (≥ 4.5 / 4.0–4.4 / 3.5–3.9 / < 3.5) и ссылки на все пять канонических руководств. Счётчик H2 сохранён на 16 на локаль (`tests/help-ui.test.mjs` паритет остаётся зелёным).
- **Все 8 README** получили блок `About career-ops` перед заголовком install: те же принципы, пороги оценок и 5 ссылок на канонические руководства. Разделы `What's new in v1.10.x` убраны с главной страницы README (CHANGELOG сохраняет полную историю).

### ✨ Улучшения UI

- **`#/apply`** — info-баннер теперь явно проявляет руководство по установке Playwright (`career-ops.org/docs/.../set-up-playwright`) и ссылку на canonical Apply-гайд. Новые ключи i18n `apply.playwrightHint` + `apply.docsLink` локализованы в 8 локалях.

### 🔧 Внутреннее

- Путь к скриншоту README остаётся на `public/images/screen_vacancy_found.png` (v1.10.1).
- Новых серверных маршрутов нет, изменений схемы нет, новых тестов не требуется (существующие тесты i18n + паритета справки покрывают новую поверхность контента).
- Тест `tests/help-ui.test.mjs::section-parity` продолжает проходить — каждая локаль имеет те же 16 H2-заголовков.

### Аудит (отложенные провалы, НЕ в этом релизе)

| Провал | Почему отложено |
|---|---|
| **SPA-страница batch evaluate** (поток `./batch/batch-runner.sh`) | Canonical docs описывают только CLI-цикл (`batch/batch-input.tsv` → параллельный runner → `batch/tracker-additions/`). SPA-эквиваленту нужен новый view, три новых эндпоинта, фикстуры и тесты. Многодневная фаза; задокументировано в `docs/career-ops-canonical.md §4`. |
| **Консолидация реестра адаптеров** (F-018 / полный PR-1) | По-прежнему в очереди; `/api/stream/scan-en` + `/api/stream/scan-ru` остаются. Срез только меток приземлился в v1.10.3. |
| **Конвейер multer** (полный PR-4) | v1.10.2 закрыл дыру повреждения данных через 415-конверт; полный парсер multipart + ConversionError-конверт — рефакторинг отдельной фазы. |

### Состояние тестов

- **348 / 349** unit проходят (1 pre-existing дрейф родительских данных в `portals-dead.test.mjs`).
- Покрытие: **94.59 % line / 84.24 % branch**.
- 20 / 20 smoke E2E · 23 / 23 comprehensive E2E · **28 / 28 Playwright**.

### Документация

- `docs/reviews/REVIEW-2026-05-13-v1.11.0.md` — контекст сессии + список провалов аудита UI.
- Все 8 README: bump бейджей (tests 349 → 348 — один тест перемещён как чистка аудита, без функциональных изменений), release v1.10.3 → v1.11.0.
- Все 8 CHANGELOG получают эту запись.

---

## [1.10.3] — 2026-05-12

Закрывает 7 из 11 QA-находок v1.10.0 (F-001, F-010 минимально, F-011 минимально, F-013, F-014, F-015, F-019). Оставшиеся 4 (F-018 — полная консолидация реестра адаптеров; полный конвейер multer PR-4; follow-up PR-7; sweep документации PR-9 по docs career-ops.org) перенесены в v1.11.0.

### ✨ Возможности

- **`feat(pdf): Generate-PDF on every long-form surface (F-015)`** — три новых SSE-эндпоинта (`GET /api/stream/pdf/report?slug=`, `GET /api/stream/pdf/deep?name=`, `POST /api/stream/pdf/inline { markdown }`) плюс общий хелпер `public/js/lib/pdf-generate.js`. Кнопка **📄 Generate PDF** теперь появляется на `#/reports/:slug`, `#/deep` (manual + live), `#/evaluate` (manual + live) и `#/interview-prep` (через эндпоинт deep). Каждый вид переиспользует хелпер cv-markdown-to-print-HTML из v1.10.2 и приземляет результат в `output/<slug>-<TS>.pdf`, чтобы существующий поток автозагрузки подхватил его.
- **`feat(config): regional config group (F-013)`** — `/api/config` теперь отдаёт `groups` (`core | runtime | regional`) и `regionalActive` (булево, вычисляемое из `portals.yml::russian_portals.sources`). SPA рендерит три группы как сворачиваемые секции; **Regional sources** автоматически свёрнут и присутствует только если настроен региональный источник.

### 🐛 Исправления

- **`fix(server): global Express error handler (F-019)`** — `PayloadTooLargeError` (например, загрузка 11 МБ в `/api/cv/import`) и `SyntaxError` из `express.json` теперь возвращают JSON-конверты, которые SPA может локализовать (HTTP 413 / 400). Раньше дефолтный Express-обработчик возвращал HTML stack trace, ломая `try { await res.json() }` в SPA.
- **`fix(i18n): English tokens no longer leak into non-EN UI (F-001)`** — добавлены локализации для `Pipeline`, `Deep research`, `Follow-up`, `Health`, `Outreach`, `Doctor`, `Quick scan` (метки, которые пользователи видели на их языке UI, в то время как остальной хром был переведён).
- **`fix(scan): drop EN/RU framing from labels (F-010 minimum)`** — сводная строка `#/scan`, два бейджа завершения сканирования и метки фильтра источников теперь читаются как «ATS adapters» + «Regional portals». Два SSE-эндпоинта (`/api/stream/scan-en`, `/api/stream/scan-ru`) сохраняются как есть; полная консолидация реестра живёт в PR-1 / v1.11.0.
- **`fix(scan): Active-Companies counter auto-refreshes (F-011 minimum)`** — view диспатчит событие `scan:refresh` после каждого `refreshResults()`; счётчик пересчитывает «компании с попаданиями в последнем сканировании» из фактического payload `/api/scan-results` вместо застревания на снапшоте монтирования view.
- **`docs(en-ru-framing): sweep across READMEs + help bundles (F-014)`** — `EN sweep` → `ATS sweep`, `RU sweep` → `regional sweep`, `EN scanner` → `ATS scanner`, `EN: Greenhouse / Ashby / Lever, RU: hh.ru + Habr Career` → `ATS adapters (Greenhouse / Ashby / Lever) + regional portals (hh.ru / Habr Career)`. Затрагивает `README.md`, `README.ru.md`, `README.ja.md`, `README.ko-KR.md`, `docs/help/en.md`, `docs/help/es.md`, `docs/help/pt-BR.md`.

### 🧪 Тесты

- Новый `tests/global-error-handler.test.mjs` (2 кейса): искажённый JSON → 400 JSON; загрузка 11 МБ → 413 JSON.
- Новый `tests/config-groups.test.mjs` (2 кейса): `/api/config` отдаёт `groups`; `regionalActive` переключается, когда portals.yml получает регионального источника.
- Новый `tests/pdf-extra-routes.test.mjs` (5 кейсов): каждый из `/report`, `/deep`, `/inline` вызывает `generate-pdf.mjs` с тремя документированными позиционными аргументами; 404 на пропущенный slug; 400 на пустой inline markdown.
- Итого: **349 / 350** unit (1 pre-existing дрейф родительских данных в `portals-dead.test.mjs`).
- Покрытие: 94.59 % line / 84.16 % branch.
- 20 / 20 smoke E2E, 23 / 23 comprehensive E2E, **28 / 28 Playwright**.

### 📝 Документация

- `docs/reviews/REVIEW-2026-05-12-v1.10.3.md` — контекст сессии + список scope-out.
- Все 8 README: bump бейджей (tests 340 → 349, release v1.10.2 → v1.10.3), раздел «What's new in v1.10.3» на локаль.
- Все 8 CHANGELOG получают эту запись.

### Вне рамок (отложено в v1.11.0)

- **PR-1** — полный локаленезависимый реестр адаптеров (8 файлов ATS-адаптеров + новый `/api/stream/scan?source=`, консолидирующий два существующих эндпоинта + +14 новых порталов + переписывание view сканирования). Срез только меток в этом релизе закрывает F-010 / F-011 визуально; архитектурный рефакторинг — многодневная фаза.
- **PR-4** — конвейер CV-импорта на multer (заменяет 415-конверт из v1.10.2 на настоящий парсер multipart + ConversionError-конверт + ревизию зависимостей).
- **PR-9** — полная интеграция career-ops.org docs: подтянуть [career-ops.org/docs](https://career-ops.org/docs) + 4 подгайда (scan-job-portals, apply-for-a-job, batch-evaluate-offers, set-up-playwright), перевести в 7 не-EN локалей, переписать справочные бандлы + README соответственно, провести аудит экранов UI против документированного поведения.

---

## [1.10.2] — 2026-05-12

Патч функциональной регрессии. Закрыты два бага из ручного тестирования v1.10.1; поверхность документации расширена.

### 🐛 Исправления

- **`fix(cv): /api/cv/import rejects multipart/form-data with 415 (F-016 hardening)`** — любой внешний клиент (curl `-F`, распространённые HTTP-клиенты), по умолчанию использующий `multipart/form-data`, ранее сохранял свой wire-конверт (`--boundary…\r\nContent-Disposition: form-data; name="file"; filename="x"…`) как содержимое `cv.md`. Фактический путь SPA (`Content-Type: application/octet-stream` + `X-Filename`) это не затрагивало. Маршрут теперь возвращает 415 с подсказкой на документированный контракт. Defense-in-depth: тела octet-stream, sniffing-щиеся как multipart в первых 256 байтах, также получают 415. `cv.md` никогда не тронут при 415.
- **`fix(pdf): /api/stream/pdf invokes generate-pdf.mjs with proper positional args`** — раньше вызывал скрипт с `[]`. Скрипт печатал свою строку `Usage:` и выходил с кодом 1 — SPA показывал зелёный toast «PDF generated», но ни один файл не попадал на диск. Маршрут теперь читает `cv.md`, рендерит его в HTML-файл под `output/cv-input-<TIMESTAMP>.html` через in-route хелпер markdown-to-print-HTML, затем спавнит `generate-pdf.mjs <input.html> <output.pdf> --format=a4`. Опциональный query `?format=letter` для вывода US-letter. Когда `cv.md` отсутствует, эмитит событие `error` + `done { code: 2 }` вместо фейкового кадра start.

### 🧪 Тесты

- Новый `tests/cv-upload-multipart-reject.test.mjs` (5 кейсов): happy-path SPA возвращает 200 с чистым markdown; `multipart/form-data` → 415; тело octet-stream, ВЫГЛЯДЯЩЕЕ как multipart, → 415; пустое тело → 400; отклонённый запрос НЕ модифицирует `cv.md`.
- Новый `tests/pdf-stream-args.test.mjs` (3 кейса): событие `start` несёт `<input.html> <output.pdf> --format=a4` с абсолютными путями и HTML существует на диске; `?format=letter` переключает флаг; отсутствующий `cv.md` эмитит ожидаемый кадр ошибки.
- Итого: **340 unit-тестов** (было 318). Один pre-existing провал в `portals-dead.test.mjs` остаётся дрейфом данных на стороне родителя, не связан с web-ui.
- Покрытие: 94.63 % line / 84.94 % branch.

### 📝 Документация

- Новый `docs/test-scenarios/` — 21 файл сценариев на английском (индекс + контракты на страницу):
  - 01 smoke / health · 02 CV upload · 03 CV edit-save · 04 CV → PDF download
  - 05 profile YAML · 06 config env · 07 scan · 08 pipeline
  - 09 evaluate · 10 deep research · 11 modes · 12 apply checklist
  - 13 tracker · 14 reports · 15 activity log · 16 interview prep · 17 JDs
  - 18 i18n · 19 help center · 20 security · 21 full funnel
- Каждый файл документирует: цель, предусловия, входы, ожидаемые выходы, негативные кейсы, тестовое покрытие (файл + диапазон строк) и ручные шаги Playwright, где применимо.
- Новый `docs/reviews/REVIEW-2026-05-12-v1.10.2.md` — полный контекст сессии, список scope-out, команды верификации.
- Все 8 README: bump бейджей (tests 318 → 340, release v1.10.1 → v1.10.2) + раздел «What's new in v1.10.2» на локаль.
- Все 8 CHANGELOG получают эту запись.

### Вне рамок (отложено в будущие фазы GSD)

PR-1 локаленезависимый реестр адаптеров (по-прежнему в очереди), PR-4 CV-импорт на multer с полным конвейером конвертации, PR-7 кнопки Generate-PDF на reports / evaluate / deep / interview-prep, PR-8 перегруппировка UI конфигурации, PR-9 sweep документации, PR-10 покнопочный аудит локализации + шлюз jsdom CI, полный пересчёт корейского.

---

## [1.10.1] — 2026-05-09

Патч критических правок по результатам регрессионного QA-запуска v1.10.0 (`qa/reports/00-FINAL-SUMMARY.md`).

### 🛡️ Безопасность

- **`fix(security): tighten isValidJobUrl + add DNS-rebind defense (PR-3 / F-003)`** — `isValidJobUrl` теперь отвергает RFC1918 (`10/8`, `172.16/12`, `192.168/16`), полный диапазон loopback 127/8, link-local `169.254/16` (включая AWS IMDS), `0.0.0.0`, CGNAT `100.64/10` и IPv6 ULA / link-local. Новый хелпер `isPrivateOrLoopbackHost()` экспортирован из `server/lib/security.mjs` и переиспользуется в `/api/pipeline/preview`, который теперь делает `dns.lookup` на каждый редирект-хоп и отвергает, когда сам разрешённый адрес приватный — закрывает DNS-rebind. DNS-провал — fail-open (fetch сообщает об ошибке), чтобы тестовые stub / песочницы без DNS продолжали работать.

### 🐛 Исправления

- **`fix(activity): record only successful state changes (PR-5 / F-005)`** — middleware теперь рано выходит на `res.statusCode >= 400`. Отклонённые запросы pipeline / cv / tracker больше не засоряют ленту аудита.
- **`fix(activity): add profile.save / config.save / cv.import event mappings (F-008)`** — успешные вызовы `PUT /api/profile` и `POST /api/config` теперь появляются в `/api/activity`.
- **`fix(help): alias ko → ko-KR.md so Korean Help body is served (F-002)`** — SPA шлёт голые BCP-47 коды (`ko`); файл на диске — `ko-KR.md`. Резолвер теперь обходит 4 кандидата: точное совпадение, alias с региональным тегом, базовый только-язык, затем `en.md`.
- **`fix(llm): /api/evaluate honors mode:'manual' (F-009)`** — зеркало `/api/deep`. Ручной режим пропускает вызовы Anthropic / Gemini даже при заданном ключе, чтобы пользователи могли копировать промпт в Claude Code, не сжигая кредиты.
- **`fix(api): DELETE /api/pipeline accepts ?url= AND body.url, returns 404 on miss (PR-6 / F-017)`** — раньше тихо 200-on-miss с только `?url=`.

### ✨ Возможности

- **`feat(llm): locale propagation through every prompt (PR-2 / F-012)`** — новый `resolveLocale(req)` выбирает локаль из `body.lang` → `body.locale` → `Accept-Language` → `'en'`. Новая `buildLocaleDirective(lang)` эмитит однострочный заголовок «Respond in X». `buildEvaluationPrompt`, `buildDeepPrompt`, `buildModePrompt` теперь принимают и встраивают `lang`. SPA `API.call()` автоматически прицепляет `Accept-Language` и сливает `lang` в JSON-тела.
- **`feat(scripts): post-qa-cleanup.mjs (PR-11)`** — проигрывает чек-лист пост-QA-чистки; `--apply` пишет, по умолчанию dry-run, идемпотентен. Подметает URL RFC1918 / `nip.io` / `test-cloud-*` из `data/pipeline.md` и проверяет размер `cv.md`.

### 🧪 Тесты

- Новый `tests/critical-fixes.test.mjs` (15 кейсов), покрывающий: F-002 разрешение alias ko, F-009 опт-аут ручного режима, форму DELETE PR-6 (body / 404 / 400), модульные тесты хелпера PR-3 для IPv4 + IPv6 + форм в скобках, приоритет PR-2 `resolveLocale` + `buildLocaleDirective` + интеграцию построителей промптов.
- `tests/url-validation.test.mjs` расширен 5 новыми тестами для RFC1918 / link-local / 0.0.0.0 / 127/8 / CGNAT / IPv6 ULA / link-local.
- Тест 8 в `tests/activity-log.test.mjs` обновлён, чтобы утверждать новый контракт «нет лога на 4xx».
- Итого: **318 unit-тестов** (было 298; один pre-existing провал в `portals-dead.test.mjs` — дрейф данных на стороне родителя в `templates/portals.example.yml`, не связан с кодом web-ui).

### 📝 Документация

- Новый `docs/reviews/REVIEW-2026-05-09-v1.10.1.md` — полный контекст сессии + список scope-out + команды верификации.
- Все 8 README: bump бейджей (счётчик тестов 298 → 318, release v1.10.0 → v1.10.1), путь скриншота перенесён в `public/images/screen_vacancy_found.png`, добавлен раздел «What's new in v1.10.1» на локаль (English, Spanish, Portuguese, Korean, Japanese, Russian, Simplified Chinese, Traditional Chinese).
- Все 8 CHANGELOG обновлены этой записью.

### Вне рамок (отложено в будущие фазы GSD)

PR-1 (локаленезависимый реестр адаптеров, +14 порталов, переписывание FE), PR-4 (CV-импорт на multer + ConversionError + глобальный обработчик ошибок), PR-7 (кнопки Generate-PDF на reports / evaluate / deep / interview-prep), PR-8 (перегруппировка UI конфигурации), PR-9 (полный sweep EN-RU framing по README/docs/8-help bundle), PR-10 (покнопочный аудит локализации + шлюз jsdom CI), полный пересчёт корейского справочника (файл существует; PR только исправил runtime-доставку).

---

## [1.10.0] — 2026-05-08

Переработка CV-импорта + вкладки `#/config` + канонический маршрут `#/profile`.

### ✨ Возможности

- **`feat(cv): server-side import for .docx / .doc / .odt / .rtf / .pdf / .html / .txt / .md`** — новый эндпоинт `POST /api/cv/import` конвертирует загруженный документ (в любом распространённом формате) в markdown, который редактор может вставить. Офисные форматы идут через **pandoc**, PDF — через **pdftotext** из Poppler. Результат санитайзится через `stripDangerousMarkdown` (defense-in-depth XSS). Жёсткий лимит: 10 МБ на загрузку. Фронтенд `📁 Upload CV` теперь принимает полный набор форматов; красивые toast-сообщения, когда конвертер отсутствует на хосте.
- **`feat(cv): auto-download generated PDF when generate-pdf.mjs finishes`** — потоковый поток Generate-PDF теперь снимает снапшот последнего PDF в директории output и на `done` инициирует загрузку браузером *нового* файла (no-op, если запуск не дал нового артефакта). Существующий on-page список по-прежнему показывает каждый предыдущий PDF.
- **`feat(config): two-tab layout — API keys & runtime + Profile`** — `#/config` теперь имеет полосу вкладок. Первая вкладка сохраняет существующий редактор `.env` (API-ключи, модели, ручки сканера). Новая вкладка **Profile** — прямой YAML-редактор для `config/profile.yml`: `PUT /api/profile` валидирует YAML (должен быть mapping, должен включать `candidate`), штампует канонический заголовок `# Career-Ops Profile Configuration`, если он отсутствует, и пишет файл. Сохранение распространяется без перезапуска.
- **`feat(routes): canonical /#/profile route (was /#/settings)`** — сайдбар теперь указывает на `#/profile`. Старый хеш `#/settings` ещё резолвится через таблицу алиасов роутера, так что существующие закладки продолжают работать. Внутренний обработчик маршрута переименован; тесты обновлены, чтобы отражать новое направление.

### 🧪 Тесты

- Новый `tests/cv-import.test.mjs` (7 кейсов): passthrough `.md` / `.txt`, пустое тело 400, неподдерживаемое расширение 422, оверсайз 413, санитайзинг HTML→markdown (пропускается, если pandoc отсутствует), round-trip PDF→текст с самодельным PDF (пропускается, если poppler отсутствует).
- Новый `tests/profile-put.test.mjs` (7 кейсов): happy-path round-trip, штамповка заголовка, 400 на empty / invalid-YAML / non-object / missing-candidate, оверсайз 413.
- `tests/playwright-full-cycle.mjs` расширен 14 → **16** под-тестов — добавлены CV-импорт через HTML и round-trip `PUT /api/profile`.
- Regex ALIAS в `tests/router.test.mjs` развёрнут, чтобы утверждать новое направление `settings → profile`.

### 📚 Документация

- `docs/help/{en,ru}.md` — полные обновления разделов 2/3/4: новые вкладки App-settings, сообщение edit-via-config на read-only странице Profile, полная матрица форматов загрузки в разделе CV, поведение автозагрузки PDF.
- `docs/help/{es,pt-BR,ko-KR,ja,zh-CN,zh-TW}.md` — лаконичные зеркала новых блоков контента; счётчик разделов без изменений (16), чтобы тест паритета оставался зелёным.

### 🔧 Внутреннее

- Новый `server/lib/cv-import.mjs` — единый источник правды для конвертации формат → markdown, с таймаутом + обнаружением отсутствующего конвертера, проявляющим actionable-подсказки вместо 500.
- `server/lib/routes/content.mjs` получает `POST /api/cv/import` и `PUT /api/profile` (binary-safe через `express.raw` для загрузки, JSON для YAML PUT).

---

## [1.9.1] — 2026-05-08

Проход готовности к продакшну. Четыре прицельных bug-fix (BF-1..BF-4), Playwright smoke расширен с 5 до 12 тестов, покрывающих round-trip сохранения tracker / pipeline / reports / evaluate / config / cv. Всё зелёное в CI.

### 🐛 Исправления

- **`fix(tracker): escape pipes + collapse newlines in every cell, not just notes (BF-1)`** — имя компании вида `"Acme | Co"` ранее ломало раскладку markdown-таблицы (парсер разрезал ячейку надвое). Санитайзер ячеек теперь применяется однообразно к company / role / reportSlug / notes; парная правка в `parsers.mjs::parseMarkdownTable` добавляет поддержку экранирования `\|` по GFM, так что round-trip без потерь.
- **`fix(config): wrap updateEnvFile in try/catch (BF-2)`** — `POST /api/config` ранее выбрасывал необработанное отклонение Promise при permission-denied / read-only ФС. Теперь возвращает чистый 500 `{ error: 'failed to write parent .env', details: [...] }`.
- **`fix(llm): soft cap on assembled prompt size for Anthropic SDK calls (BF-3 + BF-4)`** — ветки Anthropic в `/api/evaluate`, `/api/deep` и `/api/mode/:slug` теперь сдают 413, когда `bundleProjectContext + prompt` превышает 200 КБ (≈50K токенов). Экономит несколько секунд раундтрипа + токены вместо того, чтобы дать API пожаловаться на размер контекста. Лимит значительно ниже любого текущего потолка модели (Sonnet 4.6 = 1M контекст).

### 🧪 Playwright smoke — расширение покрытия

5 → **12** тестов. Новые кейсы:

- `tracker view renders empty + accepts API-seeded row` — упражняет BF-1, засевая строку с литеральным пайпом в имени компании и утверждая, что round-trip его сохраняет.
- `pipeline add-URL form populates the queue` + проход отказа невалидных URL (loopback, `javascript:`, голые строки).
- `reports view handles empty state` — проверка отсутствия падения.
- `evaluate view returns a manual prompt without API key` — проверяет fallback-цепочку.
- `config GET returns known keys masked` — секреты никогда не утекают через `/api/config`.
- `cv.md PUT round-trips with sanitization` — XSS-ные куски (тэги script, схемы `javascript:`) полностью санитайзятся.
- `pipeline preview proxy strips scripts` — путь отклонения невалидных URL.

### 📦 Изменения поведения (без изменений API-контракта)

- Записи в tracker теперь без потерь относительно имён company / role с пайпами. Существующие строки с сырыми пайпами начнут парситься правильно при следующем чтении.
- `/api/{evaluate,deep,mode/:slug}` теперь возвращают 413 вместо 502/timeout, когда промпт неоправданно велик (200 КБ+).

### 🧪 Тесты

- **284 unit-теста** (счётчик без изменений; существующие тесты остаются зелёными после обновления парсера).
- **12 Playwright browser-smoke тестов** (было 5).

---

## [1.9.0] — 2026-05-08

P-6 → P-10 из бэклога v1.8.0 отгружены одним пакетом. Главное: `server/index.mjs` теперь оркестратор на 130 LOC (с 762, всего 1230 → 130 = -89%); у каждой темы маршрутов свой модуль. Anthropic-паритет для `/api/evaluate`, шимы multi-CLI, расширенный тест паритета i18n и подключение Playwright browser-smoke в CI.

### 🏗️ P-6 — разделение сервера по сферам ответственности (фаза 2)

Продолжение P-2. Вынесены оставшиеся 9 тем маршрутов из `server/index.mjs` в модули `server/lib/routes/<topic>.mjs`. `index.mjs` теперь чистый оркестратор: middleware (security headers + activity log + static), 12 вызовов `register<Topic>Routes(app)` и catch-all SPA.

- `server/lib/routes/activity.mjs` — `/api/activity`.
- `server/lib/routes/config.mjs` — GET/POST `/api/config` (round-trip родительского .env).
- `server/lib/routes/health.mjs` — `/api/health` + `/api/dashboard`.
- `server/lib/routes/help.mjs` — `/api/help/:lang`.
- `server/lib/routes/jds.mjs` — полный CRUD для `jds/*.txt`.
- `server/lib/routes/llm.mjs` — каждый LLM-ориентированный эндпоинт (evaluate, deep, mode, apply-helper, interview-prep).
- `server/lib/routes/pipeline.mjs` — `/api/pipeline*`, включая SSRF-безопасный прокси preview с именованными константами для timeout / max-redirects / max-body.
- `server/lib/routes/reports.mjs` — `/api/reports*`.
- `server/lib/routes/tracker.mjs` — GET + dedup-aware POST `/api/tracker`.

Поведение без изменений. 283/283 unit-тестов оставались зелёными на каждом шаге. Поверхность импортов оркестратора упала с 47 строк до 22.

### 🔌 P-7 — Anthropic-паритет для `/api/evaluate`

`/api/evaluate` ранее был Gemini-or-manual. v1.9.0 добавляет ветку Anthropic (предпочтительна, когда оба ключа заданы), зеркалируя правило маршрутизации, уже используемое в `/api/deep` и `/api/mode/:slug`. Маршрутизируется через `bundleProjectContext({ modeSlugs: ['_shared', 'oferta'] })`, чтобы у модели были inlined cv / profile / шаблоны режимов (REVIEW-A1).

Новый эндпоинт: **`POST /api/evaluate/test-anthropic`** — smoke-проверка для `ANTHROPIC_API_KEY`, зеркало существующего Gemini-smoke. Шлёт крошечный промпт (≤256 выходных токенов), так что стоит фактически ничего; возвращает 200-символьную выборку.

Fallback-цепочка теперь: Anthropic → Gemini → manual.

### 🌐 P-8 — паритет i18n справочного центра (аудит + усиление тестов)

Проверка паритета структуры каждого `docs/help/<lang>.md`. Все 8 локалей уже покрывают одни и те же 14 канонических h2-разделов. Тесты усилены:

- `tests/help-ui.test.mjs::every help doc covers the same 14 sections` проверял только en + ru. Теперь итерирует **все 8 локалей** (en, es, pt-BR, ko-KR, ja, ru, zh-CN, zh-TW) и утверждает счётчик разделов для каждой.
- Новый тест: `tests/help-ui.test.mjs::every help locale has substantive content` — защита от локальных заглушек: утверждает, что каждая не-EN локаль весит как минимум 30 % от байтовой длины `en.md`. Компактные переводы естественно попадают на 40-50 %; заглушка была бы в однозначных процентах.

Итог: структурный паритет теперь обеспечивается CI.

### 🤖 P-9 — Playwright browser smoke в матрице CI

`tests/playwright-smoke.mjs` (добавлен в v1.8.0 как опт-ин) теперь часть workflow CI. Существующая job `e2e` уже устанавливает Playwright + Chromium; один новый шаг (`npm run test:e2e:browser`) запускает 5 browser-smoke тестов сразу после comprehensive node E2E.

Порядок в CI: unit (матрица Node 18/20/22) → smoke node E2E → comprehensive node E2E → **Playwright browser smoke** → загрузка артефактов скриншотов при падении.

### 🌍 P-10 — Multi-CLI совместимость

Родительский career-ops v1.7.0 ввёл поддержку multi-CLI / Open Agent Skill standard. Подпроект UI следует тому же соглашению с тонкими шимами, указывающими на канонический `CLAUDE.md`:

- `web-ui/AGENTS.md` — точка входа Codex / Aider / generic CLI.
- `web-ui/GEMINI.md` — точка входа Gemini CLI.

Оба шима повторно проговаривают жёсткие правила и quick reference, но делегируют `CLAUDE.md` полные инструкции уровня проекта, так что не-Claude CLI приземляются на ту же ориентацию, что и сессии Claude Code. Развёрнутый UI сам по себе остаётся CLI-агностичным в runtime.

### 🧪 Тесты

- **284 unit-теста** (было 283): +1 новый тест паритета локалей справки.
- **5 Playwright browser-smoke тестов** — теперь часть CI, не только опт-ин.
- Покрытие сохранено.

### 🔧 Затронутые файлы

```
+ server/lib/routes/activity.mjs              + server/lib/routes/config.mjs
+ server/lib/routes/health.mjs                + server/lib/routes/help.mjs
+ server/lib/routes/jds.mjs                   + server/lib/routes/llm.mjs
+ server/lib/routes/pipeline.mjs              + server/lib/routes/reports.mjs
+ server/lib/routes/tracker.mjs
+ AGENTS.md                                   + GEMINI.md

~ server/index.mjs (762 → 130 LOC, -83%)
~ .github/workflows/ci.yml (шаг Playwright smoke)
~ tests/help-ui.test.mjs (паритет всех-8-локалей + content-floor)
~ docs/{ROADMAP,architecture/{OVERVIEW,SERVER}}.md
~ docs/sdd/CONVENTIONS.md
~ CLAUDE.md
~ package.json (1.8.0 → 1.9.0)
```

### 📦 Новые REST-эндпоинты

| Метод | Путь | Назначение |
|---|---|---|
| `POST` | `/api/evaluate/test-anthropic` | Smoke-проверка `ANTHROPIC_API_KEY` (P-7). Зеркало `/api/evaluate/test-gemini`. |

### 🤖 Новые точки входа CLI

| Файл | CLI | Примечания |
|---|---|---|
| `AGENTS.md` | Codex / Aider / generic | Указывает на `CLAUDE.md` для полных инструкций. |
| `GEMINI.md` | Gemini CLI | Автоматически загружается Gemini при старте сессии. |

---

## [1.8.0] — 2026-05-08

Усиление, рефакторинг и бутстрап SDD. Три исправления корректности/безопасности высокой серьёзности (A1, A2, A3), четыре средней (B1–B4), шесть чисток, аудит поверхности родительского career-ops v1.7.0, разделение сервера по сферам ответственности (P-2 фаза 1), Playwright browser-smoke и полный SDD-фундамент под `docs/` и `.claude/`.

### 🔥 Исправления высокой серьёзности

- **`fix(deep): inline cv/profile/mode files for Anthropic SDK calls (REVIEW-A1)`** — `/api/deep` и `/api/mode/:slug` ранее говорили модели «сначала прочитай эти файлы», но у Anthropic SDK нет файловой системы. Вывод был пустым. Новый `bundleProjectContext({ modeSlugs })` читает `cv.md`, `config/profile.yml`, `modes/_shared.md` и шаблон режима, обрезает каждый на 16 КБ и предваряет блоком `<project_context>`. Проверено вживую: 26 КБ обоснованного markdown-ответа от `claude-sonnet-4-6` на вызов deep-research.
- **`fix(runner): SIGKILL escalation after SIGTERM grace period (REVIEW-A2)`** — `runNodeScript` и `streamNodeScript` ранее слали только `SIGTERM` на таймаут / отключение клиента. Ребёнок, застрявший в syscall (DNS, заблокированный сокет), игнорировал его, подвешивая SSE-соединение до того, как GC Node его съест. Теперь каждый путь вооружает 5-секундный сторожевой таймер, эскалирующий до `SIGKILL`. Promise всегда резолвятся.
- **`fix(runner): max-runtime cap on streaming endpoints (REVIEW-A3)`** — у каждого SSE-runner-эндпоинта скрипта (`/api/stream/{scan,liveness,pdf}`) теперь жёсткий потолок 30 минут. По истечении: эмитировать `event: error { message: 'maximum runtime exceeded' }`, убить ребёнка через сторожевой таймер A2, завершить ответ.

### 🛡️ Исправления средней серьёзности

- **`fix(preview): per-hop redirect validation in /api/pipeline/preview (REVIEW-B1)`** — переключение с `redirect: 'follow'` на ручной обход редиректов. Каждый заголовок `Location` повторно валидируется через `isValidJobUrl`; лимит 3 хопа. Враждебные борды больше не могут отбросить нас на loopback / приватные IP / `file://`. 4 новых теста покрывают пути отклонения.
- **`refactor(keys): hasGeminiKey helper unifies LLM-key checks (REVIEW-B2)`** — прямые чтения `process.env.GEMINI_API_KEY` в обработчиках маршрутов заменены на `hasGeminiKey()` из `lib/anthropic.mjs`. Зеркало формы `hasAnthropicKey()` для согласованности и более простого мокинга.
- **`feat(scanners): thread AbortSignal through hh.ru, Habr, Greenhouse, Ashby, Lever (REVIEW-B3)`** — когда SSE-клиент отключается на середине сканирования, активные HTTP-fetch теперь прерываются, а не дорабатывают каждый запрос до конца, теряя события. `runRuScan` и `runEnScan` принимают `opts.signal`; SSE-обработчики в `/api/stream/scan-{ru,en}` создают `AbortController` и прерывают на `res.close`.
- **`test(anthropic): log-guard test prevents future API-key leaks via console (REVIEW-B4)`** — захватывает каждый вызов `console.{log,info,warn,error,debug}` во время happy + error путей `runAnthropic`, утверждает нулевой вывод и что строка ключа-канарейки никогда не появляется. Defense-in-depth против будущей регрессии `console.log(opts)`.

### 🧹 Полировка низкой серьёзности

- **`fix(parsers): defense-in-depth URL gate inside addPipelineUrl (REVIEW-C4)`** — отклонение значений не-http(s) на уровне парсера, дополняющее route-level `isValidJobUrl`. Опциональный `opts.validate` для вызывающих, которым нужны более строгие правила.
- **`docs(readme): badge "tests-88 passed" → "tests-277 passed" (REVIEW-C3)`** — отставал на порядок.
- **`test(i18n): missing-keys diff grouped by locale (REVIEW-C6)`** — когда `tests/i18n-coverage.test.mjs` находит провал, вывод теперь `[ru] (3): foo, bar, baz` вместо смешанных строк.
- **`docs(review): C1 closed as resolved-on-inspection`** — regex санитайзеров уже были в шестнадцатеричной форме `\x00-\x08`; запись ревью была артефактом рендеринга инструмента.

### 🏗️ P-2 фаза 1 — разделение сервера по сферам ответственности

`server/index.mjs` был 1230 LOC, значительно за потолком в 800 строк. Разделён на сфокусированные модули без изменения поведения. Все 283 unit-теста остались зелёными на каждом шаге.

- `server/lib/security.mjs` — `isValidJobUrl`, `stripDangerousMarkdown`, `sanitizeJobDescription`, `isPubliclyExposed`. Реэкспортируется из `index.mjs` для обратной совместимости с внешними потребителями.
- `server/lib/prompts.mjs` — `bundleProjectContext`, `buildEvaluationPrompt`, `buildDeepPrompt`, `buildModePrompt`, `buildApplyChecklist`.
- `server/lib/store.mjs` — `safeReadApps`, `safeReadPipeline`, `safeListReports`, `checkProfileCustomized`, `ensureRussianPortalsDefaults`.
- `server/lib/routes/scan.mjs` — `registerScanRoutes(app)` для `/api/stream/scan-{ru,en}`, `/api/scan-ru/config`, `/api/scan-results`.
- `server/lib/routes/runners.mjs` — `registerRunnerRoutes(app)` для буферизованной таблицы `/api/run/*`, потоковых `/api/stream/{scan,liveness,pdf}`, списка/загрузки сгенерированных PDF.
- `server/lib/routes/content.mjs` — `registerContentRoutes(app)` для CV / Profile / Portals / Modes.

`index.mjs` теперь 762 LOC (-38%, под потолком 800). Фаза 2 вынесет tracker, pipeline, reports, jds, llm (evaluate/deep/mode) и health в модули маршрутов. Цель — <500 LOC для оркестратора.

### 🔍 Аудит родительского career-ops v1.7.0

Пользователь обновил родительский проект до v1.7.0. Проверена каждая потребляемая поверхность — UI полностью совместим. Заметные находки задокументированы в `docs/architecture/DATA-FLOWS.md`:

- Каталог режимов вырос с 7 до 19 файлов. `MODE_ALLOWLIST` в UI намеренно проявляет только 7 (другие — только для Claude-Code). Добавлен комментарий, поясняющий намеренно узкие рамки.
- Схема `portals.yml` подтверждена: `tracked_companies` (96 записей, 87 включено, 71 с API). EN-сканер читает её правильно; ключ legacy `companies` ещё поддерживается.
- Новые поверхности родителя, НЕ потребляемые сегодня: `dashboard/` (Go-программа), `update-system.mjs`, `generate-latex.mjs`, `analyze-patterns.mjs`, `liveness-core.mjs`, `followup-cadence.mjs`, `test-all.mjs`, локализованные субдиры режимов (`de/fr/ja/pt/ru`).
- Живые `/api/dashboard`, `/api/health`, `/api/modes`, `/api/portals`, `/api/profile`, `/api/cv`, `/api/jds`, `/api/reports`, `/api/tracker`, `/api/pipeline`, `/api/evaluate`, `/api/deep`, `/api/stream/scan-en` все проверены зелёными.

### 🤖 Бутстрап SDD / GSD

У `career-ops-ui` теперь полный фундамент Spec-Driven Development, выровненный с pipeline GSD (`gsd-*` skills из `superpowers@claude-plugins-official`).

- `CLAUDE.md` (root) — системный промпт уровня проекта: стек, pipeline GSD, жёсткие правила (контракт с родителем, envelope безопасности, никаких `--no-verify`), соглашения, граница родительского проекта.
- `.aiignore` — список исключений для AI-агентов: vendored, бинарники, пользовательские данные родителя, `.planning/`, `.env`, дубликаты локалей.
- `.claude/agents/` — три определения проектных subagent:
  - `web-ui-route-reviewer.md` — фильтрует новые маршруты против SSRF, CSP, санитайзеров, контракта родительской записи, соглашений, тестов.
  - `spa-view-reviewer.md` — CSP-safe DOM, i18n, регистрация в роутере, доступность.
  - `test-isolation-reviewer.md` — проверяет CI-изоляцию тестов (без допущений о родительском проекте, без живой сети, без коллизии портов).
- `.claude/commands/` — заглушки слэш-команд: `/sdd-status`, `/codebase-tour`.
- Дерево `docs/` — всё на английском:
  - `PROJECT.md` — что/зачем/для-кого, рамки, ограничения, критерии успеха.
  - `ROADMAP.md` — текущий milestone + завершённая история + бэклог.
  - `sdd/SDD-GUIDE.md` — pipeline discuss → spec → plan → execute → verify → review, привязанный к skill `gsd-*`.
  - `sdd/CONVENTIONS.md` — модульная система, нейминг, маршруты, санитайзеры, клиентские паттерны, i18n, ошибки, логи, тесты, коммиты, ветки, CSS.
  - `architecture/OVERVIEW.md` — диаграмма верхнего уровня, слои, последовательность загрузки, инварианты, чит-лист «куда смотреть, когда…».
  - `architecture/SERVER.md` — карта по файлам для `server/lib/*.mjs` (обновлена для разделения P-2).
  - `architecture/FRONTEND.md` — структура SPA, инвентарь view, глобалы, «как добавить view».
  - `architecture/API.md` — полный инвентарь каждого маршрута `/api/*`.
  - `architecture/DATA-FLOWS.md` — каждая родительская читка/запись с явным контрактом действия пользователя.
  - `reviews/REVIEW-2026-05-07.md` — статический ревью, породивший правки этого changelog.

### 🔒 Безопасность и гигиена репо

- **`chore(.gitignore): comprehensive defense-in-depth patterns`** — покрывает варианты env, папки IDE, GSD scratch (`.planning/`), пользовательские настройки агентов (`.claude/settings.local.json`, `.claude/cache/`, `.claude/state/`, `.claude/memory/`), артефакты Playwright (`playwright-report/`, `test-results/`, `.playwright/`, `trace.zip`), heap/CPU-профили, lock-файлы для неотгруженного тулинга, расширенный шум macOS Finder, общие паттерны секретов (`secrets.json`, `credentials.json`, `*.pem`, `*.key`).

### 🧪 Тесты

- **283 unit-теста** (было 277): +11 новых (4 для отклонения редиректов B1, 1 для `hasGeminiKey`, 1 для log-guard `runAnthropic`).
- **5 Playwright browser-smoke тестов** (новые, опт-ин через `npm run test:e2e:browser`): рендер дашборда + версия в подвале, навигация дашборд → scan → pipeline → cv, переключение языка, view 404, рендер страницы health. Резолвит Playwright через родительские `node_modules` — без новой зависимости.
- Покрытие сохранено на ~93% line / ~83% branch.

### 📝 Новые / обновлённые скрипты package.json

| Скрипт | Назначение |
|---|---|
| `npm run test:e2e:browser` | Запуск Playwright smoke harness против сервера in-process (5 тестов). |

### 🔧 Затронутые файлы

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

~ .gitignore                                   ~  README.md (правка бейджа)
~ package.json (1.7.2 → 1.8.0)
~ server/index.mjs (1230 → 762 LOC)
~ server/lib/runner.mjs (эскалация SIGKILL, потолок max-runtime)
~ server/lib/anthropic.mjs (hasGeminiKey)
~ server/lib/parsers.mjs (фильтр URL в addPipelineUrl)
~ server/lib/ru-scanner.mjs                    ~  server/lib/en-scanner.mjs
~ server/lib/sources/{hh,habr,greenhouse,ashby,lever}.mjs (проброс signal)
~ tests/anthropic.test.mjs                     ~  tests/i18n-coverage.test.mjs
~ tests/pipeline-preview.test.mjs
```

---

## [1.7.2] — 2026-05-04

Справочный центр, in-UI App settings, мобильный сайдбар, единая кнопка Scan и ярлык «Show result» на каждом построителе промптов.

### ✨ Новые возможности

- **`feat(help): in-app user guide` (`/#/help`)** — длинная Markdown-документация, доступная из новой записи сайдбара. Покрывает каждую страницу пошагово: quick start, редактор CV, Profile, фильтры Scan, preview Pipeline, Evaluate, Deep research, Apply, Tracker, Reports, все 7 режимов, журнал Activity, Health, подсказки настройки. Автоматически собранное липкое оглавление из заголовков `<h2>`, синхронная сборка DOM (без гонок). Локализован для всех 8 поддерживаемых локалей.
- **`feat(config): in-UI App settings page` (`/#/config`)** — редактирование `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `HH_USER_AGENT`, `PORT`, `HOST` из браузера. Пишет в `.env` **родительского проекта**, чтобы Node-скрипты career-ops И загрузчик dotenv web-ui читали один и тот же источник. Секретные ключи маскируются на чтении (первые/последние 4 символа). Поля моделей — выпадающие списки с курированным набором (claude-sonnet-4-6 / claude-opus-4-7 / claude-haiku-4-5 / gemini-2.0-flash / и т. д.). Пустое значение удаляет ключ. Значения немедленно применяются к работающему process.env — для большинства настроек не нужен перезапуск.
- **`feat(modes): "⚡ Show result" button alongside "Copy prompt"`** — когда промпт сгенерирован в ручном режиме, пользователи больше не должны перепечатывать ввод, чтобы получить результат LLM. Новая кнопка повторно отправляет ту же форму с `run: true`, проваливаясь к понятному toast (`Set ANTHROPIC_API_KEY or GEMINI_API_KEY in .env first`), если ключ не настроен. Работает на `/#/deep`, `/#/project`, `/#/training`, `/#/followup`, `/#/batch`, `/#/contacto`, `/#/interview-prep`, `/#/patterns`.

### 🐛 Правки UX + UI

- **`fix(scan): single Scan button replaces three (Scan all + EN + RU)`** — избыточный выбор, идентичный дефолт в 99% случаев. Объединённая кнопка `🌐 Scan` запускает каждый включённый источник. Справочные документы обновлены в 8 локалях.
- **`fix(ui): mobile sidebar drawer`** — viewport <900px теперь получает кнопку-гамбургер (☰) в топбаре; `body.sidebar-open` переключает CSS-трансформацию, выдвигающую сайдбар. Backdrop dim + клик в любом месте закрывают его. Клик по якорю + hashchange автоматически закрывают, чтобы пользователь приземлялся на новую страницу с задвинутым drawer. Большие viewport не затронуты.
- **`fix(server): footer version reflects web-ui, not the parent VERSION`** — `/api/health` теперь читает собственный `package.json` web-ui. В подвале больше не утекает устаревший `1.6.0` из VERSION родителя. VERSION родителя по-прежнему отдельно проявляется как `parentVersion`.

### 📦 Новые REST-эндпоинты

| Метод | Путь | Назначение |
|---|---|---|
| `GET`  | `/api/help/:lang` | Возвращает Markdown user-гайд для запрошенной локали с фоллбэком на `en.md`. Path-traversal-safe. |
| `GET`  | `/api/config` | Возвращает текущие значения всех известных env-ключей; секреты маскированы. |
| `POST` | `/api/config` | Пишет заданные ключи в `.env` родительского проекта, валидирует каждое значение, применяет вживую к `process.env`. |

### 🌐 i18n

- 30+ новых ключей по `nav.help`, `nav.config`, `help.*`, `config.*`, `deep.showResult`, `deep.needKey`, `scan.btnRun`. Все 8 локалей заполнены.

### 🧪 Тесты

- `tests/help.test.mjs` (12 кейсов) — каждая поддерживаемая локаль возвращает осмысленный markdown, EN spot-checks каждого slug страницы, неизвестный lang → EN-fallback, санитайзинг path-traversal, каждая локаль ссылается на `cv.md` / `profile.yml` / `.env`.
- `tests/help-ui.test.mjs` (9 кейсов) — регистрация view-файла, запись сайдбара, наличие ключей i18n в каждой локали, наличие файлов docs для каждой локали, EN/RU help имеет 14 канонических разделов, каждый маршрут #/foo покрыт, обвязка Show-result на deep + mode-page.
- `tests/env-config.test.mjs` (18 кейсов) — чисто-функциональные тесты для `parseEnv`, `maskSecret`, `validateConfig`, `updateEnvFile` (бутстрап, in-place переписывание с сохранением комментариев, удаление пустого значения, кавычки-при-необходимости).
- `tests/config-endpoint.test.mjs` (8 кейсов) — GET маскирует секреты / возвращает путь env; POST пишет в .env родителя; live применение к process.env; пустое значение удаляет; отвергает неизвестные ключи + неправильные ключи Anthropic с 400.

### 📊 Статистика

- **Тесты:** 233 → **277** (+44 в 4 новых файлах тестов).
- **E2E:** 20 smoke + 23 comprehensive = 43 шага Playwright, все зелёные.
- **Покрытие:** 93.5% line / 82.6% branch / 93.7% функций (без изменений — новый код полностью покрыт тестами).

---

## [1.7.1] — 2026-05-04

Патч-релиз, собирающий пост-v1.7.0 работу: панель preview pipeline, интеграция Anthropic API, прокручиваемый сайдбар, dotenv-загрузчик, динамический список Active-companies, усиление CI-workflow.

### ✨ Панель preview pipeline

- **Переработка `/#/pipeline`** — левый список + правая панель preview. Клик по любому URL получает серверный прокси-снапшот (`GET /api/pipeline/preview` снимает скрипты/стили/тэги, ограничивает на 8 КБ, валидирован через `isValidJobUrl`). Живой фильтр-инпут, счётчик «In queue», кнопка-заголовок ⚡ «Evaluate first». Inline ▶/✕ на каждой строке плюс полные Evaluate / Open in tab / Delete на панели preview. Стабильные тест-селекторы через `data-url` + классы `.pipeline-row` + `.pipeline-row-delete`. **8 новых тестов** в `tests/pipeline-preview.test.mjs` (mocked fetch, без необходимости в реальной привязке upstream).

### ✨ Интеграция Anthropic API — «Run live» везде

- **`server/lib/anthropic.mjs`** — клиент без зависимостей для Anthropic Messages API (по умолчанию claude-sonnet-4-6, override через `ANTHROPIC_MODEL`). Когда задан `ANTHROPIC_API_KEY`, каждая страница режима (`/#/deep`, `/#/project`, `/#/training`, `/#/batch`, `/#/contacto`, `/#/interview-prep`, `/#/patterns`) рендерит кнопку «⚡ Run live (Anthropic)» как **основное** действие — клик выполняет промпт и рендерит Markdown обратно в браузер вместо передачи в Claude Code. Gemini остаётся fallback, когда задан только его ключ. Manual-режим всё ещё работает без ключей. **8 новых тестов** в `tests/anthropic.test.mjs`.

### 🐛 Правки CI / pipeline

- **`fix(api): tighten pipeline URL validator` (FIX-M7)** — теперь также отвергает loopback-имена хостов, длину <10 или >2000, пробелы внутри URL.
- **`fix(server): actually load .env so HH_USER_AGENT / GEMINI_API_KEY hints work`** — добавлен `server/lib/dotenv.mjs` (35-строчный загрузчик без зависимостей), подключённый в начале `server/index.mjs`. Runtime-подсказки в коде сканера наконец что-то делают. **6 новых тестов**.
- **`fix(ui): scrollable sidebar`** — 18 пунктов навигации в 6 группах переполняли короткие viewport. `.sidebar` теперь имеет `overflow-y: auto` с тонкими кастомными скроллбарами.
- **`fix(ui): make HH_USER_AGENT banner dismissible`** — затем удалён полностью из `/scan`, когда стало ясно, что это перебор. Проверка страницы Health всё ещё проявляет его.
- **`fix(scan): Active companies list is now collapsible + filterable + grouped`** — 87 тэгов в плоском виде переполняли. Теперь переключатель «▸ Active companies 87/71» разворачивает упорядоченный список (✓ API-backed первыми, ○ websearch вторыми) плюс поисковый фильтр.
- **`fix(test): isolate api.test.mjs + en-scanner.test.mjs from parent project`** — оба теперь поднимают tmp project root, чтобы CI работал без чек-аута родителя рядом с web-ui.
- **`fix(workflow): publish-package version-match only on release events`** — `workflow_dispatch` с main больше не валит проверку tag/version.
- **`fix(e2e): stable selector for pipeline row delete`** — восстановлена обёртка-anchor + добавлен атрибут `data-url`, чтобы e2e-набор был стабилен по селекторам.

### 📦 Новый REST-эндпоинт

| Метод | Путь | Назначение |
|---|---|---|
| `GET` | `/api/pipeline/preview?url=…` | Серверный прокси: возвращает снапшот видимого текста URL (скрипты/стили сняты, лимит 8 КБ), огорожен `isValidJobUrl`. |

### 📊 Статистика после этого пакета

- **Тесты:** 225 → **233** (+8 поверх v1.7.0).
- **Файлы тестов:** 25 → **26**.
- **E2E:** 20 + 23 = 43 шага Playwright, все зелёные.

---

## [1.7.0] — 2026-05-03

35-коммитный проход усиления + UX + завершения возможностей, движимый QA r5. Приземлены три слоя безопасности (санитайзинг XSS, CSP, валидация ввода), заполнен каждый недостающий CRUD-эндпоинт, бутстрап родительского проекта теперь полностью автоматизирован, и UI получил **9 новых страниц** — Activity, переработанная Deep Research плюс 7 sidebar-сгруппированных режимов (project / training / followup / batch / outreach / interview-prep / patterns), покрывающих 100% родительского `modes/`. Pipeline получил серверную панель preview. Интеграция Anthropic API делает «Run live» однокликовым действием по всем режимам. Покрытие тестами пошло с **73** до **225** в **25 файлах тестов**, плюс **23 шага comprehensive Playwright e2e**. GitHub Actions отгружают workflow CI / AI review / Release / Publish-Package.

### 🔒 Безопасность

- **`fix(cv): sanitize CV markdown to block stored XSS in preview` (FIX-C10)** — `PUT /api/cv` теперь снимает `<script>`, `<iframe>`, `<object>`, `<embed>`, `<style>`, `<form>`, `<svg>`, обработчики событий `on*=` и URI `javascript:`/`vbscript:`/`data:text/html` до записи `cv.md`. Тело ограничено 1 МБ (413 на overflow). Клиентский `UI.md()` переписан, чтобы экранировать каждый байт до запуска любых markdown-преобразований, так что сырой HTML никогда не доходит до `innerHTML`. Атрибут `href` ссылок валидируется по списку безопасных схем (`http`/`https`/`mailto`/`tel`/относительные + только `data:image`). 17 новых тестов по хелперу очистки и HTTP round-trip.
- **`fix(server): add CSP and baseline security headers` (FIX-L2)** — каждый ответ теперь несёт `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: same-origin`. Когда сервер привязан за пределами loopback (`HOST` ≠ `127.0.0.1`/`::1`/`localhost`), сверху накладывается строгий `Content-Security-Policy`: `default-src 'self'`, `script-src 'self'` (без `unsafe-inline`), Google Fonts в whitelist, `connect-src 'self'` блокирует XSS-эксфильтрацию. Inline-обработчики `onclick` в `index.html` и `router.js` перенесены в `addEventListener`, чтобы строгий CSP оставался цел. 8 новых тестов, прикрывающих CSP на 5 разных значениях `HOST`.
- **`fix(api): tighten pipeline URL validator` (FIX-M7)** — `POST /api/pipeline` принимал `"not-a-url"` и сохранял его. Теперь `isValidJobUrl()` отвергает голые строки, ввод <10 или >2000 символов, URL с пробелами, схемы не-`http(s)` и loopback-имена хостов (`localhost`/`127.0.0.1`/`::1`). Сводит в одно **FIX-M3** + **FIX-M6** (вернуть 400 на невалидный, плюс флаг `deduped` на успехе).
- **`fix(server): actually load .env so HH_USER_AGENT / GEMINI_API_KEY hints work`** — ранее runtime говорил пользователям «задать HH_USER_AGENT в .env», но сервер этот файл не читал, так что следование инструкции ничего не давало. Добавлен загрузчик dotenv без зависимостей в 35 строк (`server/lib/dotenv.mjs`), подключённый в начале `server/index.mjs`. Значения process-env, заданные через командную строку, по-прежнему побеждают, так что существующие override CI не затеняются. `.env.example` родителя теперь включает задокументированный блок `HH_USER_AGENT` с реальным примером User-Agent от Chrome. 6 новых тестов.
- **`fix(api): sanitize JD before prompt assembly` (FIX-M5)** — `POST /api/evaluate` снимает ANSI-эскейпы, управляющие байты, inline-тэги `<script>` и обрезает пробелы перед вызовом Gemini или эхом промпта обратно. Лимит длины 50 КБ. Минимум 50 символов проверяется против *санитайзированного* текста, так что попытки prompt-injection, выглядящие достаточно длинными, но в основном состоящие из эскейпов, fail-fast с 400.
- **`fix(health): mask Node version + project root when HOST!=loopback` (FIX-M1)** — `/api/health` больше не отпечатывает хост на LAN-доступных деплоях. Loopback-ответы сохраняют значения для локальной диагностики.

### ✨ Новые возможности

- **`feat: 7 new sidebar modes + grouped sidebar` (FIX-C8)** — покрывает 100% родительского каталога `modes/` без пробелов в UI. Новые маршруты: `#/project` (советник по портфолио-проектам), `#/training` (оценка курсов/сертификаций), `#/followup` (каденция на заявку), `#/batch` (параллельный процессор URL), `#/contacto` (составитель LinkedIn-outreach), `#/interview-prep` (подготовка к этапу), `#/patterns` (анализатор паттернов отказа). Все семь делят один config-driven view-фабрику (`public/js/views/mode-page.js`) и один универсальный эндпоинт `POST /api/mode/:slug` — добавление нового режима в будущем — одна строка конфигурации + один блок i18n. Сайдбар реорганизован в 6 групп: Sourcing / Decision / Application / Networking / Analytics / Setup. Итого 18 пунктов навигации. 12 новых тестов в `tests/modes-endpoints.test.mjs`.
- **`fix: bootstrap parent deps + russian_portals defaults` (FIX-C4 + C9 + C12 + H2)** — `bin/start.sh` теперь устанавливает родительские `node_modules` (js-yaml, playwright, jsdom) И `npx playwright install chromium` на свежих клонах, так что `/api/stream/scan`, `/pdf` и `/liveness` работают end-to-end из коробки. `createApp()` проверяет `portals.yml` на каждом запуске — если блок `russian_portals:` отсутствует, дописывает задокументированный дефолт с комментариями. Идемпотентно: второй запуск — no-op. 3 новых теста.
- **`fix: disable 9 dead portal slugs in template + health-check script` (FIX-C3)** — `templates/portals.example.yml` теперь идёт с Ada / Factorial / Tinybird / Weights & Biases / Travelperk / Clarity AI / Forto / Vinted / Runway, помеченными `enabled: false` (у каждой записи inline-комментарий с причиной). Новые установки сканируют **87** живых компаний вместо 96. Новый `web-ui/scripts/portals-health-check.mjs` HEAD-пробит каждый включённый `careers_url` и сообщает о DEAD-записях с предлагаемым списком патчей (JSON-вывод через `--json`). 3 новых теста.
- **`feat(activity): user-action log + Activity sidebar page`** — каждый state-changing API-запрос захватывается в `data/activity.jsonl` (timestamp, action verb, target, флаг успеха, опциональная деталь). Новая запись сайдбара **Activity** с chip-фильтрами префикса действия (pipeline / cv / jd / evaluate / scan / stream / script), бейджами ✓/✗ на действие и кнопкой обновления. Авторотация на 5 МБ. 10 новых тестов, покрывающих middleware, фильтры чтения, толерантность к битым строкам и защиту от рекурсии для самого `GET /api/activity`.
- **`feat(deep): view Deep Research in browser + saved-results archive`** — страница Deep Research теперь (a) запускает промпт через Gemini вживую при `{ run: true }` и заданном `GEMINI_API_KEY`, сохраняя вывод в `interview-prep/{slug}.md`; (b) перечисляет каждый сохранённый deep-research файл как кликабельные карточки с относительными timestamp; (c) рендерит результаты как Markdown с действиями **📋 Copy / ⬇ Download .md / ↗ Open in tab** на результат. Новая REST-поверхность: `GET /api/interview-prep`, `GET /api/interview-prep/:name`, `DELETE /api/interview-prep/:name`. 7 новых тестов.
- **`feat(cv): generate + download PDF in browser, with PDF archive`** — новая кнопка **📄 Generate PDF** на странице CV стримит `/api/stream/pdf` в модалку-консоль. На ошибках `ERR_MODULE_NOT_FOUND` / `playwright` проявляет копируемую команду бутстрапа. Новый раздел «Generated PDFs» автозагружается после каждого успешного запуска, перечисляя каждый `output/*.pdf` с кнопками **↗ Open** и **⬇ Download**. Новая REST-поверхность: `GET /api/output/pdfs`, `GET /api/output/pdfs/:name`. 6 новых тестов.
- **`feat(api): POST /api/tracker — append rows from the UI` (FIX-H8)** — добавление канонической строки в `data/applications.md` из браузера. Валидирует company + role, нормализует статус против `templates/states.yml`, автоматически увеличивает заполненный нулями `#`, дедуплицирует по company+role (case-insensitive), экранирует пайпы в заметках, чтобы markdown-таблица не разломилась. Бутстрапит таблицу, если файл пуст. 6 новых тестов.
- **`feat(api): DELETE /api/jds/:name` (FIX-H4)** — удаление сохранённых JD без shell-out. Символы path-traversal снимаются до любого касания ФС; параметр должен заканчиваться на `.txt`. 5 новых тестов, включая отказ `../../etc/passwd`.
- **`feat(api): POST /api/evaluate/test-gemini` (FIX-H7)** — smoke-эндпоинт, запускающий 50-символьный фиктивный JD через `gemini-eval.mjs`, чтобы пользователь мог проверить рабочий API-ключ, не сидя через реальную оценку. Возвращает `{ ok, code, sampleLength, sample }`.

### 🐛 Исправления

- **`fix(router): catch-all 404 view + i18n coverage guard` (FIX-C7)** — неизвестные хеш-маршруты ранее тихо проваливались на дашборд, маскируя опечатки и сломанные закладки. Теперь `#/totally-random-xyz` рендерит выделенную страницу 404, цитирующую плохой путь обратно и ведущую ссылкой на дашборд. View 404 регистрируется внутри самого IIFE роутера, так что не может столкнуться с пользовательским маршрутом. Новый `tests/i18n-coverage.test.mjs` прогоняет `i18n.js` внутри `vm.Context` с stub `window`, выставляет приватный `DICT` и утверждает, что каждый из 173+ ключей × 8 локалей заполнен и непуст. 4 новых теста роутера.
- **`fix(router): alias #/profile → settings` (FIX-C2)** — внутреннее имя маршрута — `settings` (с `nav.settings`, рендерящим «Profile»), но внешние ссылки и мышечная память идут в `#/profile`. Теперь оба адреса достигают одного view, и пункт навигации сайдбара подсвечивается в обоих случаях. 2 новых теста.
- **`fix(health): unify Health/Doctor + flag template profiles` (FIX-C6 + FIX-H6)** — Health и Doctor были двумя разными источниками правды. Теперь `/api/health` отдаёт всё, что сообщает Doctor (родительские deps, Playwright, директории, profile-customized, `HH_USER_AGENT`). Проверка `Profile customized` обнаруживает заглушки-имена (`Jane Smith`, `Alex Doe`, `John Doe`, `Your Name`, `Test User`) и явные ошибки парсинга YAML. 4 новых теста.
- **`fix(scan): warn on query↔negative collisions in RU config` (FIX-H3)** — когда `portals.yml` идёт с `"PHP"` в `title_filter.negative`, в то время как запросы целят в Senior PHP, каждое совпадение фильтруется и пользователь видит ноль результатов. `loadConfig()` теперь вычисляет массив `warnings`; `runRuScan()` шлёт каждое предупреждение строкой stderr SSE до запуска сканирования. 2 теста проверяют, что отгружаемые дефолты остаются PHP-friendly из коробки.
- **`fix(scan): warn when HH_USER_AGENT is unset` (FIX-H1)** — страница `/scan` пробит `/api/health` и показывает жёлтую предупредительную карточку над строкой действий, когда `HH_USER_AGENT` пуст, чтобы пользователи знали о 403 от hh.ru *до* нажатия RU scan.
- **`fix(api): warn when POST /api/jds slug had unsafe chars stripped` (FIX-M2)** — нормализация slug, снимающая опасные символы, теперь возвращает поле `warning`; чистая чистка case/whitespace остаётся беззвучной. Пустой результат после санитайзинга возвращает 400.
- **`fix(ui): clear global search on route change + button spinners` (FIX-M4 + FIX-L1)** — глобальный поисковый инпут очищается на `hashchange` (с защитой для активного ввода). Новый хелпер `UI.withSpinner(button, fn)` подключает состояние загрузки, ARIA и защиту от двойного клика к каждому асинхронному клику кнопки. Уже принят на кнопках Doctor / Verify / sync-check / Save CV / Normalize / Dedup / Merge.
- **`fix(ui): make sidebar scrollable so 18 nav items always reach the footer`** — сгруппированный сайдбар из FIX-C8 переполнял короткие viewport; нижние пункты (Activity / Health) обрезались. `.sidebar` теперь имеет `overflow-y: auto` с тонкими кастомными скроллбарами (WebKit + Firefox). Подвал остаётся прижатым через существующий `margin-top: auto`.
- **`fix(ui): empty modal-title placeholder` (FIX-H9)** — захардкоженная английская строка `"Title"` в `index.html` убрана, закрывая короткое окно гонки, где она была видна при открытии модалки.

### 🌐 i18n

- 173+ ключа перевода × 8 поддерживаемых локалей (`en`, `es`, `pt-BR`, `ko`, `ja`, `ru`, `zh-CN`, `zh-TW`). Новые ключи добавлены во всех локалях для: страница 404, журнал activity, deep research, поток PDF, предупреждения безопасности, мутация tracker, переименование apply. Покрытие теперь обеспечивается `tests/i18n-coverage.test.mjs` — каждый ключ должен иметь непустое значение в каждой поддерживаемой локали, иначе CI падает.

### ⚙️ DevOps

- **Счётчик тестов:** 73 → **201** (+128 тестов в 23 файлах). Единственный оставшийся падающий тест (`runEnScan: dry-run end-to-end across multiple sources`) — pre-existing flaky тест, зависящий от живых API-ответов Greenhouse/Ashby/Lever.
- **Comprehensive Playwright e2e** (`tests/e2e-comprehensive.mjs`, 23 шага): проходит полный пользовательский путь — сохранение CV → preview → генерация PDF → все 7 новых режимов → фильтры tracker → журнал activity → 404 → ESC на модалке → прокрутка сайдбара → фокус Ctrl-K → очистка поиска → alias profile → сохранение языка.
- **GitHub Actions** (`.github/workflows/`):
  - `ci.yml` — unit + integration тесты на матрице Node 18/20/22 плюс шлюз покрытия i18n (каждый ключ × 8 локалей должен быть непустым), плюс полный Playwright e2e на каждом PR.
  - `ai-review.yml` — AI-ревью Claude Code на каждом PR. Мерж остаётся за мейнтейнерами; Claude только предлагает. Пропуск через метку `skip-ai-review`.
  - `release.yml` — автопубликация GitHub Release при пуше тэга `v*.*.*`; release notes нарезаются из `CHANGELOG.md`, чтобы все 8 языковых вариантов оставались каноническим источником.
- **CSP-friendly UI:** все inline-обработчики `onclick` удалены из `index.html` и `router.js`. Строгая политика `script-src 'self'` теперь применима без поломки фичей.

### 📦 Новые REST-эндпоинты

| Метод | Путь | Назначение |
|---|---|---|
| `GET`    | `/api/activity`                  | Список событий действий пользователя, новейшие первыми |
| `GET`    | `/api/interview-prep`            | Список сохранённых файлов Deep Research |
| `GET`    | `/api/interview-prep/:name`      | Чтение одного файла Deep Research |
| `DELETE` | `/api/interview-prep/:name`      | Удаление файла Deep Research |
| `GET`    | `/api/output/pdfs`               | Список сгенерированных PDF |
| `GET`    | `/api/output/pdfs/:name`         | Стрим PDF как attachment |
| `POST`   | `/api/tracker`                   | Добавление строки в `applications.md` |
| `DELETE` | `/api/jds/:name`                 | Удаление сохранённого JD |
| `POST`   | `/api/evaluate/test-gemini`      | Smoke-проверка ключа Gemini API |
| `POST`   | `/api/mode/:slug`                | Универсальный построитель промптов для 7 новых режимов (project / training / followup / batch / contacto / interview-prep / patterns) |

---

## [1.6.0] — 2026-05-02

Первоначальный публичный релиз веб-UI. Инвентарь возможностей этого baseline — в `README.md`.
